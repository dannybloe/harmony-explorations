# Harmony 665: hardware

What is inside a Harmony 665. The processor and the flash are the platform's and are stated once in
[the architecture folder](../../architectures/harmony-600-650-700/README.md).

| | value |
|---|---|
| hardware version | 1.4, in the version block, where the Harmony 600 reports 1.1 |
| external flash | id `15:1C`, the 2 MiB part of the Harmony 600, 650 and 700 |

## Power

The battery is measured in millivolts by the platform's routine, on 0.5 at the 650's 0.4 addresses, and the reading
over USB is the number the remote judges itself by. With the curve Logitech's compiles and the SDK's builds carry, Low Battery shows on the
level's fall to 2, from 2101 to 2200 mV, and the second battery screen on its fall to 1, from 2026 to 2100, with no
screen entered at level 0, at or below 2025; the level leaves 2 above 2525. Below 1900 mV, five readings in a row with
the remote off the cable as the image reads it, the firmware arms a sleep of its own that ends in a restart,
[the battery](../../architectures/harmony-600-650-700/firmware.md#the-battery).

## Not known

* The cells, the transmitters, the backlight, the size and the processor part.
* What wakes the remote from the battery sleep before its restart, and whether that sleep acts on the cable.
