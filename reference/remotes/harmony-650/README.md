# Harmony 650

An activity based infrared universal remote from 2010, with a 1.5 inch colour screen above the
keypad, four keys flanking the screen and three below it, and no touch panel. It is one of
three models on the same platform, the Harmony 600, 650 and 700, which Logitech's own client calls
architecture 14. What the three share is stated once in
[the architecture folder](../../architectures/harmony-600-650-700/README.md); this folder states what is
the 650's own.

The 650 is the **colour** sibling of the Harmony 600 and the **battery** sibling of the Harmony 700:
the 600's face as Logitech's manual draws it, the same 128 by 128 raster, the 700's colour, and AA
cells where the 700 charges.

## Skins

<!-- generated:skins -->
| skin | model | regional twin | architecture | panel | touch | newest firmware the forum table knows |
|---|---|---|---|---|---|---|
| 72 | Harmony 650 | Harmony 650 EMEA | 14 | colour | no | 0.2 |
| 74 | Harmony 650 EMEA | Harmony 650 | 14 | colour | no | 0.2 |

Generated from `MODELS_BY_SKIN` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

Skin 72 is the 650's own. Its 0.2 firmware reports it as a constant of its own in the version
reply, the safe mode configuration in Logitech's 0.4 package carries it, and a 650 reports it in its
version block over USB. Skin 74 is the Harmony 650 EMEA, which Logitech's service lists; no
configuration compiled for skin 74 and no skin 74 remote is known.

## Key numbers

| | value |
|---|---|
| architecture | 14 |
| USB product id | `0xC122`, shared with the 600 and 700, [usb.md](usb.md) |
| firmware | 0.2 found on a 650; 0.4 the newest Logitech published, [firmware.md](firmware.md) |
| screen | 1.5 inch, 128 by 128, 65,000 colours |
| keys | 54 scan codes on the Harmony 600's face as the manual draws it, [keys.md](keys.md) |
| devices | 8 per Logitech's service, **5 per Logitech's manual**; Logitech compiles eight for a 650, [features.md](features.md) |
| power | AA alkaline cells, no charger |
| memory | the architecture's: a 2 MiB SPI flash chip beside the processor, the configuration from `0x030000`, [memory.md](memory.md) |
| clock on screen | **none** |
| long press | none |

## The files

| file | what it holds |
|---|---|
| [hardware.md](hardware.md) | processor, flash, battery, transmitters, backlight, size |
| [keys.md](keys.md) | every key, its scan code where known, the drawing |
| [display.md](display.md) | the panel, the raster, what the screen shows and does not show |
| [features.md](features.md) | device limit, activities, favourites, help, sequences, settings |
| [behaviour.md](behaviour.md) | device mode, starting and switching activities, what follows a restart |
| [memory.md](memory.md) | where a 650's bytes differ from the architecture's map |
| [firmware.md](firmware.md) | the builds, how the 650's 0.2 differs from the 600's, recovery |
| [usb.md](usb.md) | what the 650 states about itself on the cable |
| [misc.md](misc.md) | everything else |

The architecture folder: [harmony-600-650-700](../../architectures/harmony-600-650-700/README.md).

## Not known

* Whether a skin 74 remote differs from skin 72 in anything but the region.
* Which device limit, if any, the remote enforces, [features.md](features.md).
