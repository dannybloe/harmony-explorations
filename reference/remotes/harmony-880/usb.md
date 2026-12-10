# Harmony 880: USB

How a Harmony 880 identifies itself on the cable. The protocol it speaks, its version block and the platform's
identity are stated once in [the architecture's USB page](../../architectures/harmony-880-885/usb.md).

## What this library holds for it

<!-- generated:usb-identity -->
| field | value | from |
|---|---|---|
| USB product id | 0xC110 | `PROFILES` in `packages/remote/src/read.ts` |
| first refused flash top byte | 0x20, so external flash ends at 0x200000 | `FLASH_TOP_BYTE_BOUND` in `packages/usb/src/protocol.ts` |
| escape sub commands dispatched | 0x01, 0x02, 0x03 in the Harmony 880 and 885 application 4.4; other arch 8 models not read | `ESCAPE_SUB_COMMANDS` in `packages/usb/src/protocol.ts` |

Generated from `packages/remote` and `packages/usb` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## What the remote states

| | value |
|---|---|
| vendor and product id | `0x046D:0xC110`[^t-harmony-880] |
| `bcdDevice` | `0x080F`: protocol 8 in the high byte and skin 15 in plain binary in the low, the platform's form[^t-harmony-880][^s113] |
| product string | `Harmony Remote 0-4.4.2`, the 885's[^t-harmony-880] |
| version block | seven bytes, `44 18 49 01 80 0F 08`: application 4.4, hardware 1.8, flash `0x49` from manufacturer `0x01`, architecture 8 and software type 0, skin 15, platform `0x08`[^t-harmony-880] |

**The contributed Harmony 880 configuration files match this block on every field they state**, five fields
each, so the block those files were checked against before a unit was read, assembled from the files themselves,
is the one an 880 reports; a Harmony 885's configuration is refused against it on its skin and its board, as 880
files are against an 885's block.[^t-version-880]

## What reads off it

* **A configuration reads off whole over the ordinary flash read**, from `0x020000`, by the length its header
  states: the configuration reader's profile for `0xC110` read it in one pass, and the whole flash read
  separately holds the same bytes there.[^t-harmony-880]
* **The keys scan on the cable**, so the key page reads the key held while somebody presses keys; every key was
  read that way, [keys.md](keys.md).[^t-880-keys-u]

## Not checked

* Any command beyond the reads, the clock over `READ_MISC` selector 7 and the staged install status among
  them.[^unchecked]

[^t-harmony-880]: Measured on a unit. [The test](../../../tests/harmony_880_885/test_harmony_880.py)
[^t-version-880]: Measured on a unit. [The test](../../../packages/remote/test/read/compatibility.test.ts)
[^t-880-keys-u]: Measured on a unit. [The test](../../../tests/harmony_880_885/test_harmony_880_pressed_keys.py)
[^s113]: Read in the firmware. [Section 113](../../../archive/findings.md#s113)
[^unchecked]: Not checked.
