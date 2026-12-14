# Harmony 700: features

What the 700 offers a person and what Logitech's software lets them set: how many devices, the activity
keys, favourite channels, help, delays and the remote's own settings. Most of this comes from Logitech
rather than from the remote, and each statement says so where it does.

## The capability fields

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 66 | 8 | 23 | yes | yes | no | no |
| 69 | 8 | 23 | yes | yes | no | no |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

**Max devices** and **favourite channel buttons** are Logitech's service, `MaxDevicesPerAccount` and
`MaxFavoriteChannels`; **long press** is Logitech's service too, which declares none for this model. The other three
columns are a [forum table's](https://harmony-remote-forum.de/harmony_compare.php), a third party's.

## What Logitech's service states

Logitech's service, asked for the capabilities of a skin 66 product through
`UserAccountDirector/GetProductCapabilities2`, states what follows.

| | value |
|---|---|
| product family | Molson, compiler architecture 14 |
| max devices | 8 |
| max favourite channels | 23 |
| max activities | not stated |
| display | colour, 2 by 2 |
| settings and defaults | screen lit 20, tilt sensor on, Remote Assistant on |
| capabilities stated | the Harmony 650's list exactly: Activities, FavoriteChannels, RemoteSettings, ColourDisplay, ActivityCompiledRemoteButtonMapping, PartiallySetupActivities, LocaleEnabled, DeviceDelay, ActivityMapping, SupportActivitySequence and ButtonSequences, LeaveDevicesPoweredOn, SupportsMHAssist, the SmartTV, Apple TV and Roku activities, video calling and the watch app, and `FavoriteChannelImageScaller`, spelt so by the service |

## Devices: Logitech's figures, and what the remote runs

* **8**: Logitech's service, `MaxDevicesPerAccount`, and the classic client's table.
* **8**: the [manual's 2010 edition](https://cdn-cx-images.dynamite.myharmony.com/usermanuals/harmony700-usermanual-en.pdf), "you can set up the Harmony 700 to control up to 8 devices" and "If you have already set up 8 devices (the maximum number of devices for the Harmony 700), the option for adding devices will not be available".
* **6**: the [manual's 2009 edition](https://www.manualslib.com/manual/96454/Logitech-Harmony-700.html) in English, "configure the Harmony 700 to control up to 6 devices", page 4, and its Product Specification, "Maximum number of devices per account 6".

So **the two vendor figures are two editions**: the 2009 manual says 6, and Logitech's own 2010 manual
agrees with the service on 8. The Harmony 650 has the same kind of disagreement, 5 against 8.

**The remote does not hold to six, nor to eight**: a configuration of seven devices runs on a 700, the seventh
switched on, set three times and switched off by the activities that use it, and one of eleven runs on a 700 on 2.8,
the eleventh, bottom left on the device list's third page, sending its codes from its keys and its screen entry.
Whether anything on the remote counts devices is not known.

## Activities

* three activity keys, Watch TV, Watch a Movie, Listen to Music, plus More Activities, per Logitech's manual
* how many activities a 700 may hold: **not stated** by the service or the manual
* an activity key with no activity enters mode 4, the "add an Activity" placeholder

## Favourite channels

* Set up in Logitech's software and shown on the Watch TV activity's screen, per Logitech's manual, page 9.
* **23**, Logitech's service, `MaxFavoriteChannels`.
* How a favourite's sending is built on the 700 is not known; it is read on the Harmony One only. How an activity
  shows favourites, those of the one device that changes its channels, is read on the Harmony 650,
  [its features page](../harmony-650/features.md#favourite-channels).

## Help and delays

* Help, and advanced help after holding it for five seconds, where the **Inter-Device Delay** is changed on
  the remote: the same text as the 600's manual, pages 8 and 21 of Logitech's manual for the 700.
* The **power on delay** in the configuration is in force straight after a write: raised from 60 tenths to
  90 and put back on a 700, and **both heard** on the air.
* A delay saved on the remote wins over the configuration's at every start, on a 700 on 2.8 as on the Harmony 600:
  a power on delay lowered by 2.0 s with Help held on a configuration the SDK builds is heard 2.0 s shorter, and
  still after the batteries are taken out and put back, [the compiler page](../../architectures/harmony-600-650-700/compiler.md#the-menu-built);
  [the architecture's memory page](../../architectures/harmony-600-650-700/memory.md) has the settings store. A
  delay saved on a 700 on 2.8 through a delay fixing menu sits in its settings store, and the settings write clears
  it, [usb.md](usb.md#what-a-700-answers). On Logitech's 700 configurations every delay variable, 10 of 10, is saved
  and has a restore list, as on the 600, but the restore hangs off list 2, whose shape is the 600's list 1, while the
  700's list 1 is another list. Which list the 2.8 build runs at start, and its restore path, are not read.

## Settings

* How long the screen stays lit, "Glow Timing", per Logitech's manual; Logitech's service gives a default of 20.
  With it at 40 a 700 on 2.8 goes dark, screen and keypad together, about 40 seconds after Exit off the cable and off
  its charger, timed by eye, and with it at 15 after 15 seconds, [display.md](display.md).
* Tilt sensor: the remote "senses when you pick it up", per Logitech's manual; Logitech's service gives it on by
  default. A 700 on 2.8 with it off stays dark when picked up, and with it on lights when picked up, every time,
  [hardware.md](hardware.md#a-sensor-for-being-picked-up).
* Remote Assistant, on by default by Logitech's service. On every Logitech compile for the 700 the Assistant's "Turn
  off Assistant" key writes a variable to 1, and leaving "USB Connected" restores the running activity's keys only
  while that variable is 0; no compile with the Assistant off is read. A configuration built by the SDK with the
  setting on builds the Assistant on that same variable. On a 700 on 2.8 holding one, the variable, one byte at data
  memory `0x900` plus its number while that number is below the state table's narrow count (variable 26, at `0x91A`,
  in that build), reads 0 before a start; a start shows the Assistant's screen; after Turn off Assistant it reads 1;
  All Off then shows no Assistant screen and it still reads 1.
* Leave devices on when switching activities: Logitech's service states `LeaveDevicesPoweredOn`; how it compiles is
  read on the Harmony 650.

## Learning

"IR Learning Yes (Up to 200 Khz)", through the "Learn IR" feature of Logitech's software, in Logitech's manual and
its Product Specification. **Its 2.5 and 2.8 builds learn as the Harmony 650's 0.2 does**: the session, the capture
and the reports are the same instructions with their data moved, so the sender and reader that serve the 650 serve
it, [the platform's usb page](../../architectures/harmony-600-650-700/usb.md#the-same-session-on-every-build-read).
**A 700 on 2.8 learns**: a code learned from a set top box's own remote, two presses agreeing, matches a Harmony
650's capture of the same key, first frames within 10 microseconds.

## Not known

* The device limit the remote or today's software actually enforces, past the seven a 700 runs.
* How many activities a 700 holds.
* How favourites and sequences are built on the 700's own compiles.
