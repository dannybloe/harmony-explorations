# Harmony 555

An activity based infrared universal remote from Logitech's classic generation, with a monochrome screen of
96 by 64 pixels. It is architecture 9,[^t-harmony-555] whose shared platform is
[the architecture folder](../../architectures/harmony-5xx/README.md). This folder states what is the 555's own.
Standing words and their meaning are in [the reference's README](../../README.md).

**What has been measured on a unit is its identity and its firmware**: what it reports on the cable, the two
firmware images it stores, and the model record of a configuration read off it.[^t-harmony-555] Its face is the
[Harmony 525's](../harmony-525/README.md) with two keys more, drawn from the manual's line drawing and a
photograph, [keys.md](keys.md). Nothing has been written to one, so everything the 525's folder says about scan
codes and about writing applies to the 525 and not yet to this model.

## Skins

<!-- generated:skins -->
| skin | model | regional twin | architecture | panel | touch | newest firmware the forum table knows |
|---|---|---|---|---|---|---|
| 48 | Harmony 555 | Harmony 550 | 9 | monochrome | no | 3.0 |

Generated from `MODELS_BY_SKIN` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

Skin 48 is measured in a remote's `bcdDevice`, its version block and its firmware image, and in the
configuration read off it.[^t-harmony-555][^t-harmony-555-c] Logitech's client names skin 48 the Harmony 555
and 41 the Harmony 550,[^s207] and the forum table pairs the two as regional names.[^x-forum-table] Whether the
550's face is this one is not checked.[^unchecked]

## Key numbers

| | value |
|---|---|
| architecture | 9, in the version block and in the configuration's architecture record[^t-harmony-555][^t-harmony-555-c] |
| USB product id | `0xC111`, which the Harmony 525 and 515 enumerate too, [usb.md](usb.md)[^t-harmony-555] |
| `bcdDevice` | `0x0930`: protocol 9 and skin 48 in plain binary[^t-harmony-555] |
| firmware | application 3.0, a build of its own and not the 525's 3.0, [firmware.md](firmware.md)[^t-harmony-555] |
| board | revision 3.0, [hardware.md](hardware.md)[^t-harmony-555] |
| screen | 96 by 64 pixels, the architecture's raster, [display.md](display.md) |
| keys | 52 on the drawing, the 525's 50 and two round keys of its own, [keys.md](keys.md) |
| devices | at most 15, by the forum table, [features.md](features.md)[^x-forum-table] |

## The files

| file | what it holds |
|---|---|
| [keys.md](keys.md) | the keys, and where the face differs from the 525's |
| [display.md](display.md) | the screen |
| [features.md](features.md) | the device limit and the keys the forum table credits it with |
| [behaviour.md](behaviour.md) | what the remote does for the person holding it |
| [hardware.md](hardware.md) | what is inside |
| [memory.md](memory.md) | what is the model's own, beyond its architecture |
| [firmware.md](firmware.md) | the two images, and how they relate to the 525's |
| [usb.md](usb.md) | its identity on the cable |
| [misc.md](misc.md) | the rest |

[^t-harmony-555]: Measured on a unit. [The test](../../../tests/harmony_5xx/test_harmony_555.py)
[^t-harmony-555-c]: Measured in configurations. [The test](../../../tests/harmony_5xx/test_harmony_555.py)
[^unchecked]: Not checked.
[^s207]: Stated by Logitech, in their client. [Section 207](../../../archive/findings.md#s207)
[^x-forum-table]: Stated by a third party. [The comparison table](https://www.harmony-remote-forum.de/harmony_compare.php)
