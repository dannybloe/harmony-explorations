# Harmony One: firmware

The One runs one firmware version that anybody here knows of, 3.4, and it can be started in a safe mode
that repairs the remote. The images themselves, where each lives, how Logitech's package loads and what safe
mode can do are the platform's, [the platform's firmware page](../../architectures/harmony-one/firmware.md),
since the One is the only model on it.

## Versions

**3.4** is the only version known for this model, and a remote's application is byte for byte the 3.4
package Logitech published[^s3][^s88]; the newest version the community table knows is the same, in
[the README's skin table](README.md#skins). The images and their versions are
[the platform's](../../architectures/harmony-one/firmware.md#the-images).

The USB descriptor names `Harmony Remote 0-3.4.0` for the application and `4-3.4.0` in safe mode, the
leading digit being the software type[^s190], [the version block reference](../../usb-protocol/version-block.md).
Whether Logitech's software update service serves this model is not checked[^unchecked].

## Safe mode and recovery

* **Entered by holding Off, Play or OK while the battery goes in**, Off announced in about five
  seconds[^s190], and Play and OK tried after it, each left again by a restart with no key held, as the
  firmware says[^r-one-safe-keys][^r-one-start-keys]; "0" held keeps the bootloader instead, by the firmware
  and not tried. This said Play and OK were not tried<!--superseded--> until they were. What safe mode then does, and what the bootloader does before it, is
  [the platform's](../../architectures/harmony-one/firmware.md#what-runs-at-a-start).
* Safe mode does not stick: a plain power cycle boots normally again[^s190]. A host leaves it with the
  restart a configuration write ends with, and in it the configuration can be read and written, by the
  firmware[^r-one-start-keys]. **A read and the restart were done on a One in safe mode**: held to its adoption
  record, which reads the configuration's header, stamp and checksum, and restarted with the status byte at 2, so
  safe mode put the stored copy back and the configuration stayed as it was. A write of the configuration in safe
  mode has not been tried[^t-one-firmware][^unchecked]. This said the configuration in safe mode was never
  tried<!--superseded--> until the repair read it.
* **A stored copy of the application sits at external `0x3D0000`**, which safe mode copies over the running
  one when asked; Logitech's client installs firmware that way. A host can ask from the running application as
  well as from safe mode, so a person does not have to enter safe mode first, by the
  firmware[^r-one-install-modes]; both were done on a One, an install from the application and a repair from
  safe mode, each read back out of the processor byte for byte[^t-one-firmware]. [Installing an
  application](../../architectures/harmony-one/firmware.md#installing-an-application).

## What an application can do with the firmware

What these libraries let an application do with the Harmony One's firmware, step by step. An application reads the
same answer per model from `capabilitiesOf`, in `firmwareSteps`, where every step but saving the firmware as a file
is a requirement and carries its status.

| step | offered | how, or why not |
|---|---|---|
| saving the firmware as a file | yes | `readFirmware` reads the application at external `0x020000`, below the configuration, and keeps it only where its own checksum verifies[^t-firmware-read] |
| installing firmware | yes | `installFirmware` takes 3.4, the one version supported, and writes it over the stored copy for safe mode to install, and a configuration is always written after it[^t-one-firmware][^d18] |
| repairing a stuck remote | yes | `repairRemote` has safe mode put the stored copy back, keeping the configuration where the copy is the version it ran on and writing the person's document after it otherwise[^t-one-firmware][^d62] |
| resetting it | yes | `resetRemote`: the firmware where one is given, then an empty configuration or the person's own document; the One saves nothing outside its configuration, so a reset has no saved delay to clear and clears nothing past the configuration[^t-one-firmware] |
| knowing its firmware state | yes | `firmwareState` tells the application from safe mode by the version block and compares the version with the newest known[^t-one-firmware] |

## Not checked

* That the keys the key table names for the bootloader's and safe mode's codes are the ones that produce them, Off's code among them, which is inferred[^unchecked].
* Any firmware update path for this model on Logitech's current services[^unchecked].

[^s3]: Read in the firmware. [Section 3](../../../docs/findings.md#s3)
[^s88]: Measured on a unit. [Section 88](../../../docs/findings.md#s88)
[^s190]: Measured on a unit. [Section 190](../../../docs/findings.md#s190)
[^r-one-safe-keys]: Measured on a unit. Play held while the battery went in put a Harmony One into safe mode, and so did OK, and a restart with no key held brought it back to its application, as on the Harmony 600, 650, 665 and 700.
[^unchecked]: Not checked.
[^r-one-start-keys]: Read in the firmware. The Harmony One's 3.4 bootloader and safe mode, internal page `0xFE`: the bootloader keeps itself for code `0x0E` and runs safe mode for `0x1E` at `0x0078`; safe mode stays for `0x25`, `0x1C` and `0x1E` at `0x6400`, and restarts on the escape's 2 or 3 at `0x6742`. The codes are "0", Play and OK by the model's key page, and `0x25` is on no key it names.
[^r-one-install-modes]: Read in the firmware. The Harmony One's 3.4 application and safe mode: `WRITE_MISC` selector 6 stores into data memory `0x100` in both, at `0x266CC` and `0x7F90`, the flash commands of both take the stored copy's addresses, and the application's restart at `0x28D4C` is a `RESET` that keeps the byte for safe mode's install.
[^t-firmware-read]: Measured on a unit. [The test](../../../packages/remote/test/read/firmware.test.ts)
[^t-one-firmware]: Measured on a unit. [The test](../../../packages/bench/test/harmony-one/one-install-runs.test.ts)
[^d18]: Chosen by this project. [Decision 18](../../../docs/decisions.md#d18)
[^d62]: Chosen by this project. [Decision 62](../../../docs/decisions.md#d62)
