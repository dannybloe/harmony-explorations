# Harmony 600: hardware

What is inside, as far as is known without opening a 600: every part below is known from what the remote
reports over USB, from its firmware, or from Logitech's manual. It runs on AA batteries with no charger,
sends infrared from two transmitters, and has a white keypad light and a sensor that wakes it when it is
picked up, by the manual.

The processor, the flash chip and the way the program runs are the architecture's, stated once in
[the architecture's README](../../architectures/harmony-600-650-700/README.md#shared-in-one-table) and
[memory.md](../../architectures/harmony-600-650-700/memory.md). So are the face and the form factor,
which the 600 shares key for key with the 650 and 700. This page states what the 600 adds.

## Processor and memory

| | value |
|---|---|
| processor | `PIC18F67J50`, the architecture's part, [the architecture's README](../../architectures/harmony-600-650-700/README.md#shared-in-one-table). The device id sits outside what a USB read reaches, so the part is known from the firmware and **not confirmed** on a remote, [the comparison of architectures](../../architectures/README.md#what-no-read-can-show) |
| internal flash | 128 KiB in two pages, both read whole over USB, [memory.md](memory.md) |
| external flash | 2 MiB: a 600 answers at `0x1F0000` and refuses at `0x230000`, and the firmware's address classifier refuses at `0x200000`. The manual: "Memory Amount 2MB", "Memory Type Flash" |
| flash parts the firmware accepts | six pairs of capacity and manufacturer, where the 650's and 700's builds accept seven: the 600's drops EON at 1 MiB |
| hardware version | 1.1; a Harmony 650 reports 1.2 and a Harmony 665 1.4, [the architecture's README](../../architectures/harmony-600-650-700/README.md#how-the-models-differ) |

## Power

| | value |
|---|---|
| cells | "Power Source AA batteries" in the manual, which does not say how many |
| charging | none: the manual names batteries and no charger, where the Harmony 700's has a charging chapter |
| battery voltage over USB | implemented in the 600's image, `READ_MISC` selector `0x0C` detail 1, in millivolts, as on the whole architecture, [its usb.md](../../architectures/harmony-600-650-700/usb.md#commands); one read on a 600 gave 2635 mV where a multimeter on the same cells gave 2.69 V |
| battery level in the firmware | state variable 9, taken from the battery's millivolts against the configuration's curve, 3 at most at any reading up to 3300 mV. By the curve Logitech's compiles and the SDK's carry, Low Battery shows on the level's fall to 2, from 2101 to 2200 mV, and the second battery screen, a blank one, on its fall to 1, from 2026 to 2100, with no screen entered at level 0, at or below 2025; the level leaves 2 above 2525. Below 1900 mV, at the first reading and off the cable by the image, the 0.2 firmware arms a sleep of its own that turns the lights off and ends in a restart, [the battery](../../architectures/harmony-600-650-700/firmware.md#the-battery) |

## Infrared, light and case

| | value |
|---|---|
| infrared transmitters | 2, range up to 50 ft |
| learning | yes, up to 200 kHz, "Any IR Device"; a 600 on 0.2 learns, [features.md](features.md#learning) |
| keypad backlight | yes, **white**, where the Harmony 650's manual says yellow |
| a light the configuration sets in four levels | the parameter block's group 3, which Logitech's 600 compiles state as 1, 3, 5 and 32 where the 650's state 10, 20, 8 and 32 and the 700's 3, 5, 10 and 32; it is the one group in which the 600's and 650's differ. On the 0.2 build it drives `LATG` bit 0 by a PWM on `CCP3`, its duty from 32 less the level, one of the four levels for each of the light states 2 to 5 and level 0 for states 0 and 1. It is the second light of the configuration's `0x1F` band `0xE9`, which every key turns on but eleven around the screen, the side keys, Help and the activity keys among them: the keypad's backlight on a Harmony 700 on 2.8, where Help lights the screen alone and Exit lights both, [the band](../../config-format/actions.md#on-arch-14-0x1f-band-0xe9-sets-the-screens-light-and-a-second-light). On a 600 the keypad lights with the screen on a pick up, which agrees |
| size and weight | 8.75 by 2.3 by 1.3 inch, 6 oz with battery installed, the same figures as the 650 and 700 manuals give |

The transmitters, range, learning, backlight, size and weight are Logitech's manual's figures.

## A sensor for being picked up

"The Harmony 600 senses when you pick it up, and lights up the display and buttons", in the manual's
"Setting the backlight timing". Logitech's service lists a tilt sensor setting for the 600, default on, and
MyHarmony a `TiltSensor` setting. **The 0.2 firmware reads it the way the compile switches it**: the
configuration's `3F F101` arms the switch, and its firing while armed wakes a sleeping remote and raises
event `0x17`, which a compile with the setting on answers by lighting the screen, [the
band](../../config-format/actions.md#on-arch-14-0x3f-band-0xf0-nibble-1-arms-the-tilt-switch); the compile
side is read on the Harmony 650. What the sensor is, is not known.

**A 600 on 0.2 does what that reading predicts.** The firmware's tilt variable is state variable 7, at data
memory `0xE17`. With the setting off, it reads 1 over USB right after the restart that ends a write, the
remote not moved; laid flat off the cable, Exit pressed and picked up with its screen dark, the remote stays
dark, and the variable reads 0 afterwards, the start's arm used up. With the setting on, the variable reads 1
after the restart, a pick up lights the screen and the keypad, and it reads 1 afterwards, armed again each
time.

## Not known

* The processor part by any route other than the firmware.
* How many AA cells the 600 takes.
* What the battery cut off's input, `PORTB` bit 1, is wired to, so whether the cut off acts on a remote on the
  cable, and what wakes the remote from the sleep it arms, which ends in a restart.
* The display controller and panel part: nothing names either for this architecture.
* What differs between hardware 1.1 and the 650's 1.2 beyond the panel.
* Whether, on a 600, Help leaves the keypad dark when it lights the screen, which would separate the light the
  configuration's group 3 sets from the screen's on this model as it is on a Harmony 700,
  [the band](../../config-format/actions.md#on-arch-14-0x1f-band-0xe9-sets-the-screens-light-and-a-second-light).
* Whether laying the 600 down fires the tilt switch as a pick up does.
