# Harmony Touch: features

What the Touch offers a person and what Logitech's software lets them set. No compiled configuration of this
model exists, so its limits are Logitech's word, from the manual, the service and the client. Its keys and
screens are read in its firmware, [keys.md](keys.md) and [display.md](display.md), and what a Touch does with
documents that do not come from Logitech is [below](#no-compiled-configuration-exists-for-this-model).

## The capability fields

<!-- generated:capabilities -->
| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |
|---|---|---|---|---|---|---|
| 99 | no record | no record | no record | no record | no record | yes |

Generated from `MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts` by `make remote-reference-write`. Change the source, not this block.
<!-- /generated -->

`MODELS_BY_SKIN` has no record for skin 99, so every column but the last says so, deliberately: a record
states what a model's hardware can do, and nothing has read those fields out of this model's
firmware. **Long press** is `SKINS_WITH_A_LONG_PRESS` in the same file, a list copied from
Logitech's product records, and the long press itself is measured on a Touch, [keys.md](keys.md#holding-a-key);
the platform's [README](../../architectures/harmony-touch/README.md) has which other skins do.

## What Logitech states

| | value |
|---|---|
| devices | "up to 15 different devices", Logitech's manual; Logitech's product table states 15 for skin 99 |
| favourite channels | "up to 50", with pictures, added, removed and reordered on the remote, Logitech's manual; the product table states 50 |
| activities | reorderable on the remote, Logitech's manual, "Reorder Activities"; no limit is stated, and the product table's `MaxActivities` is empty for skin 99 |
| gestures | five per activity, Logitech's manual, [display.md](display.md), which are the five gesture buttons; eleven gestures reach them, below |
| learning | through the IR window, from another remote, Logitech's manual, "Know your product" |
| delays and inputs | adjustable on the remote, per device and per activity, Logitech's manual, "Settings" |
| remote settings | a `ScreenTimeout`, where the Harmony 600 and 700 list `GlowTime`, `TiltSensor` and `RemoteAssistant`, Logitech's service |
| `IsEnabled` | true in Logitech's global product table |
| capabilities that decide the sync route | `SupportsCertificateActivation`, and **not** `LocaleEnabled`, Logitech's service |
| Harmony Desktop | on its supported list, and off the list of products it compiles for, by Logitech's client |

## Learning

**Its program learns a code on a read of `/ir/ir_cap`**: it captures first and then sends the code at once in the
command protocol's learn reports, laid out as a Harmony 650's, numbered from 0 and padded with empty reports to
eleven, [the Touch's names](../../architectures/harmony-touch/api/names.md#irir_cap-which-learns-a-code). In the
native program of build 4.15.330, `/ir/ir_cap`'s read handler is at `0x18350` and the capture at `0x17CA8`.
Logitech's client waits for ten of those reports before it stops the learn, ends the learn with nothing more sent
when an answer fails its check, and sends the stop and the close after a wait that runs out, [learning a
code](usb.md#learning-a-code). What ends its capture is not read.
**A learned code is sent as its first part alone, and a held key repeats that whole**: held down, it sends the first
part again and again, its own closing pause between, and never the held part another Harmony repeats, [what a learned
key sends while it is held](../../infrared/sending.md#what-a-learned-key-sends-while-it-is-held).

## Favourite channels

**Each favourite is a channel the remote shows as a picture, in an order the account keeps, and pressing
one sends its channel number as digit presses** to the device that the activity marked as the tuning
default changes channels with, starting that activity first when it is not running. The firmware allows more
than one such activity and device. How the digits go out is set per device on the
account: set to send the number then OK, channel 7 is 7 then OK; set to three digits, it is 0, 0,
7. The three digit setting and the start before a favourite tapped with nothing running are measured with an
infrared receiver. The remote's add screen refuses a fifty first
favourite with a warning, read in its screens, which matches Logitech's "up to 50".
A channel added by hand keeps its own number, name and uploaded picture; one from the provider's list
takes its logo from Logitech. The documents behind them and every field are
[favourites-and-settings.md](../../architectures/harmony-touch/favourites-and-settings.md).

## The remote's own settings

**Nine settings act on the remote**: the background, the user's own backgrounds, the clock's 12 or 24 hour
form, the screen's and the keys' brightness, the screen timeout, the lock screen, the edit lock and the
motion sensor; with no value from the account, brightness is 85, the timeout 10 seconds and the keys'
brightness 35. **A setting changed on the remote is kept only when the
account's settings already list it**; vibration, which the remote's software
knows, was in none of the syncs from Logitech recorded. The table is
[favourites-and-settings.md](../../architectures/harmony-touch/favourites-and-settings.md#settings).

## Beyond Logitech's software

**A Touch acts on more of its documents than MyHarmony or Harmony Desktop lets a person set.** What follows
is what the remote does with a field that neither client offers, so it is what another program writing
the documents could offer that Logitech's could not. A field the remote reads and then ignores is not on
it, and neither is fixed behaviour no document changes. All of it is read in the firmware, and what the
clients offer is read in Logitech's clients.

**On the remote's own screens too, so the clients are the only ones missing it:**

* **Gestures.** Eleven gestures reach the five gesture buttons: four swipes and a tap, each also held,
  and a double tap. The remote's gesture editor binds each to a command, a sequence or the number pad;
  neither client has a screen for any gesture.
* **The clock's form, the screen's and the keys' brightness, the timeout, the lock screen, the edit lock,
  the motion sensor and vibration.** Neither client names any of these nine settings: MyHarmony's remote
  settings page edits three settings of the older remotes, none of which a Touch has. Both clients set
  only the background and the user's own backgrounds. The remote's own settings
  screens set the nine, within the ranges below.

**Further than the remote's own screens go:**

* **The keys' light off.** A key brightness below 5 turns the key light off, and the remote's own slider
  starts at 10, so only a document reaches it.
* **A screen timeout past 30 seconds.** The remote's slider runs from 1 to 30; a value from a document
  reaches the sleep timer unclamped, and the lock screen uses half of it. Zero is
  not refused on the way either, and it is a sleep timer due at once after every wake, so zero is not a value to
  offer. Nor is a screen brightness below 4 from a document: the backlight holds it
  at 10, but the fade before the screen sleeps never ends, so the remote never sleeps on
  battery.
* **The edit lock, set from outside.** It locks the remote's Remote, Devices and Activities menus and its
  gesture editor, and not its own switch, so anyone holding the remote can turn it off again.
* **Vibration that lasts.** With no vibration row in the account's settings, which is how every sync
  from Logitech recorded arrived, the remote vibrates with effect 13 where it has a motor, and a change made on the
  remote is not kept, since the remote edits only rows the account already has. A document carrying the
  rows is the only way to make a choice stick. A row present with no value gives the effect the text
  `nil`, not 13.
* **More than five user backgrounds.** Every value of the row is fetched with its small twin, and the
  remote applies no count.

**Only a document reaches these, read in the remote's engine:**

* **A code of one's own.** A command's code and its protocol family are whatever the device document says,
  and the clients take them only from Logitech's database, from Logitech's analysis of a learned code, or
  from learning.
* **The delay for a device that has to connect first**, used in place of an activity's input delay when its
  input is flagged online.
* **Channel tuning beyond what the clients offer**: keys sent before a two or three digit channel, which
  neither client names, and keys sent before the digits. The clients offer the padding and the number then OK.
* **A code held for a set time on any step of a device's own lists**, the step's `Duration`: an input's, a
  state value's, the channel tuning's for a number past ten or a hundred, or any feature's start, finish, next or
  previous list as well as the power steps, where Harmony Desktop offers one on a power
  step only and no screen of MyHarmony offers one. A step of a sequence or an activity's start carries no
  `Duration` the engine reads,
  [devices and infrared](../../architectures/harmony-touch/devices-and-infrared.md#delays-a-device-states). This is not
  the long press of a key, which MyHarmony does set, [keys.md](keys.md#holding-a-key).
* **What Help resends first**, which the power set types decide.
* **A key or screen entry that starts an activity**, inside an activity's or a device's map; the clients
  offer that on the remote's top level, which a Touch does not have.
* **A hidden activity**, by a negative position in the order; the remote's screens then cannot find it by
  its id either.
* **Favourites on more than one activity**, and a channel number holding a dot or a dash.

**Read as possible and never exercised**, each pieced together from more than one place in the
engine: a long press on an on screen command, which the engine fires by the time
held and the screens report while it is held, except for an entry bound to a sequence; and a sequence on a
device's own keys, run in device mode.

## No compiled configuration exists for this model

**MyHarmony never asks the service to compile one.** The product's capabilities send its sync down the
provisioning route, where the remote asks the client for what it wants as a list of web requests, each by a
logical address in Logitech's own scheme, and the client performs them and hands back the
answers. So every request for a Touch configuration as a compile ends in an error, and no amount of asking
the service differently produces a file. The route is [the platform's usb.md](../../architectures/harmony-touch/usb.md).

That is why its capability fields are Logitech's word rather than measured. What a sync delivers is
Logitech's own documents, read field by field on [the platform's pages](../../architectures/harmony-touch/README.md).

**A sync need not come from Logitech's client**, and a Touch acts on documents that do not come from Logitech,
[answering a sync](../../architectures/harmony-touch/answering-a-sync.md):

* **A sync answered by another program is committed.** Every document, favourites document and picture answered
  304 leaves the remote its own, and it starts normally with its favourites in place.
* **A whole set delivered with 200 is stored and committed, and its entity tags become the remote's**: the
  configuration hash then carries those tags, and the next sync asks for the documents with them.
* **A changed value reaches what the remote does**: a sequence's delay changed in one value changes the pause
  the remote leaves between two commands, and an activity's name changed changes the name on its activity list.
* **A device composed outside Logitech's software is listed and sent**: a device with its own map and a
  definition, added to the three lists a Touch holds, shows in the device list, and each of its commands sends,
  [devices and infrared](../../architectures/harmony-touch/devices-and-infrared.md#a-device-of-ours).
* **An activity composed outside Logitech's software is listed and runs**: one from devices the remote holds,
  with a map and screen entries of its own, added to the activity and map lists, shows on the activity list and
  starts, runs, switches and stops as its record states,
  [activities and buttons](../../architectures/harmony-touch/activities-and-buttons.md#an-activity-of-ours).
* **Favourites and a logo composed outside it are shown and sent**: the user's favourites document puts the
  favourites on the screen in its order, a picture at the address of a channel's station logo is shown on that
  channel, and an added channel sends its line up number,
  [favourites and settings](../../architectures/harmony-touch/favourites-and-settings.md#favourite-channels).
* **Settings composed outside it act**: the settings document's screen brightness and timeout take effect at
  the sync's end with no restart. A context document built from a description of the fields a Touch reads is
  stored and reported in the same sync,
  [favourites and settings](../../architectures/harmony-touch/favourites-and-settings.md#settings).
* **An activity and a device of Logitech's can be taken out**: taken out of the four documents that name them,
  with every role, key, gesture, entry and protocol of the device's, the other activities start and end
  without a code of that device,
  [taking out](../../architectures/harmony-touch/activities-and-buttons.md#taking-out-an-activity-and-a-device).
* **A whole setup composed again runs as the one it was described from**: every device and every activity of
  a set of Logitech's documents, described and composed again under new ids, sends every expected code with
  every timed pause in its band,
  [activities and buttons](../../architectures/harmony-touch/activities-and-buttons.md#a-whole-setup-of-ours).
* **A configuration built from nothing runs**: six documents and a background picture written from a setup
  description, Logitech's catalogue entries and a table of code families, with no document of Logitech's as
  input, are committed; every activity starts from off and ends with every expected code, from devices of every
  code family its definitions use, and the background is drawn,
  [built from nothing](../../architectures/harmony-touch/devices-and-infrared.md#built-from-nothing).

The SDK builds and delivers such documents, [answering a sync](../../architectures/harmony-touch/answering-a-sync.md).

## An empty configuration

**A Touch takes a configuration with no device and no activity**, and shows its own empty pages. Delivered with
the remote's own context and settings and the four lists empty, it is committed and the remote starts on it:
the favourites page shows the remote's screen for no favourites, no activity page is offered, after a restart the
home page is an empty device page, and the settings menu looks as usual. The earlier lists and favourites
documents synced back restore the set before, [answering a
sync](../../architectures/harmony-touch/answering-a-sync.md#the-smallest-set-of-documents).

**The words on those screens are the firmware's and no configuration changes them.** The screen for no favourites says
"Please sign in to your Harmony account to add your favorite TV channels.", and the screens' "no activity" notice, put
up while no activity is listed when the screens load, at a start, on Off and when the remote leaves USB power after
its USB screen, until its OK is pressed, opens "You have not set up any Activities." and
asks the person to sign in to their Harmony account; both are the image's own text, one table per language, and a
configuration chooses only the language, through the context. So an application that is not
Logitech's service cannot word them otherwise, and a remote it leaves empty points the person at a Harmony account.
Right after the empty set's sync a text of that kind was seen once and not identified.

## Changes on the remote travel back

Changes made on the remote, favourite channels, backgrounds and commands among them, "are synced back to
your myharmony.com account", Logitech's manual. **Measured for the settings**: a change of the screen and button
brightness and the background went up as the remote's whole settings document, the client sent it to
Logitech's service the same as parsed JSON, and the service answered with the same document.
Logitech's client asks for the remote's changes only when nothing is waiting on the account, among its other
conditions, [usb.md](../../architectures/harmony-touch/usb.md#provisioning-instead-of-a-compile).

## Not known

* The device and activity limits as the remote enforces them; the favourites' limit is
  the remote's code, never tried on one.
* Gestures and every setting on a remote but the screen brightness and the timeout, and every item beyond
  Logitech's software above.
* The other keys of a configuration built from nothing, at a receiver, and a setup that is not a description of
  one Logitech's service built.
* What the empty device page and its menu look like in detail.
* Favourite channels and commands changed on the remote, travelling back.
