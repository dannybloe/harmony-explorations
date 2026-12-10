# Harmony 350: firmware

The 350 runs the image Logitech's package carries, byte for byte; the Harmony 300 runs a near copy of it, a
different build of the same version, and Logitech's manifest names skins 78, 79 and 104 for the one. Its
package, version, layout, routines and safe mode are stated once in
[the architecture's firmware.md](../../architectures/harmony-300-350/firmware.md).

| | value |
|---|---|
| version | 1.4; the product string says `0-1.4.0`, and the identity file `/sys/sysinfo` `fw_ver 1.4.0` beside `skin 0x68` and `fw_type 0x00` in its application |
| where it is served | Logitech's software update service, by product 104 |

**MyHarmony asks the software update service for the Harmony 350 by name**, where the Harmony 600, 650 and
700 take another route, by Logitech's client.

**Entering safe mode or the bootloader on a Harmony 350 destroys nothing.** Both images were read off a
Harmony 350, and safe mode writes the application only when a firmware install asks it to, copying the staged
image and never itself; it is entered by a held key, by the reboot that asks for it, or by an application that
fails its checksum, and in safe mode the product string says `4-1.4.0`. The detail is
[the family's](../../architectures/harmony-300-350/firmware.md#safe-mode-and-recovery).

**Nothing a person does writes the 350's settings store**, [the family's memory](../../architectures/harmony-300-350/memory.md#the-settings-store).

## What an application can do with the firmware

What the SDK lets an application do with the Harmony 350's firmware, step by step. An application reads the
same answer per model from `capabilitiesOf`, in `firmwareSteps`.

| step | offered | how, or why not |
|---|---|---|
| saving the firmware as a file | yes | `readFileFamilyFirmware` reads the application as the file `/fw/normalmode`, completes the eight bytes the remote does not serve and keeps it only where its own checksum verifies; not in safe mode |
| installing firmware | no | the route is read, the image written as `/fw/normalmode` and a flush, which stores the install request, for safe mode to install, [restoring a remote](../../architectures/harmony-300-350/firmware.md#restoring-a-remote), but nothing in the SDK writes that file |
| repairing a stuck remote | no | safe mode keeps the configuration readable and writable, but no function an application calls recovers a stuck remote through it, and the staged copy cannot be read off the remote, [saving the firmware](../../architectures/harmony-300-350/firmware.md#saving-the-firmware-as-a-file) |
| resetting it | yes | `resetRemote` writes an empty configuration or the person's own document through the remote's record and puts no firmware on; nothing a person does is saved outside the configuration |
| knowing its firmware state | yes | `firmwareStateOfProduct` tells safe mode by the software type in the product string, `4-1.4.0` in safe mode, and the version from 1.4 |

## Not known

* What the bootloader names on the bus, and what a Harmony 350 states in safe mode, since none has been read
  there.
* Entering safe mode or the bootloader by a held key. The codes are read in the firmware and the
  keys measured to send them, Play, Power and OK for safe mode and "0" for the bootloader, [the
  keys](keys.md#scan-codes); holding them at power on has not been tried.
