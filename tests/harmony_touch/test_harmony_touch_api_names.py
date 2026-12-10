#!/usr/bin/env python3
"""
The Harmony Touch's native names that act, held against the library's list of paths it never opens.

The Touch answers the file protocol from a native program, `usr/bin/hal` in its root filesystem, through a table
of fifty four entries, one per name, each with handler slots for open, close, write, length and the generate
calls. A name whose handler acts rather than stores or reads is one the library must never open:
`NEVER_OPENED_PATHS` in `packages/usb/src/filepipe.ts`.

* `TheActingNamesActOnAWriteOrAnOpen` reads the table out of the production image, 4.15.330: four actions fill
  the write slot alone, two fill the generate open slot alone, and the reboot and factory reset handlers name
  what they act on. Which names are actions is `KIND`, the handler reading, which these tests hold the slot
  sets against.
* `TheLibraryNeverOpensTheActingNames` holds the library's list to exactly those six and the two firmware
  names, with no lab.

The program is ARM and stripped, so nothing here depends on a symbol. What else the native names do is recorded
in `reference/architectures/harmony-touch/` and is not asserted here.
"""
import os
import re
import shutil
import struct
import tempfile
import unittest

import lab
from .test_harmony_touch_keys import SquashfsReader, members

IMAGE = 'touch_package_production'
UNSQUASHFS = shutil.which('unsquashfs')
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HAL = 'usr/bin/hal'

#: The name table: its address, one entry's size, the number of entries, and where the slots start in an
#: entry. An entry is a path pointer, an engine name pointer, a backing file pointer, then eleven slots.
TABLE, ENTRY, COUNT, SLOTS_AT = 0x37940, 56, 54, 12
#: The read only data section, VMA to end, and the global offset table's base, both read from the ELF's
#: section headers once; a position independent string reference is the table base plus a signed offset.
RODATA = (0x27890, 0x2f0fc)
GOT = 0x37634

#: Each name's kind, keyed by its path, or by its engine name where it has no path. Not in the table: this is
#: the reading of what each handler does, set against the page and, for the structural part, against the slots.
KIND = {
    '/sys/sysinfo': 'read', '/sys/reboot': 'action', '/sys/logread': 'read',
    '/fw/otaupdate': 'action', '/fw/hub-otaupdate': 'action',
    'control.': 'forward', 'harmony.': 'forward', 'proxy.': 'forward', 'connect.': 'forward',
    'setup.': 'forward', 'hub.notify': 'forward',
    '/ir/ir_cap': 'read', '/ir/ir_send': 'action', '/ir/ir_loopback': 'action', '/ir/ir_test': 'action',
    '/sys/time': 'change', '/rf/pair': 'action', '/rf/hid': 'change', '/rf/deviceinfo': 'read',
    '/rf/unpair': 'action', 'hot.stats': 'read', '/rf/hot': 'action', '/rf/test': 'action',
    '/sys/ping': 'read', '/sys/led': 'action', '/data/resource': 'read', '/sys/hlapi': 'forward',
    '/proc': 'read', '/sys/factoryreset': 'action', '/tde/flag': 'change', '/tde/powerstate': 'change',
    '/tde/vbat': 'read', '/tde/vdc': 'read', '/tde/vsys': 'read', '/tde/batttemp': 'read',
    '/tde/battcharge': 'read', '/tde/keyled': 'change', '/tde/backlight': 'change', '/tde/fb': 'action',
    '/tde/enable': 'action', '/tde/memtester': 'change', '/tde/msp430/version': 'read',
    '/tde/msp430/time': 'read', '/tde/lcd/model': 'read', '/tde/fgauge/vbat': 'read',
    '/tde/fgauge/current': 'read', '/tde/fgauge/soc': 'read', '/tde/fgauge/all': 'read',
    '/tde/shipmode': 'action', '/tde/haptic/diagnostic': 'action', '/tde/haptic/calibrate': 'action',
    '/tde/accel': 'read', '/sys/dropbear': 'change', '/sys/mfg': 'change',
}

#: The actions that fill the write slot alone, and so act on a write; the slot sets are read in the image below.
ACT_ON_A_WRITE = {'/sys/reboot', '/sys/factoryreset', '/tde/shipmode', '/tde/fb'}
#: The actions that fill the generate open slot alone, and so act on an open for reading.
ACT_ON_AN_OPEN = {'/tde/haptic/diagnostic', '/tde/haptic/calibrate'}
#: The two names that take a firmware package to install.
TAKE_FIRMWARE = {'/fw/otaupdate', '/fw/hub-otaupdate'}

FILEPIPE = os.path.join(ROOT, 'packages', 'usb', 'src', 'filepipe.ts')


class Elf:
    """Words and strings of a 32 bit little endian ELF by virtual address, through its load segments."""

    def __init__(self, data):
        self.data = data
        assert data[:4] == b'\x7fELF' and data[4] == 1 and data[5] == 1, 'not a 32 bit little endian ELF'
        phoff = struct.unpack_from('<I', data, 28)[0]
        entsize, count = struct.unpack_from('<HH', data, 42)
        self.segments = []
        for i in range(count):
            kind, offset, vaddr, _, filesz = struct.unpack_from('<5I', data, phoff + i * entsize)
            if kind == 1:
                self.segments.append((vaddr, offset, filesz))

    def offset(self, va):
        for vaddr, offset, size in self.segments:
            if vaddr <= va < vaddr + size:
                return va - vaddr + offset
        raise AssertionError('0x%x is in no load segment' % va)

    def word(self, va):
        return struct.unpack_from('<I', self.data, self.offset(va))[0]

    def string(self, va):
        at = self.offset(va)
        return self.data[at:self.data.index(b'\0', at)]

def signed(word):
    return word - 0x100000000 if word > 0x7fffffff else word


def c_string(elf, va):
    """The NUL terminated string at a virtual address, as text, or None if it is not all printable."""
    try:
        raw = elf.string(va)
    except AssertionError:
        return None
    if raw and all(0x20 <= b < 0x7f for b in raw):
        return raw.decode('ascii')
    return None


def entries(elf):
    """Each table entry as {path, engine, backing, slots}: the three names as text or None, and the tuple of
    slot indices whose handler pointer is set."""
    out = []
    for i in range(COUNT):
        base = TABLE + i * ENTRY
        path, engine, backing = (elf.word(base + 4 * w) for w in range(3))
        slots = tuple(s for s in range(11)
                      if elf.word(base + SLOTS_AT + 4 * s) != 0)
        out.append({
            'path': c_string(elf, path) if path else None,
            'engine': c_string(elf, engine) if engine else None,
            'backing': c_string(elf, backing) if backing else None,
            'slots': slots,
            'handlers': {s: elf.word(base + SLOTS_AT + 4 * s) for s in slots},
        })
    return out


def key(entry_or_row):
    """A name's key: its path, or its engine name where there is no path."""
    return entry_or_row['path'] or entry_or_row['engine']


def gotoff_strings(elf, start, limit=600):
    """Every read only string a function references, by walking its instructions and resolving each
    `ldr rX, [pc, #imm]` as a position independent offset from the global offset table base. A reference that
    does not land in the read only data, such as the base itself or a code address, is left out. The walk runs
    to the function's literal pool, which sits after the code, so it covers every return branch and not only
    the first; `pool` is the lowest literal address a load has reached, and the code ends where it begins."""
    found, va, pool = set(), start, start + 4 * limit
    while va < pool:
        word = elf.word(va)
        if (word & 0xFF7F0000) == 0xE51F0000:               # ldr rX, [pc, #imm]
            imm = word & 0xFFF
            literal = va + 8 + (imm if word & 0x00800000 else -imm)
            pool = min(pool, literal)
            target = (GOT + signed(elf.word(literal))) & 0xFFFFFFFF
            if RODATA[0] <= target < RODATA[1]:
                text = c_string(elf, target)
                if text is not None:
                    found.add(text)
        va += 4
    return found


@unittest.skipUnless(UNSQUASHFS, 'unsquashfs is not installed')
class TheNativeProgram(unittest.TestCase):
    """The name table parsed out of the production program, read once."""

    _elf = None

    @classmethod
    def setUpClass(cls):
        lab.require(IMAGE)
        if TheNativeProgram._elf is None:
            with tempfile.TemporaryDirectory() as directory:
                reader = SquashfsReader(members(IMAGE)['harmony-image.squashfs'], directory)
                TheNativeProgram._elf = Elf(reader.each([HAL])[HAL])
        cls.elf = TheNativeProgram._elf
        cls.entries = entries(cls.elf)
        cls.by_key = {key(e): e for e in cls.entries}

    def entry(self, name):
        return self.by_key[name]


class TheActingNamesActOnAWriteOrAnOpen(TheNativeProgram):
    """Fact 2 and point 1: the names that act, derived from their slots. Four actions fill the write slot
    alone (`/sys/reboot`, `/sys/factoryreset`, `/tde/shipmode`, `/tde/fb`), beside `/sys/time`, a change that
    also fills it; two actions fill the generate open slot alone (`/tde/haptic/diagnostic`,
    `/tde/haptic/calibrate`), beside `/tde/accel`, a read that also fills it. So a native name can act on an
    open for reading, which corrects the earlier reading that the only two actions both acted on a write.

    The slot shape alone does not say whether a lone write stores or acts, nor whether a lone open reads or
    acts: `/sys/time` and `/tde/accel` share those shapes and are a change and a read. That distinction is
    `KIND`, the handler reading, which these tests hold the slot sets against rather than re-derive."""

    def test_the_write_only_names_are_four_actions_and_the_clock(self):
        write_only = {key(e) for e in self.entries if e['slots'] == (2,)}
        self.assertEqual(write_only,
                         {'/sys/reboot', '/sys/factoryreset', '/tde/shipmode', '/tde/fb', '/sys/time'})
        self.assertEqual({n for n in write_only if KIND[n] == 'action'}, ACT_ON_A_WRITE)
        self.assertEqual({n for n in write_only if KIND[n] == 'change'}, {'/sys/time'})
        # The control: a read name has an open and a read slot, so filling the write slot alone means something.
        self.assertEqual(self.entry('/proc')['slots'], (0, 1, 3))

    def test_the_open_only_names_are_two_actions_and_the_accelerometer(self):
        open_only = {key(e) for e in self.entries if e['slots'] == (4,)}
        self.assertEqual(open_only, {'/tde/haptic/diagnostic', '/tde/haptic/calibrate', '/tde/accel'})
        self.assertEqual({n for n in open_only if KIND[n] == 'action'}, ACT_ON_AN_OPEN)
        self.assertEqual({n for n in open_only if KIND[n] == 'read'}, {'/tde/accel'})
        # `/ir/ir_loopback` and `/rf/test` fill an open slot (0) beside a generate (8) and a close (3), so they
        # too run a handler on being opened; what those open time handlers do is not read.
        for name in ('/ir/ir_loopback', '/rf/test'):
            self.assertEqual(self.entry(name)['slots'], (0, 3, 8), name)

    def test_the_reboot_handler_names_reboot_and_not_the_reset(self):
        held = gotoff_strings(self.elf, self.entry('/sys/reboot')['handlers'][2])
        self.assertIn('reboot', held)
        self.assertNotIn('all', held)
        self.assertNotIn('/cache/factoryreset', held)

    def test_the_factoryreset_handler_names_all_the_marker_and_the_two_device_nodes(self):
        held = gotoff_strings(self.elf, self.entry('/sys/factoryreset')['handlers'][2])
        for name in ('all', '/cache/factoryreset', '/dev/mspfw', '/dev/rffw'):
            self.assertIn(name, held, name)
        # It opens the two device nodes for writing (`w+`); what it writes to them, and what the drivers then
        # do, is not read here.
        self.assertIn('w+', held)
        self.assertNotIn('reboot', held)


class TheLibraryNeverOpensTheActingNames(unittest.TestCase):
    """Fact 5: the transport's list of paths it never opens is the acting names and the firmware names, no more
    and no fewer. Static, so it holds with no lab."""

    def never_opened(self):
        with open(FILEPIPE, encoding='utf-8') as f:
            source = f.read()
        found = re.search(r'export const NEVER_OPENED_PATHS: readonly string\[\] = \[(.*?)\];', source, re.S)
        self.assertIsNotNone(found, 'NEVER_OPENED_PATHS is declared in filepipe.ts')
        return re.findall(r"'([^']*)'", found.group(1))

    def test_the_list_is_the_names_that_act_on_a_write_or_an_open_and_the_firmware_names(self):
        paths = self.never_opened()
        self.assertEqual(len(paths), len(set(paths)), 'no path listed twice')
        self.assertEqual(set(paths), ACT_ON_A_WRITE | ACT_ON_AN_OPEN | TAKE_FIRMWARE)
        self.assertEqual(len(paths), 8)

    def test_every_listed_name_is_an_action_by_the_handler_reading(self):
        for path in self.never_opened():
            self.assertEqual(KIND[path], 'action', path)
        # The control: not every action is on the list, `/ir/ir_send` being one left behind the experiment
        # door, so the list is the acting names chosen by their slots and not every name of that kind.
        self.assertNotIn('/ir/ir_send', self.never_opened())



if __name__ == '__main__':
    unittest.main()
