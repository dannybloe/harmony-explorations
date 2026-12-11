# The shared documents

Each file here is a test setup of the references with many cases stated at once, every case on a device, an
activity, a key or a command of its own, so that no case stands in another's way. A document is built once in a run
of the tests and many tests read that one build, `../shared.ts`. Each is also a setup a person could use: it holds
the devices of the reference it is made from, under names a person would give, so the same file can be written to
a remote and its cases looked at on the bench.

A case that needs a value a document already states for the same field is in the document beside it, named
`-otherwise`. A case about something being absent, about a count, or about a name or a command no person would
give, is in no document here: its test builds a document of its own, cut to what the case needs.

A document is built as a remote is given it: every option of the build as it comes, our record included, at the
moment its reference setup's fingerprint was recorded at. The reference setup built the same way is the build its
fingerprint is of, and is what a test holds a shared build against.

`../shared.test.ts` holds what every document here must be: listed in `../shared.ts` and named on this page, a
document the check lists nothing for, built whole with no activity left out, and holding its reference setup's
devices. Each test that reads a case asserts that the document states it.

The matrix lines are those of `matrix/matrix.json` a document states, by their number in the list `setup`.

## The Harmony 650

All five are made from `../h650-test.json`: the LG television, the Panasonic plasma, the Denon receiver, the KPN box,
the Kodi player, the HDMI switch and the Sony home theatre, with the activities TV kijken, Film kijken, Muziek, Kodi
kijken and Plasma kijken.

### `h650-tuned.json`

How single commands are sent, and one command taught. Its devices, activities, keys and screens are the test
setup's, so its build differs from the test setup's in the records below and in nothing else: eleven infrared
records, and no action list and no key of any map.

| Where | What is stated | Matrix | Read by |
|---|---|---|---|
| Plasma, VolumeUp | a held key waits 600 ms before it repeats and then repeats every 200 ms | S28, S29 | `families/commandsending.test.ts` |
| Plasma, PowerOff | the same wait and pace, on a command that is also a power step: its own record alone changes | S28, S29 | `families/commandsending.test.ts` |
| Plasma, VolumeDown | sent twice a press, where the device sends three | S26 | `families/commandsending.test.ts` |
| Plasma, Info | half a second of silence before the code | S30 | `families/commandsending.test.ts` |
| Plasma, Mute | held for a second | S27 | `families/commandsending.test.ts` |
| Plasma, PowerOn | 200 ms of silence before the code, on the command and on the power step that sends it | S30 | `families/commandsending.test.ts` |
| Sony HT, VolumeUp | held for a second, a code padded to a fixed frame | S27 | `families/commandsending.test.ts` |
| LG TV, VolumeUp | held for a second, a code with a short repeat frame | S27 | `families/commandsending.test.ts` |
| LG TV, VolumeDown | sent twice a press, on a code with a short repeat frame | S26 | `families/commandsending.test.ts` |
| KPN, Mute | taught off the box's own remote, the key held down: the code and its repeat | S4 | `families/learned-held.test.ts` |

### `h650-tuned-otherwise.json`

The second value of what `h650-tuned.json` states once, and how whole devices are timed. Its devices, activities,
keys and screens are the test setup's.

| Where | What is stated | Matrix | Read by |
|---|---|---|---|
| Plasma, Mute | held for two seconds | S27 | `families/commandsending.test.ts` |
| Sony HT, VolumeUp | held for two seconds | S27 | `families/commandsending.test.ts` |
| LG TV, VolumeUp | held for two seconds | S27 | `families/commandsending.test.ts` |
| LG TV, VolumeDown | sent five times a press | S26 | `families/commandsending.test.ts` |
| Plasma, its delays | 3.2 s after switching on, 1.1 s before the next device, 0.3 s between its commands | S21, S23, S24 | `families/devicetiming.test.ts` |
| Denon, its input delay | 1.5 s after an input | S22 | `families/devicetiming.test.ts` |
| Denon, its repeat count | every command twice a press, where the device sends three | S25 | `families/devicetiming.test.ts` |
| KPN, Mute | taught off the box's own remote, one press of the key: the code alone | S4 | `families/harmony-600-650-700/learnedcode.test.ts` |

### `h650-arranged.json`

Keys, screens and activities arranged by hand. Its devices and how their commands are sent are the test setup's.

| Where | What is stated | Matrix | Read by |
|---|---|---|---|
| Denon, its own screen | Mute, and two pages of the person's own: Inputs, with a page Tuner below it, and Sound | S59, S60 | `families/harmony-600-650-700/subscreens.test.ts` |
| Denon, the page Sound | drawn in a green of its own, the other pages in a shade of the screen above them | S61 | `families/harmony-600-650-700/subscreencolours.test.ts` |
| LG TV, its own VolumeUp key | turns the receiver up | S50 | `recipe/takeover.test.ts` |
| TV kijken, Info and Menu keys | the television's Info and its Settings | S47 | `recipe/takeover.test.ts` |
| TV kijken, its screen | a page of the person's own, Extra, holding the receiver's movie mode | S60 | `families/harmony-600-650-700/subscreens.test.ts`, `subscreencolours.test.ts` |
| TV kijken, its start and end | a wait of three seconds and the box's 7 at the start, the box's 3 at the end | S37, S38 | `families/harmony-600-650-700/activitysteps.test.ts` |
| TV kijken and Muziek, their activity keys | swapped: Watch TV starts Muziek, Listen to Music starts TV kijken | S46 | `families/harmony-600-650-700/statedactivitykeys.test.ts` |
| Film kijken, its mute key | does nothing | S48 | `recipe/takeover.test.ts` |
| Film kijken, its screen | five entries, so two pages, two of them of devices the activity does not switch on | S55, S57 | `recipe/takeover.test.ts` |
| Kodi kijken, its screen | the television's Caption and its PowerToggle, which a screen draws on two lines | S55 | `recipe/toolkitbuildrefusals.test.ts` |
| Kodi kijken, its start | Kodi's Stop, then a sequence of one command, Kodi's Menu | S37, S39 | `recipe/takeover.test.ts` |
| Plasma kijken, its Info key | runs the sequence Radio, which its screen runs too | S49, S62 | `recipe/takeover.test.ts` |
| Plasma kijken, its screen | the plasma's Pause, which is on a key and not on the plasma's own screen, and its TeletextSubtitle, drawn on two lines | S55 | `recipe/toolkitbuildrefusals.test.ts`, `families/harmony-600-650-700/activitylabelbreak.test.ts` |
| Plasma kijken, its start and end | the start runs Radio and waits a second, the end runs a second sequence, Zap | S38, S39 | `recipe/takeover.test.ts` |

Muziek states nothing but its activity key, and is what a test reads for an activity nobody arranged.

### `h650-arranged-otherwise.json`

The second way of what `h650-arranged.json` arranges once, and the look and the remote's own settings chosen
otherwise.

| Where | What is stated | Matrix | Read by |
|---|---|---|---|
| the state colours | red for a device, blue for an activity, green with nothing running | S64 | `families/harmony-600-650-700/subscreencolours.test.ts` |
| Denon, the page of its inputs | named Inputs of the receiver downstairs, too wide for its title and for the way back to it | S60 | `families/harmony-600-650-700/subscreens.test.ts` |
| Denon, the page Sound | in a red that is nearly a device's own colour | S61 | `families/harmony-600-650-700/subscreencolours.test.ts` |
| TV kijken, its screen | the page Extra, as in `h650-arranged.json`, here under the other colours | S60 | `families/harmony-600-650-700/subscreencolours.test.ts` |
| the activity keys | Kodi kijken, an activity of no type, on the middle key; TV kijken, Film kijken and Muziek on none | S46 | `families/harmony-600-650-700/statedactivitykeys.test.ts` |
| the screen light | forty seconds | S75 | no test: stated for the bench |
| the motion sensor | off | S77 | no test: stated for the bench |

### `h650-names.json`

What the screens draw of a name. Seven activities, five of them music, so that every way a name is laid out is
there.

| Where | What is stated | Matrix | Read by |
|---|---|---|---|
| the television, named Television | too wide for a row of the device list and for Help's question, drawn cut short with two dots; its own page's title draws it whole | S63 | `families/fromrecipe.test.ts`, `recipe/toolkitbuildrefusals.test.ts` |
| the home theatre, named Stéréo | letters with an accent, drawn and kept in the configuration's names | S63 | `recipe/toolkitbuildrefusals.test.ts` |
| TV kijken | a name that fits one line of its start up title | S33 | `families/harmony-600-650-700/startuptitlewrap.test.ts` |
| TV kijken, its screen | the box's Teletext shown as Teletekst and its Yellow as Žlutá, labels of the person's own | S56 | `recipe/toolkitbuildrefusals.test.ts` |
| TV kijken, its screen | a sequence named TeletextSubtitle, one word a screen breaks where its second word begins | S62 | `recipe/toolkitbuildrefusals.test.ts` |
| Klassiek Muziek, before Muziek | a name whose last word, alone on the title's second line, is another activity's whole name | S44 | `families/harmony-600-650-700/startuptitlewrap.test.ts` |
| Muziek and Zondagse Muziek, third and fourth | two names on one page of the activity menu, one ending in the other | S44 | `families/harmony-600-650-700/activitynameends.test.ts` |
| Muziekzender | a name alone on the second line of its start up title | S33 | `families/harmony-600-650-700/startuptitlewrap.test.ts`, `recipe/toolkitbuildrefusals.test.ts` |
| Muziek luisteren | a name that wraps with another word on the second line | S33 | `families/harmony-600-650-700/startuptitlewrap.test.ts` |
| Muziek luisteren, its screen | a page of the person's own, Extra, whose way back names the activity and is wider than the bottom bar | S60 | `families/harmony-600-650-700/subscreens.test.ts` |
| Films in de woonkamer boven | too wide for its menu row, its working screen's title and its start up title, drawn cut short at all three | S33 | `recipe/toolkitbuildrefusals.test.ts`, `recipe/takeover.test.ts` |

## Left to do

Where the move to shared documents stands, so it can be picked up from here. Paths are under `packages/config/test/`
unless a package is named.

### Read off a shared document now, the Harmony 650's cases

`families/commandsending.test.ts`, `families/devicetiming.test.ts`, `families/learned-held.test.ts`,
`families/fromrecipe.test.ts` (the name too wide), `recipe/takeover.test.ts` (a key, a screen, a sequence on a key
and an entry, the two kinds of step that run a sequence, a name cut short), `recipe/toolkitbuildrefusals.test.ts`
(names, labels, screen entries, the sequence's name), and in `families/harmony-600-650-700/`: `learnedcode`,
`activitysteps` (its first test), `startuptitlewrap`, `activitynameends`, `activitylabelbreak`, `subscreens`,
`subscreencolours`, `statedactivitykeys`.

Reading the test setup as its reference builds it, `referenceBuilt`: the controls of those, and `recipemaps`,
`devicenumbers`, `learnedkey` (its control), `families/language.test.ts` (in English).

### A build of their own, cut to what the case needs

`referenceCutTo` in `../shared.ts` cuts a setup to named activities and the devices those use. Cut so far:
`compose/alwayssend.test.ts` (the Harmony 650 only), `families/fromrecipe.test.ts` (the regional twins, all four
models), `families/unbuilt-fields.test.ts`, `families/devicetiming.test.ts` (a device with no power, the Harmony 650
only), `families/learned-device.test.ts` (the Harmony 650 only), `families/learned-held.test.ts` (the Harmony 650's
control), `families/harmony-600-650-700/devicenumbers.test.ts`, `recipe/toolkitattention.test.ts` (the Harmony One
and 650), `recipe/toolkitbuildrefusals.test.ts` (the widest name and one letter more, the two commands drawn alike,
the sequence at the queue's size), `recipe/takeover.test.ts` (the control without our record), and in the remote
package `test/write/sync-cut-names.test.ts` and `test/write/sync-saved-delays.test.ts`. The remote package's
`test/write/sync-adopted-run.ts` keeps the builds it makes beside a sync's own in the build cache.

### Still to do for the Harmony 650

Each still builds the whole test setup once or more for one case.

* `families/harmony-600-650-700/recipekeys.test.ts`: three builds. Its three chosen keys are stated in
  `h650-arranged.json` too, so the claims about which key sends what can be read there; the claim that the chosen
  entries and the checksum are the only bytes that differ needs a pair of its own, which a cut setup would carry.
* `families/harmony-600-650-700/activitysteps.test.ts`, its second and third test: four builds, each another
  start or end for TV kijken. Their numbers count the start's instructions, which include a switch off per device
  of the whole setup, so a cut setup moves every number; they are to be worked out again on a cut setup, or the
  cases put on four activities of a document.
* `families/harmony-600-650-700/learnedkey.test.ts`: one build, a taught Channel Up, an added command and a key
  stated to send another device's mute. No person arranges a key so, so it is a candidate for a cut setup.
* `families/harmony-600-650-700/learnedcode.test.ts`: one build, a taught code on a screen entry's command and on
  an input's command, both given the box's mute. Not for a bench document, since the receiver would no longer reach
  its input; a setup cut to TV kijken and Plasma kijken holds every place the test reads.
* `recipe/toolkitbuildrefusals.test.ts`: the two documents that spread twenty and thirty two letters beyond ASCII
  over every name. They rename every slot, so they stay builds of their own; a cut setup would have to keep one
  text of each kind a screen draws.
* `recipe/toolkitremovalbuilds.test.ts`: the Harmony 650's path of eleven removals, kept whole as the one path of
  its family. One test of the file takes a rule off a family while it builds, so the file must not read the build
  cache as it is written. Its two everyday tests build two documents the path builds again.
* `recipe/takeover.test.ts`: the tests on Logitech's compiles, which need the lab; the takeover of the reference
  with the record's choices alone, which builds the finished document again; and the build without our record.
* `recipe/takeoverkept.test.ts`: all but one on Logitech's compiles. The one on the test setup, a television
  switched on by two commands, builds the setup twice; the stated power could go into `h650-arranged.json`.
* `families/harmony-600-650-700/help.test.ts`, `fixoffer.test.ts`, `delayfixing.test.ts` and `assistant.test.ts`:
  builds with an option of the build, or a setting, switched. Each keeps its builds for the length of its file
  only; asking `builtConfiguration` would keep them from run to run. The Remote Assistant switched on is a
  document's setting, so it is a sixth document for the bench as well, `h650-assistant`.
* `families/fromrecipe.test.ts`, the document with no room: two whole builds, one inside the check and one by the
  build. The check's build is not handed back, so the two cannot share one without a change to the library.
* Not looked at: `families/harmony-600-650-700/harmony665.test.ts`, `empty.test.ts`, `assemble.test.ts`,
  `firmwarescreens.test.ts`, `screenrecords.test.ts`, `screentexts.test.ts`, `wiring.test.ts`,
  `recipe/adapt.test.ts`, `recipe/adapt-300-665.test.ts`, `recipe/toolkitsettings.test.ts`,
  `recipe/toolkitchanges.test.ts`, `recipe/screenentrylook.test.ts`, `package/mainentrybuilds.test.ts`,
  `edit/longpress.test.ts`.
* The remote package: `test/write/sync-adopted-reports.test.ts` counts reports that depend on the test setup's
  size, and each of its syncs builds the setup itself; `test/write/sync-adopted.test.ts` uses the test setup for
  its length alone, so a shorter document would do; `test/package/application-document.test.ts` is as short as
  its claim.
* The bench package's tests that build a document a unit was given: one build per unit, each another document,
  nothing to share.

### Where a takeover comes before builds

A process whose first work is a takeover builds more slowly for as long as it runs, `../built.ts`. Two converted
files still meet it in a run where another file made the shared builds first: `families/learned-held.test.ts`,
whose Harmony 650 case is first in its loop and is followed by the Harmony One's builds, which putting the 650 last
in the loop would settle; and `families/harmony-600-650-700/activitysteps.test.ts`, whose first test reads the
steps back through a takeover before the other two tests build.

### The other remotes

Nothing is made for them yet. Their tests build per model what the Harmony 650's now read off a document:

* **The Harmony 600, 665 and 700**, from `h600-five.json`, `h665-test.json` and `h700-test-bright.json`: a
  document of names, one of arranged screens and its second, as the 650's. They would be read by
  `startuptitlewrap` (600, 700), `activitynameends` (600, 700), `activitylabelbreak` (600, 700), `subscreens` and
  `subscreencolours` (600, 665, 700, which build one document twice between them), `statedactivitykeys` (600,
  665, 700), the two step tests of `recipe/takeover.test.ts` (600, 665, 700), `families/learned-device.test.ts`
  (600, 665, 700) and `assistant.test.ts`. `compose/alwayssend.test.ts` builds their whole setups three times
  each where one cut setup and one model for the byte comparison would do, and
  `recipe/toolkitremovalbuilds.test.ts` walks the 600's and the 700's whole path where the 650's carries the
  family and a step or two would do for each of them. The Harmony 600's five devices leave no room for a learned
  television beside them, so that case takes a device out first and stays a build of its own.
* **The Harmony One**, from `one-test.json`: a tuned document (a count, a held key's wait and pace, the plasma's
  delays, the Denon's input delay, a repeat count on another device than the one tuned), an arranged document (a
  key, a screen, a sequence on a key and an entry, the two kinds of step, a state stated on a change) and a names
  document (the names too wide, the accented device and label, Muziek and Zondagse Muziek). Read by
  `families/commandsending.test.ts`, `families/devicetiming.test.ts`, `families/learned-held.test.ts`,
  `families/learned-device.test.ts`, `recipe/takeover.test.ts`, `recipe/toolkitbuildrefusals.test.ts`,
  `families/fromrecipe.test.ts` and `activitynameends`. Builds of their own to cut: `oneactivityicon`,
  `recipe/library.test.ts`, `oneactivityhelp`, `composesetup`, `compose/alwayssend.test.ts`,
  `recipe/toolkitremovalbuilds.test.ts`, and the remote package's sync tests that use the One's test setup for its
  length.
* **The Harmony 300 and 350 and the Harmony Touch**: none of their tests is slow, and nothing is planned.

### How the documents were made

Each was written from its reference setup's file by stating the cases above on it, and the check lists nothing for
any. The files here are the source from now on: a case is added by editing a document, naming it in its table
above, and running `../shared.test.ts` and the tests that read it.
