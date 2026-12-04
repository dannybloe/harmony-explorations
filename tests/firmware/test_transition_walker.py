"""Section 332: how the Harmony 600 and 650 choose which transitions a state write fires.

Read on the 0.2 builds, the 650's own image and the 600's, which hold the walker and both setters byte
for byte alike. Four claims, each pinned to the instructions that carry it:

* **`0xFFFE` is a wildcard and `0xFFFD` means "the value changed"**, on `from` and on `to` alike: the
  `0xFFFD` arm compares the old value with the new one and clears the match when they are equal. Any
  other `from` must equal the old value and any other `to` the new one.
* **Every transition is evaluated, in record order, and every match fires**: the walk stops early
  only when a matching transition's lead byte has bit 7 set, which no transition in the thirteen
  arch 14 compiles carries (895 of 895 are 0).
* **A firing transition appends its instruction to the action queue**, `0x0E674`, the same append a
  list's own instructions take, so a state write inside a transition reaches the same setter and fires
  that variable's transitions in turn. That is the mechanism the LG's `Input` to `Screen` chain and
  Logitech's own Panasonic `Input` to `InputType` chain rely on.
* **The setter remembers the old value before storing the new one**, and skips the walk when the
  silent flag is set, `0x07 0xFFFF`, which is how Logitech's compiler writes a state a power on resets.

The scope test locates the `0xFFFD` comparison, by its instruction pattern, exactly once in each of six
images on two architectures, which says where the walker is; the classes after it say what else is the same.

**Why code leans on this.** A device whose input is sent every time an activity puts it on one,
`RecipeDevice.alwaysSendInput`, is built on the Harmony One and the Harmony 600, 650, 665 and 700 by writing each
transition of a state an input sets as `from -2` where it was `from -3`, `packages/config/src/compose/alwayssend.ts`,
and the One's own clock is built with a `to -2`, `packages/config/src/assembly/statetables.ts`. Both are right only
where the remote's walker reads the sentinels as above, fires every match and queues what fired. So the walk is read
on every build the configuration writer writes a document to for those models, `CONFIG_WRITE_MODELS` in
`packages/remote/src/writeconfig.ts`, and `TheBuildsAnInputSentEveryTimeIsWrittenToAreRead` holds the two together
without a lab: a build added to the writer for one of those models fails it until its walk is read here.

**The later arch 14 builds, the Harmony 650's 0.4, the Harmony 665's 0.5 and the Harmony 700's 2.5 and 2.8**,
`TheLaterBuildsWalkAsTheZeroTwoBuildsDo`. Each holds the same nine pieces as the 650's 0.2, at its own addresses,
followed from one another in its own image rather than found by pattern: the walker, the two setters and the record
seek, the dispatcher's arm that calls the setter with the silent flag and clears the flag after, the queue's ring
with its limit, the byte move, the append and the fire, the pop and the rotation, the list call handler and the
main loop's two calls. Compared instruction for instruction with 0.2's, ignoring only what relocates (a data
address, a bank, a literal) and requiring every branch inside a piece to land on the counterpart of where 0.2's
lands, and every data address and bank to move by one consistent map per build, with the special function
registers unmoved. **2.5 is 0.2 at other code addresses**, its data where 0.2's is but for the list handler's
operand. **0.4, 0.5 and 2.8 add one thing**: before the loop, a walk whose 24 bit count reads `0xFFFFFF`, all
three bytes, returns at once, as an erased record would read; the loop's own branch back goes past it. No configuration has such a count, so nothing
fires differently on a record a compiler writes. The meaningful literals are checked by address through the
alignment: the four sentinel bytes, the match starting at 1, the queue limit `0x78` and a ring of `0x78` bytes,
40 instructions of three bytes. 0.4 and 0.5 hold the walker and the setters at the same addresses and differ in
the queue's; the queue's ring moved from `0x21E` to `0x127` in 0.4, 0.5 and 2.8, and the state variables from
`0xE10` to `0x900`, `reference/architectures/harmony-600-650-700/memory.md`.

**The Harmony One's 3.4**, `TheOneWalksAsTheZeroTwoBuildsDo`. Section 277 read its sentinels and the silent skip;
the rest is read here the same way, against 0.2's, over the walker at `0x2A37A`, the setter at `0x2A598`, the
dispatcher's arm at `0x24F86`, the queue at `0x24AEA`, the byte move at `0x24B6E`, the append at `0x24CD6` and the
fire at `0x24D22`, the pop at `0x24DCC` and the rotation at `0x24E08`, and the list call handler at `0x2E9FE`. Its
differences are none of the walk's: it carries neither of 0.2's two unreachable branches, nor the toggles of port
F's bit 7 that the arch 14 setter and list handler put around their work, nor the rotation's watchdog clear, and
its setter goes to the walker where 0.2's calls it and returns. It has no count guard. The silent flag is `0xE24`,
copied to `0x18E` for the setter and cleared when it returns; the ring is `0xE29` to `0xEA0`, the limit `0x78` at
`0xE28`.

**Not checked**: the Harmony 525, whose walker is not located, and the Harmony 300 and 350's 1.4, whose transitions
the always send build does not rewrite.
"""

import difflib
import pathlib
import re
import unittest

import lab
from harmony.firmware import parse_header
from harmony.pic18 import isa

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent

BASE = 0x9000
ONE_BASE = 0x20000

#: The 0.2 builds: the walker, the plain setter and the step setter after it, through the record seek.
WALKER = 0x1613E
SETTER = 0x16360
SPAN_END = 0x16538
BUILDS_02 = ('h600_code_complete', 'h650_bench_code')

#: `MOVLW 0xFD; XORWF from_lo; BNZ +2; SETF WREG`: the `0xFFFD` test on `from`, per image.
SENTINEL = re.compile(rb'\xfd\x0e..\x02\xe1\xe8\x68', re.S)
SENTINEL_AT = {
    'h600_code_complete': (BASE, 0x161A2),
    'h650_bench_code': (BASE, 0x161A2),
    'h650_code': (BASE, 0x178DE),
    'h665_code': (BASE, 0x178DE),
    'h700_code': (BASE, 0x17B06),
    'one34_code': (ONE_BASE, 0x2A3DE),
}


def _at(code, address):
    return isa.decode(code, address - BASE, BASE)


class TheWalkerIsOneRoutineOnBothZeroTwoBuilds(unittest.TestCase):

    def test_the_600_and_the_650_hold_the_walker_and_the_setters_byte_for_byte(self):
        lab.require(*BUILDS_02)
        a, b = (lab.load(name)[WALKER - BASE:SPAN_END - BASE] for name in BUILDS_02)
        self.assertEqual(len(a), SPAN_END - WALKER)
        self.assertEqual(a, b)

    def test_the_from_sentinel_is_found_once_per_image_at_its_address(self):
        lab.require(*SENTINEL_AT)
        for name, (base, address) in SENTINEL_AT.items():
            with self.subTest(name):
                hits = [base + m.start() for m in SENTINEL.finditer(lab.load(name))]
                self.assertEqual(hits, [address])


class TheWalkerMatchesOnTwoSentinelsAndOnValues(unittest.TestCase):

    def setUp(self):
        lab.require('h650_bench_code')
        self.code = lab.load('h650_bench_code')

    def _is(self, address, mnemonic, **fields):
        one = _at(self.code, address)
        self.assertEqual(one.mnemonic, mnemonic, hex(address))
        for key, value in fields.items():
            self.assertEqual(one.fields[key], value, f'{hex(address)} {key}')
        return one

    def test_the_match_starts_true_and_from_0xfffd_compares_old_with_new(self):
        self._is(0x1619E, 'MOVLW', k=1)
        self._is(0x161A0, 'MOVWF', f=0x34)                   # 0xD34, the match
        self._is(0x161A2, 'MOVLW', k=0xFD)
        self._is(0x161A4, 'XORWF', f=0x30)                   # from, low byte, 0xD30
        self._is(0x161A8, 'SETF', f=0xE8)                    # 0xFF for the high byte
        self.assertEqual(self._is(0x161AC, 'BZ').fields['target'], 0x161C8)
        # The arm: the old value 0xED4 against the new 0xED6, both bytes, equal clears the match.
        self._is(0x161CA, 'MOVF', f=0xD4)
        self._is(0x161CC, 'XORWF', f=0xD6)
        self._is(0x161D0, 'MOVF', f=0xD5)
        self._is(0x161D2, 'XORWF', f=0xD7)
        # Which way the arm goes: a difference in either byte branches past the clear, so only an equal
        # old and new value clears the match. An arm that cleared on a difference would fail here.
        self.assertEqual(self._is(0x161CE, 'BNZ').fields['target'], 0x161E8)
        self.assertEqual(self._is(0x161D4, 'BNZ').fields['target'], 0x161E8)
        self._is(0x161D8, 'CLRF', f=0x34)

    def test_from_0xfffe_skips_the_comparison_and_anything_else_must_equal_the_old_value(self):
        self._is(0x161AE, 'MOVLW', k=0xFE)
        self.assertEqual(self._is(0x161B8, 'BZ').fields['target'], 0x161E8)   # straight to `to`
        self._is(0x161BC, 'MOVF', f=0xD4)                    # the old value
        self._is(0x161C0, 'XORWF', f=0x30)                   # against from
        # A low byte that differs lands on the BZ at 0x161E4 with Z clear, so it falls into the clear; an
        # equal one goes to the high byte, and an equal high byte branches past the clear.
        self.assertEqual(self._is(0x161C2, 'BNZ').fields['target'], 0x161E4)
        self.assertEqual(self._is(0x161C4, 'BRA').fields['target'], 0x161DC)
        self._is(0x161DE, 'MOVF', f=0xD5)
        self._is(0x161E2, 'XORWF', f=0x31)
        self.assertEqual(self._is(0x161E4, 'BZ').fields['target'], 0x161E8)
        self._is(0x161E6, 'CLRF', f=0x34)

    def test_to_takes_the_same_two_sentinels_and_otherwise_must_equal_the_new_value(self):
        self._is(0x161E8, 'MOVLW', k=0xFD)
        self._is(0x161EC, 'XORWF', f=0x32)                   # to, low byte, 0xD32
        # `to` 0xFFFD: the same arm as `from`'s, old against new, a difference skipping the clear.
        self.assertEqual(self._is(0x161F4, 'BZ').fields['target'], 0x16206)
        self._is(0x16208, 'MOVF', f=0xD4)
        self._is(0x1620A, 'XORWF', f=0xD6)
        self.assertEqual(self._is(0x1620C, 'BNZ').fields['target'], 0x16230)
        self.assertEqual(self._is(0x16212, 'BNZ').fields['target'], 0x16230)
        self._is(0x16216, 'CLRF', f=0x34)
        # `to` 0xFFFE skips to the end of the test.
        self._is(0x161F6, 'MOVLW', k=0xFE)
        self.assertEqual(self._is(0x16200, 'BZ').fields['target'], 0x16230)
        # Any other `to` must equal the new value: a differing low byte reaches the clear with Z clear,
        # an equal value branches past it.
        self._is(0x1621C, 'MOVF', f=0xD6)                    # the new value
        self._is(0x16220, 'XORWF', f=0x32)
        self.assertEqual(self._is(0x16222, 'BNZ').fields['target'], 0x1622C)
        self.assertEqual(self._is(0x1622C, 'BZ').fields['target'], 0x16230)
        self._is(0x1622E, 'CLRF', f=0x34)

    def test_a_match_with_lead_zero_appends_the_instruction_and_only_bit_7_stops_the_walk(self):
        # 0xD36 is set only by a match whose lead byte 0xD2F has bit 7 set.
        self._is(0x16232, 'CLRF', f=0x36)
        self._is(0x16238, 'BTFSS', f=0x2F, b=7)
        self._is(0x1623E, 'MOVWF', f=0x36)
        self._is(0x16240, 'BCF', f=0x2F, b=7)
        # No match leaves 0xD36 clear: the stop is tested only under a match.
        self.assertEqual(self._is(0x16236, 'BZ').fields['target'], 0x16240)
        self._is(0x16246, 'MOVF', f=0x2F)                    # lead 0 takes the plain arm
        # The append is gated on the match: no match branches to the end of the transition.
        self._is(0x1624A, 'MOVF', f=0x34)
        self.assertEqual(self._is(0x1624C, 'BNZ').fields['target'], 0x16250)
        self.assertEqual(self._is(0x1624E, 'BRA').fields['target'], 0x16344)
        self.assertEqual(self._is(0x16250, 'CALL').fields['target'], 0x0E674)
        # After each transition: 0xD36 set returns, otherwise the count goes down and the loop goes on.
        self._is(0x1634E, 'MOVF', f=0x36)
        self._is(0x16352, 'RETURN')
        self.assertEqual(self._is(0x1635C, 'BRA').fields['target'], 0x16164)
        # And nothing else returns: the walker holds exactly two RETURNs, the stop and the end of the
        # count, so there is no first match exit hiding elsewhere in it.
        returns, address = [], WALKER
        while address < SETTER:
            one = _at(self.code, address)
            if one.mnemonic == 'RETURN':
                returns.append(address)
            address += 2 * one.words
        self.assertEqual(returns, [0x16352, 0x1635E])

    def test_a_list_call_appends_its_instructions_through_the_same_routine(self):
        # 0x7F's handler loops over the list's count and calls the append the walker calls, which reads
        # three bytes at the flash cursor and goes on to the queue append at 0x0E628.
        # The dispatcher's call for 0x7F, section 74, names this handler on the 650's build.
        self.assertEqual(self._is(0x0E8E4, 'CALL').fields['target'], 0x1A15A)
        self.assertEqual(self._is(0x1A18A, 'CALL').fields['target'], 0x0E674)
        self.assertEqual(self._is(0x0E67E, 'CALL').fields['target'], 0x17F1C)    # read three bytes
        self.assertEqual(self._is(0x0E68E, 'GOTO').fields['target'], 0x0E628)

    def test_the_append_drops_an_all_zero_instruction_before_it_asks_for_room(self):
        # The three bytes ORed together, and zero branches to the RETURN before the limit is asked; then the
        # limit, 0x78 bytes against the ring's count 0x21D, and a full ring branches to the same RETURN.
        self._is(0x0E62A, 'MOVF', f=0xA1)
        self._is(0x0E62C, 'IORWF', f=0xA2)
        self._is(0x0E62E, 'IORWF', f=0xA3)
        self.assertEqual(self._is(0x0E630, 'BZ').fields['target'], 0x0E64E)
        self.assertEqual(self._is(0x0E632, 'RCALL').fields['target'], 0x0E40A)
        self.assertEqual(self._is(0x0E636, 'BNZ').fields['target'], 0x0E64E)
        self._is(0x0E64E, 'RETURN')
        self._is(0x0E40A, 'MOVLW', k=0x78)
        self._is(0x0E40E, 'SUBWF', f=0x1D)

    def test_what_one_instruction_appends_runs_next_because_the_loop_rotates_it_to_the_head(self):
        # The append puts an instruction on the queue's tail, so on its own it would run after
        # everything queued before it, breadth first, which is what the blind reviewer read. The main
        # loop is what makes it a call: right after popping and running one instruction it calls a
        # routine that moves the instructions that one appended from the tail to the head.
        self.assertEqual(self._is(0x14FDA, 'CALL').fields['target'], 0x0E73A)    # pop and run one
        self.assertEqual(self._is(0x14FE0, 'CALL').fields['target'], 0x0E776)    # then rotate
        # The rotate: 0x203 times, three byte moves, one per byte of an instruction, then 0x203 cleared.
        self._is(0x0E77C, 'MOVF', f=0x03)
        for address in (0x0E786, 0x0E788, 0x0E78A):
            self.assertEqual(self._is(address, 'RCALL').fields['target'], 0x0E478)
        self._is(0x0E794, 'CLRF', f=0x03)
        # One byte move: both pointers step back, wrapping, and the byte the write pointer now names is
        # copied to where the read pointer now names. Taking the tail's last byte first and placing it
        # before the head keeps the moved instructions in their order.
        self._is(0x0E47A, 'DECF', f=0x96)
        self._is(0x0E49A, 'DECF', f=0x98)
        self.assertEqual(self._is(0x0E4BA, 'MOVFF').fields['src'], 0x298)
        self.assertEqual(self._is(0x0E4C6, 'MOVFF').fields['src'], 0x296)


class TheSetterWalksWithTheOldValueUnlessSilent(unittest.TestCase):

    def setUp(self):
        lab.require('h650_bench_code')
        self.code = lab.load('h650_bench_code')

    def test_the_old_value_is_read_before_the_store_and_handed_to_the_walk(self):
        self.assertEqual(_at(self.code, 0x16364).fields['target'], 0x164C4)    # read the variable
        self.assertEqual(_at(self.code, 0x16366).fields['dst'], 0xD40)
        self.assertEqual(_at(self.code, 0x1637A).fields['target'], 0x16474)    # then store the new
        silent = _at(self.code, 0x1637E)
        self.assertEqual((silent.mnemonic, silent.fields['f']), ('MOVF', 0xD8))
        branch = _at(self.code, 0x16380)                                      # silent: no walk
        self.assertEqual((branch.mnemonic, branch.fields['target']), ('BNZ', 0x163A0))
        self.assertEqual((_at(self.code, 0x1638A).fields['src'], _at(self.code, 0x1638A).fields['dst']),
                         (0xEDA, 0xED6))                                     # new
        self.assertEqual((_at(self.code, 0x16392).fields['src'], _at(self.code, 0x16392).fields['dst']),
                         (0xD40, 0xED4))                                     # old
        self.assertEqual(_at(self.code, 0x1639A).fields['target'], WALKER)


# The pieces of the walk on the Harmony 650's 0.2 build, each the span compared with another build's.
PIECES_02 = {
    'walker': (WALKER, SETTER),
    'setters': (SETTER, SPAN_END),             # the plain setter, the step setter and the record seek
    'arm': (0x0E89E, 0x0E8E8),                 # the state write's arm, then the list call's
    'queue': (0x0E3F4, 0x0E478),               # the ring's reset, the limit, a byte pushed and popped
    'move': (0x0E478, 0x0E4D4),                # one byte moved from the tail to the head
    'append': (0x0E628, 0x0E692),              # the two appends and the fire
    'run': (0x0E73A, 0x0E798),                 # pop and run one instruction, then the rotation
    'handler': (0x1A15A, 0x1A198),             # `0x7F`, a list's instructions appended in turn
    'main': (0x14FDA, 0x14FE4),                # the main loop's two calls
}
#: The calls between the pieces that carry the walk, by the 0.2 address of the call and of its target.
LINKS_02 = {
    'a popped instruction goes to the dispatcher': (0x0E772, 0x0E89E),
    'the dispatcher calls the setter': (0x0E8C4, SETTER),
    'the setter calls the walker': (0x1639A, WALKER),
    'a match calls the fire': (0x16250, 0x0E674),
    'the fire goes to the append': (0x0E68E, 0x0E628),
    'the append asks the limit': (0x0E632, 0x0E40A),
    'the append pushes a byte': (0x0E640, 0x0E416),
    'the dispatcher calls the list handler': (0x0E8E4, 0x1A15A),
    'the list handler calls the fire': (0x1A18A, 0x0E674),
    'the main loop pops and runs one': (0x14FDA, 0x0E73A),
    'the main loop then rotates': (0x14FE0, 0x0E776),
    'the rotation moves a byte': (0x0E786, 0x0E478),
}
#: The literals that carry meaning, by their 0.2 address: the match's start and the four sentinel low bytes.
LITERALS_02 = {0x1619E: 1, 0x161A2: 0xFD, 0x161AE: 0xFE, 0x161E8: 0xFD, 0x161F6: 0xFE, 0x0E40A: 0x78}
#: Where the ring's two bounds are written, low and high byte, in the reset: start and end.
RING_02 = ((0x0E3F8, 0x0E3FC), (0x0E42C, 0x0E430))

#: The Harmony 700's 2.5 application, in the two internal pages read off a unit that ran it.
LENGTH_2_5 = 71552

#: Per later arch 14 build: the image, where each piece starts, and the 0.4 family's count guard.
LATER = {
    '0.4': dict(image='h650_code', walker=0x17866, setters=0x17A9C, arm=0x0EC7C, queue=0x0E7C4, move=0x0E848,
                append=0x0E9FC, run=0x0EB0E, handler=0x1B57C, main=0x16028, guard=0x1788C, ring=0x127),
    '0.5': dict(image='h665_code', walker=0x17866, setters=0x17A9C, arm=0x0EE92, queue=0x0E9DA, move=0x0EA5E,
                append=0x0EC12, run=0x0ED24, handler=0x1B782, main=0x16028, guard=0x1788C, ring=0x127),
    '2.5': dict(image=None, walker=0x16412, setters=0x16634, arm=0x0E8B0, queue=0x0E406, move=0x0E48A,
                append=0x0E63A, run=0x0E74C, handler=0x1A64E, main=0x152DE, guard=None, ring=0x21E),
    '2.8': dict(image='h700_code', walker=0x17A8E, setters=0x17CC4, arm=0x0EC8E, queue=0x0E7D6, move=0x0E85A,
                append=0x0EA0E, run=0x0EB20, handler=0x10CB8, main=0x16272, guard=0x17AB4, ring=0x127),
}
#: The Harmony One's 3.4: each piece's span, the setter alone of the three setters' span.
ONE_PIECES = {
    'walker': ((WALKER, SETTER), (0x2A37A, 0x2A598)),
    'setter': ((SETTER, 0x163AA), (0x2A598, 0x2A5DE)),
    'arm': (PIECES_02['arm'], (0x24F86, 0x24FD0)),
    'queue': (PIECES_02['queue'], (0x24AEA, 0x24B6E)),
    'move': (PIECES_02['move'], (0x24B6E, 0x24BCA)),
    'append': (PIECES_02['append'], (0x24CD6, 0x24D40)),
    'run': (PIECES_02['run'], (0x24DCC, 0x24E28)),
    'handler': (PIECES_02['handler'], (0x2E9FE, 0x2EA38)),
    'main': (PIECES_02['main'], (0x28B32, 0x28B3C)),
}

#: Every build whose walk this file reads: the two 0.2 builds and the later ones above, and the One's.
WALK_READ = {'0.2', '3.4'} | set(LATER)

_UNCONDITIONAL = ('BRA', 'GOTO')


def _listing(code, base, start, end):
    out, address = [], start
    while address < end:
        one = isa.decode(code, address - base, base)
        out.append((address, one))
        address += 2 * one.words
    return out


def _reachable(listing):
    """The listing without an instruction that follows an unconditional jump and that no branch in it targets."""
    targets = {one.fields['target'] for _, one in listing if 'target' in one.fields}
    out = []
    for k, (address, one) in enumerate(listing):
        if k and listing[k - 1][1].mnemonic in _UNCONDITIONAL and address not in targets:
            continue
        out.append((address, one))
    return out


def _shape(one):
    """An instruction with what relocates set aside: a target, a data address, a bank and a literal."""
    fields = {k: v for k, v in one.fields.items() if k not in ('target', 'src', 'dst')}
    if fields.get('a') == 1:
        del fields['f']
    if one.mnemonic in ('MOVLB', 'MOVLW', 'ADDLW'):
        fields.pop('k', None)
    return one.mnemonic, tuple(sorted(fields.items()))


def _data(listing):
    """Per instruction, the data addresses it names: banked through the last `MOVLB`, and both of a `MOVFF`."""
    out, bank = {}, None
    for address, one in listing:
        fields, names = one.fields, []
        if one.mnemonic == 'MOVLB':
            bank = fields['k']
        names += [fields[k] for k in ('src', 'dst') if k in fields]
        if fields.get('a') == 1 and bank is not None:
            names.append((bank << 8) | fields['f'])
        out[address] = names
        if one.mnemonic in ('CALL', 'RCALL'):
            bank = None                        # a callee may leave another bank selected
    return out


class Alignment:
    """One build's pieces aligned with 0.2's: what differs, where a branch lands elsewhere, and the data map."""

    def __init__(self, ref, other, pieces):
        (self.ref, self.ref_base), (self.code, self.base) = ref, other
        self.pair, self.differs, self.astray, self.data, self.clashes = {}, {}, {}, {}, []
        listings = {}
        for name, (span, other_span) in pieces.items():
            a = _reachable(_listing(self.ref, self.ref_base, *span))
            b = _reachable(_listing(self.code, self.base, *other_span))
            listings[name] = (a, b, span)
            matcher = difflib.SequenceMatcher(a=[_shape(o) for _, o in a], b=[_shape(o) for _, o in b], autojunk=False)
            self.differs[name], pairs = [], []
            for op, i1, i2, j1, j2 in matcher.get_opcodes():
                if op == 'equal':
                    pairs += [(a[i1 + k][0], b[j1 + k][0]) for k in range(i2 - i1)]
                else:
                    self.differs[name].append((op, [x for x, _ in a[i1:i2]], [y for y, _ in b[j1:j2]]))
            self.pair.update(pairs)
            data_a, data_b = _data(a), _data(b)
            for x, y in pairs:
                if len(data_a[x]) == len(data_b[y]):
                    for u, v in zip(data_a[x], data_b[y]):
                        self._map(u, v)
                else:
                    self.clashes.append((x, y))  # one side's bank unknown where the other's is known
        for name, (a, b, span) in listings.items():
            others = dict(b)
            self.astray[name] = [
                (x, one.fields['target'], others[self.pair[x]].fields['target'])
                for x, one in a
                if x in self.pair and 'target' in one.fields
                and self._landing(one.fields['target'], a) is not None
                and self._landing(one.fields['target'], a) != others[self.pair[x]].fields['target']]

    def _map(self, u, v):
        if u >= 0xF60 or v >= 0xF60:           # a special function register does not move
            if u != v:
                self.clashes.append((u, v))
            return
        if self.data.setdefault(u, v) != v:
            self.clashes.append((u, v))

    def _landing(self, target, listing):
        """Where a 0.2 branch target lands in this build: its counterpart, or the next aligned one's."""
        if target in self.pair:
            return self.pair[target]
        later = [x for x, _ in listing if x > target and x in self.pair]
        inside = listing and listing[0][0] <= target <= listing[-1][0]
        return self.pair[later[0]] if later and inside else None

    def one_to_one(self):
        seen = {}
        return [(u, v, seen[v]) for u, v in self.data.items() if seen.setdefault(v, u) != u]

    def at(self, address):
        return isa.decode(self.code, self.pair[address] - self.base, self.base)

    def entry(self, address):
        """Where a 0.2 routine entered at `address` is entered here: its counterpart, or the next instruction's
        when the first is one this build does not have."""
        return self.pair[address] if address in self.pair else self.pair[min(x for x in self.pair if x > address)]


def _later_pieces(build):
    starts = LATER[build]
    out = {}
    for name, (start, end) in PIECES_02.items():
        if name == 'walker':
            out[name] = ((start, end), (starts['walker'], starts['setters']))
        else:
            length = sum(2 * o.words for _, o in _listing(lab.load('h650_bench_code'), BASE, start, end))
            out[name] = ((start, end), (starts[name], starts[name] + length))
    return out


def _later_code(build):
    image = LATER[build]['image']
    if image is not None:
        return lab.load(image)
    program = lab.load('h700_posthd_internal_fe') + lab.load('h700_posthd_internal_ff')
    return program[BASE:BASE + LENGTH_2_5]


class TheLaterBuildsWalkAsTheZeroTwoBuildsDo(unittest.TestCase):

    def setUp(self):
        lab.require('h650_bench_code', 'h650_code', 'h665_code', 'h700_code',
                    'h700_posthd_internal_fe', 'h700_posthd_internal_ff')
        self.ref = (lab.load('h650_bench_code'), BASE)
        self.aligned = {b: Alignment(self.ref, (_later_code(b), BASE), _later_pieces(b)) for b in LATER}

    def test_the_images_are_the_builds_named(self):
        self.assertEqual(parse_header(self.ref[0]).version, '0.2')
        for build in LATER:
            with self.subTest(build=build):
                self.assertEqual(parse_header(_later_code(build)).version, build)

    def test_every_piece_is_zero_two_s_but_the_count_guard(self):
        for build, aligned in self.aligned.items():
            for name, differs in aligned.differs.items():
                with self.subTest(build=build, piece=name):
                    guard = LATER[build]['guard']
                    if name == 'walker' and guard is not None:
                        self.assertEqual([op for op, _, _ in differs], ['insert', 'insert'])
                        inserted = [y for _, _, ys in differs for y in ys]
                        self.assertEqual((inserted[0], inserted[-1], len(inserted)), (guard, guard + 0x14, 10))
                    else:
                        self.assertEqual(differs, [])

    def test_the_count_guard_returns_on_a_count_of_all_ones_before_the_loop(self):
        for build in ('0.4', '0.5', '2.8'):
            with self.subTest(build=build):
                code, guard = _later_code(build), LATER[build]['guard']
                ones = _listing(code, BASE, guard, guard + 0x16)
                self.assertEqual([o.mnemonic for _, o in ones],
                                 ['SETF', 'MOVLB', 'XORWF', 'BNZ', 'SETF', 'XORWF', 'BNZ', 'SETF', 'XORWF', 'BNZ',
                                  'RETURN'])
                self.assertEqual(ones[1][1].fields['k'], 0xD)
                # The three bytes of the count, 0xD2C to 0xD2E, each against 0xFF; any that differs goes on.
                self.assertEqual([o.fields['f'] for _, o in ones if o.mnemonic == 'XORWF'], [0x2C, 0x2D, 0x2E])
                loop = guard + 0x16
                self.assertEqual({o.fields['target'] for _, o in ones if o.mnemonic == 'BNZ'}, {loop})
                # The loop's branch back lands on the loop, not on the guard: the one branch that lands elsewhere.
                self.assertEqual(self.aligned[build].astray['walker'], [(0x1635C, 0x16164, loop)])

    def test_every_branch_inside_a_piece_lands_where_zero_two_s_does(self):
        for build, aligned in self.aligned.items():
            for name, astray in aligned.astray.items():
                if name == 'walker' and LATER[build]['guard'] is not None:
                    continue                    # the loop's branch back, above
                with self.subTest(build=build, piece=name):
                    self.assertEqual(astray, [])

    def test_the_data_moves_by_one_map_and_no_register_moves(self):
        for build, aligned in self.aligned.items():
            with self.subTest(build=build):
                self.assertEqual(aligned.clashes, [])
                self.assertEqual(aligned.one_to_one(), [])
        # 2.5's data is where 0.2's is but for the list handler's operand; the silent flag and the setter's inputs
        # moved in the others.
        self.assertEqual({u: v for u, v in self.aligned['2.5'].data.items() if u != v}, {0x76A: 0x777, 0x76B: 0x778})
        flags = {b: (a.data[0x219], a.data[0xED8], a.data[0xED4], a.data[0xED6]) for b, a in self.aligned.items()}
        self.assertEqual(flags, {
            '0.4': (0x122, 0x0F2, 0x0EE, 0x0F0), '0.5': (0x122, 0x0F2, 0x0EE, 0x0F0),
            '2.5': (0x219, 0xED8, 0xED4, 0xED6), '2.8': (0x122, 0x1F2, 0x1EE, 0x1F0)})

    def test_the_calls_between_the_pieces_are_zero_two_s(self):
        for build, aligned in self.aligned.items():
            for what, (call, target) in LINKS_02.items():
                with self.subTest(build=build, link=what):
                    self.assertEqual(aligned.at(call).fields['target'], aligned.entry(target))

    def test_the_sentinels_the_match_and_the_limit_are_zero_two_s(self):
        for build, aligned in self.aligned.items():
            for address, value in LITERALS_02.items():
                with self.subTest(build=build, at=hex(address)):
                    self.assertEqual(aligned.at(address).fields['k'], value)

    def test_the_ring_holds_forty_instructions_on_every_build(self):
        for build, aligned in self.aligned.items():
            with self.subTest(build=build):
                (start_lo, start_hi), (end_lo, end_hi) = RING_02
                start = aligned.at(start_hi).fields['k'] << 8 | aligned.at(start_lo).fields['k']
                end = aligned.at(end_hi).fields['k'] << 8 | aligned.at(end_lo).fields['k']
                self.assertEqual((start, end - start), (LATER[build]['ring'], 0x78))


class TheOneWalksAsTheZeroTwoBuildsDo(unittest.TestCase):

    def setUp(self):
        lab.require('h650_bench_code', 'one34_code')
        self.code = lab.load('one34_code')
        self.aligned = Alignment((lab.load('h650_bench_code'), BASE), (self.code, ONE_BASE), ONE_PIECES)

    def test_the_image_is_3_4(self):
        self.assertEqual(parse_header(self.code).version, '3.4')

    def test_what_differs_is_none_of_the_walk(self):
        differs = {name: [(op, [hex(x) for x in a], [hex(y) for y in b]) for op, a, b in d]
                   for name, d in self.aligned.differs.items() if d}
        self.assertEqual(differs, {
            # No port F toggle before the walk, and the walker is gone to rather than called.
            'setter': [('delete', ['0x16382'], []), ('replace', ['0x1639a', '0x1639c', '0x1639e'], ['0x2a5d0'])],
            # No watchdog clear in the rotation's loop.
            'run': [('delete', ['0xe784'], [])],
            # No port F toggle around the list handler.
            'handler': [('delete', ['0x1a15a'], []), ('delete', ['0x1a194'], [])],
        })
        self.assertEqual(isa.decode(self.code, 0x2A5D0 - ONE_BASE, ONE_BASE).fields['target'], 0x2A37A)
        for name in ('setter', 'handler'):
            for _, removed, _ in self.aligned.differs[name]:
                for address in removed:
                    one = _at(lab.load('h650_bench_code'), address)
                    if one.mnemonic in ('BCF', 'BSF'):
                        self.assertEqual((one.fields['f'], one.fields['b']), (0x8E, 7))    # LATF bit 7

    def test_every_branch_lands_where_zero_two_s_does_and_the_data_moves_by_one_map(self):
        self.assertEqual({name: astray for name, astray in self.aligned.astray.items() if astray}, {})
        self.assertEqual(self.aligned.clashes, [])
        # Two scratch bytes of 0.2, the one a popped byte passes through and the one the byte move does, are one
        # byte on the One; neither outlives its routine.
        self.assertEqual(self.aligned.one_to_one(), [(0xD6D, 0xD1F, 0xD2A)])
        data = self.aligned.data
        # The silent flag the dispatcher copies, the setter's copy, and the old and new values the walk compares.
        self.assertEqual((data[0x219], data[0xED8], data[0xED4], data[0xED6]), (0xE24, 0x18E, 0x18A, 0x18C))

    def test_the_calls_between_the_pieces_are_zero_two_s(self):
        for what, (call, target) in LINKS_02.items():
            if call == 0x1639A:
                continue                        # gone to, above
            with self.subTest(link=what):
                self.assertEqual(self.aligned.at(call).fields['target'], self.aligned.entry(target))

    def test_the_sentinels_the_match_the_limit_and_the_ring_are_zero_two_s(self):
        for address, value in LITERALS_02.items():
            with self.subTest(at=hex(address)):
                self.assertEqual(self.aligned.at(address).fields['k'], value)
        (start_lo, start_hi), (end_lo, end_hi) = RING_02
        start = self.aligned.at(start_hi).fields['k'] << 8 | self.aligned.at(start_lo).fields['k']
        end = self.aligned.at(end_hi).fields['k'] << 8 | self.aligned.at(end_lo).fields['k']
        self.assertEqual((start, end - start), (0xE29, 0x78))

    def test_the_dispatcher_clears_the_silent_flag_after_the_setter(self):
        call = self.aligned.pair[0x0E8C4]
        after = _listing(self.code, ONE_BASE, call + 4, call + 8)
        self.assertEqual([(o.mnemonic, o.fields.get('k', o.fields.get('f'))) for _, o in after],
                         [('MOVLB', 0xE), ('CLRF', 0x24)])


def _write_builds(text):
    """Per model of the configuration writer: its architecture and the builds it writes, from the source."""
    found = re.findall(r"'(Harmony [^']+)': \{\s*architecture: (\d+),\s*sequenceReadOn: \[([^\]]*)\]", text)
    return {model: (int(arch), set(re.findall(r"'([0-9.]+)'", builds))) for model, arch, builds in found}


def _unread(models, sending):
    """The builds the writer names for a model of an architecture whose family sends an input every time, unread."""
    return {model: builds - WALK_READ for model, (arch, builds) in models.items()
            if arch in sending and builds - WALK_READ}


class TheBuildsAnInputSentEveryTimeIsWrittenToAreRead(unittest.TestCase):
    """
    No lab: the writer's models and the families' setting, read as text since these tests cannot import TypeScript,
    held to the builds this file reads the walk on.
    """

    def setUp(self):
        self.models = _write_builds((ROOT / 'packages/remote/src/writeconfig.ts').read_text(encoding='utf-8'))
        registry = (ROOT / 'packages/config/src/families/registry.ts').read_text(encoding='utf-8')
        families = dict((int(a), name) for a, name in re.findall(r'case (\d+): return (\w+);', registry))
        files = {'ONE': 'harmony-one', 'FOUR_SLOT': 'harmony-600-650-700', 'SIDE_KEYS': 'harmony-880-885',
                 'NO_SCREEN_FAMILY': 'harmony-300-350'}
        self.sending = {
            arch for arch, name in families.items()
            if 'buildsAlwaysSentInput: true' in (
                ROOT / 'packages/config/src/families' / files[name] / 'index.ts').read_text(encoding='utf-8')}

    def test_the_families_that_send_an_input_every_time_are_the_one_s_the_600_s_and_the_300_s_which_this_writer_skips(self):
        # The Harmony 300 and 350's family sends an input every time by another means, rewriting no transition,
        # and the configuration writer does not write it; the 880 and 885's does not build it.
        self.assertEqual(self.sending, {12, 14, 16})
        self.assertNotIn(16, {arch for arch, _ in self.models.values()})

    def test_every_build_written_for_those_models_has_its_walk_read(self):
        self.assertEqual({m: b for m, (a, b) in self.models.items() if a in self.sending}, {
            'Harmony One': {'3.4'}, 'Harmony 650': {'0.2', '0.4'}, 'Harmony 600': {'0.2'},
            'Harmony 700': {'2.5', '2.8'}, 'Harmony 665': {'0.5'}})
        self.assertEqual(_unread(self.models, self.sending), {})

    def test_the_control_a_build_whose_walk_is_unread_is_named(self):
        # The Harmony 885's 4.4 is written by the writer and its walk is not read here: were its family to build
        # an input sent every time, the check would name it.
        self.assertEqual(_unread(self.models, self.sending | {8}), {'Harmony 885': {'4.4'}})

    def test_the_sentinels_the_build_writes_are_the_ones_the_walker_tests(self):
        source = (ROOT / 'packages/config/src/compose/inputs.ts').read_text(encoding='utf-8')
        written = {name: int(value) & 0xFFFF
                   for name, value in re.findall(r'export const (FROM_ANY|FROM_CHANGED) = (-\d+);', source)}
        # The walker's low bytes, LITERALS_02, with 0xFF for the high byte, SETF WREG beside each.
        self.assertEqual(written, {'FROM_ANY': 0xFF00 | LITERALS_02[0x161AE], 'FROM_CHANGED': 0xFF00 | LITERALS_02[0x161A2]})


if __name__ == '__main__':
    unittest.main()
