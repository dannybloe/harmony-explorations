#!/usr/bin/env python3
"""The Harmony 350's drawing carries exactly the scan codes measured on the bench remote.

The drawing's codes are the data of `packages/silhouettes`, read back from the generated keys page of
`reference/remotes/harmony-350/keys.md`. `HEARD` is what the bench Harmony 350 sent while every key was
pressed with an infrared receiver listening, the one code per key whose binding sends what was heard, and
the same codes `packages/bench/test/harmony-300-350/keys350.test.ts` gives the keys. `POWER` is the code
whose binding toggles a device's power, and `FAVOURITES` the five codes that call the number sender, both
read in the configurations. Needs no lab, since both sides are in the repository.
"""
import unittest

import lab
from reference_keys import generated_keys

POWER = 3
FAVOURITES = {2, 8, 9, 11, 34}


#: What the run decided, key by key: the one scan code whose binding, in the maps the key was pressed in,
#: sends what the receiver heard. Each is the code `packages/bench/test/harmony-300-350/keys350.test.ts` gives the key.
HEARD = {
    'VolumeUp': 49, 'VolumeDown': 52, 'VolumeMute': 15, 'ChannelUp': 55, 'ChannelDown': 41, 'PrevChannel': 32,
    'DirectionUp': 51, 'DirectionRight': 31, 'DirectionDown': 42, 'DirectionLeft': 14, 'Select': 50,
    'Exit': 12, 'Guide': 33, 'Info': 36, 'Red': 13, 'Green': 27, 'Yellow': 28, 'Blue': 29,
    'Rewind': 22, 'Play': 44, 'Pause': 46, 'FastForward': 30, 'Record': 23, 'Stop': 40,
    'Number1': 24, 'Number2': 47, 'Number3': 39, 'Number4': 17, 'Number5': 48, 'Number6': 37,
    'Number7': 18, 'Number8': 53, 'Number9': 45, 'Number0': 20, 'Clear': 19, 'Input': 35,
    'Favorite5': 2, 'UpArrow': 25, 'DownArrow': 26, 'SkipBack': 21, 'SkipForward': 38,
}


class TheHarmony350DrawingCarriesTheCodesHeard(unittest.TestCase):
    """The drawing's codes, read back from the generated keys page, are the bench runs' and nothing else.

    The 41 keys `HEARD` names, Power, and the two device keys whose release was heard selecting a device,
    all with this file's footnote; and the nine keys heard on Logitech's compile of the test setup,
    with the footnote of `TheBench350HeardTheTestSetup` above, whose argument is
    `packages/bench/test/harmony-300-350/setup350.test.ts`: the two device keys on the right, Watch TV, Menu, Enter and
    favourites 1 to 4. Needs no lab, since
    both sides are in the repository.
    """

    SETUP = {'CablePc': 1, 'DvdMusic': 4, 'WatchTV': 6, 'Favorite1': 8, 'Favorite2': 9, 'Menu': 10,
             'Favorite3': 11, 'Favorite4': 34, 'Enter': 54}

    def test_the_drawing_carries_exactly_the_codes_heard(self):
        keys = generated_keys('harmony-350')
        drawn = {name: scan for name, (_, _, scan, label) in keys.items() if label == 't-harmony-350-keys-u'}
        setup = {name: scan for name, (_, _, scan, label) in keys.items() if label == 't-harmony-350-setup-u'}
        labels = {label for _, (_, _, scan, label) in keys.items() if scan is not None}
        self.assertEqual(drawn, {**HEARD, 'Power': POWER, 'TvMedia': 5, 'AvrGame': 7})
        self.assertEqual(setup, self.SETUP)
        self.assertEqual(labels, {'t-harmony-350-keys-u', 't-harmony-350-setup-u'})
        # The favourites are the five codes that send a favourite channel, now each on its own key.
        self.assertEqual({setup['Favorite%d' % n] for n in range(1, 5)} | {HEARD['Favorite5']}, FAVOURITES)


if __name__ == '__main__':
    unittest.main()
