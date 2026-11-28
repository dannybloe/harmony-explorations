#!/usr/bin/env python3
"""The first Harmony 880 on the bench, read on first contact. **Measured on a unit.** No remote is opened by this
file; it reads what the bench session filed in the lab.

Until this unit arrived nothing of a Harmony 880 had been measured on a remote. The reference described it from
the 885's side: one application build for the two, read in two images contributors had posted, a bootloader of
its own read the same way, and configurations from two contributors. The unit was given to the project and is
its own. Its keys, pressed with the key page, are `tests/harmony_880_885/test_harmony_880_pressed_keys.py`.

## What was done, in order

1. The remote was enumerated, which sends it nothing: product `0xC110`, `bcdDevice` `0x080F`, product string
   `Harmony Remote 0-4.4.2`.
2. `docs/predictions/harmony-880.md` was committed, predicting the version block and the memory from the bench
   885s and the contributed images.
3. `read-identity.ts --product 0xc110 --record h880`, which reads the identity block at `0x000110` into the lab's
   `units/`.
4. `read-config.ts --label h880-asfound`: 445498 bytes in one pass, no window retried.
5. `read-region.ts --address 0x000000 --count 0x1FE000 --anywhere`, twice, both with no window retried, each
   run's whole output kept in the lab beside it.

Nothing was written, erased or reset.

## Two routes to skin 15

| route | what it states |
|---|---|
| the USB device descriptor, read off the live unit | product `0xC110`, `bcdDevice` `0x080F`, `Harmony Remote 0-4.4.2` |
| `GET_VERSION`, the seven fields | `44 18 49 01 80 0F 08`: application 4.4, hardware 1.8, flash `0x49` from manufacturer `0x01`, architecture 8 with software type 0, skin 15, platform `0x08` |
| the application read off the unit at `0x010000` | its version accessor's five `RETLW` at `0x011C46`, and its device descriptor with `bcdDevice` `0x080F` |
| base slot 1 of the configuration read off the unit | `08 08 0f 0d 00 00 00`, architecture 8 and skin 15 |

The first three come out of one firmware build; the configuration's record is the independent end, written by
Logitech's service when it compiled the setup in July 2018. The same two readers give 17 on a bench 885, the
calibration below.

**The hardware version is 1.8** where both bench 885s report 2.1. Not predicted. It is the board the contributed
Harmony 880 configuration files state for the remote they were compiled for, which
`packages/remote/test/read/compatibility.test.ts` compares field by field.

## What the whole flash settles

**The two reads are byte identical**, 2088960 bytes each. Its parts, each against a source outside it:

* **The application at `0x010000` is the contributed Harmony 880 image byte for byte**, `arch8_code_880`, and
  differs from each bench 885's application in two bytes, `0x011C4A` and `0x01A63C`, 15 here and 17 there: the
  skin, at the two offsets the images' comparison found. So the reference's "one application build serves both
  models" rests on a unit of each now, and not on contributed images alone.
* **The bootloader is the contributed 880 images' build**: the bottom 64 KiB equals `arch8_boot_880` and the
  second contributed 880's, `h880_contributed_spare_bootloader`, except in 34 bytes, all inside the identity page,
  the 32 at `0x000120` that hold the unit's identity fields and the two at `0x000162`, beside the battery
  calibration word, the same places the bench 885s' backups differ from their published bootloader. It differs
  from the bench 885s' bootloader in 15659 bytes outside that page. Its own string says `Harmony Bootloader`.
  **The prediction said the 885s' bootloader and was wrong**; the architecture's firmware page already said the
  two models carry two builds.
* **The configuration region from `0x020000` holds the configuration read**, byte for byte over its 445498 bytes,
  which end at `0x08CC3A`, and the rest of that 64 KiB sector is erased.
* **The staging region from `0x1D0000` holds the running application but for the byte at offset 2**, as on both
  bench 785s.
* **The log area from `0x1E0000` is erased throughout.**
* **The identity fields at `0x000120` are the lab's record for the unit.** Nothing of that page is printed.

## The flash past the configuration

Taken as on the 885s, a stretch being the bytes between gaps of more than 256 erased bytes
(`tests/harmony_880_885/test_harmony_885_bench_reads.py`), the blocks from `0x090000` to the staging region hold
two kinds of thing:

* **Four stretches that end in the end marker `DKDK`**, from `0x090000`, `0x0A0000`, `0x0D0000` and `0x0E0000`,
  the last ending at `0x0E6B21`, each starting on a 64 KiB boundary and with no `TPTP` cookie among them. By the
  885's argument these are the tails of earlier configurations whose starts were overwritten, inferred from their
  shape and not decoded.
* **Then one stretch of another kind, the fourteen 64 KiB blocks from `0x0F0000` to `0x1CFFFF`**: 917504 bytes
  with no end marker, no cookie and no gap of erased bytes longer than 256, of which 11090 are erased. Read as
  two byte words, 414819 of its 458752 equal the word before, so it is mostly long runs of one repeated value.
  That is not a configuration's shape; what wrote it is not read here.

## Sources checked before the work

The `harmony-885` and `probe-remote` skills for the read hazards and the backup procedure;
`reference/remotes/harmony-885/` and `reference/architectures/harmony-880-885/` (`firmware.md`, `memory.md`,
`usb.md`); `tests/harmony_880_885/test_harmony_785_first_read.py` and `test_harmony_885_bench_reads.py`, whose
reads this follows; the lab register's rows for the contributed 880 dumps. Logitech's client was not read for
this: nothing here depends on how a remote is driven beyond the reads the library already makes.

## Width

One Harmony 880. What it settles for the model is the application, measured against two bench 885s; the
bootloader against two contributed 880 images. Whether every 880 carries this bootloader build, and what the
fourteen blocks before the staging region are, is not read.
"""
import hashlib
import os
import re
import unittest

import lab
from harmony import gspm, usbdesc

# Read off the unit, not out of any file: the hardware half of the closure.
MEASURED_BCD_DEVICE = 0x080F
MEASURED_PRODUCT_STRING = 'Harmony Remote 0-4.4.2'
MEASURED_VERSION_FIELDS = bytes.fromhex('44 18 49 01 80 0f 08')

SKIN = 15
SKIN_885 = 17

FLASH_END = 0x1FE000
APPLICATION = 0x010000
REGION = 0x020000
STAGING = 0x1D0000
LOG = 0x1E0000
SECTOR = 0x10000
VERSION_ACCESSOR = 0x011C46
# Where the two images of the one application build carry the skin, `reference/architectures/harmony-880-885/firmware.md`.
SKIN_AT = (0x011C4A, 0x01A63C)
# The page that holds the unit's own values. Nothing in this file prints a byte of it.
IDENTITY_PAGE = range(0x000100, 0x000180)
# Inside that page, where the bench 880 and the published 880 bootloaders differ: the identity fields and the two
# bytes after the battery calibration word.
UNIT_BYTES = set(range(0x000120, 0x000140)) | {0x000162, 0x000163}


def unit_record(label):
    """The lab's identity record for a unit, as bytes, or None when the lab has none."""
    path = os.path.join(lab.LAB, 'units', f'{label}.txt')
    if not os.path.exists(path):
        return None
    with open(path, encoding='utf-8') as handle:
        text = ''.join(line.split('#')[0] for line in handle)
    return bytes.fromhex(re.sub(r'[^0-9a-fA-F]', '', text))


def retlw_values(data, at, count=5):
    """The literals of `count` consecutive RETLW instructions at `at`, refusing anything that is not one."""
    values = []
    for k in range(count):
        literal, opcode = data[at + 2 * k], data[at + 2 * k + 1]
        if opcode != 0x0C:
            raise AssertionError('no RETLW at 0x%06X' % (at + 2 * k))
        values.append(literal)
    return values


def slot_bytes(data, slot):
    """A base slot's bytes, taken as the gap to the next pointer, the way the reference states it."""
    container = gspm.parse(data)
    addresses = {s.slot: s.address for s in container.sections}
    start = container.blob_offset + addresses[slot] - container.flash_base
    end = container.blob_offset + addresses[slot + 1] - container.flash_base
    return data[start:end]


def every(data, pattern, start, end):
    """Every address from `start` to `end` where `pattern` begins."""
    found, at = [], data.find(pattern, start, end)
    while at != -1:
        found.append(at)
        at = data.find(pattern, at + 1, end)
    return found


def stretches(data, start, end, gap=256):
    """(first, last) of each run of bytes that are not 0xFF, split where more than `gap` erased bytes lie between."""
    addresses = [a for a in range(start, end) if data[a] != 0xFF]
    runs, first = [], addresses[0]
    for before, after in zip(addresses, addresses[1:]):
        if after - before > gap:
            runs.append((first, before))
            first = after
    runs.append((first, addresses[-1]))
    return runs


def differing(a, b):
    """The offsets where two equally long byte strings differ."""
    return [i for i in range(len(a)) if a[i] != b[i]]


class TheCableTheFirmwareAndTheConfigurationStateSkin15(unittest.TestCase):

    def test_the_measured_descriptor_reads_as_skin_15_under_the_plain_rule(self):
        self.assertEqual(MEASURED_BCD_DEVICE >> 8, 8, 'the protocol, in the high byte')
        self.assertEqual(usbdesc.skin_id(MEASURED_BCD_DEVICE), SKIN)

    def test_the_version_fields_say_4_4_hardware_1_8_flash_01_49_architecture_8_skin_15(self):
        fields = MEASURED_VERSION_FIELDS
        self.assertEqual(len(fields), 7)
        self.assertEqual((fields[0] >> 4, fields[0] & 0xF), (4, 4), 'application 4.4')
        self.assertEqual((fields[1] >> 4, fields[1] & 0xF), (1, 8), 'hardware 1.8')
        self.assertEqual((fields[3], fields[2]), (0x01, 0x49), 'flash 0x49 from manufacturer 0x01')
        self.assertEqual((fields[4] >> 4, fields[4] & 0xF), (8, 0), 'architecture 8, an application')
        self.assertEqual(fields[5], SKIN)
        self.assertEqual(fields[6], 0x08, 'the platform byte')

    def test_the_application_read_off_it_states_the_same_fields_and_descriptor(self):
        lab.require('h880_flash')
        flash = lab.load('h880_flash')
        field0, field4_low, field5, field6, field4_high = retlw_values(flash, VERSION_ACCESSOR)
        fields = MEASURED_VERSION_FIELDS
        self.assertEqual((field0, (field4_high << 4) | field4_low, field5, field6),
                         (fields[0], fields[4], fields[5], fields[6]))
        found = usbdesc.summary(flash[APPLICATION:REGION], APPLICATION)
        self.assertEqual((found['bcd_device'], found['skin']), (MEASURED_BCD_DEVICE, SKIN))
        text = MEASURED_PRODUCT_STRING.encode('utf-16-le')
        self.assertEqual(flash[APPLICATION:REGION].count(text), 1)

    def test_the_configuration_read_off_it_states_the_same_skin(self):
        """The independent end: written by Logitech's service, not by the remote's firmware."""
        lab.require('h880_asfound_config')
        config = lab.load('h880_asfound_config')
        container = gspm.parse(config)
        self.assertEqual(container.architecture, 8)
        self.assertEqual(container.version_word, 0x0D0F)
        self.assertEqual(slot_bytes(config, 1), bytes.fromhex('08 08 0f 0d 00 00 00'))

    def test_the_same_readers_give_17_on_a_bench_885(self):
        """The calibration: the application's accessor and descriptor and a configuration's record, on the 885."""
        lab.require('h885_a_flash', 'h885_a_config')
        flash = lab.load('h885_a_flash')
        self.assertEqual(retlw_values(flash, VERSION_ACCESSOR)[2], SKIN_885)
        self.assertEqual(usbdesc.summary(flash[APPLICATION:REGION], APPLICATION)['skin'], SKIN_885)
        self.assertEqual(slot_bytes(lab.load('h885_a_config'), 1)[:3], bytes([8, 8, SKIN_885]))


class TheConfiguration(unittest.TestCase):

    def setUp(self):
        lab.require('h880_asfound_config')
        self.config = lab.load('h880_asfound_config')
        self.container = gspm.parse(self.config)

    def test_it_is_445498_bytes_format_1_5_with_twenty_one_pointers_built_in_july_2018(self):
        self.assertEqual(len(self.config), 445498)
        self.assertEqual(hashlib.sha256(self.config).hexdigest(),
                         'ef35c91b28ca3c9d83a867baa4033a691cbd4a0717e5620c2e19972f99b0dd52')
        self.assertEqual(self.container.format_version, '1.5')
        self.assertEqual((self.container.pointer_count, self.container.stated_pointer_count), (21, 21))
        self.assertEqual(self.container.built_at.date().isoformat(), '2018-07-13')

    def test_base_slot_2_is_the_platforms_log_area(self):
        self.assertEqual(slot_bytes(self.config, 2), bytes.fromhex('00 3c 00 00 1e 00 e0 1f'))

    def test_its_key_table_holds_the_885s_press_codes_less_19_and_60(self):
        lab.require('h885_a_config')
        press = {k.event_code & gspm.SCAN_MASK for k in self.container.keys if k.event_type == gspm.EVENT_PRESS}
        other = gspm.parse(lab.load('h885_a_config'))
        press_885 = {k.event_code & gspm.SCAN_MASK for k in other.keys if k.event_type == gspm.EVENT_PRESS}
        self.assertEqual(len(press), 53)
        self.assertEqual(press_885 - press, {19, 60})
        self.assertEqual(press - press_885, set())


class TheWholeFlash(unittest.TestCase):

    def setUp(self):
        lab.require('h880_flash', 'h880_flash_2')
        self.flash = lab.load('h880_flash')

    def test_the_two_reads_are_identical_and_end_at_the_device_window(self):
        second = lab.load('h880_flash_2')
        self.assertEqual(len(self.flash), FLASH_END)
        self.assertEqual(hashlib.sha256(self.flash).digest(), hashlib.sha256(second).digest())

    def test_the_application_is_the_contributed_880_image(self):
        lab.require('arch8_code_880')
        self.assertEqual(self.flash[APPLICATION:REGION], lab.load('arch8_code_880'))

    def test_the_application_differs_from_each_bench_885s_in_the_two_skin_bytes(self):
        lab.require('h885_a_flash', 'h885_b_flash')
        for unit in ('h885_a_flash', 'h885_b_flash'):
            other = lab.load(unit)
            at = [APPLICATION + i for i in differing(self.flash[APPLICATION:REGION], other[APPLICATION:REGION])]
            self.assertEqual(at, list(SKIN_AT), unit)
            self.assertEqual([(self.flash[a], other[a]) for a in at], [(SKIN, SKIN_885)] * 2, unit)

    def test_the_bootloader_is_the_contributed_880_build_outside_the_unit_bytes(self):
        lab.require('arch8_boot_880', 'h880_contributed_spare_bootloader')
        bottom = self.flash[:APPLICATION]
        for name in ('arch8_boot_880', 'h880_contributed_spare_bootloader'):
            image = lab.load(name)
            self.assertEqual(len(image), APPLICATION, name)
            self.assertEqual(set(differing(bottom, image)), UNIT_BYTES, name)
        text = 'Harmony Bootloader'.encode('utf-16-le')
        self.assertEqual(bottom.count(text), 1)

    def test_the_bootloader_is_not_the_bench_885s(self):
        lab.require('h885_a_flash', 'h885_b_flash')
        for unit in ('h885_a_flash', 'h885_b_flash'):
            other = lab.load(unit)
            outside = [a for a in differing(self.flash[:APPLICATION], other[:APPLICATION]) if a not in IDENTITY_PAGE]
            self.assertEqual(len(outside), 15659, unit)

    def test_the_configuration_region_holds_the_configuration_read_and_its_sector_is_erased_after_it(self):
        lab.require('h880_asfound_config')
        config = lab.load('h880_asfound_config')
        end = REGION + len(config)
        self.assertEqual(end, 0x08CC3A)
        self.assertEqual(self.flash[REGION:end], config)
        self.assertEqual(set(self.flash[end:0x090000]), {0xFF})

    def test_the_staging_region_holds_the_application_but_for_one_byte(self):
        application = self.flash[APPLICATION:REGION]
        staged = self.flash[STAGING:STAGING + SECTOR]
        self.assertEqual(differing(application, staged), [2])

    def test_the_log_area_is_erased(self):
        self.assertEqual(set(self.flash[LOG:FLASH_END]), {0xFF})

    def test_the_identity_fields_are_the_units(self):
        record = unit_record('h880')
        if record is None:
            self.skipTest('the lab holds no record for the unit')
        self.assertEqual(self.flash[0x120:0x120 + len(record)], record)


class TheFlashPastTheConfiguration(unittest.TestCase):

    def setUp(self):
        lab.require('h880_flash', 'h880_asfound_config')
        self.flash = lab.load('h880_flash')
        self.end = REGION + len(lab.load('h880_asfound_config'))

    def test_four_stretches_end_in_the_end_marker_and_one_does_not(self):
        runs = stretches(self.flash, self.end, STAGING)
        self.assertEqual([(hex(a), hex(b), bytes(self.flash[b - 3:b + 1])) for a, b in runs], [
            ('0x90000', '0x9ed43', b'DKDK'),
            ('0xa0000', '0xc7c68', b'DKDK'),
            ('0xd0000', '0xd6d64', b'DKDK'),
            ('0xe0000', '0xe6b21', b'DKDK'),
            ('0xf0000', '0x1cffff', bytes.fromhex('02 56 02 56')),
        ])

    def test_no_cookie_past_the_configuration_and_these_end_markers(self):
        self.assertEqual(every(self.flash, b'TPTP', self.end, STAGING), [])
        self.assertEqual([hex(a) for a in every(self.flash, b'DKDK', self.end, STAGING)],
                         ['0x9ed40', '0xc7c65', '0xd6d61', '0xe6b1e'])

    def test_the_last_stretch_is_fourteen_blocks_of_repeated_words(self):
        block = self.flash[0x0F0000:STAGING]
        self.assertEqual(len(block), 14 * SECTOR)
        self.assertEqual(block.count(0xFF), 11090)
        words = [block[i] << 8 | block[i + 1] for i in range(0, len(block), 2)]
        self.assertEqual((len(words), sum(1 for a, b in zip(words, words[1:]) if a == b)), (458752, 414819))


if __name__ == '__main__':
    unittest.main()
