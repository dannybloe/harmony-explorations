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

## Not checked

* Any command beyond the reads: `GET_VERSION`, the identity block and `READ_FLASH` of external flash.[^unchecked]
* The product string in safe mode, and the settings read.[^unchecked]

[^t-harmony-665]: Measured on a unit. [The test](../../../tests/harmony_600_650_700/test_harmony_665.py)
[^unchecked]: Not checked.
