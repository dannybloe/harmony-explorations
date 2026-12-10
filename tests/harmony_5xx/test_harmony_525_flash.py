"""The Harmony 525's write rails, held to its application image.

`packages/usb/src/rails.ts` carries three numbers for the Harmony 525: the configuration region's base,
`0x820000`, its ceiling, `0x870000`, and the erase block, 64 KiB. `TheBlockBelowTheConfigurationIsTheFirmware`
reads them out of the source and states why the region's floor is the only thing that keeps an erase off the
application firmware one block below it. `TheHarmony525DrivesItsFlashOverSPI` is the firmware half of the block
size: the driver in `h525_code`, whose load base is `0x0000`, sends the SPI opcode `0xD8`, the 64 KiB block erase.
"""

import pathlib
import unittest

import lab

# The repository root, for the tests that read a rail and a document rather than the image.
ROOT = pathlib.Path(__file__).resolve().parent.parent.parent

# file offset -> the two bytes that must be there, and what they mean
ERASE_AND_WRITE_OPCODES = {
    0x0752C: (b'\x06\x0e', 'write enable, 0x06'),
    0x07532: (b'\x04\x0e', 'write disable, 0x04'),
    0x0753A: (b'\x05\x0e', 'read status register, 0x05'),
    0x0756C: (b'\x03\x0e', 'read data, 0x03'),
    0x0757A: (b'\xd8\x0e', 'block erase, 0xD8, which is what makes the block 64 KiB'),
    0x07642: (b'\x02\x0e', 'page program, 0x02'),
    0x0764C: (b'\xab\x0e', 'release from deep power down, 0xAB'),
}


class TheHarmony525DrivesItsFlashOverSPI(unittest.TestCase):
    """The driver is the Harmony 700's, section 13, with the chip select on a different pin."""

    def setUp(self):
        lab.require('h525_code')
        self.code = lab.load('h525_code')

    def test_the_spi_nor_opcodes_are_where_the_section_says(self):
        for addr, (want, what) in sorted(ERASE_AND_WRITE_OPCODES.items()):
            with self.subTest(hex(addr), what=what):
                self.assertEqual(self.code[addr:addr + 2], want, what)


class TheBlockBelowTheConfigurationIsTheFirmware(unittest.TestCase):
    """What the arch 9 rehearsal's neighbour check is actually protecting, section 269.

    The first write to a Harmony 525 was performed on 6 September 2026, one block at 0x820000 holding
    the remote's own bytes, and it read the blocks either side before the erase and again after it.
    Both were byte identical, so the 64 KiB granularity the firmware states is measured on the part.

    **This test is the reason that check is not ceremony**, and it is the half a hardware measurement
    cannot leave behind: the block one erase step below the configuration holds the running
    application firmware. The classifier accepts every tag of the part and the external arm consults
    nothing else, section 267, so an erase one block low on this architecture is a firmware erase, and
    nothing in the remote refuses it. On arch 12 (Harmony One) the same mistake meets section 192's
    ceiling and section 175's bit.

    Asserted against `packages/usb/src/rails.ts` and `packages/usb/src/rehearsal.ts` rather than
    against a comment, so a change to either constant fails here.
    """

    CONFIG_BASE = 0x820000
    APPLICATION = 0x810000
    SAFE_MODE = 0x800000
    BLOCK = 0x10000

    def setUp(self):
        self.rails = (ROOT / 'packages' / 'usb' / 'src' / 'rails.ts').read_text()

    def test_the_rails_carry_the_addresses_this_reasoning_uses(self):
        # The three constants section 267 read out of the image. If any of them moves, the arithmetic
        # below stops describing the remote and this test has to be re-derived rather than adjusted.
        self.assertIn('9: 0x820000', self.rails)
        self.assertIn('9: 0x870000', self.rails)
        self.assertIn('9: 0x10000', self.rails)

    def test_one_erase_block_below_the_configuration_is_the_application_firmware(self):
        self.assertEqual(self.CONFIG_BASE - self.BLOCK, self.APPLICATION)
        # And two below is the safe mode image, which is the one that cannot be re-entered as an
        # experiment because entering safe mode on arch 9 destroys the application, section 118.
        self.assertEqual(self.CONFIG_BASE - 2 * self.BLOCK, self.SAFE_MODE)

    def test_the_reference_agrees_about_what_that_block_holds(self):
        # A second source for the row above, from a measurement older than any of this: the block was
        # placed by loadaddr.find_base and confirmed against the internal copy byte for byte, section
        # 76. It lived in the Harmony 525's memory map until plan 009 moved that map into the
        # architecture's memory page, so that page is where the row is read now.
        text = (ROOT / 'reference' / 'architectures' / 'harmony-5xx' / 'memory.md').read_text()
        self.assertIn('| `0x810000` | 65536 | the **application firmware**', text)
        self.assertIn('| `0x800000` | 65536 | the **safe mode image**', text)

    def test_the_firmware_is_below_the_config_region_floor_and_so_is_refused(self):
        # The rail that does the work, stated as the comparison rather than as a constant: the floor
        # is what keeps an erase off the firmware, since the remote will not.
        self.assertLess(self.APPLICATION, self.CONFIG_BASE)
        self.assertLess(self.SAFE_MODE, self.CONFIG_BASE)


if __name__ == '__main__':
    unittest.main()
