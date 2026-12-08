# Harmony 300: firmware

The 300 runs a near copy of the Harmony 350's program: the same code but for one routine, at version 1.4 on
both. Logitech publishes one firmware package that names both, and the image in that package is the
Harmony 350's. Its version, layout, routines and source are stated once in
[the family's firmware.md](../../architectures/harmony-300-350/firmware.md#the-two-models-images-compared).

What is the 300's own: the package names it, its list of intended skins being 78, 79 and 104, the two
Harmony 300 skins and the Harmony 350's[^s196], at version 1.4[^s196]; a Harmony 300 read runs its own build
of it, which differs from the package in the `bcdDevice` word, one routine's mask on the send kind and the
addresses that follow, and has a bootloader and a safe mode image, 1.2, of its own, [the
comparison](../../architectures/harmony-300-350/firmware.md#the-two-models-images-compared)[^t-harmony-300-350-images-u].
A Harmony 300 states its version in its identity file, `/sys/sysinfo`, as `fw_ver 1.4.0`, the version these
libraries read off it[^r-sysinfo-version].

## Safe mode and recovery

**The 300's own bootloader and safe mode 1.2 start the remote as the Harmony 350's do**, read in the two
images read off a unit: Play held at power on runs safe mode and keeps it, Power and OK held keep it too, "0"
held keeps the bootloader, and with no key held safe mode checks the application and runs it. A host leaves
safe mode with the reboot, and in it the configuration can be read and written and an application staged
for safe mode to install; the staged copy cannot be read. The keys are the codes the 300's keys were
measured to send. The detail is [the family's](../../architectures/harmony-300-350/firmware.md#safe-mode-and-recovery)[^r-300-safe-mode].

**On a unit, Play held while the batteries went in entered safe mode**: the keys blink, the product string on
the bus reads `4-1.2.0`, the safe mode image's version, and the configuration file is served, read back at the
length last written[^t-300-safe-mode]. **In safe mode the remote states skin 78, the family's base skin**,
where a unit of skin 79 states 79 in its application and its configuration, so a check that compares the skin a
remote states with the one its model's record holds refuses a skin 79 unit in safe mode[^t-300-safe-mode].
**It is a constant in safe mode's own program**: the routine that gives the identity file its skin returns 78 and reads nothing, so every Harmony 300 running safe mode 1.2 states 78 whatever its own record holds, and the Harmony 350's safe mode returns its own 104 the same way[^r-safe-mode-skin].

**Nothing a person does writes the 300's settings store**, [the family's memory](../../architectures/harmony-300-350/memory.md#the-settings-store).

## What an application can do with the firmware

What these libraries let an application do with the Harmony 300's firmware, step by step. An application reads the
same answer per model from `capabilitiesOf`, in `firmwareSteps`, where every step but saving the firmware as a file
is a requirement and carries its status.

| step | offered | how, or why not |
|---|---|---|
| saving the firmware as a file | yes | `readFileFamilyFirmware` reads the application as the file `/fw/normalmode`, completes the eight bytes the remote does not serve and keeps it only where its own checksum verifies; not in safe mode[^t-firmware-read-300] |
| installing firmware | no | the route is read, the image written as `/fw/normalmode` for safe mode to install, [restoring a remote](../../architectures/harmony-300-350/firmware.md#restoring-a-remote), but nothing in these libraries writes that file, and firmware goes on a model only once its install has been demonstrated[^d18] |
| repairing a stuck remote | no | with no install there is no repair; and in safe mode the remote states skin 78, the family's base skin, where a unit of skin 79 states 79, so a check against its record refuses it there, and the staged copy cannot be read off the remote[^t-300-safe-mode] |
| resetting it | no | `resetRemote` writes an empty configuration or the person's own document through the remote's record and puts no firmware on, where this project's reset puts the supported firmware on first[^d18]; nothing a person does is saved outside the configuration |
| knowing its firmware state | no | `firmwareStateOfProduct` tells the application from safe mode by the product string on the bus, `4-1.2.0` in safe mode[^t-300-safe-mode], and the version from 1.4, but what the bootloader names on the bus is not read[^unchecked] |

## Not checked

* Whether Logitech's software update service serves the image when asked by skin 78 or 79 as well as by
  104.
* Entering the bootloader on a unit by a held key, and Power or OK for safe mode, which have not been tried[^unchecked].

[^s196]: Stated by Logitech, by their service. [Section 196](../../../docs/findings.md#s196)
[^unchecked]: Not checked.
[^t-300-safe-mode]: Measured on a unit. [The test](../../../packages/bench/test/harmony-300-350/empty-300-runs.test.ts)
[^t-harmony-300-350-images-u]: Measured on a unit. [The test](../../../tests/harmony_300_350/test_harmony_300_350_images.py)
[^r-safe-mode-skin]: Read in the firmware. The safe mode image 1.2 read off a Harmony 300, from internal `0x001000`: the identity file's builder appends `\nskin 0x` from `0x1197` at `0x2C64` and formats what `CALL 0x3726` returns, and `0x3726` is `RETLW 0x4E`; the Harmony 350's safe mode 1.4 appends the same text at `0x2CA4` and its getter at `0x3F6A` is `RETLW 0x68`.
[^r-300-safe-mode]: Read in the firmware. The bootloader and the safe mode image 1.2 read off a Harmony 300: the bootloader's loop at `0x082A`, `0x14` keeping the programmer and `0x2C` running safe mode at `0x0866`; safe mode's start at `0x5034`, its key switch at `0x50A6` on `0x03`, `0x32` and `0x2C`, its file table at `0x1230` and the flush that stores request 2 at `0x19C0`. The codes are Power, OK, Play and "0" by the model's key page.
[^t-firmware-read-300]: Read in the firmware. [The test](../../../packages/remote/test/read/firmware-file-family.test.ts)
[^r-sysinfo-version]: Measured on a unit. The identity file `/sys/sysinfo` read off a Harmony 300 and a Harmony 350, each in its application: `fw_ver 1.4.0` on both, beside `skin 0x4F` on the 300 and `skin 0x68` on the 350, and `fw_type 0x00`.
[^d18]: Chosen by this project. [Decision 18](../../../docs/decisions.md#d18)
