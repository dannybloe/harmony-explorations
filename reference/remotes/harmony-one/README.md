# Harmony One

An activity based infrared universal remote, with a 2.2 inch colour **touch** screen above the keypad, a
rechargeable lithium ion cell and a charging station. Its manual,
[the Harmony One user guide](https://secure.logitech.com/assets/44645/13/harmonyone-user-guide.pdf), is dated
2007. A person picks an activity
such as "Watch TV" on the screen, and the remote switches the right devices on and points the keys at them;
or picks one device and drives that device alone.

It is the only model on its platform, which Logitech's client calls architecture 12 and codename Gin. What
follows from that platform, its memory, firmware and USB commands, is in
[the platform's folder](../../architectures/harmony-one/README.md), and this folder is what a person meets
holding the remote.

It differs from the Harmony 600, 650 and 700 in four ways a person or a programmer notices first: its
screen is touched, so a command on the screen is reached through a map of touch areas rather than through
keys; it **shows a clock**; it clicks before every command touched on the screen; and it runs its program
and its configuration straight out of its flash chip, where those three copy them into the processor first,
[the platform's README](../../architectures/harmony-one/README.md).

## Skins

<!-- generated:skins -->
| skin | model | regional twin | architecture | panel | touch | newest firmware the forum table knows |
|---|---|---|---|---|---|---|
| 54 | Harmony One | Harmony One EMEA | 12 | colour | yes | 3.4.0 |
| 59 | Harmony One EMEA | Harmony One | 12 | colour | yes | 3.4.0 |

Generated from `MODELS_BY_SKIN` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

Skin 54 is what a remote reports, in its version block and in its USB `bcdDevice`, `0x1054`. Skin 59 is
the European model, as Logitech's service names it. **Which skin a configuration carries is per
configuration and not per remote**: in Logitech's compiles read, configurations compiled for the same remote
carry 59 or 54 depending on the compile. Logitech's client does not choose it: it holds no European number
for this model and gives a Harmony One no region at all, [the product line](../../logitech/product-line.md).
The SDK builds a document of either skin as one configuration and states the number the remote reports,
[the SDK guide](../../sdk/guide.md).

## Key numbers

| | value |
|---|---|
| architecture | 12, codename Gin, the only model on it, reported in the version block's field 4; the codename is Logitech's client's |
| USB product id and `bcdDevice` | `0xC121`, its own, and `0x1054`; [usb.md](usb.md) |
| firmware | 3.4, the only version known; [firmware.md](firmware.md) |
| hardware version | 0.5, the version block's field 1 |
| screen | 2.2 inch, colour, capacitive touch, "220 x 176 (QCIF+)" by Logitech's manual; a full screen picture is 176 pixels wide and 220 tall |
| keys | 44 on the drawing, 40 keypad keys and 4 touch keys; [keys.md](keys.md) |
| devices | 16 that send infrared, by its firmware's infrared queue; 15 by Logitech's manual and service; [features.md](features.md#devices) |
| power | a rechargeable lithium ion cell, charged on a charging station, by Logitech's manual |
| memory | "Memory Amount 4MB", "Memory Type Flash" by Logitech's manual; what sits where is [the platform's memory page](../../architectures/harmony-one/memory.md) |
| clock on screen | **yes**, small, the day and the time, set from the remote's Options; [display.md](display.md) |
| long press | none, by Logitech's service |

## The files

| file | what it holds |
|---|---|
| [keys.md](keys.md) | the keypad, the touch codes, the drawing, the two arrow pairs |
| [display.md](display.md) | the touch panel and its hit map, what the screen shows, the clock, letters and pads |
| [features.md](features.md) | Logitech's statement, device mode, sequences, delays, favourites |
| [behaviour.md](behaviour.md) | device mode in and out, the click before every screen command and the held touch, the cable, writes and restarts, the clock |
| [hardware.md](hardware.md) | the cell and the gauge, the beeper, the light sensor, the key lights, the keypad lines |
| [memory.md](memory.md) | a pointer to the platform's memory page |
| [firmware.md](firmware.md) | the version of this model and how to enter safe mode; the images are the platform's |
| [usb.md](usb.md) | product id and version block; the commands and write standing are the platform's |
| [misc.md](misc.md) | everything else |

## Not known

* Whether a skin 59 remote differs from a skin 54 one in anything but the region.
* Whether any remote reports skin 59, and so whether a configuration stating 59 that Logitech did not compile
  runs on one.
* What makes a compile carry skin 54 or 59: the service's choice, since the client makes none.
* Any firmware for this model other than 3.4.
