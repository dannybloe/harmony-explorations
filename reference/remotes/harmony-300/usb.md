# Harmony 300: USB

A Harmony 300 plugs into a computer with a USB cable, and the computer reads and changes its configuration
as files. How that works, which files are read and why nothing here writes to one, is the family's:
[the family's usb.md](../../architectures/harmony-300-350/usb.md) and
[the file protocol](../../usb-protocol/file-protocol.md). This page states what is the 300's own.

## Identity on the bus

<!-- generated:usb-identity -->
| field | value | from |
|---|---|---|
| USB product id | 0xC124, file based | `FILE_BASED_PRODUCTS` in `packages/usb/src/transport.ts`, and the model's row in `REMOTES` |
| flash addresses and escape sub commands | none: a file based remote is read by file name, and `openHarmony` refuses it | `isFileBasedRemote` in `packages/usb/src/transport.ts` |

Generated from `packages/usb` and `REMOTES` in `packages/silhouettes/bin/remotes.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

The product id is shared with the Harmony 350, [the family's usb.md](../../architectures/harmony-300-350/usb.md).

| field | value | evidence |
|---|---|---|
| `bcdDevice` | `0x1078`, skin 78 | [^s195] |
| `/sys/sysinfo` | skin `0x4F`, 79 | [^s264] |

**`bcdDevice` names the wrong skin on a skin 79 remote**: 78, the family's base skin, where the remote's own
`/sys/sysinfo` and configuration say 79[^s195][^s264]. Skins 78 and 79 are the 300's two regional
models[^s131]. So a skin taken from a USB listing without opening the device names the model and not its
regional variant. On the Harmony 350, the only skin of its model, the two agree, which is the
control[^s264].

## Learning a code

**This library learns through it.** A learn is the file `/ir/ir_cap` opened for reading, read, ended by a device
control and closed, the capture coming back as the command protocol's learn reports,
[learning a code](../../usb-protocol/file-protocol.md#learning-a-code). MyHarmony drives the 300 with its skin 78 template, the same four requests as the Harmony 350 and Harmony Touch's[^r-client-learn].
**Its firmware runs the command protocol's session behind that file**: the first read starts it, device control
`0x06` with `0x06` ends it with `0xF0 0x70`, and the reports run on from the read reply's sequence. This library
builds the four requests, and its rail lets the open and the device control, which are not reads, reach a remote on
build 1.4.0 for one whose `/sys/guid` matches the unit record the caller names, behind a switch of its own on top of
the write switch, [learning a code](../../usb-protocol/file-protocol.md#learning-a-code)[^t-filelearn][^d61]. A 300 has the receiver and
learns this way, [its features page](features.md#learning). This said the guard sent a remote nothing of a
learn<!--superseded--> until the rail's route was built.

## Its first request after a replug

**A Harmony 300 unplugged and plugged in again has answered the first request it was sent**, at the first try,
in three replugs: one recorded as a step of its own, with the instruction to count to ten off the cable, and two
recalled afterwards[^r-first-report-replug]. Its own firmware image is not read, so whether it holds the path that
restarts the USB layer after a stay on a host, and what that path's flags are on it, is not known; the bounded resend
of the opening ping stays for the starts that do drop the first report,
[the transport page](../../usb-protocol/transport.md#the-first-report-after-the-usb-layer-starts).

## Not checked

* Whether a replug ever drops the 300's first request: three replugs were tried, one of them recorded, and none did; its own image is not read for the restart after a stay on a host[^unchecked].
* The other files on `INERT_PATHS` on a 300.
* What sets the skin 79 on a unit beyond the one byte of its `/sys/sku` record that the firmware reports, and why its `bcdDevice` says 78: the 1.4 image read states a constant `0x1104`, so a Harmony 300's own application is not that image, [the family's firmware.md](../../architectures/harmony-300-350/firmware.md#the-skin)[^unchecked].

[^s195]: Measured on a unit. [Section 195](../../../docs/findings.md#s195)
[^s264]: Measured on a unit. [Section 264](../../../docs/findings.md#s264)
[^s131]: Stated by Logitech, by their service. [Section 131](../../../docs/findings.md#s131)
[^unchecked]: Not checked.
[^r-client-learn]: Stated by Logitech, in their client. MyHarmony's driver resources, the learn template of skin 78, model 78, architecture 16: open `/ir/ir_cap` with `R`, read, device control `0x06` with `06`, close; its list of remotes gives skins 78 and 79 that template.
[^t-filelearn]: Read in the firmware. [The test](../../../packages/usb/test/write/filelearn.test.ts)
[^r-first-report-replug]: Measured on a unit. A Harmony 300 on 1.4.0, skin 79: in three learns over the file protocol, each begun after the remote was unplugged and plugged in again, the first two as recalled afterwards and the third with the replug a recorded step of its own, 23.8 seconds long, whose instruction was to count to ten off the cable, the learn's journal recorded the opening ping answered at the first try.
[^d61]: Chosen by this project. [Decision 61](../../../docs/decisions.md#d61)
