# Harmony 600: USB

How the 600 looks on the cable and what it answers. On the bus it is one of three look alikes: the Harmony
600, 650 and 700 share a USB product id and a command set, and what tells them apart is a number in the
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

| field | value | evidence |
|---|---|---|
| vendor and product id | `046D:C122`, the same as the Harmony 650 and 700 | [^t-usbdesc], [^s281] |
| `bcdDevice` | `0x1071`, BCD of 1000 plus the skin; predicted before it was read, and the rule's only measurement on this architecture, [transport](../../usb-protocol/transport.md#bcddevice-carries-the-skin-in-one-of-two-encodings) | [^s19] |
| product string | `Harmony Remote 0-0.2.0` | [^t-usbdesc] |
| report descriptor | 33 bytes, identical to the 700 image's | [^t-usbdesc] |
| firmware and hardware in the version block | 0.2 and 1.1 | [^s302] |
| flash id | `15:1C`, EON's 2 MiB part | [^s88], [^s110] |
| architecture, version block field 4 | 14 | [^s57] |
| skin, version block | 71 | [^s302] |
| identity block | at internal `0xFF` `+0xF400`, [memory.md](memory.md); its values are one remote's serial and never appear in this reference | [^s23] |

**Telling the 600 from the 650 and 700**: the product id, the architecture and the flash id cannot. The
`bcdDevice` and the skin in the version block can tell the model; what tells one remote from another is
the **identity block**[^s281].

**The skin it reports is the firmware's constant**: the 0.2 build's version reply states 71 at `0x11964`
and its descriptor `0x1071`, where the Harmony 650's 0.2 states 72 and `0x1072`[^s392]. A configuration
on the remote may state 73 and the remote still reports 71[^s387], [README.md](README.md).

## What the 600 answers

| command | what the 600 does | evidence |
|---|---|---|
| `GET_VERSION`, `READ_FLASH` of external flash and both internal pages | answers; both internal pages and the configuration region read whole | [^s23], [^s24], [^s88] |
| `READ_MISC` selector 7, live data memory | answers with live values: the state variables from `0xE10`, the clock among them ticking, and the panel's identity byte at `0x384`; the flash id at `0x686` | [^s387], [^s110] |
| `ERASE_FLASH` and `WRITE_FLASH` on configuration blocks | a block written back unchanged leaves the blocks either side untouched and the remote running; a whole configuration of eleven 64 KiB blocks reads back byte for byte | [^s302], [^s389] |
| the cache drop, `WRITE_MISC` selector `0x02`, and the restart | a write with both lands, and the remote runs it after the restart | [^s303] |
| the settings read, `0x13 0xB2` | answers with the settings store's records | [^s304] |
| the settings write, `0x14 0xB3` | appends a record to the settings store, and on the 0.2 build a successful write answers 1; measured on the 600 alone of the three models. No template of Logitech's clients carries `0xB3` and none exists for skin 71, so the firmware is the only source for this write | [^s305], [^s305b] |
| the battery voltage, `READ_MISC` selector `0x0C` | implemented in the 600's image; one read gave 2635 mV against 2.69 V on a multimeter | [^s212], [^r-battery-600] |
| the reinstall and the staging write | not tried on a 600 | [^unchecked] |
| `WRITE_MISC` selector `0x07`, a RAM write | refused on this architecture by this project's rails, [the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md#write-standing) | |

The command table's handler addresses in [the command reference](../../usb-protocol/commands.md) are
given for the 600's 0.2 image and the Harmony 700's 2.8.

The state variables of a connected 600 were once read as not loaded, from five variables that read zero;
those are variables of another kind, and the configuration's own are live on the cable[^s387],
[the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md#commands).

## Learning a code

**This library's sender serves the 0.2 build**, as it serves every build whose session is read,
[what a sender needs](../../usb-protocol/commands.md#what-a-sender-would-need)[^t-learn]; this line said the
learn was not sent by this library until that sender was built. The rail lets a session through on the 0.2 build for
the unit record the caller names, and a 600 on 0.2 learns this way, [its features page](features.md#learning); this
said the rail named a 650's unit alone<!--superseded--> until it named the 600's builds and units.
A learn is the command protocol's `0x70`, ended by `0x80`, the reports coming
unasked during the session, [learning infrared](../../usb-protocol/commands.md#learning-infrared). MyHarmony drives the 600 with the Harmony 700's template, skin 66's,
which its list of remotes gives skins 66, 69 and 71 to 75[^r-client-learn]: it wraps the two in the restart
command's start and stop learn entry points, which on this model start the "Ready to learn" screen and then
"Command Received" in the leading list Logitech's compiles of skins 66, 71, 72 and 73 and this project's builds
carry, [the leading list](../../architectures/harmony-600-650-700/compiler.md#the-firmwares-own-wiring-on-arch-14)[^s97].
Read in the 0.2 build, neither touches the session, and this library sends them as MyHarmony does, stop learn only
once the stop has been answered,
[the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md#learning-a-code)[^t-learn].

## Not checked

* Safe mode's USB identity on a 600[^unchecked].
* The data memory, program memory and action queue members of the `0x1N` family, read in the 600's image
  and never sent[^s304b].

[^t-usbdesc]: Measured on a unit. [The test](../../../tests/usb_protocol/test_usbdesc.py)
[^s281]: Measured on a unit. [Section 281](../../../docs/findings.md#s281)
[^s19]: Measured on a unit. [Section 19](../../../docs/findings.md#s19)
[^s302]: Measured on a unit. [Section 302](../../../docs/findings.md#s302)
[^s88]: Measured on a unit. [Section 88](../../../docs/findings.md#s88)
[^s110]: Measured on a unit. [Section 110](../../../docs/findings.md#s110)
[^s57]: Measured on a unit. [Section 57](../../../docs/findings.md#s57)
[^s23]: Measured on a unit. [Section 23](../../../docs/findings.md#s23)
[^s392]: Read in the firmware. [Section 392](../../../docs/findings.md#s392)
[^s387]: Measured on a unit. [Section 387](../../../docs/findings.md#s387)
[^s24]: Measured on a unit. [Section 24](../../../docs/findings.md#s24)
[^s389]: Measured on a unit. [Section 389](../../../docs/findings.md#s389)
[^s303]: Measured on a unit. [Section 303](../../../docs/findings.md#s303)
[^s304]: Measured on a unit. [Section 304](../../../docs/findings.md#s304)
[^s305]: Measured on a unit. [Section 305](../../../docs/findings.md#s305)
[^s305b]: Stated by Logitech, in their client. [Section 305](../../../docs/findings.md#s305)
[^r-battery-600]: Measured on a unit. `READ_MISC` selector `0x0C` detail 1 sent once to a Harmony 600, which answered 2635 mV; a multimeter on the same cells gave 2.69 V. Taken once, with no cause stated for the 55 mV between them.
[^s212]: Read in the firmware. [Section 212](../../../docs/findings.md#s212)
[^unchecked]: Not checked.
[^s304b]: Read in the firmware. [Section 304](../../../docs/findings.md#s304)
[^r-client-learn]: Stated by Logitech, in their client. MyHarmony's driver resources: the learn template of skin 66, model 66, architecture 14, the restart command's start learn entry point, `0x70`, `0x80` and the stop learn entry point; and its configuration's list of remotes, whose model 66 entry gives skins 66, 69 and 71 to 75 that template.
[^s97]: Read in the firmware. [Section 97](../../../docs/findings.md#s97)
[^t-learn]: Read in the firmware. [The test](../../../packages/usb/test/write/learn.test.ts)
