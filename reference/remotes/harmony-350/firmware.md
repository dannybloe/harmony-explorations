# Harmony 350: firmware

The 350 runs the image Logitech's package carries, byte for byte; the Harmony 300 runs a near copy of it, a
different build of the same version, and Logitech's manifest names skins 78, 79 and 104 for the one. Its
package, version, layout, routines and safe mode are stated once in
[the architecture's firmware.md](../../architectures/harmony-300-350/firmware.md).

| | value |
|---|---|
| version | 1.4[^s196]; the product string says `0-1.4.0`[^s193], and the identity file `/sys/sysinfo` `fw_ver 1.4.0`[^r-sysinfo-version] |
| where it is served | Logitech's software update service, by product 104[^s196] |

**MyHarmony asks the software update service for the Harmony 350 by name**, where the Harmony 600, 650 and
700 take another route[^s295].

**Entering safe mode or the bootloader on a Harmony 350 destroys nothing.** Both images were read off one,
and safe mode writes the application only when a firmware install asks it to, copying the staged image and
never itself; it is entered by a held key, by the reboot that asks for it, or by an application that fails
its checksum, and in safe mode the product string says `4-1.4.0`. The detail is
[the family's](../../architectures/harmony-300-350/firmware.md#safe-mode-and-recovery)[^t-harmony-350-boot].

**Nothing a person does writes the 350's settings store**, [the family's memory](../../architectures/harmony-300-350/memory.md#the-settings-store).

## What an application can do with the firmware

What these libraries let an application do with the Harmony 350's firmware, step by step. An application reads the
same answer per model from `capabilitiesOf`, in `firmwareSteps`, where every step but saving the firmware as a file
is a requirement and carries its status.

| step | offered | how, or why not |
|---|---|---|
| saving the firmware as a file | yes | `readFileFamilyFirmware` reads the application as the file `/fw/normalmode`, completes the eight bytes the remote does not serve and keeps it only where its own checksum verifies; not in safe mode[^t-firmware-read-300] |
| installing firmware | no | the route is read, the image written as `/fw/normalmode` for safe mode to install, [restoring a remote](../../architectures/harmony-300-350/firmware.md#restoring-a-remote), but nothing in these libraries writes that file, and firmware goes on a model only once its install has been demonstrated[^d18] |
| repairing a stuck remote | no | with no install there is no repair; safe mode keeps the configuration readable and writable[^t-harmony-350-boot], but recovering through it is not built, and the staged copy cannot be read off the remote, [saving the firmware](../../architectures/harmony-300-350/firmware.md#saving-the-firmware-as-a-file) |
| resetting it | no | `resetRemote` writes an empty configuration or the person's own document through the remote's record and puts no firmware on, where this project's reset puts the supported firmware on first[^d18]; nothing a person does is saved outside the configuration |
| knowing its firmware state | no | `firmwareStateOfProduct` tells safe mode by the software type in the product string and the version from 1.4, but what the bootloader names on the bus is not read, and no remote of this model has been read in safe mode[^unchecked] |

## Not checked

* Entering safe mode or the bootloader on a unit by a held key. The codes are read in the firmware and the
  keys measured to send them, Play, Power and OK for safe mode and "0" for the bootloader, [the
  keys](keys.md#scan-codes); holding them at power on has not been tried.

[^s196]: Stated by Logitech, by their service. [Section 196](../../../docs/findings.md#s196)
[^s193]: Measured on a unit. [Section 193](../../../docs/findings.md#s193)
[^s295]: Stated by Logitech, in their client. [Section 295](../../../docs/findings.md#s295)
[^t-harmony-350-boot]: Read in the firmware. [The test](../../../tests/harmony_300_350/test_harmony_350_boot.py)
[^t-firmware-read-300]: Read in the firmware. [The test](../../../packages/remote/test/read/firmware-file-family.test.ts)
[^r-sysinfo-version]: Measured on a unit. The identity file `/sys/sysinfo` read off a Harmony 300 and a Harmony 350, each in its application: `fw_ver 1.4.0` on both, beside `skin 0x4F` on the 300 and `skin 0x68` on the 350, and `fw_type 0x00`.
[^d18]: Chosen by this project. [Decision 18](../../../docs/decisions.md#d18)
[^unchecked]: Not checked.
