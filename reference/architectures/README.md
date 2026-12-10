# Architectures

A Harmony's **architecture** is the platform under the model: the processor, the way its memory is laid
out and the firmware family that runs on it. Several models can share one, and a configuration built for
one architecture means nothing to another. Logitech's own software numbers them, and the folders here are
named for the models a reader holds rather than for the number.

| folder | architecture |
|---|---|
| [harmony-880-885](harmony-880-885/README.md) | 8 |
| [harmony-5xx](harmony-5xx/README.md) | 9 |
| [harmony-890-895](harmony-890-895/README.md) | 10 |
| [harmony-one](harmony-one/README.md) | 12 |
| [harmony-600-650-700](harmony-600-650-700/README.md) | 14 |
| [harmony-300-350](harmony-300-350/README.md) | 16 |
| [harmony-touch](harmony-touch/README.md) | 17 by the Harmony Touch's own report, 18 by Logitech's templates |

Each folder's README says which models it covers and what is known on which of them.

## Which models sit on which architecture

Logitech numbered its platforms and [concordance](https://github.com/jaymzh/concordance), the open source
configuration tool, keeps a table of them. Where that table names a family rather than a model, the model is
marked presumed below: it shares a number range with the family, which is suggestive and not a measurement.

| architecture | models | how it is known |
|---|---|---|
| 2 | Harmony 745 | concordance's table |
| 3 | Harmony 748, 768 | concordance's table, and Logitech's client names an architecture for both skins |
| 7 | Harmony 610, 620, 628, 655, 659, 660, 670, 675, 676, 680, 688 | concordance's table, and Logitech's client for six of their skins and for the 620 and 670 |
| 8 | Harmony 720, 785, 880, 882, 885, [harmony-880-885](harmony-880-885/README.md) | configurations and firmware images |
| 9 | Harmony 510, 515, 520, 522, 525, 550, 555, and the Harmony for Xbox 360, [harmony-5xx](harmony-5xx/README.md) | a Harmony 525, and a Harmony 515's and 555's identity and firmware build; the rest by concordance's table and Logitech's client |
| 10 | Harmony 890, 895, and presumed 890 Pro, 892, 897, [harmony-890-895](harmony-890-895/README.md) | configurations |
| 12 | Harmony One, [harmony-one](harmony-one/README.md) | the remote and its firmware |
| 14 | Harmony 600, 650, 665, 700, [harmony-600-650-700](harmony-600-650-700/README.md) | the remote, on all four, and Logitech's service places the 665 here too |
| 15 | Harmony 900, 1000, 1000i, 1100, and presumed 1100i | concordance's table |
| 16 | Harmony 300, 350, [harmony-300-350](harmony-300-350/README.md) | the remote, on both |
| 17 or 18 | Harmony Touch, [harmony-touch](harmony-touch/README.md) | the remote reports 17, Logitech's templates say 18 |
| not known | Harmony 810, 820, 850 | concordance does not name them either |

**The Harmony for Xbox 360 is not architecture 15**, though its model range would suggest it: Logitech's
client puts its skin, 36, on the same transport as the Harmony 525's, the command protocol, where
architecture 15 needs a network transport of its own. That transport is shared by architectures 9 and 14,
so the client alone does not say which of the two. The SDK's model table puts it on 9, which no remote and
no specification confirms.

**Do not infer an architecture from a model number.** Logitech's 2025 list of retired remotes holds the
610 to 688, architecture 7, and not the 600, 650 or 665, which are architecture 14 and stayed on Logitech's
later software ([the product line](../logitech/product-line.md)): a 6xx number covers two architectures,
split by platform generation rather than by number. A configuration states its own architecture in its
architecture record, [the header records](../config-format/header-records.md).

## Platforms and product ids

Logitech's software tells remotes apart in two steps. The USB product id names a **platform**, by an
internal codename, several models to a platform; then the skin selects the model within it:

| vendor | product | platform | how a host talks to it |
|---|---|---|---|
| `0x046D` | `0xC110` | Espresso, architecture 8 | the command protocol |
| `0x046D` | `0xC111` | Mocha, architecture 9 | the command protocol |
| `0x046D` | `0xC112` | Cappuccino, architecture 10 | tunnelled |
| `0x046D` | `0xC113` | Sugar | tunnelled |
| `0x046D` | `0xC114` | Whisky | tunnelled |
| `0x046D` | `0xC11F` | Cognac, Hennessy and Vodka, the Harmony 900, 1000 and 1100 | a third transport, a network over USB |
| `0x046D` | `0xC121` | Gin, architecture 12, the Harmony One | the command protocol |
| `0x046D` | `0xC122` | Molson, architecture 14, the Harmony 600, 650, 665 and 700 | the command protocol |
| `0x0400` | `0xC359` | the older 6xx and 7xx remotes | not known |

The product id to platform map is Logitech's client's. **The platform to architecture map does not
rest on the client**: Logitech's firmware packages carry a list of architectures they refuse, each named in
a comment, and those comments name 8 Espresso, 9 Mocha, 10 Cappuccino, 11 Cognac, 12 Gin and 14 Molson.
They name Cognac architecture 11 where concordance puts the Harmony 900, 1000 and 1100 on 15.
The last row does not enumerate under Logitech's vendor id at all, so a search for `0x046D` never finds one
of those remotes.

**One product id is several models**: `0xC122` is the Harmony 600, 650, 665 and 700, which report the same
id and differ in their skin. So a model is named by its skin and never by its product id.

**A platform group is a transport and not an architecture.** The client's list of skins per platform puts
the Harmony 600, 650 and 700 (skins 71, 72 and 66, architecture 14) in Mocha beside the Harmony 525
(skin 22, architecture 9), because what a platform decides is which driver speaks to the remote, and those
two architectures share one:

| platform | skins | models |
|---|---|---|
| Espresso | 15, 17, 39, 44, 45 | 880, 885, 880 Pro, 720, 785 |
| Mocha | 18, 22, 36, 41, 48, 65, 67, 68, and 66, 71, 72 | 520, 525, Xbox 360, 550, 555, 610, 515, 510, and the Harmony 700, 600 and 650 |
| Cappuccino | 19, 23, 40 | 890, 895, 890 Pro |
| Whisky | 20, 24 | the RF Wireless Extender, two regional skins |
| Sugar | 21, 25 | 892, 897 |
| Cognac | 49, 52, 53, 55, 56, 57, 60, 61, 62, 63, 64 | the Harmony 1000 family, the 900 and the 1100 |
| Gin | 54 | the Harmony One, and nothing else |

The older 6xx and 7xx models are in no group, because the client matches them by product id and their
platform carries no skin list. Skin 46 is in two groups, Espresso and Mocha, alone of all the
placed skins, and nothing explains it; the client cannot notice, since both groups use the same
driver. And the client marks skins 52 and 56, the Australian Harmony 1000 and 1000 Pro, as having no
Z-Wave module, so that module is a per market option on one platform.

## Three ways a host talks to a remote

How a host reaches a remote is a different question from its architecture, and for whether a model can
be read at all it decides more. Concordance sorts its remotes into three families by which operations each
implements:

| family | models | how a configuration is read | what else is reachable |
|---|---|---|---|
| flash addressed | architectures 2 to 14 | a flash read at an address | firmware, memory, the whole address space |
| network | architecture 15: the 900, 1000, 1000i, 1100, 1100i | a network interface over USB, not plain HID | not read here |
| file based | the 200, 300, 350, Link, Hub, Touch, Ultimate, and presumably the 950 | a **named file**: `/cfg/usercfg` on the Harmony 300 and 350; a Harmony Touch has no such file | nothing by address |

**Within the flash addressed family, two transports.** The Harmony 890 and its platform siblings carry a
datagram protocol tunnelled over the USB channel, with named services on top, where the 880, 525, One and
600 family take command reports directly, as Logitech's client states. Concordance and Logitech's client
agree on that boundary by routes with nothing in common.

**A file based remote has no address space.** Its remotes are plain HID with 64 byte reports in the same
product range, and concordance's read for them ignores its address argument and refuses every memory,
erase and firmware call. What they offer is a configuration, ending in the `PTYY` marker of the same
container format.

## Two ways to run a program

This is the difference between the Harmony One and the Harmony 600, 650, 665 and 700 that everything else
follows from, and it is stated for those two architectures only.

**On the Harmony One the processor runs the program out of the flash chip it is stored in.** The
application sits in external parallel NOR at `0x020000`, and the processor executes it in place from
there. That needs a PIC18 J-series part with an external memory bus, running in extended microcontroller
mode: addresses below `0x020000` resolve to the processor's own 128 KiB of flash, and addresses at
`0x020000` and above go out onto the bus.

**On the Harmony 600, 650, 665 and 700 it cannot.** Their part, a `PIC18F67J50`, has 64 pins and no
external memory bus, so the application stored in external SPI flash at `0x000000` is copied by the
bootloader into internal flash at `0x009000` and runs there. The external flash is storage only: the update
copy of the firmware, the safe mode configuration and the user configuration.

The Harmony 525's arrangement is a third one, an application in internal flash with stored copies on a
serial chip, [harmony-5xx](harmony-5xx/README.md).

## The firmware area, the other way up

Both architectures reserve a 128 KiB area for the firmware in external flash, and they place it the other
way up: the Harmony One puts it at `0x020000` with the safe mode configuration below it, and the Harmony
600, 650, 665 and 700 put it at `0x000000` with the safe mode configuration above it.

| | Harmony One | Harmony 600, 650, 665 and 700 |
|---|---|---|
| processor | `PIC18F87J50`, inferred | `PIC18F67J50` |
| external flash | 4 MiB parallel NOR | 2 MiB SPI |
| application stored at | external `0x020000` | external `0x000000` |
| application runs from | external `0x020000`, in place | internal `0x9000`, copied |
| safe mode configuration | external `0x002000`, below the firmware | external `0x020000`, above it |
| safe mode code | internal `0xFE` `+0x1000` | internal `0xFE` `+0x1000` |
| user configuration | external `0x040000` to `0x400000` | external `0x030000` to `0x200000` |
| internal program memory holds | the bootloader, safe mode, a programmable logic image and the external flash programmer | the bootloader, safe mode and the application |
| container format | `0x1600`, 22 pointer slots | `0x1400`, 20 pointer slots |

**The user configuration region does not end in the same place on both.** On the Harmony One it runs to
`0x400000`, the end of its 4 MiB part. On the Harmony 600, 650, 665 and 700 the firmware refuses every
flash address at or above `0x200000`, and four independent routes agree on a 2 MiB part.

## The top of program memory

The two parts above lay out the last words of their program memory the same way, as the linker script
for each states:

| program address | contents |
|---|---|
| `0x00000` to `0x1FFF7` | program memory |
| `0x1FFF8` to `0x1FFFD` | the **configuration words**: oscillator, watchdog, code protection and the rest |
| `0x1FFFE` to `0x1FFFF` | neither |
| `0x3FFFFE` | the device id |

The configuration words are read as the six byte run at internal `0xFF` `+0xFFF8`, on a Harmony One and on
a Harmony 600. The Harmony 525's part is a different one, a `PIC18F4550` with 32 KiB of program
flash, and this table is not about it.

## The register map

A processor's peripherals are reached through special function registers at fixed data addresses, and the two
parts above have a map of their own, not the generic PIC18 one a disassembler assumes:

* **The capture, compare and analogue block sits elsewhere**: `CCP1CON` is `0xFBB` and `WDTCON` `0xFC0`, so
  eight of the 93 register names these images use differ from the generic map.
* **The USB registers occupy `0xF4C` to `0xF65`**, where a classic part has its parallel port and its capture
  registers; `UCON` is `0xF65`.
* **The 80 pin part adds six registers and no others**, its extra ports' `PORTH`, `PORTJ`, `LATH`, `LATJ`,
  `TRISH` and `TRISJ`.
* **`WDTCON` bit 4, `ADSHR`, swaps a second register in at ten shared addresses**, so one address is `ADCON1`
  or `ANCON0` depending on a bit set a few instructions earlier. The Harmony 700's 2.8 port initialisation writes
  both of a pair, once on each side of the bit, which confirms the mechanism and two of the pairs from the image
  alone; the other eight pairs are unexercised by anything read.

The Harmony 525's `PIC18F4550` has the classic map, and it disagrees with this one about 65 of 139 shared
addresses.

## What no read can show

**The device id.** A PIC18 keeps it at `0x3FFFFE`, and a host can read only the two internal pages of 64
KiB each, so it is out of reach on both architectures and the Harmony One's part number stays inferred
rather than measured. The configuration words sitting where they do is consistent with a 128 KiB
part and is not a confirmation, since every sibling with that flash size would agree.

## Not known

* Which architecture the Harmony 810, 820 and 850 sit on.
* Whether the Harmony for Xbox 360 is architecture 9 or 14.
* Which architecture number the Harmony 900, 1000 and 1100 report: 11, as Logitech's firmware packages name
  Cognac, or 15, as concordance has it.
