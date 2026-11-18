# Harmony Elite: firmware

The Elite runs the firmware image Logitech serves for a family of this generation's remotes, the Touch's. Which
products share it, the versions, the factory images and recovery are [the platform's
firmware](../../architectures/harmony-touch/firmware.md). This page holds what is the Elite's own.

| | value | evidence |
|---|---|---|
| version | **4.15.330**, the `fw_ver` of its identity file, the production build of the remotes' image | [^r-elite-sysinfo], [^s196] |
| `fw_type` | `0x00`, running normally | [^r-elite-sysinfo] |
| the image | Logitech's update service serves the remotes' image for the Elite; the files served for skins 99 and 112 are byte identical, and skin 111's was not compared | [^s196], [^unchecked] |
| its screens | the Hops screens, which the image loads for skins 111 and 112 | [^t-touch-keys] |
| Logitech's recovery | the hidden recovery tool names the Elite among the ten products it serves | [^s196] |

**A hub paired remote takes its firmware through its hub**: its firmware requests go to the hub, [the remote and
the hub](../../architectures/harmony-touch/remote-and-hub.md#how-a-remote-drives-its-hub)[^t-remote-hub].

## Not checked

* Any other version on an Elite, and how its own factory reset behaves[^unchecked].

[^r-elite-sysinfo]: Measured on a unit. Its identity file `/sys/sysinfo`, read over the cable with one open, one read and one close of the file protocol.
[^s196]: Stated by Logitech, by their service. [Section 196](../../../docs/findings.md#s196)
[^t-touch-keys]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_keys.py)
[^t-remote-hub]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_remote_and_hub.py)
[^unchecked]: Not checked.
