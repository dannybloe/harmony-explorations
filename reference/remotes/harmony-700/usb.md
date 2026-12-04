# Harmony 700: USB

How the 700 looks on the cable and what it answers. A remote on USB presents itself with a few
identifying numbers and then answers a small set of commands: read memory, erase and write flash, report
its version, restart. The command set, the rails and the write lists are the architecture's,
[the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md); this page states what is the
700's own and what has been measured on a 700.

## Identity on the bus

<!-- generated:usb-identity -->
| field | value | from |
|---|---|---|
| USB product id | 0xC122 | `PROFILES` in `packages/remote/src/read.ts` |
| first refused flash top byte | 0x20, so external flash ends at 0x200000 | `FLASH_TOP_BYTE_BOUND` in `packages/usb/src/protocol.ts` |
| escape sub commands dispatched | 0x01, 0x02, 0x03, 0x05 | `ESCAPE_SUB_COMMANDS` in `packages/usb/src/protocol.ts` |

Generated from `packages/remote` and `packages/usb` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

| field | value | evidence |
|---|---|---|
| vendor and product id | `046D:C122`, the same as the Harmony 600 and 650 | [^s281], [^s19] |
| `bcdDevice` | `0x1066` in the 2.8 image's descriptor, [the transport](../../usb-protocol/transport.md); on a remote not read | [^s19], [^unchecked] |
| product string | `Harmony Remote 0-2.8.0` in the 2.8 image | [^s19] |
| firmware | 2.8 after the install from a staged image; 2.5, and 2.3 in safe mode, before it | [^s295], [^s297] |
| software type | 4 in safe mode, 0 running | [^s295], [^s296] |
| flash id | `15:1C`, EON F16, 2 MiB | [^s295] |
| architecture | 14 | [^s295] |
| skin | 66 | [^s295] |
| identity block | at internal `0xFF` `+0xF400`; its values are one remote's serial and are never written here | [^s295] |

**Telling the 700 from the 600 and 650**: product id, architecture and flash id cannot; the skin and
`bcdDevice` can for a person, and the **identity block** is what this project's write rails compare[^d6].

## What a 700 answers

| command | on a 700 | evidence |
|---|---|---|
| `GET_VERSION`, `READ_FLASH` of external flash and both internal pages | answered, read only | [^s295] |
| `WRITE_MISC` selector 6, the update status byte, then the restart | safe mode installs the staged application, [firmware.md](firmware.md) | [^s295] |
| `ERASE_FLASH` and `WRITE_FLASH` of the staging region | takes Logitech's 2.8 image, which then installs | [^s297] |
| `ERASE_FLASH` and `WRITE_FLASH` of configuration blocks | a block written back unchanged; a power on delay changed and put back; whole configurations of nine 64 KiB blocks, each read back byte for byte | [^s300], [^s301], [^s383], [^s386] |
| the cache drop, `WRITE_MISC` selector `0x02`, and the restart | part of the write sequence on 2.8, the drop read on that build first | [^s301], [^s299] |
| `READ_MISC` selector 7, live data memory | the state variables from `0x900` on build 2.8, the clock among them. This row said "never sent to a 700 here"<!--superseded--> until section 386 | [^s386] |
| `WRITE_MISC` selector `0x07`, a RAM write | **refused** on this architecture by the rails, [the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md) | |

**Read in the 2.8 image and not tried on a 700**:

* **The settings read and write**, `0x13 0xB2` and `0x14 0xB3`: on 2.8 the write's whole path is the 0.2
  builds' with its data moved, the executor at `0x0CDC0` calling the store's write at `0x1186E` and that the
  append at `0x116B8`, and the store's tables are eight slots each where 0.2's are six,
  [the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md)[^t-arch14-write]. It carries the
  0.2 builds' gate plus a third range of command states, `0xD0` to `0xD6`, with executors of their own[^s304].
  *Corrected:* this said the 2.8 append was unread, and named `0x1186E` as the append, which is the write that
  calls it. Logitech's template for skin 66 carries `0xB2` only as the firmware update status
  read, `B2 06 00`, and none carries `0xB3`[^s305].
* **The charger commands**, a version request with command state `0x1D`, `0x1E` or `0x18` to `0x1C`: `0x1D`
  switches charging on, `0x1E` off, and `0x18` to `0x1C` read the charger flags back[^s384]. The transport
  refuses all seven, and whether Logitech's clients send them is not checked[^unchecked].
* **The battery voltage**, `READ_MISC` selector `0x0C`, implemented in the 700's image[^s212], and answered 2682 mV on two reads[^r-battery-700].

The command table's handler addresses in [the command reference](../../usb-protocol/commands.md) are given
for the 700's 2.8 image and the Harmony 600's 0.2.

## Learning a code

**This library's sender serves the 2.5 and 2.8 builds, and its rail lets a session through on both**: both
builds run the 0.2 build's session with their data moved,
[the platform's usb page](../../architectures/harmony-600-650-700/usb.md#the-same-session-on-every-build-read)[^t-learn],
and the rail names them among the builds it lets a session through on, for the unit record the caller names; a 700
on 2.8 learns this way, [its features page](features.md#learning). This said not sent by this
library<!--superseded--> before those builds were read, and that the rail named the 0.2 builds
alone<!--superseded--> until it named these two. A learn is the command protocol's `0x70`, ended by `0x80`, the reports coming
unasked during the session, [learning infrared](../../usb-protocol/commands.md#learning-infrared). MyHarmony drives the 700 with its own template, skin 66's,
which its list of remotes gives skins 66, 69 and 71 to 75[^r-client-learn]: it wraps the two in the restart
command's start and stop learn entry points, which on this model start the "Ready to learn" screen and then
"Command Received" in the leading list Logitech's compiles of skins 66, 71, 72 and 73 and this project's builds
carry, [the leading list](../../architectures/harmony-600-650-700/compiler.md#the-firmwares-own-wiring-on-arch-14)[^s97].

## Not checked

* `bcdDevice` as the bus reports it on a 700[^unchecked].
* The settings read and write and the charger commands on a 700[^unchecked].
* Live data memory past the state variables on a 700; the state variables are read[^s386].

[^s281]: Measured on a unit. [Section 281](../../../docs/findings.md#s281)
[^s19]: Read in the firmware. [Section 19](../../../docs/findings.md#s19)
[^unchecked]: Not checked.
[^s295]: Measured on a unit. [Section 295](../../../docs/findings.md#s295)
[^s297]: Measured on a unit. [Section 297](../../../docs/findings.md#s297)
[^s296]: Measured on a unit. [Section 296](../../../docs/findings.md#s296)
[^d6]: Chosen by this project. [Decision 6](../../../docs/decisions.md#d6)
[^s300]: Measured on a unit. [Section 300](../../../docs/findings.md#s300)
[^s301]: Measured on a unit. [Section 301](../../../docs/findings.md#s301)
[^s383]: Measured on a unit. [Section 383](../../../docs/findings.md#s383)
[^s386]: Measured on a unit. [Section 386](../../../docs/findings.md#s386)
[^s299]: Read in the firmware. [Section 299](../../../docs/findings.md#s299)
[^s304]: Read in the firmware. [Section 304](../../../docs/findings.md#s304)
[^t-arch14-write]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_arch14_write_target.py)
[^s305]: Stated by Logitech, in their client. [Section 305](../../../docs/findings.md#s305)
[^s384]: Read in the firmware. [Section 384](../../../docs/findings.md#s384)
[^r-battery-700]: Measured on a unit. `READ_MISC` selector `0x0C` detail 1 sent twice to a Harmony 700, which answered 2682 mV both times; a multimeter on the cells gave 2.55 V with them out of the remote, so the two numbers were not taken under the same conditions. The 130 mV difference was not looked into and no cause is stated.
[^s212]: Read in the firmware. [Section 212](../../../docs/findings.md#s212)
[^r-client-learn]: Stated by Logitech, in their client. MyHarmony's driver resources: the learn template of skin 66, model 66, architecture 14, the restart command's start learn entry point, `0x70`, `0x80` and the stop learn entry point; and its configuration's list of remotes, whose model 66 entry gives skins 66, 69 and 71 to 75 that template.
[^s97]: Read in the firmware. [Section 97](../../../docs/findings.md#s97)
[^t-learn]: Read in the firmware. [The test](../../../packages/usb/test/write/learn.test.ts)
