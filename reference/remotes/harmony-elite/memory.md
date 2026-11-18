# Harmony Elite: memory

**No memory has been read off an Elite, and there is no address a host can name**: on this generation a host
opens a path and the remote decides what is behind it, [the Touch's memory](../harmony-touch/memory.md). This
page holds what is the Elite's own.

| path | what it gave | evidence |
|---|---|---|
| `/sys/sysinfo` | 234 bytes, fourteen lines of a name and a value; no `guid` field | [^r-elite-sysinfo] |
| `/sys/hlapi` | the request channel: the provisioning information and the tags of a stored configuration, the two reads it carries for this model, [usb.md](usb.md) | [^r-elite-reads] |

**Its configuration comes from its hub.** A remote provisioned from a hub pulls its configuration documents from
the hub rather than from Logitech, [the remote and the
hub](../../architectures/harmony-touch/remote-and-hub.md#how-a-remote-drives-its-hub)[^t-remote-hub]; where a
remote of this generation keeps its documents is [the platform's
page](../../architectures/harmony-touch/favourites-and-settings.md#where-each-is-kept), read for the Touch.

## Not checked

* Which other paths open on an Elite[^unchecked].
* The stored documents themselves, and the flash and RAM fitted[^unchecked].

[^r-elite-sysinfo]: Measured on a unit. Its identity file `/sys/sysinfo`, read over the cable with one open, one read and one close of the file protocol.
[^r-elite-reads]: Measured on a unit. The two reads its request channel carries for this model, each answered.
[^t-remote-hub]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_touch_remote_and_hub.py)
[^unchecked]: Not checked.
