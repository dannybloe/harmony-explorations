# Harmony 600: firmware

The 600 runs firmware **0.2**. It is the same program as the Harmony 650's 0.2, built separately: the code
sits at slightly different addresses and the build reports its own model number, and nothing else
differs in meaning. Logitech names a newer version, 0.3, of which no copy is known to exist.

What the architecture's firmware is, how an image is laid out, what safe mode is, how a remote installs
firmware, and which routines have been read on which build, is
[the architecture's firmware.md](../../architectures/harmony-600-650-700/firmware.md). This page states
what is the 600's own.

## Versions

| version | what | evidence |
|---|---|---|
| **0.2** | the application, 70336 bytes, entry `0x1A26E`, execution base `0x9000`, read whole off a unit and verified by its own header checksum; safe mode 0.2, 24320 bytes | [^s23] |
| 0.2 | the forum table's newest seen, which is out of date | [^x-forum] |
| **0.3** | named for skin 71 by MyHarmony's own version list; the image it names answers 404, as every image on that list does | [^x-versiondb][^unchecked] |

**A newer version exists by Logitech's word and no copy of it is held.** The version list in MyHarmony
names 0.3 for skin 71, the 600 for the Americas, and has no entry for skin 73[^x-versiondb]; that the
image it names answers 404 is in no archive section or test yet[^unchecked]. Logitech's software update
service answers 404 for skin 71[^s295]. [Logitech's update service](../../logitech/update-service.md#myharmonys-own-version-list)
holds the whole list.

## The 600's 0.2 and the 650's 0.2

**One program in two builds**, 1395 bytes differing position by position, so an address read on one does
not transfer to the other without checking[^s281]. Which routines have been found identical on both is
the architecture's table of [routines read and where](../../architectures/harmony-600-650-700/firmware.md#routines-read-and-where).

**What the 1395 bytes are**: nearly all are code addresses that moved[^s392]. Two routines near the top
swap places, one of 232 bytes at `0x19E02` on the 600 and one of 228 at `0x19D12`. The 600's build carries
12 bytes the 650's lacks, two routines returning `0x74E` and `0x74F` that nothing calls, so everything from
the USB descriptors at `0x19EEA` up sits 12 bytes lower on the 650. The rest are references to moved code:
91 `CALL` and `GOTO` targets, 21 `MOVLW` literals and seven three byte pointers.

**What differs in meaning is the model number**: 71 in the version reply at `0x11964` and `0x1071` in the
USB device descriptor, against the 650's 72 and `0x1072`. So whatever draws the Off screen, or skips it,
is the same code on both remotes[^s392], [behaviour.md](behaviour.md).

## No charging events

**The 0.2 build posts no charging events**: none of `0x1E`, `0x1F`, `0x20` to `0x25` or `0x30`, the events
the Harmony 700's 2.8 raises from its charger test, as far as direct posts go. It reads `PORTB` bit 1 as
the cable's gate, as the 700 does. So the "Insert batteries" binding a 600 configuration carries is not
raised that way on this model[^s384].

## Safe mode and recovery

* **Safe mode is entered by holding Play or OK while the batteries go in**, and left by taking them out and
  putting them back with no key held; holding "0" instead keeps the bootloader. This is read in the 600's
  bootloader and its 0.2 safe mode image; Play or OK in and a restart with no key held out were tried and
  did that[^t-status-byte][^r-safe-mode-play]. This said it had not been tried<!--superseded-->
  until then, and OK untried<!--superseded--> until it was. How it works,
  the bootloader, the safe mode image and what it answers on USB are the architecture's,
  [its firmware.md](../../architectures/harmony-600-650-700/firmware.md#safe-mode).
* **The configuration can be read and written in safe mode**, with the same commands as on a running remote,
  and a host can restart it out of safe mode or ask it to install the stored copy first; read in the 0.2
  safe mode image, which installs as the Harmony 700's does[^t-status-byte]. This said the 600's safe mode
  image carried part of the reinstall routine and was otherwise unread<!--superseded--> until it was read whole.
* **The 600 keeps a copy of its application** in external flash at `0x000000`, the image a reinstall
  copies, [memory.md](memory.md). From safe mode the reinstall route, the status byte set and a restart, put
  that copy back on a 600, and the staging route installed 0.2 over it, each read back out of the processor the
  image byte for byte[^t-install-600-665]. This said the reinstall route had been run on the Harmony 700
  only<!--superseded--> until both ran on a 600.
* **A 600 installs from safe mode**, entered by hand with Play or OK held while the batteries go in: this
  library sets the status byte from a running application only on the Harmony 700's 2.5 and 2.8 and the
  Harmony 665's 0.5, and not on the 600's 0.2, whose handler is read,
  [where an install starts](../../architectures/harmony-600-650-700/firmware.md#installing-firmware)[^t-status-byte].

## What an application can do with the firmware

What these libraries let an application do with the Harmony 600's firmware, step by step. An application reads the
same answer per model from `capabilitiesOf`, in `firmwareSteps`, where every step but saving the firmware as a file
is a requirement and carries its status.

| step | offered | how, or why not |
|---|---|---|
| saving the firmware as a file | yes | `readFirmware` reads the application out of the processor's own flash from `0x9000`, stopping below the settings store, and keeps it only where its own checksum verifies[^t-firmware-read] |
| installing firmware | yes, from safe mode | `installFirmware` takes 0.2, the one version supported, and stages it for safe mode to install, and a configuration is always written after it[^t-install-600-665][^d18]. It starts from safe mode, which a person enters by holding Play or OK while the batteries go in; an install from a running application is admitted on the 2.5, 2.8 and 0.5 builds only, not the 600's 0.2[^t-status-byte] |
| repairing a stuck remote | yes | `repairRemote` has safe mode put the staged copy back, keeping the configuration where the copy is the version it ran on and writing the person's document after it otherwise[^t-install-600-665][^d62] |
| resetting it | yes | `resetRemote`: the firmware where one is given, then an empty configuration or the person's own document, then every delay the remote saved for itself cleared[^t-install-600-665] |
| knowing its firmware state | yes | `firmwareState` tells the application from safe mode by the version block and compares the version with the newest known[^t-firmware-state] |

## Not checked

* Why the 600's and 650's 0.2 builds were built apart: what differs between them is read, above, and is
  moved addresses, two routines nothing calls and the model number[^s392].
* What the routine swapped near the top of each build is for: the 228 byte one drives a pulse train on
  `LATG` bit 0 and has no direct caller[^s392].
* This listed safe mode entry with OK held as untried<!--superseded--> until it was[^r-safe-mode-play]. This listed what the 600's safe
  mode does with an update status byte of 2<!--superseded--> as not checked until the image was read.

[^s23]: Measured on a unit. [Section 23](../../../docs/findings.md#s23)
[^x-forum]: Stated by a third party. [The comparison table of harmony-remote-forum.de](https://www.harmony-remote-forum.de/harmony_compare.php)
[^x-versiondb]: Stated by Logitech. [MyHarmony's firmware version list](https://files.myharmony.com/Assets/Firmware/VersionDbDefaults2.xml)
[^unchecked]: Not checked.
[^t-status-byte]: Read in the firmware. [The test](../../../tests/harmony_600_650_700/test_harmony_700_status_byte.py)
[^s295]: Stated by Logitech, by their service. [Section 295](../../../docs/findings.md#s295)
[^s281]: Read in the firmware. [Section 281](../../../docs/findings.md#s281)
[^s392]: Read in the firmware. [Section 392](../../../docs/findings.md#s392)
[^s384]: Read in the firmware. [Section 384](../../../docs/findings.md#s384)
[^r-safe-mode-play]: Measured on a unit. Play held while the batteries went in put a Harmony 600, 650, 665 and 700 each into safe mode, and a restart with no key held brought each back to its application; OK held while the batteries went in did the same on each of the four.
[^t-firmware-read]: Measured on a unit. [The test](../../../packages/remote/test/read/firmware.test.ts)
[^t-install-600-665]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/install-600-665-runs.test.ts)
[^d18]: Chosen by this project. [Decision 18](../../../docs/decisions.md#d18)
[^d62]: Chosen by this project. [Decision 62](../../../docs/decisions.md#d62)
[^t-firmware-state]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/firmware-state-runs.test.ts)
