# Todo: later

**Archived:** dissolved: its open items went to [todo.md](../../todo.md) chapters 2 to 11, the checklists' own parts, [todo-help.md](todo-help.md), [todo-logitech.md](../todo-logitech.md), [todo-loose-ends.md](../todo-loose-ends.md) and [todo-fh.md](../todo-fh.md), or were duplicates of items there.

Everything that has to be done eventually for the library and FreeHarmony to be complete, and that is
not on the route to a configuration built entirely by us for the Harmony 650. That route is
[todo-compile-650.md](todo-compile-650.md). An item moves there when it turns out to block it. What needs
Logitech's service is gathered in [todo-secure-logitech.md](todo-secure-logitech.md) and processed in
[todo-process-logitech.md](todo-process-logitech.md), both worked beside [todo.md](../../todo.md), which sets
the order. The application's own items are in
[todo-freeharmony.md](../todo-fh.md).

The old numbers in brackets are [todo.md](../../todo.md)'s, which stays as it is until everything in it has a
home in one of the two files.

---

## 1. The device library

- [ ] 1.1 FreeHarmony: how a device is stored in our own library (was 4.1)
- [ ] 1.2 FreeHarmony: convert Logitech's database records into that format (was 4.2)
  - [x] 1.2.1 Read a device's driving rules out of the archive: timing, power, inputs, channel tuning and states, `driving.ts` (section 305)
  - [x] 1.2.2 Ask the archive's author whether his converter sorts every action list on `Order`: it does, every list, stated in his README; the raw file stays, since it holds fields the archive drops (section 305)
- [x] 1.3 The raw capture behind the infrared archive, `make catalogue-raw` and `catalogueRules`: a script that updates the archive clone, fetches a newer raw release by its checksums, extracts what the archive drops (per step send or record, input numbering, the connected app mark) into a small side file and indexes every device's position; the catalogue reader answers from both
- [x] 1.4 Confirm the archive's statement that every per input and per state list is in Order sequence, against the raw capture: all of 680091, 82622 and 29326 lists (section 305)

## 2. Learning codes

- [x] 2.1 Infrared capture over USB, read out of the firmware (section 98)
- [ ] 2.2 A learned code's tail shape
- [ ] 2.3 A learned code's storage class
- [ ] 2.4 The three encoding classes no configuration in the corpus carries

## 3. Remote settings

- [ ] 3.1 Find where each setting lives, per model
  - [ ] 3.1.1 How long the screen stays lit on the Harmony 700: which of its pair of timers it is
  - [ ] 3.1.2 RemoteAssistant, the question after an activity starts, on the Harmony 600 and 700
  - [ ] 3.1.3 TiltSensor, waking when picked up, on the Harmony 600 and 700
  - [ ] 3.1.4 The Harmony Touch's eleven, among them screen brightness and screen timeout
  - [ ] 3.1.5 The Harmony One's and the Harmony 525's, which Logitech's service does not list
- [ ] 3.2 Read and change them from FreeHarmony
- [ ] 3.3 Help and each activity's Remote Assistant on the Harmony 600, 650 and 700, and an activity's own help screen on the Harmony One (3.3.7), postponed from the 650's compile track, which builds without them; decided on 23 October 2026 that both go in, being the troubleshooting a household relies on, while the welcome tour and the Remote Assistant at start stay out of every configuration we build, as on the Harmony One (`todo-compile-one.md` 4.10)
  - [ ] 3.3.1 Help, short press, per activity: the "Attempting to fix" screen that resends power and inputs, then a question per device ("Is the TV on?") that resends that command
  - [ ] 3.3.2 Help held five seconds: the delay fixing menu, with a picker row and five delay screens per device
  - [ ] 3.3.3 Help's per device parts: the "Is the X off?" question for Off, the four counters the answers bump, and the "Fix it now" wizards All Off offers once a counter is high enough
  - [ ] 3.3.4 The Remote Assistant: one screen per activity, a branch on one variable before the working screen, and a shared screen for Off; the screen after a sync is the start's and stays out
  - [ ] 3.3.5 Save and restore lists for a composed device's delays (was todo-compile-650 4.4, L10): the remote's delay fixing menu is their only writer. The delays' truth is the configuration on the computer for now, since MyHarmony never reads a delay back off the remote; without restore lists the configuration's delay wins at start, while with them a value saved on the remote overrides it, so decide whether FreeHarmony offers the menu at all before building them (section 303)
    - [ ] 3.3.5.1 The restore's device constant rule is measured in section 360: the device id's last five decimal digits, or its last four where five exceed 65535, on 290 of 290 restore leaves; the device order is ascending by id on 20 of 23 compiles and unread on the other three
  - [ ] 3.3.6 The Help texts in our letters (the tour's are not needed, the tour staying out) (was todo-compile-650 8.2.4): The texts of Logitech's Help and tour screens keep Logitech's places, so in our letters, wider in the regular faces, 10 of their lines run 1 to 5 pixels past the right edge and the centred ones drift up to 6 pixels, measured on the bench file (section 368); a configuration of our own carries neither screen (3.13, 10), so the overflow matters only to a file composed onto Logitech's compile; place them again when Help is built (todo-later 3.3), or narrow the regular faces
  - [ ] 3.3.7 The Harmony One: an activity's own help screen, built from a description (was `todo-compile-one.md` 4.3.2); the One's compile track composes none, and the power off help is built already, section 415

## 4. The app

Moved to [todo-freeharmony.md](../todo-fh.md) chapter 1.

## 5. Other remotes, after the Harmony 650

The Harmony 600 and 700 are the 650's type and run the same code, so they are a confirmation each.
The Harmony One is a different type, with a touch screen and its own screens, so it is a port.

- [ ] 5.1 The spare Harmony One: port the 650's track
  - [x] 5.1.1 A whole configuration written (sections 222 to 251), and the clock and build timestamp stamped (sections 111 and 130)
  - [x] 5.1.2 A composed device, on hardware (sections 242 and 278), and a new device list page (sections 241, 242 and 293)
  - [x] 5.1.3 A composed activity, on hardware (sections 278 to 280), a new menu page (section 293), and Off (section 280)
  - [ ] 5.1.4 Power on and off with the long press version: not composed; whether its configurations hold long press versions is unchecked
  - [ ] 5.1.5 A power on delay: not composed, a composed device gets none on the Harmony One
  - [ ] 5.1.6 Everything else in the 650's track
- [x] 5.2 The Harmony 600: confirm the 650's track; done: todo-compile-600.md, sections 387 to 392
  - [x] 5.2.1 A whole configuration written (sections 302 and 303)
  - [x] 5.2.2 A composed device: refused while its device list is full (section 285); done (sections 388 to 390): five devices composed onto our empty 600 file, written and heard, and a sixth
  - [x] 5.2.3 A composed activity and its own device list: against its file only (sections 289, 290 and 294); done on the remote (sections 389 and 391), todo-compile-600 2.2.1 and 2.3
  - [x] 5.2.4 A delay saved on the remote overrides the configuration's (section 303), so a written delay can do nothing; done (section 391): a file of ours restores no saved delay, so its own delays run, every gap measured at least the file's delay
- [x] 5.3 The Harmony 700: confirm the 650's track; a build from nothing is its own track since 13 October 2026, [todo-compile-700.md](todo-compile-700.md); done: todo-compile-700.md, sections 382 to 386
  - [x] 5.3.1 A whole configuration written (sections 300 and 301)
  - [x] 5.3.2 A composed device: refused while its device list is full (section 285); done (sections 385 and 386): seven devices composed, written and heard
  - [x] 5.3.3 A composed activity and its own device list: against its file only, and never on the remote (was 1.2.11); done on the remote (sections 385 and 386), todo.md 1.2.11
- [ ] 5.4 Compose and write an activity for the Harmony 525; nothing can compile a configuration for that model, so there is no vendor file to check ours against (was 1.5); prepared first by [todo-prepare-525.md](todo-prepare-525.md), plan 012, which closes the rail table this starts from
  - [x] 5.4.1 One block written back unchanged (section 269)
  - [ ] 5.4.2 Whether the 0xFE fill above the state variable storage happens on the Harmony 525 too: unmeasured (was 1.3.2); read in the firmware (section 274): it fills from narrow + 2 * wide to 64; unmeasured on the remote
- [ ] 5.5 The Harmony 300 and 350, and the Harmony Touch: the file based family, read only so far; the Touch has its own track, [todo-touch.md](todo-touch.md), in the sequence as `todo.md` 3.9
- [ ] 5.6 The legacy remotes, Harmony 880, 885, 890 and 895: no compiler; two 885s on the bench, read only, prepared for writing by [todo-prepare-885.md](todo-prepare-885.md), plan 012, and compiled for by [todo-compile-885.md](todo-compile-885.md); the 890 and 895 contributed configurations only, with no firmware image anywhere
- [x] 5.7 A reference folder and a skill for every remote on the bench, the way the Harmony 650 has `reference/remotes/harmony-650/` and the `harmony-650` skill: the folder holds the model's facts with a source each, the skill says to read it first and carries that remote's write and bench procedure, so an agent sent to any remote starts from what is known; the One, 600, 700, 300 and 350 moved to [todo-process-logitech.md](todo-process-logitech.md), whose processing lands in their folders
  - [x] 5.7.4 Harmony 525, with an architecture folder of its own, and the hazard that its application firmware sits one erase block below its configuration
  - [x] 5.7.6 Harmony Touch, file based as well, read only

## 6. Fine tuning and loose ends

- [ ] 6.1 A library function for any remote: point a device's power keys in device mode at the long press version where the configuration holds one; done by hand once on the Harmony 650 (was L15)
- [x] 6.2 `blockOfStatedCode` builds a one frame press for the Memorex 32 Bit family where Logitech's compiled press holds three (was L13); done (section 350, todo.md L13): the composer builds at the device's own count, the Dell 35 of 35
- [ ] 6.3 A delay saved on a Harmony 600, 650 or 700 wins over the configuration's: left are why the bench gap moved only 0.1 of 0.5 seconds, how the compiler picks a device's key, and what wrote the Harmony 600's two saved delays (was L9)
- [ ] 6.4 Fix `deviceModeMaps`, which picks a help screen for the 700s' A/V switch, and restate section 271's counts (was 1.4.3's last item)
- [ ] 6.5 `make protocols --write` no longer reproduces `src/infrared/protocols.ts`: a measured row's counts move and four tests fail (was L12)
- [ ] 6.6 The bench's infrared monitor names no KPN frame whose first flashes the receiver merged; match it by its tail (was L11)
- [ ] 6.7 Flash reads stop out of sequence now and then in a write run, and the writer's journal does not record the error (was L8)
- [ ] 6.8 A black screen on the Harmony 650 after unplugging, once, cleared by a battery pull (was L5)
- [ ] 6.9 `GET_VERSION` field 6 and field 9's accessor, the two fields of twelve with no reading (was L3)
- [ ] 6.10 Excavate the lab: discovery is done, the reading phase is left, in tag order (was L2)
- [ ] 6.11 Five documents call the spare Harmony One's first configuration a factory configuration; it is a Logitech compile with one television and one activity, so correct the claim in place and add the wording to `archive/superseded.md`
- [ ] 6.12 Whether Logitech compiles a configuration with no activities, or none at all; MyHarmony greys out its Sync button without activities, but our compile call never goes through the button; with no activities it does (sections 352 and 364, the harvest compiles); with no devices unknown
- [x] 6.13 Six Python tests fail on the Harmony 650 and 700 compiles the long press work added to the lab, and the golden vector list lacks `h650_plasma_base`: the EzHex population counts 23 against 17, and the per config checks on those six files; done (commit 8ae451c): the six bare containers named and excluded, `h650_plasma_base`'s golden vector added
- [x] 6.14 Moved to `todo-process-logitech.md` 2.1; done there (section 359)
- [x] 6.15 Moved to `todo-process-logitech.md` 2.5; done there (section 365)
- [ ] 6.16 Moved to `todo-process-logitech.md` 2.2
- [x] 6.17 Toolchain checks walk `.claude/worktrees/`, so an agent's worktree fails the facts, prose and write review checks until it is removed
- [ ] 6.18 Read the battery before writing to a remote, and refuse or warn when it is too low; a threshold per model is a guess until measured, but a remote that is about 3 V fresh and reads under 2 V is likely too low. For FreeHarmony as much as for the bench
  - [x] 6.18.1 What each model takes, from Logitech's manuals: Harmony One one lithium ion cell; Harmony 600 and 650 AA alkaline, two on the bench 650 (the manuals do not say how many); Harmony 700 NiMH AA, charged on USB; Harmony 525 four AAA; Harmony 300 and 350 two AA; Harmony Touch an internal rechargeable; done: recorded with its source in each `reference/remotes/*/hardware.md`
  - [ ] 6.18.2 The read has been sent to the Harmony 650 only, 2860 mV against 2.92 V on a meter (section 340); whether the One, 600 and 700 answer it the same way is unchecked, and the Harmony 525 refuses it
- [ ] 6.19 MyHarmony's sync changes the Harmony 650's screen to a USB logo with arrows around it while it writes, and our writes leave the plain USB logo: find in MyHarmony's sync code which command does that, and whether a write should send it too
- [x] 6.20 Screen instruction 1 on the Harmony One, unread: six operands `0 0 176 220 0 0`, the whole screen, one call deep on every page of 23 of Logitech's 64 activity working screens, those named "Watch TV", "TV kijken", "LG WebOS" and "Chromecast", and on no start up screen; what it does (its handler in the 3.4 image) and what makes the compiler emit it; our builder emits none (section 402); done, section 425: a filled rectangle, x, y, width, height and a colour, read in the 3.4 image; our builder draws each background with one
- [ ] 6.21 A Harmony One colour button's word wider than its circle ("Yellow") lies on two colours and stays unsmoothed; settle it before the words go back on by default (a whole button in the colour was tried and rejected); was `todo-compile-one.md` 1.2.11.2.8, findings section 399
- [ ] 6.22 The Harmony One without its 29 status screens (was `todo-compile-one.md` 4.9), a choice and not a need, since 4.5 builds them: leave the 29 status screens out, the event map keeping code 9 on its screen in a form neither family builds yet, the head 29 modes shorter and every mode above it renumbered, the 58 lists out of base slot 10, which first needed `listCallSites` in `assemble.ts` to find a Harmony One's list calls (it read raw slots 10 and 8 and found 1553 of 3067 on `harvest_one_two_devices`, none inside an action list, section 413; repaired by 4.10, section 421); then a write to the spare Harmony One to see that it starts, section 413
- [ ] 6.23 Confirm more rows of the model index, `reference/remotes/README.md`, whose capability columns are a forum table's below the six confirmed skins: a configuration from any architecture 7 or 10 remote confirms a skin and its panel at once (the version reply names the skin, the architecture record the architecture), and a contributor saying which model a configuration came from turns a row into a confirmed skin; `tools/corpus.py` already reports configurations with no description. No new configurations are solicited (decision 10), so this is for ones that arrive anyway; was `reference/capabilities.md`'s wish list until plan 009's step 3.4
- [ ] 6.24 Optional, needed only if Logitech has to compile another Harmony 300 or 350 setup with favourite channels: a favourites stage for the two sending `UpdateDeviceModeButtonMaps`, behind a door of its own, a new kind of write to Logitech's service that waits for a go-ahead. The 350 keeps its favourites on the device's mode map, which `SaveButtonMaps` does not reach, commit 00ab8d5b; our own favourites are `todo-compile-350.md` 4.3 and do not depend on it (was 3.2.1 there)
- [ ] 6.25 Optional second sample for the no screen composers: Logitech's four device compile for the bench Harmony 300, `h300_programmed_config`, rebuilt by our composers from `packages/remote/setups/h300-test.json` and compared part by part (was `todo-compile-300.md` 5.1 and 5.4, made unnecessary as a track by decision 28)
- [ ] 6.26 Replacing a device's input variable, which needs a variable removal step, for composing an activity onto a file that already has one (was `todo-compile-350.md` 4.2.1; building from nothing, chapter 5, does not need it)
- [ ] 6.27 Stepping or mixed inputs, and inputs on a device whose key delay is not one tenth, which no Logitech file of this family shows (was `todo-compile-350.md` 4.2.2)
- [ ] 6.28 The Harmony Touch's gestures: its engine reads them (`todo-touch.md` 5.1) and neither MyHarmony nor Harmony Desktop ever let a person set them, so FreeHarmony composing none loses nothing anyone had; left out of `todo-touch.md` chapters 6 to 9 on 5 November 2026

## 8. The specification and the code are the product ([plan 005](../../archive/plans/005-specs-and-code.md))

Moved to [todo-reference.md](todo-reference.md) on 24 October 2026, with what was done here: the decision (8.1, decision 25) and a drawing for every bench model (8.5).

## 7. Done, carried over from todo.md

- [x] 7.1 Read a configuration: 100% of every sample's bytes attributed
- [x] 7.2 The container codec in TypeScript, proven equal to the Python reader field for field
- [x] 7.3 The USB command protocol, both directions, and the write rails
- [x] 7.4 Change a field in place, and change a section's length
- [x] 7.5 Infrared: 681 protocol families in the rhythm table, and blocks byte identical to Logitech's own compiler for the same codes
- [x] 7.6 The Harmony 700 repaired out of safe mode and taken from firmware 2.5 to 2.8 (sections 295 to 299)
- [x] 7.7 The settings store on the Harmony 600, 650 and 700 read and written over USB, and the 600's saved delay cleared (sections 304 and 305)
- [x] 7.8 A device's power variable below narrow (section 277), and the firmware's own state variables 0 to 17 (section 284)
- [x] Two copies of the corner label wrap rule, `fourSlotLabelLines` in compose.ts and `wrapAtSpaces` in devicemode.ts: made one, `wrapAtSpaces` with `LABEL_WRAP_WIDTH` (section 330)
