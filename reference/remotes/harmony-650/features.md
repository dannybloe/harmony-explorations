# Harmony 650: features

What the 650 offers a person and what Logitech's software lets them set. Most of this comes from
Logitech rather than from the remote, and each statement says so where it does.

## The capability fields

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 72 | 8 | 23 | yes | yes | no | no |
| 74 | 8 | 23 | yes | yes | no | no |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

**Max devices** and **favourite channel buttons** are Logitech's service, `MaxDevicesPerAccount` and
`MaxFavoriteChannels`. **Long press** is Logitech's service, which declares none for this model, and the
firmware agrees, [keys.md](keys.md). Every other column is a forum's table, a third party's, and its sound
and picture keys value is not confirmed anywhere else.

## What Logitech's service states

Asked for a skin 72 product through `UserAccountDirector/GetProductCapabilities2`:

| | value |
|---|---|
| product family | Molson, compiler architecture 14 |
| max devices | 8 |
| max favourite channels | 23 |
| max activities | not stated |
| display | colour, 2 by 2 |
| settings and their defaults | screen lit 20, tilt sensor on, Remote Assistant on |
| capabilities stated | the Harmony 700's list exactly: Activities, FavoriteChannels, RemoteSettings, ColourDisplay, ActivityCompiledRemoteButtonMapping, PartiallySetupActivities, LocaleEnabled, DeviceDelay, ActivityMapping, SupportActivitySequence and ButtonSequences, LeaveDevicesPoweredOn, SupportsMHAssist, `FavoriteChannelImageScaller` (spelt so by the service), the SmartTV, Apple TV and Roku activities, video calling and the watch app |
| capabilities the Harmony 600 does not state | ColourDisplay and `FavoriteChannelImageScaller` |

## Devices: two vendor figures that disagree

* **8**, Logitech's service, `MaxDevicesPerAccount`, and the classic client's table
* **5**, Logitech's manual, twice: "set up the Harmony 650 to control up to 5 devices" and "If you have already set up 5 devices (the maximum number of devices for the Harmony 650), the option for adding devices will not be available". Its Product Specification: "Maximum # of devices per account 5"

The manual is the 2010 edition. Two readings fit and nothing chooses between them: the limit was raised in
a later software generation, or the two describe different things. **Today's software allows more than
five**: a 650 took a MyHarmony sync of six devices, and Logitech's service compiles eight devices for a
650. **The remote runs more than eight**: a configuration of eleven runs on a 650 on 0.4, the eleventh, bottom left
on the device list's third page, sending its codes from its keys and its screen entry. Whether anything on the
remote counts devices is not known; the firmware's infrared queue tells sixteen apart. The Harmony 600 and 700 run past their manuals' figures too,
[the architecture's README](../../architectures/harmony-600-650-700/README.md#not-known).

The configuration's own ceiling is separate: at most 128 state variables, and a device costs three plus
its inputs, so the device count binds first on every Logitech compile for this skin.

## Activities

* three activity keys, Watch TV, Watch a Movie, Listen to Music, plus More Activities for the rest
* how many activities a 650 may hold is **not stated** by Logitech's manual: "The number of activities you can add depends on the devices you have added". Every model with a screen took seven when Logitech's service was asked to copy seven into it, [how a Harmony works](../../how-a-harmony-works.md#a-remote-with-no-screen-holds-exactly-one-activity); whether that holds for a 650 is not known
* an activity key with no activity opens mode 0, "Use the Harmony setup software to add an Activity on this button", and the centre key under "Exit" returns to the screen before; an activity on no key still starts from the Activities menu
* which activity each activity key starts: MyHarmony's "Customize Activity Buttons", one activity per key and no empty choice, so a key is empty only with fewer than three activities
* no long press on an activity key, or on any key: the firmware raises press, repeat and release only, [keys.md](keys.md)
* a pass through device, a switch the picture only passes through: switched on and set to its input by the activity, and bound to no key and no screen item; this works on a 650
* the activity menu opens a new page when its last one is full, the page Logitech compiles
* the activity menu's order is **not the person's to choose** in MyHarmony on this model family, [the architecture's misc.md](../../architectures/harmony-600-650-700/misc.md); Logitech's compiles for a 650 do not follow the order the account stores, and the remote shows whatever order the configuration states
* a configuration with no activity starts and runs; More Activities then shows "add Activities" in Logitech's compile of a setup with no activity

## Favourite channels

* Under **Favorites** in the Watch TV activity, four to a page, each "the button beside the channel
  number or icon", in the manual's words.
* **23** at most, by Logitech's service, `MaxFavoriteChannels`; the forum table gives the same figure and
  the manual gives no number.
* **Kept per device, shown per activity**: MyHarmony saves favourites for a device, and an activity shows
  the favourites of the one device that changes its channels, on a page of their own. A "Favorite
  Channels" button among the activity's commands opens it, and a "Commands" button on it, three
  favourites beside it on its first page, goes back. A device that changes channels in no activity has
  its favourites in no screen and not in the file.
* **How a favourite sends**, read on Logitech's compile holding four on the box: its corner writes the
  favourite's place on the page into a variable and calls a list every favourite of the page shares;
  the variable's move to that place loads the channel's number and hands it to the box's number sender
  record, base slot 16, which sends the box's own digit keys' lists, the same construct as on the Harmony
  One. The compiled file holds one number sender record per device whose favourites are shown.
* **A document states no favourites for this model; a takeover makes them a subscreen**: a setup taken
  over with favourites gets each activity's page as a subscreen of the activity, named as the page's
  corner was, opened by the first entry of its screen, each favourite an entry tuning its channel through
  its device. Built from Logitech's compile above, the subscreen's entries send the same codes in the same
  order, read back from the built file; not yet seen on a unit.
* **A page of a person's own commands behind an entry**, a subscreen, on a device's page or an
  activity's screen, built as the favourites page is compiled, runs on a 650: opening, paging and going
  back send nothing and a command on it sends its code once,
  [the compiler page](../../architectures/harmony-600-650-700/compiler.md#a-page-that-opens-another-the-favourites-page);
  its way back on the key under the screen, labelled `<` and the name of the screen above, shows that
  screen. The SDK draws each subscreen in a colour of its own, a shade of the screen above unless the
  document states one: with none stated the default colours show on a 650, each level darker. Whether a
  colour the document states shows is not known,
  [the compiler page](../../architectures/harmony-600-650-700/compiler.md#a-page-that-opens-another-the-favourites-page).

## Help and the Remote Assistant

* **Help** asks whether things worked and resends what is needed; **held for 5 seconds** it opens
  advanced help, per the manual. What Logitech's advanced help offers on the 650 is not known. The SDK's
  delay fixing menu, behind Help held, runs on a 650: a delay changed in it is heard, the time from a
  device's power on to the next command going from 11.0 s to 7.0 s, and is kept across taking the
  batteries out; a read then reports it as a delay saved on the remote, 6.0 s where the document gives
  10.0 s, [the compiler page](../../architectures/harmony-600-650-700/compiler.md#the-menu-built).
  Pressed in an activity, Help resends the activity's power and input commands and asks about each device
  the activity uses, Logitech's Smart help; its screens and what each answer runs are the
  [compiler page's](../../architectures/harmony-600-650-700/compiler.md#an-activitys-help). An activity's Help
  built from a document runs on a 650 as that page reads it, asking about the activity's own devices
  alone.
* **Help belongs to what is running, not to a device**, on the 650 as on the 600 and 700:
  [how a Harmony works](../../how-a-harmony-works.md#help-belongs-to-what-is-running-never-to-a-device)
  has it whole.
* **The Remote Assistant** is shown after a sync and when an activity starts, can be turned off for a
  while from its own screen, and is back after the next sync, per the manual. MyHarmony offers
  `RemoteAssistant` as a setting for the 650 as for the 600 and 700; switched off, Logitech's compile holds
  no Assistant screens at all, below. With it built in, a 650 on 0.2 shows the Assistant screen after a start
  and after All Off, and Help from it is the running activity's; after "Turn off Assistant" All Off showed the
  Assistant screen again, with no restart between, in one run, which Logitech's compiles do not predict; why
  is not known.

## Sequences

Logitech's software allows up to 25 steps, [how a Harmony works](../../how-a-harmony-works.md#what-a-sequence-is-allowed-to-be-25-steps-and-20-seconds).
A sequence composed in the Harmony One's form runs on the 650, and its pause holds back every device of
the activity. **Logitech's own compile of a sequence for the 650 has that form.** How deep a sequence may
go is bounded by the firmware's forty instruction action queue, [the action language](../../config-format/actions.md).

## A command tuned

A count per press, a hold, a held key's wait and its pace, stated in a document for one command, are
sent on a 650 as stated: a count of 3 on a code followed by short repeat frames as the frame and three,
a wait of 600 ms and a pace of 200 ms, and a second's hold as the fewest frames that last it,
[sending](../../infrared/sending.md#how-many-times-a-press-sends-a-code).

A device's repeat count stated in a document is sent on a 650 as that many frames a press, four of the device's
commands heard at 3 and at 5, its held power code unchanged,
[sending](../../infrared/sending.md#how-many-times-a-press-sends-a-code).

## Delays

* **Power on delay** per device, 0 to 45 seconds in tenths.
* **Inter device delay** per device, 0 to 2 seconds in tenths. It holds back that device's own
  command, a tenth of a second per unit, in an activity's start and in All Off. **It acts only
  there and in Help**, which a Help key pressed in device mode reaches too: a device's own command
  pressed in device mode never waits for it, because only an activity's start, All Off and Help raise
  the variable it waits on. That last half is read from the configuration and not seen on a remote;
  [the compiler page](../../architectures/harmony-600-650-700/compiler.md#the-delay-step-before-every-command)
  has the reading.
* **Stated in a document**, a power on delay and an inter device delay are sent on a 650 as stated: the interval from a
  device's power code to its input, and the silence in front of a device's code that follows another device's, each
  move with the delay stated, within a tenth of a second.
* **A delay saved on the remote wins** over the configuration's at start, on the Harmony 600,
  [the architecture's memory page](../../architectures/harmony-600-650-700/memory.md#the-settings-store).
  A 650 read as found had **none saved**: its settings store held only setting `0x80` records,
  [memory.md](memory.md).
* A changed power on delay is live straight after a write and restart.

## Settings MyHarmony offers

* `GlowTime`, how long the screen stays lit: the configuration's timer 1, [display.md](display.md). MyHarmony sets it with a slider in its "Remote Backlight Settings" dialog; the slider's range is not known
* `TiltSensor`, waking when picked up, set in the same dialog. **On, the compile carries one flag instruction, `3F F101`, in three lists, timer 0's among them, and binds one event to one of those lists; off, it carries neither the instruction, nor that list, nor the binding**, and the timers, the screens and the variables do not change. With it on, tilting the remote lights a dark screen, as a key press does, [hardware.md](hardware.md). The flag arms the switch, whose firing raises the event, read on the Harmony 600's 0.2 build, one program with the 650's, [the band](../../config-format/actions.md#on-arch-14-0x3f-band-0xf0-nibble-1-arms-the-tilt-switch)
* `RemoteAssistant`, set under Settings in MyHarmony. **Off, Logitech's compiler builds no Assistant at all**: its six screens, the steps leading to them after a start and after All Off, and its one variable, which has no name, are absent, 26 lists, 6 screens and 1 variable on a setup of five activities. **On, the SDK builds it** as Logitech's compile holds it, [the compiler page](../../architectures/harmony-600-650-700/compiler.md#the-welcome-tour-and-the-remote-assistant)
* leave devices on when switching activities, **per device**, in the device's power settings: "I want to keep this device on when switching Activities and only turn it off when I press the Off button". In the configuration it removes that device's switch off from the start of every activity that does not use it; the activities that use it still switch it on and All Off still switches it off. Switching from an activity using the device to one without it sends the device nothing, and All Off switches it off

**The 650's own list is the first three of these and no others**, `GlowTime` at a default of 20 and the
other two on, as Logitech's service answers for a 650 and for the 600 and 700. Leaving devices on is set
per device, above, and is not one of the three settings.

**The remote's language is chosen apart from those three**, in MyHarmony's "Select Language For Your
Remote" dialog, and reaches the compile as its locale rather than as a setting; what it changes in the
configuration is **not known**.

## Learning

"IR learning: Yes (Up to 200 KHz)", done through MyHarmony with the old remote, manual page 15. **A 650 on
0.2 learns over USB**: captures of LG, Denon, Panasonic and KPN codes from their own remotes read back as
an infrared receiver heard the same press; the session is
[the platform's usb page](../../architectures/harmony-600-650-700/usb.md#learning-a-code) and
[its own](usb.md#learning-a-code). **A 650 on 0.4 learns the same way**: three presses of one key, the last
two agreeing, the code of the second kept.

**A learned code plays as it was learned, and a held one repeats**: a learned code with a held part, held down, sends
its frames and then its last frame over and over at the original remote's rhythm,
[what a learned key sends while it is held](../../infrared/sending.md#what-a-learned-key-sends-while-it-is-held).
**A device the catalogue does not know, made only of learned codes**, its definition marked learned, plays them from
its device mode keys and its screen, and the configuration holding it is read back as a learned device with its maker,
model and kind.

## Not known

* The device limit the remote enforces, if any, beyond the eight Logitech compiles.
* How a favourite's sending is built: read on the Harmony One only.
* Logitech's own advanced help screens on this model.
