# Harmony Elite: hardware

What is inside a Harmony Elite is known only as far as its identity file and the image built for it say. No Elite has
been opened.

| | value | evidence |
|---|---|---|
| processor | the remotes' image, whose descriptor names skin 111 and whose production build the Elite reports, is built for TI's DA850, an ARM part, [the platform's firmware](../../architectures/harmony-touch/firmware.md#the-remotes-package); which board an Elite boots is not read | [^t-touch-image], [^r-elite-sysinfo], [^unchecked] |
| memory | its identity file states `ram_size 64MB` | [^r-elite-sysinfo] |
| `hw_ver` | `01.00` | [^r-elite-sysinfo] |
| link | `link_packet_length 64`, the 64 byte report every Harmony here uses | [^r-elite-sysinfo] |
| `feature` | `Infrared`, and nothing else, where its hub states `Infrared,BluetoothHid`, [the hub's hardware](../harmony-hub/hardware.md) | [^r-elite-sysinfo] |

**The generation's remote hardware** is named in the remotes' native program: a vibration motor, a battery and
its charging, a screen backlight, an accelerometer and a status light, [the remote and
the hub](../../architectures/harmony-touch/remote-and-hub.md#the-remotes-own-hardware)[^t-remote-hub]. A name in
the program is not a part on the board, so which of them an Elite carries is not checked[^unchecked].

## Not checked

* The board, the flash, the panel, the cell and the transmitters[^unchecked].
* The radio it pairs with its hub over, on a unit[^unchecked].

[^t-touch-image]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_image.py)
[^r-elite-sysinfo]: Measured on a unit. Its identity file `/sys/sysinfo`, read over the cable with one open, one read and one close of the file protocol.
[^t-remote-hub]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_remote_and_hub.py)
[^unchecked]: Not checked.
