# Harmony 880: hardware

What is inside a Harmony 880, as far as its version block, the manual and the firmware say. The processor and the
flash are the platform's and are stated once in [the architecture folder](../../architectures/harmony-880-885/README.md).

| | value |
|---|---|
| hardware version | 1.8 on the unit read, where Harmony 885 units report 2.1, and the board the contributed Harmony 880 configuration files state[^t-harmony-880][^t-version-880] |
| flash | device `0x49` from manufacturer `0x01`, the part every unit of this platform read reports[^t-harmony-880] |
| keypad | 4 inputs by 16 lines with 53 of the 64 crossings holding a key, the 885's 55 less 19 and 60, [keys.md](keys.md)[^s144][^s177][^t-880-keys-u] |
| learning sensor | a separate infrared sensor "at the end opposite to the USB connector", behind a learning port named on the front panel, so receiving a code does not share the sending path[^s42] |

## Not checked

* The batteries or cells, the charger, the transmitters and their number, the processor and flash parts as
  fitted.[^unchecked]

[^t-harmony-880]: Measured on a unit. [The test](../../../tests/harmony_880_885/test_harmony_880.py)
[^t-version-880]: Measured on a unit. [The test](../../../packages/remote/test/read/compatibility.test.ts)
[^t-880-keys-u]: Measured on a unit. [The test](../../../tests/harmony_880_885/test_harmony_880_pressed_keys.py)
[^s144]: Read in the firmware. [Section 144](../../../archive/findings.md#s144)
[^s177]: Measured in configurations. [Section 177](../../../archive/findings.md#s177)
[^s42]: Stated by Logitech, in the manual. [Section 42](../../../archive/findings.md#s42)
[^unchecked]: Not checked.
