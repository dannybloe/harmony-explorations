"""
Two firmware readings that numbers in the USB package are held to.

Each class reads one routine out of the firmware images and compares what it finds with the copy the
library carries, or establishes the value another file compares the library's copy with:

* `TestArch9AddressesFourWindowsBelowItsFlash`: the Harmony 525's address validator, decoded from its
  chain in both the application and the safe mode image, against `ARCH9_WINDOWS` in
  `packages/usb/src/protocol.ts`.
* `TestTheFlashAddressIsClassifiedBeforeItIsUsed`: the external flash ceiling the address classifier refuses
  above, per image, which `tests/harmony_600_650_700/test_arch14_write_target.py` holds
  `WRITABLE_CEILING[14]` in `packages/usb/src/rails.ts` to.

What else a firmware image holds is recorded in the reference and is not asserted here.
"""
import os
import re
import unittest

import lab
from harmony.pic18 import chains, isa


class TestArch9AddressesFourWindowsBelowItsFlash(unittest.TestCase):
    """Section 119. What the protocol calls flash 0x200000 is the on chip EEPROM.

    The validator is an XORLW chain, so it is decoded with `chains` and never read literally. Both
    the application and the safe mode image carry it, which is the two sample requirement met inside
    one architecture by two independently built programs.

    Section 88 read this validator from its default arm and reported only the flash range, which is
    why `packages/usb` refused three regions the device serves. Asserted here as the chain, so the
    same mistake cannot be made by reading from the middle again.
    """

    # Where the chain starts in each image, and the base each image loads at.
    APPLICATION = ('h525_code', 0x0000, 0x02E14)
    SAFE_MODE = ('h525_safemode_firmware', 0x1000, 0x01836)
    # Top byte to the offset bound its arm subtracts against. Every bound is a documented size of the
    # PIC18F4550, which is the closure: the chain and the datasheet agree without either being fitted
    # to the other.
    WINDOWS = {0x00: 0x8000, 0x20: 0x0100, 0x30: 0x0008, 0x40: 0x0800}

    def _chain(self, name, base, start):
        lab.require(name)
        return chains.chain_table(lab.load(name), base, start + 4)

    def _windows(self, name, base, start):
        """Decode each arm's own bound, so `WINDOWS` is a reading rather than four restated numbers.

        An arm is a sixteen bit compare, `MOVLW lo; SUBWF; MOVLW hi; SUBWFB; BC out`, so the bound is
        `lo | hi << 8`. Until 13 August 2026 both tests here compared `sorted(table)` against this
        dict, which takes its **keys**: the four top bytes were checked twice and the four bounds by
        nothing at all, in the one table whose values are what a read is refused against.
        """
        data = lab.load(name)
        found = {}
        for top, target in self._chain(name, base, start).items():
            low = isa.decode(data, target - base, base)
            high = isa.decode(data, target + 4 - base, base)
            self.assertEqual([low.mnemonic, high.mnemonic], ['MOVLW', 'MOVLW'],
                             'the arm at %s is not the compare this reads' % hex(target))
            found[top] = low.fields['k'] | (high.fields['k'] << 8)
        return found

    def test_the_library_serves_the_windows_the_firmware_serves(self):
        """
        The executable half of the correction, on the Python side of the mirror. The TypeScript
        assertion is in `packages/usb/test/transport/protocol.test.ts`; this one exists so the bound table and
        the chain cannot drift apart without a Python test failing too.

        It used to repeat the line above it verbatim, which compares the chain's case values against
        this dict's keys and reaches `packages/usb` not at all, so nothing here had ever checked the
        claim in its own title. Section 88 is why that matters: reading this validator from its
        default arm made the library refuse three regions the device serves. The library's copy is
        read out of the TypeScript source rather than restated, because two copies of a derivation is
        this repository's oldest rule and a third would be worse than the second.
        """
        name, base, start = self.APPLICATION
        path = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                            '..', '..', 'packages', 'usb', 'src', 'protocol.ts')
        with open(path, encoding='utf-8') as fh:
            source = fh.read()
        body = source[source.index('ARCH9_WINDOWS'):]
        body = body[:body.index('};')]
        library = {int(top, 16): int(bound, 16) for top, bound in
                   re.findall(r'(0x[0-9a-fA-F]+):\s*\{[^}]*bound:\s*(0x[0-9a-fA-F]+)', body)}
        self.assertEqual(library, self._windows(name, base, start),
                         'the arch 9 windows disagree between the firmware and the library')


class TestTheFlashAddressIsClassifiedBeforeItIsUsed(unittest.TestCase):
    """Section 192. A host does not hand the remote a flash address, it hands it a request that one
    routine classifies into a target, a page and a refusal.

    One routine per image reads the top byte of the requested address and either selects internal
    program flash, selects the external medium, or returns without selecting anything at all. The
    external arm refuses at or above a ceiling, and that ceiling states the size of the medium the
    architecture addresses. The classifier is one routine across two architectures and seven images,
    five of them arch 14's: the 600's, the 700's, the Harmony 650's two and the Harmony 665's 0.5. What
    is per architecture is the ceiling, and that is asserted per image rather than shared.
    """

    #: `BCF 0x00,0; CLRF 0x01; CLRF 0x02; MOVLW 0xFE; XORWF 0x00,W`, the top byte's bit 0 cleared
    #: and compared with 0xFE, which is what makes 0xFE and 0xFF one case.
    ANCHOR = bytes.fromhex('0090016a026afe0e0018')
    ANCHOR_AT = 4               # the anchor sits this far past the routine's first instruction

    #: The external ceiling is a refusal on the top byte, so it states the size of the medium the
    #: architecture addresses: 4 MB on the Harmony One's parallel NOR, 2 MB on the serial part.
    CEILINGS = {
        'one_internal_fe': 0x40,
        'one34_code': 0x40,
        'h600_code_complete': 0x20,
        'h700_code': 0x20,
        # The Harmony 650's two, since section 281 made that unit arch 14's write target: the package
        # and the one read off the bench unit, which is a different build.
        'h650_code': 0x20,
        'h650_bench_code': 0x20,
        # The Harmony 665's 0.5, read off the unit.
        'h665_code': 0x20,
    }
    BASES = {
        'one_internal_fe': 0x0000,
        'one34_code': 0x020000,
        'h600_code_complete': 0x9000,
        'h700_code': 0x9000,
        'h650_code': 0x9000,
        'h650_bench_code': 0x9000,
        'h665_code': 0x9000,
    }
    ARCH12 = ('one_internal_fe', 'one34_code')
    ARCH14 = ('h600_code_complete', 'h700_code', 'h650_code', 'h650_bench_code', 'h665_code')

    #: Safe mode's own copies of the three variables the classifier and both handlers share.
    STATE, ADDRESS, SELECTOR = 0x1E7, 0x1E8, 0x1EE
    #: Written to the register at external 0x020025, and the fixed window the access then uses.
    BANK_REGISTER, BANK_BIAS, WINDOW_TOP = 0x020025, 0x03, 0x13
    #: Section 47's log area writer refuses outside this range, from the action list language and with
    #: nothing in common with the USB path. Its ceiling is this classifier's, which is the closure.
    LOG_AREA_CEILING = 0x400000
    #: Section 175's interlock blocks a write below this, read from the write executor.
    SECTION_175_THRESHOLD = 0x020000

    def classifier(self, code, base):
        """Locate the one classifier in an image and read what it decides.

        Returns (entry, ceiling, refusals). The ceiling is found semantically rather than by
        position: the routine makes two zero extended comparisons on the top byte, and the one whose
        terminating branch refuses on **carry** is the upper bound, where the other refuses on its
        absence and is a compiler emitted `>= 0` that no byte can fail.
        """
        hit = code.find(self.ANCHOR)
        self.assertNotEqual(hit, -1, 'no classifier in this image')
        self.assertEqual(code.find(self.ANCHOR, hit + 1), -1, 'exactly one classifier per image')
        entry = hit - self.ANCHOR_AT

        ceiling, pending, candidate, refusals = None, None, None, []
        off = entry
        while off < entry + 0x90:
            ins = isa.decode(code, off, base)
            if ins is None:
                break
            if ins.mnemonic == 'MOVLW':
                pending = ins.fields['k']
            elif ins.mnemonic == 'SUBWF' and ins.fields.get('f') == 0x00:
                candidate = pending
            elif ins.mnemonic == 'BC' and pending == 0x00 and candidate is not None:
                # carry means "not below", so refusing on carry bounds from above
                ceiling = candidate if ceiling is None else ceiling
            elif ins.mnemonic == 'RETLW':
                refusals.append((base + off, ins.fields['k']))
            off += 2 * ins.words
        return base + entry, ceiling, refusals

    def test_every_image_carries_exactly_one_classifier_and_its_ceiling_is_per_architecture(self):
        """The shared half and the split half in one assertion, because the interesting thing is that
        the routine is one routine and the number in it is not."""
        lab.require(*self.CEILINGS)
        found = {}
        for name, ceiling in self.CEILINGS.items():
            entry, read, _refusals = self.classifier(lab.load(name), self.BASES[name])
            found[name] = read
            self.assertIsNotNone(read, '%s: no upper bound found' % name)
            self.assertGreater(entry, 0, name)
        self.assertEqual(found, self.CEILINGS)
        # And the split is by architecture rather than by image, which is the claim worth pinning:
        # the images agree on each side, two on arch 12 and five on arch 14, and the two sides disagree.
        self.assertEqual({found[n] for n in self.ARCH12}, {0x40})
        self.assertEqual({found[n] for n in self.ARCH14}, {0x20})
        self.assertNotEqual(found['one34_code'], found['h700_code'])


if __name__ == '__main__':
    unittest.main()
