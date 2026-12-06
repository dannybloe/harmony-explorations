# Harmony 600: hardware

What is inside, as far as anything here can say. No 600 has been opened: every part below is known from
what the remote reports over USB, from its firmware, or from Logitech's manual. It runs on AA batteries
with no charger, sends infrared from two transmitters, and has a white keypad light and a sensor that
wakes it when it is picked up[^x-manual].

The processor, the flash chip and the way the program runs are the architecture's, stated once in
[the architecture's README](../../architectures/harmony-600-650-700/README.md#shared-in-one-table) and
[memory.md](../../architectures/harmony-600-650-700/memory.md). So are the face and the form factor,
which the 600 shares key for key with the 650 and 700. This page states what the 600 adds.

## Processor and memory

| | value | evidence |
|---|---|---|
| processor | `PIC18F67J50`, the architecture's part; its device id is outside the read window, so the part is not measured | [the architecture's README](../../architectures/harmony-600-650-700/README.md#shared-in-one-table), [the comparison of architectures](../../architectures/README.md#what-no-read-can-show) |
| internal flash | 128 KiB in two pages, both read whole off a unit, [memory.md](memory.md) | [^s23] |
| external flash | 2 MiB: a unit answers at `0x1F0000` and refuses at `0x230000`, and the firmware's address classifier refuses at `0x200000`. The manual: "Memory Amount 2MB", "Memory Type Flash" | [^s88], [^s88b], [^x-manual] |
| flash parts the firmware accepts | six pairs of capacity and manufacturer, where the 650's and 700's builds accept seven: the 600's drops EON at 1 MiB | [^s108] |
| hardware version | 1.1; a Harmony 650 reports a different one, whose value is not checked | [^s302], [^s281], [^unchecked] |

## Power

| | value | evidence |
|---|---|---|
| cells | "Power Source AA batteries"; how many it takes the manual does not say | [^x-manual] |
| charging | none: the manual names batteries and no charger, where the Harmony 700's has a charging chapter | [^x-manual] |
| battery voltage over USB | implemented in the 600's image, `READ_MISC` selector `0x0C` detail 1, in millivolts, as on the whole architecture, [its usb.md](../../architectures/harmony-600-650-700/usb.md#commands); one read on a 600 gave 2635 mV against 2.69 V on a multimeter | [^s212], [^r-battery-600] |
| battery level in the firmware | state variable 9, taken from the battery's millivolts against the configuration's curve, 3 at most at any reading up to 3300 mV. By the curve Logitech's compiles and ours carry, Low Battery shows on the level's fall to 2, from 2101 to 2200 mV, and the second battery screen, a blank one, on its fall to 1, from 2026 to 2100, with no screen entered at level 0, at or below 2025; the level leaves 2 above 2525. Below 1900 mV, at the first reading and off the cable by the image, the 0.2 firmware arms a sleep of its own that turns the lights off and ends in a restart, [the battery](../../architectures/harmony-600-650-700/firmware.md#the-battery) | [^t-battery] |

## Infrared, light and case

| | value | evidence |
|---|---|---|
| infrared transmitters | 2, range up to 50 ft | [^x-manual] |
| learning | yes, up to 200 kHz, "Any IR Device"; a 600 on 0.2 learns, [features.md](features.md#learning) | [^x-manual] |
| keypad backlight | yes, **white**, where the Harmony 650's manual says yellow | [^x-manual] |
| a light the configuration sets in four levels | the parameter block's group 3, which Logitech's 600 compiles state as 1, 3, 5 and 32 where the 650's state 10, 20, 8 and 32 and the 700's 3, 5, 10 and 32; it is the one group in which the 600's and 650's differ. On the 0.2 build it drives `LATG` bit 0 by a PWM on `CCP3`, its duty from 32 less the level, one of the four levels for each of the light states 2 to 5 and level 0 for states 0 and 1. It is the second light of the configuration's `0x1F` band `0xE9`, which every key turns on but eleven around the screen, the side keys, Help and the activity keys among them: the keypad's backlight, seen on a Harmony 700 on 2.8, where Help lit the screen alone and Exit lit both, [the band](../../config-format/actions.md#on-arch-14-0x1f-band-0xe9-sets-the-screens-light-and-a-second-light). On a 600 the keypad lit with the screen on a pick up, which agrees, and Help was not tried. This said which light it is is not established<!--superseded--> until the band was read, and then that it was the keypad's by elimination<!--superseded--> until the 700 was watched | [^s347], [^s392], [^r-tilt-600] |
| size and weight | 8.75 by 2.3 by 1.3 inch, 6 oz with battery installed, the same figures as the 650 and 700 manuals give | [^x-manual] |

## A sensor for being picked up

"The Harmony 600 senses when you pick it up, and lights up the display and buttons", in the manual's
"Setting the backlight timing"[^x-manual]. Logitech's service lists a tilt sensor setting for the 600,
default on, and MyHarmony a `TiltSensor` setting[^s292]. **The 0.2 firmware reads it the way the
compile switches it**: the configuration's `3F F101` arms the switch, and its firing while armed wakes a
sleeping remote and raises event `0x17`, which a compile with the setting on answers by lighting the screen, [the
band](../../config-format/actions.md#on-arch-14-0x3f-band-0xf0-nibble-1-arms-the-tilt-switch); the compile side is read on the Harmony 650[^s346]. What the sensor is, is not
checked[^unchecked]. This said whether the 600's firmware reads it that way was not
checked<!--superseded--> until the 0.2 build was read for it.

**A 600 on 0.2 does what that reading predicts.** Given a configuration with the setting off, the firmware's tilt
variable read 1 over USB right after the restart that ends a write, the remote not moved; laid flat off the cable,
Exit pressed and picked up twice with its screen dark, it stayed dark both times, and the variable read 0
afterwards, the start's arm used up. Given the same configuration with the setting on, the variable read 1 after the
restart, both pick ups lit the screen and the keypad, and it read 1 afterwards, armed again each time[^r-tilt-600].

## Not checked

* The processor part by any route other than the firmware[^unchecked].
* How many AA cells the 600 takes[^unchecked].
* What the battery cut off's input, `PORTB` bit 1, is wired to, so whether the cut off acts on a remote on the
  cable, and what wakes the remote from the sleep it arms, which ends in a restart[^unchecked].
* The display controller and panel part: nothing names either for this architecture[^unchecked].
* What differs between hardware 1.1 and the 650's 1.2 beyond the panel[^unchecked].
* Whether, on a 600, Help leaves the keypad dark when it lights the screen, which would separate the light the
  configuration's group 3 sets from the screen's on this model as it was on a Harmony 700, [the band](../../config-format/actions.md#on-arch-14-0x1f-band-0xe9-sets-the-screens-light-and-a-second-light)[^unchecked]. This said which light the configuration's group 3 sets<!--superseded-->,
  and whether the screen is seen by it, was not checked[^s392] until the band was read.
* Whether laying the 600 down fires the tilt switch as a pick up does[^unchecked].

[^x-manual]: Stated by Logitech, in the manual. [The Harmony 600 user manual](https://www.manualslib.com/manual/634914/Logitech-Harmony-600.html)
[^s23]: Measured on a unit. [Section 23](../../../docs/findings.md#s23)
[^s88]: Measured on a unit. [Section 88](../../../docs/findings.md#s88)
[^s88b]: Read in the firmware. [Section 88](../../../docs/findings.md#s88)
[^s108]: Read in the firmware. [Section 108](../../../docs/findings.md#s108)
[^s302]: Measured on a unit. [Section 302](../../../docs/findings.md#s302)
[^s281]: Measured on a unit. [Section 281](../../../docs/findings.md#s281)
[^r-battery-600]: Measured on a unit. `READ_MISC` selector `0x0C` detail 1 sent once to a Harmony 600, which answered 2635 mV; a multimeter on the same cells gave 2.69 V. Taken once, with no cause stated for the 55 mV between them.
[^s212]: Read in the firmware. [Section 212](../../../docs/findings.md#s212)
[^s347]: Measured in configurations. [Section 347](../../../docs/findings.md#s347)
[^s392]: Read in the firmware. [Section 392](../../../docs/findings.md#s392)
[^s292]: Stated by Logitech, by their service. [Section 292](../../../docs/findings.md#s292)
[^unchecked]: Not checked.
[^s346]: Measured in configurations. [Section 346](../../../docs/findings.md#s346)
[^r-tilt-600]: Measured on a unit. A Harmony 600 on 0.2 written a configuration of this project's with the tilt sensor off and then the same with it on, the firmware's tilt variable read over USB at `0xE17` after each restart and after the pick ups, the screen and the keypad watched by eye, two pick ups under each setting, one run each.
[^t-battery]: Read in the firmware. [The test](../../../packages/remote/test/read/battery.test.ts)
