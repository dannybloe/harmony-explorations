#!/usr/bin/env python3
"""The Harmony 665 on the cable and in its external flash: which model it says it is, from two independent
sources, and what its 2 MiB hold.

Until a unit was read nothing about a Harmony 665 had been measured. The reference placed it on the platform of
the Harmony 600, 650 and 700 by `MODELS_BY_SKIN`, which carries skin 75 from Logitech's service with a firmware
0.2; no configuration and no image of a 665 was in the lab. One unit, read only, settles what is below.

## What was measured, and how

The unit was read by this library and nothing else: enumeration through `ioreg`, `GET_VERSION` and the identity
block through `read-identity.ts`, a configuration through `read-config.ts`, and the whole external flash twice
through `read-region.ts --anywhere`; afterwards the processor's own flash, below. Nothing was written, erased or
reset. The prediction committed before the reads is `docs/predictions/harmony-665.md`, and every field it named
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

**The application is 0.5**, in the product string and in field 0. Logitech's service names 0.2 for skin 75. This
said no image of a 0.5 build was in the lab, so nothing was known of it beyond those two places, until the
processor's own flash was read, below. **The hardware field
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

## The processor's own flash, and the application 0.5 cut out of it

The two 64 KiB pages the internal read window reaches, program `0x00000` to `0x1FFFF` as sub selectors `0xFE` and
`0xFF`, were read twice each through `read-region.ts` at `0xFE0000` and `0xFF0000`, the four reads identical in
pairs. The application is cut out of them as the Harmony 600's was, `docs/findings.md` section 23: from program
`0x9000`, at the length its own header states, bytes 4 to 6 plus 8.

* **75968 bytes, build 0.5, entry point `0x1B85E`, and its own header checksum verifies over all of them**, stored
  and computed `0xB2D1`. A sixteen bit checksum over 74 KiB agreeing by chance is a one in 65536 event, and the
  image runs across the boundary between the two pages, so the checksum also closes the two reads against each
  other. Its last byte is at `0x1B8BF`; from there to the settings store at `0x1EC00` every byte is erased.
* **The image states its own skin**: the USB device descriptor inside it carries `bcdDevice` `0x1075` and the
  product string `Harmony Remote 0-0.5.0`, the two values read off the live unit, so the image is the build the
  unit runs and not a copy of some other build left in flash.
* **The safe mode image at `0xFE` `+0x1000` is 0.5 as well**, 26688 bytes, its checksum verifying, with everything
  from its end to `0x9000` erased. The bootloader below it, `+0x0000` to `+0x1000`, is the 600's but for its
  version byte at `+0x0017`, `0x05` where the 600's has `0x02`; this said it was not the 600's and not read until the
  two pages were compared, and its power on path is `reference/usb-protocol/bootloader.md`. What the safe mode image
  does with the update status byte is asserted in `test_harmony_700_status_byte.py`.
* **Page `0xFF` holds the identity block at `+0xF400`, the unit's record**, compared without printing. The bytes
  past the identity copy in the external flash, at `0x180`, `0x240` and `0x335`, equal the same offsets past the
  identity block in page `0xFF`, `+0xF580`, `+0xF640` and `+0xF735`, so the external copy follows the page from the
  identity block on; page `0xFF` also holds three bytes, at `+0xF6C0`, `+0xF6C2` and `+0xF6C3`, that the external
  copy leaves erased. What any of them is is not read.
* **The settings store at `+0xEC00` holds seven records** and its second block is erased: setting `0x80` three
  times, as on the bench 600 and 650, and the four settings `0x20` to `0x23`, one saved delay slot: the first of the
  0.5 build's inter device table, which starts at `0x20`, where section 303's five slots a table from `0x18` read it
  as the third; the slot is read by `packages/usb/test/transport/settings.test.ts`.

What the write path needs from the image, the cache drop, the restart, the update status byte and our record's
section seeker, is asserted beside the builds already read, in `test_harmony_700_cache_drop.py`,
`test_harmony_700_status_byte.py`, `test_arch14_write_target.py` and `tests/firmware/test_base_slot_0_unread.py`.

## What this does not settle

The 665's face, keys, scan codes and screen; its device limit; the bootloader; what the bytes past the identity
block are; and whether a 665 accepts a configuration written to it, which decision 56 permits and nothing has
tried.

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
from harmony import firmware, gspm, usbdesc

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


# The processor's own flash: program 0x00000 to 0x1FFFF, page 0xFE and page 0xFF, and the application in it.
CODE_BASE = 0x9000
CODE_LENGTH = 75968
SAFE_MODE_AT = 0x1000
SAFE_MODE_LENGTH = 26688
STORE = 0x1EC00
IDENTITY = 0x1F400
PAGES = ('h665_internal_fe', 'h665_internal_fe_2', 'h665_internal_ff', 'h665_internal_ff_2')


class TheProcessorsOwnFlash(unittest.TestCase):

    def setUp(self):
        lab.require(*PAGES, 'h665_code')
        self.program = lab.load('h665_internal_fe') + lab.load('h665_internal_ff')

    def test_each_page_was_read_twice_and_identically(self):
        lab.require(*PAGES)
        for first, second in (PAGES[:2], PAGES[2:]):
            with self.subTest(page=first):
                self.assertEqual(len(lab.load(first)), 0x10000)
                # Compared without printing: page 0xFF holds the identity block.
                self.assertTrue(lab.load(first) == lab.load(second), 'the two reads of %s differ' % first)

    def test_the_application_is_cut_at_its_stated_length_and_verifies(self):
        header = firmware.parse_header(self.program[CODE_BASE:], CODE_BASE)
        self.assertEqual((header.version, header.stated_size, header.entry_point), ('0.5', CODE_LENGTH, 0x1B85E))
        code = self.program[CODE_BASE:CODE_BASE + CODE_LENGTH]
        self.assertTrue(firmware.verify_checksum(code))
        self.assertEqual(firmware.compute_checksum(code), 0xB2D1)
        # The checked length is the stated one: no shorter candidate inside the pages verifies.
        self.assertEqual(firmware.recover_size(self.program[CODE_BASE:]), CODE_LENGTH)
        self.assertTrue(lab.load('h665_code') == code, 'the filed image is not the cut')
        # It runs across the boundary between the two pages, so the checksum closes the two reads together.
        self.assertGreater(CODE_BASE + CODE_LENGTH, 0x10000)
        self.assertEqual(set(self.program[CODE_BASE + CODE_LENGTH:STORE]), {0xFF})

    def test_a_flipped_byte_breaks_the_checksum(self):
        code = bytearray(lab.load('h665_code'))
        code[0x8000] ^= 0x01
        self.assertFalse(firmware.verify_checksum(bytes(code)))

    def test_the_image_states_the_skin_and_the_build_read_off_the_unit(self):
        found = usbdesc.summary(lab.load('h665_code'), CODE_BASE)
        self.assertEqual((found['bcd_device'], found['skin']), (MEASURED_BCD_DEVICE, SKIN))
        self.assertIn(MEASURED_PRODUCT_STRING, found['strings'])

    def test_the_safe_mode_image_is_0_5_too(self):
        safe = self.program[SAFE_MODE_AT:SAFE_MODE_AT + SAFE_MODE_LENGTH]
        header = firmware.parse_header(safe, SAFE_MODE_AT)
        self.assertEqual((header.version, header.stated_size), ('0.5', SAFE_MODE_LENGTH))
        self.assertTrue(firmware.verify_checksum(safe))
        self.assertEqual(set(self.program[SAFE_MODE_AT + SAFE_MODE_LENGTH:CODE_BASE]), {0xFF})

    def test_page_ff_holds_this_units_identity_block(self):
        own = unit_record('h665')
        if own is None:
            self.skipTest('the lab holds no record for the unit')
        self.assertTrue(self.program[IDENTITY + 16:IDENTITY + 48] == own, 'the identity block is not the record')

    def test_the_bytes_past_the_identity_copy_in_external_flash_follow_page_ff(self):
        lab.require('h665_flash')
        flash = lab.load('h665_flash')
        page = self.program[IDENTITY:IDENTITY + 0x400]
        for at in NOT_ERASED_PAST_THE_IDENTITY:
            # Compared without printing, since the run sits beside the identity block.
            self.assertTrue(flash[at] == page[at], 'external 0x%X differs from the page' % at)
        # The page holds three bytes there that the external copy leaves erased.
        differ = [at for at in range(0x30, 0x400) if flash[at] != page[at]]
        self.assertEqual(differ, [0x2C0, 0x2C2, 0x2C3])
        self.assertEqual(set(flash[at] for at in differ), {0xFF})

    def test_the_settings_store_holds_seven_records_in_its_first_block(self):
        block = self.program[STORE:STORE + 0x400]
        self.assertEqual(block[:4], bytes.fromhex('fcff0000'))
        records = []
        for i in range(4, 0x400, 2):
            if block[i:i + 2] == b'\xff\xff':
                break
            records.append(block[i])
        self.assertEqual(records, [0x80, 0x80, 0x80, 0x20, 0x21, 0x22, 0x23])
        self.assertEqual(set(self.program[STORE + 0x400:IDENTITY]), {0xFF})


if __name__ == '__main__':
    unittest.main()
