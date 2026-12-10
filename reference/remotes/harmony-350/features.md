# Harmony 350: features

What the 350 offers a person: up to eight devices behind four keys, one activity, five favourite
channels, and a second action on each device key when it is held. Below that, what Logitech's software
states the model can be given, and how far a configuration bears it out.

## The capability fields

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 104 | no record | no record | no record | no record | no record | yes |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

`MODELS_BY_SKIN` has no record for skin 104, so every column but the last says so; the **long press** comes
from Logitech's service's product records.

## What Logitech's service states

| | value |
|---|---|
| product family | Harmony350 |
| compiler architecture | 16 |
| max devices | 8 |
| max favourite channels | 5 |
| max activities | **1** |
| display | none |
| settings | none listed |
| capabilities stated | `Activities`, `LongPressAction`, `FavoriteChannels`, `CompiledRemoteButtonMapping`, `DeviceDelay` and `SupportsMHAssist` |
| not stated | `RemoteSettings`, `ColourDisplay`, `ActivityCompiledRemoteButtonMapping`, `SupportActivitySequence`, `ButtonSequences`, `LeaveDevicesPoweredOn`, `LocaleEnabled`, and `PartiallySetupActivities`, which the Harmony 300 states |

So no sequences and no remote settings. The table is the service's answer to
`UserAccountDirector/GetProductCapabilities2` for a skin 104 product.

## Devices: eight, and the long press is why

"Control up to eight devices individually using these four Device buttons, each with a short press or a
longer two second press", Logitech's setup guide. Logitech's service says 8, and a configuration its current
service compiles allocates its infrared table at that maximum whatever the device count,
[the architecture's memory.md](../../architectures/harmony-300-350/memory.md#the-configuration-container).
Four keys times two presses is exactly the stated maximum, where Logitech's service gives the Harmony 300 four
device keys, no long press and four devices, though a 350's configuration ran on a 300,
[the family's page](../../architectures/harmony-300-350/README.md#making-a-harmony-300-behave-as-a-harmony-350); the arithmetic is in
[how a Harmony works](../../how-a-harmony-works.md#holding-a-key-is-two-mechanisms-and-a-repeat-and-a-long-press-exclude-each-other).

## One activity

The **Watch TV** activity powers on and off "devices you use to watch TV"; pressing Watch TV again turns
them all off, by Logitech's setup guide. Logitech's product record states a maximum of one activity, and it is
the only enabled product with any value in that field; the 350 declares `Activities` where the Harmony 300
declares only `PartiallySetupActivities`. Why a remote without a screen holds one is in
[how a Harmony works](../../how-a-harmony-works.md#a-remote-with-no-screen-holds-exactly-one-activity).
Whether the limit is the remote's and not only the software's is **not known**: no configuration can be
given a second activity to compare. **In the configuration the activity is one key's binding**, which
sends codes or sets the devices' state variables and then selects one device's map, with no key map of its
own,
[the family's memory page](../../architectures/harmony-300-350/memory.md#the-six-slots-the-firmware-was-read-for).
**In Logitech's compiles it flips each device's power without asking whether the device is on**, so a device
switched on in its own mode beforehand would be switched off by Watch TV, which was not tried on a
remote; it sets inputs on the way on only,
[the activity](../../architectures/harmony-300-350/memory.md#the-activity).

## Favourite channels

"Program up to five Favorite Channels for your TV or cable/satellite receiver", Logitech's setup guide; 5 per
Logitech's service. **In Logitech's compiles, a configuration given five holds five**, each sent through the
number sender. **Each favourite key sends its channel as the device's own digits**, one code per digit
and nothing after the last, favourites 1 to 5 the channels in the order they were entered, and a channel
with a leading zero with its zero. Which code each favourite key is,
[keys.md](keys.md#how-each-code-is-known). The digits a favourite sends are not the records the device's digit
keys send but a copy of each with one block and no silence in front of it,
[the number sender](../../config-format/state.md#base-slot-16-the-number-sender).
**A favourite reads back off a configuration as its channel on its key**, since each is a binding of a
favourite key in the device's own map: Logitech's compile of five channels typed in reads back as those
five, 07 with its zero, in the order of the keys.

## A command tuned

A held key's wait and its pace, stated in a document for one command, are sent on a 350 as stated: a wait of 600 ms
and a pace of 200 ms on an amplifier's Volume Up in its device mode, its first repeat about 597 ms after the press and
the next about 199 ms apart, where an untuned key held beside it repeated at its code's own pace,
[sending](../../infrared/sending.md#how-many-times-a-press-sends-a-code).

## Delays

A configuration Logitech compiled for a 350 holds one pause of 170 tenths of a second in a list shaped like a power
on transition. It is the activity's own copy of the wait after a device is switched on, for the one device whose own
switch on list carries two waits, 100 and then 70; a unit is a tenth of a second,
[a device's power on delay](../../architectures/harmony-300-350/memory.md#a-devices-power-on-delay).

## Learning

**Its application 1.4 learns as the Harmony 650's 0.2 does, over the file protocol**: the same capture and the same
reports, started by the first read of the file `/ir/ir_cap` and stopped by a device control on it, so the 650's
reader serves it once it is told where the reports' sequence starts, [learning a code](../../usb-protocol/file-protocol.md#learning-a-code).
Its setup guide says nothing of learning, **and it has the receiver**: a 350 on 1.4.0 learns a set top box's code
off the box's own remote, two presses agreeing, and the code kept agrees with a Harmony 650's capture of the same
key, the first frames within 1 microsecond.

## Not known

* The device and activity limits as the remote enforces them.
* Any setting beyond those Logitech's service lists.
* A count per press stated in a document, heard on a 350.
