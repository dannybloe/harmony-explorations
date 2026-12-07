#!/usr/bin/env python3
"""An open todo item may not carry a measured number that nothing keeps current.

**Why this exists.** On 7 December 2026 a session read the opening paragraph of the checklist of
Logitech's service, `todo/todo-logitech.md`, and told the person it was working with that 631
infrared families "write nothing". That was the figure measured before the work on the composer
began. Four findings since had brought it to 45, each recorded in the archive, and none of them
touched the checklist, so the live plan of record went on stating the starting point as if it were
today's state. The paragraph had no marker for `make facts` to recompute and the old figure was
never put in `docs/superseded.md`, so no check could see it. Both repairs depend on somebody
remembering them at the moment of a finding, which is the step that failed.

**The rule.** In the live todo files, `todo.md` and `todo/*.md` but not `todo/done/`, every number
of three digits or more and every percentage outside a ticked item has to say what kind of number
it is:

* `<!--fact:name-->` after it: a value `tools/facts.py` recomputes, so `make facts` refuses the
  commit the moment it is wrong. This is the form for anything measured that is meant to be current.
* `<!--then-->` after it: a figure deliberately quoted as it was at some moment, the starting point
  of a track or what a run measured, written so it reads as history ("631<!--then--> at the start").

A ticked item is history by being ticked and keeps its numbers as they are. A measurement too heavy
for every commit, such as the census of the whole infrared archive, is not quoted in a todo at all:
its result is recorded in `docs/status.md` with the date it was taken, and the todo points there.

**What is not a measurement and is left alone**, removed before the numbers are looked for: code
in backticks and the targets of links; requirement, section, decision, plan, chapter, step and
item numbers, and the todo's own numbering (`G2.2.3`, `P2.4`, `11.2.1`); dates; model and skin
numbers; HTTP statuses a service answers; addresses in hexadecimal; firmware and software versions. The model numbers are a list, because a
bare "650" in a todo is the remote far more often than a count; a count that happens to equal a
model number is the price, and a small one.

**What it does not catch**: a measured number under 100, such as "45 families". Small numbers in a
todo are mostly choices, "15 devices per compile", and the check would drown in them. If the
check proves too loose the limit can come down; the control below then has to move with it.
"""
import glob
import os
import re
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# The two markers a number may carry. `fact:` is `tools/facts.py`'s; `then` is this rule's own.
MARKED = re.compile(r'<!--(?:fact:[a-z0-9_]+|then)-->')

# A number that has to say what it is: three digits or more, with or without thousands separators,
# or any percentage. The look behind and ahead keep it from matching inside a word, a path, an
# anchor, a version or a decimal.
NUMBER = re.compile(
    r'(?<![\w.#/\-])'
    r'(\d{1,3}(?:,\d{3})+|\d{3,}|\d+(?:\.\d+)?\s?%)'
    r'(?![\w\-]|\.\d)'
)

# Every model number a Harmony on the bench, in the corpus or in Logitech's tables carries. A bare
# one in a todo names the remote.
MODELS = '300|350|360|515|520|525|555|600|610|620|650|655|659|665|670|680|688|700|720|765|785|880|885|890|895|900|950|1000|1100'

MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December'

# What is removed before numbers are looked for, each a kind of number that is not a measurement.
NOT_A_MEASUREMENT = [
    re.compile(r'`[^`\n]*`'),                                   # code, paths and commands
    re.compile(r'\]\([^)\n]*\)'),                               # a link's target
    re.compile(r'<!--(?!fact:|then)[^>]*-->'),                  # any other comment
    re.compile(r'\b[RGPL]\d+(?:\.\d+)*\b'),                     # requirements and the todo's own items
    re.compile(r'\b\d+(?:\.\d+)+\b(?!\s?%)'),                   # step numbers, versions, decimals with a point
    re.compile(r'\b(?:sections?|decisions?|plans?|chapters?|steps?|items?|tests?)\s+\d+'
               r'(?:(?:,|\sand|\sor|\sto)\s+\d+)*', re.IGNORECASE),
    re.compile(r'\bskins?\s+\d+(?:(?:,|\sand|\sor)\s+\d+)*', re.IGNORECASE),  # skin numbers
    re.compile(r'\b(?:answers?|answered|with|status)\s+(?:200|202|304|403|404|405|500|502)\b'),  # HTTP answers
    re.compile(r'\b\d{1,2}\s+(?:%s)\s+\d{4}\b' % MONTHS),       # dates
    re.compile(r'\b(?:%s)\s+\d{4}\b' % MONTHS),
    re.compile(r'\b\d{4}-\d{2}-\d{2}\b'),
    re.compile(r'(?<![\d,])\b20[2-3]\d\b(?![\d,%])'),           # a year alone, as when a date breaks across lines
    re.compile(r'\b0x[0-9A-Fa-f]+\b'),                          # addresses
    re.compile(r'(?<!\d)(?<!\d,)\b(?:%s)\b(?!\d|,\d|\s?%%)' % MODELS),  # model numbers
]

# The live todo files: the root one and the checklists beside it, never the finished tracks.
def live_files():
    """The todo files whose open items are the plan of record, by path from the root."""
    paths = [os.path.join(ROOT, 'todo.md')]
    paths += sorted(glob.glob(os.path.join(ROOT, 'todo', '*.md')))
    return paths


ITEM = re.compile(r'^(\s*)- \[([ xX])\]')


def open_lines(text):
    """Every line of a todo file that is not inside a ticked item, with its number from 1.

    A ticked item reaches over the lines indented under it, its continuation and its sub-items,
    which by the rule that a parent follows its children are ticked too. A line at the same or a
    lesser indent, or any line that is not indented at all, ends it.
    """
    ticked_at = None

    for number, line in enumerate(text.split('\n'), 1):
        indent = len(line) - len(line.lstrip(' '))
        item = ITEM.match(line)

        if ticked_at is not None and line.strip() and indent <= ticked_at:
            ticked_at = None

        if item is not None and ticked_at is None:
            if item.group(2).lower() == 'x':
                ticked_at = len(item.group(1))
                continue

        if ticked_at is None:
            yield number, line


def unmarked_numbers(line):
    """The numbers of a line that need a marker and carry none, in the order they stand."""
    found = []
    text = line

    for kind in NOT_A_MEASUREMENT:
        text = kind.sub(lambda match: ' ' * len(match.group(0)), text)

    for match in NUMBER.finditer(text):
        after = line[match.end():]
        if MARKED.match(after):
            continue
        found.append(match.group(1))

    return found


def offending(paths):
    """Every unmarked number in the open lines of the given files, as `path:line: numbers`."""
    out = []

    for path in paths:
        with open(path, encoding='utf-8') as handle:
            text = handle.read()

        for number, line in open_lines(text):
            numbers = unmarked_numbers(line)
            if numbers:
                out.append('%s:%d: %s' % (os.path.relpath(path, ROOT), number, ', '.join(numbers)))

    return out


class AnOpenTodoCarriesNoUnmarkedMeasurement(unittest.TestCase):

    def test_no_open_line_of_a_live_todo_carries_an_unmarked_number(self):
        found = offending(live_files())
        self.assertEqual(found, [], 'mark each as <!--fact:name--> or <!--then-->, or point at '
                                    'docs/status.md:\n' + '\n'.join(found))

    def test_the_control_the_paragraph_that_misled_is_found(self):
        # The opening paragraph of the checklist of Logitech's service as it stood on 7 December
        # 2026, which stated the starting point of the composer's work as today's gap.
        before = ('**How big the gap was**, measured with the composer\'s own test over every command in the '
                  'archive: 46 infrared families\nwrite completely, 10 write except for 231 commands, and 631 '
                  'write nothing. Those 631 hold 391507 of the database\'s\n2067863 commands, and 10046 of its '
                  '54118 code sets have no command that writes.')
        found = [one for _, line in open_lines(before) for one in unmarked_numbers(line)]

        self.assertEqual(found, ['231', '631', '631', '391507', '2067863', '10046', '54118'])

    def test_the_control_a_marked_number_and_a_ticked_item_pass_and_an_open_one_does_not(self):
        text = '\n'.join([
            '- [x] 1.1 Measured 2631 mV on the 600',
            '  - [x] 1.1.1 and 4395 files',
            '- [ ] 1.2 Left: 631<!--then--> at the start, 2082744<!--fact:composed--> now',
            '- [ ] 1.3 The Harmony 650 and 700 on 2.8, section 348, R72, `0x030000`, 7 December 2026',
            '- [ ] 1.4 Still 1740 commands',
            '  and 99.8% of them',
        ])
        found = [(number, unmarked_numbers(line)) for number, line in open_lines(text)]
        found = [(number, numbers) for number, numbers in found if numbers]

        self.assertEqual(found, [(5, ['1740']), (6, ['99.8%'])])


if __name__ == '__main__':
    unittest.main()
