# Harmony 600, 650 and 700: memory

These remotes keep what they know in three places. **Inside the processor** are 128 KiB of flash,
in two pages of 64 KiB, holding the program the remote runs and a few small records of its own: its
saved settings, its identity and the processor's own configuration. **On a separate 2 MiB flash chip**
sit the configuration a person builds, the screens the remote falls back on when that configuration is
missing, and a copy of the firmware for an update. And **data memory** holds what changes while the
remote runs: the clock, the state of each device, the current screen. The processor runs its program
from inside; the configuration is read off the chip a few bytes at a time and is never executed.

Where the models differ, each model's own memory page says so: the
[Harmony 600](../../remotes/harmony-600/memory.md), the [Harmony 650](../../remotes/harmony-650/memory.md),
the [Harmony 665](../../remotes/harmony-665/memory.md) and the [Harmony 700](../../remotes/harmony-700/memory.md).
Internal flash is addressed as two pages, `0xFE` for program addresses `0x00000` to `0x0FFFF` and `0xFF` for
`0x10000` to `0x1FFFF`, which is how a USB read names them,
[the command reference](../../usb-protocol/commands.md#addressing-in-short).

## Constants in the code

<!-- generated:memory-constants -->
| what | value | constant |
|---|---|---|
| external flash size | 2048 KiB | `FLASH_TOP_BYTE_BOUND`, `protocol.ts` |
| user configuration starts at | external 0x030000 | `CONFIG_REGION_BASE`, `rails.ts` |
| highest address a write may reach | external 0x200000 | `WRITABLE_CEILING`, `rails.ts` |
| erase block | 64 KiB | `ERASE_BLOCK_SIZE`, `rails.ts` |
| firmware staging region | external 0x000000 to 0x020000 | `STAGING_REGION`, `rails.ts` |
| settings store | internal page `0xFF` `+0xEC00`, two blocks of 1 KiB | `STORE_OFFSET_IN_PAGE` and `STORE_BLOCK_BYTES`, `settings.ts` |

Generated from `packages/usb/src/protocol.ts`, `rails.ts` and `settings.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

The flash size and the ceiling are read in four builds' address classifiers, and the 2 MiB part reports
itself as such. The erase block is read in the same four builds, the SPI opcode `0xD8`, and a 64 KiB erase
leaves the blocks either side of it untouched. **An erase of a configuration write stays inside its block** on
the Harmony 600 and 650 on build 0.2, the Harmony 650 on 0.4, the Harmony 665 on 0.5 and the Harmony 700 on 2.8,
each reporting flash id `15:1C`. On the 700's 2.5, and on a remote reporting another part, such as the `14:1C`
the Harmony 700's 2.8 package names, it is not known.
The configuration base is the same on all four models. The staging region is Logitech's region 2 for skin 66,
and an image has been staged in it and installed on the Harmony 600, 650, 665 and 700.

## External flash, 2 MiB

**2 MiB and not 4**: the firmware refuses every address at or above `0x200000`, and the part
reports itself as EON's 2 MiB part, flash id `15:1C`, on each of the four models.

| address | contents |
|---|---|
| `0x000000` to `0x020000` | the region an install copies the application from, see [firmware.md](firmware.md). **What it holds differs by model**: a stored copy of the application on the 600, nothing but a copy of the identity block's first bytes on the 650 and on the Harmony 665 as they come, an image staged for an update on the 700 |
| `0x020000` | the **safe mode configuration**, 7115 bytes to `0x021BCB`, container format 1.4 with 20 pointer slots. It is the **status screen library**: no devices, no activities, 35 status screens, linked for this address, its end marker at `0x021BC7`. Its section table is byte identical on the 600, 650 and 700, and on a Harmony 665, whose library states its own skin, 75 |
| `0x030000` to `0x200000` | the **user configuration**, 1856 KiB of room |
| `0x0E0000` to `0x100000` | declared as the log area by every safe mode configuration of the 600, 650 and 700, and the region Logitech's client names for a user log, 128 KiB |
| `0x1E0000` to `0x200000` | declared as the log area by the user configurations instead: the same 128 KiB at the top of the 2 MiB part. Which of the two a remote wants is not known, and nothing on these models is known to write either. Of the firmware read, the Harmony One's and the Harmony 880 and 885's write their declared log area, [state](../../config-format/state.md#base-slot-2-the-log-area) |
| the top of the chip, up to `0x200000` | the **flash journal** that `0x65`, `0x66` and the `0xE0` band of `0x0F` append to, [actions](../../config-format/actions.md). The firmware computes the region from the chip size and the configuration's own end, not from either declared log area: at most eight 64 KiB blocks, `0x180000` to `0x200000` when the configuration ends more than 512 KiB below the top. On a Harmony 600 as found, everything from just past the configuration's end to the chip's last sixteen bytes was erased, so nothing had been appended |

## Internal flash, two pages of 64 KiB

| page and offset | contents |
|---|---|
| `0xFE` `+0x0000` | the **bootloader**, 4 KiB, with the reset vector at zero. At every start it scans the keypad and compares two key codes, `0x14` and `0x2C`, then checks that an image header is present at `+0x1000` before entering it; it never starts the application, [safe mode](firmware.md#what-runs-at-power-on). It also carries a USB flash programmer of twelve commands with an erase bound of `0x001000`. It differs between the 600 and the 650 and between either and the 700 from `+0x054A` on; the 665's is the 600's but for its version byte at `+0x0017`, which equals the safe mode image's version on all four |
| `0xFE` `+0x1000` | the **safe mode image**, up to `+0x9000`: 0.2 on the 600 and 650, 24320 bytes, 0.5 on the 665, 26688, and 2.3 on the 700, 29888. It decides at every start whether to install, stay or enter the application, [safe mode](firmware.md#what-runs-at-power-on) |
| `0xFE` `+0x9000` | the **application**, entered through its own header, running on into page `0xFF`. Its length differs by build; an install copies at most up to `0xFF` `+0xEC00`, [firmware.md](firmware.md) |
| `0xFF` `+0xEC00` | the **settings store**, two blocks of 1 KiB, below |
| `0xFF` `+0xF400` to `+0xF800` | the **identity block** and the records after it, below |
| `0xFF` `+0xFFF8` | the processor's **configuration words**, six bytes, program `0x1FFF8` to `0x1FFFD` |

On the Harmony 600 everything else in both pages is erased; the other models' pages are on their
own memory pages.

### The settings store

Two 1 KiB blocks at `0xFF` `+0xEC00` and `+0xF000`, used one at a time. Each opens with a four byte
header, `fc ff 00 00`, and then holds two byte records, a setting and its value, appended in order; the
latest record for a setting wins.

* **The saved delays are two tables of four byte slots**, power on delays and then inter device delays,
  each slot four settings, a big endian key naming a device and a big endian value: six slots a table on
  the 0.2 builds, settings `0x00` to `0x17` and `0x18` to `0x2F`, and eight on 0.4, 0.5 and 2.8, `0x00` to
  `0x1F` and `0x20` to `0x3F`. So a reader of the slots takes the tables of the build the
  remote runs; on a build whose bounds are not read, the Harmony 700's 2.5 among them, the tables' shape is not
  known. At start the firmware copies a saved value over the
  configuration's own, so a delay saved on the remote wins over the file. A save writes into the
  slot whose key matches, else the first free one, and writes nothing where the table has none
  free.
* **Setting `0x80`'s bit 0 decides whether the configuration's checksum is checked at start.** It is
  copied at start to `0x744` on the 0.2 builds and `0x3A9` on the 700's 2.8. Its other bits are
  not read.
* **An erase at exactly `0x030000` after a cache drop** may update setting `0x80`, clearing its bit 0;
  where that bit is already clear it writes nothing.

A host reads and writes the store with a version request carrying a payload, [usb.md](usb.md). The store's manager,
the append, the copy to the other block, the erase and the format, is the same on the 0.2, 0.4, 0.5 and 2.8
builds, its data moved and its blocks at the same two addresses.

### The identity block and the records after it

**The identity block** is a 64 byte slot at `0xFF` `+0xF400`, four 16 byte fields. The first is the
field named the serial, and it holds the filler byte `0xEE` on every remote read, so it identifies
nothing. The second and third are the two GUIDs that do identify a remote, which Logitech's service
takes as its serial. The fourth is erased on the Harmony 600. A tool that prints the
remote's "three GUIDs" is counting the `0xEE` field as one of them, in order at `+0x00`, `+0x10` and
`+0x20`.

**Above it Logitech's client names ten records of 64 bytes**, from `0x01F400` to `0x01F680`, and a
1024 byte block at `0x01F800`; the first address is also the start of a 1024 byte block of system
parameters, so the records are subdivisions of one block.

| address | the client's name for it | what is there |
|---|---|---|
| `0x01F400` | the unit's serial identifier | the identity block above |
| `0x01F440` | key timing | erased |
| `0x01F480` | infrared capture silence timing | erased |
| `0x01F4C0` | unit settings | erased |
| `0x01F500` | keypad settings | erased |
| `0x01F540` | display settings | erased |
| `0x01F580` | battery calibration | two words, high byte first, which turn the converter's reading into millivolts, [the battery](firmware.md#the-battery); the first is 4 on every remote read and the second differs between remotes: the four bytes read `00 04 05 E2` on a 600 and on a 650, `00 04 1E 1E` on a 665 and `00 04 55 98` on a 700 |
| `0x01F5C0` | power settings | erased on the Harmony 600; one byte on the Harmony One's equivalent |
| `0x01F600` | other settings | erased |
| `0x01F640` | a manufacturing identifier | a few bytes |
| `0x01F680` to `0x01F800` | nothing | see the model pages |
| `0x01F800` | test flags, 1024 bytes | erased |

The names are Logitech's client's and the contents are read off remotes. **Six of the seven records the
client calls settings are erased** on a Harmony 600 and on two Harmony Ones, so a remote has no per unit
setting that its configuration does not carry. The seventh holds one byte on the Harmony One and nothing on
the Harmony 600.

One word in the unnamed stretch is read in the firmware: a state of the version request family, `0xBD`,
reads the program word at `0x01F6C0` and, when its bit 0 is set, programs `0xFFFE` there, so the word
is a flag cleared once.

## Data memory

The addresses differ between builds, so they are given per build and not per architecture. On every
build read, the first seven state variables are the clock and are live while the remote is on the
cable.

### Build 0.2, the Harmony 600 and 650

The 600's and the 650's 0.2 builds are one program with its code moved, and the addresses come
from the 0.2 image, which the two share for these routines. The values were read over USB, `READ_MISC`
selector 7, on a 650, and the state variables on a 600 as well.

| data | what |
|---|---|
| `0xE10` | the **state variables**: one byte each below `narrow`, two above, in a 192 byte allocation, so variable `n` is at `0xE10 + n` while `n` is narrow. The clock is the first seven |
| `0xE22` to `0xECF` | what the reload checksum covers, an XOR seeded `0xA5` |
| `0xED2` | that checksum, restamped by every store. At start, once a container validated, a match skips the reload in the code; across a restart of a Harmony 650 on 0.2 it did not |
| `0xED4`, `0xED6`, `0xEE1`, `0xEE2`, `0xEE4`, `0xEE5` | among the working bytes of the two setters at `0x16360` and `0x163AA`, which store a variable and, unless a flag at `0xED8` or `0xEDC` is set, run the transitions; shared with the seeder and others. `0xEE1` is the index the store was handed, for a narrow variable |
| `0xEDC` to `0xEDF` | the second setter's arguments, written only where it is called |
| `0xE00` to `0xEFF` | the whole bank: across one bare restart at rest only the clock's seconds, minutes and hours and the six working bytes above changed |
| `0x500` to `0x5FF` | the infrared sender's ring, with its indices at `0x75E` to `0x760`; kept across a bare restart |
| `0x06F` | the counter of time since the configuration was built |
| `0x0A8`, `0x0AD` | the current mode and the mode switch's argument |
| `0x3DA` | the infrared toggle word |
| `0x384` | the panel's first identity byte |
| `0x686`, `0x687` | the flash id, `0x15` and `0x1C` |
| `0x68B` | bit 4 chooses where a configuration read goes, the configuration at `0x030000` when set and the status screen library at `0x020000` when clear; bit 2 is the configuration's verdict and bit 1 the safe mode configuration's |
| `0x725` | the flag the cache drop sets and the next erase consumes |
| `0x744` | bit 0 gates the trailer checksum, loaded at start from setting `0x80` |
| `0xD2A`, `0xD2F` to `0xD32` | the light level in force, and the configuration's four light levels of parameter group 3 |

### Build 0.4, the Harmony 650's update package, and 0.5, the Harmony 665's

Their few data memory addresses read are those of the cache drop, of the state variable seeder and of
the clock. **The state variables are at `0x900 + n`**, as on 2.8, where the store at `0x17BBA`
puts a variable and the tick at `0x14832` adds the time elapsed to the clock's second, the same instructions on
both builds.

### Build 2.8, the Harmony 700

Its addresses differ from the 0.2 builds' throughout: the state variables are at `0x900 + n`, and the
rest is on [the Harmony 700's memory page](../../remotes/harmony-700/memory.md).

## Not known

* What setting `0x80`'s bits other than bit 0 mean.
* What the runs between `0x01F680` and `0x01F800` hold, beyond the flag word at `0x01F6C0`.
* Logitech's client reserves 16 KiB at external `0x020000` for the safe mode configuration, of which
  the container uses 7115 bytes; the rest of the 16 KiB has not been read whole on any model.
* Whether anything on this architecture writes either declared log area.

## Where this is in the firmware

* **The delay tables' bounds**: the table picker of the Harmony 600's and 650's 0.2 builds, `0xDDD4`, loads 24 as
  the inter device table's first setting, 20 as the power on table's last slot and 44 as the inter device table's
  last; the Harmony 650's 0.4 at `0x10374`, the Harmony 665's 0.5 at `0x1058A` and the Harmony 700's 2.8 at
  `0x1192C` load 32, 28 and 60, in routines otherwise the same instruction for instruction but for their RAM banks.
  The keyed write, `0xE03A` on 0.2, walks the slots from the table's first to its last for one whose four settings
  are erased and returns without writing when it reaches the end.
* **The bootloaders compared**: internal page `0xFE` below `+0x1000`, read off a Harmony 600, 650, 665 and 700. The
  650's differs from the 600's in 1152 bytes and the 700's in 1550, both from `+0x054A` on but for the reset
  vector's target and, on the 700, the version byte; the 665's differs from the 600's at `+0x0017` alone, `0x05`
  against `0x02`. The bootloader's power on path, `+0x0700` on every page, enters only `0x100A`, the safe mode
  image.
