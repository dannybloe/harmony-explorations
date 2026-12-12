# Harmony 600: USB

How the 600 looks on the cable and what it answers. On the bus it is one of several look alikes: the Harmony
600, 650, 665 and 700 share a USB product id and a command set, and what tells them apart is a number in the
release field of the USB descriptor and the model number in the version block. The command set, the
write rails and which paths are open on this architecture are
[the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md); the protocol itself is
[the USB protocol reference](../../usb-protocol/README.md). This page states what is the 600's own.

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
| vendor and product id | `046D:C122`, the same as the Harmony 650 and 700 |
| `bcdDevice` | `0x1071`, BCD of 1000 plus the skin, as the bus reports it, [transport](../../usb-protocol/transport.md#bcddevice-carries-the-skin-in-one-of-two-encodings); a Harmony 665 reports `0x1075` the same way |
| product string | `Harmony Remote 0-0.2.0` |
| report descriptor | 33 bytes, identical to the 700 image's |
| firmware and hardware in the version block | 0.2 and 1.1 |
| flash id | `15:1C`, EON's 2 MiB part |
| architecture, version block field 4 | 14 |
| skin, version block | 71 |
| identity block | at internal `0xFF` `+0xF400`, [memory.md](memory.md); its values are one remote's serial and never appear in this reference |

**Telling the 600 from the 650, 665 and 700**: the product id, the architecture and the flash id cannot. The
`bcdDevice` and the skin in the version block can tell the model; what tells one remote from another is
the **identity block**.

**The skin it reports is the firmware's constant**: the 0.2 build's version reply states 71 at `0x11964`
and its descriptor `0x1071`, where the Harmony 650's 0.2 states 72 and `0x1072`. A configuration
on the remote may state 73 and the remote still reports 71, [README.md](README.md).

**In safe mode** a 600 answers software type 4 and the version of its safe mode image, which is 0.2 like its
application, with its architecture and skin as before; the safe mode image carries the platform `0x0C` like
the application, [the version block](../../usb-protocol/version-block.md).

## What the 600 answers

| command | what the 600 does |
|---|---|
| `GET_VERSION`, `READ_FLASH` of external flash and both internal pages | answers; both internal pages and the configuration region read whole |
| `READ_MISC` selector 7, live data memory | answers with live values: the state variables from `0xE10`, the clock among them ticking, and the panel's identity byte at `0x384`; the flash id at `0x686` |
| `ERASE_FLASH` and `WRITE_FLASH` on configuration blocks | a block written back unchanged leaves the blocks either side untouched and the remote running; a whole configuration of eleven 64 KiB blocks reads back byte for byte |
| the cache drop, `WRITE_MISC` selector `0x02`, and the restart | a write with both lands, and the remote runs it after the restart |
| the settings read, `0x13 0xB2` | answers with the settings store's records |
| the settings write, `0x14 0xB3` | appends a record to the settings store, and on the 0.2 build a successful write answers 1. It clears a saved delay on a 600 and on a Harmony 700 on 2.8, and is not sent to a 650 or a 665, [the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md#0x10-with-a-payload-is-a-second-command-family-arch-14-only). No template of Logitech's clients carries `0xB3` and none exists for skin 71, so the firmware is the only source for this write |
| the battery voltage, `READ_MISC` selector `0x0C` | implemented in the 600's image; one read gave 2635 mV where a multimeter on the same cells gave 2.69 V |
| the reinstall and the staging write | both work on a 600 from safe mode, [firmware.md](firmware.md#safe-mode-and-recovery) |
| `WRITE_MISC` selector `0x07`, a RAM write | admitted by the SDK below `0xF40`, the clock's one caller, not yet sent to a remote, [the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md#write-standing) |

The command table's handler addresses in [the command reference](../../usb-protocol/commands.md) are
given for the 600's 0.2 image and the Harmony 700's 2.8.

## Learning a code

**The SDK learns a code on a 600 on 0.2**, as on every build whose session is read,
[what a sender needs](../../usb-protocol/commands.md#what-a-sender-would-need) and
[its features page](features.md#learning). A learn is the command protocol's `0x70`, ended by `0x80`, the
reports coming unasked during the session, [learning infrared](../../usb-protocol/commands.md#learning-infrared).
MyHarmony drives the 600 with the Harmony 700's template, skin 66's: Logitech's software states, in its
driver resources, that learn template, for model 66 and architecture 14, with the restart command's start
learn entry point, `0x70`, `0x80` and the stop learn entry point, and its list of remotes gives the template
to skins 66, 69 and 71 to 75. The two entry points, on this model, start the "Ready to learn" screen and
then "Command Received" in the leading list that Logitech's compiles of skins 66, 71, 72 and 73 and the
SDK's builds carry,
[the leading list](../../architectures/harmony-600-650-700/compiler.md#the-firmwares-own-wiring-on-arch-14).
Read in the 0.2 build, neither touches the session, and the SDK sends them as MyHarmony does, stop learn only
once the stop has been answered,
[the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md#learning-a-code).

## Not known

* The fields of the version reply in safe mode beyond the software type, the version, the architecture, the
  skin and the platform.
* The data memory, program memory and action queue members of the `0x1N` family, read in the 600's image
  and never sent.
