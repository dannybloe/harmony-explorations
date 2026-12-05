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

**Activities and delays are measured on this model**: a document's activities were started from off and every device
was heard in the order the build predicts, and a command's tuned count, held delay, held pace and hold were each heard
as stated.[^t-665-tuned-runs]

## Learning

**Its 0.5 build learns as the Harmony 650's 0.2 does**: the session, the capture and the reports are the same
instructions with their data moved, at the addresses the Harmony 650's 0.4 holds them, so the 650's sender and reader
serve it, [the platform's usb page](../../architectures/harmony-600-650-700/usb.md#the-same-session-on-every-build-read).[^t-learn]
Its setup manual says nothing of learning, **and it has the receiver**: a 665 on 0.5 learns through this library, a
code learned off its own remote agreeing with a Harmony 650's capture of the same key.[^r-665-learn]
A learned code with a held part, held down, sends its frames and then its last frame over and over at the original
remote's rhythm, [what a learned key sends while it is held](../../infrared/sending.md#what-a-learned-key-sends-while-it-is-held)[^t-learned-held-runs].

## Not checked

* The device limit, against what the remote runs.[^unchecked]
* Favourites, help and the remote's own settings on this model.[^unchecked]

[^s136]: Stated by Logitech, by their service. [Section 136](../../../docs/findings.md#s136)
[^x-forum-table]: Stated by a third party. [The comparison table](https://www.harmony-remote-forum.de/harmony_compare.php)
[^unchecked]: Not checked.
[^t-learn]: Read in the firmware. [The test](../../../packages/usb/test/write/learn.test.ts)
[^t-learned-held-runs]: Measured on a unit. [The test](../../../packages/bench/test/learning/learned-held-runs.test.ts)
[^r-665-learn]: Measured on a unit. A Harmony 665 on 0.5 learning a KPN code from the box's own remote, two presses agreeing, the kept capture agreeing with a Harmony 650's capture of the same key, first frames within 1 microsecond.
[^t-665-tuned-runs]: Measured on a unit. [The test](../../../packages/bench/test/harmony-600-650-700/tuned-commands-600-665-700-runs.test.ts)
