# Harmony 650: USB

How the 650 looks on the cable and what it answers. To a computer the 600, 650 and 700 look alike: one
product id, one command set, one set of rails. That shared part is
[the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md); this page states what is the
650's own.

## Identity on the bus

<!-- generated:usb-identity -->
| field | value | from |
|---|---|---|
| USB product id | 0xC122 | `PROFILES` in `packages/remote/src/read.ts` |
| first refused flash top byte | 0x20, so external flash ends at 0x200000 | `FLASH_TOP_BYTE_BOUND` in `packages/usb/src/protocol.ts` |
| escape sub commands dispatched | 0x01, 0x02, 0x03, 0x05 | `ESCAPE_SUB_COMMANDS` in `packages/usb/src/protocol.ts` |

Generated from `packages/remote` and `packages/usb` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

| field | on the 650 |
|---|---|
| vendor and product id | `046D:C122`, the same as the Harmony 600 and 700 |
| skin | 72, which the 0.2 build reports as a constant of its own in its version reply, where the 600's build has 71 |
| `bcdDevice` | `0x1072`, the 0.2 build's USB device descriptor release number, which fits the rule that it is BCD of 1000 plus the skin, [the transport](../../usb-protocol/transport.md#bcddevice-carries-the-skin-in-one-of-two-encodings). Read in the firmware; **not confirmed** on the bus |
| firmware | 0.2, [firmware.md](firmware.md) |
| flash id, architecture, software type and identity block | the architecture's: flash id `15:1C`, architecture 14, software type 0 while running normally, and two GUIDs at internal `0xFF` `+0xF400`, [the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md#identity) |

**Telling the 650 from the 600 and 700**: the product id, the architecture, the firmware version and the
flash id cannot. The skin can, which is a model, and the identity block can, which is one remote.

## What a 650 answers

A 650 answers each of these:

* **`READ_FLASH`** of the external flash and of both internal pages, read only.
* **Live data memory**, `READ_MISC` selector 7: the configuration's state variables read while the remote
  is on the cable, the verdict flags at `0x68B` and setting `0x80`'s copy at `0x744`.
* **The battery voltage**, `READ_MISC` selector `0x0C` detail 1, in millivolts, a little below what a
  meter shows on the cells since it is measured under load,
  [the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md#commands).
* **`ERASE_FLASH` and `WRITE_FLASH`** of configuration blocks, the blocks either side byte identical before
  and after an erase.
* **The cache drop**, `WRITE_MISC` selector `0x02`: the verdict at `0x68B` goes from `0x16` to `0x02` and
  the flag at `0x725` from 0 to 1.
* **The restart**, the escape's `0x02`: off the bus in about 2 seconds, back in about 8.

The settings read and write, `0x13 0xB2` and `0x14 0xB3`, follow a code path that is byte identical to
the 600's 0.2, and on the 0.4 package the same path with its data moved, the executor at `0x0CDC0` calling
the store's write at `0x102B6`, and the store's tables eight slots each. On a 650 on 0.4 both are answered as a
600 answers them, and the write clears a saved delay. The staging write and the firmware reinstall work on a 650 from safe
mode, [firmware.md](firmware.md). The SDK admits a data memory write, `WRITE_MISC` selector `0x07`, below `0xF40` on this
architecture, for setting the clock, not yet sent to a remote, [the architecture's write standing](../../architectures/harmony-600-650-700/usb.md#write-standing).

**Handler addresses**: the command table in
[the command reference](../../usb-protocol/commands.md#the-command-table) gives them for the 600's 0.2
and the 700's 2.8. The 600's lie in the part of the program that sits at the same address in the 650's
0.2 build, so they probably hold for the 650; that is inferred and not checked handler by handler.

## Learning a code

**The SDK learns a code on a 650 on 0.2 and on 0.4**,
[what a sender needs](../../usb-protocol/commands.md#what-a-sender-would-need).
A learn is the command protocol's `0x70`, ended by `0x80`, the reports coming
unasked during the session, [learning infrared](../../usb-protocol/commands.md#learning-infrared). MyHarmony
drives the 650 with the Harmony 700's template, skin 66's: its driver resources hold that learn template, for
model 66 and architecture 14, with the restart command's start learn entry point, `0x70`, `0x80` and the stop
learn entry point, and its list of remotes gives the template to skins 66, 69 and 71 to 75. The two entry
points, on this model, start the "Ready to learn" screen and then "Command Received" in the leading list
that Logitech's compiles of skins 66, 71, 72 and 73 and the SDK's builds carry,
[the leading list](../../architectures/harmony-600-650-700/compiler.md#the-firmwares-own-wiring-on-arch-14).
Read in the 0.2 build, neither touches the session, and the SDK sends them as MyHarmony does, stop learn only
once the stop has been answered,
[the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md#learning-a-code).
The session itself, step by step with every way out of it and what it writes, is read in the 650's 0.2 build,
[the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md#learning-a-code); the three words
that measure the carrier open every session, seen with two learns in one connection.

## Not known

* `bcdDevice` on a 650 as the bus reports it; the build's value is read, above.
* The settings read and write on a 650.
* Safe mode's USB identity on the 650.
* `WRITE_MISC` selector `0x0A` sent to a 650 on its own. Its handler is read on the 650's 0.2 and 0.4 builds,
  where it starts an entry of the configuration and answers only after the interpreter has run both
  instructions it queues,
  [the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md#write_misc-selector-0x0a-starts-an-entry-of-the-configuration).
  concordance's path for this architecture sends it before and after an erase, Logitech's template for the
  Harmony 700 sends it with start update before the cache drop,
  [the write in order](../../usb-protocol/commands.md#logitechs-write-for-the-harmony-700-and-the-harmony-510),
  and a write to a 650 works without it.

## Where this is in the firmware

* Selector `0x0A`, the Harmony 650's 0.2 build: the arm at `0x0C3AC` sets the command state at `0x1C1` to
  `0x0B` and queues two instructions, the first starting a leading list entry through the `0x3F` band at
  `0x0EE36`, the second, `07 FFF4`, moving the state on to `0x0C`, through `0x0D268`, which the main loop
  sends to the executor at `0x0CAB0` that answers `0xF0 0xA0`.
* Selector `0x0A`, the Harmony 650's 0.4 build: the same arm at `0x0C448`, its command state at `0xEC9`, the
  same move at `0x0D3F2` and the answering executor at `0x0CB6C`.
