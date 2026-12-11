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

## The Harmony 600, 665 and 700

The Harmony 650's five documents carried over to each remote's own reference setup, under the remote's name:
`h665-tuned.json`, `h665-tuned-otherwise.json`, `h665-arranged.json`, `h665-arranged-otherwise.json` and
`h665-names.json` from `../h665-test.json`; `h700-tuned.json`, `h700-tuned-otherwise.json`, `h700-arranged.json`,
`h700-arranged-otherwise.json` and `h700-names.json` from `../h700-test-bright.json`; and `h600-tuned.json`,
`h600-tuned-otherwise.json`, `h600-arranged.json`, `h600-arranged-otherwise.json` and `h600-names.json` from
`../h600-five.json`.

**The Harmony 665's and the Harmony 700's** hold the Harmony 650's cases one for one, since their reference setups
hold the same seven devices and five activities. The Harmony 700's reference is in the bench test colours, and its
documents keep those but for `h700-arranged-otherwise.json`, which chooses the three state colours as the 650's does.

**The Harmony 600's** reference holds five devices, with no switch and no home theatre, and four activities, with
no Muziek, and is its European printing's. What its documents leave out or state otherwise for that:

| Document | Left out or stated otherwise |
|---|---|
| `h600-tuned.json`, `h600-tuned-otherwise.json` | no hold on the home theatre's volume, one second or two: there is no home theatre |
| `h600-arranged.json` | the page Sound states no colour, since a Harmony 600 draws every screen in its one grey; Film kijken's fifth entry is the box's Guide where the 650's is the switch's next input; the activity keys swapped are Kodi kijken's and TV kijken's, there being no Muziek |
| `h600-arranged-otherwise.json` | no state colours chosen and no colour for the page Sound, for the same grey; the activity keys are Kodi kijken on the middle one and TV kijken and Film kijken on none |
| `h600-names.json` | the music activities are copies of Kodi kijken under those names, the television and the Kodi; the accented name, Vidéo, is the Kodi's; the page Extra holds two of the Kodi's commands |

Read by, for these three remotes: `families/harmony-600-650-700/startuptitlewrap.test.ts` and
`activitynameends.test.ts` (the names documents of the 600 and the 700), `activitylabelbreak.test.ts` (the arranged
documents of the 600 and the 700), `subscreens.test.ts` and `subscreencolours.test.ts` (the arranged documents of
all three), `statedactivitykeys.test.ts` (the arranged documents of the 665 and the 700) and
`recipe/takeover.test.ts` (the arranged documents of all three, for the two kinds of step that run a sequence). The
other documents of the three have no test of a case yet and are held by `../shared.test.ts` alone: both tuned
documents and the second arranged document of each, and the Harmony 665's document of names.

## The Harmony One

Four documents, made from `../one-test.json`: the seven devices and five activities of the Harmony 650's test setup,
for a Harmony One. One arranged document holds what the Harmony 650's two hold, since each case here found a device
or an activity of its own; there are two tuned documents because a delay of a whole device moves the lists that send
its commands, and the tests of single commands hold that those lists do not move.

Where the last column says not yet, the test named still builds the case for itself: it is a file that loops over
several remotes, and its Harmony One half is to be turned to the document afterwards, "Left to do" below.

### `one-tuned.json`

How single commands are sent, and one command taught. Its devices, activities, keys and screens are the test
setup's, so its build differs from the test setup's in infrared records and in nothing else: no action list and no
key of any map.

| Where | What is stated | Matrix | Read by |
|---|---|---|---|
| Plasma, VolumeUp | a held key waits 600 ms before it repeats and then repeats every 200 ms | S28, S29 | not yet: `families/commandsending.test.ts` |
| Plasma, VolumeDown | sent twice a press, where the device sends three | S26 | not yet: `families/commandsending.test.ts` |
| Plasma, Info | half a second of silence before the code | S30 | no test: stated for the bench |
| Plasma, Mute | held for a second | S27 | no test: stated for the bench |
| Plasma, Aspect | sent twice a press, a command the screens of Film kijken and Plasma kijken send | S31 | no test: stated for the bench |
| KPN, Mute | taught off the box's own remote, the key held down: the code and its repeat | S4 | not yet: `families/learned-held.test.ts` |

### `one-tuned-otherwise.json`

How whole devices are timed. Its devices, activities, keys and screens are the test setup's.

| Where | What is stated | Matrix | Read by |
|---|---|---|---|
| Plasma, its delays | 3.2 s after switching on, 0.3 s between its commands | S21, S23 | not yet: `families/devicetiming.test.ts` |
| Denon, its input delay | 1.5 s after an input | S22 | not yet: `families/devicetiming.test.ts` |
| Denon, its repeat count | every command twice a press, where the device sends three | S25 | not yet: `families/devicetiming.test.ts` |

### `one-arranged.json`

Keys, screens and activities arranged by hand. Its devices and how their commands are sent are the test setup's.

| Where | What is stated | Matrix | Read by |
|---|---|---|---|
| LG TV, its own VolumeUp key | turns the receiver up | S50 | `families/harmony-one/onerecipekeys.test.ts` |
| Sony HT, its own mute key | does nothing | S51 | `families/harmony-one/onerecipekeys.test.ts` |
| Denon, its own screen | Mute, and two pages of the person's own: Inputs, of seven entries and so two pages, with a page Tuner below it, and Sound | S59, S60 | `families/harmony-one/onesubscreens.test.ts` |
| Plasma, its own screen | Aspect, 3D and a page named Extras of the plasma upstairs, too wide for its title and for the way back to it, with a page Teletext below it | S60 | `families/harmony-one/onesubscreens.test.ts` |
| TV kijken, Info and Menu keys | the television's Info and its Settings | S47 | `families/harmony-one/onerecipekeys.test.ts` |
| TV kijken, its screen | a page of the person's own, Extra, holding the receiver's movie mode | S60 | `families/harmony-one/onesubscreens.test.ts` |
| TV kijken, its start and end | a wait of three seconds and the box's 7 at the start, the box's 3 at the end | S37, S38 | `families/harmony-one/oneactivitysteps.test.ts` |
| Film kijken, its mute key | does nothing | S48 | `families/harmony-one/onerecipekeys.test.ts` |
| Film kijken, its screen | seven entries, so two pages, four of them of devices the activity does not switch on | S55, S57 | not yet: `recipe/takeover.test.ts` |
| Film kijken, its end | the Kodi's Stop and then a wait of two seconds | S37, S38 | `families/harmony-one/oneactivitysteps.test.ts` |
| Kodi kijken, its Info key | the receiver's Info, a device the activity does not switch on | S47 | `families/harmony-one/onerecipekeys.test.ts` |
| Kodi kijken, its screen | the television's Caption and its PowerToggle | S55 | not yet: `recipe/toolkitbuildrefusals.test.ts` |
| Kodi kijken, its start | Kodi's Stop, then a sequence of one command, Kodi's Menu | S37, S39 | not yet: `recipe/takeover.test.ts` |
| Plasma kijken, its Info key | runs the sequence Radio, which its screen runs too | S49, S62 | `families/harmony-one/onerecipekeys.test.ts`, `oneactivitysteps.test.ts` |
| Plasma kijken, its screen | the plasma's Pause, which is on a key and not on the plasma's own screen, and its TeletextSubtitle | S55 | not yet: `recipe/toolkitbuildrefusals.test.ts` |
| Plasma kijken, its start and end | the start runs Radio and waits a second, the end runs a second sequence, Zap | S38, S39 | `families/harmony-one/oneactivitysteps.test.ts` |

Muziek states nothing, and is what a test reads for an activity nobody arranged. `../shared.test.ts` holds that, and
that no device states both keys and a screen.

### `one-names.json`

What the screens draw of a name.

| Where | What is stated | Matrix | Read by |
|---|---|---|---|
| the television, named Woonkamertelevisie beneden | too wide for its page's title and for a row of the device list, drawn cut short with two dots at both | S63 | not yet: `families/fromrecipe.test.ts`, `recipe/toolkitbuildrefusals.test.ts` |
| the plasma, named Slaapkamertelevisie | too wide for a row of the device list alone: its page's title draws it whole | S63 | not yet: `families/fromrecipe.test.ts` |
| the home theatre, named Stéréo | letters with an accent, drawn and kept in the configuration's names | S63 | not yet: `recipe/toolkitbuildrefusals.test.ts` |
| TV kijken, its screen | the box's Teletext shown as Teletekst and its Yellow as Žlutá, labels of the person's own | S56 | not yet: `recipe/toolkitbuildrefusals.test.ts` |
| Films in de woonkamer boven, second | too wide for its start up screen, its working screen's title and its menu row, drawn cut short at all three | S33 | not yet: `families/fromrecipe.test.ts`, `recipe/toolkitbuildrefusals.test.ts`, `recipe/takeover.test.ts` |
| Muziek and Zondagse Muziek, third and fourth | two names one after the other on the activity menu, one ending in the other | S44 | not yet: `families/harmony-600-650-700/activitynameends.test.ts` |

## Left to do

Where the move to shared documents stands, so it can be picked up from here. Paths are under `packages/config/test/`
unless a package is named.

### Read off a shared document now, the Harmony 650's cases and, where a file loops over them, the 600's, 665's and 700's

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
`compose/alwayssend.test.ts` (the Harmony 600, 650, 665 and 700), `families/fromrecipe.test.ts` (the regional twins,
all four models), `families/unbuilt-fields.test.ts`, `families/devicetiming.test.ts` (a device with no power, the
Harmony 650 only), `families/learned-device.test.ts` (the Harmony 600, 650, 665 and 700),
`families/learned-held.test.ts` (the Harmony 650's control), `families/harmony-600-650-700/devicenumbers.test.ts`, `recipe/toolkitattention.test.ts` (the Harmony One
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

What is left for each:

* **The Harmony 600, 665 and 700** have their documents, above, and the files converted for the Harmony 650 read
  them. Still a build of their own in those files: `statedactivitykeys` builds the Harmony 600 twice at skin 71, the
  one the bench unit reports, where its documents are the European printing's; `startuptitlewrap` builds the Harmony
  600 once for Muziek without Klassiek Muziek, its reference holding no Muziek. Not yet touched for these three:
  `recipe/toolkitremovalbuilds.test.ts`, which walks the 600's and the 700's whole path where the 650's carries the
  family and a step or two would do for each of them; `assistant.test.ts`; and `compose/alwayssend.test.ts`, which
  makes the byte comparison on every model where one would do.
* **The Harmony One** has its four documents, above, and the tests of its own folder,
  `families/harmony-one/`, read them:
  * Read off `one-arranged.json`: `onerecipekeys` (which key sends what, a key that does nothing, a sequence on a
    key), `oneactivitysteps` (steps at a start and an end, a pause after an end's command, the two steps that run a
    sequence) and `onesubscreens` (pages of a person's own, a name too wide). Reading the test setup as its
    reference builds it: the controls of those, `onerecipemaps`, `oneactivityhelp` (the build as it comes) and
    `onereadersbystructure` (in English).
  * A build of their own, cut: `oneactivityicon` (to Muziek), `oneactivitysteps` (the action queue's limits, to TV
    kijken, so its counts are the cut setup's), `onesubscreens` (the composed path, the arranged document cut to TV
    kijken) and `onerecipekeys` (the refusals, to TV kijken).
  * A build of their own, whole and kept from run to run: `onerecipekeys`, three builds for the comparison of bytes
    and the two recorded fingerprints, which are of the whole setup, so a cut setup would need them recorded again;
    `oneactivityhelp`, the help asked for and left out, the second a recorded fingerprint and a size of the whole
    setup; `onerecipemaps`, its made up documents of two devices.
  * A build of their own that is not kept: `onereadersbystructure` in the test's own language, which is entered in
    the family's table for the length of a call, so the key a build is kept under cannot see it; and every
    composition onto a donor, `composeSetup`, which reads an archive: `composesetup`, `composecompare`,
    `composeempty`, `oneactivityhelp` (the five chains) and `onesubscreens` (the composed path). `composesetup` and
    `composecompare` compose the whole setup onto Logitech's compile and count bytes of the whole, and are as they
    were.
  * The files that loop over several remotes still build the Harmony One's half for themselves. What each would
    read: `families/commandsending.test.ts`, the held key's wait and pace and the count off `one-tuned.json`, the
    count on the plasma's VolumeDown where the test states it on VolumeUp, with five records of the plasma and one
    of the box differing and no action list; `families/devicetiming.test.ts`, the plasma's two delays, the Denon's
    input delay and the repeat count off `one-tuned-otherwise.json`, the count on the Denon where the test states it
    on the plasma; `families/learned-held.test.ts`, the taught code off `one-tuned.json`, on the box's Mute where
    the test teaches ChannelUp, and its control cut to the box alone as the Harmony 650's is;
    `recipe/takeover.test.ts`, off `one-arranged.json`: a key chosen otherwise (TV kijken's Menu), a screen chosen
    otherwise (Film kijken's seven entries), a sequence on a key and an entry (Plasma kijken's Info and Radio), a
    step running a sequence (Plasma kijken's start and end), a step running a sequence of one command (Kodi
    kijken's start), an activity's steps with a pause after the end's command (TV kijken's and Film kijken's), and
    off `one-names.json` a name cut short taken over whole; `recipe/toolkitbuildrefusals.test.ts`, the screen
    entries off `one-arranged.json` (Plasma kijken's Pause, Kodi kijken's Caption and PowerToggle) and the accented
    label, the accented device and the names only too wide off `one-names.json`; `families/fromrecipe.test.ts`, the
    names too wide off `one-names.json`, beside its twenty letters, a name no person gives, which also meet Help's
    question and stay a build of its own; `families/harmony-600-650-700/activitynameends.test.ts`, Muziek and
    Zondagse Muziek off `one-names.json`. `families/language.test.ts` reads the test setup in English, which is
    `referenceBuilt`.
  * No document holds them, so they stay builds of their own, to cut: a learned television,
    `families/learned-device.test.ts`, which adds a device; a state moved only on a change,
    `recipe/takeover.test.ts`, which changes the television's own definition, so every start and input of the
    television; `compose/alwayssend.test.ts`; `recipe/library.test.ts`, four builds of the whole setup for a note
    per device; `recipe/toolkitremovalbuilds.test.ts`; and the remote package's sync tests that use the Harmony
    One's test setup for its length.
  * Stated for the bench and read by no test: in `one-tuned.json` the silence before the plasma's Info, the hold
    on its Mute and the count on its Aspect, a command two activities' screens send. Not stated, though a Harmony
    One builds them: other colours for the three kinds of box and an activity's own icon, which move pictures all
    over a build.
* **The Harmony 300 and 350 and the Harmony Touch**: none of their tests is slow, and nothing is planned.

### How the documents were made

Each was written from its reference setup's file by stating the cases above on it, and the check lists nothing for
any. The files here are the source from now on: a case is added by editing a document, naming it in its table
above, and running `../shared.test.ts` and the tests that read it.
