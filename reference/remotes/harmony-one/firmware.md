# Harmony One: firmware

The One runs one known firmware version, 3.4, and it can be started in a safe mode that repairs the remote.
The images themselves, where each lives, how Logitech's package loads and what safe mode can do are the
platform's, [the platform's firmware page](../../architectures/harmony-one/firmware.md), since the One is the
only model on it.

## Versions

**3.4** is the only version known for this model, and a remote's application is byte for byte the 3.4
package Logitech published; the newest version the community table knows is the same, in
[the README's skin table](README.md#skins). MyHarmony's version list names 3.4 for skin 54 too,
[the version list](../../logitech/update-service.md#myharmonys-own-version-list). The images and their
versions are [the platform's](../../architectures/harmony-one/firmware.md#the-images).

The USB descriptor names `Harmony Remote 0-3.4.0` for the application and `4-3.4.0` in safe mode, the
leading digit being the software type, [the version block reference](../../usb-protocol/version-block.md).

## Safe mode and recovery

* **Entered by holding Off, Play or OK while the battery goes in**, Off announced in about five seconds,
  each left again by a restart with no key held, as on the Harmony 600, 650, 665 and 700. "0" held keeps the
  bootloader instead; that is read in the firmware and has not been tried. In the 3.4 bootloader and safe
  mode, internal page `0xFE`, the bootloader keeps itself for code `0x0E` and runs safe mode for `0x1E` at
  `0x0078`; safe mode stays for `0x25`, `0x1C` and `0x1E` at `0x6400`, and restarts on the escape's 2 or 3 at
  `0x6742`. The codes are "0", Play and OK by [the key page](keys.md), and `0x25` is on no key it names. What
  safe mode then does, and what the bootloader does before it, is
  [the platform's](../../architectures/harmony-one/firmware.md#what-runs-at-a-start).
* Safe mode does not stick: a plain power cycle boots normally again. A host leaves it with the restart a
  configuration write ends with, and in it the configuration can be read and written, by the firmware. In
  safe mode the configuration's header, stamp and checksum read as they do in the application, and a restart
  with the update status byte at 2 has safe mode put the stored copy back and leaves the configuration as it
  was.
* **A stored copy of the application sits at external `0x3D0000`**, which safe mode copies over the running
  one when asked; Logitech's client installs firmware that way. A host can ask from the running application as
  well as from safe mode, so a person does not have to enter safe mode first: in the 3.4 application and safe
  mode, `WRITE_MISC` selector 6 stores into data memory `0x100` in both, at `0x266CC` and `0x7F90`, the flash
  commands of both take the stored copy's addresses, and the application's restart at `0x28D4C` is a `RESET`
  that keeps the byte for safe mode's install. After an install from the application or a repair from safe
  mode, the application read back from external `0x020000` is the image byte for byte. [Installing an
  application](../../architectures/harmony-one/firmware.md#installing-an-application).

## What an application can do with the firmware

What the SDK lets an application do with the Harmony One's firmware, step by step. An application reads the
same answer per model from `capabilitiesOf`, in `firmwareSteps`.

| step | offered | how, or why not |
|---|---|---|
| saving the firmware as a file | yes | `readFirmware` reads the application at external `0x020000`, below the configuration, and keeps it only where its own checksum verifies |
| installing firmware | yes | `installFirmware` takes 3.4, the one version supported, and writes it over the stored copy for safe mode to install, and a configuration is always written after it |
| repairing a stuck remote | yes | `repairRemote` has safe mode put the stored copy back, keeping the configuration where the copy is the version it ran on and writing the person's document after it otherwise |
| resetting it | yes | `resetRemote`: the firmware where one is given, then an empty configuration or the person's own document; the One saves nothing outside its configuration, so a reset has no saved delay to clear and clears nothing past the configuration |
| knowing its firmware state | yes | `firmwareState` tells the application from safe mode by the version block and compares the version with the newest known |

## Not known

* Whether a write of the configuration in safe mode works on a remote; the firmware's code for it is read.
* That Off is scan code `0x25`, which is inferred, and that holding "0" gives the bootloader's code `0x0E`.
* Whether Logitech's software update service, or any current service of theirs, serves firmware for this model.
