# Harmony 600: memory

The layout is the architecture's: internal flash of two 64 KiB pages holding the bootloader, safe mode
and the application, and 2 MiB of external SPI flash holding the user configuration from `0x030000`.
That map, its constants and the settings store's layout are in
[the architecture's memory.md](../../architectures/harmony-600-650-700/memory.md). This page states what
is the 600's own: the lengths on a 600 and where it differs from the 650 and 700.

## Where the 600 differs

| region | on the 600 |
|---|---|
| external `0x000000` to `0x0112C0` | **a stored copy of the application**, 70336 bytes, the same image the processor runs, and the one a reinstall copies; the 650 has none and the 700 holds a staged image there |
| external `0x020000` to `0x021BCB` | the safe mode configuration, 7115 bytes, format 1.4, 20 slots, erased after it. All 15 container checks pass on it and the base it recovers from its own end address is `0x020000`; it differs from the 700's in 83 bytes, almost all in the key table |
| internal `0xFE` `+0x0000` | the bootloader, its last written byte at `+0x0F27`, so 3880 of its 4096 bytes in use; 1152 bytes differ from the 650's |
| internal `0xFE` `+0x1000` | safe mode 0.2, 24320 bytes, ending at `+0x6F00`, its own checksum verifying; 924 bytes differ from the 650's. Erased from there to `+0x9000` |
| internal `0xFE` `+0x9000` | the application 0.2, 70336 bytes, entry `0x1A26E`, running into page `0xFF` to `+0xA2C0`, its own checksum verifying over all of it. Because it crosses the page boundary, a read of one 64 KiB window returns only 65536 of its bytes and loses the entry point |
| internal `0xFF` `+0x0000` and `+0xE000` | **no image header**: `+0x0000` holds only the application's tail and `+0xE000` nothing, where the Harmony One holds two images; version block fields 8 and 9, which on a Harmony One give the image at `+0xE000` and the programmable logic, read `0x00` here |
| internal `0xFF` `+0xEC00` | the settings store, below |
| internal `0xFF` `+0xF400` to `+0xF800` | the identity block and four small records, below |
| internal `0xFF` `+0xFFF8` | the configuration words, six bytes |

## The settings store

Internal page `0xFF` `+0xEC00`, the architecture's layout. On the 0.2 build **the saved delays are two
tables of six slots**, settings `0x00` to `0x17` for power on delays and `0x18` to `0x2F` for inter device
delays, keyed per device,
[the architecture's memory page](../../architectures/harmony-600-650-700/memory.md#the-settings-store), which
the configuration copies over its own at start, read in the 600's 0.2 image. A 600 as found held saved delays,
where a Harmony 650 and 700 as read held only setting `0x80` records. A saved delay can be cleared over USB, and
a reset clears them all. A saved delay stays in the store across configuration writes, and a configuration
that does not restore it runs its own value.

## The identity block and the records after it

The identity block at `0xFF` `+0xF400` holds 48 bytes and its fourth field is erased: the `0xEE` filled
field named the serial, then the two GUIDs that identify the remote. The values are one remote's serial and
never appear in this reference.

After it four short runs are written, and Logitech's client has a name for two of them; the other two
lie past the last record it names.

| offset | length | what it is |
|---|---|---|
| `+0xF580` | 4 | the client's **battery calibration** record, three bytes of it nonzero |
| `+0xF640` | 12 | the client's **manufacturing identifier** record, ten bytes of it nonzero |
| `+0xF6C0` | 4 | outside every record the client names: the flag word the firmware's `0xBD` state clears once, which reads `fe ff` here, already cleared |
| `+0xF735` | 3 | outside every record the client names, and unread in the firmware |

## Data memory

The 0.2 build's addresses, which the 600 and the 650 share for the routines read, are in
[the architecture's memory.md](../../architectures/harmony-600-650-700/memory.md#build-02-the-harmony-600-and-650).
**They read live on a connected 600**: the state variables from `0xE10`, with the clock in variables 0 to 6
ticking between two reads and a variable at the value its configuration starts it at; the flash id at
`0x686` and `0x687`, `0x15` and `0x1C`; and the panel's first identity byte at `0x384`, 0.

## Not known

* External `0x0112C0` to `0x020000`, and `0x021BCB` to `0x030000` past the 8192 bytes read at
  `0x020000`.
* What the 83 bytes are that separate the 600's safe mode configuration from the 700's, beyond lying
  almost all in the key table, the expected place for two keypads to differ.
* What setting `0x80` in the store means beyond bit 0, and what the run at `+0xF735` holds.
* The data memory values of a 600 running its configuration off the cable.
