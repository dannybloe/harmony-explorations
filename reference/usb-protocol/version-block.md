# The version block

The first thing a computer asks a Harmony over its cable is what it is. The remote answers with a short
block of bytes: which firmware it runs, its hardware version, which flash chip it carries, its
architecture, whether it is running normally or in safe mode, which model it is (its skin), the platform
it belongs to, and the versions of the other programs it keeps beside the one running. A Harmony One,
600, 650, 665 or 700 answers with twelve bytes and a Harmony 525 with seven. The SDK reads the block with
`readVersion`.

The request is GET_VERSION, [the commands](commands.md). Each model's own reply is on its usb page, for
example [the Harmony One's](../remotes/harmony-one/usb.md).

## The request and the reply

**Request: `0x10`**, with no arguments. On the Harmony 700's 2.8 the parser is inline in the USB callback at
`0x0BDFE` rather than a separate handler, and it sets state 1, whose executor is `0x0C906`:

```
0c908: 4f 0e       MOVLW 0x4f         ; a 16-bit pointer, 0x0D4F
0c90a: dd 6f       MOVWF 0xedd
0c90c: 0d 0e       MOVLW 0x0d
0c90e: de 6f       MOVWF 0xede
0c910: 16 ec a1 f0 CALL 0x1422c       ; fills the block at 0x0D4F
0c91a: 28 0e       MOVLW 0x28         ; the response code
0c922: 6d ec b9 f0 CALL 0x172da       ; append it
0c928: 5b 6b       CLRF 0xd5b         ; then copy 12 bytes from 0x0D4F
0c92a: 0c 0e       MOVLW 0x0c
0c92e: 5b 5d       SUBWF 0xd5b,W
0c930: 10 e2       BC 0x0c952
```

**Reply: `0x28` then 12 bytes**, copied out of a block that `0x1422C` builds. **It is twelve fields**:
`0x1422C` stores through the pointer in `0xEDD` and `0xEDE` at exactly twelve sites, from `0x142C0` to
`0x143AE`, one per field, and the executor's loop copies twelve bytes.

**The reply byte's low nibble counts the fields, and twelve is not universal**:

| remotes | reply byte | fields |
|---|---|---|
| Harmony 525 | `0x27` | 7 |
| Harmony One, 600, 650, 665 and 700 | `0x28` | 12, by the firmware's own two counts above |

concordance, a third party's tool, reads the nibble as a length and branches on it, accepting 5, 7 or 8 and
giving up the architecture and the skin below 6 and the protocol below 7: the nibble counts where it is
small and is a floor at 8, and the firmware settles the real figure at twelve by copying twelve bytes. On
the request side nibble 8 would mean fifteen bytes, so as a length `0x28` does not fit the twelve that
follow; what its low nibble means, if anything, is not known. A host that expects twelve fields refuses a
525's correct answer, so `readVersion` takes any block of seven bytes or more and refuses a shorter one, which
carries neither the architecture nor the skin.

## GET_VERSION's twelve bytes

Every one of the twelve fields has a reading, from the accessors that fill them and from replies of remotes
that differ in every one of the values.

| field | Harmony 600 | Harmony One | reading |
|---|---|---|---|
| 0 | `0x02` | `0x34` | firmware version, as two nibbles: 0.2 and 3.4 |
| 1 | `0x11` | `0x05` | hardware version, as two nibbles: 1.1 and 0.5 |
| 2 | `0x1c` | `0xc8` | the second byte of the flash chip's id, below |
| 3 | `0x15` | `0x1f` | the first byte of the flash chip's id, below |
| 4 | `0xe0` | `0xc0` | **the architecture** in the high nibble, 14 and 12, and the **software type** in the low |
| 5 | `0x47` | `0x36` | the skin, 71 and 54, as a plain byte; `bcdDevice` states the same skin independently |
| 6 | `0x0c` | `0x0c` | a **platform**, not the architecture |
| 7 | `0x02` | `0x34` | the version byte at program `0x000017`, in the boot area |
| 8 | `0x00` | `0x34` | the version of the image at `0xFF` `+0xE000`, from `0x01E007` |
| 9 | `0x00` | `0x16` | the **programmable logic's version**, read from the bus decoder's register at external `0x020024`; 1.6 on a Harmony One, the version its stored image states |
| 10 | `0x02` | `0x34` | the safe mode image's version, from `0x001007` |
| 11 | `0x02` | `0x34` | the running application image's own header version, from `0x009007` |

* **Fields 0 and 1** are packed by `0x14268`, which takes two separately fetched values and packs them
  with `SWAPF`, `ANDLW 0xF0` and `IORWF`.
* **Fields 2 and 3 are the flash chip's own id, and what the two bytes mean differs by architecture**,
  because one part is parallel NOR and the other is serial. On the Harmony 600, 650 and 700 the accessor
  `0x14244` drops the chip select and `0x10974` sends the JEDEC `0x9F`, keeping two of the three bytes:
  field 3 is the **capacity code**, which the firmware compares against `0x13`, `0x14` and `0x15` to choose
  512 KiB, 1 MiB or 2 MiB, and field 2 the **manufacturer**, `0x1C` being EON's. On the Harmony One field 3
  is the manufacturer, `0x1F` being Atmel's, and field 2 the device. So the pair is written field 3 then
  field 2, `15:1C` and `1F:C8`, and neither byte may be read as the same thing on both
  architectures. The Harmony 525 answers `FF:12`. **The Harmony 880 and 885's application
  does not report its part as read**: it reports an Atmel `1F:C0` as `01:49`, keeps `01:49`, and answers
  anything else as `FF:FF`, so the `01:49` a running Harmony 885 gives does not say which part is fitted;
  their bootloader reports the part's own bytes,
  [the platform's memory](../architectures/harmony-880-885/memory.md#the-flash-part).
* **Field 5 is the skin in plain binary**, where `bcdDevice` carries the same skin in BCD on these remotes,
  [the transport](transport.md#bcddevice-carries-the-skin-in-one-of-two-encodings).
* **Fields 8 and 9 version two things only the Harmony One carries**, the flash programmer and the
  programmable logic, and the Harmony 600, 650, 665 and 700 answer zero for both. That zero is a compiled in
  constant on that architecture, two consecutive `CLRF INDF0`, and not an absent image answering, on every build
  these models run. Field 8 is shown by the address its accessor builds.
* **Field 9 is the programmable logic answering, not its stored image.** The Harmony One's accessor is a table
  read at external `0x020024`, where the flash holds the `DEADDEAD` fill; but `0x02002x` is the bus
  decoder's small register file and not flash, and `0x020024` is the byte the bootloader reads and rejects when
  it is `0x00` or `0xFF`, [the platform's memory](../architectures/harmony-one/memory.md).
  The value it gives, `0x16`, is the version byte in the header of the programmable logic image stored at
  internal `0xFF` `+0x0000`, 1.6; and Logitech's client names that image the CPLD image and its version field 9.
  So field 9 is the version the running logic reports, and it equals the stored image's because the logic was
  programmed from it. That the decoder is the programmable logic, rather than a part that copies its version
  there, is an inference, and the agreement is seen on a Harmony One with one image, 1.6.
* **Fields 7, 10 and 11 repeat field 0** because they version things a firmware release stamps together:
  the boot area, the safe mode image and the running application.

**Two fields concordance reports are not in the block**: its firmware type and its `IRL, ORL, FRL` have no
field here. The third component of the hardware version it prints is not in the block at all:
concordance sets it to zero itself.

### The five compiled in fields

Fields 0, 4, 5 and 6 come from five consecutive `RETLW` instructions, in the order field 0, field 4's
low nibble, field 5, field 6, field 4's high nibble, so their values can be read off any image without
running it: at `0x10648` on the Harmony 700 2.8, `0x11964` on the Harmony 600 0.2, `0x138C8` on the Harmony
650 0.4 and `0x24262` on the Harmony One 3.4.

| image | field 0 | field 5 | field 4 high nibble | software type | field 6 |
|---|---|---|---|---|---|
| Harmony 700 2.8 | `0x28` | `0x42`, skin 66 | 14 | 0 | `0x0C` |
| Harmony 600 0.2 | `0x02` | `0x47`, skin 71 | 14 | 0 | `0x0C` |
| Harmony 650 0.4 | `0x04` | `0x48`, skin 72 | 14 | 0 | `0x0C` |
| Harmony One 3.4 | `0x34` | `0x36`, skin 54 | 12 | 0 | `0x0C` |
| Harmony 525 3.0 | `0x30` | `0x16`, skin 22 | 9 | 0 | `0x09` |
| Harmony 880 4.4 | `0x44` | `0x0f`, skin 15 | 8 | 0 | `0x08` |
| Harmony 885 4.4 | `0x44` | `0x11`, skin 17 | 8 | 0 | `0x08` |
| Harmony One safe mode | `0x34` | `0x36`, skin 54 | 12 | 4 | `0x0C` |
| Harmony 600 safe mode | `0x02` | `0x47`, skin 71 | 14 | 4 | `0x0C` |
| Harmony 880 bootloader 4.0 | `0x40` | `0x0f`, skin 15 | 8 | 3 | `0x00` |
| Harmony 885 bootloader 4.0 | `0x40` | `0x11`, skin 17 | 8 | 3 | `0x00` |

**Field 4's high nibble is the architecture and nothing else**: three Harmony 600, 650 and 700 images with
three firmware versions and three skins all report 14, the Harmony One reports 12, the Harmony 525 9, and
the four Harmony 880 and 885 images 8. It matches the architecture each remote's own configuration states,
and that is not a tautology, because the accessor has exactly one caller and the firmware never compares the
constant with the configuration. The packing leaves four bits for it, so it can express fifteen architectures.

**Field 6 is a platform**: `0x0C` on the Harmony One and the Harmony 600, 650 and 700 alike, `0x09` on the
Harmony 525 and `0x08` on the Harmony 880 and 885, the lowest architecture number on each platform. The
Harmony One and the 600, 650 and 700 are one platform under it, which their shared processor family and
container cookies say too. The `bcdDevice` high byte has a similar shape with different values, so
the two are not one variable.

## Software type, and what safe mode changes

**Field 4's low nibble is the software type**, from its own `RETLW` accessor beside the architecture one and
combined by the same `SWAPF`, `ANDLW 0xF0`, `IORWF` shape as fields 0 and 1.
Logitech names the values in the comments of its firmware packages, 0 and 4 being application mode and safe
mode, 1 test mode and 3 boot mode, and its client names all five: 0 application, 1 test, 2 minimal, 3
bootloader, 4 safe mode. So the reply says which of a remote's firmware personalities is answering.
`readVersion` names the software type with those words.

**What safe mode changes in the block is per architecture**, because the remotes enter safe mode
differently:

* **On a Harmony One one byte of twelve changes**: field 4's low nibble goes from 0 to 4, and a Harmony One
  in safe mode answers `34 05 c8 1f c4 36 0c 34 34 16 34 34`. Its safe mode image runs beside the
  application and copies nothing over it, so the flash id, the skin and the platform stay as they
  were.
* **On a Harmony 525 three fields change**, the firmware version, the software type and the platform:
  entering safe mode copies a different image over the application, so a different program, of a
  different generation, is answering, [its usb page](../architectures/harmony-5xx/usb.md).
* **On the Harmony 600, 650, 665 and 700 the firmware version changes with the software type**: a remote in
  safe mode answers software type 4 and **the version of its safe mode image, not of its application**, its
  architecture and skin as before. A Harmony 700 whose application is 2.8 answers 2.3 in safe mode, and a Harmony
  650 whose application is 0.4 answers 0.2; a 600 on 0.2 and a 665 on 0.5 answer their application's number,
  their safe mode images carrying the same one. So a version read in safe mode says nothing about the
  application. The Harmony 600's safe mode image carries the platform `0x0C` like its application.

So a caller learns the state from field 4's low nibble and **must not** read field 6 as saying it. A Harmony 525
in safe mode answers zero in field 6. On the Harmony 880 and 885 a zero is seen only in their two bootloader
images, which are software type 3, and Logitech's classic client treats that bootloader as the platform's safe
mode program, writing it when asked for the safe mode firmware, while the application carries a fallback
configuration of its own, [the platform's firmware](../architectures/harmony-880-885/firmware.md).

## What Logitech's client reads from it

Logitech's client reads GET_VERSION when it identifies a remote and assigns the same six fields this page
reads, in the same order: firmware and hardware version as nibble pairs, then flash device id, then flash
manufacturer id, then architecture in the high nibble and software type in the low, then the
skin. Its naming of fields 2 and 3 is the Harmony One's reading, above. It names nothing past the
skin. Its region numbers place fields 8 and 9 as the versions of the flash programmer and the programmable
logic image, which agrees with the readings above, [the Harmony One's firmware](../architectures/harmony-one/firmware.md).

**One agreement and one contradiction.** The client's file for the Harmony 525's skin declares a flash
device id of `0x12` and a manufacturer of `0xFF`, and its file for the Harmony One declares `0xF9` and
`0x01`. A Harmony 525 reports exactly the first pair, and a Harmony One reports `0xC8` and `0x1F`, not the
second. Either the One shipped with more than one flash part or the file is wrong; either way **a writer takes
the flash id from the remote and never from the client's table**, and the SDK compares a configuration's
declared version against the version block the remote returns rather than against a constant.

## `bcdDevice` and field 5 on the Harmony 650 and 700

The Harmony 700 2.8 image's device descriptor carries `bcdDevice` `0x1066` and the Harmony 650 0.2 build's
`0x1072`, BCD of 1000 plus the skin, where field 5 states the same skins as `0x42` and `0x48` in plain
binary. A Harmony 700 reports `0x1066` on its bus too,
[the platform's usb page](../architectures/harmony-600-650-700/usb.md#identity); what a Harmony 650 reports on its
bus is not known.

## Not known

* What the low nibble of the reply byte `0x28` means, if anything.
* That the bus decoder answering at `0x020024` is the programmable logic itself, and what a Harmony One with
  another logic image answers there.
* What a Harmony 600, 650, 665 or 700 in safe mode answers beyond the software type, the firmware version, the
  architecture and the skin.
* What a Harmony 880 or 885 in its bootloader answers in field 6 on a remote.
* `bcdDevice` as a Harmony 650's bus reports it.

## Where this is in the firmware

* **Field 9 on the Harmony One's 3.4**: the accessor at `0x24290` sets the table pointer to `0x020024`, reads one
  byte and returns it; the external flash at `0x020024` holds `0xDE`, the start of the `DEADDEAD` fill after the
  application's header, while the remote answers `0x16`; the programmable logic image in the processor's page
  `0xFF` opens with its checksum `0xCB09`, its length and the version byte `0x16` at `+0x0007`, the same layout as
  the flash programmer's header at `+0xE000`, whose version byte `0x34` is field 8.
* **Fields 8 and 9 as zero on the Harmony 600, 650, 665 and 700**: the version block's builder stores them as two
  consecutive `CLRF INDF0`, field 9's at `0x13A82` on the Harmony 600's and 650's 0.2, `0x13C4C` on the Harmony
  700's 2.5, `0x14142` on the Harmony 650's 0.4 and the Harmony 665's 0.5 and `0x1438C` on the Harmony 700's 2.8,
  among the eleven stores after field 0's.
