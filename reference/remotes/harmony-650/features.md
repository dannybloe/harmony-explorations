# Harmony 650: features

What the 650 offers a person and what Logitech's software lets them set. Most of this comes from
Logitech rather than from the remote, so the footnotes matter more here than on any other page.

## The capability fields

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 72 | 8 | 23 | yes | yes | no | no |
| 74 | 8 | 23 | yes | yes | no | no |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

**Max devices** and **favourite channel buttons** are Logitech's service, `MaxDevicesPerAccount` and
`MaxFavoriteChannels`[^s136][^t-product-table]. **Long press** is Logitech's service, which declares none
for this model, and the firmware agrees, [keys.md](keys.md)[^s340]. Every other column is a forum's table,
a third party, and its sound and picture keys are not checked there[^unchecked].

## What Logitech's service states

Asked for a skin 72 product through `UserAccountDirector/GetProductCapabilities2`:

| | value |
|---|---|
| product family | Molson, compiler architecture 14[^t-capabilities] |
| max devices | 8[^t-product-table][^t-capabilities] |
| max favourite channels | 23[^t-product-table][^t-capabilities] |
| max activities | not stated[^t-capabilities] |
| display | colour, 2 by 2[^t-capabilities] |
| settings and their defaults | screen lit 20, tilt sensor on, Remote Assistant on[^t-capabilities] |
| capabilities stated | the Harmony 700's list exactly: Activities, FavoriteChannels, RemoteSettings, ColourDisplay, ActivityCompiledRemoteButtonMapping, PartiallySetupActivities, LocaleEnabled, DeviceDelay, ActivityMapping, SupportActivitySequence and ButtonSequences, LeaveDevicesPoweredOn, SupportsMHAssist, `FavoriteChannelImageScaller` (spelt so by the service), the SmartTV, Apple TV and Roku activities, video calling and the watch app[^t-capabilities] |
| capabilities the Harmony 600 does not state | ColourDisplay and `FavoriteChannelImageScaller`[^t-capabilities] |

## Devices: two vendor figures that disagree

| figure | evidence |
|---|---|
| **8**, Logitech's service, `MaxDevicesPerAccount`, and the classic client's table | [^s136] |
| **5**, Logitech's manual, twice: "set up the Harmony 650 to control up to 5 devices" and "If you have already set up 5 devices (the maximum number of devices for the Harmony 650), the option for adding devices will not be available". Its Product Specification: "Maximum # of devices per account 5" | [^x-manual] |

The manual is the 2010 edition. Two readings fit and nothing here chooses: the limit was raised in a
later software generation, or the two describe different things. **Today's software allows more than
five**: a 650 took a MyHarmony sync of six devices[^s305], and Logitech's service has compiled eight
devices for a 650[^s331]. **Whether the remote enforces any limit at all is not read**; nothing in the
firmware has been read for one[^unchecked]. The Harmony 600 and 700 have run past their manuals' figures
too, [the architecture's README](../../architectures/harmony-600-650-700/README.md#not-checked).

The configuration's own ceiling is separate: at most 128 state variables, and a device costs three plus
its inputs, so the device count binds first on every configuration measured[^s331].

## Activities

| | evidence |
|---|---|
| three activity keys, Watch TV, Watch a Movie, Listen to Music, plus More Activities for the rest | [^x-manual] |
| how many activities a 650 may hold is **not stated**: "The number of activities you can add depends on the devices you have added". Every model with a screen took seven when Logitech's service was asked to copy seven into it, [how a Harmony works](../../how-a-harmony-works.md#a-remote-with-no-screen-holds-exactly-one-activity); whether a 650 was among the models filled is not recorded | [^x-manual]; the 650 [^unchecked] |
| an activity key with no activity opens mode 0, "Use the Harmony setup software to add an Activity on this button", and the centre key under "Exit" returns to the screen before; an activity on no key still starts from the Activities menu | [^s311]; seen on a 650 [^s341] |
| which activity each activity key starts: MyHarmony's "Customize Activity Buttons", one activity per key and no empty choice, so a key is empty only with fewer than three activities | [^s340b], [^s340c] |
| no long press on an activity key, or on any key: the firmware raises press, repeat and release only, [keys.md](keys.md) | [^s340] |
| a pass through device, a switch the picture only passes through: switched on and set to its input by the activity, and bound to no key and no screen item; composed and seen on a 650 | [^s339], [^s339b] |
| the activity menu opens a new page when its last one is full, the page Logitech compiles | [^s316] |
| the activity menu's order is **not the person's to choose** in MyHarmony on this model family, [the architecture's misc.md](../../architectures/harmony-600-650-700/misc.md); none of eight Logitech compiles for one 650 account follows the account's stored order, and the remote shows whatever order the configuration states | [^s351] |
| a configuration with no activity starts and runs; More Activities then shows "add Activities" in Logitech's one compile of that kind | [^s374]; [^s383] |

## Favourite channels

* Under **Favorites** in the Watch TV activity, four to a page, each "the button beside the channel
  number or icon"[^x-manual].
* **23** at most, by Logitech's service, `MaxFavoriteChannels`[^t-product-table]; the forum table gives the
  same figure and the manual gives no number.
* **Kept per device, shown per activity**: MyHarmony saves favourites for a device, and an activity shows
  the favourites of the one device that changes its channels, on a page of their own. A "Favorite
  Channels" button among the activity's commands opens it, and a "Commands" button on it, three
  favourites beside it on its first page, goes back. A device that changes channels in no activity has
  its favourites in no screen and not in the file[^s344][^s344b].
* How each favourite's sending is built on this model is **not read**; it is read on the Harmony One
  only[^unchecked]. The compiled file holds one number sender record per device whose favourites are
  shown[^s344].
* **A page of a person's own commands behind an entry**, a subscreen, on a device's page or an
  activity's screen, built as the favourites page is compiled, runs on a 650: opening, paging and going
  back send nothing and a command on it sends its code once,
  [the compiler page](../../architectures/harmony-600-650-700/compiler.md#a-page-that-opens-another-the-favourites-page)[^t-650-subscreen-runs];
  its way back on the key under the screen, labelled `<` and the name of the screen above, shows that
  screen[^t-650-way-back-runs]. A build of ours draws each subscreen in a colour of its own, a shade of the
  screen above unless the document states one: with none stated the default colours showed on a 650, each level darker,
  and a colour the document states has not been shown,
  [the compiler page](../../architectures/harmony-600-650-700/compiler.md#a-page-that-opens-another-the-favourites-page)[^r-650-subscreen-colours][^unchecked].

## Help and the Remote Assistant

* **Help** asks whether things worked and resends what is needed; **held for 5 seconds** it opens
  advanced help[^x-manual]. What Logitech's advanced help offers on the 650 is not checked[^unchecked]; the delay fixing menu
  of a build of ours ran on a 650, a delay changed in it heard and kept across the batteries,
  [the compiler page](../../architectures/harmony-600-650-700/compiler.md#the-menu-built)[^r-650-delay-menu-run].
  Pressed in an activity it resends the activity's power and input commands and asks about each device
  the activity uses, Logitech's Smart help; its screens and what each answer runs are the
  [compiler page's](../../architectures/harmony-600-650-700/compiler.md#an-activitys-help). An activity's Help
  built from a document runs on a 650 as that page reads it, asking about the activity's own devices
  alone[^t-650-help-runs].
* **Help belongs to what is running, not to a device**, on the 650 as on the 600 and 700:
  [how a Harmony works](../../how-a-harmony-works.md#help-belongs-to-what-is-running-never-to-a-device)
  has it whole[^s333].
* **The Remote Assistant** is shown after a sync and when an activity starts, can be turned off for a
  while from its own screen, and is back after the next sync[^x-manual]. MyHarmony offers
  `RemoteAssistant` as a setting for the 650 as for the 600 and 700[^s345][^s292]; switched off, Logitech's
  compile holds no Assistant screens at all, below. A configuration of this project's with it on showed the
  Assistant screen after a start and after All Off, and Help from it was the running activity's; after "Turn off
  Assistant" All Off showed the Assistant screen again, with no restart between, which the reading of Logitech's
  compiles does not predict; why is not read[^r-assistant-run].

## Sequences

Logitech's software allows up to 25 steps, [how a Harmony works](../../how-a-harmony-works.md#what-a-sequence-is-allowed-to-be-25-steps-and-20-seconds).
A sequence composed in the Harmony One's form runs on the 650, and its pause holds back every device of
the activity[^s342]. **Logitech's own compile of a sequence for the 650 has that form**[^s343]. This said
no compile of the 600, 650 or 700 held one, and that the form was inferred from the Harmony One's,
before those two sections. How deep a sequence may go is bounded by the firmware's forty instruction
action queue, [the action language](../../config-format/actions.md)[^s332].

## A command tuned

A count per press, a hold, a held key's wait and its pace, stated in a document for one command, are
sent on a 650 as stated: a count of 3 on a code followed by short repeat frames as the frame and three,
a wait of 600 ms and a pace of 200 ms, and a second's hold as the fewest frames that last it,
[sending](../../infrared/sending.md#how-many-times-a-press-sends-a-code)[^t-650-tuned-runs].

A device's repeat count stated in a document is sent on a 650 as that many frames a press, four of the device's
commands heard at 3 and at 5, its held power code unchanged,
[sending](../../infrared/sending.md#how-many-times-a-press-sends-a-code)[^t-650-repeat-count-runs].

## Delays

* **Power on delay** per device, 0 to 45 seconds in tenths[^s288].
* **Inter device delay** per device, 0 to 2 seconds in tenths[^s287]. It holds back that device's own
  command, a tenth of a second per unit, in an activity's start and in All Off[^s335]. **It acts only
  there and in Help**, which a Help key pressed in device mode reaches too: a device's own command
  pressed in device mode never waits for it, because only an activity's start, All Off and Help raise
  the variable it waits on[^s335b]. That last half is the configuration's reading, **not checked** on
  the remote[^unchecked], and [the compiler page](../../architectures/harmony-600-650-700/compiler.md#the-delay-step-before-every-command)
  has the measurement.
* **Stated in a document**, a power on delay and an inter device delay are sent on a 650 as stated: the interval from a
  device's power code to its input, and the silence in front of a device's code that follows another device's, each
  moved with the delay stated, within a tenth of a second[^t-650-removal-runs].
* **A delay saved on the remote wins** over the configuration's at start, measured on the Harmony
  600[^s303], [the architecture's memory page](../../architectures/harmony-600-650-700/memory.md#the-settings-store).
  A 650 read as found had **none saved**: its settings store held only setting `0x80`
  records, [memory.md](memory.md)[^s282].
* A changed power on delay is live straight after a write and restart[^s283].

## Settings MyHarmony offers

| setting | evidence |
|---|---|
| `GlowTime`, how long the screen stays lit: the configuration's timer 1, [display.md](display.md). MyHarmony sets it with a slider in its "Remote Backlight Settings" dialog | [^s292b]; the dialog [^s346b]; the slider's range [^unchecked] |
| `TiltSensor`, waking when picked up, set in the same dialog. **On, the compile carries one flag instruction, `3F F101`, in three lists, timer 0's among them, and binds one event to one of those lists; off, it carries neither the instruction, nor that list, nor the binding**, and the timers, the screens and the variables do not change. With it on, tilting the remote lights a dark screen, as a key press does, [hardware.md](hardware.md). The flag arms the switch, whose firing raises the event, read on the Harmony 600's 0.2 build, one program with the 650's, [the band](../../config-format/actions.md#on-arch-14-0x3f-band-0xf0-nibble-1-arms-the-tilt-switch); this said what the flag does in the firmware is not read<!--superseded--> until then | [^s346b]; [^s346c], [^s347]; [^s346] |
| `RemoteAssistant`, set under Settings in MyHarmony. **Off, Logitech's compiler builds no Assistant at all**: its six screens, the steps leading to them after a start and after All Off, and its one variable are absent, 26 lists, 6 screens and 1 variable on a setup of five activities. This said nothing else changes in count<!--superseded-->, which counted the named variables only; the Assistant's variable has no name. **On, a configuration of ours builds it** as Logitech's compile holds it, [the compiler page](../../architectures/harmony-600-650-700/compiler.md#the-welcome-tour-and-the-remote-assistant) | [^s345]; [^s345b]; [^t-assistant] |
| leave devices on when switching activities, **per device**, in the device's power settings: "I want to keep this device on when switching Activities and only turn it off when I press the Off button". In the configuration it removes that device's switch off from the start of every activity that does not use it; the activities that use it still switch it on and All Off still switches it off. Switching from an activity using the device to one without it sent the device nothing, and All Off switched it off | [^s340b]; [^s340c]; [^s340d] |

**The 650's own list is the first three of these and no others**, `GlowTime` at a default of 20 and the
other two on, as Logitech's service answers for a 650[^t-capabilities] and for the 600 and 700[^s292].
Leaving devices on is set per device, above, and is not one of the three settings.

**The remote's language is chosen apart from those three**, in MyHarmony's "Select Language For Your
Remote" dialog, and reaches the compile as its locale rather than as a setting; what it changes in the
configuration is **not checked**[^unchecked].

## Learning

"IR learning: Yes (Up to 200 KHz)", done through MyHarmony with the old remote, manual page
15[^x-manual]. **A 650 on 0.2 learns through this library**: its captures of LG, Denon, Panasonic and KPN codes read
back as the infrared monitor heard them[^r-650-learn]; the session is
[the platform's usb page](../../architectures/harmony-600-650-700/usb.md#learning-a-code) and
[its own](usb.md#learning-a-code)[^t-learn]. This said learning on a 650 was not checked<!--superseded--> until the first learns
on a unit. **A 650 on 0.4 learns the same way**: three presses of one key, the last two agreeing, the code of the
second kept[^t-install-650].

**A learned code plays as it was learned, and a held one repeats**: a learned code with a held part, held down, sends
its frames and then its last frame over and over at the original remote's rhythm,
[what a learned key sends while it is held](../../infrared/sending.md#what-a-learned-key-sends-while-it-is-held)[^t-learned-held-runs].
**A device the catalogue does not know, made only of learned codes**, its definition marked learned, plays them from
its device mode keys and its screen, and the configuration holding it is read back as a learned device with its maker,
model and kind[^t-650-learned-device].

## Not checked

* The device limit the remote enforces, if any, beyond the eight Logitech compiles[^unchecked].
* How a favourite's sending is built: read on the Harmony One only[^unchecked].
* Logitech's own advanced help screens on this model[^unchecked].
* Long press, beyond Logitech's statement and the firmware's three events[^unchecked].

[^s136]: Stated by Logitech, by their service. [Section 136](../../../docs/findings.md#s136)
[^t-product-table]: Stated by Logitech, by their service. [The test](../../../tests/logitech/test_host_client.py)
[^s340]: Read in the firmware. [Section 340](../../../docs/findings.md#s340)
[^unchecked]: Not checked.
[^t-install-650]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/install-650-runs.test.ts)
[^r-650-delay-menu-run]: Measured on a unit. A Harmony 650 run with Help held: a delay changed in the menu shortened the time between a device's power on and the next command from 11.0 s to 7.0 s, and it stayed 7.0 s after the batteries were taken out and put back in; a sync then reported the delay saved on the remote as 6.0 s where the document gives 10.0 s. The architecture's compiler page gives the run.
[^r-650-subscreen-colours]: Measured on a unit. A Harmony 650 written with a document stating no colour for any subscreen: the default colours showed, each level darker, as predicted. Seen at the unit and compared with no preview.
[^t-650-help-runs]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/activity-help-runs.test.ts)
[^t-650-subscreen-runs]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/subscreens-runs.test.ts)
[^t-650-way-back-runs]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/subscreen-way-back-runs.test.ts)
[^t-650-tuned-runs]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/tuned-commands-runs.test.ts)
[^t-650-repeat-count-runs]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/repeat-count-runs.test.ts)
[^t-650-removal-runs]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/removals-runs.test.ts)
[^t-capabilities]: Stated by Logitech, by their service. [The test](../../../tests/logitech/test_product_capabilities.py)
[^x-manual]: Stated by Logitech, in the manual. [The Harmony 650 user manual](https://www.logitech.com/assets/44635/3/harmony650-user-guide.pdf)
[^s305]: Measured on a unit. [Section 305](../../../docs/findings.md#s305)
[^s331]: Measured in configurations. [Section 331](../../../docs/findings.md#s331)
[^s311]: Measured in configurations. [Section 311](../../../docs/findings.md#s311)
[^s341]: Measured on a unit. [Section 341](../../../docs/findings.md#s341)
[^s340b]: Stated by Logitech, in their client. [Section 340](../../../docs/findings.md#s340)
[^s340c]: Measured in configurations. [Section 340](../../../docs/findings.md#s340)
[^s339]: Measured in configurations. [Section 339](../../../docs/findings.md#s339)
[^s339b]: Measured on a unit. [Section 339](../../../docs/findings.md#s339)
[^s316]: Measured in configurations. [Section 316](../../../docs/findings.md#s316)
[^s351]: Measured in configurations. [Section 351](../../../docs/findings.md#s351)
[^s374]: Measured on a unit. [Section 374](../../../docs/findings.md#s374)
[^s383]: Measured in configurations. [Section 383](../../../docs/findings.md#s383)
[^s344]: Measured in configurations. [Section 344](../../../docs/findings.md#s344)
[^s344b]: Measured on a unit. [Section 344](../../../docs/findings.md#s344)
[^s333]: Measured in configurations. [Section 333](../../../docs/findings.md#s333)
[^s345]: Stated by Logitech, by their service. [Section 345](../../../docs/findings.md#s345)
[^s292]: Stated by Logitech, by their service. [Section 292](../../../docs/findings.md#s292)
[^s342]: Measured on a unit. [Section 342](../../../docs/findings.md#s342)
[^s343]: Measured in configurations. [Section 343](../../../docs/findings.md#s343)
[^s332]: Read in the firmware. [Section 332](../../../docs/findings.md#s332)
[^s288]: Measured in configurations. [Section 288](../../../docs/findings.md#s288)
[^s287]: Measured in configurations. [Section 287](../../../docs/findings.md#s287)
[^s335]: Measured on a unit. [Section 335](../../../docs/findings.md#s335)
[^s335b]: Measured in configurations. [Section 335](../../../docs/findings.md#s335)
[^s303]: Measured on a unit. [Section 303](../../../docs/findings.md#s303)
[^s282]: Measured on a unit. [Section 282](../../../docs/findings.md#s282)
[^s283]: Measured on a unit. [Section 283](../../../docs/findings.md#s283)
[^s292b]: Measured on a unit. [Section 292](../../../docs/findings.md#s292)
[^s346b]: Stated by Logitech, by their service. [Section 346](../../../docs/findings.md#s346)
[^s346c]: Measured in configurations. [Section 346](../../../docs/findings.md#s346)
[^s347]: Measured in configurations. [Section 347](../../../docs/findings.md#s347)
[^s346]: Measured on a unit. [Section 346](../../../docs/findings.md#s346)
[^s345b]: Measured in configurations. [Section 345](../../../docs/findings.md#s345)
[^s340d]: Measured on a unit. [Section 340](../../../docs/findings.md#s340)
[^t-learn]: Read in the firmware. [The test](../../../packages/usb/test/write/learn.test.ts)
[^t-learned-held-runs]: Measured on a unit. [The test](../../../packages/bench/test/learning/learned-held-runs.test.ts)
[^t-650-learned-device]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/learned-device-runs.test.ts)
[^r-650-learn]: Measured on a unit. A Harmony 650 on 0.2 learning LG, Denon, Panasonic and KPN codes from their own remotes, each kept capture read back as the code the infrared monitor heard from the same press.
[^r-assistant-run]: Measured on a unit. A Harmony 650 on 0.2 holding this project's test setup built with `RemoteAssistant` on: All Off with nothing running, Watch TV twice, Help and Yes, Turn off Assistant, Watch TV and All Off, the screens reported by eye and the codes heard on an infrared receiver, one run.
[^t-assistant]: Measured in configurations. [The test](../../../packages/config/test/families/harmony-600-650-700/assistant.test.ts)
