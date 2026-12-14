# Harmony 650: display

A 1.5 inch colour screen, 128 by 128 pixels, with no touch. It shows activities, devices and
their commands as items beside the four keys that flank it, a page counter, and words above the three
keys below it. **It shows no clock**, below.

## The panel

<!-- generated:display -->
| field | value | from |
|---|---|---|
| raster | 128 by 128 pixels | `SCREEN_SIZES` in `packages/config/src/screens/render.ts`, measured from the configurations' full screen pictures |
| raster on the drawing | 128 by 128 | `h650.ts`, which must agree with the row above |
| panel | colour | `packages/base/src/models.ts` |
| touch | no | `packages/base/src/models.ts`, and `touch` on the drawing's screen is no |

Generated from `packages/config`, `packages/usb` and the drawing by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

| | value |
|---|---|
| size | 1.5 inch diagonal, "LCD size" in Logitech's manual |
| resolution | 128 x 128 pixels, by the manual and by the configurations' full screen pictures |
| colour | "65,000 colors", by the manual. Configurations compiled for skin 72 carry the colour look |
| touch | no: the manual describes keys only |
| pixel format in the configuration | the architecture's, [RGB565 high byte first](../../config-format/screens.md#the-picture-bank), a letter's pixel as a picture's. One loop clocks each byte from flash to the panel in stored order, with no swap and no buffer. **It says nothing about the panel**: the Harmony 600, whose manual calls its screen monochrome, carries the same format |
| how the panel is set up | sixteen bits a pixel, `3A 05`, sent at every start; the controller's BGR bit set, `0x36 0x48`; one of two set up variants chosen by the controller's first identity byte, which reads 0 on a 650. Which half of a pixel the panel takes as red is **not known** |
| how long it stays lit | timer 1 of the configuration, which is MyHarmony's `GlowTime`: 8 seconds as Logitech compiled it, and dark after six or seven; written as 20 it stayed lit about 20 seconds, as 10 about 10, and as 6 on 0.4 about 4, timed by feel. By the configuration a key press starts no timer where the firmware's variable 16 is 1, and timer 3, ten seconds, where its variable 9, the battery level, is 2, which it falls to from 2101 to 2200 mV, read at the 650's own addresses on 0.2 and 0.4, [the timer table](../../config-format/state.md#base-slot-12-the-timer-table) and [the battery](../../architectures/harmony-600-650-700/firmware.md#the-battery) |

## What the screen shows

From Logitech's manual, page 3, and from the configurations, which are Logitech's compiler's statement
of every screen:

* **An activity's commands**, four to a page, one beside each corner key, and paged with the arrows
  below the screen. Labels of one line sit at y 40 and 90.
* **A device list**, four devices to a page, one in each corner, under the centre key's "Devices",
  [how a Harmony works](../../how-a-harmony-works.md). A second, two row device list is compiled into
  every configuration of this architecture and **nothing on the remote opens it**.
* **The page counter** `n/m` in the upper right corner. **Any screen the remote enters opens on its first
  page**, going back to one included,
  [entering a mode](../../config-format/modes-and-keys.md#entering-a-mode).
* **A page of an activity's favourite channels**, behind a "Favorite Channels" entry among its commands,
  with "Commands" in its first corner going back, [the favourites
  page](../../architectures/harmony-600-650-700/compiler.md#a-page-that-opens-another-the-favourites-page).
* **An infrared status indicator** that "flashes in the bottom right corner whenever command is being
  sent", in the manual's words: a small mark at 114, 112, drawn by programs switching on state variable 17,
  which is the sending flag, and seen on a 650 while it sends.
* **A start up screen** for an activity, "Starting" and its name at the top and three fixed lines from
  y 82 asking to keep the remote pointed at the system, also for an activity the SDK builds. Logitech's compiler draws the title on one line up to 126 pixels wide and
  breaks one of 130, so it breaks somewhere from 127 to 130 on this model.
* **Off**, "Turning system off", shown briefly on All Off and then the menu.
* **The Remote Assistant** after an unplug and when an activity starts, per the manual; on a 650 it reads
  `If any devices are still On press "Help" now`.
* **The introduction tour**, ten screens from `Welcome to your Harmony 650 remote`, after the first sync
  per the manual, and after a write unless the configuration skips it.
* **Status screens** for a configuration the remote rejects, the architecture's 35, drawn from the status
  screen library at external `0x020000`; the thirty status screens a configuration carries itself are
  **never drawn**, as far as the 0.2 firmware's code reads.
* **The firmware's own fourteen screens**, among them "USB Connected", Low Battery, Insert batteries,
  the learning screens and the two "add an Activity" placeholders, entered only by the configuration's
  own lists. What they are on all three models is in
  [the architecture's misc.md](../../architectures/harmony-600-650-700/misc.md). Mode 1 is "add
  Activities", which Logitech's compile of a setup with no activity opens from More Activities.
* **The sync screen**: while Logitech's software writes a configuration, the USB symbol between two curved
  arrows, where a write of the drop, the erases, the flash writes and the restart alone, with no
  `WRITE_MISC` selector `0x0A`, leaves "USB Connected" up. One of the firmware screens above draws it.
  Logitech's write template for the Harmony 700 asks for that screen at the start of its write, and that the
  650 is asked the same way is an inference, since the 650's own template is not in the client,
  [what asks and what draws it](../../architectures/harmony-600-650-700/usb.md#write_misc-selector-0x0a-starts-an-entry-of-the-configuration).

**A configuration carries 18 or 19 of nineteen pictures**, each byte identical on every compile for this
skin that holds it, among them the single item and crossed four corner backgrounds and the bars.
Six are a fill or a band of one coloured rows, drawn by rule; the curved backgrounds, the start up
picture, the corner mark and the firmware screens' battery and USB pictures are designed images, and
**none is a device or activity icon**, so Logitech's 650 draws none; a build of ours draws an activity's icon in front of its name in the list of activities, 14 pixels high, 6 before the name, in the name's colour. Four of the pictures are drawn only by
programs switching on state variable 17: a small mark at 114, 112 and three patches in the colour of the
background under it. **The mark is the infrared indicator above**, not a battery gauge.

**Fonts**: a font set holds only the letters its screens use, 76 codes each with between 13 and 66
filled. Which typefaces they are is not named anywhere. **They fall into nine faces**: 15 pixels high
with a stroke of one pixel or two; 14 with one, or with two and the capitals starting on row 1 or lower;
13 with two or one; 11; and 10. A compile holds 17 to 19 sets, every one starting at code 1. Logitech's
letters are one bit: each set holds one ink and at most one shadow colour, four pairs in all, `0xFFFF`
over `0x3186`, `0xFFFF` over `0x0000`, `0xD6BB` over `0x3186` and the bars' `0x2104` with no shadow, so no
letter is blended into what is under it.
Four measurements tell the faces apart: the height, whether the glyphs carry a shadow, the stroke as the
median run of ink along a row, 85 to 87 percent of runs being one pixel in a one pixel set against 1 to 9
percent in a two pixel set, and on the 14 pixel bold sets the row a capital starts on. The 13 pixel face
with a one pixel stroke is Help's: its texts are all Help's. And a set never shares a glyph with another:
Logitech carries a copy per set, 729 glyphs on one compile.

**How the firmware draws a letter**, read in the 650's 0.2 build: the font select keeps only the chosen
set's address, and each character is found by the pointer at `3 + 3 * (code - 1)` and decoded by the
picture routine, so a glyph several sets point at draws as an own one. The set's first code byte is
ignored, the firmware always subtracting 1, and a glyph's row ends only at a `0x80`.

**Where a picture or a page list sits is not read as a position**: the firmware reaches each through its
pointer, read on four images of this architecture; on a 650, a configuration with all 18 pictures
and all 437 page lists moved drew every screen as before.

## What the screen does not show

**No clock.** The ordinary screen of the Harmony 600, 650 and 700 has no time on it. The manual's account
of what is on the screen names none, and these models' configurations hold no redraw timer,
every timer but a device's being the firmware's. The remote keeps a clock all the same: the first
seven state variables, which every restart of the 0.2 build resets to the configuration's stamp, as a
650's memory read over USB shows. So a wrong stamp is **invisible on this remote** and is checked by
reading its memory, never by looking at it.

Nor does Logitech's configuration draw device or activity icons, above; ours draws an activity's icon in its list. Whether it shows anything else, such as a volume or
channel readout, is not known.

## Not known

* Whether any battery picture is ever drawn on the 650.
* Timer 3, the other arm of the screen light pair, timed on the remote: by the configuration ten seconds after a
  key press while the battery level is 2, [how long it stays lit](#the-panel).
* Whether the light the configuration's parameter group 3 sets is the keypad's on a 650, as it is on a
  Harmony 700 on 2.8, [hardware.md](hardware.md).
* Whether "Application Terminated", the one status screen whose route the firmware's code leaves open, can be
  reached.
* Why, once, after a write setting the light to 20 seconds, the screen stayed black after unplugging until the
  batteries came out; one occurrence in two writes.
