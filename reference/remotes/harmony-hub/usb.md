# Harmony Hub: USB

On a cable the hub speaks the **file protocol** the handhelds of its generation speak: a host opens a named
path, reads through a handle and closes it, [the file protocol](../../usb-protocol/file-protocol.md)[^t-hub-system].
It is also reached over the home network, which is most of what makes it a hub, [the hub's
network](../../architectures/harmony-touch/hub/network.md).

## Identity on the bus

<!-- generated:usb-identity -->
| field | value | from |
|---|---|---|
| USB product id | 0xC129, file based | `FILE_BASED_PRODUCTS` in `packages/usb/src/transport.ts`, and the model's row in `REMOTES` |
| flash addresses and escape sub commands | none: a file based remote is read by file name, and `openHarmony` refuses it | `isFileBasedRemote` in `packages/usb/src/transport.ts` |

Generated from `packages/usb` and `REMOTES` in `packages/silhouettes/bin/remotes.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

| field | value | evidence |
|---|---|---|
| vendor and product id | `046D:C129` | [^r-hub-sysinfo] |
| `bcdDevice` | `0x1106`, skin 106 | [^r-hub-sysinfo] |
| product string | `Harmony Remote` | [^r-hub-sysinfo] |
| `/sys/sysinfo` | `arch 0x11`, 17; `skin 0x6A`, 106; `fw_ver 4.15.600`; `fw_type 0x00`; `link_packet_length 64`; `status normal`; a serial and a Bluetooth address; 15 fields in all, one more than a Harmony Touch states, and no `guid` field. The identifying values never appear here | [^r-hub-sysinfo] |

## The names its USB program answers

**Its USB program is the hub's own build, and its name table is read only in part.** `/sys/sysinfo` is a read:
it fills the open, generate and close slots and no write slot, with the open and close that `/sys/logread`,
`/rf/deviceinfo` and `/data/resource` share.
`/sys/reboot` and `/sys/factoryreset` fill the write slot alone, as on the Touch, where that means they act on a
write and not on an open; `/tde/enable` and `/bt/dut` have an open handler of their own. None of `/sys/guid`, `/sys/pid`, `/sys/sku`, `/sys/battery` or
`/sys/flags0` is in the table[^r-hub-usb-names]. The request channel, `/sys/hlapi`, is registered in it[^r-hub-hlapi];
what the hub's engine answers on it is not read[^unchecked]. The Touch's names, read whole, are [the
names](../../architectures/harmony-touch/api/names.md).

## What this library does with a hub

| | evidence |
|---|---|
| **`openHarmony` refuses it**, by its product id, which the file based family's list holds | [^r-hub-sysinfo] |
| **`openFileBasedRemote` opens it read only**, and its identity file answered | [^r-hub-sysinfo] |
| **its request channel is not opened**: the request rail is read for a Touch and an Elite and refuses any other product id | [^d36] |

No write path of this library names a hub[^d36]; reaching one over the network is not built.

## Not checked

* What its request channel answers, and which other paths open[^unchecked].

[^t-hub-system]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^r-hub-sysinfo]: Measured on a unit. Its USB descriptor, and its identity file `/sys/sysinfo`, read over the cable with one open, one read and one close of the file protocol.
[^r-hub-usb-names]: Read in the firmware. The hubs' production image 4.15.600, its native USB program, a big endian MIPS executable of 363640 bytes put back together from the image's blocks: the name table at address `0x462610`, 59 entries of 56 bytes in the Touch's layout, each name's open, generate, write and close slots.
[^r-hub-hlapi]: Read in the firmware. The same name table of the same program in the hubs' production image 4.15.600, at address `0x462610`.
[^d36]: Chosen by this project. [Decision 36](../../../archive/decisions.md#d36)
[^unchecked]: Not checked.
