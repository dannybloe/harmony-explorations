# Harmony 665

An activity based infrared universal remote with a colour screen above the keypad, four keys flanking the
screen and three below it, and no touch panel. It runs on the platform of the Harmony 600, 650 and 700,
architecture 14,[^t-harmony-665] whose shared facts are stated once in
[the architecture folder](../../architectures/harmony-600-650-700/README.md); this folder states what is the
665's own. How a fact's footnote names its evidence is in [the reference's README](../../README.md#how-to-read-a-footnote).

**What has been measured on a unit is its identity, its configuration, its external flash and the processor's own
flash**: what it reports on the cable, the model record of a configuration read off it, what its 2 MiB of flash hold,
and its application.[^t-harmony-665] **A configuration built by this library from a document has also run on it**: written through
the record taken of its configuration, it was heard sending what the document states, a command tuned with a repeat
count, a held delay and pace or a hold among them.[^t-665-tuned-runs]
**Its face is the [Harmony 700's](../harmony-700/README.md)** apart from the logo, by a person's comparison of the
two,[^t-models] so its drawing is the 700's with its own model number, [keys.md](keys.md). **Its application, a 0.5
build, is read out of the processor's own flash**, and holds the cache drop, the restart and the section seeker a
configuration write and our record rest on, [firmware.md](firmware.md).

## Skins

<!-- generated:skins -->
| skin | model | regional twin | architecture | panel | touch | newest firmware the forum table knows |
|---|---|---|---|---|---|---|
| 75 | Harmony 665 |  | 14 | colour | no | 0.2 |

Generated from `MODELS_BY_SKIN` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

Skin 75 is measured in a remote's `bcdDevice` and its version block, and in the configuration read off
it.[^t-harmony-665][^t-harmony-665-c] Logitech's service places skin 75 on this architecture;[^s131] no regional
twin of it is known.[^unchecked]

## Key numbers

| | value |
|---|---|
| architecture | 14, in the version block and in the configuration's architecture record[^t-harmony-665][^t-harmony-665-c] |
| USB product id | `0xC122`, which the Harmony 600, 650 and 700 enumerate too, [usb.md](usb.md)[^t-harmony-665] |
| `bcdDevice` | `0x1075`: BCD of 1000 plus skin 75[^t-harmony-665] |
| firmware | application 0.5, 75968 bytes, closest to the Harmony 650's 0.4, [firmware.md](firmware.md)[^t-harmony-665] |
| hardware | version 1.4, [hardware.md](hardware.md)[^t-harmony-665] |
| screen | colour, 128 by 128 pixels, the architecture's raster, [display.md](display.md) |
| keys | 54 on the drawing, the Harmony 700's face, [keys.md](keys.md)[^t-models] |
| devices | 10 per Logitech's service, [features.md](features.md)[^s136] |
| memory | the architecture's: 2 MiB of SPI flash, the configuration from `0x030000`, [memory.md](memory.md)[^t-harmony-665] |
| clock on screen | not checked on a 665; the Harmony 600, 650 and 700 show none, [display.md](display.md)[^unchecked] |

## The files

| file | what it holds |
|---|---|
| [keys.md](keys.md) | the keys, the drawing it shares with the 700, and where its scan codes come from |
| [display.md](display.md) | the screen |
| [features.md](features.md) | the device limit and the capabilities Logitech states |
| [behaviour.md](behaviour.md) | what the remote does for the person holding it |
| [hardware.md](hardware.md) | what is inside |
| [memory.md](memory.md) | where the 665's flash differs from the architecture's map |
| [firmware.md](firmware.md) | the 0.5 application and its status screen library |
| [usb.md](usb.md) | its identity on the cable |
| [misc.md](misc.md) | the rest |

[^t-harmony-665]: Measured on a unit. [The test](../../../tests/harmony_600_650_700/test_harmony_665.py)
[^t-harmony-665-c]: Measured in configurations. [The test](../../../tests/harmony_600_650_700/test_harmony_665.py)
[^t-models]: Measured on a unit. [The test](../../../packages/silhouettes/test/models.test.ts)
[^unchecked]: Not checked.
[^s131]: Stated by Logitech, by their service. [Section 131](../../../docs/findings.md#s131)
[^s136]: Stated by Logitech, by their service. [Section 136](../../../docs/findings.md#s136)
[^t-665-tuned-runs]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/tuned-commands-600-665-700-runs.test.ts)
