"""The codec's action queue size, held to the Harmony 525's own action ring.

`ACTION_QUEUE_BYTES` in `packages/config/src/container/queue.ts` is what the queue rail that refuses an
oversized sequence counts against. On the Harmony 525 the ring it models is bounded by three routines in the
application image, `h525_code`: an underflow check against the ring's base, an overflow check against its end,
and two wrap sites that add or subtract the span. Those are read here, and the codec's constant has to equal the
span they close on, so either side moving fails a test rather than diverging in silence.

The status screens this file was first written for are no longer asserted here: what a firmware image holds is
recorded in the reference, and only the tie between a number in the code and its source stays a test.
"""
import pathlib
import re
import unittest

import lab

from harmony.pic18 import isa


def _instructions(name, base):
    code = lab.load(name)
    out, off = [], 0
    while off + 2 <= len(code):
        instr = isa.decode(code, off, base)
        out.append((base + off, instr))
        off += 2 * instr.words
    return out


#: The action ring on arch 9, section 254, and the three routines that between them bound it.
H525_RING_BASE, H525_RING_END, H525_RING_BYTES = 0x0346, 0x03BE, 0x78
H525_INSTRUCTION_LENGTH = 3
#: The underflow bound compares the pointer against the base; the overflow one against the end.
H525_UNDERFLOW_CHECK, H525_OVERFLOW_CHECK = 0x02524, 0x02562
H525_WRAPS_UP, H525_WRAPS_DOWN = 0x0201C, 0x01F18


class TheHarmony525ActionRingClosesOnItself(unittest.TestCase):
    """Section 254. Three constants off three routines, and each is a bound only if the others are.

    The point of asserting the closure rather than the values is that a single wrong constant would
    still look like a plausible ring. Here the base plus the wrap has to equal the end, and the two
    bound checks have to compare against different ends in opposite directions.
    """

    def test_the_base_plus_the_wrap_is_the_end(self):
        self.assertEqual(H525_RING_BASE + H525_RING_BYTES, H525_RING_END)

    def test_the_ring_holds_forty_three_byte_instructions(self):
        self.assertEqual(H525_RING_BYTES % H525_INSTRUCTION_LENGTH, 0)
        self.assertEqual(H525_RING_BYTES // H525_INSTRUCTION_LENGTH, 40)

    def test_the_span_equals_the_codecs_own_queue_constant(self):
        """Arch 9's ring and arch 12's are the same size, reached with nothing in common.

        Section 34 derived `0x78` on the Harmony One from the queue's own writer. This one falls out
        of a base address, an end address and two wrap sites on a Harmony 525. The equality is worth
        an assertion rather than a sentence, because the queue rail that refuses an oversized
        sequence rests on the number, and either side moving should be a failure rather than a
        silent divergence. Read out of the TypeScript source, since that is where the codec's copy
        lives and a second Python copy is exactly what this repository forbids.
        """
        source = pathlib.Path(__file__).resolve().parent.parent.parent / 'packages/config/src/container/queue.ts'
        stated = re.search(r'ACTION_QUEUE_BYTES\s*=\s*(0x[0-9a-fA-F]+|\d+)', source.read_text())
        self.assertIsNotNone(stated, 'the codec still exports ACTION_QUEUE_BYTES')
        self.assertEqual(int(stated.group(1), 0), H525_RING_BYTES)

    def test_the_underflow_check_compares_the_pointer_against_the_base(self):
        lab.require('h525_code')
        instrs = dict(_instructions('h525_code', 0x0))
        self.assertEqual(instrs[H525_UNDERFLOW_CHECK + 4].fields['k'], H525_RING_BASE & 0xFF)
        self.assertEqual(instrs[H525_UNDERFLOW_CHECK + 8].fields['k'], H525_RING_BASE >> 8)
        # And the site that fires on it adds the whole span back.
        self.assertEqual(instrs[H525_WRAPS_UP].fields['k'], H525_RING_BYTES)
        self.assertEqual(instrs[H525_WRAPS_UP + 2].mnemonic, 'ADDWF')

    def test_the_overflow_check_compares_against_the_other_end_and_subtracts(self):
        """Opposite direction, different constant, and neither routine names the other's."""
        lab.require('h525_code')
        instrs = dict(_instructions('h525_code', 0x0))
        self.assertEqual(instrs[H525_OVERFLOW_CHECK + 4].fields['k'], H525_RING_END & 0xFF)
        self.assertEqual(instrs[H525_OVERFLOW_CHECK + 8].fields['k'], H525_RING_END >> 8)
        self.assertEqual(instrs[H525_WRAPS_DOWN].fields['k'], H525_RING_BYTES)
        self.assertEqual(instrs[H525_WRAPS_DOWN + 2].mnemonic, 'SUBWF')


if __name__ == '__main__':
    unittest.main()
