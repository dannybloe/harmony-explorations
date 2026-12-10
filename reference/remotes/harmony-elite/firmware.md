# Harmony Elite: firmware

The Elite reports the production build of the firmware image Logitech builds for a family of this generation's
remotes, the one a Touch runs; the image's descriptor names skin 111 among its seven skins[^t-touch-package]. Which
products share it, the versions, the factory images and recovery are [the platform's
firmware](../../architectures/harmony-touch/firmware.md). This page holds what is the Elite's own.

| | value | evidence |
|---|---|---|
| version | **4.15.330**, the `fw_ver` of its identity file, the production build of the remotes' image | [^r-elite-sysinfo], [^s196] |
| `fw_type` | `0x00`, the value a Touch states while it runs normally, [the Touch's firmware](../harmony-touch/firmware.md); that it means the same on an Elite is the Touch's reading | [^r-elite-sysinfo], [^unchecked] |
| the image | the remotes' image, whose descriptor names skin 111; the files Logitech's update service serves for skins 99 and 112 are byte identical, and the one for skin 111 was not compared | [^t-touch-package], [^s196], [^unchecked] |
| its screens | the Hops screens, which the image loads for skins 111 and 112 | [^t-touch-keys] |
| Logitech's recovery | the hidden recovery tool names the Elite among the ten products it serves | [^s196] |

**A hub paired remote takes its firmware through its hub**: its firmware requests go to the hub, [the remote and
the hub](../../architectures/harmony-touch/remote-and-hub.md#how-a-remote-drives-its-hub)[^t-remote-hub].

## Not checked

* Any other version on an Elite, and how its own factory reset behaves[^unchecked].

[^r-elite-sysinfo]: Measured on a unit. Its identity file `/sys/sysinfo`, read over the cable with one open, one read and one close of the file protocol.
[^s196]: Stated by Logitech, by their service. [Section 196](../../../archive/findings.md#s196)
[^t-touch-keys]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_keys.py)
[^t-remote-hub]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_remote_and_hub.py)
[^t-touch-package]: Stated by Logitech. [The test](../../../tests/harmony_touch/test_harmony_touch_image.py)
[^unchecked]: Not checked.
