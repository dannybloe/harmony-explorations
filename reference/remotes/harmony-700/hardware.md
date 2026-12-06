# Harmony 700: hardware

What is inside, as far as anything here can say: the processor and its memory, the rechargeable cells and
how the remote decides to charge them, the infrared senders and the lights. No 700 has been opened, so
every part below is known from what the remote reports over USB, from its firmware, or from Logitech's
manual. The processor and memory are the architecture's and are stated in
[the architecture's README](../../architectures/harmony-600-650-700/README.md); this page states them
again only where the 700 adds something.

## Processor and memory

| | value | evidence |
|---|---|---|
| processor | `PIC18F67J50`, the architecture's part; the device id is outside the read window, so the part is not measured, [the comparison of architectures](../../architectures/README.md#what-no-read-can-show) | [^s13], [^unchecked] |
| internal flash | 128 KiB in two pages, both read off a 700 | [^s295] |
| external flash | 2 MiB SPI, EON F16, id `15:1C` in the version block; the 2.8 build's classifier refuses at `0x200000` | [^s295], [^s88] |
| the package's flash part | the 2.8 package's upgrade header states `0x14:0x1C`, which reads as 1 MiB, and its `Data.xml` states `0x15:0x1C`; so the half sized part once allowed for was the package's target and not a measurement | [^s295b], [^s297] |
| memory in the manual | "Memory Amount 2MB", "Memory Type Flash", Product Specification; agrees with the remote | [^x-manual] |
| flash parts the firmware accepts | seven pairs of capacity and manufacturer, the 650's set; the 600's image accepts six | [^s108] |
| hardware version | not recorded | [^unchecked] |

## Power and charging

| | value | evidence |
|---|---|---|
| cells | "Power Source Rechargeable", "Power Type NiMH AA", Product Specification | [^x-manual] |
| charging | "insert the USB cable into the top of the remote, plug the other end of the cable into the AC adaptor, and then plug the AC adaptor into a wall outlet and charge", page 10, "Charging your remote" | [^x-manual] |
| replacement cells | "Use only NiMH replacement batteries, size AA R6 with a minimum of 1800 mA", page 10 | [^x-manual] |
| what the configuration does with charging | its modes 0 to 3 render a **charging battery**, where the 600's and 650's mode 0 asks to add an activity; [display.md](display.md) | [^s311], [^s383] |
| which chargers it charges from | one whose USB data lines it reads both high with its transceiver off, after no host has addressed it for about 2 seconds; then it switches charging on and shows the charging screens. On a computer the test never runs, and without a host command the firmware does not switch charging on | [^s384] |
| what was seen | the charging screens on one USB charger and not on a phone charger; neither charger's lines were measured, so which chargers pass, and that it does not charge where the test fails, are inferred from the code | [^s384b], [^unchecked] |
| battery voltage over USB | implemented in the 700's image, `READ_MISC` selector `0x0C` detail 1, in millivolts, [the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md); two reads on a 700 gave 2682 mV, where a multimeter on the cells out of the remote gave 2.55 V | [^s212], [^r-battery-700] |
| battery level in the firmware | state variable 9, taken from the battery's millivolts against the configuration's curve, 3 at most at any reading up to 3300 mV. On 2.8, by the curve Logitech's compiles and ours carry, Low Battery shows on the level's fall to 2, from 2376 to 2475 mV, and "Please charge your remote" on its fall to 1, from 2026 to 2375, both off its charger, with no screen entered at level 0, at or below 2025; the level leaves 2 above 2525. Below 2200 mV, five readings in a row off the cable by the image, the firmware arms a sleep of its own that turns the lights off and ends in a restart, [the battery](../../architectures/harmony-600-650-700/firmware.md#the-battery) | [^t-battery] |

**How the 700 senses the charger**: the data line test, then a pulse pattern on an input whose wiring is
inferred[^s384]. Its cable gate is `PORTB` bit 1, read as the cable's power by inference[^s384], the bit
the Harmony One reads as its charger input[^s105], and the Harmony 650 as its gate too.

## Infrared, light and case

| | value | evidence |
|---|---|---|
| infrared transmitters | 2 | [^x-manual] |
| range | up to 50 ft | [^x-manual] |
| learning | yes, up to 200 kHz, "Any IR Device"; a 700 on 2.8 learns, [features.md](features.md#learning) | [^x-manual] |
| keypad backlight | yes, **white**, where the Harmony 650's manual says yellow | [^x-manual] |
| a light the configuration sets in four levels | the parameter block's group 3, which Logitech's 700 compiles state as 3, 5, 10 and 32, where the 600's state 1, 3, 5 and 32 and the 650's 10, 20, 8 and 32; the 700's also carry group 6's curve in group 5 | [^s347] |
| how the 2.8 build drives it | `LATG` bit 0 by pulses, cleared at level 0. It is the second light of the configuration's `0x1F` band `0xE9`, which every key turns on but eleven around the screen, the side keys, Help and the activity keys among them: the keypad's backlight. With the screen dark, Help lit the screen and left the keypad dark, and Exit lit both, [the band](../../config-format/actions.md#on-arch-14-0x1f-band-0xe9-sets-the-screens-light-and-a-second-light). This said which light it is is not established<!--superseded--> until the band was read, and then that it was the keypad's by elimination<!--superseded--> until a 700 was watched | [^s392], [^r-keypad-700] |
| size and weight | 8.75 x 2.3 x 1.3 inch, 6 oz with battery installed, the same figures as the 600 and 650 manuals | [^x-manual] |
| face | the face of the 600 and 650, key for key, [keys.md](keys.md) | [^x-manual] |

## A sensor for being picked up

"The Harmony 700 senses when you pick it up, and lights up the display and buttons", manual
page 10[^x-manual]. Logitech's service lists a tilt sensor setting for the 700, on by default,
[features.md](features.md). What the configuration's `3F F101` does, arming the switch, whose firing raises
event `0x17`, is read on the 2.8 build, [the band](../../config-format/actions.md#on-arch-14-0x3f-band-0xf0-nibble-1-arms-the-tilt-switch).
How the compile switches it is read on the Harmony 650[^s346]; on a 700's compiles not checked[^unchecked].

**A 700 on 2.8 does what that reading predicts.** Given a configuration with the setting off, the firmware's tilt
variable read 1 over USB right after the restart that ends a write, the remote not moved; off the cable and off its
charger, laid flat, Exit pressed and picked up twice with its screen dark, it stayed dark both times, and the
variable read 0 afterwards, the start's arm used up. Given the same configuration with the setting on, the variable
read 1 after the restart, both pick ups lit the screen and the keypad, and it read 1 afterwards, armed again each
time[^r-tilt-700]. Whether laying it down fires the switch as a pick up does was not separated[^unchecked].

## Not checked

* The hardware version a 700 reports[^unchecked].
* What the pins the charger test reads are wired to; their readings are inferred from the code[^s384].
* The battery thresholds on 2.5[^unchecked].
* What the battery cut off's input, `PORTB` bit 1, is wired to, so whether the cut off acts on a remote on the
  cable, and what wakes the remote from the sleep it arms, which ends in a restart[^unchecked].
* The display controller and panel part, and whether the 700's screen differs physically from the
  650's[^unchecked].

[^s13]: Read in the firmware. [Section 13](../../../docs/findings.md#s13)
[^unchecked]: Not checked.
[^s295]: Measured on a unit. [Section 295](../../../docs/findings.md#s295)
[^s88]: Read in the firmware. [Section 88](../../../docs/findings.md#s88)
[^s295b]: Read in the firmware. [Section 295](../../../docs/findings.md#s295)
[^s297]: Measured on a unit. [Section 297](../../../docs/findings.md#s297)
[^x-manual]: Stated by Logitech, in the manual. [The Harmony 700 user manual, the 2009 edition](https://www.manualslib.com/manual/96454/Logitech-Harmony-700.html)
[^s108]: Read in the firmware. [Section 108](../../../docs/findings.md#s108)
[^s311]: Measured in configurations. [Section 311](../../../docs/findings.md#s311)
[^s383]: Measured in configurations. [Section 383](../../../docs/findings.md#s383)
[^s384]: Read in the firmware. [Section 384](../../../docs/findings.md#s384)
[^s384b]: Measured on a unit. [Section 384](../../../docs/findings.md#s384)
[^r-battery-700]: Measured on a unit. `READ_MISC` selector `0x0C` detail 1 sent twice to a Harmony 700, which answered 2682 mV both times; a multimeter on the cells gave 2.55 V with them out of the remote, so the two numbers were not taken under the same conditions. The 130 mV difference was not looked into and no cause is stated.
[^s212]: Read in the firmware. [Section 212](../../../docs/findings.md#s212)
[^s105]: Read in the firmware. [Section 105](../../../docs/findings.md#s105)
[^s347]: Measured in configurations. [Section 347](../../../docs/findings.md#s347)
[^s392]: Read in the firmware. [Section 392](../../../docs/findings.md#s392)
[^s346]: Measured in configurations. [Section 346](../../../docs/findings.md#s346)
[^r-tilt-700]: Measured on a unit. A Harmony 700 on 2.8 written a configuration of this project's with the tilt sensor off and then the same with it on, the firmware's tilt variable read over USB at `0x907` after each restart and after the pick ups, picked up twice with its screen dark under each setting off the cable and off its charger, the screen and the keypad watched by eye, one run each.
[^r-keypad-700]: Measured on a unit. A Harmony 700 on 2.8 holding a configuration of this project's, off the cable and off its charger: from a dark screen Help, then from a dark screen again Exit, the screen and the keypad watched by eye, one run.
[^t-battery]: Read in the firmware. [The test](../../../packages/remote/test/read/battery.test.ts)
