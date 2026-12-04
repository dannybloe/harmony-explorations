# Harmony 300: features

What Logitech's software lets a person set on a Harmony 300: four devices, favourite channels, and one shortcut
that switches several devices on, which Logitech does not call a full activity. **These are the service's
choices for this model and not limits of the remote**: the Harmony 300 runs a configuration compiled for a
Harmony 350, with eight devices and a long press, once one entry is added,
[the family's page](../../architectures/harmony-300-350/README.md#making-a-harmony-300-behave-as-a-harmony-350).
A document this project builds for a Harmony 300 takes that layout, and where it still differs from a 350's build is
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
neither[^t-long-press].

## What Logitech's service states

For a skin 79 entry, `UserAccountDirector/GetProductCapabilities2`:

| | value | evidence |
|---|---|---|
| product family | Harmony300, compiler architecture 16 | [^t-capabilities] |
| max devices | 4 | [^s264], [^t-capabilities] |
| max favourite channels | 4 for the skin 79 entry; the product table gives skin 78 5 | [^s265], [^t-capabilities] for 79; [^t-product-table] for 78 |
| max activities | not stated | [^t-capabilities] |
| display | none | [^t-capabilities] |
| settings | none listed | [^t-capabilities] |
| capabilities stated | FavoriteChannels, CompiledRemoteButtonMapping, PartiallySetupActivities, DeviceDelay, and `Harmony300EMEA` naming the model | [^s265] for `PartiallySetupActivities`; [^t-capabilities] for the whole list |
| not stated | **Activities**, LongPressAction, SupportsMHAssist, RemoteSettings, ColourDisplay, sequences, LeaveDevicesPoweredOn, LocaleEnabled | [^s265] for `Activities`; [^t-long-press] for `LongPressAction`; [^t-capabilities] for the whole list |

The skin 79 product is named "Harmony 300 EMEA" and displayed as "Harmony 300"[^t-capabilities].

## Devices, the activity and the favourites

**Devices.** Logitech's service says 4[^s264], and **every configuration it compiles for a 300 carries four
infrared groups**, allocated at the maximum with the unused ones empty[^s264b], the family's rule,
[the family's memory.md](../../architectures/harmony-300-350/memory.md). The group index is the device key,
[keys.md](keys.md). This is the service's maximum and not the remote's, which held eight when given a compile
for a 350.

**The activity.** The 300 states no `Activities` capability, only `PartiallySetupActivities`[^s265], and a remote
with no screen took exactly one activity when model records were filled through Logitech's copy step,
[how a Harmony works](../../how-a-harmony-works.md#a-remote-with-no-screen-holds-exactly-one-activity). Its setup
guide: "Watch TV with one click: Turn your TV and cable/ satellite box on with a single button
press"[^unchecked]. A person who set one up describes it as a shortcut that switches several devices on and does
not remap the keypad[^s265c], which is an activity's switch on step without its keypad map. **It is held as one
binding of the family's key table**, the same as the 350's activity,
[the family's memory page](../../architectures/harmony-300-350/memory.md#the-activity)[^t-harmony-350-slots-c].
This said raw slot 6's extra entry was a candidate for the activity<!--superseded--> until the firmware reading of
that slot: the extra entry is the key table[^t-harmony-350-slots-c].

**Favourite channels.** "Personalize buttons: Jump to your favorite channels", Logitech's setup
guide[^unchecked]. **A configuration given four favourites, 1, 2, 3 and 666, holds four**, sent through the number
sender as integers[^s265d]; how the number sender works is
[the configuration format's](../../config-format/state.md#base-slot-16-the-number-sender). **They read back as
channels on the keys that hold them**: the keys printed 1 to 4 send 1, 3, 2 and 666 in that configuration, so the
order they were typed in is not what the keys hold[^t-noscreen-favourites].

## Learning

**Its application 1.4 learns as the Harmony 650's 0.2 does, over the file protocol**: the same capture and the same
reports, started by the first read of the file `/ir/ir_cap` and stopped by a device control on it, so the 650's
reader serves it once it is told where the reports' sequence starts, [learning a code](../../usb-protocol/file-protocol.md#learning-a-code).[^t-filelearn]
Its setup guide says nothing of learning, **and it has the receiver**: a 300 on 1.4.0 learns through this library, a
code learned off a device's original remote agreeing with a Harmony 650's capture of the same key.[^r-300-learn] This said whether
it carries the receiver was not checked<!--superseded--> until a learn on a unit.
A learned code with a held part, held down, sends its frames and then its last frame over and over at the original
remote's rhythm, [what a learned key sends while it is held](../../infrared/sending.md#what-a-learned-key-sends-while-it-is-held)[^t-learned-held-runs].

## Not checked

* The device limit as the remote enforces it.
* Whether the Watch TV shortcut is an activity in the file.
* Any setting.

[^t-long-press]: Stated by Logitech, by their service. [The test](../../../packages/base/test/models.test.ts)
[^t-capabilities]: Stated by Logitech, by their service. [The test](../../../tests/logitech/test_product_capabilities.py)
[^s264]: Stated by Logitech, by their service. [Section 264](../../../docs/findings.md#s264)
[^s265]: Stated by Logitech, by their service. [Section 265](../../../docs/findings.md#s265)
[^t-product-table]: Stated by Logitech, by their service. [The test](../../../tests/logitech/test_host_client.py)
[^s264b]: Measured in configurations. [Section 264](../../../docs/findings.md#s264)
[^unchecked]: Not checked.
[^s265c]: Measured on a unit. [Section 265](../../../docs/findings.md#s265)
[^s265d]: Measured in configurations. [Section 265](../../../docs/findings.md#s265)
[^t-harmony-350-slots-c]: Measured in configurations. [The test](../../../tests/harmony_300_350/test_harmony_350_slots.py)
[^t-noscreen-favourites]: Measured in configurations. [The test](../../../packages/config/test/families/harmony-300-350/noscreenfavourites.test.ts)
[^t-filelearn]: Read in the firmware. [The test](../../../packages/usb/test/write/filelearn.test.ts)
[^t-learned-held-runs]: Measured on a unit. [The test](../../../packages/bench/test/learning/learned-held-runs.test.ts)
[^r-300-learn]: Measured on a unit. A Harmony 300 on 1.4.0 learning a KPN code from the box's own remote over the file protocol, two presses agreeing, the kept capture agreeing with a Harmony 650's capture of the same key, first frames within 1 microsecond.
