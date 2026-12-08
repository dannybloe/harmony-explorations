# Harmony 650: firmware

What the 650 runs and how it would be recovered. The architecture's part, how an image is laid out, what
safe mode is, the `-safe.bin` naming trap and which routines are read on which build, is in
[the architecture's firmware.md](../../architectures/harmony-600-650-700/firmware.md).

## Versions

Two builds exist for the 650, both in
[the architecture's table of builds](../../architectures/harmony-600-650-700/firmware.md#builds):

* **0.2**, which a 650 read over USB runs: application 70336 bytes, entry `0x1A262`, safe mode 24320
  bytes[^s281].
* **0.4**, the newest Logitech published, in a firmware package of theirs: application 75392 bytes, entry
  `0x1B658`[^s30]. A forum's table names 0.2 as the newest, which is out of date.

**Logitech's software update service does not serve this model**: it answers 404 for skin 72, so the
0.4 package is the only published image[^s295c].
**MyHarmony skips firmware for skin 72 altogether**, so it installs nothing on a 650, not even one in safe
mode, [the version list](../../logitech/update-service.md#myharmonys-own-version-list). How Logitech's client
installs a package where it does is the architecture's,
[how the client installs](../../architectures/harmony-600-650-700/firmware.md#how-logitechs-client-installs-a-package);
the 0.4 package states the same two flash parts the 700's does, and the client compares neither.

**The 0.4 installs on a 650 from 0.2 by the architecture's route**, staged and installed by safe mode, the remote
coming back in its application on 0.4 with the firmware read out of its processor the package's application byte
for byte, and the configuration it held left in place and running. The embedded configuration read off a 650 on 0.2 is
the 0.4 package's region 3 byte for byte, so writing the application alone leaves nothing of the package
unwritten.[^t-install-650]

## The 650's 0.2 is not the 600's 0.2

**One program in two builds.** 1395 bytes differ position by position, 67333 of 70336 sit at the same
address, and a run near the top is shifted twelve bytes lower on the 650. So an address read on the 600
does not transfer to the 650 without checking[^s281].

**Why they differ is read, and it is not the panel**: nearly every differing byte is a code address that
moved. Two routines near the top swap places, one of 232 bytes sitting 240 bytes lower on the 650 and
the other, 228 bytes, 232 higher; the 600's build carries 12 bytes the 650's lacks, two routines nothing
calls, so everything from the USB descriptors up sits 12 bytes lower on the 650; the rest are 91 `CALL`
and `GOTO` targets, 21 `MOVLW` literals and seven three byte pointers following that code, and the header
checksum word. **What differs in meaning is the model number the build reports**, 72 on the 650 and 71 on
the 600 in the version reply, and the USB device descriptor's release number, `0x1072` against
`0x1071`[^s392]. The drawing path the panel is fed by is byte for byte the same code on both
builds[^s387]. This page said why the builds differ was not checked and that "the colour panel is the
obvious suspect"<!--superseded--> until section 392 read it.

Which routines are read on the 650's 0.2, and which of them were compared with the 600's, is the
architecture's
[table of routines](../../architectures/harmony-600-650-700/firmware.md#routines-read-and-where).

## The end of a configuration write in 0.4

**A configuration write ends with two commands the firmware owns, the cache drop and the restart, and 0.4 has
both as the builds the configuration writer names have them**, so what the writer reads a build for is read in
0.4. Which builds the writer names is
[the architecture's USB page](../../architectures/harmony-600-650-700/usb.md#write-standing).

* **The cache drop**, `WRITE_MISC` selector `0x02`, is the 0.2 builds' drop instruction for instruction with only
  addresses moved, as on the Harmony 700's 2.8 and the Harmony 665's 0.5: the arm at `0x0C3DA` walks the four five
  byte cache records from `0x17546`, clears the verdict bit at `0x68E` and sets the flag `0x37E` that the next
  `ERASE_FLASH` at `0x030000` reads, at `0x0C2D6`, to update setting `0x80` through the settings store's lookup at
  `0x0FFA4` and its write at `0x10100`. It also sets the flag `0x0E9`, which forces a reload of the state variables
  at the next start.[^t-cache-drop][^t-arch14-write]
* **The restart**, the escape's `0x02`, sets the flag `0x1FF`, whose reader at `0x160DC` puts the top level mode at
  `0x399` to 3, and mode 3 at `0x161BC` waits and executes `RESET` at `0x161DA`.[^t-status-byte]
* **The update status byte**, `WRITE_MISC` selector 6, is the Harmony 700's: the arm at `0x0C400` hands the
  packet's two bytes to the store at `0x1A864`, which writes data memory `0x100` when the index is 0, and the start
  up routine at `0x1A75C` clears it only after a start that was not a `RESET` instruction.[^t-status-byte]

The entry points and the restart sit at the Harmony 665's 0.5 addresses; the settings store's routines sit
`0x216` bytes and the status byte's store and start up routine `0x1B0` bytes lower than 0.5's, each followed in
0.4's own image.[^t-cache-drop][^t-status-byte]

## Which transitions a state write fires, in 0.4

**0.4 fires the same transitions as 0.2**: every transition of a variable's record is tested in order and every
match fires, `-2` on any write and `-3` on a change, and the walk, its setters, the action queue's forty places
and the list call are 0.2's instruction for instruction with their data moved, the walker at `0x17866` and the
setter at `0x17A9C`, [state.md](../../config-format/state.md#which-transitions-a-write-fires). One thing is
added: a record whose count reads `0xFFFFFF`, as an erased one would, is not walked. So a device's input sent
every time, which rests on `-2`, does on a 650 running 0.4 what it does on 0.2.[^t-transition-walk]

## Safe mode and recovery

* **Safe mode is entered by holding Play or OK while the batteries go in**, and left by taking them out and
  putting them back with no key held; holding "0" instead keeps the bootloader. The 650's 0.2 safe mode
  image is the 600's with its code moved, and installs as the Harmony 700's does: the status byte stored by
  selector 6, the install at `0x01A80` called once from `0x0107E`, and a restart on the escape's `0x02` or
  `0x03`; the configuration can be read and written in it with the commands of a running remote. Read in the
  image[^t-status-byte]; entering it with Play or OK and leaving it by a restart with no key held were tried on
  a 650 and did that[^r-safe-mode-play], and so did an install from it, below, [the architecture's
  firmware.md](../../architectures/harmony-600-650-700/firmware.md#safe-mode). This said its selector 6
  handler and its escape handler were **unread**<!--superseded--> until the image was read whole, and the rest
  of safe mode untried<!--superseded--> until the install ran from it.
* **A 650 installs from safe mode**, entered by hand with Play or OK held while the batteries go in: this
  library sets the status byte from a running application only on the Harmony 700's 2.5 and 2.8 and the
  Harmony 665's 0.5, and not on the 650's 0.2 or 0.4, whose handlers are read,
  [where an install starts](../../architectures/harmony-600-650-700/firmware.md#installing-firmware)[^t-status-byte].
  From safe mode the staging route took a 650 from 0.2 to 0.4, and the reinstall route, the status byte set and
  a restart, then put the staged 0.4 back, each read back out of the processor the image byte for
  byte[^t-install-650]. This said the reinstall route had been run on the Harmony 700 only<!--superseded--> until
  both ran on a 650.
* **A 650 as it comes has no staged application to reinstall**: its external block at zero is erased apart from
  a copy of its identity, [memory.md](memory.md)[^s281], and held no image that verifies before the install. So a
  repair has nothing to put back until an install has staged one; after the install the 650 keeps the 0.4 it
  staged[^t-install-650]. This said a reinstall needing an image staged first had not been tried<!--superseded-->
  until it ran.
* Entering safe mode on this model with Play held was tried and left the application as it was, a restart with
  no key held bringing it back[^r-safe-mode-play]. This said it had **not** been tried<!--superseded--> until
  then. On the Harmony 525 it destroys the
  application, [its firmware page](../../architectures/harmony-5xx/firmware.md); on this platform the safe mode
  image copies nothing unless the update status byte asks for an install, and that byte is cleared at a power
  on[^t-status-byte].

## What an application can do with the firmware

What these libraries let an application do with the Harmony 650's firmware, step by step. An application reads the
same answer per model from `capabilitiesOf`, in `firmwareSteps`, where every step but saving the firmware as a file
is a requirement and carries its status.

| step | offered | how, or why not |
|---|---|---|
| saving the firmware as a file | yes | `readFirmware` reads the application out of the processor's own flash from `0x9000`, stopping below the settings store, and keeps it only where its own checksum verifies[^t-firmware-read] |
| installing firmware | yes, from safe mode | `installFirmware` takes 0.4, the one version supported, and stages it for safe mode to install, and a configuration is always written after it[^t-install-650][^d18]. It starts from safe mode, which a person enters by holding Play or OK while the batteries go in; an install from a running application is admitted on the 2.5, 2.8 and 0.5 builds only, not the 650's 0.2 or 0.4[^t-status-byte] |
| repairing a stuck remote | yes | `repairRemote` has safe mode put the staged copy back, keeping the configuration where the copy is the version it ran on and writing the person's document after it otherwise[^t-install-650][^d62] |
| resetting it | yes | `resetRemote`: the firmware where one is given, then an empty configuration or the person's own document, then every delay the remote saved for itself cleared[^t-install-650] |
| knowing its firmware state | yes | `firmwareState` tells the application from safe mode by the version block and compares the version with the newest known[^t-firmware-state] |

## Not checked

* The 0.4 package's validator and clock routines[^unchecked]. Its toggle update, pixel loop and queued program
  run are located and not compared[^s365][^s367][^s369]; this listed its walker too until the walk was
  compared, above.
* Whether the 0.4 build differs from 0.2 in anything a person sees[^unchecked].
* How a 650 behaves in safe mode on a unit beyond entering it with Play or OK, leaving it by a restart and
  installing from it[^r-safe-mode-play][^t-install-650][^unchecked]. This listed entering it with OK<!--superseded--> until it was tried, and an install from it<!--superseded--> until one ran. This listed what the 650's
  safe mode does with a status byte of 2<!--superseded--> as not checked until the image was read.

[^s281]: Measured on a unit. [Section 281](../../../docs/findings.md#s281)
[^s30]: Read in the firmware. [Section 30](../../../docs/findings.md#s30)
[^s295c]: Stated by Logitech, by their service. [Section 295](../../../docs/findings.md#s295)
[^s392]: Read in the firmware. [Section 392](../../../docs/findings.md#s392)
[^s387]: Read in the firmware. [Section 387](../../../docs/findings.md#s387)
[^unchecked]: Not checked.
[^t-cache-drop]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_harmony_700_cache_drop.py)
[^t-status-byte]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_harmony_700_status_byte.py)
[^t-arch14-write]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_arch14_write_target.py)
[^t-transition-walk]: Read in the firmware. [The test](../../../tests/firmware/test_transition_walker.py)
[^s365]: Read in the firmware. [Section 365](../../../docs/findings.md#s365)
[^s367]: Read in the firmware. [Section 367](../../../docs/findings.md#s367)
[^s369]: Read in the firmware. [Section 369](../../../docs/findings.md#s369)
[^r-safe-mode-play]: Measured on a unit. Play held while the batteries went in put a Harmony 600, 650, 665 and 700 each into safe mode, and a restart with no key held brought each back to its application; OK held while the batteries went in did the same on each of the four.
[^t-install-650]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/install-650-runs.test.ts)
[^t-firmware-read]: Measured on a unit. [The test](../../../packages/remote/test/read/firmware.test.ts)
[^d18]: Chosen by this project. [Decision 18](../../../docs/decisions.md#d18)
[^d62]: Chosen by this project. [Decision 62](../../../docs/decisions.md#d62)
[^t-firmware-state]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/firmware-state-runs.test.ts)
