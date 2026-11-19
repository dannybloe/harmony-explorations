#!/usr/bin/env python3
"""The Harmony 555 on the cable: which model it says it is, from two independent sources, and its firmware.

Until a unit arrived nothing about a Harmony 555 had been measured on a remote. The reference placed it on
the 5xx platform by `MODELS_BY_SKIN`, which names skin 48 as Logitech's client does, with the forum
comparison table's firmware 3.0. kkong42 had posted a 555's firmware and configuration as
harmony-decompiler issue 42, and atrugiel69 a configuration; neither had been set beside a unit. One unit,
read only, settles what is below.

## What was measured, and how

The unit was read by this library and nothing else: enumeration through `ioreg`, `GET_VERSION` and the
identity block through `read-identity.ts`, a configuration read through `read-config.ts`, the configuration
region twice through `read-region.ts`, and the two 64 KiB blocks of external flash below it through
`read-region.ts --anywhere`. Nothing was written, erased or reset. The unit's record is
`docs/test-notes/harmony-555.md`, and the prediction written before the reads is there too.

| route | what it states |
|---|---|
| the USB device descriptor, read off the live unit | product id `0xC111`, `bcdDevice` `0x0930`, product string `Harmony Remote 0-3.0.0` |
| `GET_VERSION`, the seven fields without the reply byte | `30 30 12 ff 90 30 09`: firmware 3.0, hardware 3.0, flash `FF:12`, architecture 9 with software type 0, skin `0x30`, platform `0x09` |
| the device descriptor inside the application image read at `0x810000` | `bcdDevice` `0x0930`, the same product string |
| base slot 1 of the configuration read off the unit | `09 09 30 0d 00 00 00`, architecture 9 and a version word whose low byte is `0x30` |

**Skin 48 from two independent sources.** The first three rows come out of one firmware build; the
configuration's record is the independent end, written by Logitech's compiler. Who compiled it, and for
which remote, is not known, since the unit is second hand. **The `bcdDevice` follows the plain binary rule**
of the 525's generation, protocol in the high byte and skin in the low (`tests/usb_protocol/test_usbdesc.py`,
`TestBcdDeviceCarriesTheSkin`); the 555 adds a model to it and no new evidence for the rule itself.

**The hardware field reads 3.0**, where the Harmony 515 reports 1.0 and the 525 2.5. That was not
predicted; the prediction took every field but the skin from the 525.

## The firmware

**The application is byte for byte the image kkong42 posted for a Harmony 555**, 65536 of 65536 bytes, so
that image is confirmed on a second unit. Its product string is the Harmony 525's, `Harmony Remote 0-3.0.0`,
but it is not the 525's image: its descriptor states skin 48 where the 525's states 22, and 13485 of the
65536 bytes differ at the same offsets. An aligned count cannot see code that moved, so how close the two
builds are is not established and the count is not asserted.

**The safe mode image is not the one kkong42 posted**: it differs in 63 bytes, and its descriptor names
`Harmony Remote 4-2.5.0` where theirs names `4-2.6.0`, both with `bcdDevice` `0x0930`. So two 555s carry one
application and two safe mode builds. The 525's safe mode image names `Harmony Safe Mode!` instead.

**The application carries a safe mode container at `0x8000`**, as the 525's and the 515's do. Its base slot 1
is the three bytes `09 09 29`: **skin 41, the Harmony 550, not the unit's own 48**, built in 2005. That
separates the two readings the 515's test left open. The 525's container names 18 where the remote is 22,
the 515's names 67, its own; 18, 67 and 41 are each the lower skin of their regional pair, so "the lower of
the pair" fits all three, and "the remote's own model" is ruled out by this one. Neither is established as
the rule: three containers, no reading of what writes the record.

## The configuration region

The five 64 KiB blocks from `0x820000` to `0x870000`, read twice, identical. The first pass retried one
window and the second none. **They begin with the configuration read in the same session, byte for byte, and
every byte after its 111411 is erased**, so no remains of an earlier configuration lie behind it.

## What this does not settle

The 555's face, keys and screen; its flash size beyond the identity `FF:12`; the processor's internal flash
and its EEPROM, which no library script reads; whether the 550 behaves the same; and what a 555 in safe mode
enumerates as, which must not be found out by entering it.

## Sources checked first

The reference (`reference/architectures/harmony-5xx/`, `reference/config-format/header-records.md`), the
515's test, which this follows, and the lab register's rows for kkong42's, atrugiel69's and bob deyoung's
dumps. Logitech's client was not read for this: the skin's name is already its statement through
`models.ts`, and nothing here depends on how the client drives the remote.
"""
import unittest

import lab
from harmony import gspm, usbdesc

# Read off the unit, not out of any file: these are the hardware half of the closure.
MEASURED_BCD_DEVICE = 0x0930
MEASURED_PRODUCT_STRING = 'Harmony Remote 0-3.0.0'
MEASURED_VERSION_FIELDS = bytes.fromhex('30 30 12 ff 90 30 09')

SKIN = 48
# The Harmony 550, the 555's regional twin in the model table.
TWIN_SKIN = 41


def slot_bytes(data: bytes, slot: int) -> bytes:
    """A base slot's bytes, taken as the gap to the next pointer, the way the reference states it."""
    container = gspm.parse(data)
    addresses = {s.slot: s.address for s in container.sections}
    start = container.blob_offset + addresses[slot] - container.flash_base
    end = container.blob_offset + addresses[slot + 1] - container.flash_base
    return data[start:end]


class TheFirmwareAndTheConfigurationBothStateSkin48(unittest.TestCase):

    def test_the_measured_descriptor_reads_as_skin_48_under_the_plain_rule(self):
        self.assertEqual(MEASURED_BCD_DEVICE >> 8, 9, 'the protocol, in the high byte')
        self.assertEqual(usbdesc.skin_id(MEASURED_BCD_DEVICE), SKIN)

    def test_the_version_fields_state_the_same_skin_firmware_3_0_and_hardware_3_0(self):
        fields = MEASURED_VERSION_FIELDS
        self.assertEqual((fields[0] >> 4, fields[0] & 0xF), (3, 0), 'firmware 3.0')
        self.assertEqual((fields[1] >> 4, fields[1] & 0xF), (3, 0), 'hardware 3.0')
        self.assertEqual((fields[4] >> 4, fields[4] & 0xF), (9, 0), 'architecture 9, application')
        self.assertEqual(fields[5], SKIN)
        self.assertEqual(fields[6], 0x09, 'platform byte, as on the Harmony 525')

    def test_the_firmware_image_carries_the_descriptor_the_unit_served(self):
        lab.require('h555_application_firmware')
        found = usbdesc.summary(lab.load('h555_application_firmware'), 0)
        self.assertIsNotNone(found)
        self.assertEqual(found['bcd_device'], MEASURED_BCD_DEVICE)
        self.assertEqual(found['skin'], SKIN)
        self.assertIn(MEASURED_PRODUCT_STRING, found['strings'])

    def test_the_configuration_read_off_it_states_the_same_skin(self):
        """The independent end: written by Logitech's compiler, not by the remote's firmware."""
        lab.require('h555_asfound_config')
        config = lab.load('h555_asfound_config')
        container = gspm.parse(config)
        self.assertEqual(container.architecture, 9)
        self.assertEqual(container.version_word, 0x0D30)
        self.assertEqual(container.version_word & 0xFF, SKIN)
        self.assertEqual(slot_bytes(config, 1), bytes.fromhex('09 09 30 0d 00 00 00'))

    def test_the_same_two_readers_give_22_on_the_harmony_525(self):
        """The calibration: the image's descriptor and a configuration's record, on the other model."""
        lab.require('h525_code', 'h525_friend_asfound_config')
        self.assertEqual(usbdesc.summary(lab.load('h525_code'), 0x0000)['skin'], 22)
        self.assertEqual(gspm.parse(lab.load('h525_friend_asfound_config')).version_word & 0xFF, 22)


class TheUnitRunsTheContributedApplicationAndAnotherSafeMode(unittest.TestCase):

    def test_the_application_equals_the_one_kkong42_posted(self):
        lab.require('h555_application_firmware', 'h555_contributed_application')
        mine = lab.load('h555_application_firmware')
        self.assertEqual(len(mine), 65536)
        self.assertEqual(mine, lab.load('h555_contributed_application'))

    def test_the_safe_mode_image_is_another_build_than_kkong42s(self):
        lab.require('h555_safemode_firmware', 'h555_contributed_safemode')
        mine, theirs = lab.load('h555_safemode_firmware'), lab.load('h555_contributed_safemode')
        self.assertEqual((len(mine), len(theirs)), (65536, 65536))
        self.assertEqual(sum(1 for a, b in zip(mine, theirs) if a != b), 63)
        ours, posted = usbdesc.summary(mine, 0), usbdesc.summary(theirs, 0)
        self.assertEqual(ours['strings'], ['Harmony Remote 4-2.5.0'])
        self.assertEqual(posted['strings'], ['Harmony Remote 4-2.6.0'])
        self.assertEqual((ours['bcd_device'], posted['bcd_device']), (MEASURED_BCD_DEVICE, MEASURED_BCD_DEVICE))

    def test_the_application_states_the_525s_version_and_is_not_the_525s_image(self):
        lab.require('h555_application_firmware', 'h525_external_firmware')
        mine, theirs = lab.load('h555_application_firmware'), lab.load('h525_external_firmware')
        self.assertIn('Harmony Remote 0-3.0.0', usbdesc.summary(theirs, 0)['strings'])
        self.assertIn('Harmony Remote 0-3.0.0', usbdesc.summary(mine, 0)['strings'])
        self.assertEqual(usbdesc.summary(theirs, 0)['skin'], 22)
        self.assertNotEqual(mine, theirs)

    def test_the_safe_mode_container_inside_names_the_550_not_the_555(self):
        """Skin 41 in three bytes, where the unit is 48: the container does not name the remote's own model."""
        lab.require('h555_application_firmware', 'h515_application_firmware', 'h525_external_firmware')
        image = lab.load('h555_application_firmware')
        container = gspm.parse(image)
        self.assertEqual(container.blob_offset, 0x8000)
        self.assertEqual(container.architecture, 9)
        self.assertEqual(container.built_at.year, 2005)
        self.assertEqual(slot_bytes(image, 1), bytes([9, 9, TWIN_SKIN]))
        self.assertNotEqual(TWIN_SKIN, SKIN)
        # The other two, read the same way: the 525's names 18 where it is 22, the 515's its own 67. Each of
        # 18, 67 and 41 is the lower skin of its regional pair.
        self.assertEqual(slot_bytes(lab.load('h525_external_firmware'), 1), bytes([9, 9, 18]))
        self.assertEqual(slot_bytes(lab.load('h515_application_firmware'), 1)[:3], bytes([9, 9, 67]))


class TheConfigurationRegion(unittest.TestCase):

    def setUp(self):
        lab.require('h555_region', 'h555_region_2', 'h555_asfound_config')
        self.region = lab.load('h555_region')

    def test_the_two_reads_are_identical_and_five_blocks_long(self):
        self.assertEqual(len(self.region), 5 * 0x10000)
        self.assertEqual(self.region, lab.load('h555_region_2'))

    def test_it_holds_the_configuration_read_whole_and_nothing_after_it(self):
        config = lab.load('h555_asfound_config')
        self.assertEqual(len(config), 111411)
        self.assertEqual(self.region[:len(config)], config)
        self.assertEqual(set(self.region[len(config):]), {0xFF})
        # The container parses with its own checks, and states the unit's architecture and skin.
        container = gspm.parse(config)
        self.assertEqual((container.architecture, container.version_word & 0xFF), (9, SKIN))


if __name__ == '__main__':
    unittest.main()
