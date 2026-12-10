"""
The Harmony 880 Pro's drawing carries the scan codes its keys raised on a contributed unit, the 885's by place.

**Measured on a unit, not ours.** A contributor ran the key page, `reference/key-reader/`, on their own Harmony 880
Pro and sent the page's report, which the lab holds as `h880pro_contributed_keys`: 54 keys asked and 54 confirmed.
Glow is never asked, so it carries no code.

* **Against the bench 885s' codes by place**, with the drawing, `packages/silhouettes/src/models/h880pro.ts`,
  deciding which 885 key each 880 Pro key replaces: all 54 agree, the six keys the 880 Pro prints differently
  among them.
* **Against the drawing**, read back from the generated keys page: the 880 Pro's carries exactly these codes and
  none for Glow, and the Harmony 890 Pro's, the same face on another platform, carries none.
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
    'Sound': 11, 'Device': 10, 'Media': 38, 'Picture': 40,
    'VolumeUp': 13, 'DirectionUp': 16, 'ChannelUp': 37, 'DirectionLeft': 14, 'Select': 33,
    'DirectionRight': 35, 'VolumeDown': 15, 'DirectionDown': 34, 'ChannelDown': 36,
    'VolumeMute': 20, 'DownArrow': 19, 'UpArrow': 60, 'PrevChannel': 52,
    'Menu': 17, 'Exit': 18, 'Guide': 50, 'Info': 51,
    'Stop': 21, 'SkipBack': 24, 'SkipForward': 53, 'Play': 56, 'Record': 22, 'Rewind': 23,
    'FastForward': 54, 'Pause': 55,
    'Number1': 25, 'Number2': 57, 'Number3': 58, 'Number4': 26, 'Number5': 61, 'Number6': 59,
    'Number7': 29, 'Number8': 27, 'Number9': 62, 'Clear': 31, 'Number0': 32, 'Enter': 63,
}

#: The six keys the 880 Pro prints otherwise, by the 885 key whose place each takes, as `h880pro.ts` draws them.
PLACE_ON_885 = {
    'Sound': 'VolumeMute', 'Picture': 'PrevChannel',
    'VolumeMute': 'Red', 'DownArrow': 'Green', 'UpArrow': 'Yellow', 'PrevChannel': 'Blue',
}

SVG_KEY = re.compile(r'<g class="key-group" [^>]*data-name="(\w+)"[^>]*>')
SVG_SCAN = re.compile(r'data-scan="(\d+)"')


def drawn(svg):
    """{name: code or None} of every key in a generated drawing."""
    with open(os.path.join(ROOT, 'reference', 'silhouettes', svg), encoding='utf-8') as f:
        text = f.read()
    out = {}
    for m in SVG_KEY.finditer(text):
        scan = SVG_SCAN.search(m.group(0))
        out[m.group(1)] = int(scan.group(1)) if scan else None
    return out


def codes_885():
    """The 885 drawing's codes by key name, the table `h885.ts` holds to the bench units' measurement."""
    with open(os.path.join(ROOT, 'packages', 'silhouettes', 'src', 'models', 'h885.ts'), encoding='utf-8') as f:
        source = f.read()
    body = source[source.index('const CODES'):]
    body = body[:body.index('};')]
    return {k: int(v) for k, v in re.findall(r'(\w+): (\d+)', body)}


class TheCodesAreThe885sByPlace(unittest.TestCase):

    def test_every_key_raises_the_code_of_the_885_key_in_its_place(self):
        bench = codes_885()
        self.assertEqual({n: bench[PLACE_ON_885.get(n, n)] for n in MEASURED}, MEASURED)

    def test_the_six_printed_otherwise_are_the_ones_whose_885_name_differs(self):
        bench = codes_885()
        moved = {n for n in MEASURED if n in bench and bench[n] != MEASURED[n]}
        self.assertEqual(moved, {'VolumeMute', 'PrevChannel'})
        self.assertEqual(set(MEASURED) - set(bench), {'Sound', 'Picture', 'DownArrow', 'UpArrow'})

    def test_the_54_codes_are_the_885s_55_without_glow(self):
        bench = codes_885()
        self.assertEqual(sorted(MEASURED.values()), sorted(c for n, c in bench.items() if n != 'Glow'))


class TheDrawing(unittest.TestCase):

    def test_the_880_pro_drawing_carries_exactly_these_codes_and_glow_none(self):
        keys = drawn('h880pro.svg')
        self.assertEqual(len(keys), 55)
        self.assertEqual({n: c for n, c in keys.items() if c is not None}, MEASURED)
        self.assertIsNone(keys['Glow'])

    def test_the_890_pro_drawing_carries_no_code(self):
        keys = drawn('h890pro.svg')
        self.assertEqual(len(keys), 55)
        self.assertEqual([n for n, c in keys.items() if c is not None], [])


if __name__ == '__main__':
    unittest.main()
