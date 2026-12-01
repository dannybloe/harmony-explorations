# Harmony One: features

What the One offers a person and what Logitech's software lets them set: up to fifteen devices, activities
started from the screen, device mode, up to 24 favourite channels, sequences, delays, and a remote's own
Options menu. Most of this comes from Logitech, not from the remote, so the footnotes matter more here
than on any other page: they say which statement a remote or a configuration has confirmed.

## The capability fields

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 54 | 15 | 24 | yes | yes | no | no |
| 59 | 15 | 24 | yes | yes | no | no |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

**Max devices** is Logitech's service, its `MaxDevicesPerAccount`[^s136]; **long press** is Logitech's
service, which declares none for this model[^t-long-press]; every other column is a community comparison
table's[^x-forum-table], and sequences are consistent with what the firmware runs[^s34].

## What Logitech's service states

| | value |
|---|---|
| product family | HarmonyOne, compiler architecture 12[^t-capabilities] |
| max devices | 15[^s136] |
| max favourite channels | 24[^t-product-table][^t-capabilities] |
| max activities | not stated[^s145] |
| display | colour, 2 by 3[^t-capabilities] |
| settings and defaults | **none listed**: no `RemoteSettings` capability, so no screen light, tilt or Remote Assistant setting[^t-capabilities] |
| capabilities stated | Activities, FavoriteChannels, ColourDisplay, ActivityCompiledRemoteButtonMapping, PartiallySetupActivities, **ActivityReorder**, LocaleEnabled, DeviceDelay, SupportActivitySequence and ButtonSequences, LeaveDevicesPoweredOn, `FavoriteChannelImageScaller` (spelt so by the service), the SmartTV, Apple TV and Roku activities, video calling and the watch app[^t-capabilities] |
| capabilities the 600, 650 and 700 state and the One does not | RemoteSettings, ActivityMapping, SupportsMHAssist[^t-capabilities] |

The table is Logitech's service's answer to `UserAccountDirector/GetProductCapabilities2` for a skin 54
product. The service names that product "Harmony One" and displays it as "Harmony One+", in this answer
and in its product list alike[^t-capabilities].
**ActivityReorder** is checked: MyHarmony lets a One owner order the activity menu, and the Harmony 600,
650 and 700 carry no such capability[^s351].

## Devices

**15**, and three vendor sources agree: Logitech's manual, "configure the Harmony One to control up to 15
devices" and "Maximum number of devices per account 15"[^x-one-manual]; Logitech's service[^s136]; the
community table[^x-forum-table]. No configuration read reaches it. Whether the remote itself enforces a limit
is not checked[^unchecked].

## Device mode

"When you press the Device button, the Harmony One's screen displays a list of your devices. Select the
device you wish to control. After you select a device, the Harmony One controls only that device. You
have access to all the commands for the device included in your Harmony One configuration."[^x-one-manual]
The keypad map device mode installs is the device's own screen record, and every such record sends that
device and no other, 62 of 62[^s271]. The way in and out is [behaviour.md](behaviour.md#device-mode-in-and-out);
what device mode is for is [how a Harmony works](../../how-a-harmony-works.md).

**A page of a person's own commands behind an entry**, a subscreen, on a device's page or an activity's screen,
built as the favourites page is compiled, runs on a One: opening it, paging through it and going back from the left
key below the screen send nothing, a command on it sends its code once, a subscreen opened from inside another
included, and the subscreen shows its own name as its title and the left key the name of the screen above,
[the compiler page](../../architectures/harmony-one/compiler.md#a-touch-button-that-opens-another-screen-the-favourites-page)[^t-one-subscreen-icon-runs].
A build of ours draws `<` before that name since, "<Denon", and a One run through every subscreen of a device and of an
activity showed each step looking right,
[the compiler page](../../architectures/harmony-one/compiler.md#a-touch-button-that-opens-another-screen-the-favourites-page)[^r-one-way-back-run].

## Activities

* Activities are started by touching them on the "My Activities" screen[^x-one-manual].
* How many a One may hold is **not stated** by the service or the manual[^s145][^x-one-manual].
* The activity menu shows three activities a page and opens a page at the fourth; a menu of ten activities
  paged over four pages on a remote[^s293][^s293b].
* **An activity's own icon**, one of the icon set in place of its type's, is drawn by a build of ours on its row of
  the activity menu and on its start up screen, at the type icon's place and size, and a One showed it
  there[^t-one-subscreen-icon-runs].

## Favourite channels

* **24**[^t-product-table][^x-forum-table]; a Favorites button opens them[^x-one-manual].
* **A favourite is not a key binding**: it is a value of a state variable whose lists send through the
  number sender, base slot 16[^s154]. A channel with a leading zero spells its digits out
  instead[^s156]. The format is [the state reference](../../config-format/state.md).

## Sequences

* Logitech's software allows up to 25 steps[^s327]. **A 25 step sequence hung a One for good three times out
  of three** under heavy tapping, the battery coming out each time: the action queue holds forty
  instructions and drops the rest in silence, and that sequence peaks at 35[^s238]. Why the remote hangs is
  not established[^s238].
* A sequence with a five second pause ran in eight seconds[^s327b].

## Delays

* **Power on delay**: the operand of the device's power on transition's `0x7C`, in tenths of a second, up
  to 450[^s235]. It holds back **that device's** next command and nothing else[^s236].
* **The delay between devices** also opens the one block copies a screen command sends, so a command
  touched on the screen goes out that delay later than the same command on a key[^s337];
  [behaviour.md](behaviour.md#screen-commands-click-and-wait-and-a-held-touch-repeats). It opens every
  record a device's power transitions send too, so by the file a device is switched on or off after that
  delay: 8 of 8 catalogue devices on three of Logitech's compiles, at the catalogue's own delay between
  devices of 100, 500 or 1000 ms, six of them 500. Not heard on a remote; whether a device misses a power
  code sent without it is not tested[^s433].

## Settings, and where each lives

Logitech's service lists no setting for the One. The remote's own Options menu offers the Remote Assistant on or
off, the tutorial, the date and time, screen sounds and the screen's sensitivity[^s411];
[display.md](display.md#what-a-person-sees). Each lives in one of three places: the configuration, a variable of
the configuration's that the remote changes while it runs, or the firmware's own data memory.

| setting | set on | where it lives | after a start |
|---|---|---|---|
| how long the screen stays lit | the configuration | the durations of two of its timers, [the compiler](../../architectures/harmony-one/compiler.md#the-timers)[^s410] | the configuration's |
| the Remote Assistant at start | the configuration, and Options' row | a variable of the configuration's, which Options' row writes[^s412] | seeded from the configuration on a cold start, kept on a warm one[^s138] |
| the tutorial | the configuration | its screens, kept or left out, which Options' row enters[^s412][^s421] | the configuration's |
| screen sounds | Options' row | the firmware's sound gate, and a variable of the configuration's that the row's label follows[^s74][^r-one-settings-sounds] | what the configuration's start list sets: Logitech's switches the gate on and writes the variable to match[^r-one-settings-sounds]; a start list that closes it instead, as the row's own list for off does, starts the remote silent with the row offering to turn them on; a document stating them off gave a One whose screen showed them off, and a battery pull put them back off after the person had turned them on[^r-one-settings-run] |
| the screen's sensitivity | Options' picker, five levels | the touch panel's own device, which the firmware sends the level to; the configuration keeps no record of it[^r-one-settings-sensitivity] | what the device holds, read by the firmware at start before the configuration runs anything; a configuration whose start list sends a level sets it at every start, which none of Logitech's does[^r-one-settings-sensitivity]; a level of 1 stated was the level read back after the write and again after a battery pull that followed a change to 5 on the remote, and a document stating none left the panel at 3 after a battery pull, so the One keeps no level of its own[^r-one-settings-run] |
| the date and time | Options' pickers | the clock, the first seven state variables, [behaviour.md](behaviour.md#the-clock)[^s138] | the configuration's stamp on a cold start, the running clock on a warm one[^s138] |
| 12 or 24 hours | the configuration | the strip along the top and Date and Time's pickers: Logitech's European compiles draw "00:" to "23:" along the top, their Hour picker counts 24 hours on four pages, a minute picked sets the clock and goes back to Options, and they hold no Time of Day picker[^s411][^t-one-twenty-four-hours] | the configuration's, a clock of 24 hours seen on the screen[^r-one-settings-run] |
| the screen's light levels, the fade and the light sensor's bands | the configuration | base slot 15, [the firmware](../../architectures/harmony-one/firmware.md#base-slot-15s-groups)[^s103] | the configuration's |
| the button sound | the configuration | each tone instruction of the configuration's, behind the same gate[^s74] | the configuration's |

**So nothing a person sets on a Harmony One is kept in flash.** The remote has no settings store: the
configuration's own commands that write the 600, 650 and 700's are absent on this architecture[^s107], six of
the seven settings records of its internal page are erased on both remotes read[^s150b], and nothing in the image
copies the firmware's own settings anywhere[^r-one-settings-sounds]. A cold start, the battery taken out, puts
the variables back to the configuration's values; a warm start keeps them[^s138]; and the start list switches the
sounds on whichever it was. What the firmware does with the settings it keeps is
[its page](../../architectures/harmony-one/firmware.md#the-0x3f-band-0xf0-what-the-remote-keeps-of-the-settings-set-on-it).
MyHarmony's settings for this model edit the configuration and nothing on the remote[^s150b].
**What a person set since the start is in the firmware's data memory**, the sound gate, the panel's word and the
Assistant's variable, which the cable reads on this model while the remote runs,
[the data memory](../../architectures/harmony-one/memory.md#data-memory); the sound gate and the last sensitivity level
sent were read so on a running One, three times over[^r-one-settings-run]; the Assistant's variable and the clock are
not checked so[^unchecked].

## Learning

"IR Learning Yes (Up to 200 Khz)"[^x-one-manual]. **Its 3.4 build learns as the Harmony 650's 0.2 does**: the
same session and the same reports, [the architecture's usb page](../../architectures/harmony-one/usb.md#learning-a-code)[^t-learn].
**A One on 3.4 learns through this library**: a code learned off its own remote agrees with a Harmony 650's capture
of the same key[^r-one-learn].

## Not checked

* The device and activity limits the remote or today's software enforces[^unchecked].
* Why an oversized sequence hangs the remote[^unchecked].

[^s136]: Stated by Logitech, by their service. [Section 136](../../../docs/findings.md#s136)
[^t-one-twenty-four-hours]: Measured in configurations. [The test](../../../packages/config/test/families/harmony-one/onetwentyfourhours.test.ts)
[^t-long-press]: Stated by Logitech, by their service. [The test](../../../packages/base/test/models.test.ts)
[^x-forum-table]: Stated by a third party. [The comparison table](https://harmony-remote-forum.de/harmony_compare.php)
[^s34]: Read in the firmware. [Section 34](../../../docs/findings.md#s34)
[^t-capabilities]: Stated by Logitech, by their service. [The test](../../../tests/logitech/test_product_capabilities.py)
[^t-product-table]: Stated by Logitech, by their service. [The test](../../../tests/logitech/test_host_client.py)
[^s145]: Stated by Logitech, by their service. [Section 145](../../../docs/findings.md#s145)
[^s351]: Stated by Logitech, in their client. [Section 351](../../../docs/findings.md#s351)
[^x-one-manual]: Stated by Logitech, in the manual. [The Harmony One user guide](https://secure.logitech.com/assets/44645/13/harmonyone-user-guide.pdf)
[^unchecked]: Not checked.
[^t-one-subscreen-icon-runs]: Measured on a unit. [The test](../../../packages/bench/test/harmony-one/one-subscreens-icon-runs.test.ts)
[^s271]: Measured in configurations. [Section 271](../../../docs/findings.md#s271)
[^s293]: Measured in configurations. [Section 293](../../../docs/findings.md#s293)
[^s293b]: Measured on a unit. [Section 293](../../../docs/findings.md#s293)
[^s154]: Measured in configurations. [Section 154](../../../docs/findings.md#s154)
[^s156]: Read in the firmware. [Section 156](../../../docs/findings.md#s156)
[^s327]: Stated by Logitech, in their client. [Section 327](../../../docs/findings.md#s327)
[^s238]: Measured on a unit. [Section 238](../../../docs/findings.md#s238)
[^s327b]: Measured on a unit. [Section 327](../../../docs/findings.md#s327)
[^s235]: Measured in configurations. [Section 235](../../../docs/findings.md#s235)
[^s236]: Measured on a unit. [Section 236](../../../docs/findings.md#s236)
[^s337]: Measured in configurations. [Section 337](../../../docs/findings.md#s337)
[^s433]: Measured in configurations. [Section 433](../../../docs/findings.md#s433)
[^s74]: Read in the firmware. [Section 74](../../../docs/findings.md#s74)
[^s150b]: Measured on a unit. [Section 150](../../../docs/findings.md#s150)
[^s411]: Measured in configurations. [Section 411](../../../docs/findings.md#s411)
[^s410]: Measured in configurations. [Section 410](../../../docs/findings.md#s410)
[^s412]: Measured in configurations. [Section 412](../../../docs/findings.md#s412)
[^s421]: Measured on a unit. [Section 421](../../../docs/findings.md#s421)
[^s138]: Read in the firmware. [Section 138](../../../docs/findings.md#s138)
[^s103]: Read in the firmware. [Section 103](../../../docs/findings.md#s103)
[^s107]: Read in the firmware. [Section 107](../../../docs/findings.md#s107)
[^r-one-way-back-run]: Measured on a unit. A Harmony One built with each subscreen's way back drawn `<` and the name of the screen above with no space, run through every subscreen of a device's page and of an activity's screen with the infrared monitor listening: each step looked right at the unit. The codes of that run were not compared with the build.
[^r-one-settings-run]: Measured on a unit. A Harmony One written with a document stating screen sounds off, sensitivity Very Low and a clock of 24 hours: the three were seen on the screen. The sound gate and the last sensitivity level sent were then read off the running remote, once at each moment: after the write, off and level 1; after the person changed both on the remote's own Options, on and level 5; after a battery pull, off and level 1 again. A document stating no level, after a battery pull, left the panel at level 3.
[^r-one-settings-sounds]: Read in the firmware. The Harmony One's 3.4 image: the sound gate at `0xE12`, written only by the start's routine at `0x24BCA` and by `0x3F` band `0xF0` nibble 3, and read only by the tone generator; and in two Harmony One compiles of Logitech's, the start list's last call writing the button sound variable 0 and sending `3F F301`.
[^r-one-settings-sensitivity]: Read in the firmware. The Harmony One's 3.4 image: `0x3F` band `0xF0` nibble 5 at `0x24F1A`, the level kept at `0x21B` and sent as bits 8 to 11 of the device's word at `0x25FD0`, the word read from the device at start at `0x26038`, called at `0x28AD8` before the one call of the executor that runs a configuration's instructions, `0x28B32`; and in two Harmony One compiles of Logitech's, each of the picker's lists a click, one `3F F5vv` and the confirmation, writing no variable.
[^t-learn]: Read in the firmware. [The test](../../../packages/usb/test/write/learn.test.ts)
[^r-one-learn]: Measured on a unit. A Harmony One on 3.4 learning a KPN code from the box's own remote, two presses agreeing, the kept capture agreeing with a Harmony 650's capture of the same key, first frames within 2 microseconds.
