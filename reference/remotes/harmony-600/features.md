# Harmony 600: features

What the 600 offers a person and what Logitech's software lets them set: five devices, activities on
three dedicated keys and a list, favourite channels on the Watch TV screen, Help, four kinds of delay and
a few remote settings. Most of this comes from Logitech rather than from the remote, and each statement
says so where it does: Logitech's manual, Logitech's service, a third party's comparison table, and where
the remote itself was tried, what it did.

## The capability fields

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 71 | 5 | 23 | yes | yes | no | no |
| 73 | 5 | 23 | yes | yes | no | no |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

**Max devices** and **favourite channel buttons** are Logitech's service, `MaxDevicesPerAccount` and
`MaxFavoriteChannels`. **Long press** is Logitech's service too: its product list declares none for this
model. The other columns are a forum's table, a third party's.

## What Logitech's service states

Asked for a skin 71 product through `UserAccountDirector/GetProductCapabilities2`:

| | value |
|---|---|
| product family | Molson, compiler architecture 14 |
| max devices | 5 |
| max favourite channels | 23 |
| max activities | not stated |
| display | monochrome, 2 by 2 |
| settings and their defaults | screen lit 20, tilt sensor on, Remote Assistant on |
| capabilities stated | Activities, FavoriteChannels, RemoteSettings, ActivityCompiledRemoteButtonMapping, PartiallySetupActivities, LocaleEnabled, DeviceDelay, ActivityMapping, SupportActivitySequence and ButtonSequences, LeaveDevicesPoweredOn, SupportsMHAssist, the SmartTV, Apple TV and Roku activities, video calling and the watch app |
| capabilities the 650 and 700 state and the 600 does not | ColourDisplay and `FavoriteChannelImageScaller`, spelt so by the service |

The display row is Logitech's word for what the remote shows: a monochrome screen, where the Harmony 650 and
700 state colour. The 600's screen shows colour all the same, [display.md](display.md).

## Devices

**Five**, and Logitech agrees with itself: the manual says "configure the Harmony 600 to control up to 5
devices" and its Product Specification "Maximum number of devices per account 5", and the service's
`MaxDevicesPerAccount` is 5. This is the one model of the three on this architecture where manual and
service agree; the 650's manual says 5 against the service's 8, and the 700's 6 against 8,
[the architecture's README](../../architectures/harmony-600-650-700/README.md#how-the-models-differ).

**The remote does not hold to five.** A configuration of six devices runs on a 600, and the sixth device's
codes are sent from an activity's start, from All Off and from its own device page, which the Devices
screen reaches. A configuration of twelve runs too: the device list shows all twelve on three pages, and the
twelfth, bottom right on the third, sends its codes from its keys and its screen entry. Whether anything on the
remote counts devices is not known. The SDK takes up to sixteen, the groups the firmware's infrared queue tells
apart, with the configuration's state variables counted first, as on the 650, 665 and 700.

A configuration has a ceiling of its own, at most 128 state variables; the device count binds first on
every configuration measured, and Logitech's two 600 configurations read hold 66 and 74 state variables.

## Activities

* three activity keys, Watch TV, Watch a Movie, Listen to Music, plus More Activities, which "opens a list of all Activities on the remote screen", in the manual's words
* how many activities a 600 may hold: **not stated** by the service or the manual. Every model with a screen took seven when Logitech's service was asked to copy seven into it, [how a Harmony works](../../how-a-harmony-works.md#a-remote-with-no-screen-holds-exactly-one-activity); whether that holds for a 600 is not known
* which activity each activity key starts: one entry in a key map that is always installed, scan codes 5, 1 and 7, in Logitech's compiles read
* an activity key with no activity opens mode 0, "add an Activity on this button"

## Favourite channels

* Set up in Logitech's software under the Watch TV activity and shown on the remote's screen when Watch
  TV is selected, a side key per channel, with icons, manual pages 6 and 9.
* **23** at most, Logitech's service. The manual gives no number.
* How Logitech compiles a favourite for this model is **not read**; on the Harmony 650 an activity shows
  the favourites of the one device that changes its channels,
  [its features](../harmony-650/features.md#favourite-channels).

## Help

* Help resends what an activity needs and asks whether that fixed it; **held for 5 seconds** it opens
  advanced help, where the **Inter-Device Delay** is changed on the remote itself, manual pages 8 and
  22.
* Help belongs to what is running and not to a device, in Logitech's compiles read,
  [how a Harmony works](../../how-a-harmony-works.md#help-belongs-to-what-is-running-never-to-a-device).

## Delays

* The manual names four: **Power On Delay**, **Inter-key Delay** and **Input Delay**, set in Logitech's
  software per device, and **Inter-Device Delay**, set on the remote through advanced help, manual pages
  21 and 22.
* **A delay saved on the remote wins** over the configuration's at every start: the configuration copies
  a saved value from the remote's settings store over its own. Read in the 600's 0.2 image, and seen on a
  600, where a power on delay changed in the configuration is not heard because a saved one overrides it.
  Which action on the remote saves a delay in Logitech's compile is not established.
* A saved delay can be cleared over USB, [usb.md](usb.md), and a reset clears them all.
* **The copy is the configuration's, not the firmware's**: a restore list per saved delay, reached from
  list 1, on both of Logitech's 600 configurations read, all 8 of 8 delay variables on one and 6 of 6 on
  the other saved and restored. That the firmware runs list 1 at start is inferred, not read. A
  configuration without those lists runs its own values even with a delay saved on the remote.

## Sequences

Logitech's service states `SupportActivitySequence` and `ButtonSequences`. A sequence as Logitech
compiles it on this architecture is read on the Harmony 650; on a 600 it is not known.

## Settings

* how long the screen stays lit, "Glow Timing" in the manual; the service's default is 20
* tilt sensor, default on by Logitech's service; the manual: the remote "senses when you pick it up". A 600 on 0.2 given a configuration with it off stays dark when picked up, and with it on lights when picked up, every time, [hardware.md](hardware.md#a-sensor-for-being-picked-up)
* Remote Assistant, default on by Logitech's service. One of Logitech's 600 compiles has none of the Assistant's screens, branch or variable, which is what Logitech's compiler builds with the setting off, [the 650's settings](../harmony-650/features.md#settings-myharmony-offers); that this compile was made with it off is inferred, since its settings at compile time are not known
* the Remote Assistant as the SDK builds it, on a 600 on 0.2: its variable, state variable 59, one byte at data memory `0xE4B`, that is `0xE10` plus its number while that number is below the state table's narrow count, reads 0 after the write's restart; a start shows the Assistant's screen; Turn off Assistant shows the activity's own screen and sets the variable to 1, and All Off then shows no Assistant screen, the variable still 1; plugging the remote in does not restart it. Only the lists of the lower left key, Turn off Assistant, write the variable: the key under the screen enters the activity's own screen and the keypad's Exit falls through to the activity's own map, so leaving the Assistant's screen that way shows it again at the next start, [the compiler page](../../architectures/harmony-600-650-700/compiler.md#the-welcome-tour-and-the-remote-assistant)
* leave devices on when switching activities, `LeaveDevicesPoweredOn`, stated by Logitech's service; how it compiles is read on the Harmony 650

## Learning

"IR Learning Yes (Up to 200 Khz)", through the "Learn IR" feature of Logitech's software, manual page 20
and Product Specification. **Its 0.2 build learns as the Harmony 650's does**: the session, the capture
and the reports are the 650's 0.2 byte for byte, so the 650's sender and reader serve it,
[the platform's usb page](../../architectures/harmony-600-650-700/usb.md#learning-a-code). **The SDK learns
a code on a 600 on 0.2**: a code learned from a set top box's own remote, two of three presses agreeing,
agrees with a Harmony 650's capture of the same key, the first frames within 3 microseconds.

## Not known

* The device limit the remote or today's software actually enforces, past the six the remote runs.
* How many activities a 600 holds.
* How favourites and sequences are built on the 600's own compiles.
* Which action saves a delay on the remote in Logitech's compile.
