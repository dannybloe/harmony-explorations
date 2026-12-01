# Harmony 350: USB

A 350 plugged into a computer announces itself as a Harmony and says which model it is, and then speaks
a file protocol: a computer asks for a file by its path and gets its bytes. That protocol, what this
library allows over it and the rails are the family's,
[the architecture's usb.md](../../architectures/harmony-300-350/usb.md); this page states what is the
350's own.

## Identity on the bus

<!-- generated:usb-identity -->
| field | value | from |
|---|---|---|
| USB product id | 0xC124, file based | `FILE_BASED_PRODUCTS` in `packages/usb/src/transport.ts`, and the model's row in `REMOTES` |
| flash addresses and escape sub commands | none: a file based remote is read by file name, and `openHarmony` refuses it | `isFileBasedRemote` in `packages/usb/src/transport.ts` |

Generated from `packages/usb` and `REMOTES` in `packages/silhouettes/bin/remotes.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

The product id is the family's, [the architecture's usb.md](../../architectures/harmony-300-350/usb.md#identity), and the rest
of what the remote states on the bus is below.

| field | value |
|---|---|
| vendor and product id | `046D:C124`, shared with the Harmony 300[^s193][^s195] |
| `bcdDevice` | `0x1104`, BCD of 1000 plus skin 104[^s195] |
| product string | `Harmony Remote 0-1.4.0`[^s193] |
| `/sys/sysinfo` | `arch 0x10`, `skin 0x68`[^s262] |

The 350 is the only skin of its kind, so here `bcdDevice` and the remote's own skin agree; on a Harmony 300
they do not, the descriptor naming the family's base skin and the remote its regional one[^s264].

## Learning a code

**This library learns through it.** A learn is the file `/ir/ir_cap` opened for reading, read, ended by a device
control and closed, the capture coming back as the command protocol's learn reports,
[learning a code](../../usb-protocol/file-protocol.md#learning-a-code). MyHarmony drives the 350 with its skin 104 template, the same four requests as the Harmony 300 and Harmony Touch's[^r-client-learn].
**Its firmware runs the command protocol's session behind that file**: the first read starts it, device control
`0x06` with `0x06` ends it with `0xF0 0x70`, and the reports run on from the read reply's sequence. This library
builds the four requests, and its rail lets the open and the device control, which are not reads, reach a remote on
build 1.4.0 for one whose `/sys/guid` matches the unit record the caller names, behind a switch of its own on top of
the write switch, [learning a code](../../usb-protocol/file-protocol.md#learning-a-code)[^t-filelearn][^d61]. A 350 has the receiver and
learns this way, [its features page](features.md#learning). This said the guard sent a remote nothing of a
learn<!--superseded--> until the rail's route was built.

## Not checked

* The other files on `INERT_PATHS`, `/sys/battery` and `/cfg/log` among them.

[^s193]: Measured on a unit. [Section 193](../../../docs/findings.md#s193)
[^s195]: Measured on a unit. [Section 195](../../../docs/findings.md#s195)
[^s262]: Measured on a unit. [Section 262](../../../docs/findings.md#s262)
[^s264]: Measured on a unit. [Section 264](../../../docs/findings.md#s264)
[^r-client-learn]: Stated by Logitech, in their client. MyHarmony's driver resources, the learn template of skin 104, model 104, architecture 16: open `/ir/ir_cap` with `R`, read, device control `0x06` with `06`, close.
[^t-filelearn]: Read in the firmware. [The test](../../../packages/usb/test/write/filelearn.test.ts)
[^d61]: Chosen by this project. [Decision 61](../../../docs/decisions.md#d61)
