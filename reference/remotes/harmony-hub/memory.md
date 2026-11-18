# Harmony Hub: memory

**No memory has been read off a hub, and there is no address a host can name.** A hub keeps its configuration
as files on its own writable storage, one per document with an index of tags beside them, and its Wi-Fi network
in a file of its own, [the hub's system](../../architectures/harmony-touch/hub/system.md#where-the-configuration-lives)[^t-hub-system].

| path | what it gave | evidence |
|---|---|---|
| `/sys/sysinfo` | 273 bytes, fifteen lines of a name and a value; no `guid` field | [^r-hub-sysinfo] |

## Not checked

* How the writable storage is mounted, and whether a saved network outlives a power cycle[^unchecked].
* The flash fitted[^unchecked].

[^t-hub-system]: Read in the firmware. [The test](../../../tests/harmony_touch/test_harmony_hub_firmware.py)
[^r-hub-sysinfo]: Measured on a unit. Its identity file `/sys/sysinfo`, read over the cable with one open, one read and one close of the file protocol.
[^unchecked]: Not checked.
