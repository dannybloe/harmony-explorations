# Harmony One: features

What the One offers a person and what Logitech's software lets them set: up to fifteen devices, activities
started from the screen, device mode, up to 24 favourite channels, sequences, delays, and a remote's own
Options menu. Most of this comes from Logitech rather than from the remote, and each statement says so where
it does.

## The capability fields

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 54 | 15 | 24 | yes | yes | no | no |
| 59 | 15 | 24 | yes | yes | no | no |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

**Max devices** is Logitech's service, its `MaxDevicesPerAccount`; **long press** is Logitech's service,
which declares none for this model; every other column is a forum's comparison table, a third party's,
[the comparison table](https://harmony-remote-forum.de/harmony_compare.php), and sequences are consistent with
what the firmware runs.

## What Logitech's service states

| | value |
|---|---|
| product family | HarmonyOne, compiler architecture 12 |
| max devices | 15 |
| max favourite channels | 24 |
| max activities | not stated |
| display | colour, 2 by 3 |
| settings and defaults | **none listed**: no `RemoteSettings` capability, so no screen light, tilt or Remote Assistant setting |
| capabilities stated | Activities, FavoriteChannels, ColourDisplay, ActivityCompiledRemoteButtonMapping, PartiallySetupActivities, **ActivityReorder**, LocaleEnabled, DeviceDelay, SupportActivitySequence and ButtonSequences, LeaveDevicesPoweredOn, `FavoriteChannelImageScaller` (spelt so by the service), the SmartTV, Apple TV and Roku activities, video calling and the watch app |
| capabilities the 600, 650 and 700 state and the One does not | RemoteSettings, ActivityMapping, SupportsMHAssist |

The table is Logitech's service's answer to `UserAccountDirector/GetProductCapabilities2` for a skin 54
product. The service names that product "Harmony One" and displays it as "Harmony One+", in this answer
and in its product list alike.
**ActivityReorder** is borne out by Logitech's client: MyHarmony lets a person order the activity menu of a
One, and the Harmony 600, 650 and 700 carry no such capability.

## Devices

**16 devices that send infrared, by the firmware; 15 by Logitech's software.** Three vendor sources agree on
15: Logitech's manual, "configure the Harmony One to control up to 15 devices" and "Maximum number of devices per
account 15"; Logitech's service; the community table. No compile of Logitech's read reaches it; their compile of
fifteen devices puts them in infrared groups 0 to 14.

The remote's own limit is its infrared queue, read in application 3.4. A send queues the device's infrared group in
the tag byte of its entry, and every reader of the queue takes the device from the tag's low four bits:

* **Devices 0 to 15 work fully.** Before a code is played the queue holds it back while an earlier entry names the
  same device, its wait or its send, comparing the candidate's whole tag with each earlier entry's `tag & 0x0F`
  (`0x2706A`, the compare at `0x270B8`); and the bit that picks which half of a toggling code is played is
  `1 << (tag & 0x0F)` (`0x20CE6`), one of sixteen.
* **Devices 16 to 31 would send their own codes** (the record is found by the whole byte, `0x27818`) **but share
  their waits and their toggle bit with the device sixteen below**: a device's own power on delay and delay between
  commands would no longer hold back its next code.
* **From device 32 a code is never sent**: the group's bits 5 to 7 land in the tag's kind bits, and the queue plays
  only entries of kind 0 (`0x271CA` to `0x271D6`).

A device that sends no infrared takes no group and so does not count; every device the SDK builds sends infrared.
The state variables bind well past 16: their storage is `narrow + 2 * wide` at most 127 bytes (`0x2A264`, the store
at `0x2A6A2`), which a build of ours with eight devices leaves room in for about 21 more devices. Sixteen devices
have not been written to a remote.

## Device mode

"When you press the Device button, the Harmony One's screen displays a list of your devices. Select the
device you wish to control. After you select a device, the Harmony One controls only that device. You
have access to all the commands for the device included in your Harmony One configuration.", in Logitech's
manual. The keypad map device mode installs is the device's own screen record, and every such record sends
that device and no other, 62 of 62 in Logitech's compiles read. The way in and out is
[behaviour.md](behaviour.md#device-mode-in-and-out); what device mode is for is
[how a Harmony works](../../how-a-harmony-works.md).

**A page of a person's own commands behind an entry**, a subscreen, on a device's page or an activity's screen,
built as the favourites page is compiled, runs on a One: opening it, paging through it and going back from the left
key below the screen send nothing, a command on it sends its code once, a subscreen opened from inside another
included, and the subscreen shows its own name as its title and the left key the name of the screen above,
[the compiler page](../../architectures/harmony-one/compiler.md#a-touch-button-that-opens-another-screen-the-favourites-page).
The SDK draws `<` before that name with no space, and every subscreen of a device and of an activity drawn that
way looks right on a One.

## Activities

* Activities are started by touching them on the "My Activities" screen, in Logitech's manual's words.
* How many a One may hold is **not stated** by the service or the manual.
* The activity menu shows three activities a page and opens a page at the fourth; a menu of ten activities
  pages over four pages on a remote.
* **An activity's own icon**, one of the icon set in place of its type's, is drawn by the SDK on its row of
  the activity menu and on its start up screen, at the type icon's place and size, and a One shows it there.

## Favourite channels

* **24**, by Logitech's service and the forum table; a Favorites button opens them, by Logitech's manual.
* **A favourite is not a key binding**: it is a value of a state variable whose lists send through the
  number sender, base slot 16, in Logitech's compiles. A channel with a leading zero spells its digits out
  instead. The format is [the state reference](../../config-format/state.md).
* **A document states no favourites for this model; a takeover makes them a subscreen**: a setup taken
  over with favourites gets each activity's page as a subscreen of the activity named "Favorites", the word
  the left key below the screen drew, opened by the first entry of its screen, since a subscreen is opened
  from a pad and not from that key; each favourite an entry tuning its channel through its device, under
  its label. Built from Logitech's two compiles holding favourites, three channels and five with two
  leading zeros, the subscreen's entries send the same codes in the same order, read back from the built
  file; not yet seen on a unit. None of those compiles draws a channel's logo, and a document carries none
  for this model: an entry draws its label.

## Sequences

* Logitech's software allows up to 25 steps. **A 25 step sequence hung a One for good three times out
  of three** under heavy tapping, the battery coming out each time: the action queue holds forty
  instructions and drops the rest in silence, and that sequence peaks at 35. Why the remote hangs is
  not established.
* A sequence with a five second pause runs in eight seconds.

## Delays

* **Power on delay**: the operand of the device's power on transition's `0x7C`, in tenths of a second, up
  to 450. It holds back **that device's** next command and nothing else.
* **The delay between devices** also opens the one block copies a screen command sends, so a command
  touched on the screen goes out that delay later than the same command on a key;
  [behaviour.md](behaviour.md#screen-commands-click-and-wait-and-a-held-touch-repeats). It opens every
  record a device's power transitions send too, so by the file a device is switched on or off after that
  delay: 8 of 8 catalogue devices on three of Logitech's compiles, at the catalogue's own delay between
  devices of 100, 500 or 1000 ms, six of them 500. That is read from the files and not heard on a remote.

## Settings, and where each lives

Logitech's service lists no setting for the One. The remote's own Options menu offers the Remote Assistant on or
off, the tutorial, the date and time, screen sounds and the screen's sensitivity;
[display.md](display.md#what-a-person-sees). Each lives in one of three places: the configuration, a variable of
the configuration's that the remote changes while it runs, or the firmware's own data memory.

| setting | set on | where it lives | after a start |
|---|---|---|---|
| how long the screen stays lit | the configuration | the durations of two of its timers, [the compiler](../../architectures/harmony-one/compiler.md#the-timers) | the configuration's |
| the Remote Assistant at start | the configuration, and Options' row | a variable of the configuration's, which Options' row writes | seeded from the configuration on a cold start, kept on a warm one |
| the Remote Assistant after an activity starts | the configuration, and Options' row | the same variable, which each activity's start tests, [the compiler](../../architectures/harmony-one/compiler.md#the-remote-assistant-after-an-activity-starts); Logitech's compiles hold both or neither, and the SDK builds each on its own | as the Assistant at start |
| the tutorial | the configuration | its screens, kept or left out, which Options' row enters | the configuration's |
| screen sounds | Options' row | the firmware's sound gate, and a variable of the configuration's that the row's label follows | what the configuration's start list sets: Logitech's switches the gate on and writes the variable to match; a start list that closes it instead, as the row's own list for off does, starts the remote silent with the row offering to turn them on. A configuration stating them off starts the One with them off, and a battery pull puts them back off after a person turned them on |
| the screen's sensitivity | Options' picker, five levels | the touch panel's own device, which the firmware sends the level to; the configuration keeps no record of it | what the device holds, read by the firmware at start before the configuration runs anything; a configuration whose start list sends a level sets it at every start, which none of Logitech's does. A level of 1 stated is the level after the write, and again after a battery pull that followed a change to 5 on the remote; with no level stated the panel is at 3 after a battery pull, so the One keeps no level of its own |
| the date and time | Options' pickers | the clock, the first seven state variables, [behaviour.md](behaviour.md#the-clock) | the configuration's stamp on a cold start, the running clock on a warm one |
| 12 or 24 hours | the configuration | the strip along the top and Date and Time's pickers: Logitech's European compiles draw "00:" to "23:" along the top, their Hour picker counts 24 hours on four pages, a minute picked sets the clock and goes back to Options, and they hold no Time of Day picker | the configuration's; a configuration stating 24 hours shows a clock of 24 hours on the screen |
| the screen's light levels, the fade and the light sensor's bands | the configuration | base slot 15, [the firmware](../../architectures/harmony-one/firmware.md#base-slot-15s-groups) | the configuration's |
| the button sound | the configuration | each tone instruction of the configuration's, behind the same gate | the configuration's |

**So nothing a person sets on a Harmony One is kept in flash.** The remote has no settings store: the
configuration's own commands that write the 600, 650 and 700's are absent on this architecture, six of
the seven settings records of its internal page are erased on both remotes read, and nothing in the image
copies the firmware's own settings anywhere. A cold start, the battery taken out, puts the variables back to
the configuration's values; a warm start keeps them; and the start list switches the sounds on whichever it
was. What the firmware does with the settings it keeps is
[its page](../../architectures/harmony-one/firmware.md#the-0x3f-band-0xf0-what-the-remote-keeps-of-the-settings-set-on-it).
MyHarmony's settings for this model edit the configuration and nothing on the remote.
**What a person set since the start is in the firmware's data memory**, the sound gate, the panel's word and the
Assistant's variable, which the cable reads on this model while the remote runs,
[the data memory](../../architectures/harmony-one/memory.md#data-memory); the sound gate and the last sensitivity
level sent read over the cable as set, and the clock reads over the cable as running,
[behaviour.md](behaviour.md#the-clock).

**A sync reads them before it writes** and reports each a person changed since the start that the document states
otherwise, `SyncOutcome.liveSettings`: the sounds against the gate the start sets, the level only where the start sends
one, and the Assistant's switch where the configuration has one. Writing the document puts back the sounds and a stated
level, since the start sets both at every start; what it does to the Assistant's switch turns on whether the restart
after a write is warm or cold. Not yet seen on a remote.

## Learning

"IR Learning Yes (Up to 200 Khz)", in Logitech's manual. **Its 3.4 build learns as the Harmony 650's 0.2
does**: the same session and the same reports,
[the architecture's usb page](../../architectures/harmony-one/usb.md#learning-a-code). **A One on 3.4 learns
over USB**: a code learned off a set top box's own remote, two presses agreeing, agrees with a Harmony 650's
capture of the same key, the first frames within 2 microseconds.

## Where this is in the firmware

* **The sound gate**, in the Harmony One's 3.4 image: kept at `0xE12`, written only by the start's routine at
  `0x24BCA` and by `0x3F` band `0xF0` nibble 3, and read only by the tone generator. In two Harmony One compiles
  of Logitech's, the start list's last call writes the button sound variable 0 and sends `3F F301`.
* **The screen's sensitivity**, in the Harmony One's 3.4 image: `0x3F` band `0xF0` nibble 5 at `0x24F1A`, the
  level kept at `0x21B` and sent as bits 8 to 11 of the device's word at `0x25FD0`, the word read from the
  device at start at `0x26038`, called at `0x28AD8` before the one call of the executor that runs a
  configuration's instructions, `0x28B32`. In two Harmony One compiles of Logitech's, each of the picker's
  lists is a click, one `3F F5vv` and the confirmation, writing no variable.

## Not known

* The device and activity limits the remote or today's software enforces.
* Why an oversized sequence hangs the remote.
* Whether a device misses a power code sent without the delay between devices in front of it.
* Whether the Assistant's variable, and a date and time set in Options, read over the cable as set while the
  remote runs.
