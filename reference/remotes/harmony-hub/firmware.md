# Harmony Hub: firmware

The hub runs the hubs' image, a sibling of the remotes': the same engine and request interface, built for a big
endian MIPS processor[^t-hub-platform]. The images Logitech serves and how a package is built are [the platform's
firmware](../../architectures/harmony-touch/firmware.md); how the hub updates itself is
[provisioning](../../architectures/harmony-touch/hub/provisioning.md#updating-its-own-firmware). This page holds
what is the hub's own.

| | value | evidence |
|---|---|---|
| version | **4.15.600**, the `fw_ver` of its identity file, the production build of the hubs' image | [^r-hub-sysinfo], [^s196] |
| `fw_type` | `0x00`, the value a Touch states while it runs normally, [the Touch's firmware](../harmony-touch/firmware.md); that it means the same on a hub is the Touch's reading | [^r-hub-sysinfo], [^unchecked] |
| the image | served for skins 97 and 106, byte identical; a preview build, 4.15.250, beside it | [^s196] |
| a factory image | published on Logitech's content network with no key, for skin 106 and one remote skin only | [^s196] |

## Not checked

* Any other version on a hub, and its own factory reset on a unit[^unchecked].

[^r-hub-sysinfo]: Measured on a unit. Its identity file `/sys/sysinfo`, read over the cable with one open, one read and one close of the file protocol.
[^s196]: Stated by Logitech, by their service. [Section 196](../../../archive/findings.md#s196)
[^t-hub-platform]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^unchecked]: Not checked.
