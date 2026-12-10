# Todo: the sequence as it stood before the restructure

**Archived:** the sequence as `todo.md` held it before it was restructured around the FHSDK. Its open items went to [todo.md](../../todo.md) chapters 2 to 11, the checklists' own parts and the files in `todo/`; its ticked items stay here under the numbers other documents cite.

**The sequence lives here and nowhere else.** Seven chapters, coarse on purpose. A chapter gets broken
down into a plan under `docs/plans/` when it is reached, and the plan is linked from its item.

Either of us adds, ticks or removes items. Keep the descriptions to one line: the reasoning belongs in
a plan, in `archive/decisions.md`, or in `archive/findings.md` with a test.

**Every item asks the architecture question before it is ticked**, decision 16: does this hold on the
other architectures, and if it was not checked, the item says so. "Not checked" and "no image exists"
are complete answers; an unasked question is not. Section 274 is what prompted it, where a firmware
reading stated as a fact about Harmonys turned out to be arch 12's and the Harmony 525 does it
differently.

*Replaced `archive/plans/002-the-roadmap.md` on 6 September 2026, which carried three separate accounts of the same
sequence. The reasoning it held is `archive/plans/002-the-roadmap.md`, its decisions are
`archive/decisions.md`.*

---

## 1. Activities

Plan: [003-how-an-activity-is-built.md](../../archive/plans/003-how-an-activity-is-built.md)

- [x] 1.1 Establish how an activity is built, read off the factory configuration.
      Anatomy: [how-an-activity-is-built.md](../../archive/plans/003-how-an-activity-is-built-anatomy.md)
  - [x] 1.1.1 Which sections it occupies, and which it shares with a device
  - [x] 1.1.2 The keypad map: bindings, and the enter and leave lists
  - [x] 1.1.3 The power on sequence, and how a device's delay relates to it
  - [x] 1.1.4 The screen page and its name
  - [x] 1.1.5 The state variable it sets
  - [x] 1.1.6 What an entry in the activity switching table corresponds to: a per model prefix, one per activity, one more (section 272)
  - [x] 1.1.7 Where device mode's own keypad map comes from: the device's own screen record (section 271)
  - [x] 1.1.8 Scored against one_config and h600_config: seven of nine right, P6 incomplete, P7 wrong
- [x] 1.2 Compose an activity, the counterpart of `composeDevice`: `composeActivity`, on the Harmony One and the Harmony 600, 650 and 700
  - [x] 1.2.1 The screen half on arch 12 (Harmony One): a menu row, its hit rectangle and a drawn name (section 275)
  - [x] 1.2.2 A fourth activity, which needs a new menu page: a page counter, a pool copy, a page count, and undeadening the two page turn keys; Harmony One only, composed on two configurations and written to the spare Harmony One, which pages to four, and the device list's stale totals fixed with it (section 293)
  - [x] 1.2.3 The screen half on arch 14 (Harmony 600 and 650): the activity menu is the two row device list, a row on both buttons, and a page of one activity swaps to the full page picture; composed and checked on the 650, 600 and 700 configurations, not on hardware (section 289)
  - [x] 1.2.4 An activity's own screen mode, so its enter handler can open with an enter mode instruction as all 60 real ones do: a start up screen, then a working screen named by a base slot 14 record device mode's Activities key reaches (section 279)
  - [x] 1.2.5 Put a device's power variable below narrow, renumbering every reference: written 8 September 2026, the variable is one byte and holds 1 after a press, and the seven existing activities came through identical. The television still does not respond, so the width was not the cause (section 277)
  - [x] 1.2.6 The arch 14 send prelude: a delay step of three lists per command, read on 1598 of 1598 and composed with the device's InterDeviceDelay variable and table (section 287); seen to act on the Harmony 650 in an activity's start and in All Off, holding back the device's own command (section 335)
  - [x] 1.2.7 Power off: a composed device joins the idle map's all off list and every existing activity's enter list as 0, and a composed activity writes every other device 0. Written 24 September 2026 with the Denon in the activity, and Off switches both off (section 280)
  - [x] 1.2.8 A composed device's power on delay on arch 14: the on transition runs the power command and then a 0x72 on PowerOnDelay through a 451 case table, a hundred tenths at a time, 15 of 15, and composed; not on hardware yet (section 288)
  - [x] 1.2.9 An arch 14 activity's own screens: a start up screen of its own, "Starting" and its name, and a working screen that is a device page with "Devices" at the bottom, plus a case in the four lookup records keyed by the activity; composed and checked on the 650, 600 and 700 configurations, not on hardware (section 290)
  - [x] 1.2.10 A composed arch 14 activity's own device list, "Activity" at the bottom: the idle list with the activity's devices first, reproducing all 13 real ones pixel for pixel; written to the 650 for LG kijken, and it shows and leads back as predicted (section 294)
  - [x] 1.2.11 Check a composed activity on the Harmony 700 itself, which so far is checked only against its configuration files: written once L7 has made it a write target; done on todo-compile-700's test setup, whose activities our assembly composed: written to the bench 700 and run, every code as the file predicts (sections 385 and 386)
- [x] 1.3 Write one to the spare Harmony One and watch the television, per archive/plans/004-writing-an-activity.md
  - [x] 1.3.1 First write: the activity appears on the menu and beeps, and starts nothing (section 276)
  - [x] 1.3.2 Why: base slot 13's narrow and wide size the state variable storage and everything above it is painted with 0xFE at every boot, so the power variable held 65278 instead of 0. Measured on arch 12 and both arch 14 images, confirmed on hardware; the fill is unmeasured on arch 9
  - [x] 1.3.3 Read the spare's region fresh, since the first write invalidated the dump every later one compares against: once before every write since
  - [x] 1.3.4 Rebuild with the fixed header and write again: written 7 September 2026, 25 blocks, reads back identical, and the variable is seeded to 0 with the 0xFE run starting two bytes higher exactly as predicted
  - [x] 1.3.5 The television still does not respond: the transition fired all along and the composed send was bare, where every corpus send is paired with a 0x7C for the same device (section 278)
  - [x] 1.3.6 Cheap discriminator before building a screen: point a 0x7E at a mode the config already has. The screen changed and nothing was sent, so it was not the cause (section 278)
  - [x] 1.3.7 Pair every composed send with its 0x7C: written 24 September 2026, 25 blocks, and the activity switches the television on through the composed device (section 278)
  - [x] 1.3.8 Rebuild from the composers alone and write that: written 24 September 2026, 25 blocks, the activity shows its start up and working screens with header, pads and Devices, and comes back from device mode (section 279)
- [ ] 1.4 Write one to the Harmony 650 and watch the television, the arch 14 counterpart of 1.3
  - [x] 1.4.1 Read the cache drop and the restart in the 650's own firmware, then send each once: both as read, and the drop arms the next erase, which at 0x030000 may update a setting in the remote's settings store (section 282)
  - [x] 1.4.2 A first write that changes something: one delay byte changed and reverted, to see what a remote that keeps its settings in memory does with a new one: live straight after the restart, and every restart resets the clock (section 283)
  - [ ] 1.4.3 A composed device on the 650, catalogue to remote, as 4.3.1 did on the One
    - [x] Read whether variables 13 to 17 are the firmware's on the 650 before composing one there: they are, 0 to 17 on the Harmony One, 600, 650, 700 and 880 and 885 while the 525 keeps 0 to 12, and the rail follows (section 284)
    - [x] Compose it offline: arch 14's screen half built, the LG on its own two page device mode with a key map and on all five device lists, every check passing, 13 blocks (section 285)
    - [x] Write it once the 650 is reassembled, with `write-config.ts` against `h650_config_region`, then press its screen items, its volume key in device mode, and Off: all six predictions hold (section 285)
    - [x] Read the 650's region back and register it as the next compare base: `h650_lg_region`, the written file byte for byte
    - [x] Skip the 650's welcome tour after a write: list 660's enter becomes a call to the tour's exit, written, the tour gone (section 286)
    - [ ] Fix `deviceModeMaps`, which picks a help screen for the 700s' A/V switch because it skips a device mode with no key and counts an enter handler as one, and restate section 271's counts (section 285); the bench 700's configuration is in the lab now as a third case
  - [x] 1.4.4 A composed activity, which needed 1.2.9 first: "LG kijken" written, 14 blocks, and all eight predictions hold on the remote (section 291)
    - [x] Write the start variable, 52 on the 650, to 1 near the start of its enter list and to 0 at the end, as all 13 arch 14 activities do, or the inter device delay does not act: written with the screens and the activity runs, while whether the delay acts cannot be told by eye (sections 290 and 291)
    - [x] A region read of the 650 covering 0x110000 before the write, since the composed device's delays reach that block: `h650_pre144_region`, and `h650_post144_region` after (section 291)
  - [x] 1.4.5 How long the screen stays lit: timer 1 on the 650, MyHarmony's GlowTime, 8 seconds as compiled, written as 20 and then 10 and timed on the remote (section 292)
- [ ] 1.5 Compose and write an activity for the Harmony 525: nothing composes one yet, and nothing can compile a configuration for that model, so there is no vendor file to check ours against (section 269 wrote one block back unchanged)

## 2. Screens

- [x] 2.1 Categorise everything the remote shows; done for the Harmony 650 (section 317, todo-compile-650 7.2): every screen byte fixed, dynamic or the setup's; the 700 shares 53 of 55 fixed modes and the 600 none, the Harmony One not checked
  - [x] 2.1.1 What is identical on every remote of a model, so it can be carried; done for the Harmony 650 (section 317)
  - [x] 2.1.2 What is dynamic; done for the Harmony 650 (section 317)
  - [x] 2.1.3 What depends on the configuration's own content; done for the Harmony 650 (section 317)
- [x] 2.2 Measure 2.1.1 first: two configurations of one model side by side; done (section 317): four Harmony 650 compiles side by side, the fixed part the same size on all four to within a byte
- [x] 2.3 Build what cannot be carried; done on the Harmony 600, 650 and 700, which are built from nothing (sections 356 to 358, 363, 373, 374, 380, 382 to 388); the Harmony One not built, which is 3.5

## 3. The compiler

- [x] 3.1 Lay out a container from nothing: the section table and every address; done as todo-compile-650 10.1 (section 318): `layOutContainer`, all 13 arch 14 compiles byte for byte; arch 14 only, the Harmony One's 22 slots not done
- [x] 3.2 Place the reused pictures and glyph sets; done as todo-compile-650 10.5 (section 328): `placer.ts`, 13 of 13, and a file placed our way run on the Harmony 650; the Harmony One by the same rule since todo-compile-one 6.2 (section 426), 19 of 19, run on the spare Harmony One since todo-compile-one 7.2
- [x] 3.3 A document in, a whole container out; done as todo-compile-650 10.6 and 11.1 (sections 364, 380): a setup file in, a whole configuration out, run on the Harmony 650, 700 and 600 (sections 381, 386, 389)
- [x] 3.4 Generate the text inside a screen program rather than carrying it; done as todo-compile-650 8.1 (section 358): every text spelled from its word, 22 Logitech compiles rebuilt byte for byte; arch 14 only
- [x] 3.5 Write a fully built configuration to the spare Harmony One and use it: its own track since 15 October 2026, [todo-compile-one.md](todo-compile-one.md); done on 24 October 2026: the empty One and the test setup on it written to the spare and run with a bench test (sections 434 to 436)
- [x] 3.6 Straight after 3.5, decided on 18 October 2026: plan 005, the reference, every fact about a Harmony once in `reference/` and published as a website; its own track since 24 October 2026, [todo-reference.md](todo-reference.md)
- [x] 3.7 Straight after 3.6, decided on 24 October 2026: the Harmony 300 and 350 to the same finish line, a configuration built entirely by us, written to a bench unit and used; its own tracks, [todo-compile-350.md](todo-compile-350.md) first and then [todo-compile-300.md](todo-compile-300.md), the second closed into the first on 1 November 2026 by decision 28, the two being one remote for configurations
- [ ] 3.8 Room for a record of our own in every configuration we write, its contents undecided (FreeHarmony's document, its version, and more): carried in base slot 0, which the firmware never reads (section 81)
  - [ ] 3.8.1 Confirm no firmware seeks base slot 0 on the images not yet scanned, the Harmony 600's and 650's 0.2 among them, per architecture; the Harmony 600 and 650 0.2 builds scanned since, never 0 or 1 (section 392), beside the One 3.4 and 700 2.8 (section 81) and the 525 (section 274); left: the 650 0.4 and 700 2.5 images, and reads that bypass the seeker
  - [ ] 3.8.2 The codec writes and reads the record, kept apart from Logitech's name tree, and a configuration without one reads as having none
  - [ ] 3.8.3 Written to a bench remote and read back, the remote running unchanged
- [x] 3.9 Straight after 3.7, decided on 2 November 2026: describe the Harmony Touch, firmware first and then one sync recorded; its own track, [todo-touch.md](todo-touch.md); chapters 1 to 4 done: both directions of a sync recorded, the configuration described field by field and read by the codec, and answering a sync in place of Logitech's server reads as possible in the firmware, and in 6.7 two syncs were answered on the bench Touch, the second committed with every answer a 304 or the finish, and in 6.8 its own six documents went back with 200 under tags of ours and were committed, and in 6.9 a sequence's delay and an activity's name were each changed and put back, heard and seen on the remote; what a Touch acts on beyond Logitech's software listed, 5.1; a Touch device written by us composed, 5.3, from our own rhythm table for 577 of its 681 families, from a learned code or its raw text, with its own map; extended on 5 November 2026 to the finish line of 3.5 and 3.7, a configuration built entirely by us, answered to the bench Touch in place of Logitech's server and used, chapters 6 to 9; done in todo-touch 9.4: the test setup built from nothing, with no Logitech document as input, committed on the bench Touch and run, test 1 of 7.1 heard 38 of 38, and put back

## 4. The device library

- [ ] 4.1 FreeHarmony: how a device is stored in our own library
- [ ] 4.2 FreeHarmony: convert Logitech's database records into that format
  - [x] 4.2.1 Read a device's driving rules out of the archive, schema version 2: timing, power, inputs, channel tuning and states, `driving.ts`; a catalogue question, so no architecture applies (section 305)
  - [x] 4.2.2 Ask the archive's author whether his converter sorts every action list on `Order`, per input and per state lists included; once he confirms, delete the 329 MB raw features file from the lab and mark its register row as fetch from the release when needed (section 305); done (section 305): his README states every list is sorted on Order, confirmed against the raw capture on all 792039 lists; the raw file stays, since it holds fields the archive drops (todo-later 1.2.2)
- [x] 4.3 Turn device information into a compilation that works on a remote; done: every sub-item, 4.3.1 on the spare Harmony One and the rest on the Harmony 650
  - [x] 4.3.1 One device, six commands, catalogue to remote, television answered (section 242)
  - [x] 4.3.2 A full device of ninety commands; done as todo-compile-650 2.4 (section 325): every command the catalogue holds, laid out as Logitech does, and the whole TX-P42GT30E, 63 commands on 7 pages, run on the Harmony 650; arch 14 only
  - [x] 4.3.3 Several devices at once; done as todo-compile-650 2.7 (section 331): `composeCatalogueDevices`, one run equal to one at a time, two devices written in one run and heard on the Harmony 650
  - [x] 4.3.4 A power step the catalogue holds for a stated time, composed as its own record of the frames that fit the hold, counted as the frames that start inside the hold on the lengths the protocol definition states, and a device page's power keys pointed at it too, which Logitech's compile does not do: the Harmony 650's device mode Power On sends three frames and leaves the Panasonic off, which needs four; measured on arch 14 only (sections 306 to 309)
    - [x] The count as code: `longPressFramesOfStatedCode` over the segment lengths Logitech's definitions state, generated by `make segmentlengths`, equal to the compiles' count on all 27 long press versions (section 308)
    - [x] The long press version composed from a stated code and a hold: `longPressBlockOfStatedCode`, word for word on 26 of the 27 compiled ones, the Technics one refused for want of a press block (section 309)
    - [x] `composeDevice` takes the catalogue's power on and off as steps of their own and the power variable sends them; the Harmony 650's television composed so gets Logitech's two records word for word (section 309)
    - [x] A device page's power pads point at the step records too, in `compose-device.ts` (section 309)
    - [x] On the Harmony 650: device mode Power On switches the Panasonic television on once its screen key sends Logitech's long press version, a one byte write (section 309)

## 5. Learning codes

Deliberately later. First target is devices that already exist in a catalogue.

- [x] 5.1 Infrared capture over USB, read out of the firmware (section 98)
- [ ] 5.2 A learned code's tail shape
- [ ] 5.3 A learned code's storage class
- [ ] 5.4 The three encoding classes no configuration in the corpus carries

## 6. Remote settings

The remote's own settings rather than its devices and activities. Logitech's service lists them per model.

- [ ] 6.1 Find where each setting lives, per model
  - [ ] 6.1.1 GlowTime, how long the screen stays lit: a timer (section 292)
    - [x] On the Harmony 650: timer 1, 8 seconds as compiled, written as 20 and then 10 and timed on the remote
    - [ ] On the Harmony 700: which of its pair of timers it is, on the bench unit
  - [ ] 6.1.2 RemoteAssistant, the question after an activity starts, on the Harmony 600, 650 and 700; done on the Harmony 650 (section 345); the 600's compile without it holds none of its screens (section 347); the 700 not compiled with it off
  - [ ] 6.1.3 TiltSensor, waking when picked up, on the Harmony 600, 650 and 700; done on the Harmony 650 (sections 346, 347); the 600 and 700 not compiled with it off
  - [x] 6.1.4 The Harmony Touch's eleven, among them screen brightness and screen timeout: rows of its Settings document, `reference/architectures/harmony-touch/favourites-and-settings.md`; seven composed and four refused by `composeTouchSettings`, brightness and timeout delivered to the bench Touch, `todo-touch.md` 8.4
  - [ ] 6.1.5 The Harmony One's and the Harmony 525's, which Logitech's service does not list
- [ ] 6.2 Read and change them from FreeHarmony

## 7. The app

After 3 produces something.

- [ ] 7.1 The interface
- [ ] 7.2 Publish `packages/*` so somebody without this checkout can build it (decision 4)
- [ ] 7.3 The libraries as a base for the app, after an architecture review: [plan 013](../../archive/plans/013-the-libraries-as-a-base.md); the moves that touch the 885 branch's files wait until it is in main
  - [x] 7.3.1 The Touch's numbered experiments out of `remote/src` and `bench/src` beside their scripts, its engine model into the codec, test files named by subject
  - [x] 7.3.2 `families/touch/` renamed `families/one/`, so "touch" means the Harmony Touch only
  - [x] 7.3.3 The registry chooses by model, two kinds of family, compiled and document, and an unserved architecture refused rather than given the Harmony One's shapes
  - [x] 7.3.4 A base package for the model table, the trailer checksum and the key codes; the codec off `packages/usb`
  - [x] 7.3.5 The codec's disk readers behind a Node entry point, so its core loads in a renderer
  - [ ] 7.3.6 Explicit public surfaces per package, a test kit for the usb test helpers, `@freeharmony-sdk/lab` out of FreeHarmony's product dependencies, FreeHarmony's imports moved along; the library half done, the FreeHarmony half waits for the pass that opens it up again
  - [x] 7.3.7 One CLI helper for the scripts and one byte comparison in `bytes.ts`
  - [x] 7.3.8 The codec's top level grouped into folders and its largest files split, `inventory.ts` first; the families named after the remotes they serve, as `reference/architectures/` does (`harmony-one`, `harmony-600-650-700`, `harmony-300-350`, `harmony-880-885`), and the Harmony Touch's `src/harmony-touch/` moved in beside them as `families/harmony-touch/`
  - [x] 7.3.9 The architecture rules as a skill with tests that enforce them, and the decision recorded: the `architecture` skill, [decision 31](../../archive/decisions.md#d31)
  - [x] 7.3.10 The three write paths as library functions, the scripts thin: the config write for the compiled remotes (`write-config.ts`), the file write for the Harmony 300 and 350, and answering the Harmony Touch's sync; the rails unchanged, so FreeHarmony can call them once writing is decided
  - [x] 7.3.11 One build from a recipe for every remote served, the 885 apart: [plan 014](../../archive/plans/014-one-build-from-a-recipe.md)
    - [x] 7.3.11.1 A recipe may carry a device's definition and codes, served before the archive
    - [x] 7.3.11.2 A recipe states its whole look, typeface, inks, colours and icons, and a reference recipe leans on no default
    - [x] 7.3.11.3 `buildFromRecipe` on the codec, each family's build from nothing as a member of its interface, the Harmony Touch's documents included
    - [x] 7.3.11.4 The lab's bench written builds found per remote, rebuilt from recipes and compared, every difference explained
    - [x] 7.3.11.5 References as recipes with their codes and the fingerprints of their builds, decision 32, and `bin/reference.ts` to record them and show where a build moved
    - [x] 7.3.11.6 One test per recipe against its reference, several recipes per remote, with no lab
  - [x] 7.3.12 The test folders in logical subfolders, every package's `test/` and the Python `tests/`, the way 7.3.8 grouped the codec's source; after the two samples per family work has landed, since it edits the same files
  - [ ] 7.3.13 The FHSDK's requirements and a capability API per model, and code that names no todo: [plan 015](../../archive/plans/015-requirements-and-capabilities.md), [decision 33](../../archive/decisions.md#d33)
    - [x] 7.3.13.1 The requirements and every bench model's status as data, `docs/remote-requirements.md` generated from it, and the capability API
    - [x] 7.3.13.2 The sweep: no todo named in code or tests, each reason written out or pointed at the reference, a decision or a requirement
    - [x] 7.3.13.3 The guard test, with what remains as a debt list that only goes down
    - [x] 7.3.13.4 A test names the requirement it proves and a met is derived from the proofs; a generated checklist per bench remote with its own part below; the requirements document short and its evidence apart
    - [ ] 7.3.13.5 `todo.md` restructured around the FHSDK, per plan 015

---

## Loose ends, not part of a chapter

- [x] L1 A sequence long enough to hang a remote is refused: the action queue holds forty instructions,
      and `assertQueueFits` in `packages/config` bounds the peak depth, with its test (section 238)
- [ ] L2 Excavate the lab: discovery is done, the reading phase is left, in tag order.
      Method and grid: [lab-excavation.md](../../archive/lab-excavation.md)
- [ ] L3 `GET_VERSION` field 6 and field 9's accessor, the two fields of twelve with no reading
- [x] L4 A second arch 14 remote: the Harmony 650, arch 14's write target, while the Harmony 600 stayed excluded until L6 (section 281)
- [ ] L5 A black screen on the Harmony 650 after unplugging, once, after the write of a 20 second screen timer, cleared by a battery pull with the configuration intact; not seen after the next write (section 292)
- [x] L6 The Harmony 600 as a write target, the project's decision of 29 September 2026, while the everyday Harmony One stays excluded
  - [x] Record its identity as `h600` with `read-identity.ts --record` and read its whole configuration region into the lab, with both internal pages and the whole external flash beside it
  - [x] Write one block back unchanged with `rehearse-block.ts` (section 302)
  - [x] A real write with `write-config.ts`: the KPN box's power on delay raised and put back; it landed and the remote kept a delay saved on it instead (section 303)
- [x] L7 The Harmony 700 as a write target, the same decision, once it is on the bench
  - [x] Read its identity, its firmware and its configuration, read only; the configuration is also the third case 1.4's `deviceModeMaps` item waits for
  - [x] It arrived stuck in safe mode with one page of its application erased, and was repaired by making it reinstall its own staged copy, `reinstall-firmware.ts` (section 295)
  - [x] Taken from firmware 2.5 to 2.8 by staging Logitech's image and letting it install itself, decision 18 (section 297)
  - [x] Read the cache drop and the restart in its build, 2.8, and add it to `write-config.ts`: the drop is 0.2's at other addresses plus section 283's flag, the restart section 97's (section 299)
  - [x] Read the 2.8 application's status byte routine, `0x1AB96`, and the 2.5 restart, before staging on it from application mode again (section 298)
  - [x] Record its identity as `h700` and read its whole configuration region
  - [x] Write one block back unchanged with `rehearse-block.ts` (section 300)
  - [x] A real write with `write-config.ts`: the Denon's power on delay raised and put back, heard by the bench's infrared receiver (section 301)
- [ ] L9 A delay saved on a Harmony 600, 650 or 700 wins over the configuration's: the USB route is read, `0x13 0xB2` and `0x14 0xB3` (section 304), and the Harmony 600's saved KPN delay is cleared with it (section 305); after a start the remote holds the configuration's delay again, though the bench gap moved only 0.1 of the 0.5 seconds, and a raise to 4.5 seconds was heard in full (section 305); the television's seven copies are its account's one second hold on power on and off, predicted and confirmed on the Harmony 650 (section 305), and over twelve more devices compiled for a Harmony 650 and 700 the count is the frames that start inside the hold on the frame lengths Logitech's definition states, all 27 long press versions of six compiles (sections 306 to 308); left are why the 0.1, how the compiler picks a device's key, and what wrote the Harmony 600's two saved delays, before deciding how an editor shows or replaces one (section 303); how the compiler picks a device's key answered since: the id's last five decimal digits, or four where five exceed 65535, 290 of 290 (section 360)
- [ ] L10 `composeDevice` emits no save and restore lists for a device composed for a Harmony 600, 650 or 700, so its delays changed on the remote are lost at the next start (section 303)
- [ ] L11 The bench's infrared monitor names no KPN frame whose first flashes the receiver merged, which happened in both runs of section 303; match such a frame by its tail (section 303)
- [ ] L12 `make protocols --write` against today's lab no longer reproduces `src/infrared/protocols.ts`: a measured row's counts move (Kreatel 164 to 276) and four tests fail, so the table is held at its committed state until the drift is read
- [x] L13 `blockOfStatedCode` builds a one frame press for the Memorex 32 Bit family where Logitech's compiled press of the Dell 2300MP holds three (section 309). The table's block stays one device's count; the composer builds the Dell at its own three, 35 of 35 records whole (section 350)
- [x] L14 Composing a device onto a Harmony 600, 650 or 700 whose device list's last page is full is refused, since a new device list page is composed on the Harmony One only; the Harmony 650 with six devices is there now (section 309); done (section 312, todo-compile-650 2.3): a new device list page composed on arch 14 and seen on the Harmony 650, a fifth device opening a second page on the idle list and both activities' lists
- [ ] L15 A library function for any remote: where a device's power keys in device mode send the short press but the configuration also holds the long press version the activity uses, point those keys at the long press version. Done by hand once on the Harmony 650; long press versions seen only in Harmony 650 and 700 configurations so far, the Harmony One and 600 unchecked (section 309)
- [ ] L8 Flash reads stop out of sequence now and then in a write run, two and four whole chunks on the Harmony 700 and eleven on the 650 and the spare Harmony One, which is section 223's host side drop; what holds the reader up is open, and the writer's journal does not record the error that stopped it (section 301)

---

## Done, at chapter granularity

- [x] Read a configuration: 100% of every sample's bytes attributed
- [x] The container codec in TypeScript, proven equal to the Python reader field for field
- [x] The USB command protocol, both directions, and the write rails
- [x] Change a field in place, and change a section's length
- [x] Write to a remote: one block unchanged, a field changed and reverted, a device added, a delay
      raised, and the whole eight step sequence sent (arch 12, sections 222 to 251)
- [x] Write to a second architecture: one block unchanged on the Harmony 525 (section 269)
- [x] Write to a third architecture: one block unchanged on the Harmony 650 (section 281)
- [x] Infrared: 681 protocol families in the rhythm table, and blocks byte identical to Logitech's
      own compiler for the same codes
