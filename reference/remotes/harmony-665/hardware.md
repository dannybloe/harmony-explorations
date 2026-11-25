# Harmony 665: hardware

What is inside a Harmony 665. The processor and the flash are the platform's and are stated once in
[the architecture folder](../../architectures/harmony-600-650-700/README.md).

| | value |
|---|---|
| hardware version | 1.4, in the version block, where the Harmony 600 reports 1.1[^t-harmony-665] |
| external flash | id `15:1C`, the 2 MiB part of the Harmony 600, 650 and 700[^t-harmony-665] |

## Not checked

* The batteries, the transmitters, the backlight, the size and the processor part.[^unchecked]

[^t-harmony-665]: Measured on a unit. [The test](../../../tests/harmony_600_650_700/test_harmony_665.py)
[^unchecked]: Not checked.
