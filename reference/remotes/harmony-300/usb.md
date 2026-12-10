# Harmony 300: USB

A Harmony 300 plugs into a computer with a USB cable, and the computer reads and changes its configuration
as files. How that works, which files are read and what may be written to one, is the family's:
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

| field | value |
|---|---|
| `bcdDevice` | `0x1078`, skin 78 |
| `/sys/sysinfo` | skin `0x4F`, 79 |

**`bcdDevice` names the wrong skin on a skin 79 remote**: 78, the family's base skin, where the remote's own
`/sys/sysinfo` and configuration say 79. Skins 78 and 79 are the 300's two regional models, by Logitech's
service. So a skin taken from a USB listing without opening the device names the model and not its regional
variant. The descriptor is a constant in the 300's own application, `bcdDevice` `0x1078` whatever skin the
unit's `/sys/sku` record holds, [the family's firmware.md](../../architectures/harmony-300-350/firmware.md#the-skin).
On the Harmony 350, the only skin of its model, the two agree.

## Learning a code

**The SDK learns through it.** A learn is the file `/ir/ir_cap` opened for reading, read, ended by a device
control and closed, the capture coming back as the command protocol's learn reports,
[learning a code](../../usb-protocol/file-protocol.md#learning-a-code). MyHarmony drives the 300 with its skin 78
template, the same four requests as the Harmony 350's and Harmony Touch's: Logitech's software states, in its driver
resources, the learn template of skin 78, model 78, architecture 16, as open `/ir/ir_cap` with `R`, read, device
control `0x06` with `06`, close, and its list of remotes gives skins 78 and 79 that template.
**Its firmware runs the command protocol's session behind that file**: the first read starts it, device control
`0x06` with `0x06` ends it with `0xF0 0x70`, and the reports run on from the read reply's sequence. The SDK
builds the four requests, and lets the open and the device control, which are not reads, reach a remote on
build 1.4.0 whose `/sys/guid` matches the unit record the caller names, behind a switch of its own on top of
the write switch, [learning a code](../../usb-protocol/file-protocol.md#learning-a-code). A 300 has the receiver and
learns this way, [its features page](features.md#learning).

## Its first request after a replug

**A Harmony 300 on 1.4.0, skin 79, unplugged and plugged in again, answered the first request it was sent at
the first try**, in each of three replugs. Its own firmware image is not read for the path that restarts the USB
layer after a stay on a host, so what that path's flags are on it is not known; the bounded resend of the opening
ping stays for the starts that do drop the first report,
[the transport page](../../usb-protocol/transport.md#the-first-report-after-the-usb-layer-starts).

## Not known

* Whether a replug ever drops the 300's first request: none of three did, and its own image is not read for the restart after a stay on a host.
* The other files on `INERT_PATHS` on a 300.
* What sets the one byte of a unit's `/sys/sku` record that the firmware reports as its skin, 79 on a European unit.
