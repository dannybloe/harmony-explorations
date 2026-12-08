# Harmony 700: firmware

The firmware is the program the remote runs; the configuration a person builds is only data it reads.
This page says which versions of that program a 700 runs and how a 700 installs one. The architecture's
part, how an image is laid out, what safe mode is and the `-safe.bin` naming trap, is in
[the architecture's firmware.md](../../architectures/harmony-600-650-700/firmware.md), and the images'
checksums are in `docs/checksums.md`.

## Versions

| version | what | evidence |
|---|---|---|
| **2.8** | Logitech's package `harmony_700_firmware_2_8__1_.hfw`: application 76672 bytes, entry `0x1BB38`, execution base `0x9000`; the descriptor names `Harmony Remote 0-2.8.0` and `bcdDevice` `0x1066`, [the transport](../../usb-protocol/transport.md). Installed and running on a 700 | [^s13], [^s297] |
| **2.5** | an application of 71552 bytes, run by a 700 and found in its staging region | [^s295], [^s298] |
| **2.3** | the safe mode image, 29888 bytes; the version a 700 in safe mode reports in its version block and product string, `Harmony Remote 4-2.3.0`, while its application is 2.8 | [^s295], [^t-firmware-state] |
| 2.5.0 | the forum table's newest, which is out of date | [^x-forum] |
| 2.8 | the version MyHarmony's own list, `VersionDbDefaults2.xml`, names for the 700, so the 2.8 package is the newest Logitech names; the image it names answers 404, as every image on that list does | [^x-versiondb] |

**The 2.8 build is the same program as the 0.2 builds at other addresses** where it has been compared:
its cache drop is the 0.2 drop relocated plus one flag[^s299]; its update status byte handler is
2.5's[^s298]; its restart is read[^s97]. The 2.8 image is also where this project's first firmware pass
and the action list interpreter were read[^s13][^s34].

**The 2.5 build's cache drop is the 0.2 builds' too, without that flag**: the same seven routines at its own
addresses, the arm and the erase handler where 0.2 has them, so a 700 still on 2.5 forces no reload after a
drop[^t-cache-drop]. Its restart is 2.8's[^s298].

**Read on the 2.8 build since**, all read in the firmware:

* **The clock and the boot**: the boot read of the configuration's build stamp fills the counter of time
  since the build at `0xF0F`, as on the other images[^s310]; the month end routine is at `0x150DA`, the same
  code as on every image, counting the day of the month from 0[^s322]; the state variables sit at
  `0x900 + n`[^s384], and the clock was read there over USB[^s386].
* **The validator** follows the end marker's address to the third marker as the 0.2 builds do, and gates
  the trailer checksum on a bit at `0x3A9` loaded from setting `0x80`[^s354]; the rest of its structure is
  at other addresses[^s257], and it is not read further for the status screens[^s355].
* **The display**: pixels go from the flash to the panel twice per pixel, no swap and no buffer, in the
  loop at `0x0E3A2`, with SSP1 the flash and SSP2 the panel[^s367]; the panel set up keeps both variants of
  the 0.2 builds and adds two more, not read further[^s387].
* **The charger test and the battery events**, in [hardware.md](hardware.md)[^s384]. The instruction rate
  is 4 million a second: a 4 MHz crystal through the PLL with the processor clock divided by three, 16 MHz,
  from the first pass's measurement and the configuration words of the processor, and a timer tick is
  1 ms[^s384][^s13].
* **The configuration's group 3 light**: its routine is the twin of group 1's, states 6 and 7 included,
  chooses between two setters, and drives `LATG` bit 0 by pulses, cleared at level 0, where the 0.2 build
  uses a PWM[^s392]. It is the second light of the configuration's `0x1F` band `0xE9`, the keypad's
  backlight, seen on a 700 on 2.8, [the band](../../config-format/actions.md#on-arch-14-0x1f-band-0xe9-sets-the-screens-light-and-a-second-light), [hardware.md](hardware.md). This said which
  light it is is not established<!--superseded--> until the band was read.
* **The tilt switch** is armed by the configuration's `3F F101` and by the firmware itself at every start,
  and its firing raises event `0x17`, [the band](../../config-format/actions.md#on-arch-14-0x3f-band-0xf0-nibble-1-arms-the-tilt-switch).
* **The settings command family** carries the 0.2 builds' gate plus a third range of command states,
  `0xD0` to `0xD6`[^s304], and a charger control, [usb.md](usb.md)[^s384]. Its settings write is the 0.2
  builds' path with its data moved, the store's tables eight slots each[^t-arch14-write].
* **Which transitions a state write fires**: on 2.5 and 2.8 alike, the 0.2 builds' walk instruction for instruction,
  every match firing, `-2` on any write and `-3` on a change, the action queue forty instructions; 2.5 with its
  data where 0.2's is, the walker at `0x16412`, and 2.8 with its data moved, the walker at `0x17A8E`, adding the
  skip of a record whose count reads `0xFFFFFF`,
  [state.md](../../config-format/state.md#which-transitions-a-write-fires)[^t-transition-walk].

**Logitech's software update service answers 404 for skin 66**[^s295]; the 2.8 package comes from a repair
site. MyHarmony takes a different route for this family, whose file name is unread, and whether Logitech
still serves firmware for it is not established[^s295].

## Installing firmware

Both of the architecture's install routes were first run on a 700, and both make the **remote** install:
nothing writes the processor's flash from the host. They have since run on the other three models of the
platform as well, [installing firmware](../../architectures/harmony-600-650-700/firmware.md#installing-firmware).
This said the 700 was the model both routes were run on<!--superseded--> until they ran on the others.

1. **Reinstall what is staged**: set the update status byte to 2 and restart, and the safe mode image copies
   the application staged at external `0x000000`. Read on the 2.3 safe mode image, and run on a 700 stuck
   in safe mode, which came back running 2.5[^s295].
2. **Stage an image first**: Logitech's own unmodified 2.8 image written into external `0x000000` to
   `0x020000`, then the reinstall; it took a 700 from 2.5 to 2.8[^s297], under this project's rule that
   only Logitech's own image is staged[^d18]. The way back to 2.5 is the same route[^s298].

**A 700 was taken from 2.8 to 2.5 and back by the second route, from its application**, the screen showing
"Upgrading" and then "Upgrade successful", and the return to 2.8 read back out of the processor the image byte
for byte; **from safe mode the first route then put the staged 2.8 back**, the configuration kept. A 700 installs
from its application on 2.5 or 2.8 or from safe mode[^t-install-700].

Logitech's own sequence for skin 66, `firmwareupgrade.xml`, sets the status byte, erases, writes, sets it to 2
and restarts as the second route does[^s297b], and wraps it in more: it opens with the escape's `0x01` and a
start upgrade request, and runs once for the package's embedded configuration at `0x020000` before it runs for
the application, [the order of requests](../../architectures/harmony-600-650-700/usb.md#logitechs-firmware-install-in-order).
The only check it makes against the remote is the skin, so the 2.8 package's two statements of a flash part
are never compared,
[how the client installs](../../architectures/harmony-600-650-700/firmware.md#how-logitechs-client-installs-a-package).
This said Logitech's sequence is the same five steps<!--superseded--> until the template was read whole. The
limit on what an install copies is the architecture's,
[its firmware.md](../../architectures/harmony-600-650-700/firmware.md).

## What an application can do with the firmware

What these libraries let an application do with the Harmony 700's firmware, step by step. An application reads the
same answer per model from `capabilitiesOf`, in `firmwareSteps`, where every step but saving the firmware as a file
is a requirement and carries its status.

| step | offered | how, or why not |
|---|---|---|
| saving the firmware as a file | yes | `readFirmware` reads the application out of the processor's own flash from `0x9000`, stopping below the settings store, and keeps it only where its own checksum verifies[^t-firmware-read] |
| installing firmware | yes | `installFirmware` takes 2.8, the one version supported, and stages it for safe mode to install, and a configuration is always written after it[^t-install-700][^d18] |
| repairing a stuck remote | yes | `repairRemote` has safe mode put the staged copy back, keeping the configuration where the copy is the version it ran on and writing the person's document after it otherwise[^t-install-700][^d62] |
| resetting it | yes | `resetRemote`: the firmware where one is given, then an empty configuration or the person's own document, then every delay the remote saved for itself cleared[^t-install-700] |
| knowing its firmware state | yes | `firmwareState` tells the application from safe mode by the version block and compares the version with the newest known[^t-firmware-state] |

## Not checked

* The 2.8 build's clock seeder and validator in full; the parts listed above are read[^s310][^s354]. This
  said "The 2.8 build's clock and validator routines"<!--superseded--> were not checked until those
  sections.
* Whether the 2.8 build queues the welcome tour's start, which the Off screen's mark waits for[^s386].
* This listed entering safe mode on a 700 with OK held<!--superseded--> as untried until Play and OK in and a
  restart with no key held out were tried and did what the image says,
  [the architecture's safe mode](../../architectures/harmony-600-650-700/firmware.md#entering-and-leaving-it-by-hand)[^t-status-byte][^r-safe-mode-play].
  This listed Play as untried<!--superseded--> until then.
* Why a 2.5 application can lose a page of program memory, as on the 700 that arrived in safe
  mode[^s295].

[^s13]: Read in the firmware. [Section 13](../../../docs/findings.md#s13)
[^s297]: Measured on a unit. [Section 297](../../../docs/findings.md#s297)
[^s295]: Measured on a unit. [Section 295](../../../docs/findings.md#s295)
[^s298]: Read in the firmware. [Section 298](../../../docs/findings.md#s298)
[^x-forum]: Stated by a third party. [The forum comparison table](https://harmony-remote-forum.de/harmony_compare.php)
[^x-versiondb]: Stated by Logitech, in their client. [MyHarmony's version list](https://files.myharmony.com/Assets/Firmware/VersionDbDefaults2.xml)
[^s299]: Read in the firmware. [Section 299](../../../docs/findings.md#s299)
[^t-cache-drop]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_harmony_700_cache_drop.py)
[^t-arch14-write]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_arch14_write_target.py)
[^t-transition-walk]: Read in the firmware. [The test](../../../tests/firmware/test_transition_walker.py)
[^s97]: Read in the firmware. [Section 97](../../../docs/findings.md#s97)
[^s34]: Read in the firmware. [Section 34](../../../docs/findings.md#s34)
[^s310]: Read in the firmware. [Section 310](../../../docs/findings.md#s310)
[^s322]: Read in the firmware. [Section 322](../../../docs/findings.md#s322)
[^s384]: Read in the firmware. [Section 384](../../../docs/findings.md#s384)
[^s386]: Measured on a unit. [Section 386](../../../docs/findings.md#s386)
[^s354]: Read in the firmware. [Section 354](../../../docs/findings.md#s354)
[^s257]: Read in the firmware. [Section 257](../../../docs/findings.md#s257)
[^s355]: Read in the firmware. [Section 355](../../../docs/findings.md#s355)
[^s367]: Read in the firmware. [Section 367](../../../docs/findings.md#s367)
[^s387]: Read in the firmware. [Section 387](../../../docs/findings.md#s387)
[^s392]: Read in the firmware. [Section 392](../../../docs/findings.md#s392)
[^s304]: Read in the firmware. [Section 304](../../../docs/findings.md#s304)
[^d18]: Chosen by this project. [Decision 18](../../../docs/decisions.md#d18)
[^s297b]: Stated by Logitech, in their client. [Section 297](../../../docs/findings.md#s297)
[^t-status-byte]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_harmony_700_status_byte.py)
[^r-safe-mode-play]: Measured on a unit. Play held while the batteries went in put a Harmony 600, 650, 665 and 700 each into safe mode, and a restart with no key held brought each back to its application; OK held while the batteries went in did the same on each of the four.
[^t-firmware-read]: Measured on a unit. [The test](../../../packages/remote/test/read/firmware.test.ts)
[^t-install-700]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/install-700-runs.test.ts)
[^d62]: Chosen by this project. [Decision 62](../../../docs/decisions.md#d62)
[^t-firmware-state]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/firmware-state-runs.test.ts)
