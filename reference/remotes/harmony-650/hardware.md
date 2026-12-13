# Harmony 650: hardware

What is inside, as far as is known without opening a 650: every part below is known from what the remote
reports over USB, from its firmware, or from Logitech's manual. The processor and memory are the
architecture's and are stated in
[the architecture's README](../../architectures/harmony-600-650-700/README.md); this page states only
what the 650 adds.

## Processor and memory

| | value |
|---|---|
| processor | `PIC18F67J50`, the architecture's part, [the architecture's README](../../architectures/harmony-600-650-700/README.md). The device id sits outside what a USB read reaches, so the part is known from the firmware and **not confirmed** on a remote, [the comparison of architectures](../../architectures/README.md#what-no-read-can-show) |
| internal flash | 128 KiB in two pages, both read whole over USB on a 650 |
| external flash | 2 MiB, [the architecture's memory page](../../architectures/harmony-600-650-700/memory.md); the manual's Product Specification says "Memory capacity 2MB, Flash", which agrees |
| flash parts the firmware accepts | seven pairs of capacity and manufacturer, the Harmony 700's set; the Harmony 600's image accepts six |

## Power

| | value |
|---|---|
| cells | AA alkaline batteries, "Battery type AA Alkaline" in the manual, which does not give the count |
| charging | none: the manual names batteries and no charger, where the Harmony 700 charges its cells, [the architecture's README](../../architectures/harmony-600-650-700/README.md#how-the-models-differ) |
| battery level in the firmware | state variable 9, taken from the battery's millivolts against the configuration's curve, 3 at most at any reading up to 3300 mV; Low Battery on the level's fall to 2, from 2101 to 2200 mV, the second battery screen on its fall to 1, from 2026 to 2100, no screen entered at level 0, at or below 2025, and level 2 left above 2525; below 1900 mV, one reading on 0.2 and five in a row on 0.4, the firmware's own cut off arms a sleep that ends in a restart, [the battery](../../architectures/harmony-600-650-700/firmware.md#the-battery). The four pictures drawn only by programs switching on state variable 17 are the infrared sending indicator and not a battery gauge, since the variable's writers are on the send path |

## Infrared, light and case

| | value |
|---|---|
| infrared transmitters | 2 |
| range | up to 50 ft |
| learning | yes, "Up to 200 KHz" |
| carrier sent | the hardware PWM in steps of 250 ns on 0.2, so a 56.3 kHz code plays at 56338 Hz, [sending](../../infrared/sending.md#the-carrier) |
| keypad backlight | yes, **yellow**, where the Harmony 600's and 700's are white, [the architecture's README](../../architectures/harmony-600-650-700/README.md#how-the-models-differ) |
| size and weight | 8.75 x 2.3 x 1.3 inch, 6 oz with batteries, the same as the Harmony 600 and 700 |
| face | the Harmony 600's, key for key, as Logitech's manual draws it; not compared on a case, [keys.md](keys.md) |

The transmitters, range, learning, backlight, size and weight are Logitech's manual's figures. The carrier is
set in the 0.2 build by the class 1 player at `0x19650`, which divides the period and the on time, each with 125
added, by 250 and writes them to `PR2` and `CCPR1L`, with `CCP1CON` in PWM mode.

**A light the configuration sets in four levels.** Parameter group 3 of a configuration holds four
levels of a light: 10, 20, 8 and 32 in the 650's configurations, where the Harmony 600's hold 1, 3, 5
and 32. The 0.2 firmware drives it as a pulse width output on `CCP3` at `LATG` bit 0, its duty
from 32 less the level. It is the second light of the configuration's `0x1F` band `0xE9`,
read on the Harmony 600's 0.2 build, one program with the 650's, and on the Harmony 700's 2.8; every
key turns it on but eleven around the screen, the side keys, Help and the activity keys among them. On a
Harmony 700 on 2.8 it is the keypad's backlight, Help lighting the screen alone and Exit both, [the
band](../../config-format/actions.md#on-arch-14-0x1f-band-0xe9-sets-the-screens-light-and-a-second-light); on a
650 that is not known.

## A sensor for being picked up

**A 650 wakes when it is picked up.** With MyHarmony's tilt sensor setting on, tilting the remote while
its screen is dark lights the screen, as a key press does; with it off, a 650 on 0.4 picked up and tilted stays dark. Logitech's service lists `TiltSensor`
for the 650, as MyHarmony does for the 600 and 700, though **the 650's manual says
nothing about it**. What part senses it is not known.

## Not known

* The processor part, by any route other than the firmware.
* The hardware version 650s report, which has been read on one remote only.
* What the battery cut off's input, `PORTB` bit 1, is wired to, so whether the cut off acts on a remote on the
  cable, and what wakes the remote from the sleep it arms, which ends in a restart.
* The part behind the tilt sensor, and what `3F F101` does at the 650's own addresses; it is read on the
  Harmony 600's 0.2 build, one program with the 650's, and the Harmony 700's 2.8,
  [the band](../../config-format/actions.md#on-arch-14-0x3f-band-0xf0-nibble-1-arms-the-tilt-switch).
* The display controller and panel part: nothing names either for this architecture.
