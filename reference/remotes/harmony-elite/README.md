# Harmony Elite

The handheld remote of Logitech's Harmony Elite set, which is sold with a [Harmony Hub](../harmony-hub/README.md).
The hub holds the setup and carries out most of what the remote asks; the remote is a screen and a keypad in
front of it, and shows what its hub holds[^t-remote-hub]. It belongs to the Harmony Touch's generation and runs
the same firmware image as the Touch[^s196], with screens of its own[^t-touch-keys]. How evidence is marked is in
[the reference's README](../../README.md).

**Little here is the Elite's own.** Its identity was read off a unit over the cable, and two reads of its request
channel answered[^r-elite-sysinfo][^r-elite-reads]; the rest is Logitech's word, or read in the image it shares
with the Touch, and a fact read for the Touch holds for the Elite only where a source says the Elite runs the
same thing. How a remote of this generation drives its hub, takes its setup from it and draws its screens is
[the remote and the hub](../../architectures/harmony-touch/remote-and-hub.md), stated once for every hub paired
remote. Its face has not been read yet, so it has no drawing.

## Skins

<!-- generated:skins -->
| skin | model | regional twin | architecture | panel | touch | newest firmware the forum table knows |
|---|---|---|---|---|---|---|
| 111 | no record in models.ts |  | 17, the folder's | no record | no record |  |

Generated from `MODELS_BY_SKIN` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

Skin 111 is the remote's own, from its identity file and from its `bcdDevice`, `0x1111`[^r-elite-sysinfo].
Logitech's product table names skin 111 the Harmony Elite[^t-touch-products], its long press list names the
record `HarmonyElitePlus`[^t-long-press], and its client's templates give it the codename Hops[^t-touch-arch-client].
`packages/base/src/models.ts` has no record for it, as it has none for the Touch: a record states what a model's
hardware can do, and nothing has read those fields[^unchecked].

**Skin 112, the Harmony 950, is not this folder's.** Logitech's record for it is named `HarmonyElite` and sold as
the Harmony 950[^t-long-press]; the image is served for both skins, and the firmware loads the same screens for
both[^s196][^t-touch-keys]. No unit of it has been read, and whether its face is the Elite's is not
checked[^unchecked].

## Key numbers

| | value | evidence |
|---|---|---|
| architecture | **17 by its own report, 18 in Logitech's templates**, as with the Touch, [the platform](../../architectures/harmony-touch/README.md#which-architecture-number-17-or-18) | [^r-elite-sysinfo], [^t-touch-arch-client] |
| USB product id | `0xC12B`, the Touch's, [usb.md](usb.md) | [^r-elite-sysinfo] |
| `bcdDevice` | `0x1111`, BCD of `1000 + 111` | [^r-elite-sysinfo] |
| firmware | 4.15.330, the production build of the image Logitech serves for the Touch, Ultimate, Ultimate One, Ultimate Home, Elite and 950, [firmware.md](firmware.md) | [^r-elite-sysinfo], [^s196] |
| screens | the image's Hops screens, which it loads for skins 111 and 112 and for no other, [display.md](display.md) | [^t-touch-keys] |
| keys | not drawn yet; the image's factory test for the Hops screens lays out 35 keys by name, [keys.md](keys.md) | [^t-touch-keys] |
| devices | up to 15, by Logitech's product table | [^t-touch-products] |
| favourite channels | up to 50, by Logitech's product table | [^t-touch-products] |
| long press | yes | [^t-long-press] |
| setup | taken from its hub: a unit reported the mode of a remote provisioned from a hub, [behaviour.md](behaviour.md) | [^r-elite-reads], [^t-remote-hub] |

## The files

| file | what it holds |
|---|---|
| [keys.md](keys.md) | the keys the image names for these screens; no drawing yet |
| [display.md](display.md) | the screens the image draws for this model |
| [features.md](features.md) | Logitech's limits, the long press, and the smart home side of a hub paired remote |
| [behaviour.md](behaviour.md) | driving its hub and taking its setup from it |
| [hardware.md](hardware.md) | what its identity file states, and the generation's remote hardware |
| [memory.md](memory.md) | the paths that answered, and where its configuration comes from |
| [firmware.md](firmware.md) | the version it reports and the image it runs |
| [usb.md](usb.md) | its identity on the cable, and what this library does with it |
| [misc.md](misc.md) | the names |

## Not checked

* Its face, its keys and its screen, read off a unit[^unchecked].
* Whether the file served for skin 111 is byte for byte the Touch's: that was measured for the files served for
  skins 99 and 112 only[^s196][^unchecked].

[^t-remote-hub]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_remote_and_hub.py)
[^s196]: Stated by Logitech, by their service. [Section 196](../../../docs/findings.md#s196)
[^t-touch-keys]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_keys.py)
[^r-elite-sysinfo]: Measured on a unit. Its USB descriptor, and its identity file `/sys/sysinfo`, read over the cable with one open, one read and one close of the file protocol.
[^r-elite-reads]: Measured on a unit. The two reads its request channel carries for this model, the provisioning information and the tags of its stored configuration, each answered.
[^t-touch-products]: Stated by Logitech, by their service. [The test](../../../tests/logitech/test_host_client.py)
[^t-long-press]: Stated by Logitech, by their service. [The test](../../../packages/base/test/models.test.ts)
[^t-touch-arch-client]: Stated by Logitech, in their client. [The test](../../../tests/harmony_touch/test_harmony_touch_architecture.py)
[^unchecked]: Not checked.
