# Harmony 665: features

What a Harmony 665 can be set up to do.

## Capabilities

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 75 | 10 | 23 | yes | yes | no | no |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

**At most 10 devices** is Logitech's service's figure for skin 75,[^s136] two more than it gives the Harmony 650
and 700. The other columns come from the same table as the 700's, whose sources
[the 700's features page](../harmony-700/features.md) gives; a forum table lists the 665 among them.[^x-forum-table]

## Learning

**Its 0.5 build learns as the Harmony 650's 0.2 does**: the session, the capture and the reports are the same
instructions with their data moved, at the addresses the Harmony 650's 0.4 holds them, so the 650's sender and reader
serve it, [the platform's usb page](../../architectures/harmony-600-650-700/usb.md#the-same-session-on-every-build-read).[^t-learn]
Its setup manual says nothing of learning, and whether the 665 carries the receiver the firmware listens on is not
checked.[^unchecked]

## Not checked

* The device limit, against what the remote runs.[^unchecked]
* Whether a 665 has a learning receiver, and a learn on one.[^unchecked]
* Activities, favourites, help, delays and the remote's own settings on this model.[^unchecked]

[^s136]: Stated by Logitech, by their service. [Section 136](../../../docs/findings.md#s136)
[^x-forum-table]: Stated by a third party. [The comparison table](https://www.harmony-remote-forum.de/harmony_compare.php)
[^unchecked]: Not checked.
[^t-learn]: Read in the firmware. [The test](../../../packages/usb/test/write/learn.test.ts)
