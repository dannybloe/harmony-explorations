#!/usr/bin/env python3
"""
The Harmony 880's drawing carries the scan codes its keys raised on the bench unit, and they are the 885's by place.

**Measured on a unit.** The key page, `reference/key-reader/`, read the bench Harmony 880 over its cable; its log is
the lab's `h880_keys_keypage`. `MEASURED` is the code each printed key raised while held, 52 keys asked by name,
and `GLOW` the one code the free pressing raised for Glow, which the page never asks for.

* **Against the bench 885s' codes**, `MEASURED` in `test_harmony_880_keys.py`: every key the two faces share raised
  the 885's code for it, and the two chevron keys raised 20 and 52, the codes of the 885's Red and Blue, whose
  place they take.
* **Against the drawing**, `packages/silhouettes/src/models/h880.ts`, read back from the generated keys page: it
  carries exactly these codes, Glow's among them, and no candidate.
"""
import os
import re
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import lab  # noqa: E402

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

SVG_KEY = re.compile(r'<g class="key-group" [^>]*data-name="(\w+)"[^>]*>')
SVG_SCAN = re.compile(r'data-scan="(\d+)"')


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


class TheCodesAgainstWhatIsIndependentOfThem(unittest.TestCase):

    def test_every_key_the_885_has_raised_the_885s_code_and_the_chevrons_red_and_blue(self):
        bench = codes_885()
        self.assertEqual({n: bench[PLACE_ON_885.get(n, n)] for n in MEASURED}, MEASURED)
        self.assertEqual(bench['Glow'], GLOW)
        self.assertEqual(set(MEASURED) - set(bench), {'UpArrow', 'DownArrow'})


class TheDrawing(unittest.TestCase):

    def test_the_880_drawing_carries_exactly_these_codes_glow_s_among_them_and_no_candidates(self):
        codes, candidates = drawn('h880.svg')
        self.assertEqual(len(codes), 53)
        self.assertEqual(codes, {**MEASURED, 'Glow': GLOW})
        self.assertEqual({n: c for n, c in candidates.items() if c is not None}, {})


if __name__ == '__main__':
    unittest.main()
