"""
Base slot 0 is never read on the firmware builds the codec writes our record on.

Decision 48 puts a record of ours in base slot 0, beside Logitech's name tree, and allows it only on a firmware build
"whose section seeker was read and found never to reach base slot 0". The codec's lists of those builds are
`*_RECORD_READ_ON` in the three compiled families that build from a document,
`packages/config/src/families/*/index.ts`, and this file is what holds each list to the images: every build listed has
an image here and every image passes, and a build that is not here cannot be listed.

**What is read, per image.** Each of these programs reaches a configuration's header through one routine, the
"header seek", which sets the read address to the container's base plus an offset held in one variable. On arch 14
(Harmony 600, 650 and 700) and arch 16 (Harmony 300 and 350) it loads the table pointer's top byte with 2 or 3 by the
container select bit and its low byte from the variable, and starts a serial flash read; on arch 12 (Harmony One) it
writes the external memory window, 1 or `0xFD` by the same kind of bit, and the variable into the address. Three
things are asserted of it, and together they are the answer:

1. **The section seeker's census**, section 81's: the seeker computes `0x0B + 4 * slot` into the header seek's
   variable, found by that shape (a `MOVLW 4`, a `MULWF`, a `MOVLW 0x0B` and an `ADDWF`, nothing else in these images
   has it), and every call site stores a literal slot into its variable just before the call: `MOVLB`, `MOVLW`,
   `MOVWF`. Raw slots 0 and 1 are on no image's list.
2. **The header seek's callers are the seeker and the validator, and nothing else.** Six call sites on every image,
   the seeker's one and five in the validator, each the instruction after a store of the offset: 0 for the cookie,
   the marker's offset (`0x63` on the Harmony One, `0x5B` on arch 14, `0x47` on arch 16, `0x0B + 4 *` the pointer
   count), 4 for `end_addr`, 4 again for the checksum's end and 0 for its start. So the pointers at `0x0B` and `0x0F`,
   raw slots 0 and 1, are read by nothing that names them.
3. **Nothing else names the container's base from a constant.** On arch 14 and 16 the only `MOVWF TBLPTRU` fed by a
   `MOVLW` of 2 or 3 is inside the header seek; on the Harmony One the only window write fed by a `MOVLW` is too. Every
   other read of a configuration starts from an address taken from data, which on these programs is a pointer the
   configuration states or a position saved from an earlier read.

**The one read that crosses base slot 0's bytes is the validator's trailer checksum**, a word XOR from offset 0 to
`end_addr`, which interprets nothing; on arch 14 it runs only while setting `0x80`'s bit 0 is set. A record of ours is
inside that sum like every other byte, which the codec computes over the whole container.

**The one constant that does reach a top byte's source, traced.** An address assembled in data memory from constants,
rather than loaded as one, would escape check 3, so every variable later moved into the table pointer's top byte was
scanned for a stored literal 2 or 3 on the six arch 14 images. On each the scan finds exactly one: a 3 into `0xD2E`,
followed by 5, 10 and 32 into `0xD2F` to `0xD31`, the light levels' fallback, section 392, which that routine then
reads back as a level and never as an address. `0xD2E` is a scratch byte many routines share, and it reaches the top
byte at three places per image, all in the instruction handlers that read an address operand: each first fills
`0xD2C` to `0xD2E`, either with three bytes read off the configuration through the reader whose pointer is set to
`0xD2C`, or with the table pointer itself, and only then moves them into the table pointer. The third place is a
loop's head that both fills reach, and the loop advances the address it was given; nothing else writes `0xD2E` in
between. So the light level's 3 never becomes an address, and what reaches the top byte there is a pointer the
configuration states or the position being read. `TheOneConstantTopByteSourceIsALightLevel` holds the reading per
image, the fills and the branches landing between them pinned. The Harmony One and the Harmony 300 and 350 were not
scanned this way.

**What this does not show.** A version string is not a build: a remote reporting a listed version with another binary
would not be covered, which is the same limit the write paths' own lists have.

**Scope, decision 16.** Read on arch 12 (Harmony One 3.4), arch 14 (Harmony 600 0.2, Harmony 650 0.2 and 0.4,
Harmony 700 2.5 and 2.8, Harmony 665 0.5) and arch 16 (the Harmony 350's 1.4 as packaged and as read off a unit, and the Harmony 300's
own 1.4). The Harmony 525's seeker census is section 274's and its header seek is not read here: no family builds a
configuration for it, so no record is written there. The Harmony 880, 885, 890 and 895 are not read for this.

**Sources checked before the work**: sections 47, 81, 274, 298, 354 and 392 of `docs/findings.md`, the routine table
of `reference/architectures/harmony-600-650-700/firmware.md`, and `tests/firmware/test_state_seeder.py`, whose census
this repeats on six more images. The Harmony 665's 0.5 was cut out of the unit's own internal flash,
`tests/harmony_600_650_700/test_harmony_665.py`; the light level's fallback and its moves sit at the Harmony 650's
0.4 addresses, and its seeker and header seek at `0x18D1C` and `0x18D04`, where 0.4's are at `0x10B72` and `0x10B5A`. Logitech's client was not read: the question is what the remote reads, which only
its firmware answers.
"""
import pathlib
import re
import unittest

import lab
from harmony.pic18 import isa

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
FAMILIES = ROOT / 'packages' / 'config' / 'src' / 'families'

TBLPTRU = 0xFF8

# Each image: its lab name, its load base, the length the application ends at where the file holds more, its
# architecture, and the marker's offset, `0x0B + 4 *` the pointer count.
IMAGES = {
    'one 3.4': ('one34_code', 0x20000, None, 12, 0x63),
    '600 0.2': ('h600_code_complete', 0x9000, None, 14, 0x5B),
    '650 0.2': ('h650_bench_code', 0x9000, None, 14, 0x5B),
    '650 0.4': ('h650_code', 0x9000, None, 14, 0x5B),
    # The 2.5 application exists only inside the Harmony 700's first staging read, its first 71552 bytes, which
    # verify and equal what was installed, section 298.
    '700 2.5': ('h700_staging_region', 0x9000, 71552, 14, 0x5B),
    '700 2.8': ('h700_code', 0x9000, None, 14, 0x5B),
    '665 0.5': ('h665_code', 0x9000, None, 14, 0x5B),
    '350 1.4 package': ('h350_code', 0x9000, None, 16, 0x47),
    '350 1.4 unit': ('h350_unit_code', 0x9000, None, 16, 0x47),
    '300 1.4 unit': ('h300_code', 0x9000, None, 16, 0x47),
}

# Which images stand for each build a family lists, by skin and the version the remote reports. A regional twin's
# skin has its model's images. The Harmony 300's skins take both 1.4 binaries: the package names them, and the
# Harmony 300 read runs its own build, `reference/architectures/harmony-300-350/firmware.md`.
BUILDS = {
    (54, '3.4'): ['one 3.4'], (59, '3.4'): ['one 3.4'],
    (71, '0.2'): ['600 0.2'], (73, '0.2'): ['600 0.2'],
    (72, '0.2'): ['650 0.2'], (74, '0.2'): ['650 0.2'],
    (72, '0.4'): ['650 0.4'], (74, '0.4'): ['650 0.4'],
    (66, '2.5'): ['700 2.5'], (69, '2.5'): ['700 2.5'],
    (66, '2.8'): ['700 2.8'], (69, '2.8'): ['700 2.8'],
    (75, '0.5'): ['665 0.5'],
    (104, '1.4'): ['350 1.4 package', '350 1.4 unit'],
    (78, '1.4'): ['300 1.4 unit', '350 1.4 package'], (79, '1.4'): ['300 1.4 unit', '350 1.4 package'],
}

# What every image's seeker is called for, as exact sets, and how many call sites: section 81's and 274's counts on
# the images they read, and the same on the six read here first.
SEEKED = {
    12: (24, {2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19}),
    14: (19, set(range(3, 18))),
    16: (14, set(range(3, 13))),
}


def codec_lists():
    """Every family's `*_RECORD_READ_ON`, as {(skin, version)}, read out of the TypeScript source."""
    out = set()
    for path in sorted(FAMILIES.glob('*/index.ts')):
        text = path.read_text(encoding='utf-8')
        for body in re.findall(r'_RECORD_READ_ON\b[^=]*=\s*\{(.*?)\};', text, re.S):
            for skin, versions in re.findall(r'(\d+):\s*\[([^\]]*)\]', body):
                for version in re.findall(r"'([^']+)'", versions):
                    out.add((int(skin), version))
    return out


def load(label):
    name, base, cut, arch, marker = IMAGES[label]
    code = lab.load(name)
    return (code[:cut] if cut else code), base, arch, marker


def sweep(code, base):
    """Every instruction of the image, decoded straight through, as (address, Instr)."""
    out = []
    offset = 0
    while offset + 1 < len(code):
        instr = isa.decode(code, offset, base)
        out.append((base + offset, instr))
        offset += 2 * instr.words
    return out


def seeker(instrs):
    """The one routine shaped `MOVLW 4`, `MULWF`, `MOVLW 0x0B`, `ADDWF` within seven instructions."""
    found = []
    for i in range(len(instrs) - 6):
        here = instrs[i][1]
        if here.mnemonic != 'MOVLW' or here.fields['k'] != 4:
            continue
        window = [one for _, one in instrs[i:i + 7]]
        mnemonics = [one.mnemonic for one in window]
        literals = [one.fields['k'] for one in window if one.mnemonic == 'MOVLW']
        if 'MULWF' in mnemonics and 'ADDWF' in mnemonics and 0x0B in literals:
            found.append(instrs[i][0])
    return found


def callers(instrs, target):
    return [a for a, one in instrs
            if one.mnemonic in ('CALL', 'RCALL', 'GOTO', 'BRA') and one.fields.get('target') == target]


def census(code, base):
    """The seeker, its slot variable, and what each call site stores into it just before the call."""
    instrs = sweep(code, base)
    index = {a: i for i, (a, _) in enumerate(instrs)}
    [at] = seeker(instrs)
    body = instrs[index[at]:index[at] + 8]
    slot_var = next(one.fields['f'] for _, one in body if one.mnemonic == 'MULWF')
    header = next(one.fields['target'] for _, one in body if one.mnemonic == 'RCALL')
    sites = []
    for site in callers(instrs, at):
        before = [one for _, one in instrs[index[site] - 3:index[site]]]
        shape = [one.mnemonic for one in before]
        stored = before[2].fields.get('f') if shape == ['MOVLB', 'MOVLW', 'MOVWF'] else None
        sites.append(before[1].fields['k'] if stored == slot_var else None)
    return instrs, index, at, header, sites


def header_offsets(instrs, index, at, header):
    """For each caller of the header seek other than the seeker, the offset stored just before the call."""
    out = []
    for site in callers(instrs, header):
        if site == at + 0x12:
            continue
        store = instrs[index[site] - 1][1]
        if store.mnemonic == 'CLRF':
            out.append(0)
        elif store.mnemonic == 'MOVWF' and instrs[index[site] - 2][1].mnemonic == 'MOVLW':
            out.append(instrs[index[site] - 2][1].fields['k'])
        else:
            out.append(None)
    return out


def bank_before(instrs, i):
    """
    The bank `MOVLB` last selected on the straight line into instruction `i`, or None where a call, a return or an
    unconditional jump comes first, since a callee can leave another bank selected. A conditional branch falls
    through, so the walk passes it.
    """
    for j in range(i - 1, max(-1, i - 24), -1):
        one = instrs[j][1]
        if one.mnemonic == 'MOVLB':
            return one.fields['k']
        if one.mnemonic in ('CALL', 'RCALL', 'GOTO', 'BRA', 'RETURN', 'RETLW', 'RETFIE'):
            return None
    return None


def constant_bases(instrs, arch):
    """Where the container's base is loaded from a constant: the region's top byte, or the One's window."""
    out = []
    for i, (a, one) in enumerate(instrs):
        before = [x for _, x in instrs[max(0, i - 3):i]]
        literal = [x.fields['k'] for x in before if x.mnemonic == 'MOVLW']
        if arch == 12:
            # The window register is written through the table pointer at 0x020025 from 0x1A2; a constant there is a
            # `MOVLW` stored into 0x1A2, so a banked store of one into offset 0xA2 counts unless another bank is shown
            # selected: one whose bank the walk cannot establish counts, which errs towards a failure.
            if one.mnemonic == 'MOVWF' and one.fields.get('f') == 0xA2 and one.fields.get('a') == 1 \
                    and before and before[-1].mnemonic == 'MOVLW' and bank_before(instrs, i) in (1, None):
                out.append(a)
        elif one.mnemonic == 'MOVWF' and one.fields.get('a') == 0 and (0xF00 | one.fields['f']) == TBLPTRU \
                and literal and literal[-1] in (2, 3):
            out.append(a)
    return out


class TheBuildsTheCodecListsAreTheBuildsReadHere(unittest.TestCase):

    def test_every_build_listed_has_its_images_here_and_nothing_else_is_listed(self):
        # Without a lab this still holds the lists to the table, so a build cannot be added to the code alone.
        self.assertEqual(codec_lists(), set(BUILDS))
        self.assertEqual(len(BUILDS), 16)
        self.assertEqual({label for labels in BUILDS.values() for label in labels}, set(IMAGES))


class NoImageReadsBaseSlot0(unittest.TestCase):

    def setUp(self):
        lab.require(*(name for name, *_ in IMAGES.values()))

    def test_the_seeker_is_never_called_for_raw_slot_0_or_1(self):
        for label in IMAGES:
            with self.subTest(image=label):
                code, base, arch, _ = load(label)
                _, _, _, _, sites = census(code, base)
                count, slots = SEEKED[arch]
                self.assertNotIn(None, sites, 'every call site stores a literal into the slot variable')
                self.assertEqual(len(sites), count)
                self.assertEqual(set(sites), slots)
                self.assertTrue({0, 1}.isdisjoint(sites))

    def test_the_header_is_addressed_by_the_seeker_and_the_validator_alone(self):
        for label in IMAGES:
            with self.subTest(image=label):
                code, base, _, marker = load(label)
                instrs, index, at, header, _ = census(code, base)
                # The seeker reaches the header seek as its eighth instruction, `RCALL`, 0x12 bytes in.
                self.assertIn(at + 0x12, callers(instrs, header))
                self.assertEqual(len(callers(instrs, header)), 6)
                self.assertEqual(header_offsets(instrs, index, at, header), [0, marker, 4, 4, 0])

    def test_nothing_but_the_header_seek_names_the_container_from_a_constant(self):
        for label in IMAGES:
            with self.subTest(image=label):
                code, base, arch, _ = load(label)
                instrs, _, at, header, _ = census(code, base)
                sites = constant_bases(instrs, arch)
                self.assertTrue(sites, 'the header seek itself is found')
                # The header seek runs from its entry to the seeker, which follows it in every image.
                self.assertTrue(all(header <= site < at for site in sites), [hex(s) for s in sites])


class TheCensusWouldSeeASlot0Read(unittest.TestCase):
    """The controls: a call for raw slot 0 and a validator reading a pointer are each found when put there."""

    def setUp(self):
        lab.require('h650_code')

    def test_a_call_site_patched_to_raw_slot_0_is_counted(self):
        code, base, _, _ = load('650 0.4')
        instrs, index, at, _, sites = census(code, base)
        first = callers(instrs, at)[0]
        literal_at = instrs[index[first] - 2][0] - base
        patched = bytearray(code)
        patched[literal_at] = 0
        self.assertIn(0, census(bytes(patched), base)[4])
        self.assertNotIn(0, sites)

    def test_a_validator_store_patched_to_the_slot_0_pointer_is_seen(self):
        code, base, _, marker = load('650 0.4')
        instrs, index, at, header, _ = census(code, base)
        marker_call = [s for s in callers(instrs, header) if s != at + 0x12][1]
        literal_at = instrs[index[marker_call] - 2][0] - base
        patched = bytearray(code)
        patched[literal_at] = 0x0B
        again = census(bytes(patched), base)
        self.assertEqual(header_offsets(*again[:4]), [0, 0x0B, 4, 4, 0])


# Per arch 14 image: where the light levels' fallback stores its 3 into 0xD2E, and each move of 0xD2E into the table
# pointer's top byte with the fills before it (a three byte read into 0xD2C onwards, or the table pointer copied
# there) and the branches landing between the first fill and the move, as (from, to).
LIGHT_LEVEL_THREE = {'600 0.2': 0x11424, '650 0.2': 0x11424, '650 0.4': 0x13386, '700 2.5': 0xFA74, '700 2.8': 0xFEE8,
                     '665 0.5': 0x13386}
TOP_BYTE_MOVES = {
    '600 0.2': {0x16AB8: ([0x16AA0], []), 0x16C24: ([0x16C14], []),
                0x16C3E: ([0x16C04, 0x16C14], [(0x16BFA, 0x16C0A), (0x16C08, 0x16C2C), (0x16CF4, 0x16C2C)])},
    '650 0.2': {0x16AB8: ([0x16AA0], []), 0x16C24: ([0x16C14], []),
                0x16C3E: ([0x16C04, 0x16C14], [(0x16BFA, 0x16C0A), (0x16C08, 0x16C2C), (0x16CF4, 0x16C2C)])},
    '650 0.4': {0x181F4: ([0x181DC], []), 0x18360: ([0x18350], []),
                0x1837A: ([0x18340, 0x18350], [(0x18336, 0x18346), (0x18344, 0x18368), (0x18430, 0x18368)])},
    '700 2.5': {0x16D8C: ([0x16D74], []), 0x16EF8: ([0x16EE8], []),
                0x16F12: ([0x16ED8, 0x16EE8], [(0x16ECE, 0x16EDE), (0x16EDC, 0x16F00), (0x16FC8, 0x16F00)])},
    '700 2.8': {0x1841C: ([0x18404], []), 0x18588: ([0x18578], []),
                0x185A2: ([0x18568, 0x18578], [(0x1855E, 0x1856E), (0x1856C, 0x18590), (0x18658, 0x18590)])},
    '665 0.5': {0x181F4: ([0x181DC], []), 0x18360: ([0x18350], []),
                0x1837A: ([0x18340, 0x18350], [(0x18336, 0x18346), (0x18344, 0x18368), (0x18430, 0x18368)])},
}
BRANCHES = ('BRA', 'GOTO', 'BZ', 'BNZ', 'BC', 'BNC', 'BN', 'BNN', 'BOV', 'BNOV')


def writes_0xd2e(one):
    """Whether an instruction writes 0xD2E: a banked store or update of offset 0x2E, or a `MOVFF` into it."""
    if one.mnemonic == 'MOVFF':
        return one.fields.get('dst') == 0xD2E
    return one.mnemonic in ('MOVWF', 'CLRF', 'SETF', 'INCF', 'DECF', 'ADDWF', 'ADDWFC') \
        and one.fields.get('f') == 0x2E and one.fields.get('a') == 1 and one.fields.get('d', 1) == 1


def is_fill(instrs, index, at):
    """The table pointer copied into 0xD2E, or a call whose reader pointer was just set to 0xD2C, low byte first."""
    one = instrs[index[at]][1]
    if one.mnemonic == 'MOVFF':
        return one.fields.get('src') == 0xFF8 and one.fields.get('dst') == 0xD2E
    if one.mnemonic != 'CALL':
        return False
    before = [x for _, x in instrs[index[at] - 5:index[at]]]
    literals = [x.fields['k'] for x in before if x.mnemonic == 'MOVLW']
    stores = [x.fields['f'] for x in before if x.mnemonic == 'MOVWF']
    return literals == [0x2C, 0x0D] and len(stores) == 2 and stores[1] == stores[0] + 1


class TheOneConstantTopByteSourceIsALightLevel(unittest.TestCase):
    """The 3 stored into 0xD2E is a light level, and 0xD2E reaches the top byte only after a fill of its own."""

    def setUp(self):
        lab.require(*(IMAGES[label][0] for label in TOP_BYTE_MOVES))

    def test_the_three_is_the_first_of_the_light_levels_and_every_move_follows_a_fill(self):
        for label, moves in TOP_BYTE_MOVES.items():
            with self.subTest(image=label):
                code, base, _, _ = load(label)
                instrs = sweep(code, base)
                index = {a: i for i, (a, _) in enumerate(instrs)}
                # The 3 and the three levels after it, each a `MOVLB 0xD`, a `MOVLW` and a store.
                at = index[LIGHT_LEVEL_THREE[label]]
                stored = [(instrs[at + 3 * k - 1][1].fields['k'], instrs[at + 3 * k][1].fields['f']) for k in range(4)]
                self.assertEqual(stored, [(3, 0x2E), (5, 0x2F), (10, 0x30), (32, 0x31)])
                threes = [a for i, (a, x) in enumerate(instrs) if x.mnemonic == 'MOVWF' and x.fields.get('f') == 0x2E
                          and x.fields.get('a') == 1 and instrs[i - 1][1].mnemonic == 'MOVLW'
                          and instrs[i - 1][1].fields['k'] == 3 and instrs[i - 2][1].mnemonic == 'MOVLB'
                          and instrs[i - 2][1].fields['k'] == 0xD]
                self.assertEqual(threes, [LIGHT_LEVEL_THREE[label]])
                found = [a for a, x in instrs if x.mnemonic == 'MOVFF' and x.fields.get('src') == 0xD2E
                         and x.fields.get('dst') == TBLPTRU]
                self.assertEqual(found, sorted(moves))
                for move, (fills, landings) in moves.items():
                    for fill in fills:
                        self.assertTrue(is_fill(instrs, index, fill), hex(fill))
                    first = min(fills)
                    # Nothing writes 0xD2E after the first fill but the fills: the second is a call, which writes it
                    # through the reader's pointer rather than by name.
                    between = [a for a, x in instrs if first < a < move and writes_0xd2e(x)]
                    self.assertEqual(between, [])
                    landed = sorted((a, x.fields['target']) for a, x in instrs
                                    if x.mnemonic in BRANCHES and first < x.fields.get('target', -1) <= move)
                    self.assertEqual(landed, landings)
                    # Every landing reaches a fill on its way to the move, or the loop's head after both fills.
                    for _, target in landings:
                        self.assertTrue(any(target <= fill for fill in fills) or target > max(fills), hex(target))

if __name__ == '__main__':
    unittest.main()
