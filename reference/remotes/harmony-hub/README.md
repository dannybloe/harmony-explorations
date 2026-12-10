# Harmony Hub

**The Harmony Hub is not a remote in the hand.** It is a small networked box of Logitech's last generation that
sits by the television and does what a remote asks: it holds the setup, sends the infrared, talks Bluetooth to a
game console and reaches devices on the home network. **Its firmware drives no keys and no screen**: the one
program that owns its hardware drives Wi-Fi, infrared, a private 2.4 GHz radio, Bluetooth and a status light, and
no keypad or panel, and its remotes draw their screens with a program the hub has not[^t-hub-hardware][^t-remote-hub].
Whether the case carries a button of any kind is not checked[^unchecked]. A [Harmony
Elite](../harmony-elite/README.md) is a remote sold with one. How evidence is marked is in [the reference's
README](../../README.md).

**What a hub is and does is stated once, for the platform**: [the hub's pages](../../architectures/harmony-touch/hub/README.md),
read in the hubs' firmware image, cover its Linux system, how it is reached over the home network, the commands
that drive its radios and infrared, how it is provisioned and re-homed, and its smart home side. This folder
holds what is this model's own: what one unit stated about itself over the cable, and what Logitech states
about skin 106[^r-hub-sysinfo].

**So some of the ten pages are short by nature.** Its firmware drives no keys, so [keys.md](keys.md) says whose
keys it answers; it drives no screen, so [display.md](display.md) says what it shows instead, a status light; and
it has no address a host can name, so [memory.md](memory.md) says where its configuration lives instead.

## Skins

<!-- generated:skins -->
| skin | model | regional twin | architecture | panel | touch | newest firmware the forum table knows |
|---|---|---|---|---|---|---|
| 106 | no record in models.ts |  | 17, the folder's | no record | no record |  |

Generated from `MODELS_BY_SKIN` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

Skin 106 is the hub's own, from its identity file and from its `bcdDevice`, `0x1106`[^r-hub-sysinfo]. Logitech's
client gives it the codename Creemore, and every one of its templates declares architecture 17, so on a hub the
remote's number and the templates' agree, where on the Touch and the Elite they do not[^t-touch-arch-client].
**The hubs' image is not this skin's alone**: its package descriptor names three skins, 97, 106 and
109[^t-hub-package]; Logitech's update service serves the image alike for 97 and 106, and serves none for
109[^s196]. Only skin 106 is this folder's, no unit of the others having been read[^unchecked].

## Key numbers

| | value | evidence |
|---|---|---|
| architecture | **17**, by its own report and in every template of skin 106 | [^r-hub-sysinfo], [^t-touch-arch-client] |
| USB product id | `0xC129`, [usb.md](usb.md) | [^r-hub-sysinfo] |
| `bcdDevice` | `0x1106`, BCD of `1000 + 106` | [^r-hub-sysinfo] |
| product string | `Harmony Remote` | [^r-hub-sysinfo] |
| firmware | 4.15.600, the production build of the hubs' image, [firmware.md](firmware.md) | [^r-hub-sysinfo], [^s196] |
| keys and screen | none driven by its firmware, [keys.md](keys.md) and [display.md](display.md) | [^t-hub-hardware], [^t-remote-hub] |
| reached | over a cable by the file protocol, and over the home network, [the hub's network](../../architectures/harmony-touch/hub/network.md) | [^r-hub-sysinfo], [^t-hub-network] |
| in Logitech's software | an enabled skin in the service's product table, and one Harmony Desktop handles by a path of its own | [^s136], [^s135] |

## The files

| file | what it holds |
|---|---|
| [keys.md](keys.md) | none of its own; the keys it answers are a paired remote's |
| [display.md](display.md) | no screen; the status light |
| [features.md](features.md) | what a hub does, and where each is described |
| [behaviour.md](behaviour.md) | how it behaves with no one holding it |
| [hardware.md](hardware.md) | what its identity file states, and the platform's hardware |
| [memory.md](memory.md) | where its configuration lives instead of an address |
| [firmware.md](firmware.md) | the version it reports and the image it runs |
| [usb.md](usb.md) | its identity on the cable, and what this library does with it |
| [misc.md](misc.md) | the names |

## Not checked

* Anything about a hub on the network, measured rather than read in its image[^unchecked].
* What its request channel answers over the cable[^unchecked].

[^t-hub-hardware]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^t-remote-hub]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_remote_and_hub.py)
[^r-hub-sysinfo]: Measured on a unit. Its USB descriptor, and its identity file `/sys/sysinfo`, read over the cable with one open, one read and one close of the file protocol.
[^t-touch-arch-client]: Stated by Logitech, in their client. [The test](../../../tests/harmony_touch/test_harmony_touch_architecture.py)
[^s196]: Stated by Logitech, by their service. [Section 196](../../../archive/findings.md#s196)
[^t-hub-network]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^s136]: Stated by Logitech, by their service. [Section 136](../../../archive/findings.md#s136)
[^s135]: Stated by Logitech, in their client. [Section 135](../../../archive/findings.md#s135)
[^t-hub-package]: Stated by Logitech. [The test](../../../tests/harmony_touch/test_harmony_touch_architecture.py)
[^unchecked]: Not checked.
