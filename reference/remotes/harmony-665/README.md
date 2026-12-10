# Harmony 665

An activity based infrared universal remote with a colour screen above the keypad, four keys flanking the
screen and three below it, and no touch panel. It runs on the platform of the Harmony 600, 650 and 700,
architecture 14, whose shared facts are stated once in
[the architecture folder](../../architectures/harmony-600-650-700/README.md); this folder states what is the
665's own.

**Its face is the [Harmony 700's](../harmony-700/README.md)** apart from the logo, so its drawing is the 700's with
its own model number, [keys.md](keys.md). **Its application is a 0.5 build of its own**, closest to the Harmony 650's
0.4, and holds the cache drop, the restart and the section seeker a configuration write and the SDK's record rest
on, [firmware.md](firmware.md). **A configuration built by the SDK from a document runs on it** and sends what the
document states, a command tuned with a repeat count, a held delay and pace or a hold among them.

## Skins

<!-- generated:skins -->
| skin | model | regional twin | architecture | panel | touch | newest firmware the forum table knows |
|---|---|---|---|---|---|---|
| 75 | Harmony 665 |  | 14 | colour | no | 0.2 |

Generated from `MODELS_BY_SKIN` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

A 665 reports skin 75 in its `bcdDevice` and its version block, and the configuration read off one states it.
Logitech's service places skin 75 on this platform; no regional twin of it is known.

## Key numbers

| | value |
|---|---|
| architecture | 14, in the version block and in the configuration's architecture record |
| USB product id | `0xC122`, which the Harmony 600, 650 and 700 enumerate too, [usb.md](usb.md) |
| `bcdDevice` | `0x1075`: BCD of 1000 plus skin 75 |
| firmware | application 0.5, 75968 bytes, closest to the Harmony 650's 0.4, [firmware.md](firmware.md) |
| hardware | version 1.4, [hardware.md](hardware.md) |
| screen | colour, 128 by 128 pixels, the architecture's raster, [display.md](display.md) |
| keys | 54 on the drawing, the Harmony 700's face, [keys.md](keys.md) |
| devices | 10 per Logitech's service, [features.md](features.md) |
| memory | the architecture's: 2 MiB of SPI flash, the configuration from `0x030000`, [memory.md](memory.md) |
| clock on screen | not known on a 665; the Harmony 600, 650 and 700 show none, [display.md](display.md) |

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
