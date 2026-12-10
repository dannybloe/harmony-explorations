#!/usr/bin/env python3
"""Two checks of the SDK's data against Logitech's own client and service replies.

* `ButtonMapCompleteness`: the button names Logitech's service offers for the Harmony One and the Harmony 600,
  from the lab's captured map list replies, against the names the drawings of `packages/silhouettes` place on
  a scan code, read back from the keys page each drawing generates, `reference_keys.py`. Both directions are
  exact: every name offered is placed and nothing placed is a name not offered.
* `TheEraseBlockAtTheRehearsalAddressIsSixtyFourKiB`: `ERASE_BLOCK_SIZE` in `packages/usb/src/rails.ts` for
  the Harmony One and the Harmony 880 and 885, against the block the decompiled classic client's flash table
  gives for the part each remote names.

Logitech's code stays in the lab and nothing of it is quoted; what travels is names and numbers.
"""
import io
import os
import re
import unittest

import lab
from reference_keys import generated_keys


#: The button map captures, one per bench remote, and they are the only two files here whose names
#: carry a skin, which is why they are safe to reach by name at all.
BUTTON_MAP_REPLIES = ('GET_MapList_skin54.json', 'GET_MapList_skin71.json')


def button_names(reply):
    """Every button the maps in one reply name, by the kind of map naming it."""
    per_kind = {}
    for button_map in reply['ButtonMaps']:
        kind = button_map['__type'].split(':')[0]
        named = {b['ButtonKey'] for b in button_map['Buttons'] if b.get('ButtonKey')}
        per_kind[kind] = per_kind.get(kind, set()) | named
    return per_kind


class ButtonMapCompleteness(unittest.TestCase):
    """Whether the drawings used every name the vendor offered, and invented none.

    Section 133 named a scan code by decoding its infrared record into the bit frame a device sees and
    looking the frame up in the catalogue and button maps of the account that generated the config.
    What it never checked is the **other** direction, section 145: that the vendor's own maps hold no
    button left unplaced, and that nothing placed is a button the maps do not name.

    Both sides come out exact on both remotes, which is a completeness closure rather than a new name.
    The vendor names 36 buttons for the Harmony One and 40 for the Harmony 600. Section 145 found 32 and
    36 of them placed and the four arrow keys of each left in two symmetric pairs; the devices' own maps
    decided those pairs since, sections 398 and 323, so every name is placed now and nothing is left over
    either way, on either remote.

    **Where the placed names come from.** Until plan 009's step 3.3 this read `reference/button-maps.md`,
    a hand kept table. The scan codes are the drawings' data now, and this reads them from the keys page
    each drawing generates, `reference_keys.py`: a key whose name is Logitech's, `catalogue`, is a key
    placed against a code.
    """

    def setUp(self):
        lab.require_responses(*BUTTON_MAP_REPLIES)

    def test_every_name_the_vendor_offers_is_accounted_for(self):
        for reply, folder, placed_count in (
            ('GET_MapList_skin54.json', 'harmony-one', 36),
            ('GET_MapList_skin71.json', 'harmony-600', 40),
        ):
            with self.subTest(reply=reply):
                kinds = button_names(lab.response(reply))
                # A `RootButtonMap` is neither a device layout nor an activity's, and on the Harmony 600
                # it holds exactly the two activity keys, which send no infrared code at all and are
                # named by section 120's chain instead. So the population to compare against is the
                # activity and device maps, and the root map is asserted separately below.
                offered = kinds.get('ActivityButtonMap', set()) | kinds.get('DeviceButtonMap', set())
                keys = generated_keys(folder)
                placed = {name for name, (_, source, scan, _) in keys.items() if source == 'catalogue'}
                self.assertEqual(len(placed), placed_count)
                # Every one of them against a code: a name of Logitech's with no code would be a
                # catalogue name nothing measured.
                self.assertEqual({name for name in placed if keys[name][2] is None}, set())
                self.assertEqual(offered - placed, set(), 'a name the drawing never placed')
                self.assertEqual(placed - offered, set(), 'a name the vendor never offered')


CLASSIC_SOURCE = ('software', 'classic', 'src')


def classic_sources():
    """Every decompiled Java file of the classic client, or None when the lab has not got them."""
    if not lab.LAB:
        return None
    root = os.path.join(lab.LAB, *CLASSIC_SOURCE)
    if not os.path.isdir(root):
        return None
    found = []
    for base, _dirs, files in os.walk(root):
        for name in files:
            if name.endswith('.java'):
                found.append(os.path.join(base, name))
    return found


#: The JEDEC pair the two bench Harmony Ones report in their version block, manufacturer then
#: device. Recorded in `reference/architectures/harmony-one/memory.md` and re-read off the spare on
#: 30 August 2026 by `packages/usb/bin/rehearse-block.ts`, which now prints it for this reason.
BENCH_ONE_FLASH = (0x1f, 0xc8)

#: Where the write rehearsal erases, and the base of the arch 12 config region.
REHEARSAL_BLOCK = 0x040000


def flash_geometry(source, manufacturer, device):
    """The block table Logitech's client builds for one JEDEC pair, as a list of (count, size).

    Read out of the factory's nested switch rather than transcribed, which is this file's whole
    convention: a table read off a screen once is a table nobody can check. Only the part below the
    physical size marker is returned, which is the flash itself; what follows in every arm is the
    unused hole and the internal program memory window, neither of which an erase address reaches.
    """
    outer = re.search(r'\n\s*case %d: \{' % manufacturer, source)
    if outer is None:
        return None
    rest = source[outer.end():]
    inner = re.search(r'\n\s*case %d: \{' % device, rest)
    if inner is None:
        return None
    arm = rest[inner.end():]
    end = arm.find('setPhysicalSerialFlashSize')
    if end < 0:
        end = arm.find('break;')
    arm = arm[:end]
    out = []
    for count, size, single in re.findall(
            r'addMultipleBlocks\((\d+),\s*(\d+)\)|addBlock\((\d+)\)', arm):
        out.append((int(count), int(size)) if count else (1, int(single)))
    return out


def block_at(geometry, address):
    """The (start, size) of the block an address falls in, walking the table from zero.

    The same walk `eraseFlash` performs, which is why it is worth reproducing rather than indexing:
    the client sums block lengths from address zero to find where to start erasing.
    """
    at = 0
    for count, size in geometry:
        for _ in range(count):
            if at <= address < at + size:
                return at, size
            at += size
    return None


class TheEraseBlockAtTheRehearsalAddressIsSixtyFourKiB(unittest.TestCase):
    """Section 221: which row of the client's flash table applies to the remote on the bench.

    `ERASE_BLOCK_SIZE` in `packages/usb/src/rails.ts` has been client sourced and unconfirmed since
    9 August 2026, and that docstring names the confirmation that costs no write: the client picks
    its block table from the chip's JEDEC manufacturer and device id, which it reads over USB, so
    reading that id off the unit and matching it to a row settles which row applies. The id is
    `1F:C8`. This is that match, recomputed from the client's own factory.

    It does not confirm that the chip erases 64 KiB. It confirms that **Logitech believed this
    part does**, for the part the remote names, which is a strictly narrower and more useful claim
    than the one the rail carried, and the remaining doubt is now about one row of one table rather
    than about a whole architecture.
    """

    def setUp(self):
        sources = classic_sources()
        if sources is None:
            self.skipTest('no decompiled classic client in the lab')
        factory = [p for p in sources if p.endswith('FlashMemoryFactory.java')]
        self.assertEqual(len(factory), 1, 'the flash memory factory, exactly once')
        with io.open(factory[0], encoding='utf-8', errors='replace') as fh:
            self.source = fh.read()

    def test_the_rail_carries_the_number_this_row_states(self):
        """The ledger's own rule: a client sourced number is asserted against the code that uses it.

        Without this the table could be re-read correctly while `ERASE_BLOCK_SIZE` said something
        else, which is the two copies state this repository refuses everywhere.
        """
        rails = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..',
                             'packages', 'usb', 'src', 'rails.ts')
        with io.open(rails, encoding='utf-8') as fh:
            text = fh.read()
        table = re.search(r'ERASE_BLOCK_SIZE[^=]*= \{(.*?)\};', text, re.S)
        self.assertIsNotNone(table, 'no erase block table in rails.ts')
        rows = dict(re.findall(r'(\d+):\s*(0x[0-9a-f]+)', table.group(1)))
        # **This asserted the whole table was one row until 5 September 2026.** Arch 9 (Harmony 525)
        # gained one in section 267, so the equality failed for a reason that is not this claim: the
        # ledger's rule is that a **client sourced** number is checked against the code that uses it,
        # and arch 9's number is not client sourced at all. It was read out of the 525's own firmware,
        # which the client's block table says nothing about, so this test deliberately does not judge
        # it. `tests/harmony_5xx/test_harmony_525_flash.py` is what holds arch 9's row up, against the image.
        #
        # The row list is still pinned rather than only the arch 12 entry, because a row appearing
        # from nowhere should make somebody look. It is the population that moved, not the claim.
        # **Arch 14 (Harmony 600, 650 and 700) gained its row on 27 September 2026**, section 281, off
        # the same kind of evidence as arch 9's, the eraser's opcode in its own firmware images, so
        # this does not judge it either; `tests/harmony_600_650_700/test_arch14_write_target.py` does.
        #
        # **Arch 8 (Harmony 880 and 885) gained its row for its first block rehearsal, and that one is
        # client sourced**, so this does judge it: the client's walk for the Atmel part the 885's
        # firmware knows, `1F:C0`, puts every block of the configuration region, `0x020000` to the
        # ceiling at `0x1D0000`, on a 64 KiB boundary in a 64 KiB block. The other part, `01:49`, is device
        # 73 under manufacturer 1, whose case falls through to device 76's body, which `flash_geometry`
        # does not follow, so the fall through is asserted as text and the walk is run on 76's arm. The
        # first rehearsal on a unit measures whichever part is fitted.
        self.assertEqual(sorted(rows), ['12', '14', '8', '9'])
        self.assertEqual(rows['12'], '0x10000')
        geometry = flash_geometry(self.source, *BENCH_ONE_FLASH)
        self.assertEqual(block_at(geometry, REHEARSAL_BLOCK)[1], 0x10000)
        self.assertEqual(rows['8'], '0x10000')
        atmel = flash_geometry(self.source, 0x1f, 0xc0)
        for block in range(0x020000, 0x1D0000, 0x10000):
            self.assertEqual(block_at(atmel, block), (block, 0x10000), hex(block))
        self.assertRegex(self.source, r'case 73:\s*case 76:')
        spansion = flash_geometry(self.source, 0x01, 76)
        for block in range(0x020000, 0x1D0000, 0x10000):
            self.assertEqual(block_at(spansion, block), (block, 0x10000), hex(block))


if __name__ == '__main__':
    unittest.main()
