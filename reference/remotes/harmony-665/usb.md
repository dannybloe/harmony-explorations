# Harmony 665: USB

How a Harmony 665 identifies itself on the cable. The protocol it speaks and the platform's identity are
stated once in [the architecture's USB page](../../architectures/harmony-600-650-700/usb.md).

## What this library holds for it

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
| vendor and product id | `046D:C122`, the same as the Harmony 600's, 650's and 700's[^t-harmony-665] |
| `bcdDevice` | `0x1075`, BCD of 1000 plus skin 75, as the bus reports it[^t-harmony-665] |
| version block | `05 14 1C 15 E0 4B 0C 05 00 00 05 05`: firmware 0.5, hardware 1.4, flash `15:1C`, architecture 14 with software type 0, skin 75, platform `0x0C`, and fields 7, 10 and 11 repeating the firmware[^t-harmony-665] |
| product string | `Harmony Remote 0-0.5.0`[^t-harmony-665] |
| identity block | its values are one remote's serial and are never written here |

**A host tells a 665 from a 600, 650 or 700 by the skin**, in `bcdDevice` or the version block, since the product
id is shared.[^t-harmony-665]

## Learning a code

**This library's sender serves the 0.5 build, and its rail lets a session through on it**: 0.5 runs the
0.2 build's session with its data moved, at the 650's 0.4 addresses,
[the platform's usb page](../../architectures/harmony-600-650-700/usb.md#the-same-session-on-every-build-read)[^t-learn],
and the rail names 0.5 among the builds it lets a session through on, for the unit record the caller names; a 665 on
0.5 learns this way, [its features page](features.md#learning). This said not sent by this library<!--superseded-->
before 0.5 was read, and that the rail named other builds<!--superseded--> until it named 0.5. A learn is
the command protocol's `0x70`, ended by `0x80`, the reports coming
unasked during the session, [learning infrared](../../usb-protocol/commands.md#learning-infrared). MyHarmony drives the 665 with the Harmony 700's template, skin 66's,
which its list of remotes gives skins 66, 69 and 71 to 75[^r-client-learn]: it wraps the two in the restart
command's start and stop learn entry points, which on this model start the "Ready to learn" screen and then
"Command Received" in the leading list Logitech's compiles of skins 66, 71, 72 and 73 and this project's builds
carry, [the leading list](../../architectures/harmony-600-650-700/compiler.md#the-firmwares-own-wiring-on-arch-14)[^s97].

## Not checked

* Any command beyond the reads: `GET_VERSION`, the identity block and `READ_FLASH` of external flash.[^unchecked]
* The product string in safe mode, and the settings read.[^unchecked]

[^t-harmony-665]: Measured on a unit. [The test](../../../tests/harmony_600_650_700/test_harmony_665.py)
[^unchecked]: Not checked.
[^r-client-learn]: Stated by Logitech, in their client. MyHarmony's driver resources: the learn template of skin 66, model 66, architecture 14, the restart command's start learn entry point, `0x70`, `0x80` and the stop learn entry point; and its configuration's list of remotes, whose model 66 entry gives skins 66, 69 and 71 to 75 that template.
[^s97]: Read in the firmware. [Section 97](../../../docs/findings.md#s97)
[^t-learn]: Read in the firmware. [The test](../../../packages/usb/test/write/learn.test.ts)
