# Harmony 665: USB

How a Harmony 665 identifies itself on the cable. The protocol it speaks and the platform's identity are
stated once in [the architecture's USB page](../../architectures/harmony-600-650-700/usb.md).

## Identity on the bus

<!-- generated:usb-identity -->
| field | value | from |
|---|---|---|
| USB product id | 0xC122 | `PROFILES` in `packages/remote/src/read.ts` |
| first refused flash top byte | 0x20, so external flash ends at 0x200000 | `FLASH_TOP_BYTE_BOUND` in `packages/usb/src/protocol.ts` |
| escape sub commands dispatched | 0x01, 0x02, 0x03, 0x05 | `ESCAPE_SUB_COMMANDS` in `packages/usb/src/protocol.ts` |

Generated from `packages/remote` and `packages/usb` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## What the remote states

| | value |
|---|---|
| vendor and product id | `046D:C122`, the same as the Harmony 600's, 650's and 700's |
| `bcdDevice` | `0x1075`, BCD of 1000 plus skin 75, as the bus reports it |
| version block | `05 14 1C 15 E0 4B 0C 05 00 00 05 05`: firmware 0.5, hardware 1.4, flash `15:1C`, architecture 14 with software type 0, skin 75, platform `0x0C`, and fields 7, 10 and 11 repeating the firmware |
| product string | `Harmony Remote 0-0.5.0` |
| identity block | its values are one remote's serial and are never written here |

**A host tells a 665 from a 600, 650 or 700 by the skin**, in `bcdDevice` or the version block, since the product
id is shared.

## What a 665 answers

A 665 on 0.5 answers each of these:

* **`GET_VERSION`**, the identity block and **`READ_FLASH`** of the external flash and of both internal pages, read
  only.
* **`ERASE_FLASH` and `WRITE_FLASH`** of configuration blocks, with the cache drop and the restart that end a write,
  [firmware.md](firmware.md#what-a-configuration-write-needs-from-05).
* **The staging write, the update status byte and the restart** that install firmware from its application, and the
  reinstall from safe mode, [firmware.md](firmware.md).
* **The settings read and write**, `0x13 0xB2` and `0x14 0xB3`, read in 0.5, [firmware.md](firmware.md#how-05-relates-to-the-other-builds);
  the write clears a saved delay on a 665, each slot reading back empty.
* **The battery voltage**, `READ_MISC` selector `0x0C` detail 1, in millivolts,
  [the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md#commands).
* **A learn session**, below.

## Learning a code

**The SDK learns a code on a 665 on 0.5**: 0.5 runs the 0.2 build's session with its data moved, at the 650's 0.4
addresses, [the platform's usb page](../../architectures/harmony-600-650-700/usb.md#the-same-session-on-every-build-read),
and a 665 on 0.5 learns this way, [its features page](features.md#learning). A learn is the command protocol's
`0x70`, ended by `0x80`, the reports coming unasked during the session,
[learning infrared](../../usb-protocol/commands.md#learning-infrared). MyHarmony drives the 665 with the Harmony 700's
template, skin 66's: its driver resources hold that learn template, for model 66 and architecture 14, with the restart
command's start learn entry point, `0x70`, `0x80` and the stop learn entry point, and its list of remotes gives the
template to skins 66, 69 and 71 to 75. The two entry points, on this model, start the "Ready to learn" screen and then
"Command Received" in the leading list that Logitech's compiles of skins 66, 71, 72 and 73 and the SDK's builds carry,
[the leading list](../../architectures/harmony-600-650-700/compiler.md#the-firmwares-own-wiring-on-arch-14).

## Not known

* The product string in safe mode.
