# Harmony 700: USB

How the 700 looks on the cable and what it answers. A remote on USB presents itself with a few
identifying numbers and then answers a small set of commands: read memory, erase and write flash, report
its version, restart. The command set, the rails and the write lists are the architecture's,
[the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md); this page states what is the
700's own.

## Identity on the bus

<!-- generated:usb-identity -->
| field | value | from |
|---|---|---|
| USB product id | 0xC122 | `PROFILES` in `packages/remote/src/read.ts` |
| first refused flash top byte | 0x20, so external flash ends at 0x200000 | `FLASH_TOP_BYTE_BOUND` in `packages/usb/src/protocol.ts` |
| escape sub commands dispatched | 0x01, 0x02, 0x03, 0x05 | `ESCAPE_SUB_COMMANDS` in `packages/usb/src/protocol.ts` |

Generated from `packages/remote` and `packages/usb` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

| field | value |
|---|---|
| vendor and product id | `046D:C122`, the same as the Harmony 600 and 650 |
| `bcdDevice` | `0x1066`, as the bus reports it and in the 2.8 image's descriptor, [the transport](../../usb-protocol/transport.md) |
| product string | `Harmony Remote 0-2.8.0` in the 2.8 image |
| firmware | 2.8 after the install from a staged image; 2.5, and 2.3 in safe mode, before it |
| software type | 4 in safe mode, 0 running |
| flash id | `15:1C`, EON F16, 2 MiB |
| architecture | 14 |
| skin | 66 |
| identity block | at internal `0xFF` `+0xF400`; its values are one remote's serial and are never written here |

**Telling the 700 from the 600 and 650**: product id, architecture and flash id cannot; the skin and
`bcdDevice` can, and the **identity block** tells one remote from another.

## What a 700 answers

| command | on a 700 |
|---|---|
| `GET_VERSION`, `READ_FLASH` of external flash and both internal pages | answered, read only |
| `WRITE_MISC` selector 6, the update status byte, then the restart | safe mode installs the staged application, [firmware.md](firmware.md) |
| `ERASE_FLASH` and `WRITE_FLASH` of the staging region | takes Logitech's 2.8 image, which then installs |
| `ERASE_FLASH` and `WRITE_FLASH` of configuration blocks | a block written back unchanged; a power on delay changed and put back; whole configurations of nine 64 KiB blocks, each read back byte for byte |
| the cache drop, `WRITE_MISC` selector `0x02`, and the restart | part of the write sequence on 2.8 |
| `READ_MISC` selector 7, live data memory | the state variables from `0x900` on build 2.8, the clock among them |
| `READ_MISC` selector `0x0C` detail 1, the battery voltage | in millivolts: two reads gave 2682 mV, where a multimeter on the cells out of the remote gave 2.55 V, the two not taken under the same conditions |
| the settings read and write, `0x13 0xB2` and `0x14 0xB3` | on 2.8 a power on delay saved through a delay fixing menu is read, and the write clears it: four records of `0xFF` appended for its slot, the store read back as predicted on every byte, the remote's own lookup answering `0xFF` for the four settings |
| `WRITE_MISC` selector `0x07`, a RAM write | admitted by the SDK below `0xF40` on 2.8, the clock's one caller, not yet sent to a remote, [the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md#write-standing) |

**The settings write on 2.8** is the 0.2 builds' path with its data moved, the executor at `0x0CDC0` calling the
store's write at `0x1186E` and that the append at `0x116B8`, and the store's tables are eight slots each where 0.2's
are six, [the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md). It carries the 0.2 builds' gate
plus a third range of command states, `0xD0` to `0xD6`, with executors of their own. Logitech's client's template for
skin 66 carries `0xB2` only as the firmware update status read, `B2 06 00`, and none of its templates carries `0xB3`.

**Read in the 2.8 image and not tried on a 700**: **the charger commands**, a version request with command state
`0x1D`, `0x1E` or `0x18` to `0x1C`: `0x1D` switches charging on, `0x1E` off, and `0x18` to `0x1C` read the charger
flags back. The SDK refuses all seven, and whether Logitech's clients send them is not known.

The command table's handler addresses in [the command reference](../../usb-protocol/commands.md) are given
for the 700's 2.8 image and the Harmony 600's 0.2.

## Learning a code

**The SDK's sender serves the 2.5 and 2.8 builds and admits a session on both**: both builds run the 0.2 build's session with their data moved,
[the platform's usb page](../../architectures/harmony-600-650-700/usb.md#the-same-session-on-every-build-read),
and a 700 on 2.8 learns this way, [its features page](features.md#learning). A learn is the command protocol's
`0x70`, ended by `0x80`, the reports coming unasked during the session,
[learning infrared](../../usb-protocol/commands.md#learning-infrared). MyHarmony drives the 700 with its own
template, skin 66's: its driver resources hold that learn template, for model 66 and architecture 14, with the
restart command's start learn entry point, `0x70`, `0x80` and the stop learn entry point, and its list of remotes
gives the template to skins 66, 69 and 71 to 75. The two entry points, on this model, start the "Ready to learn"
screen and then "Command Received" in the leading list that Logitech's compiles of skins 66, 71, 72 and 73 and the
SDK's builds carry,
[the leading list](../../architectures/harmony-600-650-700/compiler.md#the-firmwares-own-wiring-on-arch-14).

## Not known

* The charger commands on a 700.
* Live data memory past the state variables on a 700.
* A learn on a 700 on 2.5, which the SDK admits.
