# Harmony 700: firmware

The firmware is the program the remote runs; the configuration a person builds is only data it reads.
This page says which versions of that program a 700 runs and how a 700 installs one. The architecture's
part, how an image is laid out, what safe mode is and the `-safe.bin` naming trap, is in
[the architecture's firmware.md](../../architectures/harmony-600-650-700/firmware.md).

## Versions

| version | what |
|---|---|
| **2.8** | Logitech's package `harmony_700_firmware_2_8__1_.hfw`: application 76672 bytes, entry `0x1BB38`, execution base `0x9000`; the descriptor names `Harmony Remote 0-2.8.0` and `bcdDevice` `0x1066`, [the transport](../../usb-protocol/transport.md). Installs and runs on a 700 |
| **2.5** | an application of 71552 bytes, found running on a 700 and in its staging region |
| **2.3** | the safe mode image, 29888 bytes; the version a 700 in safe mode reports in its version block and product string, `Harmony Remote 4-2.3.0`, while its application is 2.8 |
| 2.5.0 | the forum table's newest, which is out of date |
| 2.8 | the version MyHarmony's own list, [`VersionDbDefaults2.xml`](https://files.myharmony.com/Assets/Firmware/VersionDbDefaults2.xml), names for the 700, so the 2.8 package is the newest Logitech names; the image it names answers 404, as every image on that list does |

**The 2.8 build is the same program as the 0.2 builds at other addresses** where it has been compared:
its cache drop is the 0.2 drop relocated plus one flag; its update status byte handler is
2.5's; its restart is read. Its action list interpreter is read too.

**The 2.5 build's cache drop is the 0.2 builds' too, without that flag**: the same seven routines at its own
addresses, the arm and the erase handler where 0.2 has them, so a 700 still on 2.5 forces no reload after a
drop. Its restart is 2.8's.

**Read on the 2.8 build**:

* **The clock and the boot**: the boot read of the configuration's build stamp fills the counter of time
  since the build at `0xF0F`, as on the other images; the month end routine is at `0x150DA`, the same
  code as on every image, counting the day of the month from 0; the state variables sit at
  `0x900 + n`, and a read over USB finds the clock there.
* **The validator** follows the end marker's address to the third marker as the 0.2 builds do, and gates
  the trailer checksum on a bit at `0x3A9` loaded from setting `0x80`; the rest of its structure is
  at other addresses, and it is not read further for the status screens.
* **The display**: pixels go from the flash to the panel twice per pixel, no swap and no buffer, in the
  loop at `0x0E3A2`, with SSP1 the flash and SSP2 the panel; the panel set up keeps both variants of
  the 0.2 builds and adds two more, not read further.
* **The charger test and the battery events**, in [hardware.md](hardware.md). The instruction rate
  is 4 million a second: a 4 MHz crystal through the PLL with the processor clock divided by three, 16 MHz,
  by the processor's configuration words, and a timer tick is 1 ms.
* **The configuration's group 3 light**: its routine is the twin of group 1's, states 6 and 7 included,
  chooses between two setters, and drives `LATG` bit 0 by pulses, cleared at level 0, where the 0.2 build
  uses a PWM. It is the second light of the configuration's `0x1F` band `0xE9`, the keypad's
  backlight, seen on a 700 on 2.8, [the band](../../config-format/actions.md#on-arch-14-0x1f-band-0xe9-sets-the-screens-light-and-a-second-light), [hardware.md](hardware.md).
* **The tilt switch** is armed by the configuration's `3F F101` and by the firmware itself at every start,
  and its firing raises event `0x17`, [the band](../../config-format/actions.md#on-arch-14-0x3f-band-0xf0-nibble-1-arms-the-tilt-switch).
* **The settings command family** carries the 0.2 builds' gate plus a third range of command states,
  `0xD0` to `0xD6`, and a charger control, [usb.md](usb.md). Its settings write is the 0.2
  builds' path with its data moved, the store's tables eight slots each.
* **Which transitions a state write fires**: on 2.5 and 2.8 alike, the 0.2 builds' walk instruction for instruction,
  every match firing, `-2` on any write and `-3` on a change, the action queue forty instructions; 2.5 with its
  data where 0.2's is, the walker at `0x16412`, and 2.8 with its data moved, the walker at `0x17A8E`, adding the
  skip of a record whose count reads `0xFFFFFF`,
  [state.md](../../config-format/state.md#which-transitions-a-write-fires).

**Logitech's software update service answers 404 for skin 66**; the 2.8 package comes from a repair
site. MyHarmony does not ask that service: it reads its own version list, which names 2.8 for skin 66, and the image
the list names answers 404, [MyHarmony's own version list](../../logitech/update-service.md#myharmonys-own-version-list).

## Installing firmware

Both of the architecture's install routes make the **remote** install: nothing writes the processor's flash from
the host. They work on all four models of the platform,
[installing firmware](../../architectures/harmony-600-650-700/firmware.md#installing-firmware).

1. **Reinstall what is staged**: set the update status byte to 2 and restart, and the safe mode image copies
   the application staged at external `0x000000`. Read on the 2.3 safe mode image; it brings a 700 stuck in
   safe mode back running its staged 2.5.
2. **Stage an image first**: Logitech's own unmodified 2.8 image written into external `0x000000` to
   `0x020000`, then the reinstall; it takes a 700 from 2.5 to 2.8. The way back to 2.5 is the same route.

**The second route runs from a 700's application, from 2.8 to 2.5 and back**: the screen shows "Upgrading" and then
"Upgrade successful", and the installed image reads back out of the processor byte for byte. **From safe mode the
first route puts the staged 2.8 back**, the configuration kept. A 700 installs from its application on 2.5 or 2.8 or
from safe mode.

**Safe mode is entered by holding Play or OK while the batteries go in**, and left by a restart with no key held,
alike on the Harmony 600, 650, 665 and 700,
[entering and leaving it by hand](../../architectures/harmony-600-650-700/firmware.md#entering-and-leaving-it-by-hand).

Logitech's own sequence for skin 66, `firmwareupgrade.xml` in their client, sets the status byte, erases, writes,
sets it to 2 and restarts as the second route does, and wraps it in more: it opens with the escape's `0x01` and a
start upgrade request, and runs once for the package's embedded configuration at `0x020000` before it runs for
the application, [the order of requests](../../architectures/harmony-600-650-700/usb.md#logitechs-firmware-install-in-order).
The only check it makes against the remote is the skin, so the 2.8 package's two statements of a flash part
are never compared,
[how the client installs](../../architectures/harmony-600-650-700/firmware.md#how-logitechs-client-installs-a-package).
The limit on what an install copies is the architecture's,
[its firmware.md](../../architectures/harmony-600-650-700/firmware.md).

## What an application can do with the firmware

What the SDK lets an application do with the Harmony 700's firmware, step by step. An application reads the
same answer per model from `capabilitiesOf`, in `firmwareSteps`.

| step | offered | how, or why not |
|---|---|---|
| saving the firmware as a file | yes | `readFirmware` reads the application out of the processor's own flash from `0x9000`, stopping below the settings store, and keeps it only where its own checksum verifies |
| installing firmware | yes | `installFirmware` takes 2.8, the one version supported, and stages it for safe mode to install, and a configuration is always written after it |
| repairing a stuck remote | yes | `repairRemote` has safe mode put the staged copy back, keeping the configuration where the copy is the version it ran on and writing the person's document after it otherwise |
| resetting it | yes | `resetRemote`: the firmware where one is given, then an empty configuration or the person's own document, then every delay the remote saved for itself cleared |
| knowing its firmware state | yes | `firmwareState` tells the application from safe mode by the version block and compares the version with the newest known |

## Not known

* The 2.8 build's clock seeder and validator in full; the parts listed above are read.
* Whether the 2.8 build queues the welcome tour's start, which the Off screen's mark waits for.
* Why a 2.5 application can lose a page of program memory, as on a 700 found stuck in safe mode.
