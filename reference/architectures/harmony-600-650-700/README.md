# Harmony 600, 650 and 700: the shared platform

The Harmony 600, 650, 665 and 700 are one remote in four versions. They look the same, take the same keys,
run the same program and read the same kind of configuration, and each shows colour on its screen; they differ in
the pictures Logitech drew (grey for the 600, colour for the others), in the batteries (the 700 charges its own), in how many devices Logitech lets a
person set up, and in which build of the firmware each runs. This folder states what they share, once;
each model's folder states only how it differs.

Logitech's client calls this **architecture 14**, codename Molson.

| model | folder |
|---|---|
| Harmony 600 | [harmony-600](../../remotes/harmony-600/README.md) |
| Harmony 650 | [harmony-650](../../remotes/harmony-650/README.md) |
| Harmony 700 | [harmony-700](../../remotes/harmony-700/README.md) |
| Harmony 665 | [harmony-665](../../remotes/harmony-665/README.md): an application 0.5 of its own, closest to the 650's 0.4; its face is the 700's |

**They share one face**: the same keys in the same places and the same form factor, with only the
model number near the bottom differing. The 600, 650 and 700 manuals give the same dimensions and
weight. So one drawing of the face serves the 600, 650 and 700, each printing its own model number.
**The Harmony 665 has the 700's face too**, apart from the logo.

## Skins

<!-- generated:skins -->
| skin | model | panel | max devices | favourite channel buttons | newest firmware the forum table knows |
|---|---|---|---|---|---|
| 66 | Harmony 700 | colour | 8 | 23 | 2.5.0 |
| 69 | Harmony 700 EMEA | colour | 8 | 23 | 2.5.0 |
| 71 | Harmony 600 | colour | 5 | 23 | 0.2 |
| 72 | Harmony 650 | colour | 8 | 23 | 0.2 |
| 73 | Harmony 600 EMEA | colour | 5 | 23 | 0.2 |
| 74 | Harmony 650 EMEA | colour | 8 | 23 | 0.2 |
| 75 | Harmony 665 | colour | 10 | 23 | 0.2 |

Generated from `MODELS_BY_SKIN` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

Skins 71 and 72 are what a Harmony 600 and a Harmony 650 report, 66 what a Harmony 700 reports, and 75 what a
Harmony 665 reports; 69, 73 and 74 are Logitech's service, which places 75 here as well. The max devices column
is Logitech's service too. The panel, favourites and firmware columns are a third party's,
[the comparison table of harmony-remote-forum.de](https://www.harmony-remote-forum.de/harmony_compare.php),
except the 600's colour panel, which Logitech's specification page states and the bench 600 shows where its manual
says monochrome, [its display](../../remotes/harmony-600/display.md).

## Shared, in one table

The screen, infrared and size rows are Logitech's manuals:
[the Harmony 600 user manual](https://support.myharmony.com/harmony-600-user-manual),
[the Harmony 650 user manual, 2010](https://www.logitech.com/assets/44635/3/harmony650-user-guide.pdf) and
[the Harmony 700 user manual, 2010 edition](https://cdn-cx-images.dynamite.myharmony.com/usermanuals/harmony700-usermanual-en.pdf).

| | value |
|---|---|
| processor | `PIC18F67J50`, 64 pins, no external memory bus, [the comparison of architectures](../README.md#two-ways-to-run-a-program); the device id is outside what a USB read reaches, so the part is read from the firmware and not from a remote |
| external flash | 2 MiB SPI, reporting flash id `15:1C`, on all four models; [memory.md](memory.md) |
| execution | the application is stored in external flash and copied into internal flash at `0x9000` to run; the configuration is read a few bytes at a time and never executed in place |
| user configuration | external `0x030000`, [memory.md](memory.md); container format 1.4 with 20 pointer slots, [the container](../../config-format/container.md) |
| screen | 1.5 inch, 128 by 128; [each model's display page](../../remotes/harmony-650/display.md) |
| keys | 54 scan codes, each raising a press, a repeat and a release, below |
| device mode | the centre key below the display, under the word "Devices"; there is no Devices key, [how a Harmony works](../../how-a-harmony-works.md) |
| clock on screen | **none** on the 600, 650 and 700: the ordinary screen has no time on it, and these configurations hold no timer that would redraw one, [how a Harmony works](../../how-a-harmony-works.md#what-the-screen-does-and-what-it-does-not) |
| long press | none |
| USB product id | `0xC122` for all four |
| battery voltage over USB | in millivolts, `READ_MISC` `0x0C` detail 1, see [usb.md](usb.md) |
| infrared | 2 transmitters, up to 50 ft, learning up to 200 kHz |
| size | 8.75 x 2.3 x 1.3 inch, 6 oz |

## Keys

A key is either on the **keypad**, bound by the activity and device maps, or one **the screen speaks
for**, whose meaning is whatever the current page draws beside it. On this architecture the two share no
scan code at all, in the Harmony 600's and 700's configurations read. The screen keys are the
four flanking the display and the three below it; each model's keys page has the codes.

A key raises three events and no others:

| event | when |
|---|---|
| press | the key goes down |
| repeat | the key is still down when a timer started at the press runs out |
| release | the key is let go |

**There is no long press.** Nothing in the firmware tells a short press from a long one, so a long press
action could only be imitated by a configuration binding a key's repeat, and Logitech's compiler binds the
activity keys' press alone. **Help waits longer**: the repeat timer is one value for every key and
another for Help, scan 3, starting at 10 and 50, each multiplied by 100 before the timer starts, so Help
waits five times longer before its repeat. Read on the Harmony 650's 0.2 build; the Harmony 600's
0.2 build is the same program, and the Harmony 700's builds are not read for this. The
timer's unit and whether the repeat keeps firing while the key is held are not read.

## How the models differ

| | Harmony 600 | Harmony 650 | Harmony 665 | Harmony 700 |
|---|---|---|---|---|
| panel | colour, by Logitech's specification page and the bench unit; monochrome, by its manual | colour, by its manual | colour, by the forum's table | colour, by its manual |
| power | AA cells | AA alkaline | not known | rechargeable NiMH AA, charged over USB with an AC adaptor |
| keypad backlight | white | yellow | not known | white |
| devices, Logitech's manual | 5 | 5 | not known | 6 in the 2009 edition, 8 in the 2010 edition |
| devices, Logitech's service | 5 | 8 | 10 | 8 |
| most devices a remote has run | 12 | 11 | 11 | 11 |
| firmware builds known | 0.2 | 0.2, and 0.4 in Logitech's package | 0.5 | 2.5 and 2.8 |
| model number in the build's version reply | 71 | 72 | 75 | 66 |
| the firmware's own screens in a configuration | 14 | 14 | 14, as the 650's | 19, the charging frames added |
| state variables in data memory | from `0xE10`, build 0.2 | from `0xE10`, build 0.2 | not known | from `0x900`, build 2.8 |
| parameter group 3, a light's four levels, in Logitech's compiles | 1, 3, 5, 32 | 10, 20, 8, 32 | 10, 20, 8, 32, as the 650's | 3, 5, 10, 32 |
| external `0x000000` | a stored copy of the application | erased but for a copy of the identity block's first bytes | erased but for a copy of the identity block's first bytes | the staging region an update installs from |
| hardware version reported | 1.1 | 1.2 | 1.4 | 0.0, field 1 of the version block `0x00` on 2.3, 2.5 and 2.8 |
| mode 0, the empty activity key's screen | "add an Activity" | "add an Activity" | the 650's key list byte for byte, its text not known | a charging battery; the placeholder is mode 4 |
| picture look in Logitech's compiles | monochrome, drawn in grey | colour, 2026 | colour, 2026 | colour, 2021 to 2026 |

The power, backlight and manual device rows for the 600, 650 and 700 are each model's manual; the 700's
2009 edition is [the Harmony 700 user manual, 2009 edition](https://www.manualslib.com/manual/96454/Logitech-Harmony-700.html).

**The Harmony 700's device count**: Logitech's manual says 6 in its 2009 English edition, "up to 6
devices" and "Maximum number of devices per account 6", and 8 in its 2010 edition, in
English "up to 8 devices" and "Maximum # of devices per account 8", as Logitech's
service does. So the figure was raised between the two editions, and a 700 runs eleven.

## The files

| file | what it holds |
|---|---|
| [memory.md](memory.md) | the shared memory map and its constants |
| [firmware.md](firmware.md) | images, builds, safe mode, the staging and reinstall routes |
| [usb.md](usb.md) | the command set, the identity, the write lists and rails |
| [compiler.md](compiler.md) | what Logitech's compiler writes into a configuration for these models |
| [misc.md](misc.md) | the rest |

## Not known

* Where the Harmony 665's application, a 0.5 build closest to the 650's 0.4, differs from 0.4, beyond the routines
  a configuration write needs, [its firmware page](../../remotes/harmony-665/firmware.md).
* Whether anything on the remote counts devices: each model has run more devices than Logitech's software allows,
  the 600 twelve and the 650, 665 and 700 eleven, the last device's keys and screen entry each sending its code. The
  firmware's infrared queue holds sixteen groups, [actions](../../config-format/actions.md#0x7c-is-a-per-device-delay-in-tenths-of-a-second),
  and a configuration's 128 state variables bind before that.
* Whether the light parameter group 3 sets is the keypad's on the 600, 650 and 665: it is the second light of the
  `0x1F` band `0xE9`, seen to be the keypad's backlight on a 700 on 2.8 alone, [the band](../../config-format/actions.md#on-arch-14-0x1f-band-0xe9-sets-the-screens-light-and-a-second-light).
* Whether the 700's screen differs physically from the 650's.
