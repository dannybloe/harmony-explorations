# Harmony 300 and 350: the shared platform

The Harmony 300 and the Harmony 350 are **one remote as far as a configuration is concerned**: the same
firmware but for one routine, the same case, the same way of talking to a computer and the same
configuration file. A configuration written for a Harmony 350, with eight devices, a long press on each device
key and its Watch TV activity, runs on a Harmony 300 once one entry is added to it, [below](#making-a-harmony-300-behave-as-a-harmony-350).
What stays different is what Logitech's service allows each model and what is printed on the keys, [at the
end](#what-still-differs). This folder is the one home for both; each model's own folder holds only its printing, its
keys, its skin and its USB identity.

Logitech's client calls the platform **architecture 16**, and it is the **file based family**: a computer
reads and writes these remotes as named files rather than through the command protocol of the Harmony One
and the Harmony 600, 650 and 700. The SDK never opens either model with `openHarmony`, which refuses the file
based family; a separate path, `openFileBasedRemote`, reads a configuration as a file. The rails are in
[usb.md](usb.md).

| model | folder |
|---|---|
| Harmony 300 | [harmony-300](../../remotes/harmony-300/README.md) |
| Harmony 350 | [harmony-350](../../remotes/harmony-350/README.md) |

Logitech's client places a third skin on this architecture, 103 "Cardu", whose model is not known. The
Harmony 200 is screenless and file based too, product id `0xC125` by concordance, a third party's tool; its
architecture is not known.

## Skins

<!-- generated:skins -->
| skin | model | panel | max devices | favourite channel buttons | newest firmware the forum table knows |
|---|---|---|---|---|---|
| 78 | Harmony 300, no record | no record | no record | no record |  |
| 79 | Harmony 300 EMEA, no record | no record | no record | no record |  |
| 104 | no record in models.ts | no record | no record | no record |  |

Generated from `MODELS_BY_SKIN` and `SKINS_WITHOUT_A_MODEL_RECORD` in `packages/base/src/models.ts`, and the skins the model folders name by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

None of the three skins has a record in `packages/base/src/models.ts`, deliberately: a record states what a
model's hardware can do, and the table carries only models whose capability fields the SDK can stand
behind. Skins 78 and 79 are a regional pair, the Harmony 300 and its European model, by Logitech's service;
104 is the Harmony 350 alone. Logitech's client names 78 "Pepsi" and 104 "Templeton".

## Shared, in one table

| | value |
|---|---|
| architecture | 16, reported by the remote and stated in every configuration's base slot 1; Logitech's client names the same |
| USB product id | `0xC124` for both |
| USB product string | `Harmony Remote 0-1.4.0` |
| firmware | 1.4 on both, and **an application that is one program linked twice**, the same code but for one routine; bootloaders and safe mode images that are different builds, [firmware.md](firmware.md#the-two-models-images-compared) |
| processor | an ordinary PIC18 image; the part is not known |
| circuit board | **one design**: the same silkscreen, `PEPSI PA3`, and the same part number, `210-000767_010`, with the same parts and traces on both by inspection; only the board maker's mark differs. A row of pads at the bottom is labelled `ICD_VPP`, `RB7`, `RB6`, `DGND`, `VDD_3V3`, `VBATT`, `UART1 RXD` and `UART1 TXD`: the processor's in circuit programming connection (reset or programming voltage, data on `RB7`, clock on `RB6`) and a serial port. What the serial port speaks, and whether the pads are wired, is not known |
| internal flash | 128 KiB: bootloader, safe mode, application and records, from the firmware's own file table |
| where the configuration lives | `/cfg/usercfg`, on the external medium at `0x020000`, 256 KiB, [memory.md](memory.md) |
| configuration container | `GSPM`, `LWJL` and `PTYY` with **15 pointer slots**; the header byte `0x0F` is the slot count, not a version |
| screen | **none** |
| power | two AA batteries, by [Logitech's Harmony 350 setup guide](https://www.logitech.com/assets/51207/harmony-350-qsg-and-iid.pdf) |
| face | one moulding, 55 keys, with different printing |
| scan codes | 1 to 56, computed from a grid of fourteen lines of four and bound by the key maps as they are, with an event type in the top two bits, [firmware.md](firmware.md#the-keypad-scan); which key is which code is read and inferred from configurations, and heard for 53 keys of a Harmony 350 and for 49 of a Harmony 300, each of those on the code of the 350 key in the same place, [the Harmony 350's keys](../../remotes/harmony-350/keys.md#scan-codes) and [the Harmony 300's](../../remotes/harmony-300/keys.md#scan-codes) |
| state variables the firmware owns | 0 to 17, as on the Harmony One and the Harmony 600, 650 and 700; its clock runs to the minute and no further, [memory.md](memory.md#the-state-variables) |
| activities | one, Watch TV: Logitech's service allows a screenless model one, [how a Harmony works](../../how-a-harmony-works.md#a-remote-with-no-screen-holds-exactly-one-activity); it is one key's binding in the configuration, and works on both models |
| long press | a held event on every key, which a configuration binds or not; Logitech's service gives it to the 350 only, and a configuration that binds it works on both models, [memory.md](memory.md#a-device-key-and-its-long-press) |
| what the firmware does with the skin | reports it and acts on nothing, [firmware.md](firmware.md#the-skin); read in the Harmony 350's image; the Harmony 300's application shares the routines involved, and differs in its `bcdDevice` word |

## Making a Harmony 300 behave as a Harmony 350

**One entry does it.** Bind firmware event `0xFF` in key map 0, the key table every press falls through to, to a
call of the same action list that event `0x30` runs, the list that ends in the acknowledgement `07 FFFA`. A
configuration Logitech compiled for a Harmony 350 with eight devices, given that entry and nothing else, runs on a
Harmony 300: every one of its eight infrared groups sends, the long presses choose their second devices,
Watch TV starts and stops its activity and the five favourite keys send their channels.
The entry is four bytes in the key map, which grows the file by four, put where the compiler's own hash order puts
it, between the entries for events `0x2D` and `0x30`; every other map, action list and infrared group is
unchanged.

**Every configuration the SDK builds for the family carries the entry**, so a build for either model sends
from all eight groups and the entry itself names neither. The SDK's builders put it into each configuration they
build from nothing, the empty one included, as a call of whatever list the `0x30` entry calls; a configuration with
eight devices built that way binds `0xFF` once, between `0x2D` and `0x30` as above, and differs from Logitech's
compile of the same setup in its key table by that entry alone. What the SDK composes onto one of Logitech's own
compiles keeps that compile's key table, so it carries the entry only if the compile did. **Such a build sends the
same codes from the same keys on a Harmony 300 and a Harmony 350**, the long press devices in groups 4 to 7 and an
activity included, with no hang on either.

**A document for a Harmony 300 builds what the remote can do, the 350's layout**: eight infrared groups whatever the
devices, a long press on each device key and televisions, where Logitech's service gives a 300 four devices and no
long press. The same document built for each model differs only where the European 300's keypad does. Its favourite
channels go on the four keys printed 1 to 4, the third on the key the 350 has as its fifth favourite, since the 350's
third is the 300's Teletext key, and a fifth channel is refused. A television's Home or Internet, which the 350 puts on
its fifth favourite key, is stored with nothing calling it, as Logitech's compiles for a 300 store it. And the skin
differs. Every record, action list, transition, timer and sender is the same. The 300's Teletext key takes a device's
own Teletext, as Logitech's compiles for a 300 bind it on all three of their devices with one.

**Why it is needed.** The two applications are one program but for one routine, [firmware.md](firmware.md#the-two-models-images-compared).
A send from an infrared group above 3 gets a send kind of `0xFF`. The 350's build keeps two bits of it, so every
group raises one of the four events a configuration binds; the 300's build leaves it, so a group above 3 raises
event `0xFF`, which none of the 13 configurations of the family read binds, and the sender waits for ever for the
list that would acknowledge it. Without the entry a Harmony 300 given eight devices sends from groups 0 to 3 and
nothing from group 4, after which the remote ignores most keys and a device key pressed afterwards stays lit until
the batteries come out. With it, none of that happens.

**What then holds on a Harmony 300 on 1.4**:

| | on a Harmony 300 given a Harmony 350's configuration and the entry |
|---|---|
| infrared groups | all eight send: groups 0 to 3 as before and each of 4, 5, 6 and 7, the file 118517 bytes |
| devices | eight, four a short press and four a long press, [which group a device takes](memory.md#which-infrared-group-a-device-takes) |
| long press | each of the four device keys, held, chooses its second device; **the long press of two keys did not always take the first time**, the remote staying in the short press device's mode, and took when repeated. Why is not known; the hold is about a second, [firmware.md](firmware.md#a-held-key) |
| Watch TV | starts its devices in the order the configuration states and stops them again, the power and input codes 0.196, 0.494 and 2.533 seconds apart where a Harmony 350 running the same configuration gives 0.19, 0.50 and 2.54 |
| favourite channels | the five keys of the favourite block send the five channels the configuration binds, in the order of the places, which on the European printing are the keys printed 1, 2, Teletext, 4 and 3 |

**The entry is harmless on a Harmony 350**: a Harmony 350 given the same file sends the same codes as without it,
and keeps working, because its build never raises event `0xFF`, which is read in its image. So one configuration
with the entry runs on both models, and nothing in it names the model.

## What still differs

Each row is described in the model's own folder, which is its home for the printing and the keys; the first
five rows are choices Logitech's service makes per model and not something either remote does.

| | Harmony 300 | Harmony 350 |
|---|---|---|
| devices, Logitech's service | 4 | 8 |
| infrared groups Logitech's compile allocates | 4 | 8 |
| long press, Logitech's service | none declared | declared, on the device keys |
| activities, Logitech's service | no `Activities` capability, only `PartiallySetupActivities` | `Activities`, at most 1 |
| favourite channels, Logitech's service | 5 for skin 78 and 4 for skin 79, the European model | 5 |
| skins | 78, and 79 the European model | 104 |
| `bcdDevice` | `0x1078`, the family's base skin even on a skin 79 unit, [the 300's usb.md](../../remotes/harmony-300/usb.md) | `0x1104`, [the 350's usb.md](../../remotes/harmony-350/usb.md) |
| device keys print | TV, Cable/Sat, DVD, VCR/Aux | TV/Media, Cable/PC, AVR/Game, DVD/Music, or in an earlier printing TV / AVR, Cable/DVD, BD / Media, Game/MP3 |
| how Logitech's compile binds a device key | the press selects the device, no held event | the release selects, the held event selects a second device, [memory.md](memory.md#a-device-key-and-its-long-press) |

The last row is the compile's and not the remote's: either remote runs whichever the configuration binds. The
bootloaders and safe mode images are different builds, [firmware.md](firmware.md#the-two-models-bootloaders-and-safe-mode-images).

## The files

| file | what it holds |
|---|---|
| [memory.md](memory.md) | the file table, the configuration's slot map |
| [firmware.md](firmware.md) | the 1.4 images, the two models' compared, and where they come from |
| [usb.md](usb.md) | the file protocol, what is read, the rails |
| [misc.md](misc.md) | the rest |

## Not known

* The processor part, the external medium's part and size, and the RAM size.
* Skin 103's model, and whether the Harmony 200 is this architecture.
* The scan codes of the keys no press has tied to a code: the Harmony 350's DVR and Live, and on a Harmony 300
  any key of skin 78 and the keys of a skin 79 remote not yet heard.
* Whether the event `0xFF` entry behaves the same on other builds of either model and on every key of the four
  maps above group 3, and whether a long press always takes at the first hold.
