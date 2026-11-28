"""
Regression tests for the memory maps.

The memory maps restate figures that were established elsewhere, which makes them the documents most
likely to rot: nothing in them is derived, so nothing in them fails when the underlying measurement is
corrected. These tests take the figures back to the images and, for the addresses no lab image covers, at
least check that the document still says what the rest of the suite believes.

**Where the maps live since plan 009's step 3.2.** The shared document, `docs/memory-map.md`, went three
ways: its addressing rules to `reference/usb-protocol/commands.md`, its comparison of the two execution
models to `reference/architectures/README.md`, and the rest was dropped as a restatement. The Harmony
One's map, `docs/memory-map-one.md`, became `reference/architectures/harmony-one/memory.md`, with what
was about our own units moved to `docs/test-notes/harmony-one.md`. The tests read those homes now.

Only the `0xFE` internal pages appear here. The `0xFF` pages hold each unit's identity block, so
they are deliberately absent from `tests/lab.py` and their rows in the maps are not executable.
"""
import os
import glob
import re
import unittest

import lab
from harmony import ezfile, firmware, gspm
from harmony.pic18 import isa, loadaddr

_ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
_DOCS = os.path.join(_ROOT, 'docs')

#: The homes of the shared map and of the Harmony One's, plan 009's step 3.2.
_ARCHITECTURES = 'reference/architectures/README.md'
_ADDRESSING = 'reference/usb-protocol/commands.md'
_ONE = 'reference/architectures/harmony-one/memory.md'

#: Every page that carries a memory map, as paths from the repository root. **Globbed rather than
#: listed**, because it was listed and `docs/memory-map-525.md` was never added: the arch 9 map had not
#: been seen by the identity byte guard below at all, from the day it was written. A publication check
#: that has to be extended by hand is a publication check that covers whatever somebody remembered. The
#: globs are the maps' homes since step 3.2: the comparison of architectures, each architecture's and
#: each model's memory page, and the test notes, where what was about our own units went. The old
#: `docs/memory-map-*.md` stays in the glob while any of them is still there.
_MAP_GLOBS = (
    _ARCHITECTURES,
    'reference/architectures/*/memory.md',
    'reference/remotes/*/memory.md',
    'docs/test-notes/*.md',
    'docs/memory-map-*.md',
)
_MAPS = tuple(sorted({os.path.relpath(p, _ROOT).replace(os.sep, '/')
                      for pattern in _MAP_GLOBS for p in glob.glob(os.path.join(_ROOT, pattern))}))

#: Where the Harmony 525's memory map went when plan 009's step 3.2 removed it: the long form into its
#: architecture folder, the predictions and the bench unit's record into `docs/`. **Listed rather than
#: globbed**, and that is not the mistake the comment above records: these are the exact files the map's
#: text landed in, so the byte runs it published travelled with it and the identity guard below keeps
#: reading them. Paths are from the repository root, like the maps, and the ones the globs above already
#: reach are counted once. The folder's `misc.md` took none of the
#: map's text and lists skin numbers, which read as a byte run, so it is not one of them.
_MOVED_FROM_MAPS = (
    'docs/predictions/harmony-525.md',
    'docs/test-notes/harmony-525.md',
) + tuple('reference/architectures/harmony-5xx/%s.md' % name
          for name in ('README', 'firmware', 'memory', 'usb'))


# concordance's own architecture table, read out of the sibling checkout. Imported rather than
# reparsed, since `test_concordance_notes.py` already has the reader and two copies of a derivation
# is this repository's oldest rule.
def _concordance_config_base(architecture):
    """`config_base` for an architecture, or None when the checkout is not beside this one."""
    try:
        from usb_protocol import test_concordance_notes
        # No checkout found: `_read` would join onto None and raise a TypeError, which this function
        # did not catch, so both tests calling it errored instead of skipping. Seen in a git worktree,
        # where the sibling `concordance` is not beside the checkout.
        if test_concordance_notes.SRC is None:
            return None
        return test_concordance_notes._arch_table()[architecture]['config_base']
    except (ImportError, OSError, KeyError):
        return None


def _doc(name):
    with open(os.path.join(_DOCS, name), encoding='utf-8') as fh:
        return fh.read()


#: Where the Harmony 600's and 700's memory maps went, plan 009 step 3.2: the architecture's rows to its
#: folder, each model's own rows to its folder, and what is one unit's to the test notes. The figures
#: these tests pin did not change; only the page that states them did.
_A14 = 'reference/architectures/harmony-600-650-700/memory.md'
_R600 = 'reference/remotes/harmony-600/memory.md'
_R700 = 'reference/remotes/harmony-700/memory.md'
_TN600 = 'docs/test-notes/harmony-600.md'
_TN700 = 'docs/test-notes/harmony-700.md'


def _read(path):
    """A file by its path from the repository root, which is how the maps' new homes are named."""
    with open(os.path.join(_ROOT, path), encoding='utf-8') as fh:
        return fh.read()


class TestArch12Map(unittest.TestCase):
    """reference/architectures/harmony-one/memory.md, the Harmony One's memory map since step 3.2."""

    def test_application_firmware_length_and_version(self):
        code = lab.load('one34_code')
        h = firmware.parse_header(code)
        self.assertEqual(len(code), 60050)
        self.assertEqual(h.version, '3.4')
        self.assertTrue(firmware.verify_checksum(code))
        # The map's row runs 0x020000 to 0x02EA92, which is the exec base plus the length.
        self.assertEqual(0x020000 + len(code), 0x02EA92)

    def test_safe_mode_config_sits_at_0x2000_and_is_8902_bytes(self):
        raw = lab.load('one_safemode')
        family, start = gspm.find_magic(raw)
        self.assertEqual(start, 0x2000, 'the container begins at flash 0x002000')
        c = gspm.parse(raw[start:])
        self.assertEqual(c.flash_base, 0x2000)
        self.assertEqual(c.format_version, '1.6')
        length = c.end_addr - c.flash_base + 4  # end_addr points at the end marker
        self.assertEqual(length, 0x22C6)
        self.assertEqual(0x002000 + length, 0x0042C6, 'the address the map gives for its end')

    def test_internal_page_fe_holds_the_bootloader_then_one_image(self):
        page = lab.load('one_internal_fe')
        self.assertEqual(page[0:1], b'\xd2', 'a GOTO at the reset vector')
        self.assertNotEqual(page[:0x1000], b'\xFF' * 0x1000, 'the bootloader is present')
        image = page[0x1000:]
        h = firmware.parse_header(image)
        self.assertTrue(h.has_magic)
        self.assertEqual(h.version, '3.4')
        size = firmware.recover_size(image)
        self.assertEqual(size, 45356)
        self.assertTrue(firmware.verify_checksum(image[:size]))
        self.assertEqual(0x1000 + size, 0xC12C, 'where the map says the image ends')
        self.assertEqual(set(page[0xC12C:]), {0xFF}, 'erased to the end of the page')

    def test_the_config_region_reaches_exactly_four_megabytes(self):
        """The 3840 KiB the map quotes is derived, not a figure concordance reports.

        It is 4 MiB above concordance's own `config_base`.

        **The whole body used to be `assertEqual(0x040000 + 3840 * 1024, 0x400000)`**, arithmetic over
        its own literals, with a docstring crediting concordance for the 3840. Measured on 13 August:
        concordance's table carries `flash_size 0` for this architecture, so the figure is not in the
        source the docstring names and cannot be. What is there is `config_base`, and the KiB number is
        derived from it, which is what this asserts.
        """
        base = _concordance_config_base(12)
        if base is None:
            self.skipTest('no concordance checkout beside this one')
        self.assertEqual(base, 0x040000, "concordance's own config_base")
        self.assertEqual((0x400000 - base) // 1024, 3840, 'which is the KiB figure the map quotes')
        self.assertIn('3840 KiB', _read(_ONE))

    def test_the_two_config_samples_sit_at_the_documented_base(self):
        # The population up front, so a partial lab skips this whole test rather than shrinking its
        # own claim to whatever is present. ASampleLoopStatesItsPopulation in test_toolchain.py.
        lab.require('one_config', 'one_config_unprogrammed')
        for name, length in (('one_config', 1672832), ('one_config_unprogrammed', 1232237)):
            with self.subTest(config=name):
                c = gspm.parse(ezfile.decode_payload(lab.load(name)).payload)
                self.assertEqual(c.flash_base, 0x040000)
                self.assertEqual(c.architecture, 12)

    def test_the_document_still_carries_these_addresses(self):
        text = _read(_ONE)
        for token in ('0x002000', '0x0042C6', '0x020000', '0x02EA92', '0x040000',
                      '60050', '45356', '8438', '634', '3840 KiB'):
            self.assertIn(token, text, 'missing from %s: %s' % (_ONE, token))

    def test_the_internal_images_are_named_and_not_left_open(self):
        """The stale open question the old map carried, settled in step 3.2.

        The One's old memory map listed "the roles of the three internal images" as not established
        while sections 189 to 191, 206 and 212 had named all three: the safe mode image, the programmable
        logic image and the external flash programmer. A page that names them and still lists them as
        open is the state this asserts against, both halves.
        """
        text = _read(_ONE)
        for role in ('the **safe mode image**', 'the **programmable logic image**',
                     'the **external flash programmer**'):
            self.assertIn(role, text)
        self.assertNotIn('roles of the three internal images', text)


class TestArch14Map(unittest.TestCase):
    """The Harmony 600's map: `reference/remotes/harmony-600/memory.md` for its own rows and
    `reference/architectures/harmony-600-650-700/memory.md` for the architecture's, since plan 009 step
    3.2 removed `docs/memory-map-600.md`, which held both."""

    def test_application_firmware_length_and_version(self):
        code = lab.load('h600_code_complete')
        h = firmware.parse_header(code)
        self.assertEqual(len(code), 70336)
        self.assertEqual(h.version, '0.2')
        self.assertEqual(h.entry_point, 0x01A26E)
        self.assertTrue(firmware.verify_checksum(code))

    def test_the_application_spans_the_page_boundary(self):
        """0x9000 plus 70336 lands in the 0xFF page, which is why a 64 KiB read truncates it."""
        end = 0x9000 + 70336
        self.assertGreater(end, 0x10000)
        self.assertEqual(end - 0x10000, 0xA2C0, 'the offset in the 0xFF page the map gives')

    def test_internal_page_fe_holds_the_bootloader_safe_mode_and_the_application(self):
        page = lab.load('h600_internal_fe')
        self.assertNotEqual(page[:0x1000], b'\xFF' * 0x1000, 'the bootloader is present')

        safe = page[0x1000:]
        h = firmware.parse_header(safe)
        self.assertTrue(h.has_magic)
        self.assertEqual(h.version, '0.2')
        size = firmware.recover_size(safe)
        self.assertEqual(size, 24320)
        self.assertTrue(firmware.verify_checksum(safe[:size]))
        self.assertEqual(0x1000 + size, 0x6F00, 'where the map says safe mode ends')
        self.assertEqual(set(page[0x6F00:0x9000]), {0xFF}, 'erased between safe mode and the application')

        app = firmware.parse_header(page[0x9000:])
        self.assertTrue(app.has_magic, 'the application starts at +0x9000')
        self.assertEqual(app.version, '0.2')

    def test_the_config_region_stops_two_megabytes_short_of_concordances_figure(self):
        """Renamed on 29 August 2026, because the old title was a claim the firmware had refuted.

        It was `test_the_config_region_reaches_exactly_four_megabytes`, and section 88 established
        that the arch 14 part is 2 MiB: the firmware refuses every flash address at or above
        `0x200000`, agreed by the validator's bound, the `FLASH` capacity byte, the part number and
        the bench remote. A test's title is a claim, per the `finding` skill, so a body that no
        longer supports its own title is a renaming rather than a deletion.

        What stays true and is worth pinning is where concordance's 3904 KiB comes from: it is not a
        figure concordance reports, since its table carries `flash_size 0` for this architecture. It
        is derived by assuming the region reaches `0x400000`, which is the assumption that was wrong.
        So this asserts the derivation **and** that the documents state the refutation rather than
        the dead figure, which is what would fail if somebody restored `0x400000`.
        """
        base = _concordance_config_base(14)
        if base is None:
            self.skipTest('no concordance checkout beside this one')
        self.assertEqual(base, 0x030000, "concordance's own config_base")
        self.assertEqual((0x400000 - base) // 1024, 3904,
                         'the 3904 KiB figure is what a 4 MiB top would imply, and that is its only source')
        self.assertEqual((0x200000 - base) // 1024, 1856, 'the region the firmware actually permits')

        # The shared map is the document a reader opens first, and it endorsed the dead figure for
        # both architectures until this correction. Assert the live claim rather than the absence of
        # the dead one, so a reworded restatement fails too.
        shared = _read(_ARCHITECTURES)
        self.assertIn('0x200000', shared, 'the comparison of architectures states the arch 14 ceiling')

        # The 600's map argued the refutation out at length, four routes to 2 MiB and concordance's
        # 3904 KiB taken apart. Plan 009 step 3.2 dropped the argument for a footnote to section 88,
        # where it is made, so what is asserted now is that the architecture's page states the
        # region and the ceiling **with that footnote**, rather than that it repeats the argument.
        arch = _read(_A14)
        self.assertIn('2 MiB and not 4', arch, 'the architecture page states the part size')
        self.assertIn('`0x200000`[^s88]', arch, 'and rests the ceiling on section 88')
        self.assertIn('`0x030000` to `0x200000`', arch, 'and the measured region')

        # The 700's page states the region from the architecture's bound, not from the refuted
        # number. It was a guess on that bound until 9 October 2026, when the bench unit's 2 MiB
        # part made it the region.
        self.assertIn('`0x030000` to `0x200000`', _read(_R700),
                      'the 700 region rests on the architecture bound, not on concordance')

    def test_the_config_sample_sits_at_the_documented_base(self):
        c = gspm.parse(ezfile.decode_payload(lab.load('h600_config')).payload)
        self.assertEqual(c.flash_base, 0x030000)
        self.assertEqual(c.architecture, 14)

    def test_the_safe_mode_config_is_where_the_700s_package_said_it_would_be(self):
        """Read off the 600's own external flash, where the address came from the 700's installer.

        The base address is not an assumption handed to the parser: `flash_base` is recovered from
        `end_addr` minus the distance to the end marker, so a file read from 0x020000 independently
        saying it belongs at 0x020000 is the closure.
        """
        raw = lab.load('h600_safemode_gspm')
        self.assertEqual(len(raw), 8192, 'the read as it came off the device')
        c = gspm.parse(raw)
        self.assertEqual(c.flash_base, 0x020000)
        self.assertEqual(c.architecture, 14)
        self.assertEqual(c.format_version, '1.4')
        self.assertEqual(len(c.sections), 20)
        self.assertEqual(c.end_addr - c.flash_base + 4, 7115)
        self.assertTrue(c.all_checks_pass, c.checks)
        self.assertEqual(set(raw[7115:]), {0xFF}, 'erased after the container')

    def test_the_600_and_700_safe_mode_configs_share_a_layout(self):
        """Same length, same twenty pointers, 83 differing bytes, mostly in the key table.

        Which is the opposite of how user configs behave: section 16 has three of those, generated
        ten minutes apart, differing in most of their bytes. These two were built five months apart.
        """
        a = lab.load('h600_safemode_gspm')[:7115]
        b = lab.load('h700_gspm')[:7115]
        self.assertEqual(len(a), len(b))
        differing = [i for i in range(len(a)) if a[i] != b[i]]
        self.assertEqual(len(differing), 83)

        ca, cb = gspm.parse(a), gspm.parse(b)
        self.assertEqual([s.address for s in ca.sections], [s.address for s in cb.sections],
                         'the section tables are identical')
        self.assertNotEqual(ca.built_at, cb.built_at, 'built at different times')

        # Most of the difference is below the first section, in the LWJL block the section table
        # does not point at. That is the key table, and two keypads differing is expected.
        first_section = min(s.address - ca.flash_base for s in ca.sections if s.address)
        below = [i for i in differing if i < first_section]
        self.assertGreater(len(below), len(differing) // 2,
                           'the differences moved out of the key table region')

    def test_the_bootloader_uses_3880_of_its_4096_bytes(self):
        """The 600's page states the bootloader's extent, and nothing but this test measures it.

        It was a row of `docs/memory-map-600.md` with no section behind it, so when the row moved to
        the reference it needed a source a footnote could name. The count is to the last written
        byte, not of written bytes: 3785 of the 3880 are not `0xFF`, and the gaps are inside code.
        """
        page = lab.load('h600_internal_fe')
        used = max(i for i, b in enumerate(page[:0x1000]) if b != 0xFF) + 1
        self.assertEqual(used, 3880)
        self.assertEqual(used - 1, 0x0F27, 'the last written byte the page names')
        text = _read(_R600)
        self.assertIn('3880', text)
        self.assertIn('`+0x0F27`', text)

    def test_the_document_still_carries_these_addresses(self):
        """The tokens the 600's map carried, now across the two pages that hold its rows. `3904 KiB`
        left with the argument plan 009 dropped for a footnote, see the test above."""
        text = _read(_R600) + _read(_A14)
        for token in ('+0x1000', '+0x9000', '+0xA2C0', '0x030000', '0x020000', '0x021BCB',
                      '70336', '24320', '7115'):
            self.assertIn(token, text, 'missing from the 600 and architecture pages: %s' % token)


class TheRecordsAfterTheIdentityBlock(unittest.TestCase):
    """The four "unidentified" records of the Harmony 600's map, settled against the client's names.

    `docs/memory-map-600.md` listed four short runs after the identity block, at `+0xF580`, `+0xF640`,
    `+0xF6C0` and `+0xF735`, each "unidentified", while the architecture page beside it carried
    Logitech's client's names for the records in that region. Plan 009's inventory named the two as a
    contradiction for step 3.2. Laid over each other they settle it: the first two runs sit inside
    records the client names, battery calibration and a manufacturing identifier, and the other two lie
    past the last record it names, in a stretch it says nothing about. One of those, `+0xF6C0`, is the
    flag word section 304 read the firmware's `0xBD` state clearing.

    The architecture page also said the client names **twelve** records. Its own table listed ten, and
    the client's table, counted here rather than restated, holds ten: `0x01F400` to `0x01F640` in steps
    of `0x40`, then a 1024 byte block at `0x01F800`. Asserted on values alone, so no name of the
    client's travels into this file.
    """

    #: The client's records start here and step by a record each.
    FIRST, STEP, COUNT = 0x01F400, 0x40, 10
    #: The 1024 byte block after them, and the end of the region the records occupy.
    TAIL = 0x01F800
    #: Index of the battery calibration and the manufacturing identifier in the client's order, which
    #: is the order `tests/usb_protocol/test_unit_settings.py` gives their names in.
    BATTERY, IDENTIFIER = 6, 9
    #: What the 600's page lists after the identity block: offset in page `0xFF`, run length.
    RUNS = [(0xF400, 48), (0xF580, 4), (0xF640, 12), (0xF6C0, 4), (0xF735, 3)]

    def test_the_client_names_ten_records_and_nothing_between_them_and_its_test_block(self):
        from logitech import test_host_client
        table = test_host_client.protocol_constants(14)
        if table is None:
            self.skipTest('no decompiled classic client in the lab')
        named = sorted(v for v in set(table.values()) if self.FIRST <= v <= self.TAIL)
        records = [self.FIRST + i * self.STEP for i in range(self.COUNT)]
        self.assertEqual(named, records + [self.TAIL], 'ten records, then the 1024 byte block')
        self.assertIn('ten records of 64 bytes', _read(_A14))

    def test_the_600s_runs_fall_where_the_page_says(self):
        """Counted as section 23 counted them: runs of non `0xFF` bytes, merged when closer than 64."""
        page = lab.load('h600_page_ff')
        runs, start, last = [], None, None
        for at in range(0xF400, 0xF800):
            if page[at] != 0xFF:
                if start is None:
                    start = at
                last = at
            elif start is not None and at - last >= 64:
                runs.append((start, last - start + 1))
                start = None
        if start is not None:
            runs.append((start, last - start + 1))
        self.assertEqual(runs, self.RUNS)

        def record(offset):
            index = (0x10000 + offset - self.FIRST) // self.STEP
            return index if index < self.COUNT else None

        self.assertEqual(record(0xF580), self.BATTERY)
        self.assertEqual(record(0xF580 + 3), self.BATTERY, 'the whole run inside the record')
        self.assertEqual(record(0xF640), self.IDENTIFIER)
        self.assertEqual(record(0xF640 + 11), self.IDENTIFIER)
        self.assertIsNone(record(0xF6C0), 'past every record the client names')
        self.assertIsNone(record(0xF735))
        # Section 304: the `0xBD` state programs `0xFFFE` there while bit 0 is set. It reads `fe ff`
        # on this unit, so bit 0 is clear and the word is already cleared.
        word = int.from_bytes(page[0xF6C0:0xF6C2], 'little')
        self.assertEqual(word, 0xFFFE)

        text = _read(_R600)
        for offset, length in self.RUNS[1:]:
            self.assertIn('| `+0x%04X` | %d |' % (offset, length), text)
        self.assertNotIn('unidentified', text.lower(), 'the settled records named as unsettled again')


class TestArch14MapFor700(unittest.TestCase):
    """The Harmony 700's map, which had no device behind it until the bench unit of section 295: its
    model rows in `reference/remotes/harmony-700/memory.md` and the unit's history in
    `docs/test-notes/harmony-700.md`, since plan 009 step 3.2 removed `docs/memory-map-700.md`."""

    def test_application_firmware_length_and_entry_point(self):
        code = lab.load('h700_code')
        h = firmware.parse_header(code)
        self.assertEqual(len(code), 76672)
        self.assertEqual(h.version, '2.8')
        self.assertEqual(h.entry_point, 0x01BB38)
        self.assertTrue(firmware.verify_checksum(code))
        self.assertEqual(0x9000 + len(code) - 0x10000, 0xBB80, 'where the map says it ends')
        self.assertLess(0xBB80, 0xFFC0, 'and that is inside the read window')

    def test_the_safe_mode_config_declares_the_base_both_arch_14_maps_use(self):
        c = gspm.parse(lab.load('h700_gspm'))
        self.assertEqual(c.flash_base, 0x020000)
        self.assertEqual(c.format_version, '1.4')
        self.assertEqual(c.architecture, 14)
        self.assertEqual(c.end_addr - c.flash_base + 4, 7115)
        self.assertEqual(0x020000 + 7115, 0x021BCB, 'the address both arch 14 maps give')

    def test_both_700_configs_sit_at_the_documented_base(self):
        lab.require('h700_config', 'h700_config_2')
        for name in ('h700_config', 'h700_config_2'):
            with self.subTest(config=name):
                c = gspm.parse(ezfile.decode_payload(lab.load(name)).payload)
                self.assertEqual(c.flash_base, 0x030000)
                self.assertEqual(c.architecture, 14)

    def test_the_document_rests_on_the_bench_unit(self):
        """Rewritten on 9 October 2026, and again for plan 009 step 3.2. This asserted the map said
        no 700 had been read and kept its rows presumed, which section 295 made untrue: a 700 has been
        on the bench since, and its internal pages, staging region and configuration region were read.
        So the unit's notes have to say it is there, and every row of the model page's table has to
        name its evidence in a footnote, none standing on presumption."""
        self.assertIn('A Harmony 700 has been on the bench since 29 September 2026', _read(_TN700))
        text = _read(_R700)
        table = text[text.index('## Where the 700 differs'):text.index('## The settings store')]
        rows = [line for line in table.splitlines() if line.startswith('| ') and '---' not in line][1:]
        self.assertEqual(len(rows), 8, 'the part, three external regions and four internal ones')
        self.assertEqual([row for row in rows if '[^' not in row], [], 'a row without its evidence')
        self.assertEqual([row for row in rows if 'presumed' in row], [],
                         'a row still standing on presumption')

    def test_the_document_still_carries_these_addresses(self):
        """The 700 map's tokens, the model's in its page and the staged image's end in the unit's
        notes, since what is staged is one remote's state rather than the model's."""
        text = _read(_R700)
        for token in ('+0x9000', '+0xBB80', '0x021BCB', '0x030000', '76672', '7115', '0x1BB38'):
            self.assertIn(token, text, 'missing from %s: %s' % (_R700, token))
        self.assertIn('0x012B80', _read(_TN700))


class TestTheHarmony650IsArch14(unittest.TestCase):
    """The third published firmware package, and the one nobody here had opened.

    `docs/checksums.md` listed it as arch 15 for as long as it went unexamined, which would
    have put it in the network-transport family alongside the 900 and the 1100. It is arch 14, the
    same as the 600 on the bench, and that matters twice: it is a third independent arch 14 sample,
    and it makes the 650 a model whose firmware can be checked against a published image if one is
    ever connected.
    """

    def test_the_code_region_loads_at_the_arch_14_base(self):
        """Derived, not assumed: `find_base` is given the bytes and no hint.

        Reported with the runner-up, per the verification standard, because a base address that
        wins narrowly is a guess wearing a number.
        """
        code = lab.load('h650_code')
        self.assertEqual(len(code), 75392)
        best, ranked = loadaddr.find_base(code)
        self.assertEqual(best.base, 0x9000, 'the arch 14 execution base')
        self.assertGreater(best.boundary_hits, 3 * ranked[1].boundary_hits,
                           'and it wins by a margin rather than a nose')

    def test_its_own_header_checksum_verifies(self):
        code = lab.load('h650_code')
        h = firmware.parse_header(code)
        self.assertEqual(h.version, '0.4')
        self.assertTrue(firmware.verify_checksum(code))

    def test_the_safe_mode_config_states_arch_14_itself(self):
        """The architecture is read out of section slot 1, which is the only place that states it.

        Everything else about this file would fit arch 9 too, since arch 9 also carries format
        0x1400. Slot 1 is what separates them.
        """
        c = gspm.parse(lab.load('h650_safemode_gspm'))
        self.assertEqual(c.architecture, 14)
        self.assertEqual(c.format_version, '1.4')
        self.assertEqual(c.flash_base, 0x020000)
        self.assertEqual(len(c.sections), 20)
        self.assertEqual(c.end_addr - c.flash_base + 4, 7115)
        self.assertTrue(c.all_checks_pass, c.checks)

    def test_all_three_arch_14_safe_mode_configs_share_one_section_table(self):
        """600, 650 and 700: three models, three firmware versions, one layout.

        Two samples were the standard here; three across three models is what makes the arch 14
        safe mode layout a property of the architecture rather than of a device.
        """
        blobs = {name: lab.load(name)[:7115]
                 for name in ('h600_safemode_gspm', 'h650_safemode_gspm', 'h700_gspm')}
        tables = {name: [(s.slot, s.address, s.spare) for s in gspm.parse(b).sections]
                  for name, b in blobs.items()}
        first = tables['h600_safemode_gspm']
        for name, table in tables.items():
            self.assertEqual(table, first, '%s has a different section table' % name)

        # And they are genuinely three different files, not one image shipped three times.
        stamps = {gspm.parse(b).built_at for b in blobs.values()}
        self.assertEqual(len(stamps), 3, 'three distinct build timestamps')


class TestTheConfigurationWords(unittest.TestCase):
    """findings.md section 25: the six bytes at 0xFF +0xFFF8.

    The identification rests on arithmetic plus an authoritative table, and the table is a file
    on this machine rather than a datasheet quote, so the test reads it. `0xFF` pages are not in
    `tests/lab.py` on purpose, since they carry identity blocks, so what is executable here is the
    address reasoning and not the bytes.
    """

    # gputils installs its linker scripts here. Homebrew on Apple silicon first, then Intel, then
    # a distribution package.
    LKR_DIRS = (
        '/opt/homebrew/share/gputils/lkr',
        '/usr/local/share/gputils/lkr',
        '/usr/share/gputils/lkr',
    )
    CONFIG_START = 0x1FFF8
    CONFIG_END = 0x1FFFD
    PAGE_SIZE = 0x10000
    READ_CLAMP = 0xFFC0
    REPORT_BYTES = 62

    def _linker_script(self, part):
        for directory in self.LKR_DIRS:
            path = os.path.join(directory, '%s_g.lkr' % part)
            if os.path.isfile(path):
                with open(path, encoding='utf-8') as fh:
                    return fh.read()
        raise unittest.SkipTest('gputils linker scripts not installed (looked in %s)'
                                % ', '.join(self.LKR_DIRS))

    def _codepages(self, part):
        text = self._linker_script(part)
        found = {}
        for name, start, end in re.findall(
                r'CODEPAGE\s+NAME=(\w+)\s+START=(0x[0-9A-Fa-f]+)\s+END=(0x[0-9A-Fa-f]+)', text):
            found[name] = (int(start, 16), int(end, 16))
        return found

    def test_both_candidate_parts_put_the_config_words_in_the_same_place(self):
        """The 600 is a PIC18F67J50 and the One is inferred to be the 80 pin sibling."""
        for part in ('18f67j50', '18f87j50'):
            with self.subTest(part=part):
                pages = self._codepages(part)
                self.assertEqual(pages.get('config'), (self.CONFIG_START, self.CONFIG_END))
                self.assertEqual(pages.get('page'), (0x0, self.CONFIG_START - 1))
                self.assertEqual(pages.get('devid'), (0x3FFFFE, 0x3FFFFF))

    def test_the_observed_run_is_at_the_config_address_and_the_config_length(self):
        """0xFE maps from program zero, so 0xFF +0xFFF8 is program 0x1FFF8."""
        observed_offset = 0xFFF8
        observed_length = 6
        self.assertEqual(self.PAGE_SIZE + observed_offset, self.CONFIG_START)
        self.assertEqual(self.CONFIG_END - self.CONFIG_START + 1, observed_length)

    def test_the_config_words_are_inside_the_read_window_and_the_lost_bytes_are_not_config(self):
        """The clamp costs the last two bytes of each page, and they are not configuration."""
        last_readable = self.READ_CLAMP + self.REPORT_BYTES - 1
        self.assertEqual(self.PAGE_SIZE + last_readable, self.CONFIG_END,
                         'the last readable byte is exactly the last configuration byte')
        for lost in (0x1FFFE, 0x1FFFF):
            self.assertGreater(lost, self.CONFIG_END, 'past the configuration region')

    def test_the_documents_name_them(self):
        for name in (_ARCHITECTURES, _ONE, _A14):
            with self.subTest(document=name):
                text = _read(name)
                self.assertIn('configuration words', text)
                self.assertIn('0x1FFF8', text)
        findings = _doc('findings.md')
        self.assertIn('## 25.', findings)
        self.assertIn('18f67j50_g.lkr', findings)


class TestTheBootloaderChoosesWhatToRun(unittest.TestCase):
    """
    Section 87. The first 4 KiB of internal program memory is a bootloader, and it makes the same
    decision the same way on both architectures: scan the keypad, compare the code against two
    literals, otherwise check that the image at `0x1000` carries the `48 47` header magic.

    Written up because somebody asked which keys put a remote into safe mode. The answer this
    settles is that a boot time key check exists and what its **scan code** is; which physical key
    carries that code is section 48's open item and is not answered here.
    """

    # image -> (the two key literals, the address of the compare, the status codes)
    #
    # The two literals are in the same order in both images: the first keeps the bootloader
    # running and answers with status 6, the second transfers to the image at 0x1000.
    BOOTLOADERS = {
        'one_internal_fe': (0x0E, 0x1E, 0x00080, 0x0009E),
        'h600_internal_fe': (0x14, 0x2C, 0x00726, 0x00744),
    }

    ENTRY = 0x0100A          # the image at 0x1000, entered through its header's GOTO at +0x0A
    MAGIC_ADDRESS = 0x001008  # where the validity check looks, which is that image's magic

    def test_both_bootloaders_compare_two_key_codes_and_hand_off_to_the_same_entry(self):
        lab.require(*self.BOOTLOADERS)
        for image, (stay, handoff, compare, goto) in self.BOOTLOADERS.items():
            with self.subTest(image):
                page = lab.load(image)
                first = isa.decode(page, compare, 0)
                self.assertEqual((first.mnemonic, first.fields['k']), ('MOVLW', stay))
                # The second compare sits eight instructions later on both, after the branch.
                second = [isa.decode(page, a, 0) for a in range(compare, goto, 2)]
                literals = [i.fields['k'] for i in second
                            if i.mnemonic == 'MOVLW' and i.fields['k'] in (stay, handoff)]
                self.assertIn(handoff, literals, 'the second key code is not compared')
                transfer = isa.decode(page, goto, 0)
                self.assertEqual((transfer.mnemonic, transfer.fields['target']),
                                 ('GOTO', self.ENTRY))

    def test_the_fallback_is_a_header_magic_check_rather_than_a_checksum(self):
        """
        The other route to the same entry, and it is cheap: two bytes. It reads `0x001008` and
        compares `0x48` then `0x47`, which is the `48 47` magic at offset 8 of an image header,
        section 4. So the bootloader validates that an image is present, not that it is intact.
        """
        lab.require('h600_internal_fe', 'one_internal_fe')
        for image, validator in (('h600_internal_fe', 0x00782), ('one_internal_fe', 0x001FE)):
            with self.subTest(image):
                page = lab.load(image)
                # The 24 bit address is loaded a byte at a time into three consecutive registers.
                loads = [isa.decode(page, a, 0) for a in range(validator, validator + 14, 2)]
                literals = [i.fields['k'] for i in loads if i.mnemonic == 'MOVLW']
                self.assertEqual(literals[:2], [self.MAGIC_ADDRESS & 0xFF,
                                                (self.MAGIC_ADDRESS >> 8) & 0xFF])
                # And the two bytes it compares against.
                window = [isa.decode(page, a, 0) for a in range(validator, validator + 40, 2)]
                compared = [i.fields['k'] for i in window
                            if i.mnemonic == 'MOVLW' and i.fields['k'] in (0x48, 0x47)]
                self.assertEqual(compared, [0x48, 0x47])

    def test_the_two_key_codes_of_the_600_sit_in_one_keypad_column(self):
        """
        A sanity check on the scan code reading rather than a claim about the keys. Section 48
        gives the arch 14 column as `(code - 1) mod 4` over a 14 by 4 matrix, and both boot codes
        land in the same column, ten rows and four rows down. Two keys in one column is what a
        real keypad looks like; two codes that decoded to impossible positions would mean the
        namespace was wrong.
        """
        stay, handoff = self.BOOTLOADERS['h600_internal_fe'][:2]
        self.assertEqual((stay - 1) % 4, (handoff - 1) % 4)
        for code in (stay, handoff):
            self.assertLess((code - 1) // 4, 14, 'outside the 14 row matrix')


class TestTheSharedMap(unittest.TestCase):
    """What the shared memory map carried for every architecture, in the homes step 3.2 gave it.

    The addressing rules are `reference/usb-protocol/commands.md`'s "Addressing, in short", and the
    comparison of the execution models is `reference/architectures/README.md`. Rewritten rather than
    deleted when the document left, since its three claims stand: the comparison reaches every
    architecture folder, the per architecture maps point at the rules rather than restating them, and
    the read clamp is stated once.
    """

    def test_the_comparison_links_every_architecture_folder(self):
        text = _read(_ARCHITECTURES)
        folders = sorted(os.path.basename(os.path.dirname(p)) for p in
                         glob.glob(os.path.join(_ROOT, 'reference', 'architectures', '*', 'README.md')))
        self.assertGreater(len(folders), 0, 'the folder glob stopped matching')
        for folder in folders:
            self.assertIn('(%s/README.md)' % folder, text, 'the comparison does not link %s' % folder)

    def test_the_addressing_rules_are_where_the_maps_point(self):
        """The heading the maps link to exists, and the One's map links it.

        The other architectures' pages join this population as their own steps rewrite them; listed
        rather than globbed until then, because a glob over pages that do not link yet would fail on
        work that is not this step's.
        """
        self.assertIn('### Addressing, in short', _read(_ADDRESSING))
        for page in (_ONE,):
            with self.subTest(page=page):
                self.assertIn('usb-protocol/commands.md#addressing-in-short', _read(page))

    def test_the_shared_rules_are_stated_once(self):
        """The 0xFFC0 clamp and the two page window belong in one document, not in every memory page."""
        self.assertIn('0xFFC0', _read(_ADDRESSING))
        pages = [p for p in _MAPS if p.startswith('reference/')]
        self.assertGreater(len(pages), 0, 'the memory page glob stopped matching')
        for page in pages:
            with self.subTest(page=page):
                self.assertNotIn('0xFFC0', _read(page), 'repeated instead of referenced')

    def test_the_odd_count_rule_replaced_the_one_byte_chunk_reading(self):
        """The shared memory map read the internal read hazard as a matter of the transfer's last chunk,
        and the library's answer as a cap of one chunk. Section 94 found the cause in the count's
        parity and the library refuses an odd count; the addressing rules moved to the command
        reference with that correction, which this pins."""
        text = _read(_ADDRESSING)
        rules = text[text.index('### Addressing, in short'):]
        rules = rules[:rules.index('\n### ')]
        self.assertIn('even number of bytes', rules)
        self.assertIn('[^s94]', rules)


#: The byte runs any memory map may carry, each compared **whole**: a substring test would let any
#: window of one pass, and would let an unrelated run through for sitting inside one of these.
#:
#: Both are properties of a model rather than of a unit, and both are published in
#: `reference/remotes/harmony-525/usb.md` already. The second was found by widening this check: it is the Harmony
#: 525's `GET_VERSION` reply, seven fields naming its protocol, skin, board and flash id, with no
#: serial in it. A unit's serial GUIDs are what this test exists to keep out, and they appear in
#: `concordance -i` output rather than in a version reply.
_PUBLISHABLE_BYTE_RUNS = {
    # The eleven byte record at `0xFF` `+0xF640` on the spare Harmony One, unidentified, published since
    # section 22 and kept in its test notes; seven of its bytes differ on the other One. This comment
    # called it the Harmony 600's descriptor bytes until step 3.2.
    '09 00 20 11 02 18 e0 3c 00 67 01',
    '27 30 25 12 ff 90 16 09',               # the Harmony 525's GET_VERSION reply
    # The same reply in safe mode, the version of the safe mode image, which the architecture's
    # `usb.md` publishes beside the first. A model's state, the same in every unit's safe mode.
    '20 25 12 ff 94 16 00',
    # The Harmony 515's version fields without the reply byte, firmware 3.4, board 1.0, flash `FF:12`,
    # skin 67, platform 9, published in the architecture's `usb.md` and the 515's test notes since
    # commit 15ab9836. A model's build and skin, with no serial in it, like the 525's reply above.
    '34 10 12 ff 90 43 09',
    # The Harmony 555's version fields in the same layout, firmware 3.0, board 3.0, flash `FF:12`, architecture 9
    # with software type 0, skin 48, platform 9, published in the architecture's `usb.md` and the 555's test
    # notes. A model's build, skin and board revision, with no serial in it, like the 515's run above.
    '30 30 12 ff 90 30 09',
    # Base slot 3's clock record on the bench Harmony 525: a build timestamp of 2 October 2013, the
    # unit on our own bench, and the document spells out what each byte means two lines above it.
    '2c 28 12 01 03 09 0d',
    # The Harmony 600's two endpoint descriptors, IN on endpoint 1 and OUT on endpoint 2, as its test
    # notes compare them with the 700 image. A model's USB descriptor, the same on every unit, and in
    # this population since step 3.2 widened the glob to the test notes.
    '07 05 81 03 40 00 01',
    '07 05 02 03 40 00 01',
    # The Harmony 885's GET_VERSION reply, in its test notes. A model's state and not a unit's: both
    # bench 885s answered it byte for byte, and the architecture's `usb.md` publishes it too.
    '44 21 49 01 80 11 08',
    # The two bench Harmony 785s' GET_VERSION replies, in their test notes and the 785's prediction: application
    # 4.5, hardware 0.9 on one unit and 0.8 on the other, the flash part, architecture 8 and skin 45. A model's
    # build and a board revision, with no serial in them, like the 885's reply above.
    '45 09 49 01 80 2D 08',
    '45 08 49 01 80 2D 08',
    # The one log entry the 785's memory page quotes, the same eight bytes on both bench units, once on one and
    # 118 times on the other, so it identifies neither.
    '02 00 00 00 00 FF FF 05',
    # The bench Harmony 665's GET_VERSION reply, twelve bytes, in its test notes and its prediction: application
    # 0.5, hardware 1.4, the flash part, architecture 14 and skin 75. A model's build and a board revision, with no
    # serial in them, like the 785's replies above.
    '05 14 1C 15 E0 4B 0C 05 00 00 05 05',
    # The bench Harmony 880's GET_VERSION reply, in its test notes, its prediction and the 880's `usb.md`:
    # application 4.4, hardware 1.8, the flash part, architecture 8 and skin 15. A model's build and a board
    # revision, with no serial in them, like the 885's reply above.
    '44 18 49 01 80 0F 08',
}

#: What an account id looks like, the same shape `.githooks/pre-commit` refuses in staged content.
_GUID = re.compile(r'[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}')

#: Six or more hex byte pairs in a row, separated by spaces or commas, in either case. Six rather
#: than eight because a serial GUID is sixteen bytes and half of one is still identifying.
_BYTE_RUN = re.compile(r'(?:\b[0-9a-fA-F]{2}\b[ ,]+){5,}\b[0-9a-fA-F]{2}\b')


def _is_a_number_list(run):
    """A comma separated, strictly ascending run of decimal numbers is a list, not bytes.

    The reference lists skin numbers that way, `18, 22, 36, 41, ...`, and the pattern above accepts either
    separator, so every such list read as an unexplained byte run once the comparison of architectures
    gained its platform table in plan 009's step 3.4. Both conditions are needed: a hex run written with
    commas is exactly what this guard exists to catch, and identity bytes are neither all decimal nor
    ascending except by an accident this guard would rather report.
    """
    if ',' not in run:
        return False
    items = run.replace(',', ' ').split()
    if not all(item.isdigit() for item in items):
        return False
    values = [int(item) for item in items]
    return all(a < b for a, b in zip(values, values[1:]))


class TestEveryMap(unittest.TestCase):
    def test_none_of_them_publishes_identity_bytes(self):
        """A remote's GUIDs are personal data. The maps give the offset and the length only.

        **Three things were wrong with this check and all three were measured**, in a review sweep on
        13 August 2026. Its regex was `(?:\\b[0-9a-f]{2}\\b[ ]){7,}`, lower case and space separated
        and seven long, which matched in **one** of the four documents, so for three of them the loop
        body never ran. Its assertion was `assertIn(run, whitelist)`, a **substring** test, so any
        window of the permitted run passed and so did any run that happened to sit inside it. And
        `_MAPS` was a hand written tuple that never gained `docs/memory-map-525.md`, so the arch 9 map
        had never been examined at all. Since step 3.2 it globs the maps' new homes, so what it asserts
        about the population is that the two homes it must reach are in it, not a count.
        The Harmony 525's map went the same way, and the pages its text landed in that the globs do not
        reach are `_MOVED_FROM_MAPS`.

        A publication guard is the one kind of test where a vacuous pass is not merely useless. This
        one now globs the documents, matches either case and both separators, compares a run whole
        against a named set, and looks for the GUID shape directly rather than inferring it from a
        byte run's length. It also asserts that it examined every document, because the failure it is
        replacing was silence.
        """
        self.assertIn(_ARCHITECTURES, _MAPS, 'the memory map glob stopped matching')
        self.assertIn(_ONE, _MAPS, 'the memory map glob stopped matching')
        self.assertIn('reference/architectures/harmony-5xx/memory.md', _MAPS, 'the memory map glob stopped matching')
        self.assertEqual(len(_MOVED_FROM_MAPS), 6, 'the 525 map\'s new homes changed')
        examined = 0
        documents = tuple(sorted(set(_MAPS) | set(_MOVED_FROM_MAPS)))
        for name in documents:
            with self.subTest(document=name):
                text = _read(name)
                examined += 1
                for run in _BYTE_RUN.findall(text):
                    if _is_a_number_list(run):
                        continue
                    self.assertIn(' '.join(run.replace(',', ' ').split()),
                                  _PUBLISHABLE_BYTE_RUNS,
                                  'an unexplained byte run in %s' % name)
                self.assertEqual(_GUID.findall(text), [],
                                 'something shaped like an account GUID in %s' % name)
        self.assertEqual(examined, len(documents), 'a document went unread')


if __name__ == '__main__':
    unittest.main()
