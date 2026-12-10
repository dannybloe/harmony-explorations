# Harmony One: hardware

What is inside, as far as anything here can say: a processor, a 4 MiB flash chip, a lithium ion cell with a
battery gauge, a beeper, a light sensor, lights for the keys around the screen, two infrared
transmitters. Every part below is known from what the remote reports over USB, from its firmware, or from
Logitech's manual; nothing here comes from an opened case.

## Processor and memory

The processor, the flash chip and what each holds are the platform's:
[the platform's README](../../architectures/harmony-one/README.md) for the processor and the chip, and
[its memory page](../../architectures/harmony-one/memory.md) for the internal pages, the 64 KiB erase block,
the page register and the small register file at external `0x020020`. Things not stated there:

| | value |
|---|---|
| what Logitech's manual says | "Memory Amount 4MB", "Memory Type Flash", which agrees with the part |
| Logitech's block table for the part | eight 8 KiB blocks and then sixty three of 64 KiB, in Logitech's client |
| data EEPROM | none on either candidate part |

## Power

| | value |
|---|---|
| cell | "Power Source Rechargeable", "Power Type Lithium Ion", by Logitech's manual |
| charging | a charging station that "plugs into a wall outlet and charges the battery every time you put the remote on it", by Logitech's manual |
| the battery gauge | millivolts are a converter count times `4 + trim / 65536`, about 4.284 mV a count; the scale is stored per remote in internal flash, [the platform's memory page](../../architectures/harmony-one/memory.md) |
| the configuration's battery curve | 3000 to 4051 mV, a single lithium cell from empty to full |
| low battery | the Low Battery screen at or below 3674 mV by the configuration's curve and level 2, the level leaving 2 above 3704 on the charger alone, since off it the level never rises; below 3400 mV with the charger absent the firmware sleeps until the charger is present and then restarts, [the firmware page](../../architectures/harmony-one/firmware.md) |
| charger input | `PORTB` bit 1, clear while charging |
| battery voltage over USB | `READ_MISC` selector `0x0C` detail 1; Logitech's client offers the reading for this model alone. A reading of 3951 mV came with 3.99 V on a multimeter across the cell, 39 mV apart, cause not known |

**Mode 0**, the configuration's first screen, reads "The battery level is low!", with "OK", in Logitech's
compiles read.

## Sound, light and sensors

| | value |
|---|---|
| a tone generator | a square wave on `LATG` bit 0, driven by action list opcode `0x75`; four tones in Logitech's compiles, the commonest 582 Hz for about 26 ms on nearly every button. That it drives a speaker is inferred |
| clock crystal | 32.768 kHz on Timer 1 |
| a light sensor | analogue channel 1 sampled into a four level band; the configuration states its thresholds. What it senses is not known |
| screen light | set through `CVRCON` in 27 levels, enabled on `LATA` bit 5 |
| an I2C device at address `0x60` | thirteen channels of three states and two level registers; **channels 0 to 3 light the keys beside the screen**, in two pairs, 2 and 0 on every device mode and 3 and 1 on most other screens. The part is not named |
| a programmable logic image | 8438 bytes, version 1.6, which Logitech's client calls the CPLD image; where it is stored is [the platform's memory page](../../architectures/harmony-one/memory.md) |
| keypad backlight | "White or Amber (depending on mode)", by Logitech's manual |
| picked up | "The Harmony One senses when you pick it up, and lights up the display and buttons", by Logitech's manual |
| how long the screen stays lit | the 10 second timer of the one pair of timers, 10 and 20 seconds, that queue two lists of the same content in every compile of Logitech's; raised to 60, the screen stays lit about 60 seconds |

## Keys and touch, electrically

* **The keypad shares one sense line**: sixteen keys pressed across the face all pulled `PORTB` bit 5,
  so no key's column can be learned over USB.
* A touch pulls `PORTB` bit 4 low, latched for the session. Touch coordinates are thirteen bits from
  a serial packet.
* The cable is sensed on `PORTA` bit 4, **clear** meaning a cable.

## Infrared and case

| | value |
|---|---|
| infrared transmitters | 2, by Logitech's manual |
| range | "Up to 65ft", by Logitech's manual |
| learning | "Yes (Up to 200 Khz)", by Logitech's manual. A One on 3.4 learns, [features.md](features.md#learning) |
| core clock | 4 MIPS, tied to the infrared carrier arithmetic |
| size and weight | 8.75 x 2.3 x 1.3 inch, 6 oz with the battery installed, by Logitech's manual |

## Not known

* The processor's marking, and the display controller and panel part.
* What the light sensor senses, which part the I2C device at `0x60` is, and what its channels 4 to 12
  light.
* What the programmable logic image drives.
* How fast the clock loses time; the firmware allows at most 5.6 minutes a day,
  [the platform's memory page](../../architectures/harmony-one/memory.md).
* The consumer of the two words at internal `0xFF` `+0xF5C0`, which Logitech's client labels power
  settings.
