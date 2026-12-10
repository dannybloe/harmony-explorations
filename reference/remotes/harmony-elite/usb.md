# Harmony Elite: USB

The Elite speaks the **file protocol**, as the Touch does: a host opens a named path, reads through a handle and
closes it. The protocol is [the file protocol](../../usb-protocol/file-protocol.md), and what this generation
does with it is [the platform's usb.md](../../architectures/harmony-touch/usb.md).

## Identity on the bus

<!-- generated:usb-identity -->
| field | value | from |
|---|---|---|
| USB product id | 0xC12B, file based | `FILE_BASED_PRODUCTS` in `packages/usb/src/transport.ts`, and the model's row in `REMOTES` |
| flash addresses and escape sub commands | none: a file based remote is read by file name, and `openHarmony` refuses it | `isFileBasedRemote` in `packages/usb/src/transport.ts` |

Generated from `packages/usb` and `REMOTES` in `packages/silhouettes/bin/remotes.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

| field | value | evidence |
|---|---|---|
| vendor and product id | `046D:C12B`, the Touch's id | [^r-elite-sysinfo] |
| `bcdDevice` | `0x1111`, skin 111 | [^r-elite-sysinfo] |
| `/sys/sysinfo` | `arch 0x11`, 17; `skin 0x6F`, 111; `fw_ver 4.15.330`; `fw_type 0x00`; `link_packet_length 64`; `status normal`; and a serial, among fourteen fields, with no `guid` field. The identifying values never appear here | [^r-elite-sysinfo] |

**Its identity file carries a serial**[^r-elite-sysinfo]. On the Touch that serial is what tells one unit from
another, [the Touch's usb.md](../harmony-touch/usb.md#telling-one-touch-from-another); that it does the same on an
Elite is not checked, and neither is whether an Elite answers `/sys/guid`[^unchecked].

## What this library does with an Elite

| | evidence |
|---|---|
| **`openHarmony` refuses it**, by its product id, the Touch's, which the file based family's list holds | [^r-elite-sysinfo] |
| **`openFileBasedRemote` opens it read only**, and its identity file answered | [^r-elite-sysinfo] |
| **its request channel carries two reads and, on a read's line, the announcement that may come with it, and nothing else**: the provisioning information and the tags of the stored configuration, held to the build those requests were read on; every sync and recovery request is refused to it whatever the flags, `TOUCH_READ_ONLY_SKINS` in `packages/usb/src/rails.ts` | [^d36] |

No write path of this library names an Elite[^d36]. Its setup is its hub's, so a setup of its own reaches it
through the hub, [behaviour.md](behaviour.md).

## Not checked

* Which paths open on an Elite beyond the identity file and the request channel[^unchecked].

[^r-elite-sysinfo]: Measured on a unit. Its USB descriptor, and its identity file `/sys/sysinfo`, read over the cable with one open, one read and one close of the file protocol.
[^d36]: Chosen by this project. [Decision 36](../../../archive/decisions.md#d36)
[^unchecked]: Not checked.
