# Harmony 665: memory

The layout is the architecture's: internal flash holding the bootloader, safe mode and the application, and 2 MiB
of external SPI flash holding the user configuration from `0x030000`, stated once in
[the architecture's memory page](../../architectures/harmony-600-650-700/memory.md). This page states only what has
been read of a 665: the whole external flash, twice, and a configuration.[^t-harmony-665]

## Where the 665 differs, or agrees

| region | on the 665 |
|---|---|
| external `0x000000` to `0x020000` | **erased**, apart from 66 bytes: the first 48 a copy of the identity block's first 48, as on the Harmony 650, and 19 more between `0x180` and `0x337`, unread. No stored application, as the 600 keeps there, and no staged image[^t-harmony-665] |
| external `0x020000` | the **status screen library**, 7115 bytes, with the Harmony 600's section table byte for byte, stating skin 75, [firmware.md](firmware.md)[^t-harmony-665] |
| external `0x030000` | the user configuration, everything after its end erased[^t-harmony-665] |

**A consequence**: since the block at external zero copies the identity block's first bytes, a whole external
flash read of a 665 carries the unit's identity.[^t-harmony-665]

* **A configuration states the model**: its architecture record reads `0e 0e 4b 0d`.[^t-harmony-665-c]

## Not checked

* The internal flash, the settings store, the identity block's place and the data memory.[^unchecked]
* What the 19 bytes past the identity copy are.[^unchecked]

[^t-harmony-665]: Measured on a unit. [The test](../../../tests/harmony_600_650_700/test_harmony_665.py)
[^t-harmony-665-c]: Measured in configurations. [The test](../../../tests/harmony_600_650_700/test_harmony_665.py)
[^unchecked]: Not checked.
