"""The Harmony 665's drawing, held to the columns its keys reported on the device.

A remote on USB reports the matrix **column** a pressed button reads, a quarter of its scan code, and not
the code itself. The table below is that measurement for the bench Harmony 665. Each scan code the 665's
drawing carries, read back from the generated keys page of `packages/silhouettes`, has to sit in the column
its own key reported: a code in another column fails, and a table shifted by one key fails on most of them.
The table is held to Logitech's compile read off the same unit first: the columns its 54 codes imply add up
to the census.
"""
import unittest

import lab


MATRIX_COLUMNS = 4


def column_of(scan_code):
    """The column a scan code implies, from the scanner's own `row * 4 + column`."""
    return (scan_code - 1) % MATRIX_COLUMNS + 1


# The bench Harmony 665, application 0.5, pressed while `packages/usb/bin/watch-columns.ts` read PORTB
# over READ_MISC selector 0x07: one row per button with the column it reported. The log, the lab's
# `reads/20261126T1112Z-h665-watch-columns.log`, holds 59 presses for these 54 buttons, aligned by a
# script rather than by eye; the repeated presses are a check of Menu and a second pass of the colour
# and page keys, and these rows are the last press of each.
H665_BUTTON_COLUMNS = (
    ('Menu', 2), ('Info', 4), ('Exit', 4), ('Guide', 1), ('up', 2), ('down', 3),
    ('red', 1), ('green', 1), ('yellow', 4), ('blue', 1),
    ('volume up', 2), ('volume down', 3), ('channel up', 3), ('channel down', 4),
    ('pad up', 2), ('pad left', 4), ('OK', 3), ('pad right', 1), ('pad down', 2),
    ('mute', 4), ('back', 3), ('rewind', 2), ('fast forward', 2),
    ('replay', 1), ('skip', 2),
    ('play', 4), ('pause', 2), ('record', 3), ('stop', 4),
    ('1', 4), ('2', 3), ('3', 3), ('4', 1), ('5', 4),
    ('6', 1), ('7', 2), ('8', 1), ('9', 1), ('0', 4),
    ('clear', 3), ('enter', 2),
    ('screen left top', 4), ('screen left bottom', 1),
    ('screen right top', 2), ('screen right bottom', 2),
    ('devices', 1), ('page left', 3), ('page right', 3),
    ('watch TV', 1), ('watch a movie', 1), ('listen to music', 3),
    ('more activities', 4), ('help', 3), ('power', 2),
)

# The key of the 665's drawing each button is, by the label printed on it, for the buttons whose
# drawn key carries a scan code: 52 of the 54. The other two, the page keys below the screen, carry none.
H665_DRAWN_KEY = {
    'Menu': 'Menu', 'Info': 'Info', 'Exit': 'Exit', 'Guide': 'Guide', 'up': 'UpArrow',
    'down': 'DownArrow', 'red': 'Red', 'green': 'Green', 'yellow': 'Yellow', 'blue': 'Blue',
    'volume up': 'VolumeUp', 'volume down': 'VolumeDown', 'channel up': 'ChannelUp',
    'channel down': 'ChannelDown', 'pad up': 'DirectionUp', 'pad left': 'DirectionLeft',
    'OK': 'Select', 'pad right': 'DirectionRight', 'pad down': 'DirectionDown',
    'mute': 'VolumeMute', 'back': 'PrevChannel', 'rewind': 'Rewind',
    'fast forward': 'FastForward', 'replay': 'SkipBack', 'skip': 'SkipForward', 'play': 'Play',
    'pause': 'Pause', 'record': 'Record', 'stop': 'Stop', '1': 'Number1', '2': 'Number2',
    '3': 'Number3', '4': 'Number4', '5': 'Number5', '6': 'Number6', '7': 'Number7',
    '8': 'Number8', '9': 'Number9', '0': 'Number0', 'clear': 'NumberPlus', 'help': 'Help',
    'screen left top': 'ScreenUpperLeft', 'screen right top': 'ScreenUpperRight',
    'screen left bottom': 'ScreenLowerLeft', 'screen right bottom': 'ScreenLowerRight', 'devices': 'ScreenSelect',
    'watch TV': 'WatchTV', 'watch a movie': 'WatchAMovie', 'listen to music': 'ListenToMusic',
    'more activities': 'MoreActivities', 'power': 'AllOff', 'enter': 'Enter',
}


class TestTheHarmony665Keypad(unittest.TestCase):
    """The bench Harmony 665's keypad against Logitech's compile and against its drawing.

    The census closes on the compile read off the same unit: the columns its 54 codes imply are the
    columns the presses reported. Then each of the 52 codes the 665's drawing carries sits in the column
    the 665 reported for that key. A code in the right column could still be the wrong code in that
    column, which is why the two page keys, which share a column and its two codes left, carry none.
    Enter's code is the other way round, the one code of its column left, so for Enter the check holds
    only that the table and the drawing agree.
    """

    def test_the_census_matches_the_config_read_off_the_same_unit(self):
        """The closure on the 665 itself: the presses against Logitech's compile read off the unit."""
        import collections

        from harmony import gspm

        lab.require('h665_asfound_config')
        container = gspm.parse(lab.load('h665_asfound_config'))
        codes = sorted({k.scan_code for k in container.keys if k.is_keypad})
        self.assertEqual(codes, list(range(1, 55)))

        predicted = collections.Counter(column_of(code) for code in codes)
        measured = collections.Counter(column for _, column in H665_BUTTON_COLUMNS)
        self.assertEqual(dict(measured), dict(predicted))
        self.assertEqual(dict(sorted(measured.items())), {1: 14, 2: 14, 3: 13, 4: 13})

    def test_every_code_the_drawing_carries_is_in_the_column_the_665_reported(self):
        """52 codes, each against the press of its own key. The negative is the count: a code in
        another column would fail here, and a table shifted by one key fails on most of them."""
        from reference_keys import generated_keys

        drawn = generated_keys('harmony-665')
        coded = {name: scan for name, (_, _, scan, _) in drawn.items() if scan is not None}
        self.assertEqual(sorted(coded), sorted(H665_DRAWN_KEY.values()))
        measured = dict(H665_BUTTON_COLUMNS)
        for button, key in H665_DRAWN_KEY.items():
            with self.subTest(button=button, key=key):
                self.assertEqual(column_of(coded[key]), measured[button])
        # The control: the same codes against the presses one button along agree on 10 of the 52,
        # about the quarter chance alone gives, where the presses of their own keys agree on all 52.
        buttons = [name for name, _ in H665_BUTTON_COLUMNS]
        shifted = {buttons[k]: measured[buttons[(k + 1) % len(buttons)]] for k in range(len(buttons))}
        agree = sum(column_of(coded[key]) == shifted[button] for button, key in H665_DRAWN_KEY.items())
        self.assertEqual(agree, 10)


if __name__ == '__main__':
    unittest.main()
