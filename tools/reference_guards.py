#!/usr/bin/env python3
"""
The two guards of `reference/` that keep people and the device database copy out of it, and the script that
pins their current findings.

    python3 tools/reference_guards.py           every violation, then the counts per guard per folder
    python3 tools/reference_guards.py --counts  the counts only
    python3 tools/reference_guards.py --pin     rewrite the pinned lists in tests/project/test_reference.py

**Why there is a pinned list at all.** The guards were written before the reference was clean, and it
was cleaned afterwards, file by file. A guard that failed until then would be
switched off or ignored, and a guard that passed because it checked less would be worse. So each guard
runs in full, and `tests/project/test_reference.py` holds the exact list of what it finds today, as counts per
file and per kind. The test fails on anything not on the list and on any count that rose, so nothing
new gets in, and it also fails when a count fell without the list following, so the list can only ever
shrink and always says what is left. `--pin` writes that list; run it after a step removed violations,
and read its diff, because a pin that grows is a violation being waved through.

**The two guards**, each a function returning a `Counter` of `(path, kind) -> count`:

* `names`: the reference names no person. The names are read at run time from this repository's commit
  authors and the contributor headings of `docs/checksums.md`, so neither this file nor the test names
  anybody.
* `copy`: the reference never names the copy of Logitech's device database checked out beside this
  repository: its repository, the variable that locates it, the decision record that adopted it, and its author,
  whose names are read from the checkout's own commits when `packages/lab` finds it. The patterns apply without the
  checkout.

**A key never carries a person's name.** A word could, some day, so `redact` replaces any kind or path
containing one with a digest before it is printed or pinned. That is what lets the test file be checked
for names as well.
"""
import argparse
import collections
import hashlib
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEST_FILE = os.path.join(ROOT, 'tests', 'project', 'test_reference.py')

GUARDS = ('names', 'copy')

# The FHSDK's section, where the copy guard reads the bare word `archive` differently, see below.
SDK_SECTION = 'reference/sdk/'

# The copy's own name and its locating variable. Fixed patterns rather than run time reads, because
# they must bite on a machine without the checkout, which is every fresh clone.
COPY_PATTERNS = (
    ('its repository', r'harmony-ir-archive'),
    ('its checkout', r'\b(?:ir|infrared) archive\b'),
    ('its variable', r'\bHARMONY_IR_ARCHIVE\b'),
    ('decision 15', r'\bdecision 15\b|decisions\.md#d15\b|\[\^d15\]'),
    # How the documents moved into the reference speak of the copy: "the archive" ("the archive's
    # name", "in the archive", "archive commands"), "catalogue, archived", and
    # the converter's module. Not the container's metadata archive, not an archived firmware package
    # (`archived` is not `archive`), and not the findings archive, which the reference names as an
    # "archive section" or "the findings archive" when it names it in words at all. The hyphenated
    # lookbehinds are the same two names as a link's anchor, `container.md#the-metadata-archive`,
    # which the guard counted as the copy when a heading was first named that way. Nor the repository's own
    # `archive/` folder as a link's target, `../../archive/findings.md`, which is a path and not the copy.
    ('the archive, meaning the copy',
     r'(?<!metadata )(?<!metadata-)(?<!test-)(?<!findings )(?<!findings-)\barchive\b(?!/)(?!\s+sections?\b)'
     r'|\bcatalogue, archived\b'
     r'|config/src/catalogue/archive\w*\.ts'),
)

# The FHSDK's section, `reference/sdk/`, documents an API whose parameters name the device archive an application
# hands a build or a search, `BuildSources.archive`, `QuestionSources.archive`, and whose prose says "the device
# archive" for what those take. So the bare word `archive` is the API's own word there and is not counted in that
# folder; the rest of the kind still is, "catalogue, archived" and a path to the converter's modules, and so is every
# other kind of the copy guard, "the infrared archive", its repository, the variable that locates it, the decision
# record that adopted it and its author.
ARCHIVE_WORD_KIND = 'the archive, meaning the copy'
SDK_ARCHIVE_PATTERN = r'\bcatalogue, archived\b|config/src/catalogue/archive\w*\.ts'


# Reading the tree


def rel(path, root=ROOT):
    """A path as the repository names it, with forward slashes."""
    return os.path.relpath(path, root).replace(os.sep, '/')


def read(path):
    with open(path, encoding='utf-8') as handle:
        return handle.read()


def files_under(root, folder, extensions=None):
    """Every file below `root/folder`, sorted, optionally limited to some extensions."""
    out = []
    for directory, subdirectories, names in os.walk(os.path.join(root, folder)):
        subdirectories[:] = sorted(d for d in subdirectories if d != 'node_modules')
        for name in sorted(names):
            if extensions is None or name.endswith(extensions):
                out.append(os.path.join(directory, name))
    return out


def reference_files(root=ROOT):
    """Every text file of the reference: its pages, its drawings and Logitech's data files."""
    return files_under(root, 'reference', ('.md', '.svg', '.json', '.mmd'))


# Who counts as a person


def _git_lines(args, cwd):
    try:
        out = subprocess.run(['git'] + args, cwd=cwd, capture_output=True, text=True, check=True)
    except (OSError, subprocess.CalledProcessError):
        return []
    return [line for line in out.stdout.split('\n') if line.strip()]


def name_tokens(names_and_emails):
    """The words a name or an email's local part is made of, three letters or more, lower case."""
    tokens = set()
    for item in names_and_emails:
        local = item.split('@', 1)[0]
        tokens.update(t.lower() for t in re.split(r'[^A-Za-z0-9]+', local) if len(t) >= 3)
    return tokens


def person_names(root=ROOT):
    """Commit authors of this repository and the contributors `docs/checksums.md` names in its headings."""
    people = _git_lines(['log', '--format=%an%n%ae'], root)
    checksums = os.path.join(root, 'docs', 'checksums.md')
    if os.path.exists(checksums):
        people += re.findall(r'^#+ Contributed by ([^,\s]+)', read(checksums), re.M)
    return name_tokens(people)


def catalogue_checkout(root=ROOT):
    """Where `packages/lab` finds the lab's sample of Logitech's device database, or None.

    Asked of `packages/lab` itself, through node, rather than located a second time here, so the two
    languages cannot disagree about where it is. The sample, never the checkout it was taken from: nothing
    a test runs reads the checkout, which is a third party's and moves with every pull.
    """
    script = ("const m = await import(%r); process.stdout.write(m.IR_ARCHIVE_SAMPLE ?? '')"
              % os.path.join(root, 'packages', 'lab', 'src', 'index.ts'))
    try:
        out = subprocess.run(['node', '--input-type=module', '-e', script], cwd=root,
                             capture_output=True, text=True, timeout=60, check=True)
    except (OSError, subprocess.SubprocessError):
        return None
    path = out.stdout.strip()
    return path if path and os.path.isdir(path) else None


def catalogue_authors(sample):
    """The copy's author: the checkout's commit authors and the owner its origin names.

    Read from the note the sample carries, `_sample.json`, which the script that takes the sample writes
    from the checkout's own history, so the names are never written in this repository.
    """
    if sample is None:
        return None
    note = os.path.join(sample, '_sample.json')
    try:
        with open(note, encoding='utf-8') as handle:
            recorded = json.load(handle).get('people') or []
    except (OSError, ValueError):
        return None
    people = []
    for one in recorded:
        owner = re.search(r'github\.com[:/]([^/]+)/', one)
        people.append(owner.group(1) if owner else one)
    return name_tokens(people)


_WORD_PATTERNS = {}


def word_pattern(tokens):
    """One compiled pattern per set of tokens, since `redact` asks for it once per key printed."""
    if not tokens:
        return None
    key = frozenset(tokens)
    if key not in _WORD_PATTERNS:
        _WORD_PATTERNS[key] = re.compile(
            r'\b(?:%s)\b' % '|'.join(sorted(map(re.escape, tokens))), re.I)
    return _WORD_PATTERNS[key]


def redact(text, tokens):
    """`text` unchanged, or a digest of it when it contains a person's name."""
    pattern = word_pattern(tokens)
    if pattern and pattern.search(text):
        return 'redacted ' + hashlib.sha256(text.encode('utf-8')).hexdigest()[:12]
    return text


# The guards


def name_violations(root=ROOT, people=None):
    people = person_names(root) if people is None else people
    pattern = word_pattern(people)
    found = collections.Counter()
    if pattern is None:
        return found
    for path in reference_files(root):
        count = len(pattern.findall(read(path)))
        if count:
            found[(rel(path, root), 'a person')] += count
    return found


def copy_violations(root=ROOT, authors=None):
    """The copy's patterns, plus its author when the checkout was found (`authors` not None)."""
    found = collections.Counter()
    patterns = [(kind, re.compile(pattern, re.I)) for kind, pattern in COPY_PATTERNS]
    author = word_pattern(authors) if authors else None
    for path in reference_files(root):
        text = read(path)
        name = rel(path, root)
        for kind, pattern in patterns:
            if kind == ARCHIVE_WORD_KIND and name.startswith(SDK_SECTION):
                pattern = re.compile(SDK_ARCHIVE_PATTERN, re.I)
            count = len(pattern.findall(text))
            if count:
                found[(name, kind)] += count
        if author:
            count = len(author.findall(text))
            if count:
                found[(name, 'its author')] += count
    return found


def run_all(root=ROOT):
    """Every guard's findings, keys redacted, and which guards ran only in part.

    The copy guard's author half needs the checkout; without it that kind is not computed, and the
    caller has to know, so a pinned author entry is neither reported new nor stale on such a machine.
    """
    people = person_names(root)
    authors = catalogue_authors(catalogue_checkout(root))
    results = {
        'names': name_violations(root, people),
        'copy': copy_violations(root, authors),
    }
    hidden = people | (authors or set())
    redacted = {}
    for guard, counter in results.items():
        redacted[guard] = collections.Counter()
        for (path, kind), count in counter.items():
            redacted[guard][(redact(path, hidden), redact(kind, hidden))] += count
    uncomputed = {'copy': {'its author'}} if authors is None else {}
    return redacted, uncomputed


# The pin


BEGIN = '# BEGIN PINNED: written by tools/reference_guards.py --pin, never by hand\n'
END = '# END PINNED\n'


def render(results):
    lines = [BEGIN, 'PINNED = {\n']
    for guard in GUARDS:
        lines.append('    %r: {\n' % guard)
        for (path, kind), count in sorted(results[guard].items()):
            lines.append('        (%r, %r): %d,\n' % (path, kind, count))
        lines.append('    },\n')
    lines += ['}\n', END]
    return ''.join(lines)


def pin(results, test_file=TEST_FILE):
    text = read(test_file)
    start, end = text.index(BEGIN), text.index(END) + len(END)
    with open(test_file, 'w', encoding='utf-8') as handle:
        handle.write(text[:start] + render(results) + text[end:])


def folder(path):
    """The folder a count is reported under: a model or architecture folder, else the file's folder."""
    parts = path.split('/')
    if parts[:2] in (['reference', 'remotes'], ['reference', 'architectures']) and len(parts) > 3:
        return '/'.join(parts[:3])
    return '/'.join(parts[:-1]) or '(root)'


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    parser.add_argument('--pin', action='store_true', help='rewrite the pinned lists in the test')
    parser.add_argument('--counts', action='store_true', help='print the counts only')
    args = parser.parse_args(argv)
    results, uncomputed = run_all()
    if uncomputed:
        print('not computed, no checkout of the copy was found: the author half of the copy guard')
    if not args.counts:
        for guard in GUARDS:
            for (path, kind), count in sorted(results[guard].items()):
                print('%-9s %s: %s (%d)' % (guard, path, kind, count))
    for guard in GUARDS:
        per_folder = collections.Counter()
        for (path, _), count in results[guard].items():
            per_folder[folder(path)] += count
        print('%s: %d' % (guard, sum(per_folder.values())))
        for name, count in sorted(per_folder.items()):
            print('    %-48s %d' % (name, count))
    if args.pin:
        if uncomputed:
            sys.exit('refusing to pin without the checkout: the author half would be pinned as empty')
        pin(results)
        print('pinned into %s' % rel(TEST_FILE))


if __name__ == '__main__':
    main()
