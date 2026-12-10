"""The Harmony 525's configuration region in the rails is the five blocks read off the remote.

`CONFIG_REGION_BASE[9]` and `WRITABLE_CEILING[9]` in `packages/usb/src/rails.ts` bound the region from flash
`0x820000` to the log area at `0x870000`; the region read off the bench remote is five 64 KiB blocks, named
below, so the span the rails state has to be five blocks.
"""

import pathlib
import unittest

import lab

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent

# The blocks, in order, and what each one must hold. The counts are over the whole 65536 bytes.
#   label -> (bytes that are not 0xff, offset of the last such byte or None if there is none)
REGION_BLOCKS = {
    'h525_region_820000': (50307, 0xC7FA),
    'h525_region_830000': (6848, 0x1DCD),
    'h525_region_840000': (1781, 0x06F4),
    'h525_region_850000': (0, None),
    'h525_region_860000': (0, None),
}

BLOCK = 0x10000


class TheRegionIsFiveBlocksAndAllFiveAreInHand(unittest.TestCase):
    """The population, before anything is said about the contents."""

    def setUp(self):
        lab.require(*REGION_BLOCKS)

    def test_the_five_blocks_span_the_region_the_rails_state(self):
        # Derived from the rail rather than restated, so a change to either constant fails here
        # instead of leaving this file describing a region that has moved.
        rails = (ROOT / 'packages' / 'usb' / 'src' / 'rails.ts').read_text()
        self.assertIn('9: 0x820000', rails)  # CONFIG_REGION_BASE
        self.assertIn('9: 0x870000', rails)  # WRITABLE_CEILING
        self.assertEqual((0x870000 - 0x820000) // BLOCK, len(REGION_BLOCKS))


if __name__ == '__main__':
    unittest.main()
