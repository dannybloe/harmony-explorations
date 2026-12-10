# Harmony Touch: memory

**No memory has been read off a Touch, and there is no address a host can name.** A host opens a path and
the remote decides what is behind it. What is known is which paths open, from nineteen probed on a Touch.

## The paths that open

| path | stated size | what it is |
|---|---|---|
| `/sys/sysinfo` | 234 bytes | fourteen lines of a name and a value: architecture, skin, firmware version and type, hardware version, the USB link, `ram_size`, status, feature, a serial. On the Harmony 300 and 350 the same path is generated on request rather than stored |
| `/rf/deviceinfo` | 83 bytes | the word `Response`, a comma and a JSON object: a radio identity, a list of paired devices and their count. A query answered when opened, not storage |
| `/tde/enable` | 1 byte | the test mode switch: a write of `1` turns test mode on, any other write turns it off, and a read answers whether it is on, [the names](../../architectures/harmony-touch/api/names.md) |
| `/fw/otaupdate`, `/ir/ir_cap` | 0 bytes | not read |
| `/sys/hlapi` | 0 bytes | **the remote's request and answer file**: a request is written into it and the answer read back, which is how Logitech's client syncs the remote in both directions, [usb.md](usb.md), and how the SDK answers a sync in Logitech's place, [answering a sync](../../architectures/harmony-touch/answering-a-sync.md). It opens at 0 bytes outside a sync |
| `/sys/time` | 0 bytes | Logitech's client writes the time and a time zone into it during a sync down, and in both syncs down recorded the remote refused the write; a hand over of the remote's changes wrote nothing to it; not read |
| `/sys/factoryreset`, `/sys/reboot` | 0 bytes | **controls** that act on a write and do nothing when opened, [the names](../../architectures/harmony-touch/api/names.md#the-names-that-act-on-a-write-and-on-an-open); the SDK's transport never opens either, [usb.md](usb.md#what-this-library-does-with-a-touch) |

**Two files on one remote are two formats**, lines of text and JSON, so a reader must not assume a shape,
and the field set of `/sys/sysinfo` differs from the list in the Harmony 300 and 350's firmware.

## The configuration is not a file a host can open

**On the remote it is a set of documents in the remote's own store, not a path on the cable.** Where each
document is kept, and the index beside them, is [the platform's favourites, settings and
pictures](../../architectures/harmony-touch/favourites-and-settings.md#where-each-is-kept); what the
documents hold is [the platform's pages](../../architectures/harmony-touch/README.md#the-files).

**`/cfg/usercfg` does not exist on a Touch**, nor do five other spellings, so the Harmony 300 and 350's
configuration path does not transfer. That fits Logitech's own template, which carries the read of a
user configuration commented out "for testing only", and the provisioning route, by which the remote
fetches its configuration itself, by Logitech's client.

The Harmony 300 and 350's file table, read out of their firmware, is that family's and does not transfer
either: this is a later generation.

**A stored document can be read back by one route**: a `put` of a resource in one form that names the document
and carries none, through `/sys/hlapi`, is answered with the stored document, and each of the six stored
configuration documents has been read back off a Touch that way,
[proxy](../../architectures/harmony-touch/api/proxy.md#can-a-stored-document-be-read-back).

## What the remote keeps outside its documents

**Everything a person sets on the Touch's own Settings screens is a row of its Settings document**, and a delay,
an input, the start screen or an activity's icon changed on the remote is a change to a document, handed up to
the computer at the next sync. So a document written by a sync, the empty one included,
sets all of that back. **What no document holds**, and a sync therefore leaves as it was:

* the time zone, set through the engine's own request, and the clock, set on its own screen;
* the provisioning: the account number, the remote's number, the e-mail address, the language and the update
  channel, [the setup requests](../../architectures/harmony-touch/api/setup.md);
* the queue of changes the remote has not yet handed up, emptied when a sync takes them or is abandoned;
* the radio pairing, [`/rf/deviceinfo`](#the-paths-that-open);
* the update log and the usage log, [the system requests](../../architectures/harmony-touch/api/system.md).

Read in the Settings screens' Lua in the 4.15.330 image, `opt/luadraws/juniper/settings/`: `changeDelay.lua`,
`resetDelay.lua`, `startupScreen.lua`, `activityicon.lua` and `changeInputs.lua` each hand their change to the
document store through `putResource`, and `setTimeZone.lua` calls the engine's `settimezone` request instead; the
provisioning's fields are as the setup requests answer them, and the queue of puts as the start program and the
engine keep it.

**Only the remote's own factory reset clears the provisioning**, and with it every document, after which the
remote refuses a sync until it is provisioned again,
[its reset](firmware.md#reset-and-restart). So a Touch reset to the empty configuration still carries the
account and e-mail address it was provisioned with.

## Not known

* What `/sys/time` answers when read.
* Whether `/sys/sysinfo` is generated on request or stored.
* The flash and RAM sizes.
