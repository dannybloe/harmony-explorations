# Harmony 600, 650 and 700: firmware

The firmware is the program the remote runs; a configuration is the data it reads. On these three models
the program is **one program in several builds**: the same routines, mostly at the same addresses within
a build family, with the builds differing by model and version. So nothing read on one build transfers
to another by address without checking[^s281b]. **The 600's and 650's 0.2 builds are one program**: every
differing byte is code that moved, a reference to it, the header checksum, two routines nothing calls, or
the model number and USB release number each build reports, 71 and `0x1071` on the 600 and 72 and
`0x1072` on the 650[^s392]. Each model folder lists its own versions; this file states what is common.

## Builds

| build | model | where it came from | evidence |
|---|---|---|---|
| 0.2, application 70336 bytes, entry `0x1A26E` | Harmony 600 | read off a remote, its own header checksum verifying over all of it | [^s23] |
| 0.2, application 70336 bytes, entry `0x1A262` | Harmony 650 | read off a remote | [^s281] |
| 0.4, application 75392 bytes, entry `0x1B658` | Harmony 650 | Logitech's package, from a repair site | [^s30] |
| 2.5, 71552 bytes | Harmony 700 | read out of a remote's staging region | [^s295], [^s298] |
| 2.8, application 76672 bytes, entry `0x1BB38` | Harmony 700 | Logitech's package, installed on a remote by staging it | [^s297] |
| 0.5, application 75968 bytes, entry `0x1B85E` | Harmony 665 | read off a remote, out of the processor's own flash, its own header checksum verifying over all of it; closest to the 650's 0.4, [its firmware page](../../remotes/harmony-665/firmware.md) | [^t-harmony-665] |

Every image loads at `0x9000`, its header is `0x00` to `0x0F` so its code starts at `0x9010`, and its own
checksum verifies[^s5][^s10][^s4]. On the Harmony 600 the 0.2 entry point lies past the first 64 KiB, so
only the complete 70336 byte image holds it, and a copy cut at 64 KiB loses it[^s5]. **Logitech's software
update service answers 404 for skins 66, 71 and 72**[^s295c], so the packages above are all there is.

## Routines read and where

Read on each build named. Where a build is missing it is not read.

| routine | builds read | evidence |
|---|---|---|
| flash address classifier, ceiling `0x200000` | 600 0.2, 650 0.2, 650 0.4, 700 2.8, 665 0.5 | [^s192], [^s281c], [^t-classifier] |
| external flash eraser, SPI `0xD8`, 64 KiB | the same five | [^s281c], [^t-arch14-write] |
| cache drop, `WRITE_MISC` selector `0x02` | 600 and 650 0.2, 650 0.4, 700 2.5 and 2.8, 665 0.5 | [^s282], [^s283], [^s299], [^t-cache-drop] |
| restart, the escape's `0x02` | 600 and 650 0.2, 650 0.4, 700 2.5 and 2.8, 665 0.5; every safe mode image, 600 and 650 0.2, 665 0.5 and 700 2.3, with `0x03` alike | [^s97], [^s282], [^s298b], [^t-status-byte] |
| settings store read and write, `0x13 0xB2` and `0x14 0xB3`: the version handler, the parser, the executor, the reply and the store's manager | 600 and 650 0.2; 650 0.4, 665 0.5 and 700 2.8, the same instructions with their data moved but for the gate's third range and the table picker's bounds, each build's addresses in the test. This row said 2.8's append was unread until the path was followed in it | [^s304], [^s305], [^t-arch14-write] |
| clock routines | 600 and 650 0.2 | [^s310] |
| state variable seeder | 0.2, 0.4 | [^s283], [^s284] |
| update status byte, `WRITE_MISC` selector 6 | 600 and 650 0.2, 650 0.4, 700 2.5 and 2.8, 665 0.5; every safe mode image, 600 and 650 0.2, 665 0.5 and 700 2.3. This row named the 2.3 safe mode image alone until the others were read | [^s295b], [^s297b], [^s298b], [^t-status-byte] |
| safe mode's `WRITE_MISC` selector chain: cases 1, 2, 5, 6, 7, 8, 10 and 11, where selector `0x0A` starts nothing, [installing firmware](#how-logitechs-client-installs-a-package) | the 700's 2.3 safe mode image, the chain at `0x0396C`; 600 and 650 0.2 at `0x02860`, 665 0.5 at `0x038CE` | [^r-safe-misc], [^t-status-byte] |
| the restart command, `WRITE_MISC` selector `0x0A`: command state `0x0B`, then `3F` with the type and entry point and `07 FFF4` queued, [usb.md](usb.md#write_misc-selector-0x0a-starts-an-entry-of-the-configuration) | 600 and 650 0.2 and 700 2.5 at `0x0C3AC`, 650 0.4, 665 0.5 and 700 2.8 at `0x0C448` | [^s97], [^r-restart-arm] |
| the learn session, [usb.md](usb.md#learning-a-code): the capture from `0x09010` to `0x094A4`, `0x70`'s handler at `0x0C21C`, the state 5 chain at `0x0C538`, the stop's executor at `0x0CA62`, the session's loop at `0x150EC` and the report arm at `0x154DC` | 600 and 650 0.2, byte for byte; 650 0.4, 665 0.5, 700 2.5 and 2.8, the same instructions with their data moved, at the addresses of [usb.md](usb.md#the-same-session-on-every-build-read) | [^t-learn] |
| `0x3F` band `0xB0`, a high byte from `0xB0` to `0xCF`: start leading list entry `operand & 0xff` | 650 0.2 at `0x0EE36`, 700 2.8 through `0x0F782` | [^r-band-b0], [^s286] |
| `0x07` with low byte `0xF4`: command state `0x0B` to `0x0C`, after which `WRITE_MISC`'s executor answers | 650 0.2 at `0x0D268`, 700 2.8 at `0x0D404` | [^r-restart-ack] |
| state variable storage sized from `narrow + 2 * wide`, everything above painted `0xFE` at boot | 700 2.8, 600 0.2; the bound check also on 650 0.2 | [^s276] |
| state transition walker: every transition tested in record order and every match fired, `-2` on any write and `-3` on a change; a fired instruction runs next; the action queue holds 40 | 600 and 650 0.2, one routine, the walker at `0x1613E`; 650 0.4 and 665 0.5 at `0x17866`, 700 2.5 at `0x16412` and 2.8 at `0x17A8E`, the same instructions with their data moved, and on 0.4, 0.5 and 2.8 a record whose count reads `0xFFFFFF` walked not at all. This row said located on 650 0.4 and 700 2.8<!--superseded--> until they were compared | [^s332], [^t-transition-walk] |
| configuration validator: `GSPM` at 0, `LWJL` at `0x5B`, `PTYY` at `end_addr`, and the trailer checksum only while setting `0x80`'s bit 0 is set | 600 and 650 0.2; 700 2.8, gated on `0x3A9` | [^s354] |
| status screen routine and the five codes it is asked for | 600 and 650 0.2 | [^s355] |
| the infrared queue: the `0x7C`, `0x7D` and `0x67` arms, the worker, the scan, the picker and the tick; a send's quantity waited after its code and before its device's next, two in a row for a device added, not folded; a delay between devices silencing every device while it runs | 650 0.2; the same bytes on 600 0.2; the fold's test found in the worker on 650 0.4, 665 0.5 and 700 2.8, whose scan, picker and tick are [section 236's](../../config-format/actions.md#0x7c-is-a-per-device-delay-in-tenths-of-a-second) | [^r-650-send-wait] |
| a class 1 record's carrier: the loader's arm at `0x165E4` keeps the period and on time, clamped at 256000 alone; the player at `0x19650` rounds each to 250 ns into `PR2` and `CCPR1L`, the capture and compare module in PWM mode | 650 0.2; the rounding found on 600 0.2, 650 0.4, 665 0.5 and 700 2.8 | [^r-650-carrier] |
| a class 1 record's flashes and pauses: the word routine at `0x196EE`, called from timer 0's interrupt, writes the duty for a flash or clears it for a pause and reloads the timer from the time it ran out, so a late switch moves only its own edge, [sending](../../infrared/sending.md#how-a-flash-and-a-pause-are-timed) | 600 and 650 0.2; the same instructions at `0x1AB04` on 650 0.4, `0x1ACB4` on 665 0.5 and `0x1AFCA` on 700 2.8 | [^r-class1-word] |
| the infrared records' one reader: base slot 5 sought by one call of the section seeker, in the record loader, which one call reaches, after the infrared queue's picker; that queue filled through one routine, from the action interpreter's `0x7D`, `0x7C` and `0x67` arms and its `0x3F` band `0xD0` alone, two bytes an entry, the group and the code; so a record is read the same whether a key, a screen entry or a state transition queued its send, each of which pushes its instruction into [the action queue](../../config-format/actions.md#the-action-queue-holds-forty-instructions) | 600 and 650 0.2 | [^r-ir-one-reader] |
| which infrared group a send plays, the toggle alternation | 650 0.2; the same update found on 600 0.2, 650 0.4 and 700 2.8 | [^s365] |
| pixel path, flash to panel in stored order | 600 and 650 0.2, 700 2.8; its shape found on 650 0.4 | [^s367], [^s387] |
| text draw: the font select keeps the set's address, a glyph found by its pointer | 650 0.2, 700 2.8 | [^s368] |
| queued screen program: base slot 11 entry `operand & 0xff` | 600 and 650 0.2, 650 0.4, 700 2.8 | [^s369] |
| picture and page list placement: nothing found reads a position | 600 and 650 0.2, 650 0.4, 700 2.8 | [^s328] |
| parameter group 3, a light's levels | 600 0.2, 700 2.8 | [^s392] |
| the battery routine: a converter mean turned into millivolts by the two words at `0x01F580`, answering both the hardware feature read's detail 1 and the battery level, with the cut off compared in it, [the battery](#the-battery) | 600 and 650 0.2 at `0x11184`, 650 0.4 and 665 0.5 at `0x130B6`, 700 2.8 at `0x0FBE6` | [^t-battery] |
| the battery level: base slot 15 group 5's pairs walked from level 0, with hysteresis, into state variable 9, [the battery](#the-battery) | 600 and 650 0.2 at `0x112C6`, 650 0.4 and 665 0.5 at `0x13218`, 700 2.8 at `0x0FD48` | [^t-battery] |
| `0x1F` band `0xE9`: the screen's light and panel, and a second light, by the low byte's nibbles, [actions](../../config-format/actions.md#on-arch-14-0x1f-band-0xe9-sets-the-screens-light-and-a-second-light) | 700 2.8 at `0x0F424`; 600 0.2 at `0x0F022`, whose second light's routine has no states 6 and 7 and one setter | [^r-e9-lights-f] |
| `0x3F` band `0xF0` nibble 1: the tilt switch armed in state variable 7, its interrupt enabled before sleep, event `0x17` when it fires, armed once at every start, [actions](../../config-format/actions.md#on-arch-14-0x3f-band-0xf0-nibble-1-arms-the-tilt-switch) | 700 2.8 at `0x0F16E`, 600 0.2 at `0x0E856` | [^r-tilt-arm-f] |
| the section seeker: `0x0B + 4 * slot` at `0x10B92`, its callers loading raw slots 3 to 17 as literals, so one scan of its call sites names every slot's consumer | 700 2.8; its address on the other builds, the 665's 0.5 among them, is in [the header records page](../../config-format/header-records.md#no-build-read-reaches-base-slot-0) | [^s35], [^s81] |
| the action dispatcher at `0x12F08`: a switch on a selector routes a pointer into one of four subsystem slots, the infrared one at `0x3BD` and `0x3BE` | 700 2.8 | [^s13] |
| every configuration byte read: one SPI read primitive at `0x1B9AC`, with its output twin at `0x1B984`, reached through two accessors, so the configuration is read a few bytes at a time and is never mapped | 700 2.8 | [^s13] |
| a reset key combination: before the keypad scan three key intersections are probed, and one executes the processor's `RESET` while its key is held, at `0x19120`, independent of any configuration; the other two gate whether that check runs | 700 2.8 | [^s13] |
| a cycle exact delay, a computed jump into a run of `NOP`s, at `0x10D00`, the infrared carrier's timing and the most called primitive | 700 2.8; at the same address on 600 0.2 | [^s13] |
| the infrared receive timebase, `TMR0` started and stopped around a learned edge, `0x19486` | 700 2.8 | [^s13] |
| port initialisation, every port's direction and level set in one block near the entry, `0x1B8CE` | 700 2.8 | [^s13] |

## The state variable seeder

At start the firmware writes each state variable's starting value, the `first` its record in the
configuration states, [state](../../config-format/state.md#a-variables-record), unless a checksum says the
variables already in memory are good, so a restart that keeps data memory keeps the running values. On the
600's and 650's 0.2 builds the seeder is at `0x16024`, called from the boot path at `0x14F9C`[^s283]. A
second call, at `0x0F390`[^s283], sits on a branch of the leading list's starter that, by one reading of the
650's 0.2 build, nothing takes, so whether it ever runs is not settled,
[usb.md](usb.md#write_misc-selector-0x0a-starts-an-entry-of-the-configuration)[^r-type-nibble]:

* **It runs only when a container validated**, the user container or the one at external `0x020000`[^s283].
* **The checksum** is an XOR seeded `0xA5` over the variable array from its nineteenth byte, so the clock
  and the firmware's own variables are outside it: 174 bytes from data `0xE22` on the 0.2 builds, 237 bytes
  from `0x912` on the Harmony 700's 2.8 and the Harmony 650's 0.4. A matching sum makes the loop store
  nothing, and every store restamps the sum; where it sits is [memory.md](memory.md)[^s283].
* **Then a paint**: `0xFE` over everything above the table's size, the fill
  [state](../../config-format/state.md#what-the-four-header-words-do) describes[^s283].
* **A user container that fails validation does not reload.** That path ends in the paint from byte 18,
  so the configuration's variables are erased rather than reloaded[^s283].
* **The 700 2.8 and the 650's 0.4 force a reload after a cache drop.** The drop sets a flag, `0x1E9` on the
  700 and `0x0E9` on the 0.4, which the next boot clears while spoiling the sum, at `0x1EC` and `0x0EC`, so
  the seeder reloads every variable. The 0.2 builds have no such flag[^s283][^s299], and neither has the 700's
  2.5[^t-cache-drop]. The Harmony 665's 0.5
  does it as the 0.4 does, at the same addresses[^t-arch14-write].

How the seeder differs on the Harmony One and the Harmony 525 is [state](../../config-format/state.md#a-variables-record).

## The battery

**The remote measures its batteries in millivolts, and the number it reports over USB is the number it judges
itself by.** One routine per build turns a converter reading into millivolts; the hardware feature read's battery
detail sends that routine's result, [the USB page](../../usb-protocol/commands.md#read_misc-and-live-ram-over-usb), and
the routine that keeps the battery level, state variable 9, calls the same routine and compares its result with the
curve in the configuration's parameter block, [state](../../config-format/state.md#base-slot-15-the-parameter-block).
So a reading over USB needs no scale of its own to be set against the remote's thresholds[^t-battery].

Two thresholds follow from it, one the configuration's and one the firmware's:

| | Harmony 600, 650 and 665 | Harmony 700 |
|---|---|---|
| Low Battery, on the fall to level 2 | 2101 to 2200 mV | 2376 to 2475 mV, off its charger |
| the second battery screen, on the fall to level 1 | 2026 to 2100 mV, a blank screen | 2026 to 2375 mV, "Please charge your remote", off its charger |
| level 0 | at or below 2025 mV, no screen entered | at or below 2025 mV, no screen entered |
| back out of level 2 | above 2525 mV | above 2525 mV |
| the firmware's cut off | below 1900 mV: one reading on 0.2, five in a row on 0.4 and 0.5 | below 2200 mV, five readings in a row on 2.8 |

The first four rows are Logitech's compiles: the curve they carry, one per model and the same in every build of
ours, and their answer to the level's fall, which tests variable 9 for equality, entering Low Battery where it is 2
and the second screen where it is 1, the 700's behind the charger flag at 0, and entering nothing where it is 0,
[the compiler page](compiler.md)[^s347][^s360][^t-harmony665-wiring][^t-battery]. So on the 600, 650 and 665 a reading
from 1900 to 2025 mV leaves the remote at level 0 with no screen entered for it and above the cut off. The last row
is a literal in each build's battery routine[^t-battery].

**The level.** Group 5 holds fourteen values, seven pairs. The walk starts at level 0 and takes each pair in turn: a
reading at or below its first value stops there; a reading between its two values goes up one level only where the
remote's level is already above, which is the hysteresis; a reading above the second goes on to the next pair. Seven
pairs passed is level 7. Every curve read ends in eight values of 3300, so a reading up to 3300 mV reaches level 3
at most, one above it goes straight to 7, and levels 4 to 6 are never taken.
The start sets the level to 7 and measures at once, so a remote started on
a low battery falls to its level and posts the fall at once[^t-battery]. The 700's 2.8 walks group 6
instead where its charger flag is set and variable 15 is 2; the 0.2, 0.4 and 0.5 builds walk group 5 alone, and in
the 700's compiles the two groups are equal[^t-battery][^s347].

**The cut off.** The battery routine compares its own millivolts with the build's literal, only where the scale's
first word is not erased and `PORTB` bit 1 reads clear. Below it, 0.2 sets a flag at the first reading; 0.4, 0.5 and
2.8 measure again, up to four more times after a short wait, and count. Where the main loop next goes to sleep with
the flag set or a count of five, it takes a sleep of its own in place of the ordinary one, with the timer 1, `PORTB`
change and INT2 interrupts turned off, where the ordinary sleep keeps timer 1's. Before it sleeps it clears both
lights' states and runs their routines, so the screen light and the second light go out, and the instruction after
the sleep restarts the remote, on 0.2, 0.4, 0.5 and 2.8 alike[^r-battery-sleep]. What wakes the remote from that sleep
is not read[^unchecked]. **On the cable the cut off does not act, by the image**: the USB poll keeps its host flag
only while `PORTB` bit 1 reads set, and switches the USB module off where it reads clear,
[state](../../config-format/state.md#variables-7-to-17-belong-to-the-firmware-too), and the cut off is skipped where
the bit is set; how the bit is wired is not checked[^r-battery-usb][^unchecked].

**The scale.** The routine takes a mean of the converter and computes `mean * A + ((mean * B) >> 16)`, `A` and `B`
the two words at `0x01F580` in the processor's page `0xFF`, which Logitech's client names battery tuning,
[memory](memory.md)[^s150]. On these builds the reader swaps the two bytes, so the words are stored high byte
first[^t-battery]. On the units read `A` is 4 on every one and `B` takes three values over four units, two of them
alike, about 4.0 to 4.3 mV a count, as on the Harmony One with its bytes the other way round[^r-battery-trim]. Where
`A` is erased the routine uses 1 and 0 and the cut off is never compared[^t-battery], so such a remote would report
its converter's raw mean as its millivolts and walk its curve with it; none of the units read has an erased
scale[^r-battery-trim].

**Which builds**: 600 and 650 0.2, 650 0.4, 665 0.5 and 700 2.8, the addresses in the routine table above and in the
test. The 700's 2.5 is not read[^unchecked].

## Safe mode

Safe mode is a second, smaller program the remote falls back on when its application or configuration
cannot be used.

* The safe mode **image** is in internal flash at `0xFE` `+0x1000`; the safe mode **configuration** is in
  external flash at `0x020000`, [memory.md](memory.md). On the Harmony One the arrangement is different,
  [its memory page](../harmony-one/memory.md).
* **The `-safe.bin` trap**: on this architecture the `*-safe.bin` file concordance writes when asked for
  the safe mode image holds the **application** truncated at 64 KiB, not a safe mode image: on a Harmony
  600 it is the first 65536 bytes of the 70336 byte application[^s23].
* Safe mode reports software type 4 over USB, the application 0,
  [the version block](../../usb-protocol/version-block.md)[^s87].
* The status screens a rejected configuration raises are the architecture's 35[^s244], and a failed
  validation re-arms rather than latching, unlike the Harmony One[^s253].
* **The status screens live in the safe mode configuration** at external `0x020000`, linked for that
  address[^s353]. One bit, data memory `0x68B` bit 4 on the 0.2 builds, chooses whether a read goes there
  or to the configuration at `0x030000`, and the status screen routine reads them from there with the
  configuration's verdict clear; **the thirty status screens a user configuration carries are not
  drawn**, as far as the 0.2 code reads[^s355].
* **What a configuration must pass is its three markers.** The checksum is checked only while setting
  `0x80`'s bit 0 is set, which it is not on the Harmony 600 and 650 read, so "Configuration Corrupted"
  can come from the configuration there only with that bit set[^s354]. A Harmony 650 ran a configuration
  that was the status screen library, moved, on those markers alone[^s354b].

The safe mode images read are 0.2 on the Harmony 600 and 650, 24320 bytes, 0.5 on the Harmony 665, 26688
bytes, and 2.3 on the Harmony 700, 29888 bytes, each verifying by its own header checksum. Everything below
holds on all four, at each image's own addresses[^t-status-byte].

### What runs at power on

**At every power on the bootloader starts safe mode, and safe mode starts the application.** The bootloader
never starts the application itself and never looks at the update status byte; whether to install and
whether to stay are safe mode's decisions[^r-boot-start][^t-status-byte]. In order:

1. **The bootloader scans the keypad**, twice, keeping the second. With "0" held, scan code `0x14`, it stays,
   as [the flash programmer](../../usb-protocol/bootloader.md#the-protocol). With Play held, `0x2C`, it enters
   safe mode without checking it. With neither, it enters safe mode where the safe mode image's two bytes
   `48 47` stand at `+0x1008`, and stays a programmer where they do not[^r-boot-start].
2. **Safe mode clears the update status byte unless the start came from the processor's `RESET`
   instruction**, which it tells by `RCON` bit 4. So a restart over USB keeps a pending install and taking the
   batteries out forgets it[^t-status-byte].
3. **With the status byte at 2 or 6 it installs** the application staged at external `0x000000`, 4 counting
   as 2 and 7 as 6, then stores 0, [installing firmware](#installing-firmware)[^t-status-byte].
4. **It scans the keypad again.** With OK held, `0x33`, Play, `0x2C`, or the key of scan code `0x06` it
   stays. Otherwise it checks the application's own header checksum at `0x9000` and jumps into it at
   `0x900A`, the only way out of safe mode into the application; an application that fails the check leaves it
   in safe mode, with a screen of its own drawn[^t-status-byte].
5. **Staying, it serves USB** until a host asks for a restart, the escape's `0x02` or `0x03`, and then executes
   `RESET`, so the start runs again from step 1 with the status byte kept[^t-status-byte].

**Holding "0", OK and the key of scan code `0x06` together restarts the remote**, tested before every scan
by the bootloader and by the application, so with those three held it never gets past the
bootloader[^r-boot-start][^s13]. Which key gives `0x06` is not known,
[the Harmony 600's keys](../../remotes/harmony-600/keys.md)[^unchecked].

### Entering and leaving it by hand

**So safe mode is entered by holding Play or OK while the batteries go in**, and holding "0" keeps the
bootloader instead. It is left by taking the batteries out and putting them back with no key held, as long as
the application verifies; a host leaves it by the escape's restart, or by setting the update status byte to 2
first, which installs the staged copy on the way[^t-status-byte][^r-boot-start]. **Holding Play put a remote of
each of the four models into safe mode, and a restart with no key held brought each back, and holding OK did the
same**[^r-safe-mode-play]. **The host's way out through the status byte ran on all four**: from safe mode, the
status byte set to 2 and the escape's restart had safe mode install the staged copy and start the application,
on a Harmony 600, 650, 665 and 700[^t-install-600-665][^t-install-650][^t-install-700]. Holding "0", and the
escape's restart from safe mode with the status byte left at 0, have not been tried on a remote of this
platform[^unchecked]. This said none of it had been tried<!--superseded--> until Play was, OK untried<!--superseded--> until it was, and the host's two ways out untried<!--superseded--> until the status byte's ran. The key names are the scan codes measured on the Harmony 600, which the 650's and
700's drawings take unchanged and whose columns were pressed on a Harmony 665,
[the Harmony 600's keys](../../remotes/harmony-600/keys.md); the bootloader's scan and every safe mode image's
and application's scan read are one routine, the same 210 instructions with only their addresses
moved[^r-keys-arch14].

### What safe mode answers on USB

**The application's framing, six of its seven commands and the escape**: version `0x10`, write flash `0x30`,
read flash `0x50`, erase `0xD0`, write misc `0xA0` and read misc `0xB0`. There is no `0x70`. The escape's
`0x01` clears the command state and `0x02` and `0x03` restart[^r-safe-usb][^t-status-byte].

* **Write misc** takes selectors 1, 2, 5, 6, 7, 8, `0x0A` and `0x0B`: 6 stores the update status byte, 7
  writes a byte of data memory, 2 clears two flag bits and sets a byte, what for is not read, and `0x0A`
  starts nothing[^r-safe-usb][^r-safe-misc][^t-status-byte].
* **Read misc** takes `0x0C`, 7, a byte of data memory, 6, the update status byte, and 1, which answers
  zero[^r-safe-usb].
* **Flash addresses go through a classifier of its own**: an address below `0x200000` is external flash, so
  the configuration at `0x030000` is read, erased and written with the commands a running remote takes, and
  an address on internal page `0xFE` or `0xFF` up to `+0xFFC0` is the processor's flash. By the image an erase
  there erases a row of the processor's flash with no floor, the bootloader's included; whether the processor
  protects any of it is not checked, and a write there is not read[^r-safe-usb][^unchecked].

**A Harmony 700 in safe mode took a configuration written by Logitech's software**, which is that route
measured once[^s295].

## Installing firmware

Nothing here writes the processor's flash. Two routes exist and both make the **remote** install:

1. **Reinstall what is staged**: set the update status byte to 2 and restart, and safe mode copies the
   application staged at external `0x000000`. Read on the 700's 2.3 safe mode image and run on a
   700[^s295b][^s295], and read on the 600's and 650's 0.2 and the 665's 0.5 safe mode images, which
   install the same way[^t-status-byte]. This said the 0.2 images carried part of the routine and were
   otherwise unread<!--superseded--> until they were read whole.
2. **Stage an image first**: Logitech's own unmodified image written into external `0x000000` to
   `0x020000`[^d18]; run on a 700, taking it from 2.5 to 2.8[^s297].

**Both routes have run on all four models, each install read back out of the processor afterwards and the
image it wrote byte for byte.** The second route installed 0.2 on a Harmony 600 and took a Harmony 650 from 0.2
to 0.4, each from safe mode, and installed 0.5 on a Harmony 665 and took a Harmony 700 from 2.5 to 2.8, each
from its application. The first route alone, from safe mode, put the staged copy back on all four, the
configuration in place afterwards[^t-install-600-665][^t-install-650][^t-install-700]. **A Harmony 650 and a
Harmony 665 hold no staged image that verifies as they come**, so the first route has nothing to install on
them until the second has staged one; the 600 keeps a copy of its application there and the 700 the image last
staged[^t-install-650][^t-install-600-665][^s281b].

**Where an install starts depends on the build the remote runs.** The status byte's handler is read in every
safe mode image and in every application build in [the table above](#routines-read-and-where), and this
library sets it from a running application only on the Harmony 700's 2.5 and 2.8 and the Harmony 665's 0.5,
`STATUS_BYTE_READ_ON_APPLICATION` in `packages/usb/src/rails.ts`; the 0.2 and 0.4 builds are read and not
admitted, a choice of this project and not a limit of the remote[^t-status-byte][^d62]. **So a Harmony 600, and a
Harmony 650 on 0.2 or 0.4, install from safe mode, which a person enters by holding Play or OK while the
batteries go in**, [entering it by hand](#entering-and-leaving-it-by-hand); the 665 and the 700 install from their
application as well[^t-install-600-665][^t-install-650][^t-install-700].

**An install copies at most up to internal `0x1EC00`**, where the settings store begins: the install
routine ends any copy there, so an application image can be at most 89088 bytes, `0x1EC00` less the
`0x9000` it loads at[^s295b]. The Harmony 700's 2.8, at 76672 bytes and ending at `0xFF` `+0xBB80`, is
well inside it[^s297].

**An interrupted install can be run again.** The install routine erases every page of the application
before it copies any, and it only reads the staged image, so a copy that stops part way leaves the safe
mode image resident, the application erased past the break and the staged copy as it was, which is the
state the same request starts from[^s295].

The rails and the named doors are in [usb.md](usb.md) and `packages/usb/src/rails.ts`.

### What a reset does

**A reset is three steps in this order**: the firmware where one is given, then a configuration, the model's
empty one or the person's own, then every delay the remote saved for itself cleared from its settings store,
`resetRemote`. The last step is this platform's own: a delay a person fixes through the remote's delay fixing
menu is kept in its settings store outside the configuration and read back at every start, so a configuration
written over it does not clear it, [the delay fixing menu](compiler.md#help-held-the-delay-fixing-menu)[^s303].
**A Harmony 600 held two at its reset**, a power on delay of 5 seconds and a delay between devices of half a
second, which the reset cleared and read back as predicted; a Harmony 650, 665 and 700 held none, so nothing was
cleared on them[^t-install-600-665][^t-install-650][^t-install-700].

* **The remote leaves the bus at the install's restart and comes back at another path**, so the configuration
  step finds it again by its product id; and the configuration's own restart takes it away once more, so the
  store is opened only once the remote answers again[^t-install-700].
* **A reset that stops part way runs again with the document it began with.** An empty document takes a new
  identifier each time it is made, and the identifier is built into the configuration, so an empty document made
  again builds other bytes than the write that stopped, and the rerun could not recognise its blocks; an
  application keeps the reset's document until the reset ends[^t-install-700].
* **A remote in safe mode is held to its adoption record and its document built before anything changes it**,
  since the configuration write is not asked anything in safe mode; its saved delays are read once it runs its
  application again, after the configuration[^t-install-650].

### How Logitech's client installs a package

**A package is a ZIP of three files**: `Data.xml`, `Region_2.EZUpgrade`, the application, and
`Region_3.EZHex`, the embedded configuration, 7115 bytes. `Data.xml` lists the two regions in the order they
are written, region 3 first and region 2 second, and marks region 2 alone for a restart. Logitech's 0.4
package for the Harmony 650 and 2.8 package for the Harmony 700 have that shape, each naming its own skin, 72
and 66[^r-packages].

**The client checks one thing against the remote: the skin.** MyHarmony refuses a package whose `Data.xml`
does not list the remote's skin, and compares nothing else[^r-client-skin-only]:

* **The flash part is never compared for this family.** `Data.xml` states an architecture and a flash part,
  and region 2's own header states `INTENDED` and `NOTINTENDED` lists with architecture, software type, skin
  and flash; the client reads none of them. A template can demand a flash part of its own, and the one these
  models share, skin 66's, demands none[^r-client-skin-only].
* **The two statements of the flash part disagree, in both packages**: region 2's header says `0x14:0x1C`,
  for software types 4 and 0, and `Data.xml` says `0x15:0x1C`[^r-packages]. Every unit read reports
  `15:1C`, [memory](memory.md)[^s295], and the 2.8 build's own table of flash parts accepts it[^s108]; a Harmony
  700 reporting it took the 2.8 image[^s297]. So the header's flash field is not a limit any install observes.
* **The package is chosen by skin too.** MyHarmony asks for the newest firmware of the remote's skin and offers
  none at all to skins 72 and 75, the Harmony 650 and the Harmony 665,
  [the version list](../../logitech/update-service.md#myharmonys-own-version-list).

**Both regions are written on every install, each through the whole firmware template**, skin 66's, which
the Harmony 600, 650, 665 and 700 share[^r-client-remotes-f]:

| region | what it is | written at | restart after |
|---|---|---|---|
| 3 | the embedded configuration, the status screen library [memory](memory.md) describes | external `0x020000` | no |
| 2 | the application, for safe mode to install | external `0x000000` | yes |

The template names the other regions' addresses too, the bootloader at internal `0xFE` `+0x0000`, safe mode at
`0xFE` `+0x1000`, the user configuration at `0x030000` and the log area at `0x1E0000`, and neither package
writes them[^r-client-skin-only]. The requests for one region, in order, are in
[usb.md](usb.md#logitechs-firmware-install-in-order). What a region write leaves behind: region 3 ends with the
update status byte at 2 and no restart, region 2 sets it to 0 again before its erase, and only region 2's
restart lets safe mode install.

**The client runs the same template on a remote in safe mode as on one running its application.** On the
Harmony 700's 2.3 safe mode image `WRITE_MISC`'s selector chain gives `0x0A` an arm that does nothing but what
every arm does, so the template's start upgrade request starts no entry there; `0x06` is the status byte and
`0x07` writes a byte of data memory, as in the application[^r-safe-misc]. The 600's and 650's 0.2 and the
665's 0.5 safe mode images have the same chain, and in all four the escape's `0x01` clears the command state
and is not a restart, [what safe mode answers](#what-safe-mode-answers-on-usb)[^t-status-byte]. What answer the
`0x0A` arm sends is not read[^unchecked]. This said the safe mode image's escape was not read<!--superseded-->
until it was.

## Saving the firmware as a file

**The application to save is the copy in the processor's own flash**, internal page `0xFE` `+0x9000` running
on into page `0xFF`, which the internal memory read reaches. Cut at the length its own header states, it
ends below `0xFF` `+0xBC00` on every build read, so below the settings store at `+0xEC00` and the identity
block at `+0xF400`: a saved copy holds neither the remote's identity nor a setting it saved, and nothing of
the configuration, which is in external flash. Cut that way, the application verifies whole on a Harmony 600
and a Harmony 650 at 0.2, a Harmony 665 at 0.5 and a Harmony 700 at 2.8[^t-firmware-read].

**The staging region is not a copy of what runs.** It holds a stored copy of the application on the 600,
nothing of one on the 650 and the 665 as they come, until an install stages one, and on the 700 the image last
staged, which runs only once an install has taken it, [memory](memory.md)[^s281b][^s297][^t-harmony-665][^t-install-650][^t-install-600-665].

**A copy in the processor's flash can fail its own checksum.** A Harmony 700 that arrived stuck in safe mode
held 2.5 at `0x9000` with one page differing from the image staged beside it, and the copy verified only after
the reinstall[^s295][^t-firmware-read]. The header's checksum is the safe mode image's own test of an
application, so a saved copy is checked whole the same way before it is kept as firmware.

## Not checked

* The Harmony 700's 2.8 build compared with the 0.2 builds routine by routine[^unchecked]. Why the 600's
  and 650's 0.2 builds differ is read: one program, its code moved and its model number its own[^s392].
  This listed "Why builds of the same version differ between the 600 and 650"<!--superseded--> as not
  checked until then.
* This listed safe mode entry with OK held as never tried<!--superseded--> until it was, and entry by Play<!--superseded--> until it was[^r-safe-mode-play]. This listed the 600's and 650's safe mode handling of the status byte<!--superseded-->, and
  the 600's, 650's and 665's safe mode selector chain and escape, as not checked until all four images were
  read.
* Which key gives scan code `0x06`, and whether the processor protects its own flash from a safe mode
  erase[^unchecked].
* The 0.4 package's validator and clock routines[^unchecked].
* Logitech's firmware template sent to a remote: no install of a package by Logitech's client has been
  observed, so the order of regions and requests above is the client's and the template's, and what the
  remote does with a region 3 written while its application runs is not measured[^unchecked]. What safe mode
  does with the escape's `0x01` and the start upgrade request is read in all four safe mode images, above, and
  not sent; an install without either went through from safe mode on a Harmony 600 and 650 and from the
  application on a Harmony 665 and 700, [usb.md](usb.md#logitechs-firmware-install-in-order)[^t-install-600-665][^t-install-650][^t-install-700].
  This listed what safe mode answers to both as not measured<!--superseded--> until the images were read and the
  installs ran without them.

## The USB stack inside the firmware

Addresses in this section are the Harmony 700 2.8 image unless stated otherwise, read in its
firmware[^s19].

### Attach

```
16e08: MOVLW 0x14      16e2c: MOVLW 0x1a      16e30: MOVLW 0x1c
16e0a: MOVWF UCFG      16e2e: MOVWF UEP1      16e32: MOVWF UEP2
```

* `UCFG = 0x14`: `UPUEN` set, so the internal pull-ups are used and no external resistor is
  involved; `FSEN` set, so full speed; `UTRDIS` clear, so the on-chip transceiver;
  **`PPB = 00`, so ping-pong buffering is off**, which fixes the buffer descriptor table
  layout at four bytes per endpoint direction from `0x400`.
* `UEP1 = 0x1A`: `EPHSHK`, `EPCONDIS`, `EPINEN`. Handshaking on, control transfers refused,
  **IN only**.
* `UEP2 = 0x1C`: `EPHSHK`, `EPCONDIS`, `EPOUTEN`. **OUT only.**

Both agree with the endpoint descriptors, and the agreement is three-way: the buffer
descriptor for endpoint 1 OUT at `0x408` is **never touched anywhere in the image**, which is
what `UEP1` with `EPOUTEN` clear implies and what an endpoint descriptor set with no EP1 OUT
requires[^s19].

`UCON` bit 3, `USBEN`, is set at `0x17294`, which is the attach[^s19].

### The report buffers

```
16e36: MOVLW 0x40   -> BD2OUT_CNT  0x411   64 byte capacity
16e3a: MOVLW 0x28   -> BD2OUT_ADRL 0x412
16e3e: MOVLW 0x04   -> BD2OUT_ADRH 0x413   buffer at 0x0428
16e42: MOVLW 0x88   -> BD2OUT_STAT 0x410   UOWN set, hardware may fill it now
16e48: MOVLW 0x68   -> BD1IN_ADRL  0x40E
16e4c: MOVLW 0x04   -> BD1IN_ADRH  0x40F   buffer at 0x0468
16e50: MOVLW 0x40   -> BD1IN_STAT  0x40C   UOWN clear, firmware keeps it
```

**Every command the host sends lands at data address `0x0428`, and every response is built at
`0x0468`.** The two buffers are adjacent and 64 bytes each. The ownership bits are the right
way round: the OUT descriptor is handed to the serial interface engine immediately, the IN
descriptor is held by the firmware until it has something to send[^s19].

### From buffer to handler

The buffers are only ever reached through FSR, so `pic18_trace.py` cannot see them; the path
was found through the accessors instead, using `pic18_xref.py` to walk callers[^s19].

| Address | What it is |
|---|---|
| `0x17332` | returns `0x0428`, the OUT buffer address |
| `0x17344` | returns `0x0468`, the IN buffer address |
| `0x1737A` | returns `BD2OUT_CNT`, so how many bytes arrived |
| `0x1736A` | rewinds the OUT cursor and clears its count |
| `0x17380` | rewinds the IN cursor and clears its count |
| `0x172C6` | reads the next byte from the current packet |
| `0x172DA` | appends a byte to the response and increments `BD1IN_CNT` |
| `0x0BAFC` | copies a received packet out of the OUT buffer |
| `0x0BD0A` | **the command entry point**, called from `0x1715E` and `0x171E8` |

The interrupt service routine is `0x1AD80` to `0x1AF00`: eight reads of `UIR` between
`0x1ADE0` and `0x1AE4E`, each followed by a bit test, dispatching on the interrupt source[^s19].

### The command handlers

What each command of [the command table](../../usb-protocol/commands.md#the-command-table) runs, on the two
builds read for it. A handler sets the state variable and parses its arguments; the executor the main loop
reaches for that state does the work[^s19][^t-usb-firmware].

| command | name | state | handler, 700 2.8 | handler, 600 0.2 | executor, 700 2.8 |
|---|---|---|---|---|---|
| `0x10` | GET_VERSION | 1 | `0x0BDFE` | `0x0BD68` | `0x0C906` |
| `0x30` | WRITE_FLASH | 2 | `0x0C21A` | `0x0C184` | `0x0D30C`, through the test before the chain |
| `0x50` | READ_FLASH | 4 | `0x0C266` | `0x0C1D0` | `0x0C982` starts a chunk, `0x0D3A8` finishes one |
| `0x70` | START_IRCAP | 5 | `0x0C2B2` | `0x0C21C` | `0x0CB1E`, a branch to the shared transmitter at `0x0D2E0` |
| `0xD0` | ERASE_FLASH | 8 | `0x0C2D6` | `0x0C240` | `0x0CB4A` |
| `0xA0` | WRITE_MISC | 9 | `0x0C364` | `0x0C2CE` | `0x0CB6E` |
| `0xB0` | READ_MISC | 10 | `0x0C4CE` | `0x0C432` | `0x0CB92` |
| `0x05` | the escape's internal continuation | 13 | `0x0C500` | `0x0C464` | `0x0CC46` |

Two states have an executor and no command: 3, a write transfer that has finished, at `0x0C95C`, and 6 and 7,
learning stopped, at `0x0CB20`[^s19][^s175].

**The state variable** is at `0xEC9` on the 700 2.8 and `0x1C1` on the 600 0.2. While a flash write is in
progress, state 2, the dispatch goes to a two entry chain accepting `0x40` and `0xF0`, at `0x0C55C` on the 700
and `0x0C4C0` on the 600[^s19][^t-usb-firmware].

[^s281b]: Read in the firmware. [Section 281](../../../docs/findings.md#s281)
[^s392]: Read in the firmware. [Section 392](../../../docs/findings.md#s392)
[^s23]: Measured on a unit. [Section 23](../../../docs/findings.md#s23)
[^s281]: Measured on a unit. [Section 281](../../../docs/findings.md#s281)
[^s30]: Read in the firmware. [Section 30](../../../docs/findings.md#s30)
[^s295]: Measured on a unit. [Section 295](../../../docs/findings.md#s295)
[^s298]: Measured on a unit. [Section 298](../../../docs/findings.md#s298)
[^s297]: Measured on a unit. [Section 297](../../../docs/findings.md#s297)
[^s5]: Read in the firmware. [Section 5](../../../docs/findings.md#s5)
[^s10]: Read in the firmware. [Section 10](../../../docs/findings.md#s10)
[^s4]: Read in the firmware. [Section 4](../../../docs/findings.md#s4)
[^s295c]: Stated by Logitech, by their service. [Section 295](../../../docs/findings.md#s295)
[^s192]: Read in the firmware. [Section 192](../../../docs/findings.md#s192)
[^s281c]: Read in the firmware. [Section 281](../../../docs/findings.md#s281)
[^s282]: Read in the firmware. [Section 282](../../../docs/findings.md#s282)
[^s283]: Read in the firmware. [Section 283](../../../docs/findings.md#s283)
[^s299]: Read in the firmware. [Section 299](../../../docs/findings.md#s299)
[^s97]: Read in the firmware. [Section 97](../../../docs/findings.md#s97)
[^s298b]: Read in the firmware. [Section 298](../../../docs/findings.md#s298)
[^s304]: Read in the firmware. [Section 304](../../../docs/findings.md#s304)
[^s303]: Read in the firmware. [Section 303](../../../docs/findings.md#s303)
[^s305]: Read in the firmware. [Section 305](../../../docs/findings.md#s305)
[^s310]: Read in the firmware. [Section 310](../../../docs/findings.md#s310)
[^s284]: Read in the firmware. [Section 284](../../../docs/findings.md#s284)
[^s295b]: Read in the firmware. [Section 295](../../../docs/findings.md#s295)
[^s297b]: Read in the firmware. [Section 297](../../../docs/findings.md#s297)
[^s276]: Read in the firmware. [Section 276](../../../docs/findings.md#s276)
[^s332]: Read in the firmware. [Section 332](../../../docs/findings.md#s332)
[^t-transition-walk]: Read in the firmware. [The test](../../../tests/firmware/test_transition_walker.py)
[^s354]: Read in the firmware. [Section 354](../../../docs/findings.md#s354)
[^s355]: Read in the firmware. [Section 355](../../../docs/findings.md#s355)
[^s365]: Read in the firmware. [Section 365](../../../docs/findings.md#s365)
[^s367]: Read in the firmware. [Section 367](../../../docs/findings.md#s367)
[^s387]: Read in the firmware. [Section 387](../../../docs/findings.md#s387)
[^s368]: Read in the firmware. [Section 368](../../../docs/findings.md#s368)
[^s369]: Read in the firmware. [Section 369](../../../docs/findings.md#s369)
[^s328]: Read in the firmware. [Section 328](../../../docs/findings.md#s328)
[^s13]: Read in the firmware. [Section 13](../../../docs/findings.md#s13)
[^s35]: Read in the firmware. [Section 35](../../../docs/findings.md#s35)
[^s81]: Read in the firmware. [Section 81](../../../docs/findings.md#s81)
[^s87]: Read in the firmware. [Section 87](../../../docs/findings.md#s87)
[^s244]: Measured in configurations. [Section 244](../../../docs/findings.md#s244)
[^s253]: Read in the firmware. [Section 253](../../../docs/findings.md#s253)
[^s353]: Measured in configurations. [Section 353](../../../docs/findings.md#s353)
[^s354b]: Measured on a unit. [Section 354](../../../docs/findings.md#s354)
[^d18]: Chosen by this project. [Decision 18](../../../docs/decisions.md#d18)
[^d62]: Chosen by this project. [Decision 62](../../../docs/decisions.md#d62)
[^unchecked]: Not checked.
[^s19]: Read in the firmware. [Section 19](../../../docs/findings.md#s19)
[^t-usb-firmware]: Read in the firmware. [The test](../../../tests/usb_protocol/test_usb_firmware.py)
[^s175]: Read in the firmware. [Section 175](../../../docs/findings.md#s175)
[^s286]: Read in the firmware. [Section 286](../../../docs/findings.md#s286)
[^r-restart-arm]: Read in the firmware. The Harmony 650's 0.2 build: selector `0x0A`'s arm at `0x0C3AC` sets the command state at `0x1C1` to `0x0B` and queues the two instructions through `0x0E650`; the Harmony 600's 0.2 and the Harmony 700's 2.5 hold the same instructions at `0x0C3AC`, and the Harmony 650's 0.4, the Harmony 665's 0.5 and the Harmony 700's 2.8 at `0x0C448`, their command state at `0xEC9`.
[^r-band-b0]: Read in the firmware. The Harmony 650's 0.2 build: the `0x3F` ladder sends an operand high byte below `0xD0`, tested at `0x0EDC8`, to its lowest band at `0x0EE36`, which takes one from `0xB0`, stores the operand's low byte and calls `0x0F35C`, which starts that entry through the base slot 8 lookup at `0x0F32C`, bounded by the list's count.
[^r-restart-ack]: Read in the firmware. The Harmony 650's 0.2 build: the `0x07` ladder's arm for low byte `0xF4` at `0x0F2E2` calls `0x0D268`, and the main loop's state chain from `0x0C684` sends state `0x0C` to state 9's executor at `0x0CAB0`, which answers `0xF0 0xA0`; on the Harmony 700's 2.8 the arm is at `0x0F738` and calls `0x0D404`, and the state chain from `0x0C720` sends states 9 and `0x0C` to `0x0CB6E`, which sends `0xF0` and `0xA0`.
[^r-ir-one-reader]: Read in the firmware. The Harmony 650's 0.2 build: of the nineteen calls of the section seeker at `0x18020`, the one that loads 5 is at `0x16592`, in the record loader at `0x1658A`, which takes the group at `0x71D` and the code at `0x71E`; the loader is called from `0x128B0` alone, in the queue's service after its picker at `0x12030`, which copies the picked entry's group and code there. The worker at `0x11D58`, which puts an entry of two bytes into the queue, is called from the `0x7D` arm at `0x11D7E`, the `0x7C` arm at `0x11DA0`, the `0x67` arm at `0x11DC6` and the routine at `0x11DF4`, twice, each of which is called once, from the action interpreter's opcode ladder at `0x0E912`, `0x0E92E`, `0x0ED44` and, for the `0x3F` band from `0xD0`, `0x0EE04`. The Harmony 600's 0.2 has the same calls at the same addresses. Found by a whole image disassembly's calls and branches; a computed jump, and an infrared address assembled without the seeker, would not show there.
[^r-650-carrier]: Read in the firmware. The Harmony 650's 0.2 build: the record loader's class 1 arm at `0x165E4` compares the period with 256000 at `0x16604` and keeps it and the on time as two `u16` at `0x3E3`; the class dispatch at `0x11C8A` sends class 1 to `0x19650`, which adds 125 to each, divides by 250 at `0x1A204`, writes the period's quotient less one to `PR2` at `0x1968A` and the on time's to `CCPR1L` at `0x19768` while a flash plays, with `CCP1CON` `0x0C` at `0x196DA`. The add and the divide are at `0x19662` on the Harmony 600's 0.2, `0x1AA78` on the Harmony 650's 0.4, `0x1AC28` on the Harmony 665's 0.5 and `0x1AF3E` on the Harmony 700's 2.8.
[^r-class1-word]: Read in the firmware. The word routine at `0x196EE` on the Harmony 600's and 650's 0.2 writes `CCPR1L` from `0x3DF` at `0x19768` for a flash or clears it at `0x19772` for a pause, takes 6 off the duration, and from `0x19780` stops timer 0, subtracts the duration from what the timer has counted and writes it back, setting the overflow flag at `0x197A8` where that leaves no borrow, the duration already past. With every address masked the 77 instructions around the timer's read are the same at `0x1AB04` on the 650's 0.4, `0x1ACB4` on the 665's 0.5 and `0x1AFCA` on the 700's 2.8; each build reaches it through the call at `0x09828` in its interrupt handler, made once `INTCON` shows timer 0's overflow and enable.
[^r-650-send-wait]: Read in the firmware. The Harmony 650's 0.2 build: the arms at `0x11DA0`, `0x11D7E` and `0x11DC6` for `0x7C`, `0x7D` and `0x67` feed the worker at `0x11D58`, which pushes and compares nothing; the scan is `0x11EA2`, the picker `0x12030` and the tick `0x122B6`, run from `0x126CA` once in a hundred passes of the timer routine at `0x18A62`; a running delay between devices sets bit 1 of `0x3DC` at `0x12858`, and the service routine returns before picking while it is set, at `0x126D4`. The Harmony 600's 0.2 holds the same bytes from `0x11C1C` to `0x12900` but one call target. The worker of the Harmony 650's 0.4 and the Harmony 665's 0.5, from `0x11F22`, tests bit 6 at `0x11F3E` and compares with 100 at `0x11FDC`, as the Harmony 700's 2.8 does at `0x12FF2` and `0x13090`.
[^r-type-nibble]: Read in the firmware. The Harmony 650's 0.2 build: `0x0F35C` clears `0xD36` and, after an empty switch on the stored configuration type, tests it and branches to `0x0F3CA` when it is zero, which by this reading is always, so the instructions from `0x0F374`, the call at `0x0F390` among them, are skipped; no jump or call lands inside them.
[^t-harmony-665]: Measured on a unit. [The test](../../../tests/harmony_600_650_700/test_harmony_665.py)
[^t-classifier]: Read in the firmware. [The test](../../../tests/firmware/test_findings.py)
[^t-arch14-write]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_arch14_write_target.py)
[^t-cache-drop]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_harmony_700_cache_drop.py)
[^t-status-byte]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_harmony_700_status_byte.py)
[^t-learn]: Read in the firmware. [The test](../../../packages/usb/test/write/learn.test.ts)
[^t-firmware-read]: Measured on a unit. [The test](../../../packages/remote/test/read/firmware.test.ts)
[^r-e9-lights-f]: Read in the firmware. The Harmony 700's 2.8 build from the `0x1F` ladder's `0xE9` arm at `0x0F424` through `0x0EC52` to the screen's routine at `0x0FE48` and the second light's at `0x10118`, and the Harmony 600's 0.2 build from its arm at `0x0F022` through `0x0E862` to `0x11394` and `0x11654`; the addresses of each step are the actions page's.
[^r-tilt-arm-f]: Read in the firmware. The Harmony 700's 2.8 build from the `0x3F` ladder's `0xF0` arm at `0x0F16E` through `0x0EC1A` to `0x0FAD4`, with the sleep routine at `0x1AA9A` and the start's call at `0x16234`, and the Harmony 600's 0.2 build from `0x0E856` to `0x11072`, with the start's call at `0x14FA0`; the addresses of each step are the actions page's.
[^t-battery]: Read in the firmware. [The test](../../../packages/remote/test/read/battery.test.ts)
[^s347]: Measured in configurations. [Section 347](../../../docs/findings.md#s347)
[^s360]: Measured in configurations. [Section 360](../../../docs/findings.md#s360)
[^s150]: Stated by Logitech, in their client. [Section 150](../../../docs/findings.md#s150)
[^r-battery-usb]: Read in the firmware. The Harmony 700's 2.8 build: the USB poll sets its host flag `0x0B0` at `0x16FF2` when its state at `0x3AB` reaches 4, a host having assigned an address, and clears it at `0x16F7A` where it finds `PORTB` bit 1 clear, tested with `BTFSS` at `0x16F36`, and on that branch, where `UCON`'s enable bit is set, calls `0x1ADC0` from `0x16FA4`, which clears `UCON` and `UIE`; the battery routine at `0x0FBE6` compares its cut off only where the same bit reads clear. The same poll tests the bit at `0x155F8` on the Harmony 600's and 650's 0.2, calling `0x194E4` from `0x1565E` for the same clear, and at `0x16D20` on the 650's 0.4 and the 665's 0.5, and their battery routines compare the cut off only where the bit reads clear, `0x112B0` on 0.2 and `0x131E2` on 0.4 and 0.5.
[^r-battery-sleep]: Read in the firmware. The low battery sleep clears the screen light's state and runs its routine, then the second light's, turns off the timer 1, `PORTB` change and INT2 interrupts, and ends in `SLEEP` and `RESET`: at `0x1940E` on the Harmony 600's and 650's 0.2, lights through `0x11394` and `0x11654`, `SLEEP` and `RESET` at `0x1943C` and `0x1943E`; at `0x1A824` on the 650's 0.4 and `0x1A9D4` on the 665's 0.5, lights through `0x132E6` and `0x135B6`, `SLEEP` and `RESET` at `0x1A852` and `0x1A854` and at `0x1AA02` and `0x1AA04`; at `0x1AB56` on the 700's 2.8, lights through `0x0FE48` and `0x10118`, `SLEEP` and `RESET` at `0x1AB84` and `0x1AB86`.
[^r-battery-trim]: Measured on a unit. The processor's page `0xFF` read off a Harmony 600 and a Harmony 650 once each, off a Harmony 665 twice and off a Harmony 700 six times, equal each time, the four bytes at `0x01F580`: `00 04 05 E2` on the 600 and the 650, `00 04 1E 1E` on the 665 and `00 04 55 98` on the 700.
[^t-harmony665-wiring]: Measured in configurations. [The test](../../../packages/config/test/families/harmony-600-650-700/harmony665.test.ts)
[^s108]: Read in the firmware. [Section 108](../../../docs/findings.md#s108)
[^r-packages]: Stated by Logitech. Logitech's 0.4 package for the Harmony 650 and 2.8 package for the Harmony 700, each a ZIP of `Data.xml`, `Region_2.EZUpgrade` and `Region_3.EZHex`: `Data.xml`'s `Intended` block gives skin 72 and 66 respectively, architecture 14 and flash `0x15:0x1C`, and its `ORDER` lists region 3 and then region 2, region 2 alone with `RESET` true; region 2's header gives `INTENDED` entries for architecture 14, software types 4 and 0, the package's skin and flash `0x14:0x1C`, and `NOTINTENDED` entries for architectures 2, 3 and 6 to 11 and for software types 3 and 1 on architectures 12 and 14; `Region_3.EZHex` is 7115 bytes of container with no header.
[^r-client-skin-only]: Stated by Logitech, in their client. MyHarmony's driver: the rom manager, which for a firmware package of this kind refuses one whose `Data.xml` skin list lacks the unit's skin and otherwise builds one script per order element from the named template; the package reader, which takes from `Data.xml` the skins and, per order element, its name, region, version and restart flag; the upgrade file reader, which takes the data and nothing else from region 2, its `INTENDED` and `NOTINTENDED` accessors having no caller; the dependency manager, which stores the region's version and never uses it; the remote description, which compares a template's model id with the unit's, and its flash id and flash maker only where the template states them; and skin 66's firmware upgrade template, which states model 66 and architecture 14, no flash part, and the six region addresses.
[^r-client-remotes-f]: Stated by Logitech, in their client. MyHarmony's driver configuration resource, its list of remotes, whose entry of model 66 names skins 66, 69, 71, 72, 73, 74 and 75 and gives them one set of templates, the firmware upgrade template among them; the unit's model id is looked up from its skin in that list, and the template manager gives a unit the templates of its model.
[^r-safe-misc]: Read in the firmware. The Harmony 700's 2.3 safe mode image, in internal page `0xFE`: `WRITE_MISC`'s parse at `0x0392A` reads five bytes into `0xD09`, `0xD0B`, `0xD0A`, `0xD0D` and `0xD0C`, and the chain on `0xD09` from `0x0396C` sends `0x0B` to `0x039FE`, `0x0A` to `0x039F6`, `0x08` to `0x039EE`, `0x05` to `0x039DE`, `0x07` to `0x039CA`, which writes `0xD0D` to the data address `0xD0B:0xD0A` through `FSR0`, `0x06` to `0x039B6` and `0x02` to `0x0399A`, and `0x01` to `0x03992`; the arms at `0x039F6`, `0x039FE` and `0x039EE` set `0xD02` to 1 and branch out, which every arm does.
[^r-boot-start]: Read in the firmware. The bootloader in internal page `0xFE` read off a Harmony 600, 650, 665 and 700, the same bytes below `+0x054A` but for the reset vector's target and the version byte at `+0x0017`, which equals the safe mode image's version on each, `0x02`, `0x02`, `0x05` and `0x23`; the 665's differs from the 600's in that byte alone. The reset vector reaches a loop calling `+0x0700` on every page, which scans the keypad through `+0x0360` twice, sends `0x14` to a status of 6 and the USB service loop from `+0x075E`, `0x2C` to `GOTO 0x100A` at `+0x0744`, and otherwise reads `+0x1008` by `TBLRD` in `+0x0782`, entering `0x100A` from `+0x074E` on `48 47` and the service loop with a status of 9 otherwise. The only transfers out of the 4 KiB are those two, command `0xFF`'s `GOTO 0x100A` at `+0x026A` and the interrupt vectors' `GOTO 0x9400` and `0x9800`; nothing reads data `0x100`, and the one `RCON` routine, at `+0x0EF8`, has no caller. Before each scan `+0x0378` drives `PORTE` bit 1, `PORTE` bit 4 and `PORTD` bit 2 low in turn, reads `PORTB` bits 5, 7 and 6, and executes `RESET` at `+0x038C` when all three read low.
[^r-keys-arch14]: Read in the firmware. The scan at `+0x02FE` to `+0x050A` of each bootloader drives lines 0 to 6 on `PORTE` bits 0 to 6, 7 to 9 on `PORTA` bits 3 to 5 and 10 to 13 on `PORTD` bits 0 to 3, reads a low `PORTB` bit 4 to 7 as return 1 to 4, and gives `4 * line + return`; so `0x14` is line 4 and return 4, `0x2C` line 10 and return 4, `0x33` line 12 and return 3, `0x06` line 1 and return 2. With addresses set aside its 210 instructions are those of the scan in every safe mode image, `0x6114` on the 600 and 650, `0x6A8E` on the 665 and `0x74CE` on the 700, and in the applications, `0x17792` on the 600's and 650's 0.2, `0x18ECE` on the 650's 0.4, `0x1929C` on the 665's 0.5 and `0x190F6` on the 700's 2.8, where the 0.2 application's three key test is at `0x177AA` and its `RESET` at `0x177BE`.
[^r-safe-usb]: Read in the firmware. The safe mode images in internal page `0xFE` read off a Harmony 600, 650, 665 and 700: the command chain at `0x26E6` on the 600 and 650, `0x3754` on the 665 and `0x37F6` on the 700 takes `0x10`, `0x30`, `0x50`, `0xD0`, `0xA0` and `0xB0`, the escape's chain after it takes 1, 2 and 3, and no case is `0x70`; the read misc chain at `0x2D72`, `0x3DE6` and `0x3E82` takes `0x0C`, 7, 6 and 1. The flash classifier at `0x1C80`, `0x2CEE` and `0x2D90`, called by erase, write and read, admits a high byte below `0x20` as external flash and `0xFE` or `0xFF` with an offset up to `0xFFC0` as internal; erase sends an internal address to a row erase, `EECON1` `0x14`, at `0x66DC` on the 600 and 650, `0x7056` on the 665 and `0x7CBA` on the 700, with no floor.
[^t-install-600-665]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/install-600-665-runs.test.ts)
[^t-install-650]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/install-650-runs.test.ts)
[^t-install-700]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/install-700-runs.test.ts)
[^r-safe-mode-play]: Measured on a unit. Play held while the batteries went in put a Harmony 600, 650, 665 and 700 each into safe mode, and a restart with no key held brought each back to its application; OK held while the batteries went in did the same on each of the four.
