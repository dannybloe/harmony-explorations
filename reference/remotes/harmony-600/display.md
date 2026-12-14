# Harmony 600: display

A 1.5 inch screen of 128 by 128 pixels, with no touch, **which shows colour** although Logitech's manual calls it monochrome. It shows activities,
devices and their commands as items beside the four keys that flank it, a page counter, and words above
the three keys below it. **It shows no clock**: none of the Harmony 600, 650 and 700 has the time on its
screen, [how a Harmony works](../../how-a-harmony-works.md#what-the-screen-does-and-what-it-does-not).

The configuration stores every picture in colour, the same way as for the 650 and 700, and the bench 600 shows
those colours: a page stated orange was seen reddish or orange, a page stated blue was seen blue. Logitech drew every
picture of its 600 compiles in grey, so on a Logitech setup the screen looks monochrome. The SDK draws the 600 in
colour, as it draws the 650, below.

## The panel

<!-- generated:display -->
| field | value | from |
|---|---|---|
| raster | 128 by 128 pixels | `SCREEN_SIZES` in `packages/config/src/screens/render.ts`, measured from the configurations' full screen pictures |
| raster on the drawing | 128 by 128 | `h600.ts`, which must agree with the row above |
| panel | colour | `packages/base/src/models.ts` |
| touch | no | `packages/base/src/models.ts`, and `touch` on the drawing's screen is no |

Generated from `packages/config`, `packages/usb` and the drawing by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

| | value |
|---|---|
| size | 1.5 inch diagonal, "LCD Size" in Logitech's manual |
| resolution | 128 by 128, "LCD Resolution" in the manual; the full screen pictures of this architecture's configurations measure the same |
| panel | **colour**: Logitech's specification page for the 600 lists a 65,000 colour display of 1.5 inch and 128 by 128 pixels, as its pages for the 650, 665 and 700 do, while the 2009 manual says "LCD Screen Monochrome"; **seen in colour** on the bench 600 on 0.2: with an SDK build whose pages state colours, the Extra page, stated orange, was reddish or orange, and the Denon's Inputs page, stated blue, was blue. The activity icons and the words, drawn white, were white |
| what a colour becomes on the panel | an earlier reading saw a green, `0x0446`, as "gray but not very dark"; how far the panel's colours depart from the stated ones is not measured |
| pixel format in the configuration | two bytes a pixel, RGB565, high byte first, **the same as the colour models**; over 15 raw pictures, 43 distinct low bytes and 96 high bytes, only 3.3% grey |
| picture look in Logitech's compiles | the monochrome look, five pictures, for skins 71 and 73. A 600 compile also holds the five of the 700's colour looks. The look goes with the model and not the compile's year: one of the two 600 compiles read comes from Logitech's current service and still draws its own |
| how Logitech's pictures are drawn | all grey, within one step on every pixel, using the full depth of shades: what their artists drew for, while the panel shows colour |
| what the firmware sends | every pixel unchanged, two bytes in stored order, through one row writer, `0x130B6`, with no arithmetic between; the panel set up selects sixteen bits per pixel, `3A 05`, at every start, so what a colour looks like is decided in the display module. The same code as the Harmony 650's 0.2 |
| the panel's first identity byte, data memory `0x384` | 0, as on the Harmony 650, so the set up takes the variant for anything but 1; whether 0 is an identity or a byte left unwritten the firmware does not say |
| how long it stays lit | "Glow Timing", set in Logitech's software, by the manual. On Logitech's 600 compiles the screen light timer carries the glow time, as on the Harmony 650, where it is the configuration's timer 1. On a 600 on 0.2 the screen of an SDK built configuration went dark after 20 seconds with 20 stated, and after 14 seconds, in a quick fade, with 15; with 40 stated it went dark after about 20 seconds, which neither the build, holding the 40 where Logitech's compiles put the screen time, nor the 0.2 firmware, where no cap was found, explains |

## What the screen shows

The manual's "What's on the Harmony 600's screen", pages 6 and 7, lists these.

* **An activity's commands**, beside the side keys, paged with the arrows below the screen.
* **A device list** under the centre key's "Devices", four devices to a page, one in each corner; the
  manual's picture shows the list with "Activity" written at the bottom. How device mode works is
  [behaviour.md](behaviour.md) and [how a Harmony works](../../how-a-harmony-works.md).
* **Favourite channels** on the Watch TV activity's screen, with icons.
* **The IR status indicator**, which "flashes whenever an IR command is being sent". Where it appears on
  a 600 is not known.
* **The page counter** `n/m` in the upper right corner.
* **Help's questions**, such as "Did that fix the problem?", page 8.

A second device list, laid out in two rows, is compiled into every configuration of this architecture and
nothing on the remote opens it; on the 600 its pages draw a single dashed line where the 650 and 700 draw
a cross.

**Mode 0**, the screen an activity key with no activity opens, reads "Use the Harmony setup software to
add an Activity on this button", with "Exit". The Harmony 650 shares it; the 700's mode 0 is a
charging battery instead.

**The firmware's own screens are fourteen** at the front of the configuration's mode table, as on the
Harmony 650, where the 700 has nineteen. They are "add an Activity on this button" and "add
Activities" 0 and 1, USB Connected and Low Battery 2 and 3, a blank, Insert batteries and Unable to charge
4 to 6, Update Successful, Upgrade Successful and a blank 7 to 9, and Ready to learn, Command Received, a
blank and Terminate Entry 10 to 13. The thirty screens of the status codes follow from mode 14, "Go to
Website / to update settings" first.

**"Turning system off"**, the Off screen, shows briefly on All Off when the configuration states model
number 71 and not on leaving the cable; with a configuration stating 73 it does not show,
[behaviour.md](behaviour.md).

## How the SDK draws for the 600

**A configuration the SDK builds draws the 600 as it draws the Harmony 650**: each of the three states, the menus, a
device's pages and an activity's screens, on a colour of its own, the 650's state colours, with the corner patch and
the corner program of that colour, the same pictures and icons, and the letters' edges blended into the colour under
them. A subscreen with no colour of its own is a shade of the screen above, as on the 650.

**A background of the person's choice** gives the three states as on the 650: a document's `BackgroundColour` becomes
the device state's colour and the other two a step of blue from it, held to the same rule, white text readable on it.
A page's own colour is kept as the document states it.

**What stays the 600's own is what is no look**: its skin, the model number 71 its configurations state, the firmware
build 0.2 the writer takes, and the "Turning system off" screen that number shows. Logitech's grey pictures, the
monochrome look, are read on Logitech's compiles for the 600 and drawn by no build of the SDK, which builds on an
empty configuration of its own and refuses one of Logitech's compiles as a donor.

On the panel, blended letters looked better than the same screens unblended, seen on a build that drew every state in
one grey.

## Not known

* Whether the IR status indicator appears on a 600, and where.
* How long the screen stays lit on a Logitech compile for the 600, timed on the remote.
* Whether any battery picture is ever drawn on a 600.
* How closely the panel's colours follow the stated ones.
* How a whole build in the 650's state colours looks on the 600: the bench 600 has shown a page stated orange and one
  stated blue, not every screen in those colours.
