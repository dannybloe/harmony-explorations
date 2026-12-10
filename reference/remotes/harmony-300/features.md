# Harmony 300: features

What Logitech's software lets a person set on a Harmony 300: four devices, favourite channels, and one shortcut
that switches several devices on, which Logitech does not call a full activity. **These are the service's
choices for this model and not limits of the remote**: the Harmony 300 runs a configuration compiled for a
Harmony 350, with eight devices and a long press, once one entry is added,
[the family's page](../../architectures/harmony-300-350/README.md#making-a-harmony-300-behave-as-a-harmony-350).
A document the SDK builds for a Harmony 300 takes that layout, and where it still differs from a 350's build is
on the same page.

## The capability fields

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 78 | no record | no record | no record | no record | no record | no |
| 79 | no record | no record | no record | no record | no record | no |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

`MODELS_BY_SKIN` has no record for skins 78 and 79, so every column but the last says so. **Long press**
is `SKINS_WITH_A_LONG_PRESS`, Logitech's own list of the models that have one, which names
neither.

## What Logitech's service states

For a skin 79 entry, `UserAccountDirector/GetProductCapabilities2`:

| | value |
|---|---|
| product family | Harmony300, compiler architecture 16 |
| max devices | 4 |
| max favourite channels | 4 for the skin 79 entry; the product table gives skin 78 5 |
| max activities | not stated |
| display | none |
| settings | none listed |
| capabilities stated | FavoriteChannels, CompiledRemoteButtonMapping, PartiallySetupActivities, DeviceDelay, and `Harmony300EMEA` naming the model |
| not stated | **Activities**, LongPressAction, SupportsMHAssist, RemoteSettings, ColourDisplay, sequences, LeaveDevicesPoweredOn, LocaleEnabled |

The skin 79 product is named "Harmony 300 EMEA" and displayed as "Harmony 300".

## Devices, the activity and the favourites

**Devices.** Logitech's service says 4, and **every configuration it compiles for a 300 carries four
infrared groups**, allocated at the maximum with the unused ones empty, the family's rule,
[the family's memory.md](../../architectures/harmony-300-350/memory.md). The group index is the device key,
[keys.md](keys.md). This is the service's maximum and not the remote's, which held eight when given a compile
for a 350.

**The activity.** The 300 states no `Activities` capability, only `PartiallySetupActivities`, and a remote
with no screen took exactly one activity when activities were copied into it through Logitech's service,
[how a Harmony works](../../how-a-harmony-works.md#a-remote-with-no-screen-holds-exactly-one-activity). Its setup
guide: "Watch TV with one click: Turn your TV and cable/ satellite box on with a single button
press". A person who set one up describes it as a shortcut that switches several devices on and does
not remap the keypad, which is an activity's switch on step without its keypad map. **It is held as one
binding of the family's key table**, the same as the 350's activity; raw slot 6's extra entry is that key table,
[the family's memory page](../../architectures/harmony-300-350/memory.md#the-activity).

**Favourite channels.** "Personalize buttons: Jump to your favorite channels", Logitech's setup
guide. **In Logitech's compile, a configuration given four favourites, 1, 2, 3 and 666, holds four**, sent
through the number sender as integers; how the number sender works is
[the configuration format's](../../config-format/state.md#base-slot-16-the-number-sender). **They read back as
channels on the keys that hold them**: the keys printed 1 to 4 send 1, 3, 2 and 666 in that configuration, so the
order they were typed in is not what the keys hold.

## Learning

**Its application 1.4 learns as the Harmony 650's 0.2 does, over the file protocol**: the same capture and the same
reports, started by the first read of the file `/ir/ir_cap` and stopped by a device control on it, so the 650's
reader serves it once it is told where the reports' sequence starts, [learning a code](../../usb-protocol/file-protocol.md#learning-a-code).
Its setup guide says nothing of learning, **and it has the receiver**: a 300 on 1.4.0 learns a set top box's code
off the box's own remote, two presses agreeing, and the code kept agrees with a Harmony 650's capture of the same
key, the first frames within 1 microsecond.
A learned code with a held part, held down, sends its frames and then its last frame over and over at the original
remote's rhythm, [what a learned key sends while it is held](../../infrared/sending.md#what-a-learned-key-sends-while-it-is-held).

## Not known

* The device limit as the remote enforces it.
* Any setting.
