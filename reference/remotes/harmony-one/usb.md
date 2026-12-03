# Harmony One: USB

How the One looks on the cable: which numbers it reports, and what tells one Harmony One from another. What
it answers, and which write paths this library opens on it, is
[the platform's USB page](../../architectures/harmony-one/usb.md); the command protocol is
[the USB protocol reference](../../usb-protocol/README.md).

## Identity on the bus

<!-- generated:usb-identity -->
| field | value | from |
|---|---|---|
| USB product id | 0xC121 | `PROFILES` in `packages/remote/src/read.ts` |
| first refused flash top byte | 0x40, so external flash ends at 0x400000 | `FLASH_TOP_BYTE_BOUND` in `packages/usb/src/protocol.ts` |
| escape sub commands dispatched | 0x01, 0x02, 0x03 | `ESCAPE_SUB_COMMANDS` in `packages/usb/src/protocol.ts` |

Generated from `packages/remote` and `packages/usb` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

| field | value |
|---|---|
| vendor and product id | `046D:C121`, its own; the 600, 650 and 700 share `0xC122`[^s190], [the transport reference](../../usb-protocol/transport.md) |
| `bcdDevice` | `0x1054`[^s113] |
| interface | HID, interrupt endpoints of 64 bytes at 1 ms; the report descriptor differs from the Harmony 600's in one input item, [the transport reference](../../usb-protocol/transport.md) |
| version block | `34 05 c8 1f c0 36 0c 34 34 16 34 34`: firmware 3.4, hardware 0.5, flash `1F:C8`, architecture 12 and software type 0, skin 54, platform `0x0C`, then the versions of five images[^s190]; field 4 is the architecture[^s57], [the version block reference](../../usb-protocol/version-block.md) |
| in safe mode | the same block with software type 4, and the same product id[^s190] |

## Telling one Harmony One from another

**Two Harmony Ones enumerate identically**, so nothing a computer sees when one is plugged in says which
remote it is[^s226]. What tells them apart is the **identity block** in the processor's internal flash, at
`0xFF` `+0xF400`, whose GUIDs are what Logitech's service takes as a remote's serial[^s226]. The field
named the serial in that block is `0xEE` on every remote read and identifies nothing[^s226]. Where the block
sits beside the rest of internal memory is
[the platform's memory page](../../architectures/harmony-one/memory.md); the values are a remote's serial and
never appear in this reference.

## Learning a code

**This library's sender serves the One's 3.4, and its rail lets a session through on it**: the One runs the
session of the Harmony 600, 650 and 700, [the architecture's usb page](../../architectures/harmony-one/usb.md#learning-a-code)[^t-learn],
and the rail names architecture 12 beside 14 and the build 3.4, for the unit record the caller names; a One on 3.4
learns this way, [its features page](features.md#learning). This said not sent by this library<!--superseded-->
before the One's session was read, and that the rail named architecture 14 alone<!--superseded--> until it named
the One. A learn is the command protocol's `0x70`, ended by `0x80`, the reports coming
unasked during the session, [learning infrared](../../usb-protocol/commands.md#learning-infrared). MyHarmony drives the One with a template of its own, skin 54's, which
wraps the two in the restart command's start and stop learn entry points; this model does nothing with that
command, so they change nothing on it, and after stop learn it sends the two byte `0xB2 0x00`[^r-client-learn]. This
said before the stop<!--superseded-->, until the code that builds the template's list of requests was read: it adds
that request after the last.
Whether its screen changes for a session is not read[^unchecked].

## Not checked

* Whether its screen changes while a session is open[^unchecked].

[^s190]: Measured on a unit. [Section 190](../../../docs/findings.md#s190)
[^s113]: Measured on a unit. [Section 113](../../../docs/findings.md#s113)
[^s57]: Measured on a unit. [Section 57](../../../docs/findings.md#s57)
[^s226]: Measured on a unit. [Section 226](../../../docs/findings.md#s226)
[^unchecked]: Not checked.
[^r-client-learn]: Stated by Logitech, in their client. MyHarmony's driver resources, the learn template of skin 54, model 54, architecture 12: the restart command's start learn entry point, `0x70`, `0x80` and the stop learn entry point, and a two byte `0xB2 0x00`, which the code that builds a template's list of requests adds after the last of them.
[^t-learn]: Read in the firmware. [The test](../../../packages/usb/test/write/learn.test.ts)
