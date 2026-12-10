# Harmony Touch: USB

The Touch speaks the **file protocol**, not the command protocol of the Harmony One, 525, 600, 650 and 700:
a host opens a named path, reads through a handle and closes it, by Logitech's client. The protocol is
[the file protocol](../../usb-protocol/file-protocol.md), from Logitech's own specification, and what this
generation does with it, its write check and its provisioning, is
[the platform's usb.md](../../architectures/harmony-touch/usb.md). The Harmony 300 and 350 speak the same
family's protocol, [their architecture's usb.md](../../architectures/harmony-300-350/usb.md), which is where
the transport's rails are described.

## Identity on the bus

<!-- generated:usb-identity -->
| field | value | from |
|---|---|---|
| USB product id | 0xC12B, file based | `FILE_BASED_PRODUCTS` in `packages/usb/src/transport.ts`, and the model's row in `REMOTES` |
| flash addresses and escape sub commands | none: a file based remote is read by file name, and `openHarmony` refuses it | `isFileBasedRemote` in `packages/usb/src/transport.ts` |

Generated from `packages/usb` and `REMOTES` in `packages/silhouettes/bin/remotes.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

The product id comes from `FILE_BASED_PRODUCTS` in `packages/usb/src/transport.ts`, which lists it as
"Harmony Touch, and the Harmony Ultimate", and the command protocol's profiles hold no entry for it.

| field | value |
|---|---|
| vendor and product id | `046D:C12B`, which `FILE_BASED_PRODUCTS` also names for the Harmony Ultimate |
| `bcdDevice` | `0x1099`, skin 99 |
| product string | `Logitech Harmony Remote`, with no firmware version in it, where a Harmony 350 states `Harmony Remote 0-1.4.0` |
| `/sys/sysinfo` | `arch 0x11`, 17; `skin 0x63`, 99; `fw_ver 4.15.330`; `fw_type 0x00`; `link_packet_length 64`; and a serial, among fourteen fields. The identifying values never appear here |

## Telling one Touch from another

A Touch has no identity block to read: it refuses `/sys/guid` at open. **What tells one unit from
another on the cable is the identity file's `serial_number`**, which the remote's native program copies at
start out of the unit's manufacturing record, the `unitid` key of its `mfg` partition, at most 63
characters. When the partition is missing, or its record holds no `unitid`, the program
states the empty string instead, which is then the same on every such unit, so an empty serial identifies
nothing. The record is written at manufacture, and nothing on the image makes one.

## The protocol, as far as it was used

The packet, how a request and a reply encode their parameters, what a refusal looks like and why one
malformed packet silences a session are [the file protocol](../../usb-protocol/file-protocol.md#the-packet),
measured there on a Touch. What is this model's own:

* **The SDK sends the Touch five commands**: a bare ping, open, read and close, to read its identity
  file, and the write, `0x03`, only into `/sys/hlapi` through the request rail below, one request
  line a session, byte for byte as Logitech's client wrote the same request in the recorded
  syncs.
* **In every recorded sync, Logitech's client worked through one file, `/sys/hlapi`, and sent no request and
  response command `0x08`**; in the two syncs down it also tried to write `/sys/time`, and the remote refused
  that write both times. Changes made on the remote travel up through the
  same file: a change of settings went up as a `put` of the whole settings document. What the exchanges carry is [the platform's usb.md](../../architectures/harmony-touch/usb.md#provisioning-instead-of-a-compile).
* Through the charging dock the remote is not detected by a computer; only a direct cable is, by Logitech's
  manual.
* **An answer's data packets are numbered upwards across the session**, so a long one carries a packet numbered
  `0xFE`, the byte that ends a read, with data in it, and a read ends on that byte only once the size the open
  stated has arrived, [the file protocol](../../usb-protocol/file-protocol.md#reading-a-file).

## Paths

Nineteen paths were probed and eight open, with the sizes in [memory.md](memory.md). **On this
protocol a path can be an action**: `/sys/factoryreset` and `/sys/reboot` both open for reading, so a mode of
`R` says what a handle will be used for and nothing about what the path does. Read in the remote's
native program, both act on a write and run nothing when opened, [the names](../../architectures/harmony-touch/api/names.md#the-names-that-act-on-a-write-and-on-an-open);
what any other path does is known only where its handler has been read. That is why `INERT_PATHS` is an
allow list of paths rather than a check on the mode.

**The configuration is not one of them.** `/cfg/usercfg`, the Harmony 300 and 350's configuration path, does
not exist on a Touch, nor do five other spellings, and Logitech's own template carries the read of a
user configuration commented out.

## What this library does with a Touch

What the SDK sends a Touch, and what the remote answers:

* **`openHarmony` refuses it**, by product id, and the SDK's listing of attached remotes names it separately.
* **`openFileBasedRemote` opens it read only**: a bare ping, an open for reading, a read and a close, and only
  for the paths on `INERT_PATHS`. Two of those twelve answer on a Touch, `/sys/sysinfo` and `/rf/deviceinfo`;
  the other ten are refused at open.
* **One name of the Touch's own beside them, its power source, `/tde/powerstate`**, is opened for reading on the
  Touch's product id alone and never for writing, `readTouchPowerSource`. Its open for reading reads the power
  controller's file and writes nothing to it, [the names](../../architectures/harmony-touch/api/names.md#tdepowerstate-the-power-source-a-plain-read).
  The SDK reads it before a sync and refuses unless the remote is on `usb`, the one source its screens take part
  in a sync on. A Touch on `usb` answers that name and a line feed, four bytes.
* **Any other path is refused unless an experiment switch of its own is on**, because a path can be an action,
  and eight are never opened whatever the switches: the four names that act on a write, the two that act on an open and the two that take firmware,
  [the names](../../architectures/harmony-touch/api/names.md#the-names-that-act-on-a-write-and-on-an-open).
* **Requests to its software go through a rail of their own**, which writes request lines into `/sys/hlapi` and
  opens nothing else for writing, for the one unit it is meant for, told apart by its serial as above. It
  carries two reads, the provisioning information and `getconfighash`, and the four requests of a sync,
  [answering a sync](../../architectures/harmony-touch/answering-a-sync.md#which-request-names-act); behind a
  switch of its own, three recovery requests, the abort of a sync, the delete of every stored document and the
  restart, [recovery](../../architectures/harmony-touch/firmware.md#recovery); and the read back of one stored
  document, a resource put in one form that names the document and carries none,
  [proxy](../../architectures/harmony-touch/api/proxy.md#can-a-stored-document-be-read-back). The transport
  refuses every other request name off the bytes of the line it is about to send.
* **No configuration is written as a file**: the file write path is the Harmony 300 and 350's, and it refuses a
  remote whose identity file states any architecture but 16, which a Touch's does not; no request and response
  command is implemented.

## Learning a code

**The SDK's sender follows Logitech's client**, on build 4.15.330, for the unit record the caller names, behind
the learn switches. A learn is the file `/ir/ir_cap` opened for reading, read, ended by a device control and
closed, the capture coming back as the command protocol's learn reports in the read's data,
[learning a code](../../usb-protocol/file-protocol.md#learning-a-code). MyHarmony drives the Touch with its skin
99 template, the same four requests as the Harmony 300's and 350's, byte for byte: Logitech's software states,
in its driver resources, the learn template of skin 99, model 99, architecture 18, as open `/ir/ir_cap` with `R`,
read, device control `0x06` with `06`, close.

**How their client drives it**, read in Logitech's client, which is what the SDK's learn follows so that the
remote is only put in states their client puts it in:

* **The open** is waited for forty seconds and must be answered with the handle and a size of 0.
* **The read** is waited for 10,000,000 milliseconds, so in practice until a code is pointed at the remote or the
  person cancels. It takes eleven packets: the read's own reply first, checked as the reply, then ten learn reports,
  the first one's sequence taken as given, which on a Touch is 0. The client then pauses a second.
* **The device control** is waited for thirty seconds, the client reading until `F0 70`, and the reports that come
  before that answer are part of the code.
* **The close** is waited for thirty seconds.
* **On an answer that fails its check the client sends nothing more.** On a wait that runs out it goes on: the
  learn's own error handler takes the timeout and the rest of the template is sent, the device control and the close
  after a read, the close after a device control; only an open left unanswered sends nothing more, having no handle for
  the rest. A person cancelling ends the request waited for and the rest follows, the close at once when the device
  control is being waited for. Nothing is retried within a learn,
  [learning a code](../../usb-protocol/file-protocol.md#learning-a-code).

What differs from the Harmony 300 and 350 is the reports' numbering: a Touch sends the first as 0, where the two send
it as the read reply's sequence plus one, [the Touch's names](../../architectures/harmony-touch/api/names.md#irir_cap-which-learns-a-code).
The client takes either numbering as given, from the first report, and so does the SDK's reader; held to a
300's numbering a Touch's code is refused, and the other way round.

## Not known

* Whether two units' manufacturing records can hold the same `unitid`.
* What the remote shows during a learn and what else it changes.
* The files `INERT_PATHS` permits and the Touch refuses, beyond their refusal.
* The power source names other than `usb`, read off a remote.
* The provisioning session, which none of the recorded syncs ran.
