# Harmony 880: memory

How this platform's flash and data memory are laid out is stated once in
[the architecture's memory page](../../architectures/harmony-880-885/memory.md), and what the 880 and 885 share,
the log append a configuration can make and the state variables, on the 885's
[memory page](../harmony-885/memory.md). This page holds what an 880's flash was read to hold. The whole flash
below `0x1FE000` read twice gives the same bytes.[^t-harmony-880]

| from | what it held on the unit read |
|---|---|
| `0x000000` | the bootloader, [firmware.md](firmware.md), with the identity block at `0x000110` |
| `0x010000` | the application, 4.4 |
| `0x020000` | the user configuration, 445498 bytes to `0x08CC3A`, stating architecture 8 and skin 15 in base slot 1 and base slot 2 as `15360, 0x1E0000, 0x1FE000`, as every Harmony 880 and 885 configuration states it; the rest of its 64 KiB sector erased |
| `0x090000` | four stretches of remains, from `0x090000`, `0x0A0000`, `0x0D0000` and `0x0E0000`, the last ending at `0x0E6B21`: each ends in the end marker `DKDK` and none holds a configuration cookie, so by their shape they are the tails of earlier configurations, not decoded |
| `0x0F0000` | fourteen 64 KiB blocks to `0x1CFFFF` of another kind: no end marker, no cookie and no run of more than 256 erased bytes, mostly long runs of one repeated two byte value; not a configuration's shape, and not read further |
| `0x1D0000` | the staging region, holding a copy of the running application but for the byte at offset 2 |
| `0x1E0000` | the log area, erased throughout |

Every row is the unit's, read off it.[^t-harmony-880]

**So an 880's flash past its configuration can hold more than earlier configurations.** On two Harmony 885s the
remains ended well below the staging region and were erased from there; on this 880 the fourteen blocks before it
are full of something that is not a configuration.[^t-harmony-880][^t-885-on-a-unit] A read of the whole region
carries configurations nobody meant to hand over, as the 885's [memory page](../harmony-885/memory.md) says.

## Not checked

* What wrote the fourteen blocks from `0x0F0000`, and what the remains past the configuration were.[^unchecked]
* Data memory on an 880: where its build keeps the key held and the clock is the 885's by the build, and not
  read on an 880.[^unchecked]

[^t-harmony-880]: Measured on a unit. [The test](../../../tests/harmony_880_885/test_harmony_880.py)
[^t-885-on-a-unit]: Measured on a unit. [The test](../../../tests/harmony_880_885/test_harmony_885_bench_reads.py)
[^unchecked]: Not checked.
