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

## Safe mode and recovery

**The 300's own bootloader and safe mode 1.2 start the remote as the Harmony 350's do**, read in the two
images read off a unit: Play held at power on runs safe mode and keeps it, Power and OK held keep it too, "0"
held keeps the bootloader, and with no key held safe mode checks the application and runs it. A host leaves
safe mode with the reboot, and in it the configuration can be read and written and an application staged
for safe mode to install; the staged copy cannot be read. None of it has been done to a unit. The keys are
the codes the 300's keys were measured to send. The detail is [the family's](../../architectures/harmony-300-350/firmware.md#safe-mode-and-recovery)[^r-300-safe-mode].

**Nothing a person does writes the 300's settings store**, [the family's memory](../../architectures/harmony-300-350/memory.md#the-settings-store).

## Not checked

* The version a remote of this model runs, from its own `/sys/sysinfo`.
* Whether Logitech's software update service serves the image when asked by skin 78 or 79 as well as by
  104.
* Entering safe mode or the bootloader on a unit by a held key, which has not been tried[^unchecked].

[^s196]: Stated by Logitech, by their service. [Section 196](../../../docs/findings.md#s196)
[^unchecked]: Not checked.
[^t-harmony-300-350-images-u]: Measured on a unit. [The test](../../../tests/harmony_300_350/test_harmony_300_350_images.py)
[^r-300-safe-mode]: Read in the firmware. The bootloader and the safe mode image 1.2 read off a Harmony 300: the bootloader's loop at `0x082A`, `0x14` keeping the programmer and `0x2C` running safe mode at `0x0866`; safe mode's start at `0x5034`, its key switch at `0x50A6` on `0x03`, `0x32` and `0x2C`, its file table at `0x1230` and the flush that stores request 2 at `0x19C0`. The codes are Power, OK, Play and "0" by the model's key page.
