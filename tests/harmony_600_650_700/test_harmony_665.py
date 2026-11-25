#!/usr/bin/env python3
"""The Harmony 665 on the cable and in its external flash: which model it says it is, from two independent
sources, and what its 2 MiB hold.

Until a unit was read nothing about a Harmony 665 had been measured. The reference placed it on the platform of
the Harmony 600, 650 and 700 by `MODELS_BY_SKIN`, which carries skin 75 from Logitech's service with a firmware
0.2; no configuration and no image of a 665 was in the lab. One unit, read only, settles what is below.

## What was measured, and how

The unit was read by this library and nothing else: enumeration through `ioreg`, `GET_VERSION` and the identity
block through `read-identity.ts`, a configuration through `read-config.ts`, and the whole external flash twice
through `read-region.ts --anywhere`. Nothing was written, erased or reset, and the processor's own flash was not
read. The prediction committed before the reads is `docs/predictions/harmony-665.md`, and every field it named
held.

| route | what it states |
|---|---|
| the USB device descriptor, read off the live unit | product id `0xC122`, `bcdDevice` `0x1075`, product string `Harmony Remote 0-0.5.0` |
| `GET_VERSION`, twelve bytes | `05 14 1C 15 E0 4B 0C 05 00 00 05 05`: firmware 0.5, hardware 1.4, flash `15:1C`, architecture 14 with software type 0, skin `0x4B`, platform `0x0C`, and fields 7, 10 and 11 repeating the firmware |
| base slot 1 of the configuration read off the unit | `0e 0e 4b 0d 00 00 00`, architecture 14 and a version word whose low byte is `0x4B` |
| the status screen library at external `0x020000` | version word `0x0D4B` |

**Skin 75 from independent sources.** The first two rows come out of the remote's own firmware. The
configuration's record is written by Logitech's compiler, built in 2021 by its own stamp. The status screen
library comes with the firmware rather than with a configuration, built in 2017, and states the remote's own skin
as the bench 600's states 71. **The `bcdDevice` follows the BCD rule** of this generation, the whole word BCD of
1000 plus the skin (`tests/usb_protocol/test_usbdesc.py`, `TestBcdDeviceCarriesTheSkin`), here as the bus
reported it; the 665 adds a model to the rule and no new evidence for the rule itself, since the rule's closures
are firmware images against configurations and no 665 image is held.

**The application is 0.5**, in the product string and in field 0. Logitech's service names 0.2 for skin 75, and
no image of a 0.5 build is in the lab, so nothing is known of it beyond those two places. **The hardware field
reads 1.4**, where the 600 reports 1.1 and the 650 1.2; it was not predicted.

## The external flash

The two reads are byte identical, 2097152 bytes each, and neither retried a window. Against a source outside it:

* **The configuration at `0x030000` is the configuration read in the same session**, byte for byte, and every byte
  after its 958031 is erased, so no remains of an earlier configuration lie behind it.
* **`0x020000` holds the status screen library**, 7115 bytes, whose twenty section pointers are the bench 600's
  byte for byte. It states skin 75 and was built on 2 February 2017, where the 600's states 71 and was built in
  2009. The architecture's memory page says the section table is identical on the three models; the 665 is a
  fourth.
* **Below `0x020000` the flash is erased but for 66 bytes.** The first 48 bytes copy the identity block's first 48,
  sixteen of `0xEE` and the unit's two GUIDs as the lab records them, as the 650's do; the other 19 sit at
  `0x180` to `0x183`, `0x240` to `0x24B` and `0x335` to `0x337`. What those 19 are is not read. So **a whole flash
  read of a 665 carries the unit's identity**, and this file compares the bytes without printing them.
* No stored application, as the 600 keeps at `0x000000`, and no staged image, as the 700's holds.

## Calibrations

The same readers on siblings whose answers are known: the descriptor in the Harmony 700's 2.8 image gives 66, a
Harmony 700 configuration states 66, and the bench 600's status screen library states 71. And the identity copy
is the 665's own: neither the bench 600's nor the bench 650's record appears in the 665's flash.

## What this does not settle

The 665's face, keys, scan codes and screen; its device limit; the 0.5 application, the safe mode image and the
bootloader, in the processor's own flash, which no read here reached; the settings store; what the 19 bytes past
the identity copy are; and whether a 665 accepts a configuration written to it, which no decision permits trying.

## Sources checked first

The reference (`reference/architectures/harmony-600-650-700/README.md`, `memory.md`, `usb.md`, `firmware.md`),
`docs/predictions/harmony-665.md`, the 555's and 785's tests, which this follows, and the lab register's rows for
the arch 14 units. Logitech's client was not read for this: the skin's name is already its service's statement
through `models.ts`, and nothing here depends on how the client drives the remote.
"""
import os
import re
import unittest

import lab
from harmony import gspm, usbdesc

# Read off the unit, not out of any file: these are the hardware half of the closure.
MEASURED_BCD_DEVICE = 0x1075
MEASURED_PRODUCT_STRING = 'Harmony Remote 0-0.5.0'
MEASURED_VERSION_BLOCK = bytes.fromhex('05 14 1c 15 e0 4b 0c 05 00 00 05 05')

SKIN = 75
CONFIG_BASE = 0x030000
LIBRARY_BASE = 0x020000
CONFIG_LENGTH = 958031
LIBRARY_LENGTH = 7115

# The bytes below the status screen library that are not erased, past the copy of the identity block.
NOT_ERASED_PAST_THE_IDENTITY = tuple(range(0x180, 0x184)) + tuple(range(0x240, 0x24C)) + tuple(range(0x335, 0x338))


def unit_record(label):
    """The lab's identity record for a unit, as bytes, or None when the lab has none."""
    path = os.path.join(lab.LAB, 'units', f'{label}.txt') if lab.LAB else None
    if path is None or not os.path.exists(path):
        return None
    with open(path, encoding='utf-8') as handle:
        text = ''.join(line.split('#')[0] for line in handle)
    return bytes.fromhex(re.sub(r'[^0-9a-fA-F]', '', text))


def slot_bytes(data: bytes, slot: int) -> bytes:
    """A base slot's bytes, taken as the gap to the next pointer, the way the reference states it."""
    container = gspm.parse(data)
    addresses = {s.slot: s.address for s in container.sections}
    start = container.blob_offset + addresses[slot] - container.flash_base
    end = container.blob_offset + addresses[slot + 1] - container.flash_base
    return data[start:end]


class TheRemoteAndItsConfigurationBothStateSkin75(unittest.TestCase):

    def test_the_measured_descriptor_reads_as_skin_75_under_the_bcd_rule(self):
        self.assertEqual(usbdesc.skin_id(MEASURED_BCD_DEVICE), SKIN)

    def test_the_version_block_states_firmware_0_5_hardware_1_4_and_the_same_skin(self):
        block = MEASURED_VERSION_BLOCK
        self.assertEqual((block[0] >> 4, block[0] & 0xF), (0, 5), 'firmware 0.5')
        self.assertEqual((block[1] >> 4, block[1] & 0xF), (1, 4), 'hardware 1.4')
        self.assertEqual((block[3], block[2]), (0x15, 0x1C), 'flash 15:1C, the platform part')
        self.assertEqual((block[4] >> 4, block[4] & 0xF), (14, 0), 'architecture 14, application')
        self.assertEqual(block[5], SKIN)
        self.assertEqual(block[6], 0x0C, 'platform byte, as on the Harmony 600')
        self.assertEqual((block[7], block[10], block[11]), (block[0],) * 3, 'the firmware repeated, as on the 600')
        self.assertEqual(MEASURED_PRODUCT_STRING, 'Harmony Remote 0-%d.%d.0' % (block[0] >> 4, block[0] & 0xF))

    def test_the_configuration_read_off_it_states_the_same_skin(self):
        """The independent end: written by Logitech's compiler, not by the remote's firmware."""
        lab.require('h665_asfound_config')
        config = lab.load('h665_asfound_config')
        self.assertEqual(len(config), CONFIG_LENGTH)
        container = gspm.parse(config)
        self.assertTrue(container.all_checks_pass)
        self.assertEqual((container.format_version, container.pointer_count), ('1.4', 20))
        self.assertEqual(container.architecture, 14)
        self.assertEqual(container.version_word, 0x0D4B)
        self.assertEqual(container.built_at.year, 2021)
        self.assertEqual(slot_bytes(config, 1), bytes.fromhex('0e 0e 4b 0d 00 00 00'))

    def test_the_same_readers_give_66_on_the_harmony_700(self):
        """The calibration: an image's descriptor under the same rule and a configuration's record, on a sibling."""
        lab.require('h700_code', 'h700_config')
        found = usbdesc.summary(lab.load('h700_code'), 0x9000)
        self.assertEqual((found['bcd_device'], found['skin']), (0x1066, 66))
        self.assertEqual(gspm.parse(lab.load('h700_config')).version_word & 0xFF, 66)


class TheWholeExternalFlash(unittest.TestCase):

    def setUp(self):
        lab.require('h665_flash', 'h665_flash_2', 'h665_asfound_config')
        self.flash = lab.load('h665_flash')

    def test_the_two_reads_are_identical_and_the_whole_part(self):
        self.assertEqual(len(self.flash), 0x200000)
        self.assertTrue(self.flash == lab.load('h665_flash_2'), 'the two whole flash reads differ')

    def test_it_holds_the_configuration_read_and_nothing_after_it(self):
        config = lab.load('h665_asfound_config')
        self.assertEqual(self.flash[CONFIG_BASE:CONFIG_BASE + len(config)], config)
        self.assertEqual(set(self.flash[CONFIG_BASE + len(config):]), {0xFF})

    def test_the_status_screen_library_states_its_own_skin_in_the_600s_section_table(self):
        lab.require('h600_external_region')
        ours = gspm.parse(self.flash[LIBRARY_BASE:CONFIG_BASE])
        theirs = gspm.parse(lab.load('h600_external_region')[LIBRARY_BASE:CONFIG_BASE])
        self.assertEqual((ours.length, theirs.length), (LIBRARY_LENGTH, LIBRARY_LENGTH))
        self.assertEqual(set(self.flash[LIBRARY_BASE + LIBRARY_LENGTH:CONFIG_BASE]), {0xFF})
        self.assertEqual([s.address for s in ours.sections], [s.address for s in theirs.sections])
        self.assertEqual((ours.architecture, ours.version_word), (14, 0x0D4B))
        self.assertEqual((ours.built_at.year, ours.built_at.month, ours.built_at.day), (2017, 2, 2))
        # The calibration: the bench 600's library states its own skin, 71, and an older build.
        self.assertEqual((theirs.version_word, theirs.built_at.year), (0x0D47, 2009))

    def test_below_the_library_only_the_identity_copy_and_nineteen_bytes_are_not_erased(self):
        low = self.flash[:LIBRARY_BASE]
        not_erased = [i for i, b in enumerate(low) if b != 0xFF]
        self.assertEqual(len(not_erased), 66)
        self.assertEqual(tuple(i for i in not_erased if i >= 48), NOT_ERASED_PAST_THE_IDENTITY)
        self.assertEqual(low[:16], b'\xee' * 16)

    def test_the_first_48_bytes_are_this_units_identity_and_no_other_units(self):
        """Compared without printing: a failure names no byte of an identity."""
        own = unit_record('h665')
        if own is None:
            self.skipTest('the lab holds no record for the unit')
        self.assertEqual(len(own), 32)
        self.assertTrue(self.flash[16:48] == own, 'the copy is not the lab record for h665')
        for other in ('h600', 'h650'):
            record = unit_record(other)
            if record is not None:
                self.assertEqual(self.flash.find(record), -1, 'the record of %s is in the flash' % other)


if __name__ == '__main__':
    unittest.main()
