# Todo: the remote's own help

The requirement is R44: give every activity the remote's own help, the advanced help and its delay fixing included.
Postponed from the Harmony 650's compile track, which builds without help. **Decided that both go in**, being the
troubleshooting a household relies on, while the welcome tour and the Remote Assistant at start stay out of every
configuration we build, as on the Harmony One. The Harmony 300 and 350 have no help; the other bench models are not
covered here yet.

## The Harmony 600, 650 and 700

- [x] 1 Help, short press, per activity: the "Attempting to fix" screen that resends power and inputs, then a question per device ("Is the TV on?") that resends that command
  - [x] 1.1 Read on 78 activities of 22 compiles and built from a document on the 600, 650, 665 and 700, one question per input in the document's words, read back by the same reader (`compiler.md`, "An activity's Help")
  - [x] 1.2 Run `650-activity-help.json` on the bench 650 with the test setup built with the help: in TV kijken the attempt, three questions and each answer's codes as the build states them, in Muziek no attempt and nothing sent (`docs/test-notes/harmony-650.md`)
- [x] 2 Help held five seconds: the delay fixing menu, with a picker row and five delay screens per device
  - [x] 2.1 Read: Help's repeat opens it, five screens a device, Done and "Set to default" save through `0x6C`, bounded on the 0.2, 0.4, 0.5 and 2.8 builds, six or eight slots a table (`compiler.md`, "Help held: the delay fixing menu")
  - [x] 2.2 A key per device that survives a device being removed: each device's number in its document, its toolkit id's, and the identifier built from it (decision 60, `devicenumbers.test.ts`)
  - [x] 2.3 Read: "-" and "+" step by 10 within 10 to 450 and by 5 within 0 to 20, and only a save record's case values reach the store; a full block is copied, else both blocks reformatted, the same on the 0.2, 0.4, 0.5 and 2.8 builds (`compiler.md`, "Help held: the delay fixing menu")
  - [x] 2.4 Built from a document on the 600, 650, 665 and 700: the save records, the restore in `start.reset` and the menu, read back as Logitech's 23 compiles are; a sync reads the saved delays before it writes and reports each that differs, and `recipe.takeSavedDelays` takes them into the document (decision 60, `compiler.md`, "The menu, built"); the counters and the offer are 3.3
  - [x] 2.5 Run `650-delay-fixing.json` on the bench 650 with the test setup built with the menu: a delay changed in the menu heard, kept across the batteries, and a sync that reports it; the gap shortened from 11.0 s to 7.0 s and stayed 7.0 s after the batteries, the person pressing "-" four times, and a dry run sync reported 6.0 s saved where the document gives 10.0 s (`docs/test-notes/harmony-650.md`)
- [x] 3 Help's per device parts: the "Is the X off?" question for Off, the four counters the answers bump, and the "Fix it now" wizards All Off offers once a counter is high enough; Off's Help is reached through the leftover entry's map on the activity counter, the wiring's `help`, and the counters are two variables a device read only by the advanced help and the wizards
  - [x] 3.1 Off's Help read on 22 compiles, 131 questions, and built from a document on the 600, 650, 665 and 700 after every activity's help, the questions in the document's words, read back by the same reader, a document of devices and no activity included, as Logitech's one compile of such a setup has it (`compiler.md`, "Off's Help")
  - [x] 3.2 Run `650-off-help.json` on the bench 650 with the test setup built with Off's Help: a first build drew Off's Help and the delay menu over the previous screen and was corrected, the corrected build drew its pages cleanly (`docs/test-notes/harmony-650.md`)
  - [x] 3.3 The counters a Yes bumps and the "Fix it now" offer, read on all 23 compiles, 464 questions and 290 offers, the guided fixing saving the device's own delay; built from a document on the 600, 650, 665 and 700, "Fix it now" opening the menu's screen of that delay, read back by the same readers (`compiler.md`, "All Off's offer, built")
  - [x] 3.4 Run `650-fix-offer.json` on the bench 650 with the test setup built with the offer: the offer looked right and the next dry run sync reported a delay between devices saved as 1.0 s where the document gives 0.5 s (`docs/test-notes/harmony-650.md`)
- [ ] 4 The Remote Assistant: one screen per activity, a branch on one variable before the working screen, and a shared screen for Off; the screen after a sync is the start's and stays out
  - [x] 4.1 Read on 25 compiles, 21 with it on (69 activities) and 4 off, and built from a document's `RemoteAssistant` on the 600, 650, 665 and 700, read back by the same reader; the off form unchanged, every reference at its fingerprint; nothing switches the "Starting Activity" message (`compiler.md`, "The welcome tour and the Remote Assistant")
  - [ ] 4.2 Run `650-remote-assistant.json` (in `packages/bench/irtests/later/`) on the bench 650 with the test setup built with the Assistant on, `../lab/work/remote-assistant/h650-assistant.json`; whether a restart sets its variable back to 0 is to be seen
- [x] 5 Save and restore lists for every device of a build of ours, decided by decision 60: a delay changed on the remote wins there and a sync reads it back; the menu is their only writer (section 303)
  - [x] 5.1 The restore's device constant rule, measured in section 360, is the key the build saves under: a device's identifier is the first of ours plus its number, so its key is the number, restored in the order of the numbers
- [ ] 6 The Help texts in our letters (the tour's are not needed, the tour staying out); a configuration of our own draws its activities' help in our letters since 1.1, so this is the Logitech donor's alone: The texts of Logitech's Help and tour screens keep Logitech's places, so in our letters, wider in the regular faces, 10 of their lines run 1 to 5 pixels past the right edge and the centred ones drift up to 6 pixels, measured on the bench file (section 368); a configuration of our own carries neither screen , so the overflow matters only to a file composed onto Logitech's compile; place them again when Help is built, or narrow the regular faces

## The Harmony One

- [ ] 7 The Harmony One: an activity's own help screen, built from a description; the One's compile track composes none, and the power off help is built already, section 415
  - [x] 7.1 Read on the 63 activities of Logitech's 18 English One compiles, 262 questions, each chain rebuilt byte for byte from a description, the start predicting what each sends on 63 and which are sent unasked on 56; built from a document when `activityHelp` is asked for, one question per power and per input in the document's words, read back by the same reader; a build that does not ask is its reference's fingerprint (`compiler.md`, "An activity's help" and "An activity's help, built")
  - [ ] 7.2 Run `one-activity-help.json` (in `packages/bench/irtests/later/`) on the spare Harmony One with the test setup built with the help
  - [ ] 7.3 Built by default on the One, as on the 600, 650, 665 and 700, once 7.2 has run: the One's references take new fingerprints
