# Predictions for a Harmony 880, written before it was read

Written on 28 November 2026, before the first Harmony 880 on the bench was asked anything over USB, and
committed before the read so that what it confirms is worth something. The predictions come from the two
bench Harmony 885s, which run the same application build as the 880 by the reading of the published images,
[the architecture folder](../../reference/architectures/harmony-880-885/README.md), and from the contributed
Harmony 880 configurations. The outcomes go beside the predictions once the unit is read, rather than over
them.

## What was already seen before this was written

The remote was enumerated, which sends it nothing, before these predictions were written, so these rows are
observations and not predictions:

| | seen |
|---|---|
| vendor and product id | `0x046D:0xC110`, the platform's |
| `bcdDevice` | `0x080F`: protocol 8 in the high byte and 15 in plain binary in the low, the 880's skin |
| product string | `Harmony Remote 0-4.4.2`, the string the Harmony 885s report |

## The version block, predicted field by field

| field | predicted | from |
|---|---|---|
| length | seven bytes | the 885s' and the 785s' blocks are seven bytes |
| 0 | `0x44` | application 4.4, from the product string |
| 1 | not predicted | the hardware version; the 885 units report 2.1, and no 880 unit has been read |
| 2, 3 | `0x49` from manufacturer `0x01` | the 2 MiB part every unit of this platform read so far carries |
| 4 | `0x80` | architecture 8 in the high nibble, software type 0 (a running application) in the low |
| 5 | `0x0F` | skin 15 |
| 6 | `0x08` | the platform byte |

## The memory, predicted

* The identity block at `0x000110`, holding two GUIDs as on the 885.
* A bootloader below `0x010000` that is the 885s' 4.0 build but for the skin, and the application from
  `0x010000` that is the 885s' 4.4 build but for the skin: **the claim that the 880 and 885 run one build
  rests on published images, and this unit is the first 880 to check it**. If the application differs in more
  than the skin, the reference's statement is too wide.
* The configuration at `0x020000`, with a container that states architecture 8 and skin 15 in base slot 1.
* Base slot 2 as every Harmony 880 and 885 configuration states it, `15360, 0x1E0000, 0x1FE000`.
* The staged install status at data `0x100` is not read by onboarding and not predicted.
* What the configuration holds, a Logitech setup or the built in one, is not predicted: nothing is known
  about what was last synced to the unit.

## Outcomes

Read the same day. Every prediction that named a value held but one, and that one should not have been made.

* **The version block** was `44 18 49 01 80 0F 08`: seven bytes, fields 0 and 2 to 6 exactly as predicted, and
  the hardware version, not predicted, is 1.8 where the 885 units report 2.1.
* **The application is the 885s' but for the skin**: the 64 KiB from `0x010000` differ from each bench 885's in
  two bytes, both the skin, `0x0F` here and `0x11` there. So the statement that the 880 and 885 run one
  application build now rests on a unit of each.
* **The bootloader is not the 885s', and the prediction was wrong.** It differs from theirs in 15659 bytes
  outside the page that holds the unit's own values. The architecture's
  [firmware page](../../reference/architectures/harmony-880-885/firmware.md) already said the 880 and the 885
  carry two bootloader builds, read in contributed images, so the prediction contradicted a fact on record; it
  was written from memory of the 885 and not from the page. The unit's bootloader is byte for byte the one in
  the two contributed Harmony 880 images outside that page.
* **The memory** held as predicted: the identity block at `0x000110` with values of its own, the configuration
  at `0x020000` stating architecture 8 and skin 15, byte for byte the configuration read through the
  configuration reader, and base slot 2 as every configuration of the platform states it.

**What nobody predicted**: the unit holds a setup compiled by Logitech's service in July 2018, format 1.5 with
twenty one pointers, 445498 bytes; and every 64 KiB block between its end and the staging region holds
something. This said all of it was remains of earlier configurations by their place<!--superseded--> until it was
read: four stretches from `0x090000` to `0x0E6B21` end in the container's end marker and are remains of earlier
configurations by their shape, and the fourteen blocks from `0x0F0000` to `0x1D0000` are not a configuration's shape,
with no cookie, no end marker and no erased gap longer than 256 bytes; what they are is not read,
`tests/harmony_880_885/test_harmony_880.py`.
