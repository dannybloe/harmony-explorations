# Harmony 880: features

What a Harmony 880 can be set up to do. What the 880 and 885 share, favourite channels sent as digits, learning
a code through Logitech's site, and what Logitech's service does for the two, is the 885's
[features page](../harmony-885/features.md).

## Capabilities

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 15 | 15 | 16 | yes | yes | no | no |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

**At most 15 devices**, the figure Logitech's live service states for the Harmony 880 and the community comparison
table's alike; no configuration read holds that many.[^s131][^s136b]

**Logitech's live service has skin 15 switched off**, and it refused a Harmony 880's serial number, so it compiles
no configuration for this model from here.[^s136]

## Learning a code

**Its application, the 885's 4.4, carries the session the Harmony 650 learns through**, [learning a code](../../architectures/harmony-880-885/usb.md#learning-a-code).[^r-arch8-learn] Where a
report states its length, and so whether the 650's reader takes them, is not read, and no learn has been sent to
one.[^unchecked]

## Not checked

* Anything a person sets up on a unit: activities, sequences, favourite channels.[^unchecked]

[^s131]: Stated by Logitech, by their service. [Section 131](../../../archive/findings.md#s131)
[^s136b]: Measured in configurations. [Section 136](../../../archive/findings.md#s136)
[^s136]: Stated by Logitech, by their service. [Section 136](../../../archive/findings.md#s136)
[^unchecked]: Not checked.
[^r-arch8-learn]: Read in the firmware. Application 4.4: `0x70` sets the command state to 5 at `0x158CA`, each report opens with `0x90` and the sequence at `0x10B40`, and state 7 answers `0xF0 0x70` at `0x15E6C`.
