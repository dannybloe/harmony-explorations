#!/usr/bin/env python3
"""The Harmony Touch's drawing and the codec's screen size, held to its firmware.

Read in the production image, 4.15.330, out of the lab's package: `members` opens the package, `inflated_kernel`
the kernel inside `uImage.bin`, and `SquashfsReader` the root filesystem; `test_harmony_touch_api_names.py`
imports the last two. ARM instructions are matched as their 32 bit words, whose encodings are standard ARM.

* **The keys.** The drawing library `opt/lib/luadraws.so.0.0.0` names every one of the 27 keypad codes once.
  The drawing, `packages/silhouettes/src/models/touch.ts`, read back from the generated SVG, carries those 27
  plus `Home` and `Favorites`, under two other spellings, `Off` for `PowerOffActivity` and `Dvr` for `DVR`, and
  no other difference.
* **The strip.** Home and Favorites are zones of the touch sensor above the display: in the Juniper handler of
  `clearpad.ko` a sensor height past 330 is the strip, an X of 89 or less is Favorites and over 150 is Home. The
  drawing's star and house have to land in those zones when the glass is taken as the display.
* **The screen.** 240 by 320, stated by the drawing library, the screens' renderer, the kernel's panel entry and
  the touch handler, and the codec's own size for skin 17 in `packages/config/src/screens/render.ts` has to be
  the same.

What else the firmware says about the Touch's keys, screen and power is recorded in
`reference/remotes/harmony-touch/` and is not asserted here.
"""
import io
import os
import re
import shutil
import struct
import subprocess
import tempfile
import unittest
import zipfile
import zlib
from pathlib import Path

import lab

UNSQUASHFS = shutil.which('unsquashfs')


def members(name):
    """The package's update file, as a dict of member name to bytes."""
    with zipfile.ZipFile(io.BytesIO(lab.load(name))) as package:
        inner = package.read('ota-update.EzHex')
    with zipfile.ZipFile(io.BytesIO(inner)) as update:
        return {info.filename: update.read(info) for info in update.infolist()}


def inflated_kernel(uimage):
    """The kernel inside a uImage's self extracting payload: the one gzip stream in it, inflated."""
    payload = uimage[64:]
    at = payload.find(b'\x1f\x8b\x08\x00')
    if at < 0:
        raise AssertionError('no gzip stream in the kernel payload')
    return zlib.decompressobj(31).decompress(payload[at:])


class SquashfsReader:
    """Read files out of a squashfs image with `unsquashfs`, writing nothing outside a temporary file.

    Extracting the whole tree fails on this machine's case insensitive disk, where two of the image's
    files differ only in case, so the test lists and cats instead of extracting.
    """

    def __init__(self, image_bytes, directory):
        self.path = os.path.join(directory, 'rootfs.squashfs')
        with open(self.path, 'wb') as fh:
            fh.write(image_bytes)
        listing = subprocess.run([UNSQUASHFS, '-lls', self.path], check=True,
                                 capture_output=True).stdout.decode()
        #: Regular files only, path to size, in listing order.
        self.sizes = {}
        for line in listing.splitlines():
            parts = line.split(None, 5)
            if len(parts) == 6 and parts[0].startswith('-') and '/' in parts[5]:
                self.sizes[parts[5].split('/', 1)[1]] = int(parts[2])

    def names(self):
        return list(self.sizes)

    def cat(self, *paths):
        return subprocess.run([UNSQUASHFS, '-cat', self.path, *paths], check=True,
                              capture_output=True).stdout

    def each(self, paths):
        """Each file's bytes, out of one `-cat` of all of them cut at the sizes the listing states."""
        whole = self.cat(*paths)
        if len(whole) != sum(self.sizes[p] for p in paths):
            raise AssertionError('cat returned %d bytes, the listing states %d'
                                 % (len(whole), sum(self.sizes[p] for p in paths)))
        out, at = {}, 0
        for p in paths:
            out[p] = whole[at:at + self.sizes[p]]
            at += self.sizes[p]
        return out


IMAGE = 'touch_package_production'
REPO = Path(__file__).resolve().parent.parent.parent

#: The Linux input key code of each MSP430 bit, 0 to 26, and the firmware's name for it.
KEYPAD = [
    (116, 'PowerOffActivity'), (168, 'Rewind'), (167, 'Record'), (105, 'DirectionLeft'), (352, 'Select'),
    (106, 'DirectionRight'), (207, 'Play'), (119, 'Pause'), (114, 'VolumeDown'), (108, 'DirectionDown'),
    (403, 'ChannelDown'), (159, 'FastForward'), (128, 'Stop'), (398, 'Red'), (399, 'Green'), (400, 'Yellow'),
    (115, 'VolumeUp'), (174, 'Exit'), (103, 'DirectionUp'), (139, 'Menu'), (402, 'ChannelUp'), (389, 'DVR'),
    (113, 'VolumeMute'), (395, 'Guide'), (412, 'PrevChannel'), (358, 'Info'), (401, 'Blue'),
]
#: Bits 27 to 32, and what the drawing library calls them.
HOME_CONTROL = [(148, 'HomeControl1'), (149, 'HomeControl3'), (202, 'HomeControl2'), (203, 'HomeControl4'),
                (78, 'HomeControlPlus'), (74, 'HomeControlMinus')]
#: The two zones of the touch strip, as Linux codes.
FAVORITES, HOME = 364, 102
#: The drawing's spelling where it is not the firmware's.
DRAWING_SPELLINGS = {'Off': 'PowerOffActivity', 'Dvr': 'DVR'}

RSB_320 = 0xE2683D05            # rsb r3, r8, #320, a display height from the sensor's
#: The drawing library: its Clearpad branch's sizes, and the TPS6507x branch's height inversion.
LIB_MOV_R3_240, LIB_MOV_R3_320 = 0xE3A030F0, 0xE3A03D05
LIB_EVIOCGABS_X, LIB_EVIOCGABS_Y = 0x80184540, 0x80184541

SCREENS = 'opt/luadraws/'
RENDER = SCREENS + 'draws/render.lua'
TEST_SCREEN = SCREENS + 'appscommon/tde/testjuniperbutton.lua'
INIT = SCREENS + 'juniper/init.lua'
STYLE = SCREENS + 'juniper/style.lua'
GESTURE = SCREENS + 'juniper/gesture.lua'
DEVICE_MODE = SCREENS + 'juniper/devicemode.lua'
ACTIVITY_LIST = SCREENS + 'juniper/activity.lua'
SETTINGS = SCREENS + 'juniper/settings.lua'
TIMEOUT = SCREENS + 'juniper/settings/screenTimeout.lua'
BRIGHTNESS = SCREENS + 'juniper/settings/screenBrightness.lua'
LIBRARY = 'opt/lib/luadraws.so.0.0.0'


def words(data):
    """A blob as little endian 32 bit words, for matching ARM instructions."""
    return list(struct.unpack_from('<%dI' % (len(data) // 4), data))


def drawing_mark_centres():
    """The centres of the drawing's star and house, and its glass, in the drawing's units."""
    source = (REPO / 'packages/silhouettes/src/models/touch.ts').read_text()
    centres = {}
    for name in ('Favorites', 'Home'):
        path = re.search(r"\{ name: '%s', [^\n]*?traced\('([^']*)'\)" % name, source).group(1)
        numbers = [float(n) for n in re.findall(r'-?\d+(?:\.\d+)?', path)]
        xs, ys = numbers[0::2], numbers[1::2]
        centres[name] = ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)
    glass = re.search(r'screen: \{ x: ([\d.]+), y: ([\d.]+), w: ([\d.]+), h: ([\d.]+),', source).groups()
    return centres, tuple(float(v) for v in glass)


def elf_sections(elf):
    """Section headers of a 32 bit little endian ELF, as name to (type, address, offset, size, link)."""
    shoff, = struct.unpack_from('<I', elf, 32)
    shentsize, shnum, shstrndx = struct.unpack_from('<HHH', elf, 46)
    raw = [struct.unpack_from('<10I', elf, shoff + i * shentsize) for i in range(shnum)]
    names = raw[shstrndx]

    def name(at):
        start = names[4] + at
        return elf[start:elf.index(b'\0', start)].decode()
    return {name(s[0]): (s[1], s[3], s[4], s[5], s[6]) for s in raw}, raw


def elf_functions(elf):
    """A module's function symbols, as name to (offset into .text, size)."""
    sections, raw = elf_sections(elf)
    _, _, symoff, symsize, link = sections['.symtab']
    strtab = raw[link][4]
    out = {}
    for at in range(symoff, symoff + symsize, 16):
        name, value, size, info = struct.unpack_from('<IIIB', elf, at)
        if info & 0xF == 2:  # STT_FUNC
            out[elf[strtab + name:elf.index(b'\0', strtab + name)].decode()] = (value, size)
    return out


def library_names(so):
    """The drawing library's table of Linux code and key name, found by the pair naming Off.

    The library's data segment is loaded at its file offset plus `0x8000`; a pointer is followed into
    the read only segment, loaded at offset 0. The table is walked both ways from `(116, PowerOffActivity)`
    for as long as an entry is a small code and a pointer to an identifier.
    """
    phoff, = struct.unpack_from('<I', so, 28)
    phnum, = struct.unpack_from('<H', so, 44)
    loads = [struct.unpack_from('<8I', so, phoff + 32 * i) for i in range(phnum)]
    loads = [(p[2], p[1], p[4]) for p in loads if p[0] == 1]  # vaddr, offset, file size

    def text(va):
        for vaddr, offset, size in loads:
            if vaddr <= va < vaddr + size:
                at = va - vaddr + offset
                s = so[at:so.index(b'\0', at)]
                return s.decode() if re.fullmatch(rb'[A-Za-z][A-Za-z0-9]{1,30}', s) else None
        return None

    def entry(at):
        code, pointer = struct.unpack_from('<II', so, at)
        name = text(pointer) if code < 0x300 else None
        return (code, name) if name else None

    seeds = [at for at in range(0, len(so) - 8, 4) if entry(at) == (116, 'PowerOffActivity')]
    assert len(seeds) == 1, seeds
    start = end = seeds[0]
    while entry(start - 8):
        start -= 8
    while entry(end + 8):
        end += 8
    return [entry(at) for at in range(start, end + 8, 8)]


def drawing_names():
    """The names of the keys on the drawing, read out of its model file."""
    source = (REPO / 'packages/silhouettes/src/models/touch.ts').read_text()
    return re.findall(r"\{ name: '(\w+)'", source)


@unittest.skipUnless(UNSQUASHFS, 'unsquashfs is not installed')
class TheRootFilesystem(unittest.TestCase):
    """The keys, the strip and the screen as the drawing library, the touch driver and the screens hold them,
    production only."""

    @classmethod
    def setUpClass(cls):
        lab.require(IMAGE)
        cls.tmp = tempfile.TemporaryDirectory()
        cls.rootfs = SquashfsReader(members(IMAGE)['harmony-image.squashfs'], cls.tmp.name)
        sources = [RENDER, TEST_SCREEN, INIT, STYLE, GESTURE, DEVICE_MODE, SETTINGS, TIMEOUT, BRIGHTNESS,
                   ACTIVITY_LIST]
        cls.text = {p: b.decode('utf-8') for p, b in cls.rootfs.each(sources).items()}
        cls.kernel = inflated_kernel(members(IMAGE)['uImage.bin'])

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def file(self, suffix):
        paths = [p for p in self.rootfs.names() if p.endswith(suffix)]
        self.assertEqual(len(paths), 1, suffix)
        return self.rootfs.cat(paths[0])

    # The keys

    def test_the_library_names_every_keypad_code_once_and_the_names_are_distinct(self):
        table = library_names(self.file(LIBRARY))
        self.assertEqual(len(table), 43)
        names = dict(table[8:])  # the first eight are F1 to F8, a desktop keyboard's
        self.assertEqual([c for c, _ in table[:8]], list(range(59, 67)))
        self.assertEqual([names.get(c) for c, _ in KEYPAD], [n for _, n in KEYPAD])
        self.assertEqual(len({n for _, n in KEYPAD}), 27)
        self.assertEqual([names.get(c) for c, _ in HOME_CONTROL], [n for _, n in HOME_CONTROL])
        self.assertEqual((names.get(FAVORITES), names.get(HOME)), ('Favorites', 'Home'))
        # The negative: a code beside the table's finds nothing, so the lookup is not merely lenient.
        self.assertNotIn(117, dict(table))

    def test_the_drawing_differs_from_the_firmware_in_two_spellings_only(self):
        drawn = drawing_names()
        self.assertEqual(len(drawn), 29)
        self.assertEqual({DRAWING_SPELLINGS.get(n, n) for n in drawn},
                         {n for _, n in KEYPAD} | {'Home', 'Favorites'})
        self.assertEqual(sorted(set(drawn) - {n for _, n in KEYPAD} - {'Home', 'Favorites'}), ['Dvr', 'Off'])

    # The strip

    def handler_body(self, handler):
        module = self.file('/clearpad.ko')
        sections, _ = elf_sections(module)
        value, size = elf_functions(module)[handler]
        start = sections['.text'][2] + value
        return words(module[start:start + size])

    def test_the_drawing_puts_the_star_and_the_house_inside_the_strip(self):
        juniper = self.handler_body('clearpad_irq_juniper01_work')
        strip, display = juniper[-1], 320
        left, right = 89, 150
        self.assertIn(0xE3590000 | left, juniper)
        self.assertIn(0xE3590000 | right, juniper)
        centres, (gx, gy, gw, gh) = drawing_mark_centres()
        placed = {}
        for name, (x, y) in centres.items():
            # Taking the glass as the display: pixels from its left edge, and the sensor height the
            # Juniper handler would read there, one unit a pixel and counting up past the top row.
            placed[name] = ((x - gx) * 240 / gw, display + (gy - y) * 320 / gh)
        for name, (px, raw) in placed.items():
            with self.subTest(mark=name):
                # The driver states no upper edge short of the sensor's reach, so there is none to test.
                self.assertGreater(raw, strip, 'inside the strip, past the top of the display')
        self.assertLessEqual(placed['Favorites'][0], left)
        self.assertGreater(placed['Home'][0], right)

    # The screen

    def test_the_screen_is_240_by_320_by_four_programs_and_the_codec_agrees(self):
        library = words(self.file(LIBRARY))
        pool = library.index(LIB_EVIOCGABS_X)
        self.assertEqual(library[pool + 1], LIB_EVIOCGABS_Y)
        self.assertEqual((library.count(LIB_MOV_R3_240), library.count(LIB_MOV_R3_320)), (1, 1))
        width, height = library.index(LIB_MOV_R3_240), library.index(LIB_MOV_R3_320)
        self.assertTrue(width < height < pool and height - width < 10, 'the Clearpad branch sets both')
        render = self.text[RENDER]
        self.assertEqual(re.findall(r'^SCREEN_WIDTH = (\d+)$', render, re.M), ['240'])
        self.assertEqual(re.findall(r'^SCREEN_HEIGHT = (\d+)$', render, re.M), ['320'])
        found = [m.start() for m in re.finditer(rb'ILl9341_240x320\0', self.kernel)]
        self.assertIn((240, 320), [struct.unpack_from('<HH', self.kernel, at + 26) for at in found])
        module = self.file('/clearpad.ko')
        sections, _ = elf_sections(module)
        value, size = elf_functions(module)['clearpad_irq_juniper01_work']
        start = sections['.text'][2] + value
        self.assertIn(RSB_320, words(module[start:start + size]))
        codec = (REPO / 'packages/config/src/screens/render.ts').read_text()
        self.assertEqual(re.findall(r'^\s*17: \{ width: (\d+), height: (\d+) \},$', codec, re.M), [('240', '320')])


if __name__ == '__main__':
    unittest.main()
