# Harmony Touch

An activity based infrared universal remote with a touch screen in the upper half of the face, a keypad
below it, a rechargeable lithium ion cell and a charging dock, by Logitech's manual. It belongs to Logitech's
later generation: its firmware is a Linux image, it is programmed through MyHarmony, and it **fetches its
own configuration** through the desktop client rather than having one compiled and written to
it, by Logitech's client.

**The SDK reaches it by three narrow routes and no other.** `openHarmony` refuses it, because it speaks
the file protocol rather than the command protocol. A read only file transport opens two files on it, its
identity and a radio query, and one name of its own, its power source, which the SDK reads before a sync,
refusing unless the remote is on USB power from a computer's port, [usb.md](usb.md#what-this-library-does-with-a-touch);
that name's open is a plain read by its firmware, and a Touch on `usb` answers that name and a line feed.
Requests to its software go through a rail of their own, which answers a sync in place of Logitech's server,
[answering a sync](../../architectures/harmony-touch/answering-a-sync.md). A learn goes through a rail of its
own as well, [usb.md](usb.md#learning-a-code). Its configuration is not reachable as a file, and Logitech's
service does not compile one for it: it is a set of documents a sync delivers,
[the platform's pages](../../architectures/harmony-touch/README.md#the-files). So the facts below are
Logitech's, from the manual, the service and the client, read in its firmware image, or measured on a Touch.

**Its architecture has two numbers for two things.** The remote reports 17 for itself, the number its
software shares with Logitech's hubs, and Logitech's own protocol templates file it under 18, their
family for this generation's remotes; nothing compares the two. This reference takes the remote's number and
states both; the sources and the generation the Touch belongs to are [its platform's
folder](../../architectures/harmony-touch/README.md#which-architecture-number-17-or-18).

## Skins

<!-- generated:skins -->
| skin | model | regional twin | architecture | panel | touch | newest firmware the forum table knows |
|---|---|---|---|---|---|---|
| 99 | no record in models.ts |  | 17, the folder's | no record | no record |  |

Generated from `MODELS_BY_SKIN` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

Skin 99 is the remote's own, from its `/sys/sysinfo` and from its `bcdDevice`, `0x1099`, and it
is Logitech's product table's Harmony Touch, codename Juniper in the client's templates.
`packages/base/src/models.ts` has no record for it, deliberately: a record states what a model's hardware can
do, and nothing has read those fields out of its firmware.

## Key numbers

| | value |
|---|---|
| architecture | **17 by its own report, 18 by Logitech's specification** |
| USB product id | `0xC12B` |
| `bcdDevice` | `0x1099`, BCD of `1000 + 99` |
| product string | `Logitech Harmony Remote`, with no firmware version in it |
| protocol | the file protocol: a path opened, read and closed |
| firmware | 4.15.330, the production image Logitech's update service serves for skin 99, a Linux image shared with five later models |
| screen | an "LCD touch screen", in Logitech's manual, of **240 by 320 pixels**, stated by four programs in the firmware, [display.md](display.md), and the size of every screen capture in the manual |
| keys | 29 on the drawing: **27 keys on the keypad**, each with a bit of the key microcontroller, a Linux key code and a name in the firmware, and **two zones of the touch sensor** above the screen, Home and Favorites, [keys.md](keys.md#the-key-numbers) |
| devices | up to 15, by Logitech's manual and product table |
| favourite channels | up to 50, by Logitech's manual and product table |
| long press | yes: a key with a long press sends it once held about 600 ms, read in the firmware, and a key held about a second sends its long press command, measured with an infrared receiver, [keys.md](keys.md#holding-a-key); Logitech's product records, as the SDK copies them, give skin 99 a long press |
| power | an internal, non replaceable lithium ion cell, charged in a dock, by Logitech's manual; below 3.55 V the remote warns and switches itself off, [display.md](display.md#charging-and-the-battery) |
| clock | the remote keeps the time, set from the computer at every sync, in 12 or 24 hour form, by Logitech's manual; in the two syncs down recorded the remote refused the client's write to its clock file, and the hand over of the remote's changes wrote none, [memory.md](memory.md); a sync sent without the clock write is committed |
| configuration | **not reachable as a file** under any name known here; six JSON documents and, with favourites, their documents and pictures, which the remote asks for in a sync, [answering a sync](../../architectures/harmony-touch/answering-a-sync.md) |

Logitech's manual is [the Harmony Touch user guide](https://www.manualslib.com/manual/641224/Logitech-Harmony-Touch.html).

## The files

| file | what it holds |
|---|---|
| [hardware.md](hardware.md) | the cell and dock, the radio identity, what `/sys/sysinfo` reports about the hardware |
| [keys.md](keys.md) | the drawing, the key numbers, the two touch zones above the screen, the combinations |
| [display.md](display.md) | the touch screen, its settings, gestures, charging and the battery |
| [features.md](features.md) | Logitech's statements: devices, favourites, long press, provisioning instead of a compile; what the remote acts on beyond Logitech's software; what a Touch does with documents not from Logitech; the empty configuration and the firmware's own words for it |
| [behaviour.md](behaviour.md) | device mode, Off, switching activities, commands on the screen, syncing back, a factory reset |
| [memory.md](memory.md) | the paths that open, and where the configuration is kept instead of a file |
| [firmware.md](firmware.md) | the version it reports, its image, the paths that reset and reboot it, a sync stopped halfway |
| [usb.md](usb.md) | product id, telling one unit from another, the file protocol as far as it was used, the two files read and the power source, what happens on the cable, the rails |
| [misc.md](misc.md) | everything else |

## Not known

* A regional twin of skin 99.
* Which architecture number is right, and whether it matters to anything a writer would do.
* Everything about the configuration beyond the documents a sync delivers, which [the platform's
  pages](../../architectures/harmony-touch/README.md) read field by field.
