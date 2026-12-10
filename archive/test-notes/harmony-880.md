# Harmony 880 test notes

The bench Harmony 880: what was done to it, in order. The remote runs on the Harmony 880 and 885's platform,
[the reference](../../reference/architectures/harmony-880-885/README.md), and the model's own pages are
[reference/remotes/harmony-880/](../../reference/remotes/harmony-880/README.md).

## The unit, `h880`

Given to the project and its own. **It may be written**, decision 59, taken on 28 November 2026 when it arrived.
No write path names it yet and nothing has been written to it: every step below was a read. The order before
its first write is the 885s': its whole flash in the lab twice and identical, which exists; one block of
remains written back unchanged; then a real write.

Recorded in the lab as `units/h880.txt` on 28 November 2026, on its first contact. The configuration it came
with is an earlier user's, set up with Logitech's software, and stays in the lab.

**The prediction**, [docs/predictions/harmony-880.md](../../docs/predictions/harmony-880.md), was committed before
anything was sent, and its outcomes are beside it.

## The first session, 28 November 2026

| step | what | outcome |
|---|---|---|
| 1 | enumeration only | product `0xC110`, `bcdDevice` `0x080F`, protocol 8 and skin 15 in plain binary, product string `Harmony Remote 0-4.4.2` |
| 2 | `GET_VERSION` | `44 18 49 01 80 0F 08`: application 4.4, hardware 1.8, flash `0x49` from manufacturer `0x01`, architecture 8, software type 0, skin 15, platform `0x08` |
| 3 | the identity block, `read-identity.ts --record h880` | recorded in the lab only |
| 4 | the configuration, `read-config.ts --label h880-asfound --product 0xc110` | 445498 bytes in one pass, no window retried, every container check passing: format 1.5, twenty one pointers, architecture 8 and skin 15, built 2018-07-13 |
| 5 | the whole flash, `0x000000` to `0x1FDFFF`, twice with `read-region.ts --anywhere` | both 2088960 bytes, no window retried, identical |
| 6 | every key, with the key page | 52 keys asked by name and Glow in the free pressing; the confirming pass was not run |

What the flash holds, `tests/harmony_880_885/test_harmony_880.py`:

* the bootloader, the build in the two contributed Harmony 880 images byte for byte but for 34 bytes of the
  page that holds the unit's own values, and not the 885s';
* the application, the contributed 880 image byte for byte, and the bench 885s' but for the two skin bytes;
* the configuration from `0x020000`, the one step 4 read, ending at `0x08CC3A` and erased to the end of its
  64 KiB sector;
* four stretches that end in the container's end marker, from `0x090000`, `0x0A0000`, `0x0D0000` and
  `0x0E0000`, remains of earlier configurations by their shape;
* fourteen 64 KiB blocks from `0x0F0000` to `0x1D0000` that are not a configuration's shape: no cookie, no end
  marker, no erased gap longer than 256 bytes, and most of each a repetition of the 16 bit word before it.
  What they are is not read;
* a copy of the running application in the staging region from `0x1D0000`, but for one byte;
* the log area erased.

What the keys raised, `tests/harmony_880_885/test_harmony_880_pressed_keys.py`: every key the 880 shares with
the 885 the 885's code; the two chevron keys below the direction pad, which the drawing had held between 20 and
52, 20 for the left key, printed with an up chevron, and 52 for the right. Eight presses did not fit: five a key
pressed that already had its code, and three presses of 5 straight after an 8, which the page dropped with the 8
before asking again. Glow was pressed only in the free pressing, since on a bench 885 it dropped the connection
while the page polled.

## Lab names

| name | what |
|---|---|
| `h880_asfound_config` | the configuration as found, in `dumps/danny/harmony-880-asfound/` with its `META.md` |
| `h880_flash`, `h880_flash_2` | the whole flash, twice |
| `h880_keys_keypage` | the key page's log |
| `h880_contributed_spare_bootloader` | the bootloader of a contributor's spare 880, which the unit's is compared with |
