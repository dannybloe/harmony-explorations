# Harmony 665: the bench unit

What this project has done to its Harmony 665, in order. What the model is and how it behaves is the
reference's, [the model's folder](../../reference/remotes/harmony-665/README.md) and
[the architecture of the Harmony 600, 650 and 700](../../reference/architectures/harmony-600-650-700/README.md);
this file is our unit only.

## The unit

A Harmony 665, our own remote and not a second hand one, the first of that model on the bench. It is a permitted
write target since decision 56 and nothing has been written to it: its application 0.5 has no read cache drop and
restart, so the configuration writer refuses a commit on it until they are read. Its identity record is `h665` in the lab's `units/`, and the two GUIDs
live only in `units/h665.txt`.

## Prediction, written before the first read

In its own file, [the 665's predictions](../predictions/harmony-665.md), committed before anything opened the
remote, with the outcomes beside them. Enumeration had already shown product id `0xC122`, the platform's,
`bcdDevice` `0x1075` and the product string `Harmony Remote 0-0.5.0`, so skin 75 and an application 0.5.

## The first session, 25 November 2026

Read only throughout: enumeration, `GET_VERSION`, the identity block and `READ_FLASH`.

    node packages/usb/bin/read-identity.ts --product 0xc122 --record h665
    node packages/remote/bin/read-config.ts --label h665-asfound --product 0xc122
    node packages/remote/bin/read-region.ts --label h665-flash --address 0x0 --count 0x200000 --anywhere --product 0xc122
    node packages/remote/bin/read-region.ts --label h665-flash-2 --address 0x0 --count 0x200000 --anywhere --product 0xc122

| what | outcome |
|---|---|
| the version block | `05 14 1C 15 E0 4B 0C 05 00 00 05 05`: firmware 0.5, **hardware 1.4** (not predicted; the bench 600 reports 1.1 and the 650 1.2), flash `15:1C` as on the other three models, architecture 14 in the application, skin 75, platform `0x0C`, and fields 7, 10 and 11 repeating the firmware as on the 600. Every predicted field held |
| the identity block | a per unit value, recorded in the lab as `units/h665.txt` |
| a configuration read | 958031 bytes in one pass with no window retried, filed as `20261125T1536Z-h665-asfound-config.bin` in the lab's `reads/`. Every container check passes; format 1.4, twenty pointers, architecture 14 and version word `0x0D4B`, skin 75, in base slot 1, built 2021-02-24 by its own stamp |
| the whole external flash | `0x000000` to `0x200000`, read twice, 2097152 bytes each, the two identical and neither retrying a window. The configuration sits at `0x030000` byte for byte and everything after it is erased, so no earlier configuration lies behind it |
| below `0x020000` | erased but for 66 bytes: the first 48 bytes are a copy of the identity block's first 48, as on the bench 650, and the other 19 sit between `0x180` and `0x337`, at the places the 650's sit but for its two at `0x2C0` and `0x2C2`. No stored application, unlike the 600, and no staged image, unlike the 700 |
| `0x020000` | the status screen library, 7115 bytes, with the section table of the 600's and the 650's byte for byte; it states skin 75, its own, where theirs state 71 and 72, and was built 2017-02-02 where theirs were built 2009-09-19. It differs from the 650's in 55 bytes and from the 600's in 90 |

**What nobody predicted**: the application is 0.5, a build of the platform no image in the lab is of, where
Logitech's service names 0.2 for skin 75. The status screen library's stamp is the only date the reads carry
for it.

**The reads as filed.** The configuration is copied to `dumps/danny/harmony-665-asfound/` with a META.md and
registered as `h665_asfound_config`; the two whole flash reads as `h665_flash` and `h665_flash_2`. All three are
outside the corpus wide totals, as the 555's are. **The two flash reads carry the unit's identity** in their
first 48 bytes, so nothing reads them out. `tests/harmony_600_650_700/test_harmony_665.py` pins what they show.

**Not read.** The processor's own flash, which holds the application, the safe mode image, the bootloader and the
settings store, and so the 0.5 image itself; no key has been pressed for a scan code.

**The face**, by a person comparing the two: the Harmony 700's apart from the logo. So the drawing,
`packages/silhouettes/src/models/h665.ts`, takes the 700's by reference with only the printed model number changed,
and carries the 600's scan codes as the 700's does. `PROFILES` in `packages/remote/src/read.ts` labels product id `0xC122` "Harmony 600 or 700", which the
read scripts printed for this remote too.
