# Harmony 785: features

What a Harmony 785 can be set up to do, as far as its configuration and Logitech say.

## Capabilities

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 45 | 12 | 24 | yes | yes | no | no |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

**At most 12 devices and 24 favourite channel buttons** is the model table's row for skin 45, which no
configuration or service answer for a 785 has confirmed here.[^unchecked]

## Learning a code

**Its application 4.5 carries the report writer of the Harmony 885's learn session, its sequence moved**, [learning a code](../../architectures/harmony-880-885/usb.md#learning-a-code).[^r-arch8-learn] Where a
report states its length, and so whether the 650's reader takes them, is not read, and no learn has been sent to
one.[^unchecked]

## Not checked

* Anything a person sets up on a unit, the favourite channels and learning.[^unchecked]

[^unchecked]: Not checked.
[^r-arch8-learn]: Read in the firmware. The Harmony 785's application 4.5: each report opens with `0x90` and the sequence `0x267` at `0x10B40`, which then steps by `0x10`.
