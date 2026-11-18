# Harmony Hub: hardware

What is inside a hub, as its image says it, is [the hub's system](../../architectures/harmony-touch/hub/system.md#the-computer)
and [its hardware](../../architectures/harmony-touch/hub/hardware.md): a small Linux computer on an Atheros chip,
with Wi-Fi, a private 2.4 GHz radio, Bluetooth, infrared and a USB port[^t-hub-system]. This page holds what one
unit stated about itself.

| | value | evidence |
|---|---|---|
| memory | its identity file states `ram_size 64MB` | [^r-hub-sysinfo] |
| `hw_ver` | `01.00` | [^r-hub-sysinfo] |
| link | `link_hw usb`, `link_type hid`, `link_packet_length 64` | [^r-hub-sysinfo] |
| `feature` | `Infrared,BluetoothHid`, where an Elite states `Infrared` alone, [the Elite's hardware](../harmony-elite/hardware.md) | [^r-hub-sysinfo] |
| Bluetooth address | a field of its identity file that an Elite's does not have; the value identifies the unit and never appears here | [^r-hub-sysinfo] |

## Not checked

* The board, the flash and the radios, on a unit[^unchecked].

[^t-hub-system]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^r-hub-sysinfo]: Measured on a unit. Its identity file `/sys/sysinfo`, read over the cable with one open, one read and one close of the file protocol.
[^unchecked]: Not checked.
