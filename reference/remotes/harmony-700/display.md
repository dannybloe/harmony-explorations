# Harmony 700: display

A 1.5 inch colour screen, 128 by 128 pixels, with no touch, laid out as the 600's and 650's are: items
beside the four keys that flank it, a page counter, and words above the three keys below it. **It shows no
clock**, as none of the three does, [how a Harmony works](../../how-a-harmony-works.md). What sets the 700's
screen apart is a **charging battery**, drawn while it charges.

## The panel

<!-- generated:display -->
| field | value | from |
|---|---|---|
| raster | 128 by 128 pixels | `SCREEN_SIZES` in `packages/config/src/screens/render.ts`, measured from the configurations' full screen pictures |
| raster on the drawing | 128 by 128 | `h700.ts`, which must agree with the row above |
| panel | colour | `packages/base/src/models.ts` |
| touch | no | `packages/base/src/models.ts`, and `touch` on the drawing's screen is no |

Generated from `packages/config`, `packages/usb` and the drawing by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

| | value |
|---|---|
| size | 1.5 inch diagonal, "LCD Size", in Logitech's manual |
| resolution | 128 x 128 |
| colour | "LCD Screen 65,000 Color", in Logitech's manual |
| pixel format in the configuration | two bytes a pixel, RGB565, high byte first |
| picture look in Logitech's compiles | **two colour looks** on skin 66: that of 2021 and 2023, and that of 2026, which the 650 shares |
| how long it stays lit | "Glow Timing", set in Logitech's software; in the configuration it is the screen light timer, as on the 650. A key press runs it where the firmware's charger flag is set, runs no timer where a USB host has addressed the remote, runs ten seconds where the battery level is 2, which it falls to at or below 2475 mV on 2.8, [the battery](../../architectures/harmony-600-650-700/firmware.md#the-battery), and the glow time otherwise, [the timer table](../../config-format/state.md#base-slot-12-the-timer-table). A 700 goes dark about 20 seconds after the last key, judged by eye; on 2.8, with the glow time at 40, about 40 seconds after Exit off the cable and off its charger, screen and keypad together, timed by eye. From that dark screen Help lights the screen and not the keypad, and Exit lights both |

## What the screen shows

Logitech's manual for the 700, pages 6 and 7, describes the same screen as the 600's: an activity's commands beside the
side keys, the device list under the centre key's "Devices", favourite channels on Watch TV, an **IR
status indicator** that "flashes whenever an IR command is being sent", and the page counter in the upper
right corner. The device list's layouts, four to a page in the corners and a compiled two row
list nothing opens, are the architecture's.

**Modes 0 to 3 are a charging battery.** On the 700 the first four modes of the configuration draw no
text, only a battery under a lightning bolt filled a quarter, a half, three quarters and full, and each sets
one state variable to 1; mode 9 draws a full battery with a tick, and "Please charge your remote", mode 8,
an empty battery with a forbidden sign. The "add an Activity" placeholder an empty activity key opens is
mode 4 instead.

**When the charging battery shows.** Only on a charger, never on a computer: the firmware shows the charging
screens after a test of the cable's data lines passes, which a computer never lets run, because a host that
addresses the remote stops the test. On one USB charger they showed instead of "USB Connected", and
on a phone charger none showed; neither charger's lines were measured, so which chargers pass is an
inference from the code, [hardware.md](hardware.md).

**The firmware's own screens are nineteen** at the front of the configuration's mode table, where the 600
and 650 have fourteen, in Logitech's compiles read. They are the four charging frames 0 to 3,
"add an Activity on this button" and "add Activities" 4 and 5, USB Connected and Low Battery 6 and 7,
"Please charge your remote" 8, a blank, Insert batteries and Unable to charge 9 to 11, Update Successful,
Upgrade Successful and a blank 12 to 14, and Ready to learn, Command Received, a blank and Terminate Entry
15 to 18. The status codes' thirty screens follow from mode 19. The architecture's
[misc.md](../../architectures/harmony-600-650-700/misc.md) has the keys each of them takes. **Four timers
of 2 seconds each**, on the 700 alone, enter the frames in turn, 1, 2, 3 and back to 0, which is the
battery filling up.

**The battery pictures are the model's.** Logitech's five 700 compiles of 2026 draw them byte for byte alike,
"Please charge your remote" being the Harmony 650's battery blank picture exactly, and the two older compiles,
of 2021 and 2023, draw the same subjects in other artwork, by eye.

**"Turning system off"**, the Off screen, shows for a moment on All Off when the mark it waits for is 1,
and not when it is 0; [behaviour.md](behaviour.md) has the detail.

## The clock it keeps and does not show

The 2.8 build keeps the clock where the 0.2 builds do, in the first seven state variables, which sit at
`0x900 + n` on this build, and a read of data memory over USB finds the clock there. So a clock on this
model is checked by reading memory over USB, since there is nothing to look at.

## Not known

* The colour of a 700's panel, as seen.
* Whether the IR status indicator appears, and where.
