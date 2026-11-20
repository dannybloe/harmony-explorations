#!/usr/bin/env python3
"""Print why each open requirement of a bench remote is open, so the reasons get read when they may have changed.

    python3 bin/open-reasons.py harmony-700 [harmony-600 ...]

A requirement is ticked by a test and by nothing else, so a tick cannot go out of date. The sentence beside an open
one can: it is written by hand in `packages/base/src/requirements.ts`, and work somewhere else makes it untrue
without touching it. Reading it is the only check there is, so this prints the sentences at the moment they are most
likely to have changed: `.githooks/pre-commit` runs it for every remote whose test notes a commit touches, since
bench work on a remote lands in its test notes. It never fails a commit.

Reads `docs/remote-requirements-evidence.md`, which is generated from that source, and nothing else.
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EVIDENCE = os.path.join(ROOT, 'docs', 'remote-requirements-evidence.md')
# How much of a reason one line shows: enough to recognise it, the whole is in the evidence document.
SHOWN = 150


def model_name(key):
    """`harmony-700` as the evidence document writes it, `Harmony 700`."""
    return ' '.join(word.capitalize() for word in key.split('-'))


def open_reasons(key, text):
    """Every open requirement of one model: its number, what it waits on and the reason, in the document's order."""
    name = model_name(key)
    found = []
    number = None
    for line in text.split('\n'):
        heading = re.match(r'### (R\d+) ', line)
        if heading:
            number = heading.group(1)
            continue
        entry = re.match(r'\* \*\*' + re.escape(name) + r'\*\*, open, waiting on ([^:]+): (.*)', line)
        if entry and number:
            found.append((number, entry.group(1), entry.group(2)))
    return found


def main(keys):
    with open(EVIDENCE, encoding='utf-8') as handle:
        text = handle.read()
    for key in keys:
        reasons = open_reasons(key, text)
        if not reasons:
            continue
        print(f'{model_name(key)}: {len(reasons)} requirements are open. Does every reason below still hold?')
        for number, waits, reason in reasons:
            shown = reason if len(reason) <= SHOWN else reason[:SHOWN - 3] + '...'
            print(f'  {number} ({waits}): {shown}')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
