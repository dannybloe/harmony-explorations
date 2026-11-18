# Harmony Hub: features

What a Harmony Hub does. Each is read in the hubs' image and described once, on the platform's hub pages; this
page says where.

## The capability fields

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 106 | no record | no record | no record | no record | no record | no |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

`MODELS_BY_SKIN` has no record for skin 106, so every column but the last says so[^unchecked]. The last is
`SKINS_WITH_A_LONG_PRESS` in the same file, a list copied from Logitech's product records; no test holds that skin
106 is absent from it, so whether Logitech's record for the hub declares a long press is not checked[^unchecked].

## What it does, and where each is described

| | where | evidence |
|---|---|---|
| holds the setup a paired remote shows, as documents of the same kind the Touch is given | [provisioning](../../architectures/harmony-touch/hub/provisioning.md#the-configuration-the-hub-serves) | [^t-hub-provisioning] |
| sends and learns infrared, from its own blaster or a paired mini blaster | [the hub's hardware](../../architectures/harmony-touch/hub/hardware.md#infrared) | [^t-hub-hardware] |
| drives Bluetooth devices and acts as a keyboard | [the hub's hardware](../../architectures/harmony-touch/hub/hardware.md#bluetooth-and-keyboard) | [^t-hub-hardware] |
| answers on the home network, with no account and no service of Logitech's | [the hub's network](../../architectures/harmony-touch/hub/network.md) | [^t-hub-network] |
| controls smart home systems and networked media devices | [automation](../../architectures/harmony-touch/hub/automation.md) | [^t-hub-automation] |
| clears a previous owner's setup when it is set up again | [a second hand hub](../../architectures/harmony-touch/hub/provisioning.md#a-second-hand-hub) | [^t-hub-provisioning] |

## Not checked

* Any of it on a unit[^unchecked].
* The device and favourite limits Logitech's service states for skin 106[^unchecked].

[^t-hub-provisioning]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^t-hub-hardware]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^t-hub-network]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^t-hub-automation]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^unchecked]: Not checked.
