# Harmony 665: firmware

The program a Harmony 665 runs. How the images are laid out and installed is the platform's, in
[the architecture's firmware page](../../architectures/harmony-600-650-700/firmware.md).

| image | version | what is known |
|---|---|---|
| application | 0.5 | in the version block and the product string, `Harmony Remote 0-0.5.0`; a build of the platform no image of has been read, where the Harmony 600 and 650 run 0.2[^t-harmony-665] |
| status screen library | | at external `0x020000`, 7115 bytes, the Harmony 600's section table byte for byte; it states skin 75, the 665's own, and was built on 2 February 2017, where the 600's states 71 and was built in 2009[^t-harmony-665] |

**0.2 is what Logitech's service names for skin 75**, in the generated table in [the README](README.md), so a remote
runs a later build than the one Logitech lists.[^t-harmony-665]

## Not checked

* The application image itself, the safe mode image and the bootloader, which sit in the processor's own
  flash.[^unchecked]
* Which routines of the 0.2 builds the 0.5 shares, and whether its configuration validator, cache drop and
  restart are the 0.2 builds'.[^unchecked]
* Whether Logitech published a 0.5 package.[^unchecked]

[^t-harmony-665]: Measured on a unit. [The test](../../../tests/harmony_600_650_700/test_harmony_665.py)
[^unchecked]: Not checked.
