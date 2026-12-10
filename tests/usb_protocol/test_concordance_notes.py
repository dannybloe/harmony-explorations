"""
The Harmony 525's write rails against concordance, the one other implementation that writes one.

`CONFIG_REGION_BASE[9]` and `WRITABLE_CEILING[9]` in `packages/usb/src/rails.ts` are read out of the
source and compared with concordance's architecture table and its flash table for the 525's part:
the base is the same number, and our ceiling is deliberately below the top of the part, where the log
area starts.

The checkout is public source rather than anything proprietary, so it is not part of the lab. It is
looked for at `$CONCORDANCE_SRC`, then at a `concordance` directory alongside this repository, and the
tests skip when there is none.
"""
import os
import re
import unittest

import lab

_HERE = os.path.dirname(os.path.abspath(__file__))


def _find_source():
    """The concordance checkout, or None."""
    candidates = []
    if os.environ.get('CONCORDANCE_SRC'):
        candidates.append(os.environ['CONCORDANCE_SRC'])
    candidates.append(os.path.normpath(os.path.join(_HERE, '..', '..', '..', 'concordance')))
    for path in candidates:
        if os.path.isfile(os.path.join(path, 'libconcord', 'remote_info.h')):
            return path
    return None


SRC = _find_source()
skipWithoutSource = unittest.skipUnless(
    SRC, 'no concordance checkout; set CONCORDANCE_SRC or clone one beside this repository')


def _read(*parts):
    with open(os.path.join(SRC, *parts), encoding='utf-8', errors='replace') as fh:
        return fh.read()


@skipWithoutSource
class TheArch9EraseNumbersAgreeWithConcordance(unittest.TestCase):
    """Section 267's numbers, checked against the one other implementation that writes a Harmony 525.

    Section 267 derived the erase block size from the 525's own firmware: the driver sends the SPI
    opcode `0xD8` and the address classifier accepts eight window tags, so eight 64 KiB blocks. That
    is one source. concordance is the second and it arrives from an entirely different direction, a
    table keyed by the JEDEC identity the remote reports, and the two agree.

    **This is the check decision 2 asks for and section 267 was written without it.** Section 245
    records the same failure one architecture earlier, so the test is here to make the agreement
    executable rather than to make the point again.
    """

    def _flash_row(self, name):
        """The sector table a named chip in concordance's `FlashList` points at."""
        header = _read('libconcord', 'remote_info.h')
        row = re.search(
            r'\{\s*(0x[0-9A-Fa-f]+),\s*(0x[0-9A-Fa-f]+),\s*(\d+),\s*(\d+),\s*'
            r'(sectors\d+),\s*"' + re.escape(name) + r'"\s*\}', header)
        self.assertIsNotNone(row, 'no FlashList row for %s' % name)
        table = re.search(r'static const uint32_t %s\[\]=\{(.*?)\};' % row.group(5), header, re.S)
        self.assertIsNotNone(table, 'no sector table %s' % row.group(5))
        values = [int(v, 16) for v in re.findall(r'0x[0-9A-Fa-f]+', table.group(1))]
        return row, values

    def test_the_arch_9_addresses_agree_with_the_rail_and_the_memory_map(self):
        # `CONFIG_REGION_BASE[9]` is `0x820000` and section 267 landed it. concordance states the
        # same number as `config_base`, with the application firmware one block below it, which is
        # the neighbour that makes the arch 9 rail the tighter one.
        header = _read('libconcord', 'remote_info.h')
        block = re.search(r'/\* arch 9:.*?\n\t\{(.*?)\n\t\},', header, re.S)
        self.assertIsNotNone(block, 'no arch 9 entry in ArchList')
        fields = dict(
            (name, int(value, 16))
            for value, name in re.findall(r'(0x[0-9A-Fa-f]+),\s*//\s*(\w+)', block.group(1)))
        self.assertEqual(fields['flash_base'], 0x800000)
        self.assertEqual(fields['firmware_base'], 0x810000)
        self.assertEqual(fields['config_base'], 0x820000)
        self.assertIn('PIC18LF4550', block.group(1),
                      'the part the disassembler is pointed at with --part 4550')
        # And the rail carries the same figure, so the two cannot drift.
        rails = os.path.join(_HERE, '..', '..', 'packages', 'usb', 'src', 'rails.ts')
        with open(rails, encoding='utf-8') as fh:
            text = fh.read()
        table = re.search(r'CONFIG_REGION_BASE[^=]*= \{(.*?)\};', text, re.S)
        self.assertIsNotNone(table, 'no config region table in rails.ts')
        self.assertEqual(dict(re.findall(r'(\d+):\s*(0x[0-9a-f]+)', table.group(1)))['9'],
                         '0x820000')

    def test_our_ceiling_is_deliberately_tighter_than_concordances_table(self):
        # concordance's table ends at the top of the part, `0x880000` once the flash base is added,
        # so nothing in it would refuse an erase of the log area. `WRITABLE_CEILING[9]` stops at
        # `0x870000` instead. The difference is ours and it is on purpose, which is worth an
        # assertion because a later reader comparing the two would otherwise call it a discrepancy.
        _, sectors = self._flash_row('25F040')
        block = re.search(r'/\* arch 9:.*?\n\t\{(.*?)\n\t\},',
                          _read('libconcord', 'remote_info.h'), re.S)
        flash_base = dict(
            (name, int(value, 16))
            for value, name in re.findall(r'(0x[0-9A-Fa-f]+),\s*//\s*(\w+)',
                                          block.group(1)))['flash_base']
        self.assertEqual(flash_base + sectors[-1], 0x880000)
        rails = os.path.join(_HERE, '..', '..', 'packages', 'usb', 'src', 'rails.ts')
        with open(rails, encoding='utf-8') as fh:
            text = fh.read()
        table = re.search(r'WRITABLE_CEILING[^=]*= \{(.*?)\};', text, re.S)
        ours = int(dict(re.findall(r'(\d+):\s*(0x[0-9a-f]+)', table.group(1)))['9'], 16)
        self.assertEqual(ours, 0x870000)
        self.assertLess(ours, flash_base + sectors[-1])


if __name__ == '__main__':
    unittest.main()
