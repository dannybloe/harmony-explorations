# Harmony 700

An activity based infrared universal remote, its manual dated 2009, with a 1.5 inch colour screen above
the keypad, four keys flanking the screen and three below it, no touch panel, and **rechargeable** cells
charged over USB. It is one of three models on the same platform, the Harmony 600, 650 and 700, which
Logitech's own client calls architecture 14. What the three share is stated once in
[the architecture folder](../../architectures/harmony-600-650-700/README.md); this folder states what is
the 700's own.

The 700 is the **charging** sibling of the Harmony 650 and the colour sibling of the Harmony 600: the
same face, the same 128 by 128 raster, and NiMH cells charged through the USB socket. Like the other two
it **shows no clock**, [how a Harmony works](../../how-a-harmony-works.md).

## Skins

<!-- generated:skins -->
| skin | model | regional twin | architecture | panel | touch | newest firmware the forum table knows |
|---|---|---|---|---|---|---|
| 66 | Harmony 700 | Harmony 700 EMEA | 14 | colour | no | 2.5.0 |
| 69 | Harmony 700 EMEA | Harmony 700 | 14 | colour | no | 2.5.0 |

Generated from `MODELS_BY_SKIN` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

Skin 66 is the 700's own: two configurations a 700's owner published carry it, and a 700 reports it in its version
block. Skin 69 is the European model in Logitech's product list; no skin 69 remote or compile is known.

## Key numbers

| | value |
|---|---|
| architecture | 14 |
| USB product id | `0xC122`, shared with the 600 and 650; [usb.md](usb.md) |
| `bcdDevice` | `0x1066`, in the 2.8 image's descriptor and as the bus reports it, [the transport](../../usb-protocol/transport.md) |
| firmware | 2.8, application 76672 bytes, entry `0x1BB38`, Logitech's package; 2.5 and a 2.3 safe mode image also seen; [firmware.md](firmware.md) |
| screen | 1.5 inch, 128 by 128, "65,000 Color" in Logitech's manual; [display.md](display.md) |
| keys | 54 scan codes, on the 600's face; [keys.md](keys.md) |
| devices | 8 by Logitech's service and the 2010 manual, 6 by the 2009 manual; the remote runs a seventh; [features.md](features.md) |
| state variables over USB | live, variable `n` at data memory `0x900 + n` on build 2.8, the clock in variables 0 to 6 |
| power | rechargeable NiMH AA, charged through the USB socket with an AC adaptor, per Logitech's manual; [hardware.md](hardware.md) |
| external flash | 2 MiB SPI, EON F16, id `15:1C`; the 2.8 package's header names `0x14:0x1C`, 1 MiB |
| user configuration | external `0x030000` |
| long press | none, per Logitech's service |

## The files

| file | what it holds |
|---|---|
| [hardware.md](hardware.md) | processor, flash, the rechargeable cells and the charger, backlight, size |
| [keys.md](keys.md) | every key, the 600's scan codes carried over, the drawing |
| [display.md](display.md) | the colour panel, the raster, the charging battery screens |
| [features.md](features.md) | device limit, activities, favourites, help, delays, settings |
| [behaviour.md](behaviour.md) | device mode, what a sync, a write and a firmware install do, the Off screen |
| [memory.md](memory.md) | where the 700 differs from the architecture's map, the staging region |
| [firmware.md](firmware.md) | 2.3, 2.5 and 2.8, the install from a staged image, recovery |
| [usb.md](usb.md) | product id, version block, what a 700 answers, write standing |
| [misc.md](misc.md) | the published pair's timestamps, and the rest |

The architecture folder: [harmony-600-650-700](../../architectures/harmony-600-650-700/README.md).

## Not known

* Whether a skin 69 remote differs from skin 66 in anything but the region.
* Whether a remote of one skin runs a configuration stating the other, as a Harmony 600 that reports 71 runs one
  stating 73, [its page](../harmony-600/README.md). The SDK builds a document of either skin as one configuration and
  states the number the remote reports, [the SDK guide](../../sdk/guide.md).
* Which device limit the remote or Logitech's software enforces: a 700 runs seven devices, and an eighth is not
  tried.
* The hardware version a 700 reports.
