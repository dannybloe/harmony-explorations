# Talking to a Harmony over USB

A Harmony that plugs into a computer is programmed over that cable. What crosses it depends on the
remote, and there are three families:

* **The command protocol**, spoken by the Harmony 525, 515 and 555, the Harmony 880, 885 and 785, the Harmony
  One and the Harmony 600, 650, 665 and 700. The computer sends short reports that ask the remote what it is,
  read or write bytes of its flash at an address, erase a block, read or write a small item, or start learning an
  infrared code. Most of these pages are about this protocol.
* **The file protocol**, spoken by the Harmony 300, 350 and Touch. The computer opens a file on the remote
  by its name and reads or writes it, and never sees an address, [the file protocol](file-protocol.md).
* **A tunnelled protocol**, spoken by the Harmony 890 and 895, which wraps a datagram protocol inside the
  USB channel, as Logitech's client states. None of these pages applies to it,
  [its usb page](../architectures/harmony-890-895/usb.md).

Underneath the first two the link is the same: a vendor defined HID device with one endpoint each way and
reports of 64 bytes.

## Pages

| page | what it holds |
|---|---|
| [Transport](transport.md) | how a remote presents itself when plugged in: its descriptors, its endpoints, and how `bcdDevice` carries the model |
| [Commands](commands.md) | every request of the command protocol and its reply, how an address picks a memory, the hazards of a read, a write and a configuration write |
| [The version block](version-block.md) | what a remote says it is: firmware, hardware, flash chip, architecture, mode, skin, platform |
| [The bootloader](bootloader.md) | the program that runs before the firmware: a separate flash programming protocol on a Harmony One or 600, the application's own commands on a Harmony 880 or 885 |
| [The file protocol](file-protocol.md) | the protocol of the Harmony 300, 350 and Touch |

What a particular remote answers is on its architecture's usb page, [the Harmony 525](../architectures/harmony-5xx/usb.md),
[the Harmony 880 and 885](../architectures/harmony-880-885/usb.md), [the Harmony One](../architectures/harmony-one/usb.md),
[the Harmony 600, 650 and 700](../architectures/harmony-600-650-700/usb.md),
[the Harmony 300 and 350](../architectures/harmony-300-350/usb.md) and [the Harmony Touch](../architectures/harmony-touch/usb.md),
and on each model's usb page. Which writes are open on which architecture is generated into each architecture's
usb page.

## Where it comes from

**The command protocol is read out of the firmware** of the Harmony One, 525, 600, 650, 665 and 700, and every
part a host relies on answers on remotes of each of those platforms. Logitech's classic client, reading a Harmony
One, sends nothing but the reset escape, the version request and flash reads, [the classic client](../logitech/classic-client.md).

**The file protocol is stated by Logitech** in its client's per model templates, and its read path answers on a
Harmony Touch, a Harmony 350 and a Harmony 300.

**concordance**, a third party's GPLv3 tool, speaks the command protocol too. Its hidapi backend's packet length
of 64 agrees with the 64 byte reports. It matches Harmony remotes by vendor `0x046D` and a product id **range**,
`0xC110` to `0xC14F`, rather than by exact id, so it cannot tell apart the Harmony 600, 650, 665 and 700, which
share `0xC122`. It has defects on exactly the Harmony One's and the Harmony 600, 650 and 700's platforms, and three
of the names its header gives the small item selectors are wrong for these remotes,
[the commands](commands.md#read_misc-and-live-ram-over-usb).
