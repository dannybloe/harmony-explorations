# Harmony 600: firmware

The 600 runs firmware **0.2**. It is the same program as the Harmony 650's 0.2, built separately: the code
sits at slightly different addresses and the build reports its own model number, and nothing else
differs in meaning. Logitech names a newer version, 0.3, of which no copy is known to exist.

What the architecture's firmware is, how an image is laid out, what safe mode is, how a remote installs
firmware, and which routines have been read on which build, is
[the architecture's firmware.md](../../architectures/harmony-600-650-700/firmware.md). This page states
what is the 600's own.

## Versions

| version | what |
|---|---|
| **0.2** | the application, 70336 bytes, entry `0x1A26E`, execution base `0x9000`, its own header checksum verifying over all of it; safe mode 0.2, 24320 bytes |
| 0.2 | the newest a forum's table knows, which is out of date |
| **0.3** | named for skin 71 by MyHarmony's own version list; the image it names answers 404, as every image on that list does |

**A newer version exists by Logitech's word and no copy of it is known.** The version list in MyHarmony,
`VersionDbDefaults2.xml` on Logitech's file server, names 0.3 for skin 71, the 600 for the Americas, and
has no entry for skin 73. Logitech's software update service answers 404 for skin 71.
[Logitech's update service](../../logitech/update-service.md#myharmonys-own-version-list) holds the whole
list.

## The 600's 0.2 and the 650's 0.2

**One program in two builds**, 1395 bytes differing position by position, so an address read on one does
not transfer to the other without checking. Which routines are identical on both is the architecture's
table of [routines read and where](../../architectures/harmony-600-650-700/firmware.md#routines-read-and-where).

**What the 1395 bytes are**: nearly all are code addresses that moved. Two routines near the top swap
places, one of 232 bytes at `0x19E02` on the 600 and one of 228 at `0x19D12`. The 600's build carries
12 bytes the 650's lacks, two routines returning `0x74E` and `0x74F` that nothing calls, so everything from
the USB descriptors at `0x19EEA` up sits 12 bytes lower on the 650. The rest are references to moved code:
91 `CALL` and `GOTO` targets, 21 `MOVLW` literals and seven three byte pointers.

**What differs in meaning is the model number**: 71 in the version reply at `0x11964` and `0x1071` in the
USB device descriptor, against the 650's 72 and `0x1072`. So whatever draws the Off screen, or skips it,
is the same code on both remotes, [behaviour.md](behaviour.md).

## No charging events

**The 0.2 build posts no charging events**: none of `0x1E`, `0x1F`, `0x20` to `0x25` or `0x30`, the events
the Harmony 700's 2.8 raises from its charger test, as far as direct posts go. It reads `PORTB` bit 1 as
the cable's gate, as the 700 does. So the "Insert batteries" binding a 600 configuration carries is not
raised that way on this model.

## Safe mode and recovery

* **Safe mode is entered by holding Play or OK while the batteries go in**, and left by taking them out and
  putting them back with no key held; holding "0" instead keeps the bootloader. This is read in the 600's
  bootloader and its 0.2 safe mode image, and entering and leaving it this way works alike on the Harmony
  600, 650, 665 and 700. How it works, the bootloader, the safe mode image and what it answers on USB are
  the architecture's, [its firmware.md](../../architectures/harmony-600-650-700/firmware.md#safe-mode).
* **The configuration can be read and written in safe mode**, with the same commands as on a running remote,
  and a host can restart it out of safe mode or ask it to install the stored copy first; read in the 0.2
  safe mode image, which installs as the Harmony 700's does.
* **The 600 keeps a copy of its application** in external flash at `0x000000`, the image a reinstall
  copies, [memory.md](memory.md). From safe mode the reinstall route, the status byte set and a restart, puts
  that copy back on a 600, and the staging route installs 0.2 over it, each leaving the image in the processor
  byte for byte.
* **A 600 installs from safe mode**, entered by hand with Play or OK held while the batteries go in: the SDK
  sets the status byte from a running application only on the Harmony 700's 2.5 and 2.8 and the Harmony
  665's 0.5, and not on the 600's 0.2, whose handler is read,
  [where an install starts](../../architectures/harmony-600-650-700/firmware.md#installing-firmware).

## What an application can do with the firmware

What the SDK lets an application do with the Harmony 600's firmware, step by step. An application reads the
same answer per model from `capabilitiesOf`, in `firmwareSteps`.

| step | offered | how, or why not |
|---|---|---|
| saving the firmware as a file | yes | `readFirmware` reads the application out of the processor's own flash from `0x9000`, stopping below the settings store, and keeps it only where its own checksum verifies |
| installing firmware | yes, from safe mode | `installFirmware` takes 0.2, the one version supported, and stages it for safe mode to install, and a configuration is always written after it. It starts from safe mode, which a person enters by holding Play or OK while the batteries go in; an install from a running application is admitted on the 2.5, 2.8 and 0.5 builds only, not the 600's 0.2 |
| repairing a stuck remote | yes | `repairRemote` has safe mode put the staged copy back, keeping the configuration where the copy is the version it ran on and writing the person's document after it otherwise |
| resetting it | yes | `resetRemote`: the firmware where one is given, then an empty configuration or the person's own document, then every delay the remote saved for itself cleared |
| knowing its firmware state | yes | `firmwareState` tells the application from safe mode by the version block and compares the version with the newest known |

## Not known

* Why the 600's and 650's 0.2 builds were built apart: what differs between them is read, above, and is
  moved addresses, two routines nothing calls and the model number.
* What the routine swapped near the top of each build is for: the 228 byte one drives a pulse train on
  `LATG` bit 0 and has no direct caller.
