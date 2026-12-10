"""
The flash write's data path against the library's write chunker.

A data packet that declares a length of zero would make the Harmony One's staging copy loop run 256
times over the command state, so the library must never send one. The firmware half is read in the
Harmony One's 3.4 application; the library half is `writeChunkLengths` in `packages/usb/src/writes.ts`.
"""
import os
import unittest

import lab
from harmony.pic18 import isa


class TestTheFlashWriteDataPath(unittest.TestCase):
    """
    How the bytes of a write reach storage on the Harmony One, and the one shape of it a
    host could turn into a runaway, which the library's chunker is held to avoid.
    """

    ARCH12 = ('one34_code', 0x20000)

    def at(self, image, addr):
        name, base = image
        return isa.decode(lab.load(name), addr - base, base)

    def instructions(self, image, start, end):
        """Every instruction in a half open address range, stepping by real width."""
        name, base = image
        code = lab.load(name)
        out, addr = [], start
        while addr < end:
            instr = isa.decode(code, addr - base, base)
            out.append(instr)
            addr += 4 if instr.is_two_word else 2
        return out

    def test_a_zero_length_data_packet_would_scribble_over_the_command_state(self):
        """
        A hazard of the same family as an odd internal read count that never terminates, found by a
        blind second reading of the write path and verified here.

        The staging copy loop is entered **without testing its count**. It copies a byte, advances
        the pointer, clears the watchdog, and only then decrements and tests. So a declared length of
        zero decrements to `0xFF` and the loop runs 256 times from the staging buffer at `0x01A5`,
        covering the command state variable at `0x284`, the destination selector at `0x28B` and the
        pending flag and length at `0x28D` and `0x28E`.

        `CLRWDT` inside the body is why the watchdog does not end it, which is the same mechanism as
        the odd count runaway. What this asserts is the **shape that makes it possible**: the
        decrement and the test sit after the store, not before it.
        """
        lab.require(self.ARCH12[0])
        # The loop's own tail: decrement, then test, then branch back to the body's first instruction.
        self.assertEqual(self.at(self.ARCH12, 0x26798).mnemonic, 'DECF')
        self.assertEqual(self.at(self.ARCH12, 0x2679E).mnemonic, 'SUBLW')
        back = self.at(self.ARCH12, 0x267A0)
        self.assertEqual(back.mnemonic, 'BNC', 'loops while the count is above zero')
        self.assertEqual(back.fields['target'], 0x26774,
                         'and it branches to the body, so the body runs before any test')

        # The watchdog clear inside the body, which is why an unbounded run is not stopped.
        self.assertEqual(self.at(self.ARCH12, 0x26794).mnemonic, 'CLRWDT')

        # **The control: nothing between the entry and the store tests the count.** If a pre-test
        # were added upstream this fails, which is the direction that would make the hazard go away.
        before = [i.mnemonic for i in self.instructions(self.ARCH12, 0x26774, 0x26790)]
        self.assertNotIn('BZ', before, 'no zero test before the first byte is stored')
        self.assertNotIn('BNZ', before)

    def test_our_own_chunker_can_never_declare_a_zero_length_packet(self):
        """The other half of the hazard above: that this repository cannot trigger it.

        `writeChunkLengths` refuses a total at or below zero and pushes a remainder only when one is
        left, so no chunk is ever zero. That was true before the hazard was known, by construction
        rather than by a rule, and this is the rule. Asserted against the TypeScript source because
        the chunker lives there and there is deliberately no second copy of it here.
        """
        here = os.path.dirname(os.path.abspath(__file__))
        source = os.path.join(here, '..', '..', 'packages', 'usb', 'src', 'writes.ts')
        with open(source, encoding='utf-8') as handle:
            body = handle.read()
        self.assertIn('total <= 0', body, 'a non positive total is refused outright')
        self.assertIn('if (left > 0)', body, 'a remainder is only pushed when there is one')


if __name__ == '__main__':
    unittest.main()
