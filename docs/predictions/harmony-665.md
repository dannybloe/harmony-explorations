# Predictions for a Harmony 665, written before it was read

Written on 25 November 2026, before the first Harmony 665 on the bench was asked anything over USB, and committed
before the read so that what it confirms is worth something. No configuration and no image of a 665 exists in the lab,
and nothing of the model has been read; Logitech's service places skin 75 on the platform of the Harmony 600, 650 and
700, [the architecture folder](../../reference/architectures/harmony-600-650-700/README.md), with 10 devices, 23
favourites, a colour screen and firmware 0.2 seen. So the predictions come from that platform, measured on the bench
600, 650 and 700. The outcomes go beside the predictions once the unit is read, rather than over them.

## What was already seen before this was written

The remote was enumerated, which sends it nothing, before these predictions were written, so these rows are
observations and not predictions:

| | seen |
|---|---|
| vendor and product id | `0x046D:0xC122`, the platform's, shared with the 600, 650 and 700 |
| `bcdDevice` | `0x1075`: BCD of 1000 plus the skin, as on the 600's `0x1071`, so skin 75, the Harmony 665 |
| product string | `Harmony Remote 0-0.5.0`, where the 600 and 650 say `0-0.2.0`: an application 0.5, a build no image in the lab is of |

## The version block, predicted field by field

| field | predicted | from |
|---|---|---|
| 0 | `0x05` | application 0.5, from the product string; Logitech's service names 0.2 for the model, so this already differs from it |
| 1 | not predicted | the hardware version; the 600 reports 1.1 |
| 2, 3 | `0x1C` and `0x15`, **if it carries the 600's flash part** | the platform's flash ends at `0x200000` on all three models read |
| 4 | `0xE0` | architecture 14 in the high nibble, software type 0 (a running application) in the low |
| 5 | `0x4B` | skin 75 |
| 6 | `0x0C` | the platform byte of the 600 and the One |
| 7, 10, 11 | `0x05` | they repeat field 0 on the 600 |
| 8, 9 | not predicted | `0x00` on the 600 |

## The memory, predicted

* The identity block at program `0xFF` `+0xF400`, four 16 byte fields, so the unit can be told from the other arch 14
  units on the bench by it.
* The configuration at external `0x030000`, with a container that states architecture 14 and skin 75 in base slot 1.
* The region below `0x020000` holding something of its own, as it differs on each of the three models read: a stored
  copy of the application on the 600, nearly nothing on the 650, a staged image on the 700. Which, not predicted.

## Outcomes

Read the same day, and every prediction that named a value held:

* **The version block** was `05 14 1C 15 E0 4B 0C 05 00 00 05 05`: fields 0, 2 to 7, 10 and 11 exactly as predicted, so
  application 0.5 and the 600's flash part, which the prediction made conditional. The hardware version, not
  predicted, is 1.4, and fields 8 and 9 read zero as on the 600.
* **The configuration** sits at external `0x030000`, 958031 bytes, every container check passing, and states
  architecture 14 and skin 75 in its version word.
* **The whole external flash**, read twice, was identical both times. Past the end of the configuration it is
  erased, so it holds no earlier configuration; below `0x020000` it holds 66 bytes, as the 650 holds nearly nothing
  there; `0x020000` to `0x030000` holds the platform's status screen library.

**What nobody predicted**: the application is 0.5, a build of the platform no image in the lab is of, where
Logitech's service names 0.2 for skin 75. The application's image in the processor's own flash was not read.
