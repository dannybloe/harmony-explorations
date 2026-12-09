"""
The reference names no person and no copy of Logitech's device database: plan 009 section 5, decision 25.

Two guards, each defined once in `tools/reference_guards.py` and each run here in full:

1. **No person.** The names come from this repository's commit authors and the contributor headings of
   `docs/checksums.md`, read at run time, so this file names nobody, which the last test here checks.
2. **No copy of Logitech's device database.** Its repository, its checkout, the variable that locates
   it, decision 15, "the archive" in the sense of the copy, and its author, read from the checkout's
   own commits when `packages/lab` finds it. Everything but the author applies without the checkout.

**One narrowing, by kind, with the reason beside it in the guards.** The API's parameters name the device archive,
so in `reference/sdk/` the bare word `archive` is not counted while "catalogue, archived", a path to the converter's
modules and "the infrared archive" still are, which
`test_the_sdk_section_passes_the_word_archive_and_nothing_else_of_the_copy` holds.

**The pinned lists, and why they may only shrink.** The reference was not clean when these guards were
written, and was cleaned file by file afterwards. So `PINNED` below holds exactly what each
guard finds today, as counts per file and per kind, written by `tools/reference_guards.py --pin`. Two
tests per guard hold it to that:

* `..._finds_nothing_beyond_its_pinned_list` fails on a file or kind not on the list and on a count
  that rose: nothing new gets into the reference.
* `..._pinned_list_has_only_shrunk` fails when a count fell and the list did not follow. That is the
  moment to run `--pin`: the list then shrinks, and reading its diff shows what a step removed.

**The list may only ever shrink.** A pin that adds an entry or raises a count is a violation being
waved through and must not be committed; the fix is in the document, not here. A person's name never
reaches a key: `redact` turns a key holding one into a digest.

**Each guard was shown failing before it was relied on**, twice over. Once on the real tree, by
planting one violation per guard in a reference page and watching the first test fail. And
permanently, in `PlantedViolations`: each checker is run
over a small synthetic tree holding one violation of each kind it knows, and must report every one of
them and nothing on the clean twin. A guard whose checker went blind would pass its pinned list
trivially, which is the failure that class exists to catch.
"""
import collections
import os
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools'))

import reference_guards as guards  # noqa: E402

# BEGIN PINNED: written by tools/reference_guards.py --pin, never by hand
PINNED = {
    'names': {
    },
    'copy': {
    },
}
# END PINNED

_RESULTS = None


def results():
    """Every guard's findings over the real tree, computed once for the whole module."""
    global _RESULTS
    if _RESULTS is None:
        _RESULTS = guards.run_all()
    return _RESULTS


def compare(found, pinned, uncomputed=()):
    """(new, stale): entries above their pinned count, and pinned entries now below it.

    Kinds in `uncomputed` were not looked for on this machine and are left out of both directions.
    """
    found = {k: v for k, v in found.items() if k[1] not in uncomputed}
    pinned = {k: v for k, v in pinned.items() if k[1] not in uncomputed}
    new = sorted((k, pinned.get(k, 0), v) for k, v in found.items() if v > pinned.get(k, 0))
    stale = sorted((k, v, found.get(k, 0)) for k, v in pinned.items() if found.get(k, 0) < v)
    return new, stale


def describe(rows):
    return '\n'.join('%s: %s, pinned %d, found %d' % (path, kind, was, now)
                     for (path, kind), was, now in rows)


class GuardsAgainstThePinnedList(unittest.TestCase):
    """The real tree against `PINNED`, two tests per guard."""

    def check(self, guard):
        found, uncomputed = results()
        new, stale = compare(found[guard], PINNED.get(guard, {}), uncomputed.get(guard, ()))
        return new, stale

    def assert_nothing_new(self, guard):
        new, _ = self.check(guard)
        self.assertEqual(new, [], 'new %s violations, fix the document rather than the pin:\n%s'
                         % (guard, describe(new)))

    def assert_only_shrunk(self, guard):
        _, stale = self.check(guard)
        self.assertEqual(stale, [], '%s violations were removed: run tools/reference_guards.py --pin '
                         'so the list shrinks with them:\n%s' % (guard, describe(stale)))

    def test_names_finds_nothing_beyond_its_pinned_list(self):
        self.assert_nothing_new('names')

    def test_names_pinned_list_has_only_shrunk(self):
        self.assert_only_shrunk('names')

    def test_copy_finds_nothing_beyond_its_pinned_list(self):
        self.assert_nothing_new('copy')

    def test_copy_pinned_list_has_only_shrunk(self):
        self.assert_only_shrunk('copy')

    def test_the_pin_holds_every_guard_and_nothing_else(self):
        """A guard missing from `PINNED` would be compared against an empty list and look clean."""
        self.assertEqual(sorted(PINNED), sorted(guards.GUARDS))

    def test_the_comparison_reports_both_directions(self):
        """`compare` itself: one entry risen, one new, one fallen, one gone, one unchanged."""
        pinned = {('a', 'x'): 2, ('b', 'x'): 1, ('c', 'x'): 3, ('d', 'x'): 1}
        found = collections.Counter({('a', 'x'): 3, ('e', 'x'): 1, ('c', 'x'): 1, ('d', 'x'): 1})
        new, stale = compare(found, pinned)
        self.assertEqual([k for k, _, _ in new], [('a', 'x'), ('e', 'x')])
        self.assertEqual([k for k, _, _ in stale], [('b', 'x'), ('c', 'x')])
        self.assertEqual(compare(found, pinned, uncomputed=('x',)), ([], []))


def write(root, relative, text):
    path = os.path.join(root, relative)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as handle:
        handle.write(text)
    return path


# A token no person carries, standing in for a name, so the controls name nobody either.
NOT_A_NAME = 'qwxyzzyv'


class PlantedViolations(unittest.TestCase):
    """Every checker on a synthetic tree: each planted violation found, the clean twin silent."""

    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.root = self.temporary.name

    def tearDown(self):
        self.temporary.cleanup()

    def kinds(self, counter):
        return sorted({kind for _, kind in counter})

    def test_the_sdk_section_passes_the_word_archive_and_nothing_else_of_the_copy(self):
        """The bare word passes in the section; the rest of its kind, and every other kind, is counted there."""
        write(self.root, 'reference/sdk/guide.md', 'The device archive, `BuildSources.archive`, an archive source.\n')
        self.assertEqual(dict(guards.copy_violations(self.root, authors=None)), {})
        write(self.root, 'reference/sdk/guide.md', (
            'The infrared archive; the catalogue, archived; '
            '[the converter](../../packages/config/src/catalogue/archive.ts); cloned from logitech-harmony-ir-archive.\n'))
        self.assertEqual(dict(guards.copy_violations(self.root, authors=None)), {
            ('reference/sdk/guide.md', 'its checkout'): 1,
            ('reference/sdk/guide.md', 'the archive, meaning the copy'): 2,
            ('reference/sdk/guide.md', 'its repository'): 1})

    def test_names(self):
        write(self.root, 'reference/clean.md', 'Nobody here.\n')
        write(self.root, 'reference/page.md', 'As %s said.\n' % NOT_A_NAME.capitalize())
        found = guards.name_violations(self.root, people={NOT_A_NAME})
        self.assertEqual(dict(found), {('reference/page.md', 'a person'): 1})
        self.assertEqual(guards.redact('by %s' % NOT_A_NAME, {NOT_A_NAME})[:9], 'redacted ')
        self.assertEqual(guards.redact('by nobody', {NOT_A_NAME}), 'by nobody')

    def test_names_come_from_the_contributor_headings(self):
        write(self.root, 'docs/checksums.md', '## Contributed by %s, a date\n' % NOT_A_NAME)
        self.assertIn(NOT_A_NAME, guards.person_names(self.root))

    def test_copy(self):
        write(self.root, 'reference/clean.md', (
            'The metadata archive, an archived package, archive section 3, the findings archive.\n'))
        write(self.root, 'reference/page.md', (
            'Cloned from logitech-harmony-ir-archive, located by HARMONY_IR_ARCHIVE under decision 15, '
            'the infrared archive by %s; the archive names it.\n' % NOT_A_NAME))
        with_author = guards.copy_violations(self.root, authors={NOT_A_NAME})
        self.assertEqual({path for path, _ in with_author}, {'reference/page.md'})
        self.assertEqual(self.kinds(with_author),
                         sorted([kind for kind, _ in guards.COPY_PATTERNS] + ['its author']))
        without = guards.copy_violations(self.root, authors=None)
        self.assertNotIn('its author', self.kinds(without))
        self.assertEqual(len(self.kinds(without)), len(guards.COPY_PATTERNS))

class ThisGuardNamesNobody(unittest.TestCase):
    """Plan 009 section 5: the names are read at run time, so the guard's own files carry none."""

    def test_neither_the_test_nor_the_script_names_a_person(self):
        people = guards.person_names()
        authors = guards.catalogue_authors(guards.catalogue_checkout()) or set()
        pattern = guards.word_pattern(people | authors)
        self.assertIsNotNone(pattern, 'no names were read, so this checks nothing')
        for path in (os.path.abspath(__file__), os.path.join(ROOT, 'tools', 'reference_guards.py')):
            with open(path, encoding='utf-8') as handle:
                self.assertEqual(pattern.findall(handle.read()), [], path)


if __name__ == '__main__':
    unittest.main()
