# Harmony 515: features

What a Harmony 515 can be set up to do.

## Capabilities

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 67 | 5 | none | yes | no | no | no |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

**At most 5 devices** is the community comparison table's figure, against 12 for the Harmony 525.[^x-forum-table]
No configuration has shown it either way.[^unchecked]

## Learning

**Its application 3.4 runs the Harmony 525's session with its data moved**: `0x70` to start, the Harmony 650's reports numbered from 0, and `0x80` to stop, answered `0xF0 0x70`,
[learning a code](../../architectures/harmony-5xx/usb.md#learning-a-code).[^r-arch9-learn] Whether the Harmony 515
carries a learning receiver, whether its capture's words mean what the 650's do, and a learn on a unit are not
checked.[^unchecked]

## Not checked

* The device limit, from Logitech's service or a configuration.[^unchecked]
* What Logitech's live service does with skin 67.[^unchecked]

[^x-forum-table]: Stated by a third party. [The comparison table](https://www.harmony-remote-forum.de/harmony_compare.php)
[^unchecked]: Not checked.
[^r-arch9-learn]: Read in the firmware. The Harmony 525's application 3.0 and this model's own stored application, the start, the report's `0x90` and sequence and the stop's answer located in both.
