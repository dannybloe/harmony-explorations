# Harmony 555: hardware

What is inside a Harmony 555. The processor and the flash are the platform's and are stated once in
[the architecture folder](../../architectures/harmony-5xx/README.md).

| | value |
|---|---|
| board | revision 3.0, in the version block, where the Harmony 515 reports 1.0 and the 525 2.5[^t-harmony-555] |
| external flash | id `FF:12`, the same as the 525's and 515's[^t-harmony-555] |

## Not checked

* The batteries, the transmitters, the processor part and the flash size.[^unchecked]

[^t-harmony-555]: Measured on a unit. [The test](../../../tests/harmony_5xx/test_harmony_555.py)
[^unchecked]: Not checked.
