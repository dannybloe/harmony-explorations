# Harmony Touch: the platform

The Harmony Touch belongs to Logitech's last generation of Harmony products. Its firmware is a Linux
system rather than a program for a small microcontroller, it talks to a computer by opening named files
rather than by addressing memory, and it does not take a compiled configuration from the computer: it
fetches its own, through the computer, over the network, by Logitech's service and client. Logitech's package
descriptor for the remotes' firmware image names the skins of the Touch, Ultimate, Ultimate One, Ultimate Home,
Elite and 950; of the files Logitech's service serves, the Touch's and the 950's are byte identical, and the
others have not been compared. Logitech's hubs run a sibling of it, by Logitech's service.

**One model of the generation is read in depth, the Harmony Touch, on one firmware build, 4.15.330**; an
Elite and a Hub are known on the cable for little more than their identity, in their folders below. What this
folder holds is what Logitech states about the generation, what the Touch's firmware image does, read in its
engine and its screens, and what a Touch does on the cable, with Logitech's client and with another host
answering in its place. Where a page says the platform, it means that build as the Touch runs it; the other
models of the generation are not known. The model's own folder, its keys, screen and behaviour, is
[harmony-touch](../../remotes/harmony-touch/README.md); the two models of a Harmony Elite set have theirs,
[harmony-elite](../../remotes/harmony-elite/README.md) and [harmony-hub](../../remotes/harmony-hub/README.md).

## Skins

<!-- generated:skins -->
| skin | model | panel | max devices | favourite channel buttons | newest firmware the forum table knows |
|---|---|---|---|---|---|
| 99 | no record in models.ts | no record | no record | no record |  |
| 106 | no record in models.ts | no record | no record | no record |  |
| 111 | no record in models.ts | no record | no record | no record |  |

Generated from `MODELS_BY_SKIN` and `SKINS_WITHOUT_A_MODEL_RECORD` in `packages/base/src/models.ts`, and the skins the model folders name by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

## Which architecture number, 17 or 18

**The two numbers name different things, and nothing on the remote or in Logitech's clients compares
them.** 17 is the number the remote's firmware reports for itself, and it is the number of the software
the remote shares with Logitech's hubs; 18 is the family Logitech's clients file this generation's remotes
under in their templates. Neither side states the other's number, and nothing checks one against the other,
so there is no disagreement to settle, only two numbers for two things.

| source | number |
|---|---|
| the remote itself, the `arch` field of its `/sys/sysinfo` | **17**, written `0x11` |
| the remote's USB program, which fills that field | 17 when the unit's manufacturing record states no architecture, otherwise the record's |
| the remote's engine, its own system information | 17, a fixed string |
| the hubs' firmware, the same engine built for their processor | 17, the same fixed string |
| concordance, reading the same remote | 17, with protocol 9 |
| Logitech's own protocol templates for skin 99, all 22 of them | **18** |

**No file of either build of the remote's image names an architecture of 18 under the key `arch`, in
hexadecimal.** The image carries a hub's default manufacturing record, at architecture 17 and skin 97, and its
USB program falls back to skin 97, so 17 is not a statement about the Touch's processor or about the Touch:
the same engine, built for an ARM remote and for a MIPS hub, states the same number in both. That the hubs had
the number first is an inference from that record and that fallback, and no file states it. How the field is
filled is [firmware.md](firmware.md#the-architecture-number-the-firmware-reports).

**The concordance row is not a second witness**: [concordance](https://github.com/jaymzh/concordance) parses
the same field of the same identity file, as hexadecimal, and keys its own handling of the remote on 17.

Both readings are right about what they read: the remote states 17 and the templates state 18 for the same
skin. The two sources agree on the Harmony One, 12 and 12, and on the Harmony 350, 16 and 16, so the
Touch's two numbers are not an offset between the two numberings.

**Nothing in Logitech's clients can notice the difference.** The client parses the template's architecture
into its validator and then compares only the model id and the flash ids against the device, and the one
other place it reads the number, the choice of protocol, gives the same answer for 17 and 18. Harmony
Desktop copies the remote's own `arch` into its model of the unit, and no code reads it back by name;
MyHarmony's decompiled source appears to read the same way. This reference uses the remote's number, 17,
because it is read off the hardware, and states both wherever a number is needed.

**Which number a writer would need is not known.** On the remote the value goes only into the identity file,
and the engine's is a fixed string; whether anything else on the remote reads the identity file back is not
known. What the SDK writes to this model is the answers of a sync, through its request rail,
[answering a sync](answering-a-sync.md).

### The two numbers in Logitech's template map

Logitech's templates name a codename per skin, and they place these skins at the two numbers, counted file
by file:

| architecture | skins, with the codename |
|---|---|
| 17 | 82 Olive, 97 Pimento, 100 JuniperRF, 105 NewCastle, 106 Creemore, 108 NewCastleWhite, 113 Pavarotti, 115 Crackerjack, 400 Creemore |
| 18 | 86 Ravenswood, 99 Juniper, 100 JuniperRF, 102 Harmony Ultimate One, 105 NewCastle, 108 NewCastleWhite, 111 Hops, 112 HopsLite, 116 Orville |

**The remotes' firmware is built for skins at 18 and the hubs' for skins at 17.** Every skin the remotes'
firmware package names, 99, 100, 102, 105, 108, 111 and 112, declares 18 for its identity operation; of the
skins the hubs' package names, 97 and 106 declare 17 in every file and 109 has no templates. Skins 97 and 106
are the two hubs, which Harmony Desktop handles by a path of their own, and the update service serves its hub
image under both and its Pro 2400 Hub image under 115. The split by image holds for every skin that has both;
what the numbers mean to Logitech is stated nowhere. Skin 82, Olive, is a rebadge that Logitech's product
table pairs with 83 as a region, so architecture 17 is not the hubs alone.

**Three skins sit at both numbers, 100, 105 and 108**, and in each it is the same four files at 17, the three
Wi-Fi requests and the device information request, with the other nineteen at 18. The device information file
of 105 and 108 is one file, naming skin 82 and the codename Olive, and 100's names the codename Olive too, so
templates were copied between skins; a file that names its skin as these do enforces no model in the client's
check. That the Wi-Fi requests sit at 17 probably fits a hub and its remote sharing a skin; nothing states it.

## The generation, by Logitech's own lists

| | members |
|---|---|
| Logitech's recovery tool | Touch, Ultimate, Ultimate One, Ultimate Home, Elite, 950, Pro, Home Control, Smart Control and Smart Keyboard, and no model of any older platform |
| the remotes' firmware package | the Touch, Ultimate, Ultimate One, Ultimate Home, Elite and 950 by its descriptor; skins 99 and 112 receive byte identical files, and the others have not been compared |
| the hub image | skins 97 and 106, byte identical, a different image from the remotes' |
| the file protocol | 19 of the 23 skins Logitech's client specifies: every one but the Harmony One's, the Harmony 700's, the Harmony 510's and one skin that declares no architecture |
| Logitech's own protocol split | architectures 9, 12 and 14 are "legacy" and take the command protocol; every other number, 17 and 18 among them, takes the file protocol |

**The file protocol is not this generation's alone.** The Harmony 300 and 350, architecture 16, speak it
too, on a microcontroller image rather than Linux; their platform is
[harmony-300-350](../harmony-300-350/README.md).

## A long press arrives with this generation

A long press is a second action on one key, chosen by how long the key is held, and a key with one cannot
also repeat, [how a Harmony works](../../how-a-harmony-works.md). **Logitech's product table declares it
for fifteen skins**, which `SKINS_WITH_A_LONG_PRESS` in `packages/base/src/models.ts` lists: by that list,
the Touch, skin 99, is among them, with the Ultimate, Ultimate One, Ultimate Home, Elite, 950, Pro 2400, Smart
Control, Smart Keyboard, Home Control and Express. Of these only the 950's place is checked against Logitech's
service. The Harmony 350, skin 104, declares it as well and is not of this generation.

On a Touch a key with a long press sends nothing on the press: its long action fires on the first hold report
at least 550 ms after the press, about 600 ms in practice since a held key is reported every 300 ms, and its
short action on release, [activities and buttons](activities-and-buttons.md#holding-a-key-and-the-long-press).
Which keys Logitech's client lets one be given to is not known.

## The files

| file | what it holds |
|---|---|
| [firmware.md](firmware.md) | the images Logitech serves for this generation, what the remotes' image holds, the architecture number it reports, the factory images, and recovery: a configuration that fails to load, a sync that stops halfway, the remote's own factory reset and Logitech's routes |
| [usb.md](usb.md) | the file protocol as this generation speaks it, the `MD5` write check, provisioning instead of a compile, and a sync of Logitech's client both ways |
| [devices-and-infrared.md](devices-and-infrared.md) | the device and protocol lists, how a command becomes infrared on the remote, devices and definitions not from Logitech, identifiers, the catalogue's fields and the person's, and what a writer must carry |
| [activities-and-buttons.md](activities-and-buttons.md) | the activities and button maps: key presses, the long press, the number pad, gestures, sequences, the start and switch order, an activity not from Logitech, taking one out, a whole setup not from Logitech, no activity at all, and the fields nothing reads |
| [favourites-and-settings.md](favourites-and-settings.md) | the Context and Settings documents, the favourite channels and the pictures, field by field, and what the remote does with each when another program composes it |
| [answering-a-sync.md](answering-a-sync.md) | answering a Touch's sync in place of Logitech's server: a sync end to end, what the remote checks of an answer, what an answerer refuses, how a sync aborts and commits, the smallest set of documents and what a commit keeps, entity tags, the direct resource put, and which request names act |
| [api/README.md](api/README.md) | the remote's whole interface as an API: the names its USB program answers and every request its engine registers, each with what it does, its parameters and its answer |
| [remote-and-hub.md](remote-and-hub.md) | how a hub paired remote of this generation, the Elite among them, drives its hub: the numbered radio tunnel, what the remote hands to the hub and what it keeps, taking its setup from the hub, its own screen engine, and the hardware a hub has not |

## The hub

The hub of this generation is a small networked Linux computer rather than a handheld, and runs a sibling of
the remotes' software. Its own image is read for what is the hub's own rather than the generation's,
[the hub](hub/README.md): its Linux system and storage, how it is reached over the home network, the native
program that drives its radios and infrared, how it is provisioned and how a second hand one is re-homed, and
its role as a smart home controller. What one hub stated about itself on the cable is the model's folder,
[the Harmony Hub](../../remotes/harmony-hub/README.md).

### The documents a sync delivers, and where each is described

A Touch's configuration is the documents it asks for in a sync, each JSON, and pictures, each a PNG; the six
configuration documents are asked for in every sync down, the favourites documents and pictures only when the
remote needs them:

| what | what it holds | its page |
|---|---|---|
| `ActivityList` | the activities: their roles, inputs, power orders, start and end steps | [activities and buttons](activities-and-buttons.md) |
| `MapList` | a button map per device and per activity: keys, screen entries, gestures, sequences | [activities and buttons](activities-and-buttons.md) |
| `DeviceList` | the devices: their records, features and commands | [devices and infrared](devices-and-infrared.md) |
| `ProtocolList` | a definition per code family the commands use | [devices and infrared](devices-and-infrared.md) |
| `Context` | the account: its number, language and the address of the user's favourites | [favourites and settings](favourites-and-settings.md#context) |
| `Settings` | the remote's own settings: brightness, timeout, background, clock | [favourites and settings](favourites-and-settings.md#settings) |
| the user's favourites, a device's favourites, the provider's line up | the favourite channels, their numbers and names, and the channels on offer | [favourites and settings](favourites-and-settings.md#favourite-channels) |
| pictures | the user's backgrounds and their small twins, the channel logos | [favourites and settings](favourites-and-settings.md#pictures) |

How each is asked for and answered is [answering a sync](answering-a-sync.md).

There is no memory page: no address a host can name is known on this generation, and what a Touch
answers is a set of paths, [the model's memory page](../../remotes/harmony-touch/memory.md).

## Not known

* Which number Logitech's service files the Touch under; its product capabilities for skin 99 would say.
* Which number a writer would need, and whether anything on the remote reads its identity file back.
* Whether MyHarmony reads the remote's `arch` back anywhere, and whether either client serialises its
  model of the unit somewhere a property is read without its name.
* Whether a Touch's manufacturing record states an architecture at all; its reported value is 17 either way.
* Whether the other members of the generation report 17 through the USB program, where it is each unit's
  record; through the engine, any remote running this image does.
* Which DA850 variant the processor is; the image's layout and the rest of what it says about the
  hardware are [firmware.md](firmware.md#the-remotes-package).
