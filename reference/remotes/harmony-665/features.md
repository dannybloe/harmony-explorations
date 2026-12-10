# Harmony 665: features

What a Harmony 665 can be set up to do.

## Capabilities

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 75 | 10 | 23 | yes | yes | no | no |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

**At most 10 devices** is Logitech's service's figure for skin 75, two more than it gives the Harmony 650 and 700.
The other columns come from the same table as the 700's, whose sources
[the 700's features page](../harmony-700/features.md) gives; a
[forum table](https://www.harmony-remote-forum.de/harmony_compare.php), a third party's, lists the 665 among them.

**Activities and delays work on a 665 as a document states them**: a document's activities start from off with
every device sent in the order the build predicts, and a command's tuned count, held delay, held pace and hold are
each sent as stated.

## Learning

**Its 0.5 build learns as the Harmony 650's 0.2 does**: the session, the capture and the reports are the same
instructions with their data moved, at the addresses the Harmony 650's 0.4 holds them, so the sender and reader that
serve the 650 serve it,
[the platform's usb page](../../architectures/harmony-600-650-700/usb.md#the-same-session-on-every-build-read).
Its setup manual says nothing of learning, **yet it has the receiver**: a 665 on 0.5 learns, a code learned from a set
top box's own remote, two presses agreeing, matching a Harmony 650's capture of the same key, first frames within 1
microsecond.
A learned code with a held part, held down, sends its frames and then its last frame over and over at the original
remote's rhythm, [what a learned key sends while it is held](../../infrared/sending.md#what-a-learned-key-sends-while-it-is-held).

## Not known

* The device limit the remote enforces, if any.
* Favourites, help and the remote's own settings on this model.
