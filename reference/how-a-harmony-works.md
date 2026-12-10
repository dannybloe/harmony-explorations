# How a Harmony works

A Harmony is a universal remote control. It replaces the pile of remotes that came with a television, a
set top box, an amplifier and whatever else sits under the screen, and it does that in two ways. It can
run an **activity**, such as "Watch TV", which switches the right equipment on and lets one keypad drive all
of it at once. And it can be pointed at **one device**, the television alone, which makes it behave like
that device's own remote. Everything a person does with a Harmony is one of those two, and this page is
about both, as somebody holding the remote meets them.

A Harmony is set up on a computer, in Logitech's software, and the result is sent to the remote over USB
as a **configuration**: a file that says what every key and every screen does. The other parts of this
reference are about that file, the remote's firmware and the USB conversation. This page comes first
because the file cannot tell you what the product is for: it holds what the remote will do, not why a
person wants it. Each section opens with what a person sees and gets more technical towards its end.

## The two things a Harmony can be doing

**An activity.** "Watch TV", "Listen to Music". Pressing it switches the right devices on, sets their
inputs, and gives the keypad a map that spans several devices at once: volume to the amplifier, channels
to the set top box, play and pause to whatever is playing. That is the point of a Harmony.

**Device mode.** Press **Devices** and the screen lists the devices. Pick the television and every button
on the remote now drives the television and nothing else. In Logitech's words, in
[the Harmony One user guide](https://secure.logitech.com/assets/44645/13/harmonyone-user-guide.pdf): "After you
select a device, the Harmony One controls only that device. You have access to all the commands for the device
system." The Harmony 885's manual gives the example: "If you choose Television as the device, the number, volume
and channel buttons will all control your television."

A useful picture of device mode: it is like reaching for the old remote that came in the box with that
device. There is nothing but that device on it. You cannot reach the amplifier from the television's old
remote, because it has no amplifier on it.

Both map the whole keypad. Neither is a special case of the other, and **they are two separate maps of
the same keys, authored separately**. Logitech's software has a page for each, "Changing how buttons work
for a device" and "Changing how buttons work in an Activity". In an activity any key may carry any
command of any device the person owns; in a device's map there is one device, so two devices holding the
same key is not a conflict at all.

## Getting into device mode and back

Every model has device mode, and each gets in and out differently. The way in, the way back and the words
on the screen are on each model's behaviour page: the [Harmony 525](remotes/harmony-525/behaviour.md),
[600](remotes/harmony-600/behaviour.md), [650](remotes/harmony-650/behaviour.md),
[665](remotes/harmony-665/behaviour.md), [700](remotes/harmony-700/behaviour.md),
[885](remotes/harmony-885/behaviour.md), [One](remotes/harmony-one/behaviour.md),
[Touch](remotes/harmony-touch/behaviour.md) and, with no screen, the [300](remotes/harmony-300/behaviour.md) and
[350](remotes/harmony-350/behaviour.md), whose device keys are device mode.

Two differences are worth knowing before drawing or describing any of them:

* **The Harmony 600, 650 and 700 have no Devices key.** The screen writes "Devices" above the centre key
  of the three below the display, and the manual's table of buttons lists every key with none called
  Devices, in [the Harmony 600 user manual](https://www.manualslib.com/manual/634914/Logitech-Harmony-600.html) and
  [the Harmony 650 user manual](https://www.logitech.com/assets/44635/3/harmony650-user-guide.pdf). A drawing of
  these remotes has no such key.
* **The words differ per model.** "Current Activity", the way back on a Harmony One while an activity
  runs, is that model's wording and not the product's: the 600 writes "Activity", the 525 has an
  Activities key, and on an 885 the same key that entered device mode leaves it, by their manuals.

## Device mode is not a corner of the product

It is how a person reaches a command that is not on the running activity's map, and most commands are
not: an activity binds the thirty or so buttons that make sense while watching television, and a
television answers to a hundred and more. So the ordinary use goes like this: an activity is running,
the person wants a picture setting of the television that no button in the activity sends, switches to
the television in device mode, presses it there, and switches back.

**The screen is the bigger half of device mode.** An old remote has far more buttons than a Harmony, so
what people build in device mode is **pages on the screen**: a screenful of commands at a time, for the
functions the keypad has no room for. Those would never fit an activity's keypad map, and they are not
meant to, since an activity carries what is used often. A device's screen pages and its keypad map are
comparable in size, and which is larger varies from one configuration to the next, [Modes and
keys](config-format/modes-and-keys.md#a-devices-mode-is-device-modes-keypad-map).

**Logitech advises against needing it.** The 885's manual says "you should never need to use Device mode
during normal use of your Harmony remote", and that "you can eliminate the use of device mode by
customizing your Activities", by putting the command on the display or on a button. Both are worth
knowing: the advice is how Logitech meant activities to be used, and device mode is where a device's rare
functions live, on its screen pages, without walking to the cupboard for the old remote.

## A button map belongs to a device first

Logitech's software is authored that way: a device's commands are given to buttons, and an activity then
draws on several devices' maps at once and overrides some keys of its own. Logitech's own schema, in its client,
says the same: its platform has an abstract button map with exactly **three subclasses**, one keyed by a device,
one keyed by an activity and one keyed by neither. So the two maps are two types in the vendor's model, sharing
a base and distinguished by what they hang off. That schema is for a later generation of hardware than the
remotes this reference describes, so it is evidence about the product's design and not about what a
configuration contains; [Logitech's data model](logitech/data-model/model.md) has the detail.

A configuration shows the same thing from the other side. Nearly every pair of a device and a key sends
the same command in every activity that binds it, so an activity's map reads as the device's map plus
that activity's own overrides, an amplifier's input selection being the typical one. And a device's own
map, the one device mode uses, is stated in the file per device. Both counts are in [Modes and
keys](config-format/modes-and-keys.md#a-set-is-one-activitys-keypad-map).

Two consequences, and they belong to different screens of any editor:

* **A page about a device shows that one device and mentions no activity.** Not which activity uses a
  key, not which other device holds it, not where a change will land. Inside one device's map there is
  one device, so a key sends one of its commands or nothing, and a change is one binding.
* **A page about an activity is where the rest lives.** There a key may carry any device's command, so a
  change has to reach the whole activity, and the buttons other devices already hold are the real
  constraint. Of 1105 pairs of a device and a button over fifteen of Logitech's configurations, 131 have another
  device holding that button in at least one activity that uses this one; on the receiver of one Harmony One
  configuration, 3 of its 35 buttons are its own in all eight activities that use it. That constraint belongs to
  the activity editor and not to the device one.

## Sequences

One button can send several commands in a row, with a pause between them where the equipment needs one.
Logitech calls it a sequence and most people would call it a macro: press one key and the remote sends
channel two, zero, zero, then red, then red again.

**A sequence belongs to an activity and not to a device.** In Logitech's software a sequence is authored
inside an activity and bound to a key or a button on that activity's screen. There is no sequence
that belongs to a television, and so none to reach from device mode. A configuration cannot say this: it
holds an ordered list of commands on a button and nothing about where the software offered it, so every
configuration would read the same either way.

**It draws only on the activity's own devices.** Logitech's editor probably offers the devices the activity uses
and no others, and a pause the compiler writes names exactly those devices, in the order the
activity switches them on.

### What a sequence is allowed to be: 25 steps and 20 seconds

Logitech's editor allows at most **25 steps**, each a command or a pause in whole seconds, and probably a
pause of at most **20 seconds**. The 25 counts pauses as steps: a sequence of 25 holds, for
example, 21 commands and 4 pauses.

**A pause holds the whole activity, not only the next command's device.** While a pause runs, a key
pressed in the activity is sent when the pause ends, as a Harmony 650 does with a volume key pressed
during a 20 second pause. How a pause is written, a delay in tenths of a second for every device
of the activity, is [Actions](config-format/actions.md#a-sequence-is-one-action-list-of-calls-and-per-device-pauses).

**Logitech's own maximum is not a safe bound.** A sequence of 25 steps hangs a Harmony One for good when
its touch panel is tapped heavily while it runs, three times out of three, the batteries coming out each
time to recover it. Why is not known: that sequence fills 35 of the forty places in the queue the remote
runs it from, so it does not overflow it. What is known is that the queue drops in silence
whatever does not fit, and that 25 steps can overflow it: 11 commands and 14 pauses on a three device
activity is 53 instructions, inside Logitech's limit and past the forty. The queue and its depth
are [Actions](config-format/actions.md#the-action-queue-holds-forty-instructions).

## A command appears once on an activity's screen

A sequence, and any other command, may appear only once on the screen of an activity, counting all of
that activity's pages together. The television's mute cannot go on page one and again on page three:
Logitech's software refuses the same command or sequence on a second button of the screen. That rule is
inferred from the configurations and not seen in the software.

**It is the screen's rule only.** On the keypad the same command may go on as many keys as wanted within
one activity. Counted over Logitech's compiles read, the contrast is stark, and it is probably the rule showing
through, since an absence on one surface beside plenty on the other is not what people happen to build:

| | two bindings sending the same thing |
|---|---|
| screen pages | **0** of 1319 |
| keypad maps | **20** of 44 |

A send here is the whole ordered list a button sends, so a sequence counts as one thing. Across all of one
Harmony One configuration's pages, 39 of 110 distinct sends repeat, so the rule cannot mean "once anywhere
on the remote"; an activity is what that leaves.

An editor holds this rule when a command is offered for a screen page: it refuses one that already sits
on another page of the same activity, and says where it is.

## What the screen does, and what it does not

The screen is a second set of keys: on a device's page the screen shows that device's commands, four at
a time on a Harmony 650 paged with the arrows and on the touch panel of a Harmony One. The screen's keys and the
keypad's are separate: they share no key code on the Harmony 525, One, 600 and 700, and exactly one on the
Harmony 880 and 885. So "the buttons of a device" is two questions, the keypad's and the screen's, and an
interface keeps them apart.

**The Harmony 600, 650 and 700 show no clock.** Their ordinary screen has no time on it: the manual's
account of the screen names none, and their configurations hold no timer that would redraw
one. They keep a clock in memory all the same, so a wrong clock is invisible on the
remote and is checked by reading its memory over USB, never by looking at it;
[the Harmony 650's display](remotes/harmony-650/display.md#what-the-screen-does-not-show). The Harmony One
does show the time, [its display](remotes/harmony-one/display.md#the-clock-and-the-strip-along-the-top).

**A Harmony One's screen has four keys around it that are not part of the picture**, two beside it that
turn the pages and two below it labelled by whatever the screen draws above them, and a command touched on
its screen clicks and often waits a moment before it is sent. Both are that model's own,
[keys](remotes/harmony-one/keys.md#the-two-keys-below-the-screen-and-the-page-strips) and
[behaviour](remotes/harmony-one/behaviour.md#screen-commands-click-and-wait-and-a-held-touch-repeats).

## A favourite channel is a screen button, and the channel is text

A favourite channel is a thing a person keeps, with a name and a picture if wanted, and it shows up as a
button on the screen. In Logitech's records favourites sit in a menu of their own, and each button names
the device it tunes, where a device's commands take their device from the menu they are in;
[Logitech's service](logitech/service.md#button-maps).

**Favourites are kept per device and shown per activity.** Logitech's software has a page of favourite
channels per device. An activity has one device that changes its channels, or none, and shows that
device's favourites on a page of their own, reached from a "Favorite Channels" button among its commands.
A device's favourites reach the remote only through an activity that uses it for channels: on a Harmony
650 the favourites of a television that changes no activity's channels are not in the configuration at
all, and they are once an activity uses it for channels.

**A favourite does what a sequence does.** Tuning to channel 100 is sending one, zero and zero, and a
sequence on a button does the same; what a sequence cannot do is carry a picture.

**The channel is stored as text, and that is not a detail.** Channel 1 and channel 001 are different
channels on a real set top box, and a configuration takes two different roads for them: a number that
survives being written as an integer goes through one mechanism, and one with a leading zero is spelled
out one digit at a time, [the number sender](config-format/state.md#base-slot-16-the-number-sender).
So anything that treats a channel as a number loses a channel somebody can tune to.

**In a Harmony One configuration a favourite is four structures and none of them is a keypad map**, and
nothing in any of them says a channel was typed, so a favourite there can be written and cannot be read back
as one. **On the Harmony 300 and 350 a favourite is a key of the device's own map**, one of its
favourite keys, whose press sends the channel's digits, so it reads back as that channel on that key, a
leading zero included; the order the channels were typed in is not stored, only which key holds
each.

## Holding a key is two mechanisms, and a repeat and a long press exclude each other

Three behaviours are visible: a key that does nothing more when held, a key that keeps firing while held,
and a key that does something **different** when held. That is three behaviours and two mechanisms.

**Repeating is a property of the command**, not of the key. A held key sends the held part of the
command's code for as long as it is down, so the interval a person feels is that part's own length,
per code: from 30.8 to 752 milliseconds across Logitech's compiles read, most between 60 and
120. One device can have a volume command that repeats and a power command that does not, and no
keypad map states either; [Infrared records](config-format/infrared-records.md#once-held-and-tail). On a
Harmony One a command held on the screen repeats the same way.

**A long press is a property of the button.** Logitech's own button record carries three actions, a
press, a long press and a double press, so the second is chosen by how long the key is held and belongs
to the button rather than to any command.

**The two cannot share a key.** A remote that has to choose between two actions must wait to learn which
was meant, and a key that is waiting cannot also be repeating. Read on a Harmony Touch: a key with a long
press sends nothing on the press, its long action on the first hold report at least 550 ms after the press,
about 600 ms in practice, and its short action on release,
[the Touch's activities and buttons](architectures/harmony-touch/activities-and-buttons.md#holding-a-key-and-the-long-press);
on the other models it is not known. So the third behaviour is not a third kind of key: it is a key whose long
press has taken its repeat away.

**Which models have a long press** is a list Logitech's service states,
[the remotes index](remotes/README.md#a-long-press): its product records give it to the Harmony 350, the Harmony
Touch and the Harmony Elite, and of the Harmony One, 600, 650, 700, 300 and 350, whose capabilities the service
states, only the 350 declares it. For the 300 that is Logitech's service giving it no long press: its firmware
raises the held event as the 350's does, and a configuration built for a 350 gives a 300's device keys a long press
that works, [the family's page](architectures/harmony-300-350/README.md#making-a-harmony-300-behave-as-a-harmony-350).
The Harmony 650's firmware agrees: a key raises press, repeat and release and nothing else, and only the Help key
waits longer before its repeat. On the 350 the long press is on its device keys, a second device per key,
[its behaviour page](remotes/harmony-350/behaviour.md). Its firmware makes the choice itself: a press ends
either in a release or, held past a hold time the configuration sets, in a held event and no release, and
a configuration binds a device key's first device to the release and its second to the held event; a key
with one device selects nothing on a long press.

## A remote with no screen holds exactly one activity

The Harmony 300 and 350 have no screen, and each holds one activity, started by its Watch TV key,
[the 300](remotes/harmony-300/behaviour.md) and [the 350](remotes/harmony-350/behaviour.md). Every model
with a screen holds several. Asked to copy seven activities into seventeen models' records, Logitech's
service accepts seven on every model with a screen and one on the 300, the 350 and the 200, the three
without one.

Logitech's product records state it in their own terms. The 350's record carries a maximum of one
activity and the capability `Activities`; the 300's carries no maximum and, in place of `Activities`, only
`PartiallySetupActivities`, the vendor's name for its kind of activity; the models with a screen declare
both. So the screen is what buys a remote more than one activity. The family's page is
[the Harmony 300 and 350](architectures/harmony-300-350/README.md).

## Help belongs to what is running, never to a device

**Help is not a device's feature.** It belongs to the running activity, or to the state in which nothing
is running, and a device page has none of its own.

* **In an activity**, Help tries to put that activity right: it resends the activity's power and input
  commands and then asks, device by device, whether each one is right. Held for five seconds it opens
  advanced help, where a device's delays are adjusted, by
  [the Harmony 600 user manual](https://www.manualslib.com/manual/634914/Logitech-Harmony-600.html).
  It asks only about the devices the activity uses, which Logitech's manuals call **Smart** help; **Full**
  help, which asks about every device, is a setting on the Harmony One and the Harmony 525 in Logitech's
  older software, by [the Harmony One user guide](https://secure.logitech.com/assets/44645/13/harmonyone-user-guide.pdf)
  and [the Harmony 525 user manual](https://www.manualslib.com/manual/454951/Logitech-Harmony-525.html), and no
  configuration of a Harmony 600, 650 or 700 in Logitech's compiles read holds it. The screens and lists are on
  [the compiler page](architectures/harmony-600-650-700/compiler.md#an-activitys-help).
* **With nothing running**, Help makes sure everything is off: it resends power off to the devices and
  asks "Did that fix the problem?".
* **On a device page**, the press is not the device's. A device page binds no Help key, so the press goes
  to whatever is running underneath: the activity's Help in an activity, the off one when nothing runs.
  The Help key's own "Select device" screen is a further list of devices, reached only from Help,
  [the compiler page](architectures/harmony-600-650-700/compiler.md).

This holds on the Harmony 600, 650 and 700, and on the Harmony One, whose activity help asks question for
question and sends code for code what its configuration states. On thirteen of Logitech's configurations for the
600, 650 and 700 every activity and the nothing running state bind Help, and none of 83 device modes does; the
firmware's key walk sends a press from a device page down to the running entry. On a Harmony 650, Help on a device
page with nothing running resends power off to the devices and then asks "Did that fix the problem?". On other
models it is not known.

## Not known

* Whether every difference between a device's own map and the activities' maps is a deliberate override:
  there are 136 keys where every activity agrees with the others and disagrees with the device's own
  map.
* The once per screen rule counted per activity rather than per page.
* Whether a long press on a Harmony One's screen takes as long as one on a key.
* What Help pressed on a device page does while an activity runs, which the firmware's key walk predicts and no
  remote has shown.
* Whether a long press excludes a repeat on models other than the Harmony Touch.
