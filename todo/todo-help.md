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
- [ ] 2 Help held five seconds: the delay fixing menu, with a picker row and five delay screens per device
  - [x] 2.1 Read: Help's repeat opens it, five screens a device, Done and "Set to default" save through `0x6C`, bounded on the 0.2, 0.4, 0.5 and 2.8 builds, six or eight slots a table (`compiler.md`, "Help held: the delay fixing menu")
  - [x] 2.2 A key per device that survives a device being removed: each device's number in its document, its toolkit id's, and the identifier built from it (decision 60, `devicenumbers.test.ts`)
  - [x] 2.3 Read: "-" and "+" step by 10 within 10 to 450 and by 5 within 0 to 20, and only a save record's case values reach the store; a full block is copied, else both blocks reformatted, the same on the 0.2, 0.4, 0.5 and 2.8 builds (`compiler.md`, "Help held: the delay fixing menu")
  - [ ] 2.4 Build it from a document with the save records and the restore in `start.reset`, and the counters and the offer of 3.3 with it; then a sync reading the saved delays back (decision 60)
- [ ] 3 Help's per device parts: the "Is the X off?" question for Off, the four counters the answers bump, and the "Fix it now" wizards All Off offers once a counter is high enough; Off's Help is reached through the leftover entry's map on the activity counter, the wiring's `help`, and the counters are two variables a device read only by the advanced help and the wizards
  - [x] 3.1 Off's Help read on 22 compiles, 131 questions, and built from a document on the 600, 650, 665 and 700 after every activity's help, the questions in the document's words, read back by the same reader, a document of devices and no activity included, as Logitech's one compile of such a setup has it (`compiler.md`, "Off's Help")
  - [ ] 3.2 Run `650-off-help.json` on the bench 650 with the test setup built with Off's Help
  - [ ] 3.3 The counters a Yes bumps and the "Fix it now" offer, read in one compile: the offer leads into a guided fixing of the delays of its own, so they are built with the delay fixing of item 2
- [ ] 4 The Remote Assistant: one screen per activity, a branch on one variable before the working screen, and a shared screen for Off; the screen after a sync is the start's and stays out
- [ ] 5 Save and restore lists for a composed device's delays: the remote's delay fixing menu is their only writer. The delays' truth is the configuration on the computer for now, since MyHarmony never reads a delay back off the remote; without restore lists the configuration's delay wins at start, while with them a value saved on the remote overrides it, so decide whether FreeHarmony offers the menu at all before building them (section 303)
  - [ ] 5.1 The restore's device constant rule is measured in section 360: the device id's last five decimal digits, or its last four where five exceed 65535, on 290 of 290 restore leaves; the device order is ascending by id on 20 of 23 compiles and unread on the other three
- [ ] 6 The Help texts in our letters (the tour's are not needed, the tour staying out); a configuration of our own draws its activities' help in our letters since 1.1, so this is the Logitech donor's alone: The texts of Logitech's Help and tour screens keep Logitech's places, so in our letters, wider in the regular faces, 10 of their lines run 1 to 5 pixels past the right edge and the centred ones drift up to 6 pixels, measured on the bench file (section 368); a configuration of our own carries neither screen , so the overflow matters only to a file composed onto Logitech's compile; place them again when Help is built, or narrow the regular faces

## The Harmony One

- [ ] 7 The Harmony One: an activity's own help screen, built from a description; the One's compile track composes none, and the power off help is built already, section 415
