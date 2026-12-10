# Harmony 5xx: the shared platform

The Harmony 5xx remotes are Logitech's classic generation of activity remotes with a small monochrome
screen: the 510, 515, 520, 525, 550, 555 and the Harmony for Xbox 360. Inside they are one design, a
small Microchip processor running the remote and a separate 512 KiB flash chip holding its configuration
and two stored copies of its firmware. This folder describes that design once, so that what the models
share is stated in one place and named as the platform's.

**Architecture 9** is the platform's number in concordance's table, in Logitech's own client and in this
project.[^x-concordance][^s197] This library's model table, `MODELS_BY_SKIN` in `packages/base/src/models.ts`,
places the seven models above on it, naming each skin as Logitech's client does;[^s207] Logitech's own
protocol templates confirm one of them, the 510, and for the others the placement is not checked against a
remote or a specification.[^unchecked] **Three of them have been measured**: the Harmony 525,[^s76] whose
folder is [harmony-525](../../remotes/harmony-525/README.md), and the Harmony 515 and 555, each for its USB
identity, its firmware build and one configuration read off it.[^t-harmony-515][^t-harmony-555] So everything in
this folder that is measured or read in a firmware image is measured on a Harmony 525 or read in its image unless
it names the 515 or the 555, and whether the other models share it is not checked.[^unchecked]

| model | folder | what is known |
|---|---|---|
| Harmony 525 | [harmony-525](../../remotes/harmony-525/README.md) | measured on a unit and read in its firmware images |
| Harmony 520 | none | nothing measured. The 525 under its other regional name, with a face of its own, [the 525's README](../../remotes/harmony-525/README.md) |
| Harmony 515 | [harmony-515](../../remotes/harmony-515/README.md) | its USB identity and version block measured on a unit, and its two stored firmware images read off it: firmware 3.4, a different build from the 525's 3.0[^t-harmony-515] |
| Harmony 555 | [harmony-555](../../remotes/harmony-555/README.md) | its USB identity and version block measured on a unit, and its two stored firmware images read off it: firmware 3.0, a build of its own and not the 525's 3.0[^t-harmony-555] |
| Harmony 510, 550, Xbox 360 | none | nothing measured. `models.ts` places them here; Logitech's protocol templates name skin 68, the Harmony 510, at architecture 9[^s197] |

Concordance's table lists a Harmony 522 here as well, which `models.ts` names without a
record.[^x-concordance]

## Skins

<!-- generated:skins -->
| skin | model | panel | max devices | favourite channel buttons | newest firmware the forum table knows |
|---|---|---|---|---|---|
| 18 | Harmony 520 | monochrome | 12 | none | 3.0 |
| 22 | Harmony 525 | monochrome | 12 | none | 3.0 |
| 36 | Harmony Xbox 360 | monochrome | 12 | none | 3.0.0 |
| 41 | Harmony 550 | monochrome | 15 | none | 3.0 |
| 48 | Harmony 555 | monochrome | 15 | none | 3.0 |
| 67 | Harmony 515 | monochrome | 5 | none | 3.4.0 |
| 68 | Harmony 510 | monochrome | 5 | none | 3.4.0 |

Generated from `MODELS_BY_SKIN` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

Skin 22 is measured in a remote's version block and in its firmware's literals,[^s76][^s57] and skin 67 in a
remote's descriptor, its version block and its firmware image, and in the configuration read off it, which
also measured that row's firmware, 3.4, on a unit.[^t-harmony-515] Skin 48 is measured the same four ways, with
that row's firmware, 3.0.[^t-harmony-555] Every other row
names its model as Logitech's client does;[^s207] the device maxima of skins 18, 22 and 36 are Logitech's
service's,[^s136] and the remaining capability columns are the forum comparison table's.[^x-forum]

## Shared, in one table

Measured or read on a Harmony 525, per the opening paragraph.

| | value |
|---|---|
| processor | a `PIC18F4550` family part: 32 KiB program flash, 256 bytes EEPROM, 2048 bytes data memory.[^s119] Concordance names the `PIC18LF4550`[^x-concordance] |
| external flash | a 512 KiB serial part, id `FF:12`, at protocol addresses `0x800000` to `0x880000`, [memory.md](memory.md)[^s76][^s268] |
| execution | the application runs out of internal flash; external flash holds the application and the safe mode image as stored copies the bootloader installs from, [firmware.md](firmware.md)[^s76][^s118] |
| user configuration | flash `0x820000`; the container's own pointers count from `0x020000`[^s76] |
| container | `AHCM` and `MCHA`, marker `CMAH`, format `0x1400` (the same as architecture 14, so the format word does not identify an architecture), 20 pointer slots in the base layout with no insertions, architecture 9 in base slot 1, no key table after the marker[^s76b] |
| infrared | class 5 in every record: a code spelled from a dictionary of short pulse blocks, [infrared records](../../config-format/infrared-records.md)[^s82] |
| screen raster | 96 by 64, one bit a pixel[^s62][^s148] |
| keypad | 8 by 8 over one sense line, scan code `group * 8 + column`[^s89] |
| state variables the firmware owns | 0 to 12, where architectures 8, 12, 14 and 16 own 0 to 17[^s284][^t-state-block] |
| USB | product id `0xC111`, a seven field version block, `bcdDevice` as protocol and skin in plain hex, on the 515 and 555 as on the 525, [usb.md](usb.md)[^s76][^t-harmony-515][^t-harmony-555] |
| the host protocol family | the HID command protocol: Logitech groups architectures 9, 12 and 14 as one legacy protocol, and every other architecture takes the file protocol[^s197] |
| Logitech's software | the classic Harmony Remote Software. Logitech's live service accepts a skin 22 remote and has it switched off, so it compiles no configuration for one[^s135][^s145] |

**What makes this architecture different to write to**, stated once here and in each file it bears on:
the application firmware's stored copy sits one 64 KiB erase block below the configuration, and the
firmware bounds an external flash erase by the part and nothing finer, so this library's rail is the only
thing between a wrong address and both firmware images.[^s267] [usb.md](usb.md) has the rails.

## The files

| file | what it holds |
|---|---|
| [memory.md](memory.md) | the address windows, the external flash layout, internal flash, the EEPROM, data memory, the constants in the code |
| [firmware.md](firmware.md) | the images and their load addresses, the bootloader's install byte, safe mode and the one way door, the erase hazard |
| [usb.md](usb.md) | the command set, what answers and what does not, the write lists and rails |
| [misc.md](misc.md) | the rest |

## Not checked

* Every model here but the Harmony 525: its flash size and its face, and its firmware for every model but
  the 525, the 515 and the 555.[^unchecked]
* Whether a skin 18 configuration differs from a skin 22 one in anything but the teletext keys.[^unchecked]

[^x-concordance]: Stated by a third party. [concordance](https://github.com/jaymzh/concordance)
[^s197]: Stated by Logitech. [Section 197](../../../archive/findings.md#s197)
[^s207]: Stated by Logitech, in their client. [Section 207](../../../archive/findings.md#s207)
[^unchecked]: Not checked.
[^s76]: Measured on a unit. [Section 76](../../../archive/findings.md#s76)
[^t-harmony-515]: Measured on a unit. [The test](../../../tests/harmony_5xx/test_harmony_515.py)
[^t-harmony-555]: Measured on a unit. [The test](../../../tests/harmony_5xx/test_harmony_555.py)
[^s57]: Read in the firmware. [Section 57](../../../archive/findings.md#s57)
[^s136]: Stated by Logitech, by their service. [Section 136](../../../archive/findings.md#s136)
[^x-forum]: Stated by a third party. [The forum comparison table](https://www.harmony-remote-forum.de/harmony_compare.php)
[^s119]: Read in the firmware. [Section 119](../../../archive/findings.md#s119)
[^s268]: Measured on a unit. [Section 268](../../../archive/findings.md#s268)
[^s118]: Measured on a unit. [Section 118](../../../archive/findings.md#s118)
[^s76b]: Measured in configurations. [Section 76](../../../archive/findings.md#s76)
[^s82]: Read in the firmware. [Section 82](../../../archive/findings.md#s82)
[^s62]: Measured in configurations. [Section 62](../../../archive/findings.md#s62)
[^s148]: Measured in configurations. [Section 148](../../../archive/findings.md#s148)
[^s89]: Read in the firmware. [Section 89](../../../archive/findings.md#s89)
[^s284]: Read in the firmware. [Section 284](../../../archive/findings.md#s284)
[^s135]: Stated by Logitech, by their service. [Section 135](../../../archive/findings.md#s135)
[^s145]: Stated by Logitech, by their service. [Section 145](../../../archive/findings.md#s145)
[^s267]: Read in the firmware. [Section 267](../../../archive/findings.md#s267)
[^t-state-block]: Read in the firmware. [The test](../../../tests/firmware/test_firmware_state_block.py)
