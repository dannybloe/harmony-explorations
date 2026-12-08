# Harmony 665: firmware

The program a Harmony 665 runs. How the images are laid out and installed is the platform's, in
[the architecture's firmware page](../../architectures/harmony-600-650-700/firmware.md).

| image | version | what is known |
|---|---|---|
| application | 0.5 | in the version block and the product string, `Harmony Remote 0-0.5.0`; read out of the processor's own flash, 75968 bytes from `0x9000`, entry point `0x1B85E`, its own header checksum verifying over all of it, and the USB descriptor inside it stating skin 75 and that product string[^t-harmony-665] |
| safe mode image | 0.5 | at internal `0xFE` `+0x1000`, 26688 bytes, its checksum verifying[^t-harmony-665]; it stores the update status byte, installs and restarts as the other models' do, [safe mode](../../architectures/harmony-600-650-700/firmware.md#safe-mode)[^t-status-byte] |
| bootloader | | internal `0xFE` `+0x0000` to `+0x1000`, the Harmony 600's but for its version byte, `0x05` at `+0x0017` where the 600's has `0x02`[^r-boot-665]. This said it was not the Harmony 600's<!--superseded--> and not read until the two were compared |
| status screen library | | at external `0x020000`, 7115 bytes, the Harmony 600's section table byte for byte; it states skin 75, the 665's own, and was built on 2 February 2017, where the 600's states 71 and was built in 2009[^t-harmony-665] |

**0.2 is what the forum table in `MODELS_BY_SKIN` names for skin 75**, in the generated table in
[the README](README.md), so a remote runs a later build than that table lists.[^t-harmony-665] MyHarmony's own
version list names 0.5 for skin 75, with a download address naming 0.4,
[the update service page](../../logitech/update-service.md#myharmonys-own-version-list). MyHarmony skips
firmware for skin 75 altogether, so it installs nothing on a 665, [the same page](../../logitech/update-service.md#myharmonys-own-version-list).

**A 665 as it comes keeps no staged copy of its application**: its staging region at external `0x000000` held no
image that verifies, so a repair has nothing to put back until an install has staged one. **The 0.5 these libraries
install is a 665's own application**, read out of its processor and verified by its own checksum, since no
Logitech package of 0.5 is known. Installed from the application on 0.5, it was staged and installed by safe mode,
and a repair from safe mode then put the staged copy back, each read back out of the processor the image byte for
byte; after the install the 665 keeps that copy[^t-install-600-665]. Where an install may start is the
platform's, [installing firmware](../../architectures/harmony-600-650-700/firmware.md#installing-firmware).

## What a configuration write needs from 0.5

**A configuration write ends with the cache drop and the restart, and both are the firmware's**, so the writer
names the builds each was read in, [the architecture's USB page](../../architectures/harmony-600-650-700/usb.md).
In 0.5:

* **The cache drop**, `WRITE_MISC` selector `0x02`, is the drop of the 0.2 builds and of the Harmony 700's 2.8,
  instruction for instruction with only addresses moved: the arm at `0x0C3DA`, 2.8's address, walks the same four
  five byte cache records, clears the verdict bit at `0x68E` and sets the flag `0x37E` that the next `ERASE_FLASH`
  at `0x030000` reads to update setting `0x80`.[^t-cache-drop] **It also forces a reload of the state variables at
  the next start**, through the flag `0x0E9` read at `0x15FD4`, as the Harmony 650's 0.4 package does at the same
  addresses.[^t-arch14-write]
* **The restart**, the escape's `0x02`, sets the flag `0x1FF`, whose reader at `0x160DC` puts the top level mode to
  3, and mode 3 at `0x161BC` waits as 2.5's and 2.8's do and executes `RESET`.[^t-status-byte]
* **The update status byte**, `WRITE_MISC` selector 6, is 2.5's and 2.8's: the arm at `0x0C400` hands the packet's
  two bytes to the store at `0x1AA14`, which writes data memory `0x100` when the index is 0, and the start up
  routine at `0x1A90C` clears it only after a start that was not a `RESET` instruction.[^t-status-byte]
* **The external flash** is erased in 64 KiB blocks, SPI `0xD8` at `0x18F6C`, and the flash address classifier
  refuses a top byte of `0x20` or more, as on the other builds.[^t-arch14-write][^t-classifier]
* **Our record's place**, base slot 0, is read by nothing that names it: the section seeker at `0x18D1C` is called
  for raw slots 3 to 17 from nineteen sites and never for 0 or 1, and the one routine that addresses the
  container's header from a constant, `0x18D04`, is called by the seeker and the validator alone, so a build may
  carry our record on a 665, [our record](../../config-format/header-records.md).[^t-slot-0]

## How 0.5 relates to the other builds

**0.5 is closest to the Harmony 650's 0.4 package**: aligned instruction by instruction with the operands that
relocate set aside, about 97 in 100 of their instructions agree, and most of the routines read here sit at 0.4's
addresses; the section seeker is one that moved.[^r-against-04] **The settings store routines are the Harmony 700's 2.8's**, the version request's gate
with its third range `0xD0` to `0xD6` and the executors of `0x13 0xB2` and `0x14 0xB3` at 2.8's addresses, and the
store's manager instruction for instruction; against the 0.2 builds the manager differs in three constants of one
routine past the write, the table picker's bounds of eight slots a table, where 2.8 differs the same way. So the
settings write on 0.5 is the 0.2 builds' path with its data moved, from the parser to the reply and the append's
codes.[^t-arch14-write]

**Which transitions a state write fires is 0.4's and 0.2's**: the walker at `0x17866` and the setter at `0x17A9C`
are at 0.4's addresses, the action queue, its append and the list call at their own, and all of it is the 0.2
builds' walk instruction for instruction with its data moved, plus 0.4's skip of a record whose count reads
`0xFFFFFF`, [state.md](../../config-format/state.md#which-transitions-a-write-fires). So `-2` fires on every write
and `-3` on a change on the 665 as on the 650, and a device's input sent every time does on it what it does
there.[^t-transition-walk]

## What an application can do with the firmware

What these libraries let an application do with the Harmony 665's firmware, step by step. An application reads the
same answer per model from `capabilitiesOf`, in `firmwareSteps`, where every step but saving the firmware as a file
is a requirement and carries its status.

| step | offered | how, or why not |
|---|---|---|
| saving the firmware as a file | yes | `readFirmware` reads the application out of the processor's own flash from `0x9000`, stopping below the settings store, and keeps it only where its own checksum verifies[^t-firmware-read] |
| installing firmware | yes | `installFirmware` takes 0.5, the one version supported, and stages it for safe mode to install, and a configuration is always written after it[^t-install-600-665][^d18] |
| repairing a stuck remote | yes | `repairRemote` has safe mode put the staged copy back, keeping the configuration where the copy is the version it ran on and writing the person's document after it otherwise[^t-install-600-665][^d62] |
| resetting it | yes | `resetRemote`: the firmware where one is given, then an empty configuration or the person's own document, then every delay the remote saved for itself cleared[^t-install-600-665] |
| knowing its firmware state | yes | `firmwareState` tells the application from safe mode by the version block and compares the version with the newest known[^t-firmware-state] |

## Not checked

* This listed entering safe mode with OK held<!--superseded--> until Play and OK in and a restart with no key
  held out were tried and did what the image says[^r-safe-mode-play]. This listed Play as untried<!--superseded--> until
  then, and the bootloader
  and what the safe mode image does with the status byte<!--superseded--> until both were read.[^unchecked]
* The regions where 0.5 and 0.4 differ, what they change, and the configuration validator and clock routines of
  0.5.[^unchecked]
* Whether Logitech published a 0.5 package.[^unchecked]

[^t-harmony-665]: Measured on a unit. [The test](../../../tests/harmony_600_650_700/test_harmony_665.py)
[^t-cache-drop]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_harmony_700_cache_drop.py)
[^t-arch14-write]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_arch14_write_target.py)
[^t-transition-walk]: Read in the firmware. [The test](../../../tests/firmware/test_transition_walker.py)
[^t-status-byte]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_harmony_700_status_byte.py)
[^t-classifier]: Read in the firmware. [The test](../../../tests/firmware/test_findings.py)
[^t-slot-0]: Read in the firmware. [The test](../../../tests/firmware/test_base_slot_0_unread.py)
[^r-against-04]: Read in the firmware. The 0.5 application and the Harmony 650's 0.4 package decoded from `0x9010` to their ends and aligned as sequences of instructions, each with its call target, its `MOVFF` addresses and its banked register set aside: 97.2 percent of the two sequences match. The cache drop, the restart, the status byte's arm and the light levels' fallback sit at the same addresses in both, while the routines the drop's erase and the status byte's arm call, the settings store's lookup and write and the status byte's store and start up routine, sit `0x216` and `0x1B0` bytes higher in 0.5; the section seeker and the header seek, at `0x10B72` and `0x10B5A` in 0.4, are at `0x18D1C` and `0x18D04` in 0.5. The larger differing runs start around `0xD892`, `0x108CA`, `0x18A74` and `0x19FCE` in 0.4.
[^unchecked]: Not checked.
[^r-boot-665]: Read in the firmware. The internal page `0xFE` read off a Harmony 665 and a Harmony 600, compared byte for byte from `+0x0000` to `+0x1000`: they differ at `+0x0017` alone, the bootloader's version byte, which on each equals the version of the safe mode image above it.
[^r-safe-mode-play]: Measured on a unit. Play held while the batteries went in put a Harmony 600, 650, 665 and 700 each into safe mode, and a restart with no key held brought each back to its application; OK held while the batteries went in did the same on each of the four.
[^t-firmware-read]: Measured on a unit. [The test](../../../packages/remote/test/read/firmware.test.ts)
[^t-install-600-665]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/install-600-665-runs.test.ts)
[^d18]: Chosen by this project. [Decision 18](../../../docs/decisions.md#d18)
[^d62]: Chosen by this project. [Decision 62](../../../docs/decisions.md#d62)
[^t-firmware-state]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/firmware-state-runs.test.ts)
