# Harmony 880

An activity based infrared universal remote from Logitech's classic generation, with a colour screen and a key
of its own for device mode. It is the Harmony 885 under its other regional name, one firmware build for the two,
with a face of its own: two keys printed with chevrons where the 885 has four colour keys. It is architecture 8,
whose shared platform is [the architecture folder](../../architectures/harmony-880-885/README.md). **What the 880
and the 885 share is stated once, in [the Harmony 885's folder](../harmony-885/README.md)**, and this folder
states what is the 880's own or was measured on one. Standing words and their meaning are in
[the reference's README](../../README.md).

**A Harmony 880 has been read over USB**: its version block, its configuration, its whole flash, and every key
pressed and its code read.[^t-harmony-880][^t-880-keys-u] How one behaves in a person's hand is the 885's
[behaviour page](../harmony-885/behaviour.md), from the manual and the firmware, and was not watched on an 880.

## Skins

<!-- generated:skins -->
| skin | model | regional twin | architecture | panel | touch | newest firmware the forum table knows |
|---|---|---|---|---|---|---|
| 15 | Harmony 880 | Harmony 885 | 8 | colour | no | 4.4.2 |

Generated from `MODELS_BY_SKIN` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

**Skin 15**, in the `bcdDevice`, the version block and the application of the remote read, and in base slot 1 of
the configuration read off it.[^t-harmony-880] The two application images differ in this value alone, 15 for the
880 and 17 for the 885, and a community comparison table records the 880 as `Eur#885`.[^s114][^x-forum-table]

## Key numbers

| | value |
|---|---|
| architecture | 8, in the version block and the configuration[^t-harmony-880] |
| USB product id | `0xC110`, `bcdDevice` `0x080F`, [usb.md](usb.md)[^t-harmony-880] |
| firmware | application 4.4, the 885's build but for the skin; bootloader the 880's own build, [firmware.md](firmware.md)[^t-harmony-880] |
| hardware | 1.8, with flash `0x49` from manufacturer `0x01`, [hardware.md](hardware.md)[^t-harmony-880] |
| screen | 128 by 160 pixels, colour, [display.md](display.md)[^s129] |
| keys | 53, every one pressed on a unit, [keys.md](keys.md)[^t-880-keys-u] |
| devices | at most 15, [features.md](features.md)[^s131] |

## The files

| file | what it holds |
|---|---|
| [keys.md](keys.md) | the 53 keys on the drawing and the code each raised |
| [display.md](display.md) | the screen |
| [features.md](features.md) | the device limit and what Logitech's service does for it |
| [behaviour.md](behaviour.md) | nothing of the 880's own beyond the 885's page |
| [hardware.md](hardware.md) | the hardware version and the learning sensor |
| [memory.md](memory.md) | what its flash was read to hold, region by region |
| [firmware.md](firmware.md) | the application and the bootloader read off a unit |
| [usb.md](usb.md) | its identity on the cable |
| [misc.md](misc.md) | the rest |

[^t-harmony-880]: Measured on a unit. [The test](../../../tests/harmony_880_885/test_harmony_880.py)
[^t-880-keys-u]: Measured on a unit. [The test](../../../tests/harmony_880_885/test_harmony_880_pressed_keys.py)
[^s114]: Read in the firmware. [Section 114](../../../archive/findings.md#s114)
[^x-forum-table]: Stated by a third party. [The comparison table](https://www.harmony-remote-forum.de/harmony_compare.php)
[^s129]: Measured in configurations. [Section 129](../../../archive/findings.md#s129)
[^s131]: Stated by Logitech, by their service. [Section 131](../../../archive/findings.md#s131)
