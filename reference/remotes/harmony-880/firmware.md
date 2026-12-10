# Harmony 880: firmware

The program a Harmony 880 runs and its versions. How the images are laid out, where they load and how a copy is
obtained is the platform's, in [the architecture's firmware page](../../architectures/harmony-880-885/firmware.md).

| image | version | the 880's own | source |
|---|---|---|---|
| application | 4.4 | **the Harmony 885's build but for the skin**: read off a unit, the 64 KiB from `0x010000` are the 880 image contributors published byte for byte, and differ from the application of each of two Harmony 885s read the same way in two bytes, `0x011C4A` and `0x01A63C`, 15 where the 885's say 17 | [^t-harmony-880] |
| bootloader | 4.0 | **a build of its own**, the one in the 880 images contributors published: read off a unit, its 64 KiB equal both published 880 bootloaders but in 34 bytes of the page that holds the unit's own values, and differ from two Harmony 885s' bootloaders in 15659 bytes outside that page. Its reset vector is `GOTO 0x0637C`, against the 885's `0x06392`, and while it copies a staged application it records status 4 whichever source it copies from, where the 885's records 4 or 7 | [^t-harmony-880][^s116][^t-885-boot] |

**So the statement that one application build serves the 880 and the 885 rests on a unit of each**, and not on
published images alone.[^t-harmony-880][^s114] The version accessor of the application read off the unit returns
version 4.4, software type 0, skin 15, platform 8 and architecture 8, which is the version block the remote
reported, [usb.md](usb.md).[^t-harmony-880]

| image | product string |
|---|---|
| application | `Harmony Remote 0-4.4.2`, which the remote reported on the cable[^t-harmony-880] |
| bootloader | `Harmony Bootloader`[^t-harmony-880] |

**The staging region from `0x1D0000` holds the running application but for the byte at offset 2**, on the unit
read, [memory.md](memory.md).[^t-harmony-880]

## Not checked

* The staged install status on an 880, and whether every 880 carries this bootloader build.[^unchecked]

[^t-harmony-880]: Measured on a unit. [The test](../../../tests/harmony_880_885/test_harmony_880.py)
[^s114]: Read in the firmware. [Section 114](../../../archive/findings.md#s114)
[^s116]: Read in the firmware. [Section 116](../../../archive/findings.md#s116)
[^t-885-boot]: Read in the firmware. [The test](../../../tests/harmony_880_885/test_harmony_885_bootloader.py)
[^unchecked]: Not checked.
