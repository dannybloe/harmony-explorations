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

Not read yet.
