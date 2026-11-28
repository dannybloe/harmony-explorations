#!/usr/bin/env python3
"""
Which printed key of a Harmony 880 raises which scan code, measured on the bench unit with the key page.

**Measured on a unit.** The key page, `reference/key-reader/`, read the bench Harmony 880 over its cable, and its
log, pasted as the page wrote it, is the lab's `h880_keys_keypage`. The remote reported skin 15 and firmware 4.4.
The page asks for each key by name and keeps the code the remote reports while it is held; it asked for 52 keys,
every key of the drawing but Glow, which it never asks for, since pressing Glow while an 885's keys were read
dropped the connection. Glow was pressed in the page's free pressing before the named keys, where the page lists
every code raised that the drawing then gave no key: 41 is among them. **The second pass, which confirms each
key, was not run**: the log says 0 of 52 confirmed and names no code the map lacks.

"The presses that did not fit" are the page's record of a press it set aside: five are a key pressed that already
had its code while another was asked, wrong keys pressed and pressed again correctly, and three are presses of 5
right after an 8, which the page dropped together with the 8 before asking again. None of them is a code the
named keys do not account for.

**Sources checked before the work**: `reference/remotes/harmony-885/keys.md`, whose 880 section gave 29 keys the
codes Logitech's compiles for skin 15 name and left the two chevron keys between 20 and 52;
`tests/harmony_880_885/test_harmony_880_keys.py`, that naming, scored on the 885's units;
`tests/harmony_880_885/test_harmony_885_keys.py`, the 885's codes measured on two bench units, and its reading
that the 880's application carries the 885's key routines byte for byte; `tests/harmony_880_885/test_harmony_880pro_keys.py`,
the same page on an 880 Pro; `packages/silhouettes/src/models/h880.ts`, which places the 880's keys on the
885's shapes. Logitech's clients hold no key map, decision 2, so the firmware and units are the only sources.

## The closures

The codes are read off this unit. What they are held against is independent of it:

* **The bench 885s' codes**: every key the two faces share raised the code the 885s raised for it, 51 keys. The
  two chevron keys raised 20 and 52, the codes of the 885's Red and Blue, the outer two of the four colour keys
  whose place the chevrons take, and the left key, printed with an up chevron, raised 20. So on this platform a
  key raises the code of its place, as the 880 Pro showed.
* **The configuration's key table**, read off the same unit's flash but written by Logitech's service: its 53 press
  codes are exactly the 52 the named keys raised and Glow's 41, so the eleven codes no key raised are the eleven the
  table leaves empty.
* **Logitech's compiles for skin 15**, two contributors' configurations: the 29 keys they name each raised the code
  they name it on, 29 of 29. They had put a device's previous command on 20 and its next on 52, which is the up
  chevron and the down chevron.

A contributor's legend of an 880's circuit board names 20 the down arrow and 56 the up arrow. The unit raised 20
for the up chevron, 52 for the down chevron and 56 for Play, so the legend is wrong on both chevrons, as the
compiles had already found it wrong on Info, Fwd, Pause and Play.

**Scope.** One unit of the Harmony 880, pressed once, every key asked by name with no confirming pass. The 885 is
covered by its own units and the 880 Pro by its contributor's.
"""
import os
import re
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import lab  # noqa: E402
from harmony import gspm  # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')

#: Every key the page asked for, under the drawing's names, and the code the remote raised for it.
MEASURED = {
    'AllOff': 2, 'Activities': 1, 'Help': 3,
    'ScreenLeft1': 5, 'ScreenRight1': 45, 'ScreenLeft2': 6, 'ScreenRight2': 46,
    'ScreenLeft3': 7, 'ScreenRight3': 48, 'ScreenLeft4': 8, 'ScreenRight4': 44,
    'ScreenPrev': 12, 'ScreenNext': 43,
    'VolumeMute': 11, 'Device': 10, 'Media': 38, 'PrevChannel': 40,
    'VolumeUp': 13, 'DirectionUp': 16, 'ChannelUp': 37, 'DirectionLeft': 14, 'Select': 33,
    'DirectionRight': 35, 'VolumeDown': 15, 'DirectionDown': 34, 'ChannelDown': 36,
    'UpArrow': 20, 'DownArrow': 52,
    'Menu': 17, 'Exit': 18, 'Guide': 50, 'Info': 51,
    'Stop': 21, 'SkipBack': 24, 'SkipForward': 53, 'Play': 56, 'Record': 22, 'Rewind': 23,
    'FastForward': 54, 'Pause': 55,
    'Number1': 25, 'Number2': 57, 'Number3': 58, 'Number4': 26, 'Number5': 61, 'Number6': 59,
    'Number7': 29, 'Number8': 27, 'Number9': 62, 'Clear': 31, 'Number0': 32, 'Enter': 63,
}

#: Glow, never asked by name, raised in the free pressing: the one code of the key table no asked key raised.
GLOW = 41

#: The two chevron keys by the 885 colour key at the outer end of the place each takes.
PLACE_ON_885 = {'UpArrow': 'Red', 'DownArrow': 'Blue'}

KEY_LINE = re.compile(r'^(\w+) \(.*\): (\d+)$')
SVG_KEY = re.compile(r'<g class="key-group" [^>]*data-name="(\w+)"[^>]*>')
SVG_SCAN = re.compile(r'data-scan="(\d+)"')


def report():
    """(the lines outside the key list, {name: code}, the lines that did not fit) of the key page's log."""
    text = lab.load('h880_keys_keypage').decode('utf-8')
    head, _, rest = text.partition('keys, in the order asked:')
    asked, _, tail = rest.partition('presses that did not fit:')
    keys = {}
    for line in asked.splitlines():
        m = KEY_LINE.match(line.strip())
        if m:
            assert m.group(1) not in keys, f'{m.group(1)} asked twice'
            keys[m.group(1)] = int(m.group(2))
    misfits = [line.strip() for line in tail.split('key map check')[0].splitlines() if line.strip()]
    return head + tail, keys, misfits


def free_pressing(head):
    """The codes the free pressing raised that the drawing gave no key at the time."""
    line = next(one for one in head.splitlines() if one.startswith('key test, codes no key on the drawing has:'))
    return [int(c) for c in line.split(':', 1)[1].split(',')]


def drawn(svg):
    """{name: code or None} and {name: candidates or None} of every key in a generated drawing."""
    with open(os.path.join(ROOT, 'reference', 'silhouettes', svg), encoding='utf-8') as f:
        text = f.read()
    codes, candidates = {}, {}
    for m in SVG_KEY.finditer(text):
        scan = SVG_SCAN.search(m.group(0))
        codes[m.group(1)] = int(scan.group(1)) if scan else None
        listed = re.search(r'data-scan-candidates="([\d ]+)"', m.group(0))
        candidates[m.group(1)] = listed.group(1) if listed else None
    return codes, candidates


def codes_885():
    """The 885 drawing's codes by key name, the table `h885.ts` holds to the bench units' measurement."""
    with open(os.path.join(ROOT, 'packages', 'silhouettes', 'src', 'models', 'h885.ts'), encoding='utf-8') as f:
        source = f.read()
    body = source[source.index('const CODES'):]
    body = body[:body.index('};')]
    return {k: int(v) for k, v in re.findall(r'(\w+): (\d+)', body)}


class TheKeyPagesLog(unittest.TestCase):

    def setUp(self):
        lab.require('h880_keys_keypage')

    def test_the_page_read_an_880_on_skin_15_and_firmware_4_4(self):
        head, _, _ = report()
        self.assertIn('model chosen: Harmony 880', head)
        self.assertIn('remote reported: Harmony 880, skin 15, firmware 4.4', head)

    def test_every_key_asked_raised_the_measured_code(self):
        _, keys, _ = report()
        self.assertEqual(keys, MEASURED)
        self.assertEqual(len(set(keys.values())), 52, 'no code twice')

    def test_glow_was_not_asked_and_raised_41_in_the_free_pressing(self):
        head, keys, _ = report()
        self.assertNotIn('Glow', keys)
        self.assertIn('key test: 51 different keys answered', head)
        free = free_pressing(head)
        self.assertIn(GLOW, free)
        self.assertNotIn(GLOW, keys.values())
        # Every other code the free pressing raised beyond the drawing's then codes is a named key's.
        self.assertEqual(set(free) - {GLOW} - set(keys.values()), set())

    def test_the_presses_that_did_not_fit_are_wrong_keys_and_three_fives_after_an_eight(self):
        _, keys, misfits = report()
        self.assertEqual(len(misfits), 8)
        already = [m for m in misfits if 'already the code of' in m]
        self.assertEqual(len(already), 5)
        for line in already:
            code, _, rest = line.partition(': already the code of ')
            self.assertEqual(keys[rest.split()[0]], int(code), line)
        dropped = [m for m in misfits if m not in already]
        self.assertEqual(dropped, ['61: the second press, after 27 while Number5 was asked; both were dropped'] * 3)

    def test_the_confirming_pass_was_not_run(self):
        head, _, _ = report()
        self.assertIn('key map check: 0 of 52 learned keys confirmed', head)
        self.assertIn('key map check, codes the map does not have: none', head)


class TheCodesAgainstWhatIsIndependentOfThem(unittest.TestCase):

    def test_every_key_the_885_has_raised_the_885s_code_and_the_chevrons_red_and_blue(self):
        bench = codes_885()
        self.assertEqual({n: bench[PLACE_ON_885.get(n, n)] for n in MEASURED}, MEASURED)
        self.assertEqual(bench['Glow'], GLOW)
        self.assertEqual(set(MEASURED) - set(bench), {'UpArrow', 'DownArrow'})

    def test_the_53_codes_are_exactly_the_configurations_press_codes(self):
        lab.require('h880_asfound_config')
        container = gspm.parse(lab.load('h880_asfound_config'))
        press = {k.event_code & gspm.SCAN_MASK for k in container.keys if k.event_type == gspm.EVENT_PRESS}
        self.assertEqual(press, set(MEASURED.values()) | {GLOW})
        self.assertEqual(sorted(set(range(1, 65)) - press), [4, 9, 19, 28, 30, 39, 42, 47, 49, 60, 64])

    def test_the_board_legend_s_two_arrows_are_not_the_chevrons(self):
        import csv
        import io
        from harmony_880_885.test_harmony_885_keys import by_name
        (raw,) = by_name('880-key-legend.csv')
        first = {}
        for row in csv.reader(io.StringIO(raw.decode('utf-8'))):
            if len(row) == 2 and re.fullmatch(r'K\d+', row[0]):
                first.setdefault(int(row[0][1:]), row[1])
        self.assertEqual((first[20], first[56]), ('Arrow Down (Below D-Pad)', 'Arrow Up (Below D-Pad)'))
        self.assertEqual((MEASURED['UpArrow'], MEASURED['DownArrow'], MEASURED['Play']), (20, 52, 56))

    def test_the_29_keys_logitech_s_compiles_name_raised_the_code_they_name(self):
        from harmony_880_885.test_harmony_880_keys import ESTABLISHED_880
        self.assertEqual(len(ESTABLISHED_880), 29)
        self.assertEqual({k: MEASURED[k] for k in ESTABLISHED_880}, ESTABLISHED_880)


class TheDrawing(unittest.TestCase):

    def test_the_880_drawing_carries_exactly_these_codes_glow_s_among_them_and_no_candidates(self):
        codes, candidates = drawn('h880.svg')
        self.assertEqual(len(codes), 53)
        self.assertEqual(codes, {**MEASURED, 'Glow': GLOW})
        self.assertEqual({n: c for n, c in candidates.items() if c is not None}, {})

    def test_the_left_chevron_key_raises_20(self):
        """The drawing places `UpArrow` left of `DownArrow`, `tests/firmware/test_silhouettes.py`."""
        self.assertEqual((MEASURED['UpArrow'], MEASURED['DownArrow']), (20, 52))


if __name__ == '__main__':
    unittest.main()
