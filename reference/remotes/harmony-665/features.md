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
The remote runs more: a configuration of eleven runs on a 665 on 0.5, the eleventh, bottom left on the device list's
third page, sending its codes from its keys and its screen entry.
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

## Help, favourites and settings

On a 665 on 0.5, with a configuration the SDK builds:

* **Help** in an activity resends the activity's power and input codes and asks about its devices, a second No sending
  the device's power code; with nothing running it sends each switched device's power off. All Off after three
  counted answers offers "Fix it now". **Help held** opens the delay fixing menu: the Plasma's power on delay lowered
  from 5.0 s to 3.0 s brings its next code from 6.2 s after its power on to 4.2 s, still after the batteries are
  taken out, and "Set to default" brings 6.2 s back and leaves the delay saved at the document's value,
  [the compiler page](../../architectures/harmony-600-650-700/compiler.md#help-held-the-delay-fixing-menu).
* **Favourite channels** taken over from a Harmony 650 compile show as a page of their own whose entries send each
  channel's digits.
* **Settings**: the screen stated to stay lit 15 seconds goes dark after 15; with the tilt sensor off the remote
  stays dark when picked up; with the Remote Assistant on, its screens follow All Off and a start until it is turned
  off.

## Not known

* The device limit the remote enforces, if any.
