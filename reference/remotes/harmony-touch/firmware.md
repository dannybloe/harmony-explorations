# Harmony Touch: firmware

The Touch runs the firmware image Logitech serves for a whole family of later remotes. Which products share
it, the versions that exist, the factory images, Logitech's recovery routes and how a remote of the family
is brought back are
[the platform's firmware](../../architectures/harmony-touch/firmware.md). This page holds what is the
Touch's own.

| | value |
|---|---|
| version | **4.15.330**, the `fw_ver` field of its `/sys/sysinfo`; exactly the production build Logitech's update service serves for skin 99 |
| `fw_type` | `0x00`, running normally |
| the image | the production package for skin 99, 13041774 bytes, byte identical to the file served for skin 112, the Harmony 950, by Logitech's update service |
| a factory image | published on Logitech's content network with no key, for skin 99 and one hub skin only |

**Its USB product string states no version**, only the remote's name, so what it runs and whether a newer build
exists are answered from the identity file's `fw_type`, `fw_ver` and `skin`, against the newest build the update
service serves for skin 99.

The image is a Linux system for TI's DA850 processor, with a signature over what runs, the remote's engine
in compiled Lua and its screens in Lua source; what it holds is
[the platform's firmware](../../architectures/harmony-touch/firmware.md#the-remotes-package).

**No name reads the firmware off a Touch.** `/fw/otaupdate` takes a package and has no length slot, so nothing can
be read through it, and none of the native program's names reaches a flash partition, [the names](../../architectures/harmony-touch/api/names.md).
In the 4.15.330 image the native program's name table is at `0x37940`: `/fw/otaupdate` fills its open, close,
write and per name operation slots, handlers at `0xf5b8`, `0xfb04`, `0xfdc4` and `0xfba8`, and no length slot; no
entry of the 54 names a flash partition, and `/sys/dropbear` reads one program file alone.
So a Touch's firmware is not saved as a file off the remote, as the other release models' are; what stands for it
is Logitech's signed package for the version the remote reports, which a unit cannot be compared with byte for
byte, only by its version.

## Reset and restart

* **The Touch resets itself three ways**, all read in its firmware and none tried: **Settings, General,
  Factory reset**, which the Settings list leaves out in demo mode; the **data error screen**, shown when the
  screens cannot open their first window or their window stack empties, whose one item is a factory reset; and **Off and Menu held together
  while the remote starts**, which the boot loader reads from the power controller. The last rests on the boot
  loader numbering the keys as the kernel does, which is inferred, and how a person makes the remote start
  with the two held is not read: whether a long hold of Off restarts it is the open question in
  [keys.md](keys.md). **No plain restart** is offered on its screens.
* **A factory reset erases every document, the provisioning and the engine's state and keeps the
  firmware**, so afterwards the remote refuses a sync until it is provisioned again; that Logitech's client
  does it by its own flow is inferred, and the request that does it, `setup.account?provision`, is one any
  host on the cable can send. The Settings screen's text says the reset keeps the account, which disagrees
  with this reading,
  [recovery](../../architectures/harmony-touch/firmware.md#the-remotes-own-factory-reset).
* **Logitech's recovery routes**: a hidden recovery tool installs a whole factory firmware image, and
  MyHarmony's "Recover Remote" installs an update and then writes the remote's own reset and restart files,
  [the platform's firmware](../../architectures/harmony-touch/firmware.md#logitechs-recovery-routes). The SDK has
  no part in either. A Touch reset through the hidden tool holds a configuration of zero bytes.
* **`/sys/factoryreset` and `/sys/reboot`** are controls rather than files, and **each acts on a write, not
  on an open**: opening one runs nothing, while writing `reboot` restarts the remote and writing `all` opens
  the power controller's and the radio's firmware loader device nodes for writing and arms a factory reset for
  the next start, [the names](../../architectures/harmony-touch/api/names.md#the-names-that-act-on-a-write-and-on-an-open).
  What it writes to the nodes and what the drivers do is not read. Opening either for reading does nothing on a
  Touch. The SDK's transport never opens either, whatever its switches, [usb.md](usb.md#what-this-library-does-with-a-touch).
* **A sync stopped halfway is undone over the cable**: while it is marked running the remote answers
  the configuration hash read 202, an abort answers 200 and clears it with the stored documents untouched, and
  the restart request answers 200 and the remote starts normally, [recovery](../../architectures/harmony-touch/firmware.md#a-sync-that-stops-halfway).
  A sync stopped by a USB read timeout inside its first write of answers, after which the remote left the bus and
  started again, left the stored documents as they were, the configuration hash answering 200 with their tags, and
  the same set sent again was committed.
* **There is no second copy of the application and no safe mode** of the older remotes' kind: the kernel's
  own start program is the recovery system, and it installs a firmware drop or runs a factory reset before
  the system is mounted, [below the application](../../architectures/harmony-touch/firmware.md#below-the-application).
  The image puts the system on a kernel, a root, a data and a cache volume and keeps the configuration as
  documents on the data volume,
  [where each is kept](../../architectures/harmony-touch/favourites-and-settings.md#where-each-is-kept).

## What an application can do with the firmware

What the SDK lets an application do with the Harmony Touch's firmware, step by step. An application reads the
same answer per model from `capabilitiesOf`, in `firmwareSteps`.

| step | offered | how, or why not |
|---|---|---|
| saving the firmware as a file | no | no name of its native program serves the firmware, as above; Logitech's signed package for the version the remote reports stands for it |
| installing firmware | no | Logitech's install is read, the remote checking Logitech's signature itself, but what it does with the write to `/fw/otaupdate` is not read, so no function an application calls installs its firmware |
| repairing a stuck remote | no | it keeps no second copy of the application and has no safe mode of the older remotes' kind; the requests that undo a stopped sync, the abort, the delete of the stored documents and the restart, sit behind a rail of their own, and no function an application calls sends them |
| resetting it | no | a sync of the empty document puts every row of its Settings back at Logitech's default, but what it keeps outside its documents stays, the provisioning cleared only by its own factory reset, [memory](memory.md#what-the-remote-keeps-outside-its-documents), and its firmware is not put back |
| knowing its firmware state | yes | `firmwareStateOfIdentity` reads `fw_type`, `fw_ver` and `skin` from its identity file, against the newest build Logitech's update service serves for skin 99 |

## Not known

* What made a sync stop on a USB read timeout inside its first write.
* The volumes the firmware and the configuration live on, looked at on a remote rather than read in the image.
* Whether the update service's anonymous request serves a different build than a registered unit
  gets.
