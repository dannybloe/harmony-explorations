"""
Logitech's own protocol template for the Harmony One, against the command number in the USB package.

The mirrored desktop client carries a per skin directory of XML files that **state** the USB protocol.
`packages/usb` was derived from the firmware, so the template is an independent statement of the same
thing: the read command in `packages/usb/src/protocol.ts` has to be the one the template sends. The
templates are client sourced; nothing here adopts a number from them.
"""
import re
import unittest

import lab


#: The Harmony One's template, which states the read command `packages/usb` derived from the firmware.
ONE_TEMPLATE = (54, 'identifyremote.xml')


class TheVendorStatesTheProtocolWeDerived(unittest.TestCase):
    """The read command of our USB protocol, stated by Logitech for the Harmony One."""

    def setUp(self):
        lab.require_templates(ONE_TEMPLATE)
        self.text = lab.template(*ONE_TEMPLATE)

    def _command(self, cid):
        m = re.search(r'<commandbuilder id="%s".*?</commandbuilder>' % cid, self.text, re.S)
        self.assertIsNotNone(m, 'no command %r in the template' % cid)
        return m.group(0)

    def test_the_command_number_equals_the_one_packages_usb_derived(self):
        """Reads the number out of the TypeScript rather than restating it, so the two cannot drift."""
        with open('packages/usb/src/protocol.ts', encoding='utf-8') as fh:
            src = fh.read()
        m = re.search(r'export const READ_FLASH = (0x[0-9a-fA-F]+);', src)
        self.assertIsNotNone(m, 'READ_FLASH is no longer declared where this test looks')
        self.assertEqual(int(m.group(1), 16), 0x50)
        self.assertIn('<byte>0x%02X</byte>' % int(m.group(1), 16), self._command('read_guid'))


if __name__ == '__main__':
    unittest.main()
