"""
The Harmony 880 and 885's start check as the firmware reads it, simulated, and calibrated on every container.

`CheckAsRead` takes its cookie, markers, offsets and checksum seeds from the 885 application 4.4's own
instructions (`arch8_code_885`, base `0x010000`; the 880's and the 880 Pro's differ in the two skin bytes only).
It is the remote's verdict at start, which a configuration the codec builds or changes for these models has to
pass: `test_harmony_885_borrowed_letters.py` hands it the codec's output. The helpers above the tests are shared
with the other files of this folder that read the same application or the same sixteen containers. What else the
885 does at start is recorded in `reference/architectures/harmony-880-885/` and is not asserted here.

## The check, `0x1701E`

Four conditions, in this order, each read through the base selector: `TPTP` at the base, `WLWL` at base
`+0x5F`, `DKDK` at the address the three bytes at base `+4` state (a `u24`, `0x19062`, so the top byte
of the header's `u32` is never read), and the two bytes before `DKDK` against seeds `0x21` and `0x43`
XORed with the even and odd bytes of `(end - 2 - base) >> 1` words from the base. The end address is
absolute, the base fixed by the firmware: nothing in the container says where it sits. The literals are
asserted in the code and the simulation below takes them from there.

**What it does not read**: the pointer count at `0x08`, the end address's top byte, any section
pointer, the architecture record (raw slot 1, which the application never seeks: every seek site is a
literal raw slot from 2 to 18, 22 calls to the seek routine `0x191DE` by a reviewer's count, not asserted
here) and the skin.
So a container with any of those wrong passes. Controls below.

## Calibration

The check as read, simulated, over **all 16 distinct arch 8 containers in the lab** (distinct by SHA-256;
two pairs differ in only a few bytes, so these are at most 14 configurations, and the four 885 containers are
one remote's configuration read four times; by skin ten 880s, four 885s, an 880 Pro and a 720): the four of
harmony-decompiler's samples, the four Bedroom files and the four Living Room files of kkong42 (each
original and its three spare reads, distinct containers by SHA-256), the H885-Bedroom file (skin 15 by
its own header, so an 880's), and three from later issues, an 880 Pro's, a second 880's and a Harmony
720's. **16 pass, 0 fail.** Two independent closures on each: the file's length is `end + 4 - base`,
a second route to the end address, and the library's `gspm.trailer_checksum`, which slices from the
container's length rather than from the stated end, agrees with the stored word. The built in
configurations of all five application images pass as well: the 885's, 880's, 880 Pro's and second 880's
are one identical container ending at `0x01FB85`, the 720's a different one ending at `0x01FADB`.

**The controls**, on `H885-LivingRoom`: one flipped bit fails the checksum; a changed cookie, marker or
end marker byte fails its marker; the end address moved by two fails the end marker; the stored checksum
changed fails the checksum. And four that **pass**, which is the point: the pointer count byte, the end
address's top byte and the architecture record's first byte each changed with the checksum restated, and
two different words transposed (the XOR's known blind spot, section 41). A rule fitted only to passing
files would pass a broken one; these show the check fails where it reads and passes where it does not.

**What the calibration does not settle**: the odd extent rule (the last byte before the checksum
dropped when `end - 2 - base` is odd) rests on the code alone, since the two odd containers both hold a
zero there. And the simulation is a reading of the code run by a script, not the firmware running.

**The configurations are found by file name and not through `lab.IMAGES`**: registering twelve more containers would move every corpus wide
census in one commit, and whether these join the corpus is a decision of its own. All sixteen must be
present or the test skips whole, so it never passes on fewer.
"""
import hashlib
import unittest

import lab
from harmony import ezfile, gspm
from harmony.pic18 import isa

BASE = 0x010000
USER_BASE = 0x020000
BUILT_IN_BASE = 0x01E000

CHECK = 0x1701E
CHECK_END = 0x172AA

# The sixteen distinct arch 8 configurations the lab holds, by file name, section above.
CALIBRATION = (
    'Update.EZHex', 'Update-1.EZHex', 'Update-2.EZHex', 'Update-3.EZHex',
    'H880-Bedroom.EZHex', 'H880-Bedroom-Spare-1.EZHex', 'H880-Bedroom-Spare-2.EZHex',
    'H880-Bedroom-Spare-3.EZHex', 'H885-Bedroom.EZHex',
    'H885-LivingRoom.EZHex', 'H885-LivingRoom-Spare-1.EZHex', 'H885-LivingRoom-Spare-2.EZHex',
    'H885-LivingRoom-Spare-3.EZHex',
    'H880-Pro.EZHex', 'H880-Spare-4.EZHex', 'H720-Config.EZHex',
)
# The other application images, found by name for the same reason.
OTHER_APPLICATIONS = {'880 Pro': 'H880-Pro-Firmware.bin', 'second 880': 'H880-Spare-4-Firmware.bin',
                      '720': 'H720-Firmware.bin'}


def by_name(*filenames):
    """The bytes of lab files found by name, all of them or a skip of the whole test.

    Not through `lab.IMAGES`, see the header; `lab._find` is the registry's own walk.
    """
    paths = [lab._find(f) for f in filenames]   # noqa: SLF001, deliberately unregistered
    missing = [f for f, p in zip(filenames, paths) if not p]
    if missing:
        raise unittest.SkipTest('no %s found' % ', '.join(missing))
    out = []
    for p in paths:
        with open(p, 'rb') as fh:
            out.append(fh.read())
    return out


def application():
    lab.require('arch8_code_885')
    return lab.load('arch8_code_885')


def listing(code, start, end, base=BASE):
    """(address, instruction) pairs from start up to end, through the one opcode table."""
    return list(isa.iter_instructions(code, base, start - base, end - base))


def text(ins):
    """One instruction as a short string that keeps what a window comparison must not lose.

    A file register in the access bank is written with its full address in three digits, `0xf86` for a
    special function register above `0x60` and `0x000` for the RAM below it, where a banked one keeps its
    eight bits, `0x86`: on this part `0xf86` and `0x86` are a port latch and a byte of RAM. A destination of W is written `,W`, since `DECF 0xbd` and
    `DECF 0xbd,W` are different programs. A branch or call carries its target.
    """
    f, m = ins.fields, ins.mnemonic
    if m == 'MOVLB':
        return 'MOVLB 0x%x' % f['k']
    if 'k' in f and 'fsr' not in f:
        return '%s 0x%02x' % (m, f['k'])
    if 'target' in f:
        return '%s 0x%05x' % (m, f['target'])
    if m == 'MOVFF' and 'dst' in f:
        return 'MOVFF 0x%03x,0x%03x' % (f['src'], f['dst'])
    if 'f' in f:
        if f.get('a') == 0:
            reg = '0x%03x' % (0xF00 + f['f'] if f['f'] >= 0x60 else f['f'])
        else:
            reg = '0x%02x' % f['f']
        if 'b' in f:
            return '%s %s,%d' % (m, reg, f['b'])
        return '%s %s%s' % (m, reg, ',W' if f.get('d') == 0 else '')
    return m


def window(code, start, count, base=BASE):
    """The first `count` instructions from `start`, as `text` strings."""
    out = []
    for _, ins in listing(code, start, start + 4 * count, base):
        out.append(text(ins))
        if len(out) == count:
            break
    return out


class CheckAsRead:
    """The check at `0x1701E`, with its constants decoded out of the code rather than written here."""

    def __init__(self, code):
        def literals(start, count):
            """The first `count` literals loaded by MOVLW from `start` on."""
            found = [ins.fields['k'] for _, ins in listing(code, start, start + 0x40)
                     if ins.mnemonic == 'MOVLW']
            return found[:count]
        self.cookie = bytes(literals(0x17038, 4))
        self.marker_offset = literals(0x17056, 1)[0]
        self.marker = bytes(literals(0x1706C, 4))
        self.end_offset = literals(0x1708A, 1)[0]
        self.end_marker = bytes(literals(0x170A4, 4))
        self.seeds = tuple(literals(0x170C2, 2))

    def __call__(self, flash, base):
        """('pass' or the first condition that failed, the end address)."""
        def read(address, n):
            return bytes(flash.get(address + i, 0xFF) for i in range(n))
        if read(base, 4) != self.cookie:
            return 'cookie', None
        if read(base + self.marker_offset, 4) != self.marker:
            return 'marker', None
        end = int.from_bytes(read(base + self.end_offset, 3), 'little')
        if read(end, 4) != self.end_marker:
            return 'end marker', end
        stored = read(end - 2, 2)
        words = ((end - 2 - base) & 0xFFFFFF) >> 1
        even, odd = self.seeds
        body = read(base, 2 * words)
        for i in range(0, 2 * words, 2):
            even ^= body[i]
            odd ^= body[i + 1]
        return ('pass' if bytes([even, odd]) == stored else 'checksum'), end


class Flash(dict):
    """A sparse flash image: bytes placed at an address, `0xFF` everywhere else."""

    def place(self, address, data):
        for i, b in enumerate(data):
            self[address + i] = b
        return self


class TheCheckReadsFourThings(unittest.TestCase):
    def setUp(self):
        self.code = application()

    def test_cookie_marker_end_marker_and_seeds_are_the_codes_literals(self):
        check = CheckAsRead(self.code)
        self.assertEqual((check.cookie, check.marker_offset, check.marker, check.end_offset,
                          check.end_marker, check.seeds),
                         (b'TPTP', 0x5F, b'WLWL', 4, b'DKDK', (0x21, 0x43)))

    def test_each_marker_is_read_through_the_base_selector_at_its_offset(self):
        # Offset into 0x0D2, then the selector: 0 for the cookie, 0x5F for the marker, 4 for the end.
        self.assertEqual(window(self.code, 0x17022, 3), ['MOVLB 0x0', 'CLRF 0xd2', 'CALL 0x191c2'])
        self.assertEqual(window(self.code, 0x17054, 4), ['MOVLB 0x0', 'MOVLW 0x5f', 'MOVWF 0xd2', 'CALL 0x191c2'])
        self.assertEqual(window(self.code, 0x17088, 5),
                         ['MOVLB 0x0', 'MOVLW 0x04', 'MOVWF 0xd2', 'CALL 0x191c2', 'CALL 0x19062'])

    def test_the_word_count_is_end_minus_two_minus_base_halved(self):
        # end - 2, then the base read through the selector with offset 0 subtracted, then one right
        # shift through carry over the 24 bit result.
        self.assertEqual(window(self.code, 0x1711C, 7),
                         ['MOVLW 0x02', 'MOVLB 0x2', 'SUBWF 0xc9', 'MOVLW 0x00', 'MOVLB 0x2', 'SUBWFB 0xca',
                          'MOVLW 0x00'])
        self.assertEqual(window(self.code, 0x1712E, 3), ['MOVLB 0x0', 'CLRF 0xd2', 'CALL 0x191c2'])
        self.assertEqual(window(self.code, 0x17150, 4), ['BCF 0xfd8,0', 'RRCF 0xcb', 'RRCF 0xca', 'RRCF 0xc9'])

    def test_even_bytes_go_to_the_first_seed_and_odd_to_the_second(self):
        self.assertEqual(window(self.code, 0x17174, 8),
                         ['TBLRD*+', 'MOVF 0xff5,W', 'MOVLB 0x2', 'XORWF 0xc5', 'TBLRD*+', 'MOVF 0xff5,W',
                          'MOVLB 0x2', 'XORWF 0xc6'])

    def test_the_built_in_check_sets_bit_1_and_the_users_bit_2_or_the_checksum_failure_byte(self):
        self.assertEqual(window(self.code, 0x171FC, 3), ['MOVLB 0x0', 'BTFSC 0x86,3', 'BRA 0x17222'])
        self.assertEqual(window(self.code, 0x17216, 4), ['MOVLB 0x0', 'BCF 0x86,1', 'BRA 0x17220', 'MOVLB 0x0'])
        self.assertEqual(window(self.code, 0x1721E, 1), ['BSF 0x86,1'])
        self.assertEqual(window(self.code, 0x17236, 8),
                         ['MOVLB 0x0', 'BCF 0x86,2', 'MOVLB 0x2', 'MOVLW 0x01', 'MOVWF 0xc3', 'BRA 0x17246',
                          'MOVLB 0x0', 'BSF 0x86,2'])
        # 0x2C3 is cleared on entry and set nowhere else in the check.
        self.assertEqual(window(self.code, CHECK, 2), ['MOVLB 0x2', 'CLRF 0xc3'])
        sets = [a for a, ins in listing(self.code, CHECK, CHECK_END)
                if text(ins) in ('MOVWF 0xc3', 'SETF 0xc3', 'BSF 0xc3,0', 'INCF 0xc3')]
        self.assertEqual(sets, [0x1723E])

    def test_a_marker_failure_shows_message_0x00_and_a_checksum_failure_0x1A_and_only_for_the_user(self):
        self.assertEqual(window(self.code, 0x17246, 16),
                         ['MOVLB 0x0', 'BTFSS 0x86,3', 'BRA 0x172a8', 'MOVLB 0x0', 'BTFSC 0x86,2', 'BRA 0x17270',
                          'MOVLB 0x2', 'MOVF 0xc3,W', 'BZ 0x17266', 'MOVLW 0x1a', 'MOVLB 0x1', 'MOVWF 0xf4',
                          'CLRF 0xf5', 'CALL 0x16a18', 'BRA 0x17270', 'MOVLB 0x1'])
        self.assertEqual(window(self.code, 0x17268, 3), ['CLRF 0xf4', 'CLRF 0xf5', 'CALL 0x16a18'])
        # Each marker failure branches to that verdict with nothing between.
        for at in (0x17052, 0x17086, 0x170BE):
            self.assertEqual(window(self.code, at, 1), ['BRA 0x17246'])

    def test_when_only_the_built_in_passed_the_tail_clears_bit_3(self):
        self.assertEqual(window(self.code, 0x17284, 5),
                         ['MOVLB 0x0', 'BTFSC 0x86,2', 'BRA 0x1728e', 'MOVLB 0x0', 'BCF 0x86,3'])


class TheCorpusPassesTheCheckAsRead(unittest.TestCase):
    def setUp(self):
        self.code = application()
        self.check = CheckAsRead(self.code)
        self.payloads = [ezfile.parse_ezhex(blob, name).payload
                         for name, blob in zip(CALIBRATION, by_name(*CALIBRATION))]

    def test_sixteen_distinct_containers_of_four_models_and_every_one_passes(self):
        self.assertEqual(len({hashlib.sha256(p).digest() for p in self.payloads}), 16)
        # The skin, the third byte of the architecture record: ten 880s, four 885s (one remote's
        # configuration read four times), an 880 Pro and a 720.
        skins = {}
        for payload in self.payloads:
            record = int.from_bytes(payload[0x10:0x13], 'little') - USER_BASE
            skins[payload[record + 2]] = skins.get(payload[record + 2], 0) + 1
        self.assertEqual(skins, {0x0F: 10, 0x11: 4, 0x27: 1, 0x2C: 1})
        verdicts = []
        for name, payload in zip(CALIBRATION, self.payloads):
            with self.subTest(name):
                verdict, end = self.check(Flash().place(USER_BASE, payload), USER_BASE)
                verdicts.append(verdict)
                # Two independent routes to the same bytes: the file's length gives the end address,
                # and the library's checksum slices from that length rather than from the header.
                self.assertEqual(len(payload), end + 4 - USER_BASE)
                self.assertEqual(gspm.trailer_checksum(payload),
                                 int.from_bytes(payload[len(payload) - 6:len(payload) - 4], 'little'))
        self.assertEqual(verdicts, ['pass'] * 16)

    def test_every_one_states_21_pointers_and_a_zero_top_byte(self):
        for name, payload in zip(CALIBRATION, self.payloads):
            with self.subTest(name):
                self.assertEqual((payload[8], payload[9], payload[7]), (0x00, 0x15, 0x00))

    def test_the_built_in_configurations_pass_in_every_application_image(self):
        lab.require('arch8_code_880')
        images = {'885': self.code, '880': lab.load('arch8_code_880')}
        images.update(zip(OTHER_APPLICATIONS, by_name(*OTHER_APPLICATIONS.values())))
        ends = {}
        for model, image in images.items():
            with self.subTest(model):
                verdict, ends[model] = self.check(Flash().place(BASE, image), BUILT_IN_BASE)
                self.assertEqual(verdict, 'pass')
        self.assertEqual(ends, {'885': 0x01FB85, '880': 0x01FB85, '880 Pro': 0x01FB85, 'second 880': 0x01FB85,
                                '720': 0x01FADB})

    def control(self, offset=None, xor=0, edit=None, restate=False):
        payload = bytearray(self.payloads[CALIBRATION.index('H885-LivingRoom.EZHex')])
        if offset is not None:
            payload[offset] ^= xor
        if edit:
            edit(payload)
        if restate:
            word = gspm.trailer_checksum(bytes(payload))
            payload[len(payload) - 6:len(payload) - 4] = word.to_bytes(2, 'little')
        return self.check(Flash().place(USER_BASE, payload), USER_BASE)[0]

    def test_the_controls_fail_where_the_check_reads(self):
        end = 0x0A1600 - USER_BASE

        def move_end(p):
            p[4:7] = (0x0A1600 + 2).to_bytes(3, 'little')
        self.assertEqual(self.control(), 'pass')
        self.assertEqual(self.control(0x1000, 0x01), 'checksum')
        self.assertEqual(self.control(1, 0x01), 'cookie')
        self.assertEqual(self.control(0x60, 0x01), 'marker')
        self.assertEqual(self.control(end + 2, 0x01), 'end marker')
        self.assertEqual(self.control(end - 2, 0x01), 'checksum')
        self.assertEqual(self.control(edit=move_end), 'end marker')

    def test_and_pass_where_it_does_not(self):
        def transpose(p):
            a, b = bytes(p[0x2000:0x2002]), bytes(p[0x2002:0x2004])
            self.assertNotEqual(a, b)
            p[0x2000:0x2002], p[0x2002:0x2004] = b, a
        self.assertEqual(self.control(0x09, 0x15 ^ 0x14, restate=True), 'pass')
        self.assertEqual(self.control(0x07, 0x01, restate=True), 'pass')
        # Raw slot 1, the architecture record: its pointer is the u24 after the spare byte at 0x0F, an
        # absolute address, and the record opens `08 08 11 0d` on an 885.
        payload = self.payloads[CALIBRATION.index('H885-LivingRoom.EZHex')]
        record = int.from_bytes(payload[0x10:0x13], 'little') - USER_BASE
        self.assertEqual(payload[record:record + 4], bytes([0x08, 0x08, 0x11, 0x0D]))
        self.assertEqual(self.control(record, 0x01, restate=True), 'pass')
        self.assertEqual(self.control(edit=transpose), 'pass')


if __name__ == '__main__':
    unittest.main()
