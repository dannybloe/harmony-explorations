# Harmony 665: memory

The layout is the architecture's: internal flash holding the bootloader, safe mode and the application, and 2 MiB
of external SPI flash holding the user configuration from `0x030000`, stated once in
[the architecture's memory page](../../architectures/harmony-600-650-700/memory.md). This page states only what has
been read of a 665: the whole external flash, twice, a configuration, and both pages of the processor's own flash,
twice each.[^t-harmony-665]

## Where the 665 differs, or agrees

| region | on the 665 |
|---|---|
| internal `0xFE` | the bootloader to `+0x1000`, the safe mode image, 0.5, from there, erased from its end to `+0x9000`, and the application from `+0x9000`, [firmware.md](firmware.md)[^t-harmony-665] |
| internal `0xFF` | the rest of the application to `+0xB8C0`, erased to the settings store at `+0xEC00`, whose first block holds seven records and whose second is erased; the identity block at `+0xF400`[^t-harmony-665] |
| external `0x000000` to `0x020000` | **erased**, apart from 66 bytes: the first 48 a copy of the identity block's first 48, as on the Harmony 650, and 19 more between `0x180` and `0x337`, each the byte at the same distance past the identity block in internal `0xFF`; what they are is not read. No stored application, as the 600 keeps there, and no staged image[^t-harmony-665] |
| external `0x020000` | the **status screen library**, 7115 bytes, with the Harmony 600's section table byte for byte, stating skin 75, [firmware.md](firmware.md)[^t-harmony-665] |
| external `0x030000` | the user configuration, everything after its end erased[^t-harmony-665] |

**A consequence**: since the block at external zero copies the identity block's first bytes, a whole external
flash read of a 665 carries the unit's identity.[^t-harmony-665]

* **A configuration states the model**: its architecture record reads `0e 0e 4b 0d`.[^t-harmony-665-c]

## Not checked

* The data memory.[^unchecked]
* What the bytes past the identity block are, and why internal `0xFF` holds three, at `+0xF6C0`, `+0xF6C2` and
  `+0xF6C3`, that the external copy leaves erased.[^unchecked]

[^t-harmony-665]: Measured on a unit. [The test](../../../tests/harmony_600_650_700/test_harmony_665.py)
[^t-harmony-665-c]: Measured in configurations. [The test](../../../tests/harmony_600_650_700/test_harmony_665.py)
[^unchecked]: Not checked.
