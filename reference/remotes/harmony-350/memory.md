# Harmony 350: memory

Where a 350 keeps things is the architecture's, read from the firmware's own file table: the configuration
is the file `/cfg/usercfg`, and its container has 15 pointer slots. That map, the slot names and the four
bytes a read of the file comes back short are in
[the architecture's memory.md](../../architectures/harmony-300-350/memory.md). Nothing here was read as
memory off a 350, only the files it serves.

## What is the 350's own

| | value |
|---|---|
| infrared groups | **eight on every configuration Logitech's current service compiled**, unused ones empty, the model's maximum device count; one compiled in 2017 holds seven, so it is the compiler's choice, [the family's memory.md](../../architectures/harmony-300-350/memory.md#the-configuration-container) |
| the group index | a short press of a device key: `TV/Media` 0, `Cable/PC` 1, `AVR/Game` 2, `DVD/Music` 3, the keys named by the moulding the Harmony 300 shares, [the family's memory.md](../../architectures/harmony-300-350/memory.md#which-infrared-group-a-device-takes); a long press 4 plus the key's place, `TV/Media` 4 to `DVD/Music` 7, on the two configurations read with one |
| configuration size | 68985 to 121251 bytes over the three configurations measured, by what they hold |

## Not known

* Anything in the remote's memory beyond the files it serves.
* Whether a long press takes 4 plus the place beyond the two configurations read with one.
