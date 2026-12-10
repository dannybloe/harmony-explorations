"""The arch 14 write rails of `packages/usb/src/rails.ts`, held to the Harmony 600, 650, 665 and 700 firmware.

* **The erase block and the ceiling.** `ERASE_BLOCK_SIZE[14]` is 64 KiB because the one routine that erases
  external flash sends the SPI opcode `0xD8`, the 64 KiB block erase, which `TheArch14EraseIsASixtyFourKiBBlock`
  decodes in every arch 14 image; `WRITABLE_CEILING[14]` is `0x200000` because the flash address classifier
  refuses a top byte of `0x20` or more, which `test_findings.TestTheFlashAddressIsClassifiedBeforeItIsUsed`
  reads per image.
* **The cache drop and the restart on the 0.2 builds**, the two commands the config writer sends, read on the
  Harmony 600's and the Harmony 650's bench builds: what they clear and set, and that neither writes program
  memory, and on 2.8, 0.4 and 0.5 the flag the drop sets that the next boot turns into a reload. The later
  builds' drop is compared with this one in `test_harmony_700_cache_drop.py`, and the writer's list of builds
  whose drop and restart are read is held in `test_harmony_700_status_byte.py`.
* **The settings write on the later builds**, `TheSettingsWriteIsTheZeroPointTwoPathOnTheLaterBuilds`: the 0.2
  path with only data addresses and call targets moved on 0.4, 0.5 and 2.8, against `SETTINGS_WRITE_READ_ON`.
"""

import pathlib
import re
import unittest

import lab
from harmony.pic18 import chains, isa

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent

#: image -> the address of the `MOVLW 0xD8` inside the external flash block erase. The routine selects
#: the part, sends write enable, and then loads the opcode for the byte sender, so the instruction
#: before it is a `MOVLB` and the one after a `MOVWF`, which is what separates it from the one other
#: `MOVLW 0xD8` in each image, a comparison followed by `SUBWF`.
ERASE_OPCODE_AT = {
    'h600_code_complete': 0x17462,
    'h650_bench_code': 0x17462,
    'h650_code': 0x18B9E,
    'h700_code': 0x18DC6,
    # The Harmony 665's 0.5, read off the unit.
    'h665_code': 0x18F6C,
}
BASE = 0x9000
SPI_BLOCK_ERASE = 0xD8


def _rail_row(table):
    """One table of `rails.ts`, as {architecture: value}."""
    text = (ROOT / 'packages' / 'usb' / 'src' / 'rails.ts').read_text(encoding='utf-8')
    body = re.search(table + r'[^=]*= \{(.*?)\};', text, re.S)
    return {int(a): int(v, 16) for a, v in re.findall(r'(\d+):\s*(0x[0-9a-fA-F]+)', body.group(1))}


class TheArch14EraseIsASixtyFourKiBBlock(unittest.TestCase):

    def test_every_arch14_image_loads_the_block_erase_opcode_stores_it_and_calls_out(self):
        # What this asserts is the shape, `MOVLB`, `MOVLW 0xD8`, `MOVWF`, `CALL`. That the call lands
        # on the SPI byte sender is the blind reviewer's trace on the 600's image and is not re-derived
        # here for the other three, which is why the title stops at "calls out".
        lab.require(*ERASE_OPCODE_AT)
        for name, at in sorted(ERASE_OPCODE_AT.items()):
            with self.subTest(name):
                code = lab.load(name)
                before, here, after, call = (isa.decode(code, at - BASE + d, BASE)
                                             for d in (-2, 0, 2, 4))
                self.assertEqual(here.mnemonic, 'MOVLW')
                self.assertEqual(here.fields['k'], SPI_BLOCK_ERASE)
                self.assertEqual(before.mnemonic, 'MOVLB')
                self.assertEqual(after.mnemonic, 'MOVWF')
                self.assertEqual(call.mnemonic, 'CALL')

    def test_each_image_loads_that_opcode_in_exactly_two_places_and_only_one_is_a_send(self):
        # The control that the table above names the eraser and not an arbitrary 0xD8: every aligned
        # `MOVLW 0xD8` in each image, and the one that is not the eraser is a timer compare,
        # `SUBWF TMR0H,W` then a branch on carry.
        lab.require(*ERASE_OPCODE_AT)
        for name, at in sorted(ERASE_OPCODE_AT.items()):
            with self.subTest(name):
                code = lab.load(name)
                hits = [o + BASE for o in range(0, len(code) - 1, 2)
                        if code[o:o + 2] == bytes([SPI_BLOCK_ERASE, 0x0E])]
                self.assertEqual(len(hits), 2)
                self.assertIn(at, hits)
                other = next(h for h in hits if h != at)
                self.assertEqual(isa.decode(code, other - BASE + 2, BASE).mnemonic, 'SUBWF')

    def test_the_rails_carry_the_block_and_the_ceiling_the_two_firmware_tests_establish(self):
        # The firmware half is the eraser tests above and the classifier's ceiling in
        # `test_findings.TestTheFlashAddressIsClassifiedBeforeItIsUsed`; this is the rails half,
        # compared against the values those establish rather than reading the images again.
        self.assertEqual(_rail_row('ERASE_BLOCK_SIZE')[14], 0x10000)
        # The classifier's ceiling is a top byte, so the address is that byte shifted by sixteen.
        self.assertEqual(_rail_row('WRITABLE_CEILING')[14], 0x20 << 16)
        self.assertEqual(_rail_row('CONFIG_REGION_BASE')[14], 0x030000)


# ---------------------------------------------------------------------------------------------------
# Section 282: the cache drop and the restart on the two 0.2 builds, read before either was sent.
# Every address below is the Harmony 650's own build and the Harmony 600's alike, which the first test
# of the first class asserts by comparing the bytes of every routine named, so a claim here is about
# both units. The two builds differ elsewhere, in 1395 bytes, section 281.

BUILDS_02 = ('h600_code_complete', 'h650_bench_code')

WRITE_MISC_CHAIN = 0xC314
CACHE_DROP = 0xC344             # WRITE_MISC selector 2
DESCRIPTOR_LOOP = 0x15E1E
ERASE_PARSE = 0xC240            # ERASE_FLASH's parse handler, state 8
STORE_WRITE = 0xDD16            # write one setting; compacts when both pages are full
STORE_ERASE = 0x19C2E           # erase one 1 KiB block of internal program memory
ESCAPE_CHAIN = 0xBCDA
MODE_CHAIN = 0x150DE
RESET_PATH = 0x1516E

#: The routines a claim below rests on, as (start, end) byte ranges compared between the two builds.
#: The store's whole manager, `0xD276` to `0xDE00`, covers the copy at `0xD442`, the reformat at
#: `0xD804` and the lookups; the restart's callees are the last three.
SHARED = ((WRITE_MISC_CHAIN, 0xC364), (0xC430, 0xC432), (DESCRIPTOR_LOOP, 0x15E88), (0x107A2, 0x107C4),
          (ERASE_PARSE, 0xC2D0), (0xD276, 0xDE00), (0x19906, 0x19940), (STORE_ERASE, 0x19C50),
          (0xBCBC, 0xBD16), (0x15084, 0x1509A), (MODE_CHAIN, 0x150EC), (RESET_PATH, 0x15190),
          (0x189FA, 0x18A10), (0x18B2A, 0x18B40))

#: The unlock sequence and the table write, which is what writing internal program memory needs.
EECON1, EECON2 = 0xFA6, 0xFA7
SKIPS = {'BTFSS', 'BTFSC', 'CPFSEQ', 'CPFSGT', 'CPFSLT', 'DECFSZ', 'DCFSNZ', 'INCFSZ', 'INFSNZ',
         'TSTFSZ'}


def _at(code, address):
    return isa.decode(code, address - BASE, BASE)


def _walk(code, entry, stop=()):
    """Every instruction reachable from `entry`, as (address, instruction).

    Follows fall through, both arms of a branch and of a skip, and every call; stops at a return or
    at an address in `stop`, which is how a handler's shared exit is left out of its own walk.
    """
    seen, work, out = set(), [entry], []
    while work:
        address = work.pop()
        if address in seen or address in stop or not BASE <= address < BASE + len(code):
            continue
        seen.add(address)
        instr = _at(code, address)
        out.append((address, instr))
        name, following = instr.mnemonic, address + 2 * instr.words
        if name in ('RETURN', 'RETLW', 'RETFIE', 'RESET'):
            continue
        target = instr.fields.get('target')
        if name in ('GOTO', 'BRA'):
            work.append(target)
            continue
        if target is not None:
            work.append(target)
        work.append(following)
        if name in SKIPS:
            work.append(following + 2 * _at(code, following).words)
    return out


def _writes_program_memory(code, entry, stop=()):
    """Whether anything reachable from `entry` writes EECON1 or EECON2 or executes a table write.

    Follows fall through, both arms of a branch and of a skip, and every call; stops at a return or
    at an address in `stop`, which is how a handler's shared exit is left out of its own walk.
    """
    seen, work = set(), [entry]
    while work:
        address = work.pop()
        if address in seen or address in stop or not BASE <= address < BASE + len(code):
            continue
        seen.add(address)
        instr = _at(code, address)
        name, following = instr.mnemonic, address + 2 * instr.words
        if name.startswith('TBLWT'):
            return True
        target_register = instr.fields.get('dst')
        if target_register is None and instr.fields.get('a') == 0:
            target_register = 0xF00 | instr.fields.get('f', 0)
        if name in ('MOVWF', 'MOVFF', 'CLRF', 'SETF', 'BSF', 'BCF') \
                and target_register in (EECON1, EECON2):
            return True
        if name in ('RETURN', 'RETLW', 'RETFIE', 'RESET'):
            continue
        target = instr.fields.get('target')
        if name in ('GOTO', 'BRA'):
            work.append(target)
            continue
        if target is not None:
            work.append(target)
        work.append(following)
        if name in SKIPS:
            work.append(following + 2 * _at(code, following).words)
    return False


class TheCacheDropOnTheTwoZeroPointTwoBuilds(unittest.TestCase):

    def test_every_routine_this_rests_on_is_byte_identical_on_the_600_and_the_650(self):
        lab.require(*BUILDS_02)
        h600, h650 = (lab.load(n) for n in BUILDS_02)
        for start, end in SHARED:
            with self.subTest(hex(start)):
                self.assertEqual(h600[start - BASE:end - BASE], h650[start - BASE:end - BASE])

    def test_selector_2_is_the_executor_the_chain_names(self):
        lab.require(*BUILDS_02)
        for name in BUILDS_02:
            with self.subTest(name):
                table = chains.chain_table(lab.load(name), BASE, WRITE_MISC_CHAIN)
                self.assertEqual(set(table), {1, 2, 5, 6, 7, 8, 9, 10, 11})
                self.assertEqual(table[2], CACHE_DROP)
                # The calibration case, as section 97 has it: 0x07 is the RAM write.
                self.assertEqual(_at(lab.load(name), table[7]).fields['dst'], 0xFE9)

    def test_it_clears_four_records_then_the_verdict_and_the_select_bit_and_sets_a_flag(self):
        lab.require('h650_bench_code')
        code = lab.load('h650_bench_code')
        call = _at(code, CACHE_DROP)
        self.assertEqual((call.mnemonic, call.fields['target']), ('CALL', DESCRIPTOR_LOOP))
        # Bank 6 then BCF 0x8B,2: the verdict bit of flags byte 0x68B, section 252.
        self.assertEqual((_at(code, 0xC348).mnemonic, _at(code, 0xC348).fields['k']), ('MOVLB', 6))
        verdict = _at(code, 0xC34A)
        self.assertEqual((verdict.mnemonic, verdict.fields['f'], verdict.fields['b']), ('BCF', 0x8B, 2))
        # Bank 7, 1 into 0x25: the flag at 0x725 the next erase reads.
        self.assertEqual(_at(code, 0xC34C).fields['k'], 7)
        self.assertEqual(_at(code, 0xC34E).fields['k'], 1)
        self.assertEqual((_at(code, 0xC350).mnemonic, _at(code, 0xC350).fields['f']), ('MOVWF', 0x25))
        select = _at(code, 0xC35A)
        self.assertEqual((select.mnemonic, select.fields['f'], select.fields['b']), ('BCF', 0x8B, 4))
        # The loop: four records of five bytes at 0xEE6. Arch 12 has three at 0xEE8, section 246.
        self.assertEqual(_at(code, 0x15E22).fields['k'], 4)
        self.assertEqual(_at(code, 0x15E2A).mnemonic, 'MULLW')
        self.assertEqual(_at(code, 0x15E2A).fields['k'], 5)
        self.assertEqual((_at(code, 0x15E34).fields['k'], _at(code, 0x15E38).fields['k']), (0xE6, 0x0E))

    def test_the_drop_itself_writes_no_program_memory_and_the_control_does(self):
        lab.require('h650_bench_code')
        code = lab.load('h650_bench_code')
        self.assertFalse(_writes_program_memory(code, CACHE_DROP, stop={0xC430}))
        # The control: the settings store's writer is found by the same walk.
        self.assertTrue(_writes_program_memory(code, STORE_WRITE))


class TheRestartOnTheZeroPointTwoBuilds(unittest.TestCase):

    def setUp(self):
        lab.require('h650_bench_code')
        self.code = lab.load('h650_bench_code')

    def test_the_escape_sends_2_and_3_to_one_flag(self):
        table = chains.chain_table(self.code, BASE, ESCAPE_CHAIN)
        self.assertEqual(table, {5: 0xBD0A, 2: 0xBCFC, 3: 0xBCFC, 1: 0xBCEC})
        self.assertEqual((_at(self.code, 0xBCFC).fields['k'], _at(self.code, 0xBCFE).fields['k']), (1, 1))
        self.assertEqual((_at(self.code, 0xBD00).mnemonic, _at(self.code, 0xBD00).fields['f']),
                         ('MOVWF', 0xFF))

    def test_the_flag_puts_the_mode_to_3_and_mode_3_ends_in_reset(self):
        self.assertEqual(_at(self.code, 0x15090).fields['f'], 0xFF)
        self.assertEqual(_at(self.code, 0x15096).fields['k'], 3)
        self.assertEqual(_at(self.code, 0x15098).fields['f'], 0x40)
        self.assertEqual(chains.chain_table(self.code, BASE, MODE_CHAIN)[3], RESET_PATH)
        self.assertEqual(_at(self.code, 0x1518C).mnemonic, 'RESET')

    def test_nothing_on_the_way_writes_program_memory(self):
        self.assertFalse(_writes_program_memory(self.code, RESET_PATH))


class TheLaterBuildsForceAReloadAfterACacheDrop(unittest.TestCase):
    """Section 283: on the 700 2.8 and the 650's 0.4 package the drop sets a flag that the next boot
    turns into a spoiled sum, and the 0.2 builds this unit runs have no such flag. The Harmony 665's 0.5
    does it at the 0.4 package's addresses."""

    SITES = {'h700_code': (0xC3EC, 0x1621E, 0x16228, 0x01, 0xE9, 0xEC),
             'h650_code': (0xC3EC, 0x15FD4, 0x15FDE, 0x00, 0xE9, 0xEC),
             'h665_code': (0xC3EC, 0x15FD4, 0x15FDE, 0x00, 0xE9, 0xEC)}

    def test_the_drop_writes_the_flag_and_the_boot_clears_it_and_increments_the_sum(self):
        lab.require(*self.SITES)
        for name, (drop, read, bump, bank, flag, total) in self.SITES.items():
            with self.subTest(name):
                code = lab.load(name)
                self.assertEqual((_at(code, drop).mnemonic, _at(code, drop).fields['f']), ('MOVWF', flag))
                self.assertEqual((_at(code, drop - 2).mnemonic, _at(code, drop - 2).fields['k']), ('MOVLW', 1))
                self.assertEqual((_at(code, read).mnemonic, _at(code, read).fields['f'],
                                  _at(code, read + 2).mnemonic), ('MOVF', flag, 'BZ'))
                self.assertEqual((_at(code, bump - 2).fields['k'], _at(code, bump).mnemonic,
                                  _at(code, bump).fields['f']), (bank, 'INCF', total))

    def test_the_0_2_build_writes_nothing_at_the_later_builds_flag_from_the_drop(self):
        # The drop's executor on 0.2 is 0xC344; its flag is 0x725, consumed by the erase, section 282.
        lab.require('h650_bench_code')
        code = lab.load('h650_bench_code')
        # Banked stores only: the walk also writes FSR0L, 0xFE9 in the access bank, whose low byte
        # is the same 0xE9, and that is a pointer setup and not a flag.
        stores = [instr.fields.get('f') for _, instr in _walk(code, 0xC344, stop=(0xC430,))
                  if instr.mnemonic == 'MOVWF' and instr.fields.get('a') == 1]
        self.assertNotIn(0xE9, stores)
        self.assertIn(0x25, stores, 'the control: the 0x725 flag this build does set')


#: Per build, where each piece of the settings write's path starts. 0.2 is the Harmony 650's bench build, which
#: section 305 compared byte for byte with the Harmony 600's; 0.4 is the Harmony 650's package, 0.5 the Harmony
#: 665's application read off the unit, 2.8 the Harmony 700's. Every later address was followed in its own image:
#: the gate from its one caller, the version handler at `handler`; the parsers from the switch after that call;
#: the executor as the one place the image compares the command state with `0xB3`; the exit and the reply builder
#: from the executor's branch and the exit's call; the store's manager and the flash helpers from the calls of the
#: append, `store + 0x8EA`, whose address the cache drop test reaches from the erase handler.
SETTINGS_PATH = {
    '0.2': dict(image='h650_bench_code', handler=0x0BD68, gate=0x0BC4E, parsers=0x0BD96, head=0x0C65C,
                dispatch=0x0C684, executor=0x0CD04, exit=0x0CD54, builder=0x0D172, store=0x0D276,
                keyed=0x0DE70, helpers=0x19906, multiply=0x19960, flash=0x19C06, write=0x0DD16, lookup=0x0DA04,
                state=0x1C1),
    '0.4': dict(image='h650_code', handler=0x0BDFE, gate=0x0BCD8, parsers=0x0BE2C, head=0x0C6F8,
                dispatch=0x0C720, executor=0x0CDC0, exit=0x0CE10, builder=0x0D2FC, store=0x0F816,
                keyed=0x10410, helpers=0x1AD1C, multiply=0x1AD76, flash=0x1B01C, write=0x102B6, lookup=0x0FFA4,
                state=0xEC9),
    '0.5': dict(image='h665_code', handler=0x0BDFE, gate=0x0BCD8, parsers=0x0BE2C, head=0x0C6F8,
                dispatch=0x0C720, executor=0x0CDC0, exit=0x0CE10, builder=0x0D2FC, store=0x0FA2C,
                keyed=0x10626, helpers=0x1AECC, multiply=0x1AF26, flash=0x1B1CC, write=0x104CC, lookup=0x101BA,
                state=0xEC9),
    '2.8': dict(image='h700_code', handler=0x0BDFE, gate=0x0BCD8, parsers=0x0BE2C, head=0x0C6F8,
                dispatch=0x0C720, executor=0x0CDC0, exit=0x0CE10, builder=0x0D30E, store=0x10DCE,
                keyed=0x119C8, helpers=0x1B1E2, multiply=0x1B23C, flash=0x1B4E2, write=0x1186E, lookup=0x1155C,
                state=0xEC9),
}
LATER_SETTINGS_BUILDS = ('0.4', '0.5', '2.8')

#: The windows compared, each counted on 0.2 by address and ending where its last instruction ends: the version
#: handler to the switch, the executor, the exit that answers, the reply builder, the head of every command's
#: execution up to the dispatch's first case, the store's manager from the word programming at `0xD276` to the
#: routine at `0xDE70` that writes a slot's four settings, on from there through the keyed save with its free slot
#: test and to the purge's return at `0xE328`, and the helpers the manager calls, to the end of the one that erases
#: a block. The B3 parser is compared by the switch's test, from the address the switch gives.
SETTINGS_WINDOWS = (('handler', 0x0BD96), ('executor', 0x0CD2C), ('exit', 0x0CD8A), ('builder', 0x0D1E8),
                    ('head', 0x0C684), ('store', 0x0DE70), ('keyed', 0x0E32A), ('helpers', 0x19960),
                    ('multiply', 0x1999C), ('flash', 0x19D12))

#: The three literals of the table picker, 0.2's at `0xDDDA`, `0xDDE6` and `0xDDF4`: the inter device table's first
#: setting, its last slot's and the power on table's last slot's. They are the only instructions of every window
#: that differ but for six literals that are data addresses moved, and they are `memory.md`'s eight slots a table.
PICKER = {'0.2': (24, 44, 20), '0.4': (32, 60, 28), '0.5': (32, 60, 28), '2.8': (32, 60, 28)}


def _count(code, start, end):
    """The instructions from `start` up to `end`."""
    n = 0
    while start < end:
        start += 2 * isa.decode(code, start - BASE, BASE).words
        n += 1
    return n


def _rail_builds(table):
    """A `{ 14: ['0.2', ...] }` table of `rails.ts`, as {architecture: [build, ...]}."""
    text = (ROOT / 'packages' / 'usb' / 'src' / 'rails.ts').read_text(encoding='utf-8')
    body = re.search(table + r'[^=]*= \{(.*?)\};', text, re.S)
    return {int(a): re.findall(r"'([0-9.]+)'", v) for a, v in re.findall(r'(\d+):\s*\[([^\]]*)\]', body.group(1))}


class TheSettingsWriteIsTheZeroPointTwoPathOnTheLaterBuilds(unittest.TestCase):
    """The settings write `0x14 0xB3` on the Harmony 650's 0.4, the Harmony 665's 0.5 and the Harmony 700's 2.8.

    Sections 304 and 305 read the write on the 0.2 builds and sent it to the Harmony 600: the version request with
    a nonzero length nibble hands its first payload byte to a gate that makes it the command state; a switch
    parses `0xB3`'s setting, high byte first, and value into three variables; the execution sets the flag behind
    the reply's fourth byte, the dispatch reaches the one executor that compares the state with `0xB3`, which calls
    the store's write and keeps its code, clearing the flag only for a nonzero code; the exit answers through the
    reply builder, `F0 11 B3 status 01 01 code`. The write calls the append, which refuses a setting of `0xFF` or
    more with 5 and a store with no active block with 6, returns 0 unwritten for an unchanged value, programs the
    record at the first free one as one word and reads it back, 7 on a mismatch, 4 when the block is full, and
    copies the store to the other block when the write lands on the last record; the write itself answers a 4
    with the copy and a retry, then the erase of both blocks and a format. The blocks start at internal `0x01EC00`,
    which the manager loads twelve times as the literals `0xEC` and `0x01` into the table pointer.

    **Every piece of that path is the 0.2 instructions with only data addresses and call targets moved on all
    three later builds**, compared with the cache drop test's `shape` and `moved`: the version handler and the
    switch's twenty parsed states, the B3 parser, the execution's head, the executor, the exit, the reply builder,
    the store's manager from the word programming through the append, the copy, the erase and the format, on
    through the keyed save and the purge, 1857 instructions, and the helpers it calls. The only instructions that
    differ are the table picker's three literals, which is the store shape `packages/usb/src/settings.ts` already
    reads per build, and the gate's third range of states, `0xD0` to `0xD6`, which no settings request selects;
    six literals more are the data addresses `0x84` and `0x85` loaded as numbers, moved as their neighbours move. The command state moves from `0x1C1` to `0xEC9`, the parsed setting
    and value from `0x1C6`, `0x1C7` and `0x1CF` to `0xECE`, `0xECF` and `0xED7`; the flag `0xD4B` and the code
    `0xD67` stay where 0.2 has them.

    **Nothing else runs on a write on these builds that 0.2 does not run.** On every build exactly one instruction
    compares the command state with `0xB3`, the store's write is called from the same nine places (the erase
    handler, the executor and seven in the keyed save and the purge) and its lookup from the same fifteen, so no
    second store, flag or restart hangs off the path. The 2.8 build's `0x1186E`, which the rail's comment called
    the build's append, is the write that calls it; the append is at `0x116B8`, 0.2's `0xDB60`.

    **The tables against what the write accepts**: the append accepts every setting below `0xFF` on every build,
    so the write reaches all of the 64 settings the later builds' two tables hold, `0x00` to `0x3F`, as it reaches
    0.2's 48; which of them a host may name is the rail's choice, `SETTINGS_WRITE_READ_ON` with its slots.

    Not read: the Harmony 700's 2.5 path, whose store routines the cache drop test locates but whose command layer
    nobody followed; and none of this was sent to a unit on 0.4, 0.5 or 2.8. Sources checked before the reading:
    sections 282, 304, 305 and 326, `reference/architectures/harmony-600-650-700/` and the cache drop test; the
    decompiled MyHarmony source and every Logitech template in the lab, none of which carries `0xB3` as a request.
    """

    def setUp(self):
        lab.require(*(w['image'] for w in SETTINGS_PATH.values()))
        self.code = {build: lab.load(w['image']) for build, w in SETTINGS_PATH.items()}

    def _windows(self, build):
        a, b = SETTINGS_PATH['0.2'], SETTINGS_PATH[build]
        for name, end in SETTINGS_WINDOWS:
            yield name, a[name], b[name], _count(self.code['0.2'], a[name], end)

    def test_the_images_are_the_builds_named(self):
        from harmony.firmware import parse_header
        for build, code in self.code.items():
            with self.subTest(build=build):
                self.assertEqual(parse_header(code).version, build)

    def test_the_windows_are_the_same_instructions_but_the_picker_s_three_literals(self):
        from harmony_600_650_700.test_harmony_700_cache_drop import moved, shape
        counts = [count for *_, count in self._windows('2.8')]
        self.assertEqual(counts, [20, 16, 20, 45, 19, 1306, 551, 38, 25, 93])
        for build in LATER_SETTINGS_BUILDS:
            differing = []
            for name, start0, start1, count in self._windows(build):
                s0, s1 = shape(self.code['0.2'], start0, count), shape(self.code[build], start1, count)
                differing += [(name, i, s0[i], s1[i]) for i in range(count) if s0[i] != s1[i]]
            with self.subTest(build=build):
                # In the manager, its instructions 1247, 1251 and 1256: 0.2's 0xDDDA, 0xDDE6 and 0xDDF4.
                picker = [d for d in differing if d[0] == 'store']
                self.assertEqual([i for _, i, _, _ in picker], [1247, 1251, 1256])
                self.assertEqual(tuple(dict(new[1])['k'] for *_, new in picker), PICKER[build])
                self.assertEqual(tuple(dict(old[1])['k'] for _, _, old, _ in picker), PICKER['0.2'])
                # Past it, six literals that are not a difference: the data addresses 0x84 and 0x85 loaded as
                # numbers, a pointer to two variables of the keyed save, moved by exactly what their neighbour 0x83
                # moves by where the manager reaches it as a banked operand.
                pointers = [d for d in differing if d[0] != 'store']
                self.assertEqual([(n, dict(old[1])['k']) for n, _, old, _ in pointers],
                                 [('keyed', 0x84), ('keyed', 0x85)] * 3)
                start0, start1 = SETTINGS_PATH['0.2']['store'], SETTINGS_PATH[build]['store']
                neighbour = {d1[0] for (_, d0, _), (_, d1, _) in zip(moved(self.code['0.2'], start0, 1306),
                                                                     moved(self.code[build], start1, 1306))
                             if d0 == [0x83]}
                self.assertEqual(len(neighbour), 1)
                moved_by = neighbour.pop() - 0x83
                self.assertTrue(all(dict(new[1])['k'] == dict(old[1])['k'] + moved_by for _, _, old, new in pointers))

    def test_what_the_comparison_set_aside_maps_one_to_one(self):
        # A difference hidden behind a moved operand would break this: across every window at once, each banked
        # data address and each call or branch target of 0.2 corresponds to exactly one on the later build.
        from harmony_600_650_700.test_harmony_700_cache_drop import moved
        for build in LATER_SETTINGS_BUILDS:
            data, code = {}, {}
            with self.subTest(build=build):
                for _, start0, start1, count in self._windows(build):
                    for (m0, d0, t0), (m1, d1, t1) in zip(moved(self.code['0.2'], start0, count),
                                                          moved(self.code[build], start1, count)):
                        self.assertEqual((m0, len(d0), len(t0)), (m1, len(d1), len(t1)))
                        for old, new in zip(d0, d1):
                            self.assertEqual(data.setdefault(old, new), new, 'data 0x%X' % old)
                        for old, new in zip(t0, t1):
                            self.assertEqual(code.setdefault(old, new), new, 'target 0x%X' % old)
                for mapping in (data, code):
                    self.assertEqual(len(set(mapping.values())), len(mapping))
                b = SETTINGS_PATH[build]
                self.assertEqual([data[a] for a in (0x1C1, 0x1C6, 0x1C7, 0x1CF, 0xD4B, 0xD67)],
                                 [b['state'], 0xECE, 0xECF, 0xED7, 0xD4B, 0xD67])
                self.assertEqual((code[0xDD16], code[0xDA04], code[0xD172]), (b['write'], b['lookup'], b['builder']))

    def test_the_store_s_blocks_are_loaded_at_0x01ec00_on_every_build(self):
        # The literal pair 0xEC then 0x01, into or added to TBLPTRH and TBLPTRU, twelve times in the manager.
        for build, code in self.code.items():
            with self.subTest(build=build):
                start = SETTINGS_PATH[build]['store']
                pairs = 0
                for _ in range(_count(self.code['0.2'], 0x0D276, 0x0DE70)):
                    i = isa.decode(code, start - BASE, BASE)
                    after = [isa.decode(code, start - BASE + d, BASE) for d in (2, 4, 6)]
                    if i.mnemonic == 'MOVLW' and i.fields['k'] == 0xEC and after[1].fields.get('k') == 0x01 \
                            and after[0].fields.get('f') == 0xF7 and after[2].fields.get('f') == 0xF8:
                        pairs += 1
                    start += 2 * i.words
                self.assertEqual(pairs, 12)

    def test_the_gate_adds_a_third_range_that_no_settings_request_selects(self):
        for build, code in self.code.items():
            with self.subTest(build=build):
                gate = SETTINGS_PATH[build]['gate']
                literals = [isa.decode(code, a - BASE, BASE) for a in range(gate, gate + 0x30, 2)]
                bounds = [i.fields['k'] for i in literals if i.mnemonic in ('MOVLW', 'SUBLW')][1:]
                self.assertEqual(bounds, [0x10, 0x35, 0xA0, 0xC5] + ([] if build == '0.2' else [0xD0, 0xD6]))
                # The version handler's call reaches this gate.
                handler = SETTINGS_PATH[build]['handler']
                self.assertEqual(isa.decode(code, handler + 0x24 - BASE, BASE).fields['target'], gate)

    def test_the_switch_parses_the_same_twenty_states_and_the_dispatch_reaches_b3_s_executor(self):
        tables = {build: chains.chain_table(code, BASE, SETTINGS_PATH[build]['parsers'], 32)
                  for build, code in self.code.items()}
        for build in LATER_SETTINGS_BUILDS:
            with self.subTest(build=build):
                self.assertEqual(set(tables[build]), set(tables['0.2']))
                self.assertEqual((tables[build][0xB2], tables[build][0xB3]), (0x0C1B4, 0x0C1D2))
                from harmony_600_650_700.test_harmony_700_cache_drop import shape
                self.assertEqual(shape(self.code['0.2'], tables['0.2'][0xB3], 18),
                                 shape(self.code[build], tables[build][0xB3], 18))
        for build, code in self.code.items():
            with self.subTest(build=build):
                dispatch = chains.chain_table(code, BASE, SETTINGS_PATH[build]['dispatch'], 80)
                self.assertIn(0xB3, dispatch)
                self.assertEqual(len(dispatch), 66 if build == '0.2' else 70)

    def test_one_comparison_with_0xb3_and_the_same_callers_of_the_store_on_every_build(self):
        for build, code in self.code.items():
            with self.subTest(build=build):
                w = SETTINGS_PATH[build]
                compares, writers, lookups = [], 0, 0
                for o in range(0, len(code) - 3, 2):
                    i = isa.decode(code, o, BASE)
                    if i.mnemonic == 'MOVLW' and i.fields['k'] == 0xB3:
                        nxt = isa.decode(code, o + 4, BASE)
                        if nxt.mnemonic in ('SUBWF', 'CPFSEQ', 'XORWF') and nxt.fields.get('f') == w['state'] & 0xFF:
                            compares.append(o + BASE)
                    if i.mnemonic in ('CALL', 'RCALL', 'GOTO'):
                        writers += i.fields['target'] == w['write']
                        lookups += i.fields['target'] == w['lookup']
                self.assertEqual(compares, [w['executor']])
                self.assertEqual((writers, lookups), (9, 15))
                self.assertEqual(isa.decode(code, w['executor'] + 0x14 - BASE, BASE).fields['target'], w['write'])

    def test_every_build_the_settings_write_rail_names_is_one_this_reads(self):
        # The code that leans on this reading: `SETTINGS_WRITE_READ_ON` in `packages/usb/src/rails.ts`. A build
        # joins it only when its path is read here, so the list stays inside the builds this class reads.
        builds = _rail_builds('SETTINGS_WRITE_READ_ON')
        self.assertEqual(set(builds), {14})
        self.assertTrue(builds[14])
        self.assertLessEqual(set(builds[14]), set(SETTINGS_PATH))


if __name__ == '__main__':
    unittest.main()
