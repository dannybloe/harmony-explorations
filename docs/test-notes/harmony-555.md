# Harmony 555: the bench unit

What this project has done to its Harmony 555, in order. What the model is and how it behaves is the
reference's, [the model's folder](../../reference/remotes/harmony-555/README.md) and
[the 5xx architecture](../../reference/architectures/harmony-5xx/README.md); this file is our unit only.

## The unit

A second hand Harmony 555, the first of that model on the bench. It is not a write target: no decision
permits writing it.

## Prediction, written before the first read

Enumeration already showed product id `0xC111`, `bcdDevice` `0x0930` and the product string
`Harmony Remote 0-3.0.0`. Read as on the Harmony 525 and 515, protocol 9 and skin 48, the Harmony 555 in the
reference's skin table, with application firmware 3.0.

Predicted for the reads that follow:

* the version block states firmware 3.0, architecture 9 and skin 48 (`0x30`);
* the identity block carries a per unit value, as on every remote of this platform read so far;
* the configuration region is the 525's, five 64 KiB blocks from `0x820000` to `0x870000`, and a configuration
  read passes every container check with format 1.4;
* the application at `0x810000` and the safe mode image at `0x800000` are the Harmony 525's 3.0 images, byte for
  byte, since the 555 shares the 525's application version. This is the prediction most likely to fail: the 515
  runs a build of its own.

## The first session, 19 November 2026

Read only throughout: enumeration, `GET_VERSION`, the identity block and `READ_FLASH`.

| what | outcome |
|---|---|
| the version block | `30 30 12 ff 90 30 09`: firmware 3.0, **hardware 3.0** (the 515's states 1.0; not predicted), flash `FF:12`, architecture 9 in the application, skin 48, platform `0x09`. As predicted otherwise |
| the identity block | a per unit value, recorded in the lab as `units/h555.txt` |
| a configuration read | 111411 bytes in one pass with no window retried, filed as `20261119T0607Z-h555-asfound-config.bin` in the lab's `reads/` |
| the configuration region | `0x820000` to `0x870000`, read twice, 327680 bytes each, the two identical. The first pass retried one window, at `0x824000`, a chunk out of sequence, and the second retried none. The region begins with the configuration read byte for byte, and everything after its 111411 bytes is erased |
| the firmware | the 64 KiB blocks at `0x810000` and `0x800000`. **The prediction failed**: neither is the bench Harmony 525's 3.0 image, the application differing in 13485 bytes and the safe mode image in 3248. Set beside the lab's other images afterwards, **the application is byte for byte the one kkong42 posted for a Harmony 555**, so the 555's 3.0 is a build of its own, as the 515's 3.4 is, and that contributed image is confirmed on a second unit; **the safe mode image is not theirs**, 63 bytes apart and naming `Harmony Remote 4-2.5.0` where theirs names `4-2.6.0`. Kept in the lab's `reads/` |

**The reads as filed.** The configuration is copied to `dumps/danny/harmony-555-asfound/` with a META.md and registered as
`h555_asfound_config`; the region reads as `h555_region` and `h555_region_2`; the firmware as
`h555_application_firmware` and `h555_safemode_firmware`, beside kkong42's two images as
`h555_contributed_application` and `h555_contributed_safemode`. Every one that holds a configuration is outside the
corpus wide totals, as the 515's are. `tests/harmony_5xx/test_harmony_555.py` pins what they show.

**What the reads showed that was not asked**: the safe mode container inside the application, at `0x8000`, names
skin 41, the Harmony 550, in a three byte record, where the unit is 48. With the 525's naming 18 and the 515's its
own 67, the skin a container names is not always the remote's own model; the reference's
[header records](../../reference/config-format/header-records.md) carry it.

**Still read only.** The processor's internal flash and its EEPROM were not read, since no library script reads
them. The face was read holding the unit: the 525's, with Sound and Picture on the two pills where the 525
prints Mute and Prev, and Mute and Prev each a small round key of their own above the number pad. That reading,
the manual's line drawing and the forum photograph are what `packages/silhouettes/src/models/h555.ts` is drawn
from; its preview was checked by a person and accepted as drawn, the round keys at the manual's place and
size where the photograph puts them slightly further in and larger. No key has been pressed for a scan code.
