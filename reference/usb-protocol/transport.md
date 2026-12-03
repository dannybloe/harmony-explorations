# Transport

Plugged into a computer, a Harmony One, 525, 600, 650 or 700 shows up as a USB device of the HID kind,
the class keyboards and mice use, but with a vendor defined purpose, so no operating system takes it for an
input device. Everything a host says to it and hears back crosses two endpoints, one in each direction, in
reports of exactly 64 bytes, at most one per millisecond. The remote states all of this itself when it is
plugged in, so this page is quotation rather than inference. Each model's own identity on the bus, its
product id, `bcdDevice` and product string, is on its usb page, such as
[the Harmony One's](../remotes/harmony-one/usb.md) and [the Harmony 600's](../remotes/harmony-600/usb.md).

The Harmony 300, 350 and Touch speak a different protocol over the same kind of link,
[the file protocol](file-protocol.md), and the Harmony 890 and 895 neither,
[their usb page](../architectures/harmony-890-895/usb.md).

## What every remote presents

Read in the descriptors of the Harmony One 3.4 and Harmony 700 2.8 images and measured on a Harmony 600,
and the same in all three[^s19][^t-usbdesc][^s19b]:

| | value |
|---|---|
| USB version | 2.00 |
| interface class | 3, HID, subclass 0, protocol 0 |
| control endpoint packet size | 8 |
| endpoint 1 | interrupt **IN**, 64 bytes, every 1 ms |
| endpoint 2 | interrupt **OUT**, 64 bytes, every 1 ms |
| report descriptor | 33 bytes, usage page `0xFF00`, an input and an output report of 64 bytes, no report id |
| configuration attributes | `bmAttributes 0xC0`, self powered; `bMaxPower 0x32`, 100 mA |

The firmware's own USB set up agrees: endpoint 1 is configured IN only and endpoint 2 OUT only, and the
buffer descriptor for endpoint 1 OUT is never touched anywhere in the Harmony 700 image, which is what an
endpoint descriptor set with no endpoint 1 OUT requires, [the firmware's USB stack](../architectures/harmony-600-650-700/firmware.md#the-usb-stack-inside-the-firmware)[^s19].

## What a host implementation has to get right

* **The endpoint numbering is asymmetric.** IN is endpoint 1 and OUT is endpoint **2**; the endpoint
  descriptors say `81 03 40 00 01` and `02 03 40 00 01`. Code that assumes endpoint 1 in both directions
  will not talk to the remote[^s19][^s19b].
* **64 bytes each way, and no report ids.** The report descriptor declares report size 8 by report count 64
  for both reports and has no Report ID item, so a report is exactly 64 payload bytes. hidapi wants a
  leading report id byte of zero prepended on some platforms; that byte is not part of the
  protocol[^s19][^t-usbdesc].
* **A vendor defined usage page, `0xFF00`.** With interface subclass 0 and protocol 0 this is not a boot
  keyboard or mouse, so no operating system claims the device as an input device. On Linux a non root
  process still needs a udev rule to open it[^t-usbdesc][^unchecked].
* **Interrupt polling at 1 ms** in both directions. One 64 byte report per frame is a ceiling of 62.5 KiB/s
  each way, so reading the Harmony One's 1.6 MiB configuration cannot beat about 26 seconds however
  efficient the command layer is[^s19].
* **The remote draws bus power while charging** whatever its configuration descriptor reports[^unchecked].
* **A long read outruns a host that pauses.** A `READ_FLASH` answer streams back as fast as the remote can
  send, about 487 reports a second over a whole configuration, and hidapi's macOS backend keeps at most about
  thirty unread reports, silently discarding the oldest beyond that. So a consumer stalled for 100 ms loses
  some 17 chunks and one stalled for 50 ms loses none. The loss shows as a gap in the sequence byte, which
  advances by `0x11` per report, so the gap times 241, the inverse of 17 modulo 256, is the number of chunks
  lost: expecting `0xBF` and getting `0x14` is five[^s223].
* **A failed read leaves the remote streaming**, and the next command reads the rest of the old answer
  first, so one dropped report fails every read after it unless the host drains the answer up to its
  acknowledgement before sending anything else[^s223].
* **The first report after the remote's USB layer starts goes unanswered**, so the first request of a
  session has to be asked twice, [below](#the-first-report-after-the-usb-layer-starts)[^t-first-report].

## The first report after the USB layer starts

**A remote whose USB layer has just started takes the first report a host sends it and does not answer it;
from the second report on it answers as usual.** The remote's hardware accepts that report, so the host sees
its request go out and then hears nothing; nothing is acted on and nothing comes back later. Asking a second
time is what clears it, which is why `packages/usb` sends the opening version request of the command protocol,
and the opening ping of [the file protocol](file-protocol.md), a second time when the first meets silence, once,
and only on a connection the remote has never answered on[^t-first-report].

**When the USB layer starts** is the application's own start, on every build read: a power on, a battery change,
the restart that ends a configuration write and the restart after a hang. On the Harmony 600, 650, 665 and 700 and
the Harmony 350 the image also holds a start after a stay on a host has ended, by a path that checks two flags whose
meaning is not read; on the Harmony One the start is in the start up sequence alone[^r-first-report-builds].
**On a Harmony 300 a replug has not met silence**: one on 1.4.0, whose own image is not read, answered its first
request at the first try after being unplugged and plugged in again three times, one replug recorded as a step of its
own with the instruction to count to ten off the cable and two recalled afterwards, the resend ready and not
needed[^r-first-report-replug]. **On a Harmony 650 on 0.2 a replug met silence once in four**: the first
request after it was put on the cable went unanswered on the first plug of a series and answered at once on the three
replugs that followed, one with the request held back six seconds and two with it sent at once;
after its batteries were taken out and put back the first request went unanswered again, and every later request on
every run was answered[^r-version-repeat-650]. What sets the path's flags, so what told the first plug from the three
after it, and whether a replug of the 600, 665, 700 or 350 meets silence, is not checked[^unchecked]. This said that a remote put on the cable after an earlier stay on a host
meets its first request with silence<!--superseded-->, while saying just before it that whether the start follows
every stay was not checked; the reading never settled it, since it had not read those flags. So a remote put on the
cable after a restart meets its first request with silence, however long it then sits on the cable before that
request comes. What looked like a remote dropping its first command after idling in USB mode on a Harmony One was
this: it had restarted at the end of a sync and the request was the first since[^s155][^t-first-report].

**How, in the firmware.** Commands arrive on endpoint 2 OUT, and the routine run for a finished transaction on that
endpoint passes the report to the command layer only while a flag is set, clearing it as it does. The USB task,
run from the main loop, sets the flag when it hands the endpoint's buffer back to the hardware with the data toggle
flipped. The set configuration request, the last step of enumeration, hands the buffer to the hardware itself with
the toggle at `DATA0` and leaves the flag alone, and the USB start clears it. So after a start the first report
lands in a buffer nobody will read, the task then hands the buffer back and sets the flag, and the second report
reaches the command layer. A remote whose flag is still set from an earlier report in the same run of its USB layer
answers its first request, since the set configuration request leaves the flag as it was[^r-first-report-builds]:

| build | the flag | finished transaction on endpoint 2 | USB task's hand back | set configuration's arm, and its caller | USB start, and its callers |
|---|---|---|---|---|---|
| Harmony One 3.4 | `0x2C9` | `0x202C4` | `0x20122` | `0x20046`, from `0x2AE3A` | `0x20030`, from the start up at `0x28AFC` |
| Harmony 600 0.2 and 650 0.2 | `0x702` | `0x157EA` | `0x15730` | `0x154B0`, from `0x17134` | `0x1548C`, from the start up at `0x14E5C` and after a stay at `0x1547E` |
| Harmony 650 0.4 and 665 0.5 | `0x351` | `0x16F12` | `0x16E58` | `0x16BD8`, from `0x18870` | `0x16BB4`, from the start up at `0x15E98` and after a stay at `0x164FC` |
| Harmony 700 2.8 | `0x353` | `0x1713A` | `0x17080` | `0x16E2A`, from `0x18A98` | `0x16E06`, from the start up at `0x160E2` and after a stay at `0x1674E` |
| Harmony 350 1.4.0 | `0x3C9` | `0x1667A` | `0x165C0` | `0x16342`, from `0x17AC6` | `0x1631E`, from the start up at `0x15D06` and after a stay at `0x162F0` |

**Logitech's client never lets that first report be one that matters.** MyHarmony identifies a remote of the
command protocol by first sending the escape's `0x01`, which ends a command session, and waiting for no answer,
then the version request, which it waits up to 40 seconds for on the Harmony One; it identifies a Harmony 300 or
350 by first sending five pings that carry a parameter, each waiting for no answer, and runs the whole
identification a second time if it fails[^r-first-report-client]. Neither of those first reports is sent by
`packages/usb`, the escape being a rail of its own and the ping with a parameter refused by the file protocol's
guard, so it asks its opening read twice instead, which reaches the same state of the remote with reads alone.

**A second request on the same connection has met silence too, and neither side's reading loses it.** A second
version request sent six seconds after the first, on the same connection, has met silence as well, once on a
Harmony 650 and once on a Harmony 665, where a new connection a little later was
answered[^r-first-report-same-connection]. What was read since narrows it:

* **The remote passes the second report on.** On the Harmony 650's 0.2, the 665's 0.5 and the Harmony 350's 1.4.0
  the remote serves its USB hardware from its main loop alone. The USB start switches the USB module off, and the
  main loop's USB task switches it on again, which is when a host can see the remote at all; every finished
  transaction is handled by that task, and in the same pass that drops the first report it hands the endpoint's
  buffer back and arms the command layer, so the next report reaches the command layer at the task's next
  pass[^r-same-connection-polled]. The Harmony 350, where nothing was seen to go silent past the first report, is
  built the same way, so the reading does not tell it from the other two.
* **A new connection is, to the remote, only a later report.** A host that asks again on the same connection, as
  `packages/usb` does, sends the second request after its reads of the first have ended and leaves nothing waiting.
  On macOS the HID library keeps every report the system delivers to an open connection whether or not a read is
  waiting, so a reply that came between two reads would be read by the next one, and opening a connection sends the
  remote no report and no request[^x-hidapi-mac]. What the operating system's own driver does when a connection is
  opened is not checked[^unchecked]. So those runs do not tell a new connection from a later moment.

What is left is a remote that answers nothing for a while: its main loop away from the USB task, or from the routine
that sends the answer, for longer than the host waited, or its command layer passing a version request over in some
state the remote is in just then. Which of these, which work could keep the main loop away that long, how long a
report waits on the cable while the remote does not take it, and whether the host's write waits with it, are not
checked[^unchecked]. **It has not come back when looked for**: on a Harmony 650 on 0.2, 40 version requests in
five runs, up to ten on one connection and a second connection after it, met silence only as the first request after
a start, and every second request on the same connection was answered, 13 to 21 milliseconds after it was
sent[^r-version-repeat-650].

## Finding the descriptors in an image

A firmware image carries its descriptors as one block, and `tools/usbdesc.py` finds and decodes it, given an
image and the address it loads at:

```sh
tools/usbdesc.py <image> <load address> --raw
```

Searching for `12 01` alone would be weak, since those two bytes occur in code, so two independent checks
confirm a block[^t-usbdesc]:

1. **The chain walks.** Nine descriptors, each one's `bLength` landing exactly on the start of the next,
   ending where an unrecognised type begins: device, configuration, interface, HID, endpoint, endpoint, then
   three strings.
2. **`wTotalLength` closes.** The configuration descriptor declares `0x29`, 41 bytes, and the configuration,
   interface, HID and two endpoint descriptors are 9 + 9 + 9 + 7 + 7 = 41.

A third check says the block belongs to the image it was found in: the product string states the firmware
version, `Harmony Remote 0-2.8.0` and `Harmony Remote 0-3.4.0`, which the packages the images came from
state too. Where each image keeps its block is pinned in `tests/usb_protocol/test_usbdesc.py`[^t-usbdesc].

**A firmware image can hold a second descriptor block that validates as well as the real one**, a
Microchip stock descriptor left in by the USB stack the firmware is built on. The chain walk cannot tell the
two apart, so the block naming Logitech's vendor id is the remote's. The case found is the Harmony 525's,
[its architecture's firmware](../architectures/harmony-5xx/firmware.md)[^s113].

## `bcdDevice` carries the skin, in one of two encodings

The device release number states the remote's skin, the number Logitech gives each model, and **which of
two forms it is in depends on the word's value**, which is also what tells the two firmware generations
apart[^s113][^s195]:

| the word's value | reading | words |
|---|---|---|
| below 1000 | the low byte is the skin in **plain binary**, and the high byte is the protocol | `0x080F` skin 15, `0x0811` skin 17, `0x0916` skin 22 |
| 1000 and above | the **whole word** is BCD of `1000 + skin`, so the high byte is the carry | `0x1054` skin 54, `0x1066` skin 66, `0x1071` skin 71, `0x1072` skin 72, `0x1078` skin 78, `0x1099` skin 99, `0x1104` skin 104 |

Seven pairs are each an image's `bcdDevice` against the skin a configuration of that model states, which is
an independent answer produced by the other half of Logitech's toolchain, and three words were read off
remotes, two checked against the remote's own `/sys/sysinfo` and one against Logitech's product
table[^s195]. The Harmony One and the Harmony 600 are the later form[^s19b][^s113]; the Harmony 525 is the
earlier, a unit enumerating `0x0916`, protocol 9 and skin 22 in plain hex[^s76].

**The two forms are told apart by value and not by the high byte**, because `0x0916` is valid BCD for 916
and still means skin 22: at 1000 and above the word is the whole number, below it the low byte is the skin.
**Only a Harmony 350's `0x1104` separates the whole word reading from reading the low byte alone**, since
every other word of the later generation names a skin below 100 and both readings return it; that remote
states skin 104 through its own `/sys/sysinfo`, which is not a USB field, so the two ends share
nothing[^s195].

**Read as BCD throughout, the rule fails silently on the earlier generation**: `0x0811` read as BCD is 11,
which is a Harmony 655, and the Harmony 880's `0x080F` cannot show it, since `0x0F` is 15 under either
rule. Base slot 1 of a configuration carries the skin as a plain byte on every architecture, so what is BCD
is the USB field alone, which follows the USB specification's own convention for
`bcdDevice`[^s113].

**This matters more than it looks.** The Harmony 600, 650 and 700 share product id `0xC122`, so the product
id does not tell those three apart and the skin does, before a single configuration byte is read. The write
rails in `packages/usb/src/rails.ts` refuse a configuration whose declared version does not match the
remote it is written to, and the skin is part of that comparison[^s113].

The Harmony 890's older form, `0x0A` in the high byte, is not implemented and will not be read off a remote
here, since that platform does not speak this protocol at all, [its usb page](../architectures/harmony-890-895/usb.md)[^s207].

## The one byte the two architectures disagree on

The 33 byte report descriptors of the Harmony One and the Harmony 600 and 700 are identical except one flag
bit: the Harmony 600 and 700's input report is declared `Relative`, `81 06`, and the Harmony One's
`Absolute`, `81 02`. No HID parser interprets a vendor defined report, so it changes nothing; it is
recorded because it is the only difference, which makes it a fingerprint, and it is counted in
`tests/usb_protocol/test_usbdesc.py` rather than seen by eye[^s19][^t-usbdesc]. The Harmony 525's report descriptor
differs between its application and its safe mode in one input flag, a different difference,
[its usb page](../architectures/harmony-5xx/usb.md)[^s118].

[^s19]: Read in the firmware. [Section 19](../../docs/findings.md#s19)
[^t-usbdesc]: Read in the firmware. [The test](../../tests/usb_protocol/test_usbdesc.py)
[^s19b]: Measured on a unit. [Section 19](../../docs/findings.md#s19)
[^s223]: Measured on a unit. [Section 223](../../docs/findings.md#s223)
[^unchecked]: Not checked.
[^s113]: Read in the firmware. [Section 113](../../docs/findings.md#s113)
[^s195]: Measured on a unit. [Section 195](../../docs/findings.md#s195)
[^s76]: Measured on a unit. [Section 76](../../docs/findings.md#s76)
[^s207]: Stated by Logitech, in their client. [Section 207](../../docs/findings.md#s207)
[^s118]: Measured on a unit. [Section 118](../../docs/findings.md#s118)
[^s155]: Measured on a unit. [Section 155](../../docs/findings.md#s155)
[^t-first-report]: Read in the firmware. [The test](../../packages/usb/test/file-protocol/filepipe.test.ts)
[^r-first-report-builds]: Read in the firmware. The Harmony One 3.4 image loaded at `0x20000`, and the 600 0.2, 650 0.2, 650 0.4, 665 0.5, 700 2.8 and Harmony 350 1.4.0 application images loaded at `0x9000`, at the addresses in the table: each finished transaction routine compares `USTAT` with `0x10` and returns unless the flag is set; each hand back tests the buffer descriptor's `UOWN` at `0x410`, keeps its `DTS` bit, flips it with `BTG` and writes `0x88` in, then stores 1 in the flag; each set configuration arm writes `0x88` to `0x410` and nothing to the flag; each USB start clears the flag with the three bytes beside it. The 600's and 650's 0.2 builds are byte identical over their USB code, and the 650's 0.4 and the 665's 0.5 hold these routines at the same addresses. The path after a stay sets a pending flag while the remote is on a host, and once that flag is set and the on a host flag clear, and a bit of the verdict flags at `0x68B` on the 0.2 builds and `0x68E` on the others is clear, restarts the USB layer; on the Harmony 350 it runs the container validator at `0x16090` first.
[^r-first-report-client]: Stated by Logitech, in their client. MyHarmony's driver resources, the identify templates: skins 54, 66 and 68 open with a command builder sending `E0 01` that reads no packet, skin 54 giving the version request a timeout of 40000 ms; skins 78, 86, 96 and 104 open with a ping carrying one byte parameter, a timeout of 2000 ms, a multiplier of 5 and no packet read, then the file system reset and a bare ping with a timeout of 10000 ms, under an operation builder that tries twice on an error.
[^r-first-report-replug]: Measured on a unit. A Harmony 300 on 1.4.0, skin 79: in three learns over the file protocol, each begun after the remote was unplugged and plugged in again, the first two as recalled afterwards and the third with the replug a recorded step of its own, 23.8 seconds long, whose instruction was to count to ten off the cable, the learn's journal recorded the opening ping answered at the first try. The first two learns opened 2 and 9 seconds after their runs began, the third about 4 seconds after the replug step ended.
[^r-first-report-same-connection]: Measured on a unit. A Harmony 650 on 0.2, after a 6 second drain of nothing, and a Harmony 665 on 0.5, each met the version request and its resend with three polls of 2000 ms of silence each; a new connection to the remote, opened between 17 and 42 seconds after the first request, was answered at once.
[^r-same-connection-polled]: Read in the firmware. The Harmony 650's 0.2 application image loaded at `0x9000`: the USB start at `0x1548C` calls `0x194E4`, which clears `UCON` and the device state at `0x746`; the USB task at `0x155F2`, called from the main loop at `0x14FD0`, `0x14FE6` and `0x14FFE` and from the learn loop at `0x15112` and `0x15132`, switches the module on through `0x194D4` at `0x15622` while port B's bit 1 is high, calls the transaction service at `0x194FC` from `0x15702`, its only direct caller, which hands a finished transaction on any endpoint but 0 to `0x157EA` at `0x1958C`, the routine that drops a report on endpoint 2 OUT while the flag is clear, and then reaches the hand back at `0x15730` in the same pass. The 665's 0.5: the USB start at `0x16BB4` calls `0x1AAAA`, which clears `UCON`, and the transaction service at `0x1AAC2` is called only from the USB task at `0x16E2A`, ahead of the hand back at `0x16E58`. The Harmony 350's 1.4.0: the USB start at `0x1631E` calls `0x1A276`, which clears `UCON`, and the finished transaction routine at `0x1667A` is called only from `0x1A31E`, in the service whose only direct caller is `0x16592`, ahead of the hand back at `0x165C0`.
[^r-version-repeat-650]: Measured on a unit. A Harmony 650 on 0.2, skin 72, read with the bare version request alone from the moment it was listed on the cable, five runs: ten requests 2 seconds apart on each of two connections, first request silent and the other 19 answered; two on each of two connections 6 seconds apart with the first held back 6 seconds, all answered; three 1 second apart on one connection, after each of two more replugs, all answered; and after the batteries were taken out and put back, five 2 seconds apart on each of two connections, first request silent and the other 9 answered. Every answer came 13 to 21 milliseconds after its request.
[^x-hidapi-mac]: Stated by a third party. [hidapi's macOS backend, `mac/hid.c`, version 0.15.0, the one node-hid 3.4.0 carries](https://github.com/libusb/hidapi/blob/hidapi-0.15.0/mac/hid.c): the input report callback queues every report delivered to an open device, dropping the oldest past about thirty, whether or not a read is waiting; a read that times out returns nothing and changes nothing; opening a device creates and opens the system's handle and registers the callbacks, and sends no report and no request.
