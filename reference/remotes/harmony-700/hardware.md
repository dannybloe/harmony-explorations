# Harmony 700: hardware

What is inside, as far as anything here can say: the processor and its memory, the rechargeable cells and
how the remote decides to charge them, the infrared senders and the lights. Nothing here comes from opening a
700: every part below is known from what the remote reports over USB, from its firmware, or from Logitech's
manual. The processor and memory are the architecture's and are stated in
[the architecture's README](../../architectures/harmony-600-650-700/README.md); this page states them
again only where the 700 adds something.

## Processor and memory

| | value |
|---|---|
| processor | `PIC18F67J50`, the architecture's part; the device id is outside the read window, so the part is not measured, [the comparison of architectures](../../architectures/README.md#what-no-read-can-show) |
| internal flash | 128 KiB in two pages |
| external flash | 2 MiB SPI, EON F16, id `15:1C` in the version block; the 2.8 build's classifier refuses at `0x200000` |
| the package's flash part | the 2.8 package's upgrade header states `0x14:0x1C`, which reads as 1 MiB, and its `Data.xml` states `0x15:0x1C`; the remote has the 2 MiB part |
| memory in the manual | "Memory Amount 2MB", "Memory Type Flash", in the Product Specification of Logitech's manual; agrees with the remote |
| flash parts the firmware accepts | seven pairs of capacity and manufacturer, the 650's set; the 600's image accepts six |
| hardware version | 0.0 as reported: field 1 of the version block reads `0x00` on every read of the bench unit, in safe mode 2.3 and on the applications 2.5 and 2.8, where a Harmony 600 reports 1.1, a 650 1.2 and a 665 1.4 |

## Power and charging

| | value |
|---|---|
| cells | "Power Source Rechargeable", "Power Type NiMH AA", in the Product Specification of Logitech's manual |
| charging | "insert the USB cable into the top of the remote, plug the other end of the cable into the AC adaptor, and then plug the AC adaptor into a wall outlet and charge", Logitech's manual, page 10, "Charging your remote" |
| replacement cells | "Use only NiMH replacement batteries, size AA R6 with a minimum of 1800 mA", Logitech's manual, page 10 |
| what the configuration does with charging | its modes 0 to 3 render a **charging battery**, where the 600's and 650's mode 0 asks to add an activity; [display.md](display.md) |
| which chargers it charges from | one whose USB data lines it reads both high with its transceiver off, after no host has addressed it for about 2 seconds; then it switches charging on and shows the charging screens. On a computer the test never runs, and without a host command the firmware does not switch charging on |
| what is seen | the charging screens on one USB charger and not on a phone charger; neither charger's lines were measured, so which chargers pass, and that it does not charge where the test fails, are inferred from the code |
| battery voltage over USB | implemented in the 700's image, `READ_MISC` selector `0x0C` detail 1, in millivolts, [the architecture's usb.md](../../architectures/harmony-600-650-700/usb.md); two reads on a 700 gave 2682 mV, where a multimeter on the cells out of the remote gave 2.55 V, the two not taken under the same conditions |
| battery level in the firmware | state variable 9, taken from the battery's millivolts against the configuration's curve, 3 at most at any reading up to 3300 mV. On 2.8, by the curve Logitech's compiles and the SDK's builds carry, Low Battery shows on the level's fall to 2, from 2376 to 2475 mV, and "Please charge your remote" on its fall to 1, from 2026 to 2375, both off its charger, with no screen entered at level 0, at or below 2025; the level leaves 2 above 2525. Below 2200 mV, five readings in a row with the remote off the cable as the image reads it, the firmware arms a sleep of its own that turns the lights off and ends in a restart, [the battery](../../architectures/harmony-600-650-700/firmware.md#the-battery) |

**How the 700 senses the charger**: the data line test, then a pulse pattern on an input whose wiring is
inferred. Its cable gate is `PORTB` bit 1, read as the cable's power by inference, the bit the Harmony One reads
as its charger input, and the Harmony 650 as its gate too.

## Infrared, light and case

| | value |
|---|---|
| infrared transmitters | 2, per Logitech's manual |
| range | up to 50 ft, per Logitech's manual |
| learning | yes, up to 200 kHz, "Any IR Device", per Logitech's manual; a 700 on 2.8 learns, [features.md](features.md#learning) |
| keypad backlight | yes, **white**, per Logitech's manual, where the Harmony 650's manual says yellow |
| a light the configuration sets in four levels | the parameter block's group 3, which Logitech's 700 compiles state as 3, 5, 10 and 32, where the 600's state 1, 3, 5 and 32 and the 650's 10, 20, 8 and 32; the 700's also carry group 6's curve in group 5 |
| how the 2.8 build drives it | `LATG` bit 0 by pulses, cleared at level 0. It is the second light of the configuration's `0x1F` band `0xE9`, which every key turns on but eleven around the screen, the side keys, Help and the activity keys among them: the keypad's backlight. On a 700 on 2.8 with the screen dark, Help lights the screen and leaves the keypad dark, and Exit lights both, [the band](../../config-format/actions.md#on-arch-14-0x1f-band-0xe9-sets-the-screens-light-and-a-second-light) |
| size and weight | 8.75 x 2.3 x 1.3 inch, 6 oz with battery installed, per Logitech's manual, the same figures as the 600 and 650 manuals |
| face | the face of the 600 and 650, key for key, per Logitech's manual, [keys.md](keys.md) |

## A sensor for being picked up

"The Harmony 700 senses when you pick it up, and lights up the display and buttons", Logitech's manual,
page 10. Logitech's service lists a tilt sensor setting for the 700, on by default,
[features.md](features.md). What the configuration's `3F F101` does, arming the switch, whose firing raises
event `0x17`, is read on the 2.8 build, [the band](../../config-format/actions.md#on-arch-14-0x3f-band-0xf0-nibble-1-arms-the-tilt-switch).
How the compile switches it is read on the Harmony 650; on a 700's compiles it is not known.

**A 700 on 2.8 does what that reading predicts.** With the setting off, the firmware's tilt variable, at data memory
`0x907`, reads 1 over USB right after the restart that ends a write, the remote not moved; off the cable and off its
charger, laid flat, Exit pressed and picked up with its screen dark, it stays dark, and the variable reads 0
afterwards, the start's arm used up. With the setting on, the variable reads 1 after the restart, a pick up lights
the screen and the keypad, and it reads 1 afterwards, armed again each time. Whether laying it down fires the switch
as a pick up does is not known.

## Not known

* What the pins the charger test reads are wired to; their readings are inferred from the code.
* The battery thresholds on 2.5.
* What the battery cut off's input, `PORTB` bit 1, is wired to, so whether the cut off acts on a remote on the
  cable, and what wakes the remote from the sleep it arms, which ends in a restart.
* The display controller and panel part, and whether the 700's screen differs physically from the 650's.
