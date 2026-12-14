# Harmony 600

An activity based infrared universal remote, its manual dated 2009, with a small colour screen above the
keypad, four keys beside the screen and three below it, and no touch panel. It runs on AA batteries and
controls up to five devices by Logitech's own word, in
[the Harmony 600 user manual](https://www.manualslib.com/manual/634914/Logitech-Harmony-600.html).

It is one of the models on one platform, the Harmony 600, 650, 665 and 700, which Logitech's own client
calls architecture 14. The 600, 650 and 700 share a face, a processor, a flash chip, a firmware program and a
configuration format, and they differ in the panel, the power supply, the device limit and the build of
firmware each runs. What they share is stated once in
[the architecture folder](../../architectures/harmony-600-650-700/README.md), together with a table of how
they differ; this folder states what is the 600's own. Its manual calls the screen monochrome, but it shows colour and Logitech's specification page lists a 65,000 colour
display, [display.md](display.md); Logitech drew its own pictures for the 600 in grey. Its drawing is the one the 650
and 700 take by reference, [keys.md](keys.md).

## Skins

<!-- generated:skins -->
| skin | model | regional twin | architecture | panel | touch | newest firmware the forum table knows |
|---|---|---|---|---|---|---|
| 71 | Harmony 600 | Harmony 600 EMEA | 14 | monochrome | no | 0.2 |
| 73 | Harmony 600 EMEA | Harmony 600 | 14 | monochrome | no | 0.2 |

Generated from `MODELS_BY_SKIN` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

A skin is the number Logitech gives a model in one region. Skin 71 is the one a 600 reports over USB, in
its USB release number `0x1071` and in its version block. Skin 73 is the European 600, as Logitech's service
lists it. Logitech's compiles for both skins draw their screens in the same grey look. The firmware
column is a forum's table, a third party's; Logitech names a newer version, [firmware.md](firmware.md).

**The model number the remote reports is its firmware's own constant, and a configuration may state the
other one.** The 0.2 build reports 71 in its version reply, from `0x11964`, and `0x1071` in its USB device
descriptor, where the Harmony 650's 0.2 build reports 72 and `0x1072`; that is the one difference in
meaning between the two builds. Of Logitech's two compiles read for this model, one states 71 and the other
73, in base slot 1, and a remote reporting 71 runs a Logitech compile stating 73. The 0.2 build's section seeker is
never asked for base slot 1, so the remote does not fetch the number that way; a read bypassing the seeker
is not ruled out.

The SDK's configurations state the number the remote reports, 71. With 71 the 600 shows "Turning system off"
briefly on All Off, which a configuration stating 73 does not show, and not on leaving the cable,
[behaviour.md](behaviour.md).

## Key numbers

What the 600 shares with the 650 and 700, the processor, the 2 MiB flash chip, the USB product id, where
the configuration sits, a screen without a clock and no long press, is in
[the architecture's README](../../architectures/harmony-600-650-700/README.md#shared-in-one-table). These
are the 600's own:

| | value |
|---|---|
| firmware | 0.2: the application is 70336 bytes, entry `0x1A26E` |
| hardware version | 1.1 |
| screen | 1.5 inch, 128 by 128 pixels, colour, though the manual says monochrome, [display.md](display.md) |
| keys | 54, in a matrix whose four columns hold 14, 14, 13 and 13, [keys.md](keys.md) |
| devices | 5 by Logitech's statement; the remote **runs a sixth**, [features.md](features.md) |
| model number reported | 71 |
| power | AA batteries, no charger, by the manual |
| flash chip | 2 MiB, which the manual gives as "Memory Amount 2MB" |
| state variables on the cable | **live**, from `0xE10` on build 0.2, the clock ticking between two reads, [memory.md](memory.md) |

## The files

| file | what it holds |
|---|---|
| [keys.md](keys.md) | every key, its scan code, the drawing the 650 and 700 borrow |
| [display.md](display.md) | the colour panel the manual calls monochrome, the raster, what the screen shows and does not show |
| [features.md](features.md) | device limit, activities, favourites, help, delays, settings |
| [behaviour.md](behaviour.md) | device mode, Help, what a saved delay does at start, the Off screen, six devices |
| [hardware.md](hardware.md) | processor, flash, battery, transmitters, backlight, size, the tilt sensor |
| [memory.md](memory.md) | where the 600 differs from the architecture's memory map |
| [firmware.md](firmware.md) | version 0.2 and how it differs from the 650's, safe mode |
| [usb.md](usb.md) | identity on the bus and what the 600 answers |
| [misc.md](misc.md) | everything else |

## Not known

* Whether a skin 73 remote differs from skin 71 in anything but the region and its keypad printing.
* Any firmware for this model other than 0.2: Logitech's version list names 0.3, [firmware.md](firmware.md).
* Whether the remote counts devices at all: it runs six where Logitech states five.
