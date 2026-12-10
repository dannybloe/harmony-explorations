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

**The Harmony 665's 0.5 is a third**, cut out of the unit's own internal flash, `reference/remotes/harmony-665/firmware.md`. The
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

**The Harmony 600's and 650's 0.2 builds are a fifth and sixth image**, `h600_code_complete` and `h650_bench_code`, each
read off a unit and verifying whole, and every assertion below holds on both at one table of addresses. Each address
was followed in the 600's image and found byte for byte at the same place in the 650's: the selector chain at `0x0C314`
sends 6 to the arm at `0x0C364`, 2.5's two addresses, whose call names the store, `0x1944E`; the escape at `0x0BCBC`
masks and compares as every build does, and its chain at `0x0BCDA` sends 2 and 3 to the arm at `0x0BCFC`, which sets
`0x1FF`; the one reader of that flag, `0x1508E`, is reached by a single `BNZ` from `0x15086` and puts the top level mode
at `0x740` to 3, a mode variable of its own (2.5's is `0x754`); the mode chain at `0x150DE` sends 3 to `0x1516E`, and
its `RESET` is at `0x1518C`; the store's second caller is `0x19362`, inside the start up routine at `0x19346`, called
once from `0x14E4C`, whose RCON test is at `0x10CE2`. The escape chain holds case 5 too, as on every build. With 2.5's
store put in 0.2's table, as the control, three tests fail on each 0.2 image, six failures in all, on the arm's call, the
store's shape and the start up routine's call of the store, which is what shows the table is 0.2's own. The restart on these builds was read before in
`test_arch14_write_target.py`, `TheRestartOnTheZeroPointTwoBuilds`, at the same addresses. Neither 0.2 is in
`STATUS_BYTE_READ_ON_APPLICATION`; admitting a build is decided at the bench.

**What is the same in every build and what moves**, over the six images: the store is twelve bytes,
`01 01 02 51 02 E1 03 C1 00 F1 12 00`, identical in all six, its branch offset included, so only its address moves. The
arm is `5E CD 03 F1 5F CD 02 F1` and a `CALL` of the store, identical but the call's target. The escape's first seven
instructions are fourteen identical bytes, `F0 0E 0D 01 00 17 E0 0E 0D 01 00 5D 26 E1`, the chain starting `0x1E`
after them on every build, and its cases are 1, 2, 3 and 5 on every build. The flag arm is `MOVLB`, `MOVLW 1`,
`MOVWF 0xFF`: the flag is `0x1FF` on five builds and `0x6FF` on 2.8, the `MOVLB` literal 1 or 6. The flag's reader is
`MOVLB`, `MOVF 0xFF`, `BZ` over three words, `MOVLB`, `MOVLW 3`, `MOVWF`: the two bank literals and the mode's low byte
move, the mode being `0x740` on 0.2, `0x754` on 2.5, `0x399` on 0.4 and 0.5 and `0x3A5` on 2.8. The mode 3 block is
thirteen instructions, the `RESET` always at `+0x1E`; its bank, the two bytes it loads `0x01F4` into (`0xF22` and
`0xF23` on 0.2 and 2.5, `0x1E3` and `0x1E4` on 0.4, 0.5 and 2.8), the state variable it polls (`0xF00`, `0x1C1`) and
three call targets move. The start up routine is sixteen instructions: the flag byte it clears three bits of (`0x68B`
or `0x68E`), the flag's bank, the RCON routine's address and the `RCALL` offset to the store move. So a pattern
recognising the handler holds the store's twelve bytes and the arm's eight exactly and the rest as shapes with those
operands free; whether it would also say no on a build nobody has read is not checked, since every build read matches.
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
    # The Harmony 600's and 650's 0.2, one table for both images, each address followed in the 600's image and found
    # at the same place in the 650's.
    '0.2': dict(misc_chain=0x0C314, arm=0x0C364, store=0x1944E,
                escape=0x0BCBC, escape_chain=0x0BCDA, flag_arm=0x0BCFC, flag=0x1FF,
                flag_reader=0x1508E, mode=0x740, mode_chain=0x150DE, reset_block=0x1516E,
                reset=0x1518C, clearing=0x1934E, startup=0x19346, startup_caller=0x14E4C),
}

# Every image the assertions run over, and the build whose table it takes. Two images share 0.2's.
IMAGES = {'2.5': '2.5', '2.8': '2.8', '0.5': '0.5', '0.4': '0.4',
          '0.2 on the 600': '0.2', '0.2 on the 650': '0.2'}


SAMPLES = ('h700_posthd_internal_fe', 'h700_posthd_internal_ff', 'h700_code', 'h665_code', 'h650_code',
           'h600_code_complete', 'h650_bench_code')


def image(label):
    """The application image from its load address: 2.5, 0.5 and both 0.2 off a unit, 2.8 and 0.4 out of a package."""
    if label == '2.5':
        program = lab.load('h700_posthd_internal_fe') + lab.load('h700_posthd_internal_ff')
        return program[BASE:BASE + 71552]
    if label == '0.5':
        return lab.load('h665_code')
    if label == '0.4':
        return lab.load('h650_code')
    if label == '0.2 on the 600':
        return lab.load('h600_code_complete')
    if label == '0.2 on the 650':
        return lab.load('h650_bench_code')
    return lab.load('h700_code')


def at(code, address):
    return isa.decode(code, address - BASE, BASE)


def banked(code, movlb, instr):
    """The data address a banked instruction reaches, given the MOVLB that set its bank."""
    return (at(code, movlb).fields['k'] << 8) | at(code, instr).fields['f']


class TheApplicationStoresTheStatusByteAndRestarts(unittest.TestCase):

    def setUp(self):
        lab.require(*SAMPLES)
        self.images = {label: image(label) for label in IMAGES}

    def each(self):
        """Every image, the image and its build's addresses; the caller wraps each in its own subTest."""
        return [(label, self.images[label], BUILDS[build]) for label, build in IMAGES.items()]

    def test_each_image_is_the_build_it_is_named_for(self):
        self.assertEqual(set(IMAGES.values()), set(BUILDS), 'every table is driven by at least one image')
        for label, code, _ in self.each():
            with self.subTest(build=label):
                self.assertEqual(parse_header(code).version, IMAGES[label])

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


# The safe mode image of each model, at internal `0xFE` `+0x1000`, read off a unit in its page `0xFE`, which loads at 0.
# Each address was found by structure in its own image, the selector 6 arm by its two moves, the install by its status
# normalisation, the key chain by its literals, and then followed; none was taken from another image.
SAFE_MODE = {
    '600 safe mode 0.2': dict(page='h600_internal_fe_region', version='0.2', start=0x01038, clearing=0x06804,
                              ri=0x06E54, install=0x01A80, install_call=0x0107E, install_store=0x01C76,
                              key_chain=0x010A2, app_check=0x017AA, arm=0x028A6, store=0x0689C, misc_chain=0x02860,
                              escape_chain=0x026A6, flag_arm=0x026C2, flag=0x17C, reset=0x017A6),
    '650 safe mode 0.2': dict(page='h650_internal_fe', version='0.2', start=0x01038, clearing=0x06804,
                              ri=0x06E48, install=0x01A80, install_call=0x0107E, install_store=0x01C76,
                              key_chain=0x010A2, app_check=0x017AA, arm=0x028A6, store=0x0689C, misc_chain=0x02860,
                              escape_chain=0x026A6, flag_arm=0x026C2, flag=0x17C, reset=0x017A6),
    '665 safe mode 0.5': dict(page='h665_internal_fe', version='0.5', start=0x020A6, clearing=0x0717E,
                              ri=0x077A4, install=0x02AEE, install_call=0x020EC, install_store=0x02CE4,
                              key_chain=0x02110, app_check=0x02818, arm=0x0391A, store=0x071EC, misc_chain=0x038CE,
                              escape_chain=0x03714, flag_arm=0x03730, flag=0x180, reset=0x02814),
    '700 safe mode 2.3': dict(page='h700_28_internal_fe', version='2.3', start=0x0202E, clearing=0x07DE2,
                              ri=0x0841A, install=0x02B90, install_call=0x02074, install_store=0x02D86,
                              key_chain=0x02098, app_check=0x027DC, arm=0x039B6, store=0x07E7A, misc_chain=0x03970,
                              escape_chain=0x037B6, flag_arm=0x037D2, flag=0x185, reset=0x027D8),
}


class TheSafeModeImagesStoreTheStatusByteInstallAndRestart(unittest.TestCase):
    """
    What the reinstall and staging rails lean on when they admit a remote in safe mode, `assertReinstallAllowed` and
    `assertStagingAllowed` in `packages/usb/src/rails.ts`, which pass software type 4 on any unit of the architecture.
    The Harmony 700's 2.3 safe mode image was read for it before, section 295; this holds the same reading on the
    Harmony 600's and 650's 0.2 safe mode images and the Harmony 665's 0.5, and on 2.3 again.

    Every image's start does the same five things in the same order, each a routine of its own: (1) the status byte
    is kept only after a restart by the `RESET` instruction, the routine `clearing` asking RCON's RI bit through `ri`
    and otherwise handing the store an index and a value of 0, exactly as the applications' start up routine does;
    (2) the install, called before the keypad is read, takes a status of 2 or 6, 4 read as 2 and 7 as 6, copies the
    staged image and stores 0 back through `install_store`; (3) the keypad is read, and three codes keep safe mode,
    `0x06`, `0x2C` and `0x33`, all to one target; (4) otherwise `app_check` compares the application's stored checksum
    with one computed over it, and on a match the start jumps to `0x900A` through `PCLATH` and `PCL`, the only transfer
    into the application; (5) otherwise safe mode stays and serves USB. The `WRITE_MISC` chain sends 6 to an arm that
    moves the packet's `0xD0A` and `0xD0B` into `0x103` and `0x102` and calls the store, whose twelve bytes are the
    applications' store byte for byte, and the escape's chain sends 2 and 3 to an arm setting a restart flag that the
    main loop answers with `RESET`. The store has three callers in each image and no other. As the control, with the
    665's table put on the 600's image, all five tests fail for it, four failures and one error.
    """

    def setUp(self):
        lab.require(*{w['page'] for w in SAFE_MODE.values()})
        self.pages = {label: lab.load(w['page']) for label, w in SAFE_MODE.items()}

    def each(self):
        return [(label, self.pages[label], w) for label, w in SAFE_MODE.items()]

    def test_each_page_holds_the_safe_mode_build_it_is_named_for(self):
        for label, page, w in self.each():
            with self.subTest(label):
                self.assertEqual(parse_header(page[0x1000:0x9000]).version, w['version'])

    def test_the_status_byte_is_kept_only_after_a_reset_instruction(self):
        for label, page, w in self.each():
            with self.subTest(label):
                c = w['clearing']
                self.assertIn(c, [x.fields.get('target') for x in (isa.decode(page, a, 0)
                                                                    for a in range(w['start'], w['install_call'], 2))])
                self.assertEqual(banked0(page, c, c + 2), w['flag'], 'the restart flag cleared first')
                self.assertEqual(isa.decode(page, c + 4, 0).fields['target'], w['ri'])
                ri = [isa.decode(page, w['ri'] + d, 0) for d in (0, 2, 4)]
                self.assertEqual([(i.mnemonic, i.fields.get('f'), i.fields.get('b'), i.fields.get('k')) for i in ri],
                                 [('BTFSS', 0xD0, 4, None), ('RETLW', None, None, 1), ('RETLW', None, None, 0)])
                self.assertEqual(isa.decode(page, c + 10, 0).mnemonic, 'BNZ')
                self.assertEqual((banked0(page, c + 12, c + 14), banked0(page, c + 16, c + 18)), (0x103, 0x102))
                self.assertEqual(isa.decode(page, c + 20, 0).fields['target'], w['store'])

    def test_the_install_takes_2_or_6_before_the_keys_are_read(self):
        for label, page, w in self.each():
            with self.subTest(label):
                self.assertEqual(isa.decode(page, w['install_call'], 0).fields['target'], w['install'])
                self.assertLess(w['install_call'], w['key_chain'])
                literals = [isa.decode(page, w['install'] + d, 0).fields.get('k') for d in (0xC, 0x12, 0x16, 0x1C, 0x20)]
                self.assertEqual(literals, [4, 2, 7, 6, 2], '4 read as 2, 7 as 6, then 2 tested')
                self.assertEqual(isa.decode(page, w['install'] + 0x26, 0).fields.get('k'), 6)
                s = w['install_store']
                self.assertEqual((banked0(page, s - 8, s - 6), banked0(page, s - 4, s - 2)), (0x103, 0x102))
                self.assertEqual(isa.decode(page, s, 0).fields['target'], w['store'])

    def test_three_keys_keep_safe_mode_and_otherwise_a_verifying_application_runs(self):
        for label, page, w in self.each():
            with self.subTest(label):
                table = chains.chain_table(page, 0, w['key_chain'])
                self.assertEqual(sorted(table), [0x06, 0x2C, 0x33])
                self.assertEqual(len(set(table.values())), 1, 'all three keys go to the one place')
                k = w['key_chain'] + 16
                self.assertEqual(isa.decode(page, k, 0).fields['target'], w['app_check'])
                jump = [isa.decode(page, k + d, 0) for d in (2, 4, 6, 8, 10, 12, 14)]
                self.assertEqual([(i.mnemonic, i.fields.get('k')) for i in jump],
                                 [('IORLW', 0), ('BZ', None), ('CLRF', None), ('MOVLW', 0x90), ('MOVWF', None),
                                  ('MOVLW', 0x0A), ('MOVWF', None)])
                self.assertEqual([jump[d].fields['f'] for d in (2, 4, 6)], [0xFB, 0xFA, 0xF9], 'PCLATU, PCLATH, PCL')

    def test_selector_6_stores_the_byte_and_the_escape_restarts(self):
        for label, page, w in self.each():
            with self.subTest(label):
                self.assertEqual(chains.chain_table(page, 0, w['misc_chain']).get(6), w['arm'])
                first, second, call = (isa.decode(page, w['arm'] + d, 0) for d in (0, 4, 8))
                self.assertEqual((first.fields['src'], first.fields['dst'], second.fields['src'], second.fields['dst']),
                                 (0xD0A, 0x103, 0xD0B, 0x102))
                self.assertEqual(call.fields['target'], w['store'])
                store = w['store']
                self.assertEqual(page[store:store + 12].hex(), '0101025102e103c100f11200', 'the applications\' store')
                callers = trace.xrefs(page[:0x9000], 0, [store])[store]
                self.assertEqual(sorted(x.addr for x in callers),
                                 sorted([w['arm'] + 8, w['clearing'] + 20, w['install_store']]))
                table = chains.chain_table(page, 0, w['escape_chain'])
                self.assertEqual(table, {1: table[1], 2: w['flag_arm'], 3: w['flag_arm']})
                self.assertEqual(banked0(page, w['flag_arm'], w['flag_arm'] + 4), w['flag'])
                self.assertEqual(isa.decode(page, w['flag_arm'] + 2, 0).fields['k'], 1)
                r = w['reset']
                self.assertEqual(isa.decode(page, r, 0).mnemonic, 'RESET')
                self.assertEqual(banked0(page, r - 6, r - 4), w['flag'])
                self.assertEqual(isa.decode(page, r - 2, 0).mnemonic, 'BZ')


def banked0(code, movlb, instr):
    """`banked` for an image loaded at 0."""
    return (isa.decode(code, movlb, 0).fields['k'] << 8) | isa.decode(code, instr, 0).fields['f']


def ts_builds(path, pattern):
    """The quoted builds inside the first match of `pattern` in a TypeScript source, as a set."""
    text = (ROOT / path).read_text(encoding='utf-8')
    return set(re.findall(r"'([0-9.]+)'", re.search(pattern, text, re.S).group(1)))


# The 0.2 builds' restart is read here and in `test_arch14_write_target.py`, `TheRestartOnTheZeroPointTwoBuilds`.
RESTART_READ = set(BUILDS)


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
                           r'STATUS_BYTE_READ_ON_APPLICATION[^=]*= \{[^}]*?\b14: \[([^\]]*)\]')
        self.assertLessEqual(listed, set(BUILDS))
        self.assertEqual(listed, {'2.5', '2.8', '0.5'})
        # The Harmony 650's 0.4 and the 600's and 650's 0.2 are read here and not listed: admitting a build to the
        # reinstall and staging rails is a decision taken at the bench, and reading it only makes it possible.
        self.assertEqual(set(BUILDS) - listed, {'0.4', '0.2'})


if __name__ == '__main__':
    unittest.main()
