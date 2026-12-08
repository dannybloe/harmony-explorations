# Harmony Touch: memory

**No memory has been read off a Touch, and there is no address a host can name.** A host opens a path and
the remote decides what is behind it[^s198]. What is known is which paths open, from nineteen probed on one
remote[^s200][^s201].

## The paths that open

| path | stated size | what it is | evidence |
|---|---|---|---|
| `/sys/sysinfo` | 234 bytes | fourteen lines of a name and a value: architecture, skin, firmware version and type, hardware version, the USB link, `ram_size`, status, feature, a serial | [^s200], [^s201]. On the Harmony 300 and 350 the same path is generated on request rather than stored[^s199]; on the Touch **not checked**[^unchecked] |
| `/rf/deviceinfo` | 83 bytes | the word `Response`, a comma and a JSON object: a radio identity, a list of paired devices and their count. A query answered when opened, not storage | [^s201] |
| `/tde/enable` | 1 byte | not read | [^s200] |
| `/fw/otaupdate`, `/ir/ir_cap` | 0 bytes | not read | [^s200] |
| `/sys/hlapi` | 0 bytes | **the remote's request and answer file**: a request is written into it and the answer read back, which is how Logitech's client syncs the remote in both directions, [usb.md](usb.md), and how this project's answerer syncs it in Logitech's place, [answering a sync](../../architectures/harmony-touch/answering-a-sync.md). It opened at 0 bytes when probed outside a sync | [^s200], [^t-touch-sync], [^t-touch-both-ways], [^t-touch-second-sync] |
| `/sys/time` | 0 bytes | Logitech's client writes the time and a time zone into it during a sync down, and in both syncs down measured the remote refused the write; a hand over of the remote's changes wrote nothing to it; not read | [^s200], [^t-touch-sync], [^t-touch-both-ways] |
| `/sys/factoryreset`, `/sys/reboot` | 0 bytes | **controls** that act on a write and do nothing when opened; neither is on the inert list, [usb.md](usb.md). This row said opening one is the action<!--superseded--> until the native program was read, [the names](../../architectures/harmony-touch/api/names.md#the-names-that-act-on-a-write-and-on-an-open) | [^s200], [^t-touch-api-names] |

**Two files on one remote are two formats**, lines of text and JSON, so a reader must not assume a shape,
and the field set of `/sys/sysinfo` differs from the list in the Harmony 300 and 350's firmware[^s200].

## The configuration is not a file a host can open

**On the remote it is a set of documents in the remote's own store, not a path on the cable**[^t-touch-favourites-firmware]. Where each
document is kept, and the index beside them, is [the platform's favourites, settings and
pictures](../../architectures/harmony-touch/favourites-and-settings.md#where-each-is-kept); what the
documents hold is [the platform's pages](../../architectures/harmony-touch/README.md#the-files).

**`/cfg/usercfg` does not exist on a Touch**, nor do five other spellings, so the Harmony 300 and 350's
configuration path does not transfer[^s200]. That fits Logitech's own template, which carries the read of a
user configuration commented out "for testing only"[^s198b], and the provisioning route, by which the remote
fetches its configuration itself[^s203].

The Harmony 300 and 350's file table, read out of their firmware, is that family's and does not transfer
either: this is a later generation[^s199].

## What the remote keeps outside its documents

**Everything a person sets on the Touch's own Settings screens is a row of its Settings document**, and a delay,
an input, the start screen or an activity's icon changed on the remote is a change to a document, handed up to
the computer at the next sync[^r-touch-kept-outside]. So a document written by a sync, the empty one included,
sets all of that back. **What no document holds**, and a sync therefore leaves as it was[^r-touch-kept-outside]:

* the time zone, set through the engine's own request, and the clock, set on its own screen;
* the provisioning: the account number, the remote's number, the e-mail address, the language and the update
  channel, [the setup requests](../../architectures/harmony-touch/api/setup.md);
* the queue of changes the remote has not yet handed up, emptied when a sync takes them or is abandoned;
* the radio pairing, [`/rf/deviceinfo`](#the-paths-that-open);
* the update log and the usage log, [the system requests](../../architectures/harmony-touch/api/system.md).

**Only the remote's own factory reset clears the provisioning**, and with it every document, after which the
remote refuses a sync until it is provisioned again,
[its reset](firmware.md#reset-and-restart). So a Touch reset to the empty configuration still carries the
account and e-mail address it was provisioned with.

## Not checked

* What `/tde/enable` is, and what `/sys/time` answers when read[^unchecked].
* Whether any path a host can open reads a stored document back without the named door[^unchecked].
* The flash and RAM sizes[^unchecked].

[^s198]: Measured on a unit. [Section 198](../../../docs/findings.md#s198)
[^s200]: Measured on a unit. [Section 200](../../../docs/findings.md#s200)
[^s201]: Measured on a unit. [Section 201](../../../docs/findings.md#s201)
[^s199]: Read in the firmware. [Section 199](../../../docs/findings.md#s199)
[^t-touch-sync]: Measured on a unit. [The test](../../../packages/usb/test/touch/touch-recording-decoder.test.ts)
[^t-touch-both-ways]: Measured on a unit. [The test](../../../packages/usb/test/touch/touch-recording-decoder.test.ts)
[^t-touch-second-sync]: Measured on a unit. [The test](../../../packages/remote/test/touch/touch-answer-rule-runs.test.ts)
[^t-touch-favourites-firmware]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_favourites.py)
[^unchecked]: Not checked.
[^s198b]: Stated by Logitech, in their client. [Section 198](../../../docs/findings.md#s198)
[^s203]: Stated by Logitech, in their client. [Section 203](../../../docs/findings.md#s203)
[^t-touch-api-names]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_api_names.py)
[^r-touch-kept-outside]: Read in the firmware. The Settings screens' Lua in the 4.15.330 image, `opt/luadraws/juniper/settings/`: `changeDelay.lua`, `resetDelay.lua`, `startupScreen.lua`, `activityicon.lua` and `changeInputs.lua` each hand their change to the document store through `putResource`, and `setTimeZone.lua` calls the engine's `settimezone` request instead; the provisioning's fields as the setup requests answer them; the queue of puts as the start program and the engine keep it.
