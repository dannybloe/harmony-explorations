"""
The update status byte's handler and the restart in the Harmony 700's 2.5 and 2.8 applications,
sections 297 and 298.

Logitech's template for skin 66 sets data memory `0x100` with `A3 06 00 02` whether the remote is in
safe mode or running normally, then restarts it with the escape's `0x02`, and at the restart the safe
mode image installs whatever is staged when the byte is 2. Section 295 read only the safe mode image.
These are the two applications, 2.5 as read off the unit's own internal flash while it ran it and 2.8
as Logitech's image: the `WRITE_MISC` selector chain sends 6 to an arm that moves the packet's two
bytes into `0x103` and `0x102` and calls a routine storing `0x103` into `0x100` when `0x102` is 0, and
the escape chain sends 2 to an arm that sets a flag whose reader puts the top level mode to 3, which
waits and executes `RESET`. That reading is what lets the staging and reinstall rails admit either
build while it runs, `STATUS_BYTE_READ_ON_APPLICATION`.

The two builds carry the same code at shifted addresses, so one table of addresses per build drives
every assertion, and a claim that holds on one and not the other fails by name.

**The Harmony 665's 0.5 is a third**, cut out of the unit's own internal flash, `test_harmony_665.py`. The
selector chain, the arm and the escape handler sit at 2.8's addresses; the store at `0x1AA14`, the restart flag at
`0x1FF`, 2.5's address, and its reader at `0x160DC`, which puts the top level mode at `0x399` to 3; mode 3's block
at `0x161BC` waits as 2.8's does and executes `RESET` at `0x161DA`; and the start up routine at `0x1A90C`, called
once from `0x15E88`, clears the byte only after a start that was not a `RESET` instruction. Every assertion below
holds on it. That is the restart a configuration write ends with, read in 0.5, beside the cache drop in
`test_harmony_700_cache_drop.py`, and the status byte a reinstall sets, `STATUS_BYTE_READ_ON_APPLICATION`.

**The Harmony 650's 0.4 package is a fourth**, `h650_code`, and every assertion below holds on it too. Its addresses
were followed in its own image rather than taken from 0.5: the selector chain at `0x0C3AA` sends 6 to the arm at
`0x0C400`, whose call names the store, `0x1A864`; the escape chain sends 2 and 3 to the arm at `0x0BD92`, which sets
`0x1FF`; the one reader of that flag followed by a `BZ` is `0x160DC`, putting mode `0x399` to 3; the mode chain at
`0x1612C` sends 3 to `0x161BC`, and its `RESET` is at `0x161DA`; and the store's second caller, `0x1A778`, is the
clearing path of the start up routine at `0x1A75C`, called once from `0x15E88`. So the entry points and the restart
sit at 0.5's addresses, and the store and the start up routine 0x1B0 bytes lower than 0.5's; with 0.5's store or
clearing address put in 0.4's table, three assertions fail and one errors, which is what shows the table is 0.4's
own. That is the restart a configuration write ends with, read in 0.4. 0.4 is not in
`STATUS_BYTE_READ_ON_APPLICATION`, which admits a build to the reinstall rail and is decided at the bench.
"""
import pathlib
import re
import unittest

import lab
from harmony.firmware import parse_header
from harmony.pic18 import chains, isa, trace
from harmony_600_650_700 import test_harmony_700_cache_drop as cache_drop

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent

BASE = 0x9000

# Per build: where each piece sits. The 2.5 escape handler is at 0xBCBC, which is the address section
# 282 gives on the 0.2 builds of the Harmony 600 and 650.
BUILDS = {
    '2.5': dict(misc_chain=0x0C314, arm=0x0C364, store=0x19868,
                escape=0x0BCBC, escape_chain=0x0BCDA, flag_arm=0x0BCFC, flag=0x1FF,
                flag_reader=0x15398, mode=0x754, mode_chain=0x153E0, reset_block=0x15470,
                reset=0x1548E, clearing=0x19750, startup=0x19748, startup_caller=0x1514A),
    '2.8': dict(misc_chain=0x0C3AA, arm=0x0C400, store=0x1AB96,
                escape=0x0BD52, escape_chain=0x0BD70, flag_arm=0x0BD92, flag=0x6FF,
                flag_reader=0x16336, mode=0x3A5, mode_chain=0x1637E, reset_block=0x1640E,
                reset=0x1642C, clearing=0x1AA7E, startup=0x1AA76, startup_caller=0x160D2),
    '0.5': dict(misc_chain=0x0C3AA, arm=0x0C400, store=0x1AA14,
                escape=0x0BD52, escape_chain=0x0BD70, flag_arm=0x0BD92, flag=0x1FF,
                flag_reader=0x160DC, mode=0x399, mode_chain=0x1612C, reset_block=0x161BC,
                reset=0x161DA, clearing=0x1A914, startup=0x1A90C, startup_caller=0x15E88),
    # The Harmony 650's 0.4 package, each address followed in its own image: the store from the arm's call, the
    # flag from the escape arm, its reader by its bank and `BZ`, the clearing path from the store's other caller.
    '0.4': dict(misc_chain=0x0C3AA, arm=0x0C400, store=0x1A864,
                escape=0x0BD52, escape_chain=0x0BD70, flag_arm=0x0BD92, flag=0x1FF,
                flag_reader=0x160DC, mode=0x399, mode_chain=0x1612C, reset_block=0x161BC,
                reset=0x161DA, clearing=0x1A764, startup=0x1A75C, startup_caller=0x15E88),
}


SAMPLES = ('h700_posthd_internal_fe', 'h700_posthd_internal_ff', 'h700_code', 'h665_code', 'h650_code')


def image(build):
    """The application image from its load address, 2.5 and 0.5 off a unit, 2.8 and 0.4 out of a package."""
    if build == '2.5':
        program = lab.load('h700_posthd_internal_fe') + lab.load('h700_posthd_internal_ff')
        return program[BASE:BASE + 71552]
    if build == '0.5':
        return lab.load('h665_code')
    if build == '0.4':
        return lab.load('h650_code')
    return lab.load('h700_code')


def at(code, address):
    return isa.decode(code, address - BASE, BASE)


def banked(code, movlb, instr):
    """The data address a banked instruction reaches, given the MOVLB that set its bank."""
    return (at(code, movlb).fields['k'] << 8) | at(code, instr).fields['f']


class TheApplicationStoresTheStatusByteAndRestarts(unittest.TestCase):

    def setUp(self):
        lab.require(*SAMPLES)
        self.images = {build: image(build) for build in BUILDS}

    def each(self):
        """Every build, its image and its addresses; the caller wraps each in its own subTest."""
        return [(build, self.images[build], where) for build, where in BUILDS.items()]

    def test_each_image_is_the_build_it_is_named_for(self):
        for build, code, _ in self.each():
            with self.subTest(build=build):
                self.assertEqual(parse_header(code).version, build)

    def test_selector_6_goes_to_the_arm(self):
        for build, code, w in self.each():
            with self.subTest(build=build):
                self.assertEqual(chains.chain_table(code, BASE, w['misc_chain']).get(6), w['arm'])

    def test_the_arm_moves_the_two_bytes_and_calls_the_store(self):
        for build, code, w in self.each():
            with self.subTest(build=build):
                first, second, call = at(code, w['arm']), at(code, w['arm'] + 4), at(code, w['arm'] + 8)
                self.assertEqual((first.mnemonic, first.fields['src'], first.fields['dst']), ('MOVFF', 0xD5E, 0x103))
                self.assertEqual((second.mnemonic, second.fields['src'], second.fields['dst']), ('MOVFF', 0xD5F, 0x102))
                self.assertEqual((call.mnemonic, call.fields['target']), ('CALL', w['store']))

    def test_the_store_puts_the_value_into_0x100_when_the_index_is_0(self):
        for build, code, w in self.each():
            with self.subTest(build=build):
                steps = [at(code, w['store'] + d) for d in (0, 2, 4, 6, 10)]
                self.assertEqual([s.mnemonic for s in steps], ['MOVLB', 'MOVF', 'BNZ', 'MOVFF', 'RETURN'])
                self.assertEqual(banked(code, w['store'], w['store'] + 2), 0x102, 'tests 0x102')
                self.assertEqual((steps[3].fields['src'], steps[3].fields['dst']), (0x103, 0x100))

    def test_the_escape_sends_2_and_3_to_the_arm_that_sets_the_restart_flag(self):
        for build, code, w in self.each():
            with self.subTest(build=build):
                # The handler masks the command byte and compares it with 0xE0 before it dispatches.
                self.assertEqual([at(code, w['escape'] + d).mnemonic for d in (0, 4, 6, 10, 12)],
                                 ['MOVLW', 'ANDWF', 'MOVLW', 'SUBWF', 'BNZ'])
                self.assertEqual(at(code, w['escape']).fields['k'], 0xF0)
                self.assertEqual(at(code, w['escape'] + 6).fields['k'], 0xE0)
                table = chains.chain_table(code, BASE, w['escape_chain'])
                self.assertEqual((table.get(2), table.get(3)), (w['flag_arm'], w['flag_arm']))
                self.assertEqual(at(code, w['flag_arm'] + 2).fields['k'], 1)
                self.assertEqual(banked(code, w['flag_arm'], w['flag_arm'] + 4), w['flag'])

    def test_the_flag_puts_the_mode_to_3_and_mode_3_executes_reset(self):
        for build, code, w in self.each():
            with self.subTest(build=build):
                reader = w['flag_reader']
                self.assertEqual(banked(code, reader, reader + 2), w['flag'])
                self.assertEqual(at(code, reader + 4).mnemonic, 'BZ')
                self.assertEqual(at(code, reader + 8).fields['k'], 3)
                self.assertEqual(banked(code, reader + 6, reader + 10), w['mode'])
                self.assertEqual(chains.chain_table(code, BASE, w['mode_chain']).get(3), w['reset_block'])
                self.assertEqual(at(code, w['reset']).mnemonic, 'RESET')
                # The block opens with the 0x01F4 wait section 97 reads on 2.8. The poll and the
                # finishing call between it and the RESET are section 298's listing, not asserted here.
                self.assertEqual(at(code, w['reset_block'] + 2).fields['k'], 0xF4)

    def test_the_application_clears_the_byte_only_after_a_reset_that_was_not_its_own(self):
        # In a routine with one caller, which section 298's blind reviewer followed up from the entry
        # point and this does not, the application clears the restart flag, asks whether RCON's RI bit says a
        # RESET instruction ran, and only if not sets the status byte to 0, by handing the store an
        # index and a value of 0. So a byte set before the escape is not cleared by the application
        # the RESET restarts, and any other kind of start, a power on among them, clears it.
        for build, code, w in self.each():
            with self.subTest(build=build):
                c = w['clearing']
                self.assertEqual(banked(code, c, c + 2), w['flag'])
                callee = at(code, c + 4).fields['target']
                self.assertEqual((at(code, callee).mnemonic, at(code, callee).fields['f'], at(code, callee).fields['b']),
                                 ('BTFSS', 0xD0, 4), 'RCON bit 4, RI, in the access bank')
                # RI set, no RESET instruction, returns 0, which is the arm that clears the byte.
                self.assertEqual([(at(code, callee + d).mnemonic, at(code, callee + d).fields['k']) for d in (2, 4)],
                                 [('RETLW', 1), ('RETLW', 0)])
                self.assertEqual(at(code, c + 10).mnemonic, 'BNZ')
                self.assertEqual(banked(code, c + 12, c + 14), 0x103)
                self.assertEqual(banked(code, c + 16, c + 18), 0x102)
                self.assertEqual([at(code, c + d).mnemonic for d in (14, 18)], ['CLRF', 'CLRF'])
                self.assertEqual(at(code, c + 0x14).mnemonic, 'RCALL')
                self.assertEqual(at(code, c + 0x14).fields['target'], w['store'])
                self.assertEqual(c, w['startup'] + 8, 'the clearing path is the routine body')
                callers = trace.xrefs(code, BASE, [w['startup'], w['store']])
                self.assertEqual([x.addr for x in callers[w['startup']]], [w['startup_caller']])
                self.assertEqual(sorted(x.addr for x in callers[w['store']]), sorted([w['arm'] + 8, c + 0x14]),
                                 'the store has two callers, the selector 6 arm and this')


def ts_builds(path, pattern):
    """The quoted builds inside the first match of `pattern` in a TypeScript source, as a set."""
    text = (ROOT / path).read_text(encoding='utf-8')
    return set(re.findall(r"'([0-9.]+)'", re.search(pattern, text, re.S).group(1)))


# The 0.2 builds' restart is read in `test_arch14_write_target.py`, `TheRestartOnTheZeroPointTwoBuilds`.
RESTART_READ = set(BUILDS) | {'0.2'}


class TheListsNameOnlyTheBuildsReadHere(unittest.TestCase):
    """
    The write paths' arch 14 build lists, held to the tables this file and the cache drop's drive their assertions
    from, so a build cannot be added to the code alone. Read as text, since these tests cannot import TypeScript; no
    lab is needed.
    """

    def test_the_configuration_writer_names_only_builds_whose_drop_and_restart_are_read(self):
        text = (ROOT / 'packages/remote/src/writeconfig.ts').read_text(encoding='utf-8')
        named = set()
        for builds in re.findall(r"architecture: 14,\s*sequenceReadOn: \[([^\]]*)\]", text):
            named |= set(re.findall(r"'([0-9.]+)'", builds))
        self.assertLessEqual(named, set(cache_drop.BUILDS))
        self.assertLessEqual(named, RESTART_READ)
        # Every arch 14 build the writer names, the Harmony 665's 0.5 and the Harmony 700's 2.5 among them, read for
        # both here.
        self.assertEqual(named, {'0.2', '2.8', '0.5', '0.4', '2.5'})
        self.assertIn('2.5', set(cache_drop.BUILDS) & RESTART_READ)
        self.assertIn('0.5', set(cache_drop.BUILDS) & RESTART_READ)
        self.assertRegex(text, r"'Harmony 665': \{\s*architecture: 14,\s*sequenceReadOn: \['0\.5'\]")

    def test_the_status_byte_list_is_the_builds_whose_handler_is_read_here(self):
        listed = ts_builds('packages/usb/src/rails.ts',
                           r'STATUS_BYTE_READ_ON_APPLICATION[^=]*= \{\s*14: \[([^\]]*)\]')
        self.assertLessEqual(listed, set(BUILDS))
        self.assertEqual(listed, {'2.5', '2.8', '0.5'})
        # The Harmony 650's 0.4 is read here and not listed: admitting a build to the reinstall and staging rails
        # is a decision taken at the bench, and reading it only makes it possible.
        self.assertEqual(set(BUILDS) - listed, {'0.4'})


if __name__ == '__main__':
    unittest.main()
