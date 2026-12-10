# Harmony 350

A remote with **no screen**. A Watch TV key starts its one activity, switching on the devices you watch
television with and off again on a second press. Four device keys each pick one device with a short
press and a second device with a press held for two seconds, so it controls up to eight. Five keys go
straight to favourite channels, a power key switches the device you picked, and the rest is an ordinary
keypad, as Logitech's setup guide describes it.

The Harmony 350 and the Harmony 300 are one remote for configurations: one firmware but for one routine,
one way of talking over USB, one configuration format and one case. What the two share, and the one entry that
lets a Harmony 300 run a Harmony 350's configuration, is stated once in
[the architecture folder](../../architectures/harmony-300-350/README.md), and this folder states what is
the 350's own. Over USB it speaks a file protocol rather than the command protocol of the Harmony One and
the Harmony 600, 650 and 700, so the SDK reads its configuration as a file;
[the architecture's usb.md](../../architectures/harmony-300-350/usb.md) has the protocol.

## Skins

<!-- generated:skins -->
| skin | model | regional twin | architecture | panel | touch | newest firmware the forum table knows |
|---|---|---|---|---|---|---|
| 104 | no record in models.ts |  | 16, the folder's | no record | no record |  |

Generated from `MODELS_BY_SKIN` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

Skin 104 is the Harmony 350, with no regional twin, by Logitech's service. A unit states it twice: in
its USB descriptor, as `bcdDevice` `0x1104`, and in its own `/sys/sysinfo`. It has no record
in `packages/base/src/models.ts`, which
[the architecture's README](../../architectures/harmony-300-350/README.md#skins) explains; it does appear
in `SKINS_WITH_A_LONG_PRESS`, [features.md](features.md).

## Key numbers

The devices, activities, favourites and long press below are what Logitech's manual and service give this model;
the remote also runs them as a configuration binds them, and a Harmony 300 ran the same configuration,
[the family's page](../../architectures/harmony-300-350/README.md#making-a-harmony-300-behave-as-a-harmony-350).

| | value |
|---|---|
| architecture | 16, [the file based family](../../architectures/harmony-300-350/README.md) |
| USB product id | `0xC124`, shared with the Harmony 300 |
| `bcdDevice` | `0x1104` |
| firmware | 1.4, the image Logitech's package carries; the Harmony 300 runs a build of the same program, [the family's firmware.md](../../architectures/harmony-300-350/firmware.md#the-two-models-images-compared) |
| screen | **none**, by Logitech's setup guide |
| keys | 55, counted off the drawing in Logitech's setup guide; a code for 54 of them, read and inferred from configurations, 53 of them heard by pressing the keys with a receiver listening, [keys.md](keys.md#scan-codes) |
| devices | **8**: "Control up to eight devices individually using these four Device buttons, each with a short press or a longer two second press", Logitech's setup guide; 8 by Logitech's service too |
| activities | **1**, Watch TV, by Logitech's setup guide and service |
| favourite channels | **5**, by Logitech's setup guide and service |
| long press | **yes**, on the device keys, by Logitech's setup guide and service |
| power | two AA batteries, by Logitech's setup guide |

Logitech's setup guide is [the Harmony 350 setup guide](https://www.logitech.com/assets/51207/harmony-350-qsg-and-iid.pdf).

## The files

| file | what it holds |
|---|---|
| [keys.md](keys.md) | the keys, their printing, the drawing |
| [display.md](display.md) | none, and the lit device keys |
| [features.md](features.md) | Logitech's statement, devices, the one activity, favourites, delays |
| [behaviour.md](behaviour.md) | what the manual and the configurations say it does |
| [hardware.md](hardware.md) | what is known of the outside; the inside is the architecture's |
| [memory.md](memory.md) | what of the architecture's layout is the 350's own |
| [firmware.md](firmware.md) | the shared 1.4 image, and how Logitech's software fetches it |
| [usb.md](usb.md) | product id, `bcdDevice`, what the remote says about itself |
| [misc.md](misc.md) | everything else |

## Not known

* The scan codes of the two keys a press has not tied to a code, DVR and Live, [keys.md](keys.md#not-known).
