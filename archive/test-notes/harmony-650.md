# Harmony 650 test notes

The bench Harmony 650: how it arrived, what has been done to it, what its reads and runs showed, and
where its files are. What it showed about the model is in `reference/remotes/harmony-650/` and about the
architecture in `reference/architectures/harmony-600-650-700/`; this file keeps what is one unit's, and
the bench observations whose argument is in no archive section. These moved out of the model folder in
plan 009 step 3.1.

## The unit

| unit | standing | source |
|---|---|---|
| one Harmony 650, skin 72, second hand | **a write target** since 27 September 2026, the project owner's decision: it may be reprogrammed freely as the work needs. Its identity record is `h650` in the lab's `units/`, and the two GUIDs live only in `units/h650.txt` | `CLAUDE.md`, findings section 281 |

It arrived programmed through MyHarmony on the second test account with the KPN set top box, the Denon
receiver and the LG television, section 281. Its later configurations add a PS3, Kodi and a Panasonic
plasma, the last through a MyHarmony sync, section 305, and this project has composed devices and
activities onto it. What it holds at any moment is in the lab's `reads/` and not here.

* **Version block**: firmware 0.2, **hardware 1.2**, where the bench Harmony 600 reports 1.1; software
  type 0. Measured, version block byte 1, in the JSON beside each configuration read, first
  `reads/20260927T0840Z-h650-programmed-config.json`. Section 281 says the two units differ without
  stating either value, so the hardware version has no archive section and the reference lists it as
  not checked.
* **Not updated to 0.4**, and nothing proposes it. It was programmed with MyHarmony at 0.2 while
  MyHarmony's own version list names 0.4 for this model, read on 7 October 2026, so on this unit a sync
  did not wait for the listed version. That is the observation that does not fit the reading that the
  list's missing images are where a sync of the 600 or the 700 stopped; it moved here from the
  `myharmony-service` skill in plan 009's step 6.2.
* **Safe mode has never been entered** on this unit; the reinstall and the staging write have never
  been sent to it.
* `PROFILES` in `packages/remote/src/read.ts` labels product id `0xC122` "Harmony 600, 650, 665 or 700", the four
  models that enumerate with it; it said "Harmony 600 or 700" when this unit was first read.

## The test account

The unit's account, what MyHarmony showed for it, and Logitech's capability answer for its entry are in
[accounts.md](accounts.md); the answer is held by `tests/logitech/test_product_capabilities.py`.

## Memory, as read

Read only on 27 September 2026, section 281: both internal pages, the whole external flash and the
configuration, which agree byte for byte over the configuration's range. A whole external flash read of
this unit carries its identity in the block at zero, so a region read of the 650 never leaves the lab for
one more reason than a configuration does.

* **The settings store** as found: three records, all setting `0x80`, values `0xF8`, `0xFF` and `0xFE`,
  the second block erased, section 282. No delay saved.
* **The configuration** as found: 907660 bytes from `0x030000`, built by Logitech's service the day
  before it was read, section 281; `narrow` 62, section 284. After the Panasonic sync, 1016225 bytes,
  section 305.
* **The clock is the write's stamp after a restart**, measured on 8 October 2026: a write stamped the
  seven clock records with seconds 37, minutes 34, hour 8, day 7, weekday 4, month 9, year 26, and
  straight after the writer's restart the first seven state variables read 48, 34, 8, 7, 4, 9 and 26,
  the stamp plus the 11 seconds since the restart. Day and month count from 0 and the weekday from
  Sunday, section 322, so that is Thursday 8 October 2026, 08:34:48. No archive section records this
  run; the reference rests the same claim on section 283.

The lab's `reads/` holds the 650's configuration and region reads in the order they were taken, from the
as found read through every write; `tests/lab.py` and `packages/lab` name the ones the tests use, all
beginning `h650_`. Which one is current is the newest read, and nothing here asserts it.

## Firmware images in the lab

Never in this repository. Checksums, where published, are in `docs/checksums.md`.

| file in `lab/firmware/` | what | checksum |
|---|---|---|
| `packages/harmony_650_firmware_0_4.hfw` | Logitech's 0.4 package, from the repair site | SHA-256 in `docs/checksums.md` |
| `derived/650-0.4-Region_2-code-base0x9000.bin` | its application | in `docs/checksums.md` |
| `derived/650-0.4-Region_3-gspm-base0x20000.bin` | its safe mode configuration, 7115 bytes | in `docs/checksums.md` |
| `derived/650-0.2-code-base0x9000-bench.bin` | the bench unit's own 0.2 application, read off it | not listed, being one unit's |

The unit's two internal pages are in the lab's `reads/` as region reads; `tests/lab.py` names the second
`h650_page_ff` and the 0.2 application cut from the first `h650_bench_code`.

## Listed by the libraries

On 20 November 2026 the unit was plugged in and listed by the libraries' own listing, `listHarmony`, which opens
nothing and sends nothing. It was on the list of remotes the libraries open, with product id `0xC122`, the Harmony
600's and 700's too, and release word `0x1072`; `skinId` read that as skin 72 and the answer about that skin named it
a Harmony 650. `packages/remote/test/write/sync-adopted.test.ts` walks the same values.

## What has been sent to this unit

| command | standing and source |
|---|---|
| `GET_VERSION`, `READ_FLASH` external and both internal pages | read only, section 281 |
| `READ_MISC` selector 7, live data memory | config derived variables read live, section 283; the verdict flags `0x68B` and setting `0x80`'s copy `0x744`, section 354 |
| `READ_MISC` selector `0x0C` detail 1, the battery voltage | in millivolts, section 340; 2860 mV read against 2.92 V on a multimeter in the battery section below |
| `ERASE_FLASH` and `WRITE_FLASH`, configuration blocks | first a block written back unchanged, with the blocks either side identical before and after the erase and the whole configuration read back with the SHA-256 of the read before it, section 281; then a power on delay raised and put back, two blocks each way, live in the remote's memory straight after the restart, section 283; then real changes, sections 283 onwards |
| the cache drop, `WRITE_MISC` selector `0x02` | section 282 |
| the restart, the escape's `0x02` | section 282; the restart was also seen on the remote |
| the settings read | the sync's read of the delays the remote saved answered in the Help section below; the settings write **never sent** to this unit |
| the reinstall, the staging write | **never sent** |

**Reads that misbehave**: flash reads during write runs occasionally drop out of sequence on this unit,
"expected 0x45, got 0x0", and a rerun succeeds, section 294 and `todo.md` L8. The cause is not checked.
The `harmony-650` skill lists the other things the bench does that are not faults.

## Bench runs

Step lists in `packages/bench/irtests/` for the 650: `done/650-activities.json`, the reference run of its
activities and Off; `done/650-panasonic-power-hold.json`, section 306; `done/650-lg-volume.json`, the
runner's smoke test; `done/650-composed-power.json`, section 320; and `650-combined.json`, the combined
bench file. Their recordings are in the lab's `reads/`.

Observations at the bench whose argument is in `todo-compile-650.md` and the lab's recordings rather than
in an archive section, so the reference states them only as far as a section carries them:

* **Six, seven and eight devices.** The unit holds six devices in `h650_panasonic_config` and accepted a
  MyHarmony sync with them, section 305 and section 317's table. Logitech's service compiled seven for
  it, the test setup's seven devices put on a 650 record and compiled by a MyHarmony sync,
  `todo-compile-650.md` 1.6 (`h650_start_config`, section 364). **The remote runs eight**: the TX-29AK40F
  and the Knoll composed in one run onto the six device configuration each sent their codes from their
  own pages, `todo-compile-650.md` 2.7; section 331 composed them and says nothing composed that way had
  been written when it was written. The architecture's README carried this as "8, `todo-compile-650.md`
  2.7" in a "bench unit" row until plan 009 step 3.1; it now gives six, from section 305, and marks the
  rest as held by no archive section.
* **A fifth device opens a second device list page** on a list a person reaches: the Sony DAV-C540
  composed onto a four device configuration opened a second page on the idle list and on both
  activities' own lists, `todo-compile-650.md` 2.3,
  `reads/20261008T082745Z-ir-test-harmony-650-a-fifth-device-opens-a-second-device-list-page.json`.
* **The activity menu paged** 1/3, 2/3 and 3/3 and wrapped on the combined file, and in Kijk TV volume and
  mute went to the Denon and channels, digits and OK to the KPN box, measured on air,
  `todo-compile-650.md`. Section 316 composed the page and lists what the 650 should show, not run there.
* **The composed plasma's power** went out from its activity, its device page and All Off,
  `todo-compile-650.md` and `reads/20261004T063001Z-ir-test-harmony-650-the-combined-bench-file.json`.
* **Letters**: a file whose font sets share glyphs drew every letter, and letters blended into their
  background in many colours drew as Logitech's one bit ones do, in a configuration of 1156 KB holding
  more sets than Logitech's 18, `todo-compile-650.md` 8.2.2 and 8.2.6.
* **The four activities** the unit held at section 317's reading.
* **The screen light**: as compiled the screen went dark after six or seven seconds, section 292. Once,
  after the 20 second write, the screen stayed black after unplugging until the batteries came out,
  section 292.
* **The infrared indicator**: an icon in the bottom right corner while the remote sends, seen on
  11 October 2026 and watched routinely to tell when a bench test step has finished sending.
* **No clock on the screen**: the ordinary screen shows no time, the project owner's observation at the
  bench on 4 October 2026. The reference rests it on the manual and on section 430.
* **The panel's colour as seen** has not been written down.
* **The composer refuses skin 74**, section 330; no skin 74 unit or compile has been read.

Runs with an archive section of their own, whose bench half the reference states without the unit:

* **The tour skipped**, section 286: list 660's entry into the introduction tour replaced by the call its
  Exit makes, a three byte change written as two erase blocks and read back identical. Off the cable the
  tour did not appear and the remote showed the Remote Assistant screen, which it also shows after an
  ordinary restart; that screen was accepted as it is.
* **The delay between devices**, section 335: the Denon's value raised by 15 units lengthened the silence
  before the Denon by 1.506 s in a start and 1.505 s in All Off, while the same change to the device sent
  before it left the start's silence at 0.620 s. The wait begins once the device sent before it has gone.
  Whether the list's instructions all run before its first code goes out, and whether it holds back a
  device queued after it, were not measured, and neither was the Harmony 600 or 700.
* **A composed sequence**, section 342, `h650_bench_4_2_base`: on Red in TV kijken, KPN 1, a pause of 20
  tenths, KPN 2, a pause of 200 tenths and KPN Red. Heard with the Flirc, 2.80 s and 20.28 s between the
  codes, nothing to the LG or the Denon; a Volume Up pressed during the long pause waited for it, which
  is the measurement behind the reference's "a pause holds back the whole activity",
  `reads/20261008T152233Z-ir-test-harmony-650-a-sequence-on-red-in-tv-kijken.json`.

### Adopted and written through its record

On 19 November 2026, the second unit written through the adoption door of decision 47, after the spare Harmony One. Its
identity was read first and matched the lab's `units/h650.txt`.

| step | outcome |
|---|---|
| adoption, `adopt-remote.ts --unit h650` | the whole configuration region read twice and identical; the record kept in the lab as `adopted/h650.json` |
| the document | the unit's own setup with long names: activities Muziekzender and Klassiek Muziek beside Muziek, and TeletextSubtitle on Plasma kijken's screen; `work/adoption-650/h650-long-names.json` |
| dry run, `write-config.ts --document h650-long-names.json --adopted h650` | a configuration of 859773 bytes with our record in it; 14 blocks to write, every block compared with the record's copy first and matching |
| the committed sync | all 14 blocks written, the whole configuration read back byte for byte, the remote restarted; the record returned by the sync kept in place of the first, the first beside it |
| on the remote | the activity menu, the start up screens of the new activities and TeletextSubtitle on two lines all as the file draws them, by eye |
| the configuration built | our record in it reads back as the document the sync used, as `recipe.open` gives it, checked on the built file; the read back had already matched it byte for byte |

**A builder defect found on the way**: with Klassiek Muziek placed after Muziek in the document, `recipe.check` passes
and the build throws, saying the configuration holds no activity called Muziek. Check and build disagree. The
document was ordered with Klassiek Muziek first to get past it. Fixed since, and the description was narrower than
the cause: the build failed whenever Muziek and Klassiek Muziek shared a page of the activity menu, two to a page,
which in this document happened with Muziekzender ahead of Muziek. Klassiek Muziek's start up screen draws
`Starting Klassiek` over `Muziek`, so both activities' screens say `Muziek`, the reader that names an activity from
its screens dropped it as the page's chrome, and the build looked its activities up by that name to order the menu.
The build now finds each activity by the value it was composed with, and the check had nothing to refuse:
`packages/config/test/families/harmony-600-650-700/activitynameends.test.ts`, on the 600, 650, 700 and One. The
reader names the shorter activity too since: a string every activity of a menu page draws is one activity's name
where it is that activity's only candidate, and the same test reads both names back.

### The activity keys a person chose

The repository's reference `h650-test`, with two activities moved between the activity keys by the toolkit,
`recipe.setActivity` with an `activityKey`: Muziek put on Watch TV and TV kijken on Listen to Music. The document is
the lab's `work/activity-keys-650/h650-activity-keys.json`, synced through the adoption record:

    node packages/remote/bin/write-config.ts --document ../lab/work/activity-keys-650/h650-activity-keys.json --adopted h650
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --document ../lab/work/activity-keys-650/h650-activity-keys.json --adopted h650 --commit

| step | outcome |
|---|---|
| dry run | a configuration of 852179 bytes for skin 72; 14 blocks to write, each read off the remote first and equal to the record's copy |
| the committed sync | the cache drop, the 14 blocks erased, written and read back; the whole configuration read back byte for byte identical; the restart sent |
| Watch TV, off the cable | Kodi's power, the Sony's power, then three frames of one code the monitor does not name, the Sony's Function (Muziek) |
| Listen to Music | the LG's power on, the KPN box's power, the Denon's power on, Kodi's and the Sony's power off, the Denon's CBL/SAT, the LG's HDMI 1 after its power on delay (TV kijken) |

The infrared test `650-activity-keys`, run `20261126T115913Z-ir-test-harmony-650-activities-on-the-activity-keys-a-person-chose.json` in the lab's `reads/`, judged 7 of 7. **Each key started the
activity the document put on it**: Watch TV Muziek and Listen to Music TV kijken, where the test setup's types put
TV kijken and Muziek on them. The build and the journals are beside the document.

**Where a power off falls against the Denon's input differs between runs**: on the 650 Kodi's and the Sony's power off
came before the Denon's CBL/SAT, on the 700 and the 665 after it. The test judges order, so the power offs are heard
and listed but not judged; the codes that name the activity kept their order on every unit.

## Logitech's compile of the test setup taken over, built by us and heard, 27 November 2026

Logitech's compile of the test setup for this unit, `h650_test_config` (seven devices, five activities), taken over
as a document, `beginTakeover` and `finishTakeover`, each device chosen as the setup's catalogue device and each
activity given the setup's type; the document is the lab's `work/takeover-650/h650-takeover.json`, built by us and
synced through the adoption record:

    node packages/remote/bin/write-config.ts --document ../lab/work/takeover-650/h650-takeover.json --adopted h650
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --document ../lab/work/takeover-650/h650-takeover.json --adopted h650 --commit

| step | outcome |
|---|---|
| dry run | a configuration of 852524 bytes for skin 72; 14 blocks to write, each read off the remote first and equal to the record's copy |
| the committed sync | the cache drop, the 14 blocks erased, written and read back; the whole configuration read back identical; the restart sent |
| Watch TV, then Volume Up, Channel Up, Info | the LG's power on, the KPN box's power, the Denon's power on, the Denon's CBL/SAT, the LG's HDMI 1; then the Denon's volume and the KPN box's Channel Up and Info |
| Watch a Movie, Play, Volume Up, All Off | the plasma's power on, Kodi's power, the Denon's media player input, the LG's power off, the plasma's HDMI 2; Kodi's Play, the Denon's volume; the plasma, the KPN box, the Denon and Kodi off |
| Listen to Music, Play, Volume Up, All Off | Kodi's and the Sony's power, the Sony's Function three times; Kodi's Play, the Sony's volume; Kodi and the Sony off |
| Kodi kijken, Play, Volume Up, All Off | the LG's power on, Kodi's power, the switch's ARC and its output A to input 2, the LG's HDMI 3; Kodi's Play, the LG's volume; Kodi, the LG and the switch off |
| Plasma kijken, Channel Up, Volume Up, All Off | the plasma's power on, the KPN box's power, the plasma's HDMI 1; the KPN box's Channel Up, the plasma's volume; the plasma and the KPN box off |
| the Denon's device mode, Volume Up, Info | in the run the Denon's volume, then the KPN box's Info three times, which is what Watch TV sends; pressed again outside the run, Devices, the Denon and Info sent the Denon's Info |

The infrared test `650-takeover`, run
`20261127T124702Z-ir-test-harmony-650-logitech-s-compile-of-the-test-setup-taken-over.json` in the lab's `reads/`,
judged 45 of 46, every send predicted from the built file, `packages/bench/test/takeover/takeover650.test.ts`. **The
one miss is not the build's**: the Denon's Info in device mode, where the run heard Watch TV's Info, so the remote was
not in the Denon's device mode then; the same three keys pressed again afterwards sent the Denon's Info, heard on the
live monitor and in no run file. Each All Off switched the devices off in the order of the document's devices, where
Logitech's build keeps another order, as predicted. The unit keeps this configuration.

## A device's input sent on every start, heard both ways, 28 November 2026

The test setup with `alwaysSendInput` stated on the Plasma, the lab's `work/always-send-650/h650-always-send.json`,
synced through the adoption record (14 blocks written, read back identical, restarted), and after its run the plain
test setup, `h650-plain.json`, synced the same way (3 blocks). On each: All Off, Watch a Movie, and Watch a Movie
again while it runs. The Plasma's inputs set a state the catalogue sends on a change only.

| the second press of Watch a Movie | the Plasma's HDMI 2 | the Denon's Media Player |
|---|---|---|
| the setting on for the Plasma | heard again | heard |
| the setting off | not heard | heard |

The Denon's input has a code of its own and goes on every start. The runs are the lab's
`reads/20261128T083615Z-ir-test-harmony-650-a-device-s-input-sent-on-every-start.json` and
`reads/20261128T084152Z-ir-test-harmony-650-the-same-two-presses-with-the-setting-off.json`; the tests are
`packages/bench/irtests/done/650-always-send-input.json` and `650-always-send-input-control.json`. The first run's
step 4 shows one expectation failed: the test listed the Denon before the Plasma, the remote sends the Plasma first,
and the test file was corrected after the run. The unit holds the plain test setup.

## An activity's Help built from a document, heard, 28 November 2026

The test setup built with every activity's Help, the lab's `work/help-650/h650-help.json`, synced through the adoption
record: a configuration of 876630 bytes for skin 72, 14 blocks written, the whole configuration read back identical,
restarted. The bench test `packages/bench/irtests/done/650-activity-help.json`, run
`reads/20261128T160426Z-ir-test-harmony-650-help-in-an-activity.json`:

| step | heard |
|---|---|
| Watch TV | the LG TV's power on, the KPN box's power, the Denon's power on, the Denon's CBL/SAT, the LG TV's HDMI 1 |
| Help | "Attempting to fix the problem...", the LG TV's power on, the Denon's power on, the LG TV's HDMI 1, the Denon's CBL/SAT |
| No | "Is the KPN on?", nothing sent: the KPN box's power toggles |
| No | the KPN box's power, "Now is the KPN on?" |
| Yes | "Did that fix the problem?", nothing sent |
| No | "Is the LG TV on?", its power on sent |
| Yes | "Is the Denon on?", its power on sent |
| the key under the screen, Exit Help | back to Watch TV's screen, nothing sent |
| Listen to Music | Kodi's and the Sony's power, the LG TV's and the Denon's power off, the Sony's Function three times |
| Help, twice | nothing sent: "Is the Kodi on?" at once, every command of the activity toggling or stepping |
| All Off | the KPN box, Kodi and the Sony |

Every code is the one the build's help names for that answer, and the questions ask about the activity's own devices
alone, Smart help, `packages/bench/test/harmony-600-650-700/activity-help-runs.test.ts`. The questions on the screen read
as the test's description has them, seen at the bench.

## Subscreens on the Denon's screen and on TV kijken, 28 November 2026

The test setup with subscreens and three commands tuned, the lab's `work/subscreens-650/h650-subscreens-tuned.json`:
the Denon's own screen Mute, Inputs and Sound, Inputs holding four inputs and Tuner, a subscreen inside it holding the
tuner input, Sound three sound modes, and TV kijken's screen given Extra with the Denon's movie mode. Synced through
the adoption record: 874084 bytes, 14 blocks written, read back identical, restarted. The bench test
`packages/bench/irtests/done/650-subscreens.json`, run `reads/20261128T162008Z-ir-test-harmony-650-subscreens.json`:

| step | seen and heard |
|---|---|
| Devices, Denon, Inputs | the Inputs subscreen, nothing sent |
| Input Cbl/Sat | the Denon's CBL/SAT, once |
| page right, page left | the subscreen's second page and back, nothing sent |
| page right, Tuner, Input Tuner | the Tuner subscreen inside Inputs; the Denon's tuner input, once |
| Inputs, Denon | back to Inputs and to the Denon's screen, nothing sent |
| Sound, Mode Stereo | the Denon's stereo mode, once |
| Exit, on Sound | the Denon's Back, the code the Denon's own Exit key sends |
| Watch TV, Extra, Mode Movie, TV kijken | the start; the Extra subscreen; the Denon's movie mode, once; back to TV kijken's screen, nothing sent |
| All Off | the LG TV, the Denon and the KPN box |

The subscreens worked as the test's description predicts, and the sending mark flashed in the bottom right corner on
a subscreen's command, both seen at the bench.
`packages/bench/test/harmony-600-650-700/subscreens-runs.test.ts` holds every code against the build and the commands
the document states on each subscreen. Two earlier starts of the same test,
`reads/20261128T161508Z-ir-test-harmony-650-subscreens.json` and `20261128T161706Z-...`, were stopped part way under
earlier wording of the steps, "Right arrow" and "Left arrow" where the run says the page keys, and are not the run.

Two questions came out of the run and are not decided: how a subscreen shows that it is one, and whether subscreens
stay one level deep; the second leans to one level. Neither changes the build.

## Three commands tuned, heard, 28 November 2026

The same configuration as the subscreens run: the KPN box's Info at `copies: 3`, the Denon's VolumeUp at `heldDelayMs:
600` and `heldPaceMs: 200`, Kodi's Play at `holdMs: 1000`. The bench test `packages/bench/irtests/done/650-tuned-commands.json`,
run `reads/20261128T162403Z-ir-test-harmony-650-three-commands-tuned.json`, its frames with their silences in the
monitor's log of the session, `reads/20261128T1619Z-ir-monitor.jsonl`:

| command | the build | heard |
|---|---|---|
| Info, tapped | the frame and three repeat frames, a count of 3 read back; untuned the frame and one | four frames, the block's, 106.8, 215.7 and 323.5 ms after the first |
| Volume Up, tapped | three frames, as untuned | three frames |
| Volume Up, held three seconds | a first block of 600.0 ms from its first frame and a held block of 200.0; untuned 398.4 and 132.8 | the first repeat 597.8 ms after the press by the receiver, 601 ms by the host's clock; then twelve repeats, 200.3 ms apart by the host's clock, 198.8 by the receiver |
| Play | ten frames, 1078.7 ms, no held block; nine would be 970.8 | ten frames, the tenth 973.5 ms after the first |

**Info's count was read as one short and was not.** A run keeps a press as its first frame and counts the frames after
it, so `repeats` 3 is four frames, the frame and three repeat frames the description predicted and the build writes.
The four untuned presses of Info in the takeover run above, `repeats` 2, were three frames each: the first block, the
frame and one repeat frame, and then the held block once, the key still down when the first block ended at 215.7 ms;
their third frame starts 214.7 to 215.7 ms after the first. Nothing in the builder, the reference, R89 or the document's
description of `copies` was wrong. The receiver reads every interval about 1 ms short of the stored one, the untuned
Volume Up's frames 131.6 ms apart where 132.8 is stored, which is the difference between its numbers and the host's.

The run was stopped while All Off was still sending: the plasma and the Denon are in the run, the KPN box and Kodi only
in the monitor's log after it. `packages/bench/test/harmony-600-650-700/tuned-commands-runs.test.ts`. A one second
hold on the plasma's Mute was not run. The unit holds this configuration.


## A subscreen's way back on the key under the screen, 28 November 2026

The same document as the subscreens run, built again as a subscreen is built now: each subscreen titled with its own
name, every corner one of its entries, and its way back on the key under the screen, drawn `<` and the name of the
screen above, the lab's `work/subscreen-way-back-650/h650-way-back.json`. Synced through the adoption record. The bench
test `packages/bench/irtests/done/650-subscreen-way-back.json`, run
`reads/20261128T174821Z-ir-test-harmony-650-a-subscreen-s-way-back-on-the-key-under-the-screen.json`:

| step | seen and heard |
|---|---|
| Devices, Denon, Inputs | the Inputs subscreen, "< Denon" under the screen, nothing sent |
| page right, "< Denon" | Inputs' second page, then the Denon's own screen, nothing sent |
| Inputs, page right, Tuner | the Tuner subscreen inside Inputs, "< Inputs" under the screen, nothing sent |
| "< Inputs", "< Denon" | back to Inputs and to the Denon's screen, nothing sent |
| Watch TV, Extra, "< TV kijken" | the start; the Extra subscreen; back to TV kijken's screen, nothing sent |
| All Off | the LG TV, the Denon and the KPN box |

The way back worked as the description predicts, seen at the bench. The first All Off sent nothing, the remote having
nothing on. `packages/bench/test/harmony-600-650-700/subscreen-way-back-runs.test.ts` holds every code against the build
and the word each way back draws against the key the run pressed. The unit holds this configuration.


## Its own help built from a document, run in three parts, 29 November 2026

**A first build drew Off's Help and the delay menu over the previous screen.** The test setup built with Off's Help, the
delay fixing menu and All Off's offer from the build as it stood at that commit, the lab's `work/help-menu-650/`, synced
through the adoption record. The bench test `packages/bench/irtests/done/650-off-help.json`, run
`reads/20261129T100547Z-ir-test-harmony-650-help-with-everything-off.json`: Off's Help and the delay menu were drawn over
the screen before them. The drawing was corrected in the build and this build is not the one the runs below ran on.

**The corrected build**, the lab's `work/help-menu-650-2/h650-help-menu.json`, the `h650-test` reference, was written
through the adoption record and read back identical. The same bench test, "Harmony 650, Help with everything off", run
`reads/20261129T124439Z-ir-test-harmony-650-help-with-everything-off.json`: the pages drew cleanly.

**A delay changed with Help held**, `packages/bench/irtests/done/650-delay-fixing.json`, run
`reads/20261129T124647Z-ir-test-harmony-650-a-delay-changed-with-help-held.json`. The person pressed "-" four times and
not the five the test names, and took the batteries out before marking step 21, so steps 21 and 22 are read together. From
the LG TV's power on to its next command in TV kijken, as the infrared monitor heard it:

| moment | seconds |
|---|---|
| before the change | 11.0 |
| after the change | 7.0 |
| after the batteries out and in | 7.0 |

The delay changed in the menu was heard, and kept across the batteries. A dry run sync then reported the LG TV's power on
delay of 6.0 s saved on the remote, where the document gives 10.0 s.

**All Off offers to fix a delay**, `packages/bench/irtests/done/650-fix-offer.json`, run
`reads/20261129T125553Z-ir-test-harmony-650-all-off-offers-to-fix-a-delay.json`: it looked right at the bench. The next dry
run sync reported the KPN's delay between devices saved as 1.0 s where the document gives 0.5 s.

Both saved delays are still on the unit. No test in `packages/bench/test/` holds these runs against the build.

## Each subscreen in a colour of its own, 29 November 2026

The test setup with its subscreens and no colour stated for any of them, the lab's
`work/subscreen-colours-650/h650-subscreen-colours.json`, written through the adoption record and read back identical. The
bench test `packages/bench/irtests/done/650-subscreen-colours.json`, run
`reads/20261129T131126Z-ir-test-harmony-650-each-subscreen-in-a-colour-of-its-own.json`: the default colours showed, each
subscreen a level darker than the screen above, as predicted. The unit holds this configuration.

## The battery read, 29 November 2026

`packages/usb/bin/read-battery.ts` read 2860 mV where a multimeter on the cells gave 2.92 V. A measurement, no cause stated.

## A sync timed on the full and the fast path, 29 November 2026

The same syncs through the adoption record on both paths, like for like, to time what the fast path of
`SyncRequest.checks` saves: `write-config.ts --document <document> --adopted h650 --commit`, with and without
`--fast`. The documents are the repository's references `h650-empty` and `h650-test`, copied into the lab's
`work/fast-sync-h650/`; each run's output is `timing-*.log` beside them and each sync's journal beside its document.
The unit reported firmware 0.2 and flash id `15:1C` in every run.

| sync | full path | fast path |
|---|---|---|
| the empty setup | 171 s, 6 blocks, the neighbours read around each erase | 38 s, 6 blocks, no neighbour read |
| the test setup over the empty one | 196 s, 6 blocks | 80 s, 7 blocks, the part of the seventh past the configuration the remote held read and compared first |
| the same test setup again, nothing to write | 77 s, every block of the configuration compared | 35 s, the header, stamp, checksum and our record read, 1154 bytes |

Each written run read its blocks back as it wrote them, the full path the whole configuration again after, and restarted
the remote; the record each returned was kept for the next. No run took a whole backup: the remote held what the record said every time. An earlier full sync of the test
setup, `timing-2-first-sync-full.log`, wrote 16 blocks against a record whose copy held an older configuration, and is
not one of the pairs. MyHarmony's own sync of this unit is not timed.

**The two delays this unit saved** were read before every run: a power on delay of 6.0 s under key 1 and a delay
between devices of 1.0 s under key 4. Each sync of the empty setup reported them as erased at the remote's next start,
and after the empty setup was written and the remote restarted, twice in a row, the next sync read both again. The
empty setup's configuration carries no restore and no sweep at all, and on build 0.2 the sweep is the one routine that
erases a saved delay, so nothing erased them; the report says so since,
`reference/architectures/harmony-600-650-700/compiler.md`, "A saved delay wins over a later sync". The unit holds the
test setup, with both delays still saved.

## An activity's start and end running a sequence, 30 November 2026

The test setup with two sequences added to TV kijken, Radio (the KPN's 1, a pause of 2.0 seconds, the KPN's 2) run by a
step of the activity's start and Zero (the KPN's 0) run by a step of its end, the lab's
`work/sequence-step-650/h650-sequence-step.json`, written through the adoption record on the fast path, 14 blocks. The
bench test `packages/bench/irtests/done/650-sequence-step.json`, run
`reads/20261130T130907Z-ir-test-harmony-650-an-activity-s-start-and-end-run-a-sequence.json`.

| step | heard, in order |
|---|---|
| All Off, the remote already off | nothing |
| Watch TV | the TV's PowerOn; the KPN's PowerToggle; the Denon's PowerOn, 6 frames; the KPN's 1; the Denon's InputCbl/Sat, 3 frames; the KPN's 2; the TV's InputHdmi1 |
| All Off | the KPN's 0; the Denon's PowerOff, 6 frames; the TV's PowerOff; the KPN's PowerToggle |

The KPN's 1, 2 and 0 were each heard once and nowhere else, as predicted. **The order was not the predicted one**: the
prediction put the sequence after the devices' power and inputs, and the KPN's 1 went out before both inputs, the
Denon's input between the 1 and the 2 and the TV's input after the 2. The silence before the KPN's 2 was 2015 ms,
counted from the end of the Denon's input; from the KPN's 1 to the KPN's 2 it was 3345 ms, start to start. At the end
the KPN's 0 went out before the codes that switch the devices off. The file puts the
start's steps where Logitech's compile of a 650 puts them, after the input writes, and an input write sends nothing itself:
its code goes out later, so the order is the remote's and a compile of theirs holds the same lists. What times an
input's code is not read. The unit holds this configuration, and its two saved delays.

**The same sequence opening with a pause of 5.0 seconds**, the lab's
`work/sequence-pause-first-650/h650-sequence-pause-first.json`, written the same way, 10 blocks; the bench test
`packages/bench/irtests/done/650-sequence-pause-first.json`, run
`reads/20261130T132900Z-ir-test-harmony-650-a-start-s-sequence-that-opens-with-a-pause.json`. Watch TV sent the TV's
PowerOn, the KPN's PowerToggle, the Denon's PowerOn, the Denon's InputCbl/Sat, the TV's InputHdmi1, the KPN's 1 and
the KPN's 2, so both input codes went out before the sequence's first command, as predicted. The silence before the
KPN's 1 was 2038 ms after the TV's input, and before the KPN's 2 it was 3141 ms where the pause is 2.0 seconds and the
prediction said about 2.0; the run before had 2015 ms there, counted from another device's code. All Off sent the same
four codes in the same order. The unit holds this configuration, and its two saved delays.

`packages/bench/test/harmony-600-650-700/activity-steps-runs.test.ts` holds both runs against their builds: each code
of a step once, the pauses kept and every other code what the walk of the build sends. Where the start's sequence falls
among the inputs it does not hold, nor where two power offs fall in All Off: the walk of the build holds the TV's before
the Denon's, both free at the same moment after the end's code, and both runs sent the Denon's first.

## Keys chosen, steps of their own, a repeat count and an activity switched off, 30 November 2026

The test setup with five changes, the lab's `work/combined-650/h650-combined.json`, written through the adoption record
on the fast path, 16 blocks: TV kijken's Channel Up given the Denon's Mute and its Channel Down nothing; Film kijken's
start given a pause of 3.0 seconds and the Plasma's Aspect as steps of their own, and its end the Plasma's Mute; the
Plasma stating a repeat count of 3; the KPN's own Volume Up given the Denon's VolumeUp; Muziek switched off. The bench
test `packages/bench/irtests/done/650-combined.json`, run
`reads/20261130T133830Z-ir-test-harmony-650-keys-chosen-steps-at-a-start-and-an-end-a-repeat-count-and-an-activity-switched-off.json`.

| step | heard |
|---|---|
| Watch TV, Channel Up | the start; the Denon's Mute |
| Channel Down | nothing |
| Watch a Movie | the Plasma's PowerOn, the Kodi's PowerToggle, the Denon's InputMediaPlayer, the LG TV's PowerOff, the Plasma's InputHdmi2, and 3625 ms later the Plasma's Aspect, once |
| All Off | the Plasma's Mute, once; the Denon's PowerOff, the Plasma's PowerOff, the KPN's PowerToggle, the Kodi's PowerToggle |
| Devices, Plasma, Menu | the Plasma's Menu, 3 frames |
| Devices, KPN, Volume Up | the Denon's VolumeUp |
| Channel Up | the KPN's ChannelUp |
| Listen to Music | nothing |
| Activities | no Muziek in the list, as seen at the bench |

Each as predicted but the repeat count: the Plasma's codes state 3 themselves, so the document's 3 changed nothing, and
its Menu, Aspect, Mute and input were heard as 3 frames, as its codes were in the runs before. The start's steps of
their own went out after the inputs here, where a sequence's first command went out before them.

**The same setup with the Plasma's repeat count at 5**, `work/repeat-count-650/h650-repeat-count.json`, 16 blocks, the
configuration 26520 bytes longer; `packages/bench/irtests/done/650-repeat-count.json`, run
`reads/20261130T134911Z-ir-test-harmony-650-a-device-s-repeat-count-of-5.json`: the Plasma's Menu, InputHdmi2, Aspect
and Mute were each heard as 5 frames, and its PowerOn and PowerOff as 7 as before. So a count is heard as that many
frames, the first block the build writes. The unit holds this configuration, and its two saved delays.

*The frame counts in this section and the one before were first written one short*, read off the run's `repeats`,
which counts the frames after a press's first, the reading corrected once before for the tuned Info above: they gave
the Plasma's commands 2 and 4 frames, its power codes 6 and the Denon's power codes 5, where the monitor's log holds 3,
5, 7 and 6. `packages/bench/test/harmony-600-650-700/repeat-count-runs.test.ts` reads the log. The keys chosen and
Muziek left out are held by `key-choices-runs.test.ts` and the start's and end's steps by `activity-steps-runs.test.ts`,
both beside it.

## A device and an activity removed, and two delays stated, 30 November 2026

The test setup after the toolkit's `remove` took the Kodi out and then Plasma kijken, with the Plasma stating a power on
delay of 9.0 seconds where its definition gives 5.0 and the Denon a delay between devices of 2.0 seconds where its
definition gives 0.5, the lab's `work/removals-650/h650-removals.json`, written through the adoption record on the fast
path, 15 blocks. The bench test `packages/bench/irtests/done/650-removals.json`, run
`reads/20261130T141218Z-ir-test-harmony-650-a-device-and-an-activity-removed-and-two-delays-stated.json`.

| step | heard |
|---|---|
| Watch a Movie | the Plasma's PowerOn, the Denon's PowerOn, the Denon's InputMediaPlayer, the Plasma's InputHdmi2; no code of the Kodi |
| Play | nothing |
| All Off | the Plasma's PowerOff, the Denon's PowerOff |
| Listen to Music | the Sony HT's PowerToggle and its Function three times |
| All Off | the Sony HT's PowerToggle |
| Devices | no Kodi in the list, as seen at the bench |
| Activities | no Plasma kijken in the list, as seen at the bench |

The removals as predicted. **The power on delay**: the Plasma's input started 10640 ms after its PowerOn started, where
the run before, with 5.0 seconds, had 6686 ms. **The delay between devices**: the silence in front of each code of the
Denon that followed another device's was 2115 ms, before its PowerOn and before its PowerOff, where the runs before
had 632 and 872 ms there. The prediction put the wait after the Denon's code; it is in front of it, as the reference
states the wait, and no code followed the Denon's PowerOff in this run. The unit holds this configuration, and its two
saved delays.

`packages/bench/test/harmony-600-650-700/removals-runs.test.ts` holds the run: the document is the toolkit's removal of
the Kodi and then Plasma kijken from the test setup, with the two delays added; no press is a code of the Kodi; and each
interval moved with its delay against the run before, 3954 ms more where the delays differ by 4.0 seconds and 1482 ms
more, against 633 ms before the Denon's PowerOn there, where they differ by 1.5. The monitor's log holds 32 frames
before the run, an earlier start of the same test,
`reads/20261130T141112Z-ir-test-harmony-650-a-device-and-an-activity-removed-and-two-delays-stated.json`, whose steps
were marked out of step with the presses; it is not read.

## Learning a code, two learns with the script, 30 November 2026

The first learns on a unit, run with the learn script, `packages/bench/bin/learn-code.ts --unit h650 --commit`, then
in `packages/usb/bin`, with both switches of the learn rail, decision 61. The remote was taken off the cable and put
back just before each. The session sends `0x70`, reads what the remote reports, and sends `0x80`.

| learn | what was done | what came back | in the lab |
|---|---|---|---|
| first | the spare One's LG TV Mute pressed at the 650's receiver and the Flirc | the session started; no learn report came; the stop met a remote no longer on the bus, `Cannot write to hid device: Device is disconnected`, thrown out of the script, so no record was filed | `reads/20261130T155726Z-h650-learn-journal.txt` |
| second | nothing pressed, the session's wait set to 90 seconds | no learn report in the 90 seconds; the stop answered `f0 70`, the only report of the session | `reads/20261130T155821Z-h650-learn.json` and its journal |

**What the monitor heard during the first**: one press of the LG TV's Mute, `20DF906F`, 32 bits, at 15:57:45Z, 19
seconds after the run began, with its two repeat frames, `reads/20261130T1552Z-ir-monitor.jsonl`. So the press reached
the desk while the session was open. The remote came back on the bus by itself; nobody unplugged it, and its screen
showed nothing.

**What the two settle**: on this unit the session opens, waits and closes as the reading says when nothing is pressed,
the stop answered once with `f0 70` and nothing else reported. **What they do not settle**: why the remote left the bus
in the first, which is one occurrence and no cause is known; when it left, since the script then recorded no moment
and could not tell a read that failed while it waited from a wait that ran out; and whether the receiver heard the
press at all, since no report came before the stop. Nothing about the capture's words is measured yet.

**What changed because of it**: a learn whose connection fails now ends as `disconnected` with the moment it was
seen, since the session's start and since the last report, the last report sent and read, and the run filed with
every report's moment; nothing is sent after it, the stop included. And a learn is started from the bench's learn
page, which shows the capture beside the monitor's frame. The bench test is `packages/bench/irtests/650-learn.json`.

## Learning a code from the learn page, three learns, 30 November 2026

Started from the bench's learn page, `make bench` with both switches of the learn rail, the remote replugged before
each; the keys pressed at the 650's receiver and the Flirc together.

| learn | the monitor heard | the 650 reported | in the lab |
|---|---|---|---|
| first | the LG TV's Mute, `20DF906F`, at 17:01:11.9Z | 17 reports from 10818 ms: opening words (14, 8966, 342), then one flash 2243 later and 565 long, then quiet: the repeat frame alone, 9 ms, 2.25 ms, 560 | `reads/20261130T170101Z-h650-learn.json` |
| second | the LG TV's VolumeUp, `20DF40BF`, twice | 50 reports from 2912 ms: opening words (13, 8991, 343), a whole frame and a repeat frame | `reads/20261130T170135Z-h650-learn.json` |
| third | the LG TV's ChannelPrev, `20DF58A7`, twice | 49 reports from 1450 ms: opening words (13, 8990, 343), a whole frame and two repeat frames | `reads/20261130T170213Z-h650-learn.json` |

**Every session closed properly**, the stop answered `f0 70`, and no remote left the bus. **None was captured by
the page**: the decoder refused each on its opening words, since it believed the first word only as a whole carrier
cycle and the 650 reports half of one, 13 or 14 where the span over its edges gives 26.2. With a half cycle believed
too, the second and third decode to 38.1 kHz and 71 and 75 flashes and pauses, and read back through the codec's
frame reader as `20DF40BF` and `20DF58A7`, the numbers the monitor heard; the first holds a repeat frame only and
reads as no number. The words are microseconds: the opening flash 8990, a bit's flash 538 to 565. Why the first
learn holds the repeat frame alone is not known.

## Learning a code from the learn page, a second round, 30 November 2026

The same page and switches; in every learn the sending remote was held within 10 cm of the 650's bottom end, as said
at the bench.
Decoded with a first opening word believed when no longer than about a cycle, since it read 9, 13 and 14.

| learn | sender | the monitor heard | the capture | in the lab |
|---|---|---|---|---|
| 1 | the spare One, LG TV Mute | `20DF906F` | 63 flashes and pauses where a frame holds 67, the flashes shrinking from 561 to 422 microseconds and the last broken in two; reads as `837E41A`, the right number short two bits | `reads/20261130T180021Z-h650-learn.json` |
| 2 | the spare One, LG TV VolumeUp | `20DF40BF` | the repeat frame alone, 8934, 2248, 561 | `reads/20261130T180049Z-h650-learn.json` |
| 3 | the spare One, LG TV Mute | `20DF906F` | 38.1 kHz, 75 flashes and pauses, reads as `20DF906F` | `reads/20261130T180139Z-h650-learn.json` |
| 4 | the spare One, the Plasma's Mute | `400401004C4D`, three frames | refused: report 9 carried sequence 15, so six reports were lost between the remote and the host | `reads/20261130T180202Z-h650-learn.json` |
| 5 | the Denon's own remote, Mute | `2A4C0284E86E` | 38.0 kHz, 499 flashes and pauses, reads as `2A4C0284E86E` | `reads/20261130T180217Z-h650-learn.json` |
| 6 | the Denon's own remote, Mute | `2A4C0284E86E` | 38.0 kHz, 299 flashes and pauses, reads as `2A4C0284E86E` | `reads/20261130T180240Z-h650-learn.json` |
| 7 | the KPN box's own remote, ChannelUp | frames of 33 to 35 pulses it names no number for | 56.3 kHz, 103 flashes and pauses, read as no number by the codec's reader | `reads/20261130T180311Z-h650-learn.json` |

**Settled**: the 650 on 0.2 learns a code whole and exact, an LG code from the spare One and a Denon code from its
own remote, the latter twice. The original KPN remote sends at 56 kHz a code of another family than the 38 kHz one
the test setup's KPN holds. **Not settled**: why learns 1 and 2 caught a fading frame and a repeat frame alone, with the
sender as close as in the others, so distance does not explain them; and where the six reports of learn 4 were lost, the only learn of a code
whose reports come that fast, while the session pauses briefly between reads so the bench page can be answered.
Monitor log `reads/20261130T1708Z-ir-monitor.jsonl`.

## Learning a code between start learn and stop learn, twelve learns, 1 December 2026

The learn page now sends start learn before the session and stop learn after it, decision 61. The 650 showed that it
was learning on every learn, as said at the bench. Every sender was held within 10 cm of the 650's bottom end. The
seconds after Start are counted from the learn's file name, which holds whole seconds, so each is good to about one
second; the presses are the Flirc's frames.

| learn | sender | presses the Flirc heard, seconds after Start | the capture | in the lab |
|---|---|---|---|---|
| 1 | the spare One, LG TV Mute | two whole frames, at 13 and 15 | nothing heard; stopped from the page at 23 seconds | `reads/20261201T063939Z-h650-learn.json` |
| 2 | the spare One, LG TV Mute | one, at 2 | 38.1 kHz, reads as `20DF906F` | `reads/20261201T064007Z-h650-learn.json` |
| 3 | the spare One, LG TV Mute | two, at 2 and 7 | the first not heard; of the second one flash of 525 microseconds and then silence, which the page called captured while it did not agree with the monitor | `reads/20261201T064019Z-h650-learn.json` |
| 4 | the spare One, LG TV Mute | one, at 3 | reads as `20DF906F` | `reads/20261201T064031Z-h650-learn.json` |
| 5 | the Denon's own remote, Mute | two whole frames of `2A4C0284E86E` | 38.0 kHz, 31 flashes and pauses of 99, the flashes shrinking from 432 to 54 microseconds and then silence; no number | `reads/20261201T064048Z-h650-learn.json` |
| 6 | the KPN box's own remote, Mute | four frames it names no number for | 56.3 kHz, 137 flashes and pauses, no number by the codec's reader | `reads/20261201T064057Z-h650-learn.json` |
| 7 | the spare One, the Plasma's Mute | three frames of `400401004C4D` | 36.4 kHz, 299 flashes and pauses, reads as `400401004C4D`; 152 reports and none lost | `reads/20261201T064114Z-h650-learn.json` |
| 8 | the spare One, LG TV Mute | one, at 4 | reads as `20DF906F` | `reads/20261201T064205Z-h650-learn.json` |
| 9 | the spare One, LG TV Mute | two, at 2 and 8 | the first not heard, the second reads as `20DF906F` | `reads/20261201T064213Z-h650-learn.json` |
| 10 | the spare One, LG TV Mute | one, at 5 | reads as `20DF906F` | `reads/20261201T064225Z-h650-learn.json` |
| 11 | the spare One, LG TV Mute | one, at 2 | reads as `20DF906F` | `reads/20261201T064232Z-h650-learn.json` |
| 12 | the spare One, LG TV Mute | two, at 1 and 4 | the first not heard, the second reads as `20DF906F` | `reads/20261201T064237Z-h650-learn.json` |

**Settled**: the Plasma's code, refused for six lost reports in the round before, was learned whole and exact with
every report delivered. Of 13 presses of the LG Mute the Flirc heard during a learn, 7 were learned exactly, 5 were
not heard by the 650 at all and 1 as a single flash. **Not settled**: why a press is missed. Missed presses came at
about 1, 2, 2, 13 and 15 seconds after Start and learned ones at 2 to 8, so in this round alone the time since Start
did not separate them; with the KPN round below it mostly does. The Denon's code, learned whole twice in the round before, came in this round with its flashes shrinking to
nothing. A single flash is not a code, and the page should not call it captured. Flirc frames
`reads/20261201T0639Z-ir-monitor-recent.json`.

## Learning a code no reader names, six learns of the KPN's Mute, 1 December 2026

The KPN box's own remote, Mute, a 56 kHz code the codec has no reader for, learned to see how alike two good captures
of such a code are; the same page, start learn and stop learn, the sender within 10 cm. Seconds after Start as in
the round above.

| learn | presses the Flirc heard, seconds after Start | the capture | in the lab |
|---|---|---|---|
| 1 | one, at 4 | 56291 Hz, 103 flashes and pauses, a first frame of 35 | `reads/20261201T073937Z-h650-learn.json` |
| 2 | two, at 1 and 7 | the first not heard; 56291 Hz, 103, a first frame of 35 | `reads/20261201T073944Z-h650-learn.json` |
| 3 | two, at 1 and 6 | the first not heard; refused, report 44 and every one after it counting 15 times the remote found no free buffer, the reports arriving steadily with no gap on the host's side | `reads/20261201T073954Z-h650-learn.json` |
| 4 | one, at 2.5 | 56291 Hz, 137, a first frame of 35 | `reads/20261201T074002Z-h650-learn.json` |
| 5 | two, at 2 and 6 | the first not heard; 56291 Hz, 137, a first frame of 35 | `reads/20261201T074006Z-h650-learn.json` |
| 6 | one, at 2.5 | 56291 Hz, 103, a first frame of 35 | `reads/20261201T074014Z-h650-learn.json` |

**Settled**: a code no reader names repeats as tightly as one a reader names. The five whole captures and the one of
the round before have the same carrier to the hertz and a first frame of 35 flashes and pauses every time, any one
of them differing by at most 6 microseconds, 1.9%; the whole captures differ, 103 or 137, by how many repeat frames
followed. For the LG Mute, nine whole captures over three rounds: 67 every time, the carrier within 5 Hz, at most 32
microseconds, 6.0%; the Denon Mute's two: 99, at most 5 microseconds. So two learns of one code can be compared on
their first frame without a reader. **A press soon after Start is mostly missed**: over this round and the one above,
6 of 8 presses within about 2 seconds of Start were not heard, and every press after that was heard whole but one
single flash and the two of the morning's first learn, at 13 and 15 seconds. **Not settled**: why; the reading of
the 0.2 build says the receiver is armed after a wait whose length is not read, which this fits and does not show.
*The round of two presses that agree, below, does not bear this out*: there 10 presses were missed between 4 and 15
seconds after Start and one of the KPN's was heard at 2.6, so the time since Start does not separate missed presses.
And the remote's own count of buffers it found full, met for the first time; whether it is the lost reports of the
Plasma learn before is not known. Flirc frames `reads/20261201T0739Z-ir-monitor-recent.json`.

## Learning a code from two presses that agree, three learns, 1 December 2026

The learn page now learns a code from two presses that agree: one learn session per press, each opened with start
learn, the person told to wait and after about 3 seconds to press, and a session that hears no code (a single flash)
or loses reports run again for the same press. Two presses agree when their first frames hold as many flashes and
pauses, each within 15% or 100 microseconds, and their carriers within 1%. The sender was held within about 5 cm of
the 650's learning sensor in every session, as said at the bench. Seconds after Start are the Flirc's frames against
each session's own start in its file; a press is a run of the Flirc's frames less than 0.6 seconds apart.

| learn | sender | session | presses the Flirc heard, seconds after Start | "press now" at | the 650 | in the lab |
|---|---|---|---|---|---|---|
| 1 | the spare One, LG TV Mute | 1 | at 4.3 and 7.9 | 3.4 | the first not heard, the second whole, a first frame of 67 | `reads/20261201T093727Z-h650-learn-1.json` |
| | | 2 | at 4.7, 8.4, 12.5, 14.9 and 18.6 | 3.3 | the first four not heard, of the fifth one flash of 709 microseconds at 35.6 kHz; not a code, run again | `-learn-2.json` |
| | | 3 | at 5.7, 8.8, 11.1 and 14.1 | 3.4 | the first three not heard, the fourth whole, 87 flashes and pauses with a first frame of 67 | `-learn-3.json` |
| 2 | the KPN box's own remote, Mute | 1 | at 2.6 | not yet given | whole, 56291 Hz, 137 with a first frame of 35 | `reads/20261201T094155Z-h650-learn-1.json` |
| | | 2 | at 4.5 | 3.3 | whole, 56291 Hz, 103 with a first frame of 35 | `-learn-2.json` |
| 3 | the Denon's own remote, Mute | 1 | at 5.0, 7.5 and 10.1 | 3.4 | the first two not heard; the third refused, report 5 carrying sequence 11, so six reports lost | `reads/20261201T094210Z-h650-learn-1.json` |
| | | 2 | at 4.6 | 3.3 | whole, 38039 Hz, 399 with a first frame of 99 | `-learn-2.json` |
| | | 3 | at 9.6 | 3.3 | whole, 38027 Hz, 259 with a first frame of 99 | `-learn-3.json` |

Each learn's run is `-learn-run.json` and its journal `-learn-journal.txt` beside the sessions.

**Settled**: all three learns ended with two presses that agree, and each kept code is the one the Flirc heard: the
LG Mute reads as `20DF906F`, the Denon Mute as `2A4C0284E86E`, and the KPN Mute, which no reader names, agrees with
itself. The two first frames of each pair differ by at most 29 microseconds, 5.2%, for the LG Mute, 3, 1.0%, for the
KPN's and 7, 1.7%, for the Denon's, inside the spreads of the rounds above. A single flash was refused and asked for
again, and so was a capture with lost reports. **Not settled**: why the 650 misses a press. Of 18 presses the Flirc
heard, the 650 heard 6 whole, 1 as a single flash and 1 with reports lost, and missed 10: 8 of the LG Mute from the
spare One and 2 of the Denon's Mute from its own remote, between 4 and 15 seconds after Start and 1 to 12 seconds after
"press now"; both KPN presses were heard, one before "press now". Within a session the missed presses all came before
the one heard, which ends the session. A press held for six frames was missed and one of three heard, so how long a
key is held does not separate them either.

**The run file pairs each session with the wrong press**: its `monitor` entry is the first Flirc frame after "press
now", where the press the 650 heard is the last before the session ended. The numbers were the same here, so no wrong
code was named.

Flirc frames `reads/20261201T0821Z-ir-monitor.jsonl`.

## Three learns as learn steps of a bench test, 1 December 2026

The same three learns of two presses that agree, each started from its step on the infrared monitor page, the bench
test "Harmony 650 learning three Mutes as learn steps", `packages/bench/irtests/done/650-learn-steps.json`, run
`reads/20261201T101400Z-ir-test-harmony-650-learning-three-mutes-as-learn-steps.json`. Each session's record now holds
the moment the 650 first reported a flash and every Flirc frame of the session.

| step | the 650 | kept |
|---|---|---|
| the spare One, LG TV Mute | session 1: a press at 12.2 seconds after Start not heard, the next at 21.9 heard; session 2: the first press heard | session 2's, reads as `20DF906F` |
| the KPN box's own remote, Mute | the first press of each session heard | session 1's, 56291 Hz, no number a reader names |
| the Denon's own remote, Mute | the first press of each session heard, the first before "press now" | session 1's, reads as `2A4C0284E86E` |

**Settled**: all three steps passed their checks, the learn and the Flirc's, in one run file. The 650 reported its
first flash 0.10 to 0.21 seconds before the Flirc's line for the same press in all six sessions, so the record now
pairs each session with the press the 650 heard. One press in seven was missed, against 10 of 18 in the round before;
why a press is missed is still not known.

## A learned code sent: the KPN box's Mute as the 650 learned it, 1 December 2026

The three runs document with the KPN's Mute given the code the 650 learned off the KPN box's own remote, kept by
`reads/20261201T101603Z-h650-learn-run.json` (56291 Hz, four frames of 35, 33, 33 and 33 flashes and pauses, none
shorter than 311 microseconds), the lab's `work/learned-650/h650-learned.json`, written through the adoption record on
the fast path, 14 blocks, every block read back as written, and the remote restarted. The bench test
`packages/bench/irtests/done/650-learned-mute.json`, "Harmony 650, the KPN's Mute learned off its own remote", run
`reads/20261201T111827Z-ir-test-harmony-650-the-kpn-s-mute-learned-off-its-own-remote.json`.

| press | the Flirc heard, flashes and pauses per frame, about 86 ms apart |
|---|---|
| the original remote, twice, during the learn steps run | 35, 33, 33, 33 both times, every frame ending 450, 152, 770 microseconds |
| the 650, Mute 1 | 35, 27, 23, 33 |
| the 650, Mute 2 | 35, 33, 33, 41 |
| the 650, Mute 3 | 41, 33, 27, 33 |
| the 650, Channel Down | the KPN's ChannelDown, as its definition gives it |

**Settled**: the 650 sends the learned code at the press, four frames a press at the original's spacing, and the
first frame of the first press is within 64 microseconds, 23 on average, of the original remote's first frame as the
Flirc heard both. **Not settled**: 6 of the 650's 12 frames reached the Flirc with a different count and elements as
short as 34 microseconds, where every frame of the original remote in that run and every frame of the capture is whole; whether the
650 plays them so or the Flirc hears the 650's 56 kHz light so is not known, the shape measured over every run in "The
KPN's 56 kHz frames the Flirc hears broken" below, and whether the KPN box obeys them is not
watched. The monitor's verdict failed, 1 of 3, since it took frames of 27, 23 and 41 for other presses. The unit holds
this configuration.

**At the box**, the 650 off the cable and pointed at the KPN box, Devices, KPN, Mute, Mute: no mute was heard. The box's
sound goes out over HDMI, and what its Mute does there is not known, so this says nothing about whether the box takes
the learned code. A key whose effect shows on the screen is the check, learned the same way.

## A learned code the box obeys: the KPN's Channel Up as the 650 learned it, 1 December 2026

The KPN's Channel Up learned off the KPN box's own remote as a learn step, `packages/bench/irtests/done/650-learn-kpn-channel-up.json`,
run `reads/20261201T122206Z-ir-test-harmony-650-learning-the-kpn-s-channel-up.json`, learn run
`reads/20261201T122219Z-h650-learn-run.json`: both presses heard at the first try and agreeing, 56291 Hz, four frames a
press of 35 flashes and pauses about 85 ms apart. The learned document with the KPN's ChannelUp given that code and
device mode's Channel Up key, which the document before gave nothing, put back to its default, the KPN's ChannelUp: the
lab's `work/learned-650/h650-learned-channel-up.json`, made through the toolkit (`setDeviceCommand`, `setKey`), its build
one class 1 record different from the build the unit held, the KPN group's code 14, playing the capture word for word,
and 358 records as held; the held document rebuilt at its own stamp is the held build byte for byte. Written through the
adoption record on the fast path, 14 blocks, every block read back as written, and the remote restarted. The bench test
`packages/bench/irtests/done/650-learned-channel-up.json`, "Harmony 650, the KPN's Channel Up learned off its own
remote", the 650 off the cable and pointed at the KPN box, run
`reads/20261201T123841Z-ir-test-harmony-650-the-kpn-s-channel-up-learned-off-its-own-remote.json`.

| step | heard | the box |
|---|---|---|
| Devices, KPN, Channel Up three times | three presses, four frames each about 86 ms apart; of the first frames one is named whole as the KPN's code 14 of the build, the others reached the Flirc broken, so the verdict failed, 1 of 3 | went up a channel |
| Channel Down | the KPN definition's ChannelDown, NEC 20FF807F at about 38 kHz | did nothing |

**Settled**: a code the 650 learned, built into a device through the toolkit and sent by the 650, is obeyed by the device
it was learned for. Before this write the key sent nothing, so the channel change is the learned code's. The KPN
definition on the unit, `KPN/TV6000COK`, does not fit this box: its Channel Down is a 38 kHz NEC code where the box's own
remote sends 56 kHz codes of another shape, and the box ignores it. **Not settled**: how many of the three presses the box
took, and why the Flirc hears the 650's 56 kHz frames broken where the box takes them, measured over every run in "The
KPN's 56 kHz frames the Flirc hears broken" below. The unit holds this configuration.

## A learned command on its usual keys by its device's role, 1 December 2026

The learned document with two changes, the lab's `work/learned-650/h650-learned-key.json`, made through the toolkit:
TV kijken's Channel Up, which held the sequence Twice Mute, put back to its default, so it falls to the KPN's learned
ChannelUp by the KPN's channel changing role; and a SkipForward, which the KPN's definition lacks, added to the KPN with
the same learned code, so it lands on Skip in device mode and in TV kijken. Its build holds the build the unit held
with one learned record more, the KPN's code 38, and the copy of the LG TV's Mute only the sequence sent left out.
Written through the adoption record on the fast path, 15 blocks, every block read back as written, and the remote
restarted. The bench test `packages/bench/irtests/done/650-learned-key.json`, "Harmony 650, a learned Channel Up on its
usual keys by the KPN's role", run
`reads/20261201T140258Z-ir-test-harmony-650-a-learned-channel-up-on-its-usual-keys-by-the-kpn-s-role.json`, the 650 off
the cable and pointed at the Flirc; the box was not watched.

| step | heard |
|---|---|
| Watch TV | the LG TV's PowerOn, the KPN's PowerToggle, a Denon power on, the Denon's InputCbl/Sat, the LG TV's InputHdmi1 |
| Channel Up three times | the learned code, named as the KPN's code 14 and 38 of the build alike, three presses; some frames broken |
| Skip three times | the learned code; the verdict 2 of 3, frames broken |
| Devices, KPN, Skip twice | the learned code, two presses |
| All Off | the LG TV's PowerOff, a Denon power off, the KPN's PowerToggle |

**Settled**: a learned command with a standard name lands on its usual key by its device's role on the unit, a name the
definition has (ChannelUp, from TV kijken's Channel Up) and a name it lacks (SkipForward, from Skip in TV kijken and in
device mode). The code is the record the box obeyed in the section above, so the box was not needed. The monitor's
verdict on the Denon's power on and off failed because the bench test expected them by a command name only the Harmony Touch's documents give, under Denon AV Receiver; expected by their codes in the preview, the run's presses hold every verdict, `learned-key-runs.test.ts`; the bench test's file now expects them so. **Not settled**: why the Flirc hears the 650's
56 kHz frames broken, measured over every run in "The KPN's 56 kHz frames the Flirc hears broken" below. The unit holds this configuration.

## A delay after an input change, a delay between commands, a key given a sequence and a device key given nothing, 1 December 2026

The removals setup with four changes, the lab's `work/three-runs-650/h650-three-runs.json`, written through the
adoption record on the fast path, 13 blocks: the Denon stating a delay after an input change of 4.0 seconds where its
definition gives 1.0; the LG TV a delay between commands of 1.5 seconds where its definition gives 0.1; TV kijken
holding a sequence, Twice Mute, the LG TV's Mute twice with no pause, on its Channel Up; the KPN's own Channel Up given
nothing. The bench test `packages/bench/irtests/done/650-three-runs.json`, run
`reads/20261201T080812Z-ir-test-harmony-650-a-delay-after-an-input-change-a-delay-between-commands-a-key-given-a-sequence-and-a-device-key-given-nothing.json`.

| step | heard |
|---|---|
| Watch TV | the LG TV's PowerOn, the KPN's PowerToggle, the Denon's PowerOn, the Denon's InputCbl/Sat, the LG TV's InputHdmi1 |
| Channel Up | the LG TV's Mute, and 324 ms later, from start to start, its Mute again |
| Devices, KPN, Channel Up | nothing |
| Channel Down | the KPN's ChannelDown |
| All Off | the LG TV's PowerOff, the Denon's PowerOff, the KPN's PowerToggle |
| Watch a Movie | the Plasma's PowerOn, the Denon's PowerOn, the Denon's InputMediaPlayer, the Plasma's InputHdmi2 |
| All Off | the Plasma's PowerOff, the Denon's PowerOff |

**Settled**: a key given a sequence from a document sends the sequence, and a device mode key given nothing sends
nothing while its neighbour sends its own code. **Neither delay was heard.** At Watch a Movie the Denon's
InputMediaPlayer started 4553 ms after its PowerOn and the Plasma's InputHdmi2 3176 ms after the Denon's input, where
the removals run, with the definition's 1.0 second, had 4556 and 3181 ms. The LG TV's two Mutes in the sequence came
324 ms apart, the silence between them 214 ms, against the 1.5 seconds stated. **Not settled**: where the remote
spends either delay. The reference says an input's own sends wait the input delay; whether that wait comes after the
input's last send only when the same device sends next, and whether a sequence's steps wait the key delay at all, is
not shown by this run. **Both delays are in the file**: the document built again with the Denon's input delay left at
its definition differs only in the Denon's sends, 20 of them carrying 40 tenths where it carries 10, besides our
record; built with the LG TV's delay between commands left at its definition, its sends carry 15 tenths where it
carries 1. So the remote holds both and did not wait either where this run listened, the frames of every send coming at
the spacing of the run before. The unit holds this configuration, and its two saved delays.

*"Its sends carry 15 tenths" was too wide*: in the build 10 of the LG TV's send lists carry 15, the sends of its
power, its inputs and its screen states, and its other 63 send lists carry 1. So does the list the sequence's two
Mutes call, the one block copy of Mute at 1, because a sequence's step takes the quantity of the device's own list for that
command, `resolveSteps` in `packages/config/src/shared/setup.ts`. The 1.5 seconds was never in the sequence.

*"20 of them" was one too many*: the build holds 19 send lists of the Denon's at 40 tenths, the same 19 commands' lists
the removals build holds at 10, and its other 120 send lists at 1 in both.

`packages/bench/test/harmony-600-650-700/keys-and-delays-runs.test.ts` holds the run: the document is the removals one
with the four changes and nothing else; TV kijken's Channel Up sent the LG TV's Mute twice, two presses of two frames
324 ms apart; the KPN's Channel Up in device mode sent nothing, by the run and by the monitor's log, and its Channel
Down the KPN's ChannelDown; the two delays are the build's send quantities, read as measurements against the removals
run; and judged by the removals build, the run fails at the two keys changed and holds at the other five steps.

**Where the remote spends them, read in its 0.2 build afterwards**,
[the compiler page](../../reference/architectures/harmony-600-650-700/compiler.md#a-devices-inputs-and-the-state-tables-built)
and [actions](../../reference/config-format/actions.md#0x7c-is-a-per-device-delay-in-tenths-of-a-second): a send's
quantity is waited after the code it follows, and holds back only that device's next code; the delay between devices
is a silence in front of the device's next code in which no device sends. Every interval of the run follows:

| what was heard | why, by the reading |
|---|---|
| Watch a Movie, the Denon's input 4553 ms after its PowerOn, as before | its power on delay after the PowerOn, then its 2.0 second delay between devices in front of the input; the 40 tenths sit after the input, the last Denon code of the start, so nothing waited them |
| the Plasma's input 3176 ms after the Denon's, 10631 ms after its own PowerOn, the removals run 10640 | the Plasma's own power on delay of 9.0 seconds; the Denon's wait holds back no other device |
| Watch TV, the Denon's PowerOn and its input each about 1.5 s later than in the run of 30 November with the keys chosen | the Denon's delay between devices, 2.0 seconds against 0.5 then, in front of each; its input is again its last code |
| Watch TV, the LG TV's input 983 ms after the Denon's | its own delay between devices of 0.5 seconds after the Denon's code, the Denon's 2.0 second silence having held it; so this run does not show whether the 15 tenths after the LG TV's PowerOn added to its power on delay, as the reading says they do |
| Channel Up, the two Mutes 324 ms apart, start to start | two codes of two frames sent at 1 tenth, the build's quantity, above |
| All Off, the LG TV's PowerOff | its 15 tenths sit after it and nothing follows it to the LG TV |

**A prediction for a run that would hear them**, on this configuration as the unit holds it: Watch TV → Volume Up →
Channel Up, both keys pressed straight after Watch TV, while its codes are still going out. Predicted: the Denon's
VolumeUp starts 4.0 seconds after the Denon's InputCbl/Sat has ended, a tenth more at most, where the definition's 1.0
second would give 1.0; the LG TV's first Mute starts 1.5 seconds after its InputHdmi1 has ended, where 0.1 would give
0.1, and its second Mute follows about 324 ms after the first, start to start, as before. Then Volume Up again some ten
seconds later, the control: the Denon's VolumeUp goes out at once. A key pressed after its wait has run out shows
nothing of it, which would be a late press rather than the reading wrong; a VolumeUp about 6 seconds after the input
would mean the start's delay step also ran for the key, and the reading of where the start's last instructions run is
then what was wrong. Watch a Movie → Volume Up shows the Denon's 4.0 seconds the same way, after its InputMediaPlayer.

**The run**, the bench test `packages/bench/irtests/done/650-send-wait.json`, "Harmony 650, a device's wait felt by its
next code", `reads/20261201T095342Z-ir-test-harmony-650-a-device-s-wait-felt-by-its-next-code.json`. Times are the
Flirc's, start to start.

| step | heard |
|---|---|
| Watch TV → Volume Up → Channel Up | the LG TV's PowerOn, the KPN's PowerToggle, the Denon's PowerOn, its InputCbl/Sat, 971 ms later the LG TV's InputHdmi1; the Denon's VolumeUp 5848 ms after its input; the LG TV's Mute 462 ms after that, 5339 ms after the LG TV's input, and its second Mute 328 ms after the first |
| Wait ten seconds → Volume Up | the Denon's VolumeUp alone |
| All Off | the LG TV's PowerOff, the Denon's PowerOff, the KPN's PowerToggle |
| Watch a Movie → Volume Up | the Plasma's PowerOn, the Denon's PowerOn, its InputMediaPlayer, 3175 ms later the Plasma's InputHdmi2; the Denon's VolumeUp 4747 ms after its input, 1572 ms after the Plasma's |
| All Off | the Plasma's PowerOff, the Denon's PowerOff |

**Not settled**: whether the Denon's 4.0 seconds held its VolumeUp. Both VolumeUps came later than 4.0 seconds after
the Denon's input, which a wait would give and a late press would too: the Flirc hears what the remote sends and not
when a key was pressed, and when the keys were pressed is not known. The LG TV's Mute came seconds after its 1.5 would
have run out, behind the Denon's VolumeUp, so it says nothing of the 1.5. A run that does not lean on when a key is
pressed is the bench test "Harmony 650, a device's wait, a key pressed every second", below the prediction it states.

**That run**, `packages/bench/irtests/done/650-send-wait-each-second.json`,
`reads/20261201T100255Z-ir-test-harmony-650-a-device-s-wait-a-key-pressed-every-second.json`: Watch a Movie with Volume
Up pressed once a second from the start, ten times, and Watch TV with Channel Up once a second, five times. **Not one
VolumeUp and not one Mute was heard.** Each start was heard whole and at the spacing of the runs before (the Denon's
input 4551 ms after its PowerOn, the Plasma's input 3175 ms after the Denon's; at Watch TV the LG TV's input 975 ms
after the Denon's), and the steps went on for 15.4 and 8.9 seconds after the start's last code. The steps asked for
the presses from the start on, once a second, so all ten and all five would fall while the start
was still sending, which took 10.6 and 9.0 seconds from the activity's first code. **Settled, as far as the presses
fell where the steps put them**: on this unit a key pressed while an activity's start is still sending sends nothing,
then or afterwards; the keys are not held for later. So the VolumeUps of the run before were pressed after the start's
last code, and its gaps measured the presses. **Not settled**: still whether the
Denon's 4.0 seconds is felt; a run that keeps pressing past the start's last code is the bench test "Harmony 650, a
device's wait, pressing on past the start".

## The KPN's 56 kHz frames the Flirc hears broken, every run measured, 3 December 2026

Every frame of the KPN box's 56 kHz code family in the monitor's logs, compared flash by flash and pause by pause with
the stored frames of the records that send it, long or short: from the box's own remote in every learn step, from each
bench remote sending the code it learned, and from the bench remotes sending Logitech's definition of the box's codes in
the October and November runs. No remote was attached for this; it reads the lab's `reads/`. A broken frame has one of
two shapes, and only one frame has both:

* **Its start run together**: the first flash heard long and the first pause short by the same amount, up to 810
  microseconds against about 400 and down to 139 against about 520; or the first flashes and the pauses between them
  heard as one or two flashes of about 1 to 3 ms. From there the frame is whole and on time, and a repeat's silence
  before it is the usual 85 to 87 ms. Of the 44 such frames 14 are the first frame of a press.
* **Its flashes fading**: from some flash on, flashes heard short, most of them 34 to 160 microseconds and some up to
  about 365, and the pauses between them uneven; the start whole. In 2 of the 19 December frames of this shape only the
  last flash faded, in 12 seven flashes or more.

| sender | build | what it sent | frames | whole | start run together | flashes fading |
|---|---|---|---|---|---|---|
| the box's own remote | | Channel Up and Mute, in every learn step on 1 and 3 December | 169 | 159 | 0 | 10 |
| Harmony 650 | 0.2 | its learned Channel Up, three runs worded "point at the KPN box" | 44 | 32 | 12 | 0 |
| Harmony 650 | 0.2 | its learned Mute, pointed at the Flirc | 12 | 6 | 0 | 6 |
| Harmony 600 | 0.2 | its learned Channel Up, pointed at the receiver | 12 | 11 | 1 | 1, the same frame, from its seventh flash |
| Harmony 665 | 0.5 | its learned Channel Up, pointed at the receiver | 12 | 12 | 0 | 0 |
| Harmony 700 | 2.8 | its learned Channel Up, pointed at the receiver | 12 | 12 | 0 | 0 |
| spare Harmony One | 3.4 | its learned Channel Up, pointed at the receiver | 12 | 12 | 0 | 0 |
| Harmony 300 | 1.4.0 | its learned Channel Up, pointed at the receiver | 16 | 15 | 0 | 1 |
| Harmony 350 | 1.4.0 | its learned Channel Up, pointed at the receiver | 12 | 11 | 0 | 1 |
| Harmony 600 | 0.2 | Logitech's definition, October | 41 | 29 | 11 | not counted |
| Harmony 650 | 0.2 | Logitech's definition, October | 46 | 32 | 12 | not counted |
| Harmony 700 | 2.8 | Logitech's definition, October | 10 | 4 | 6 | not counted |
| Harmony One | 3.4 | Logitech's definition, October and November | 23 | 23 | 0 | not counted |
| Harmony 300 | 1.4.0 | Logitech's definition, October and November | 258 | 256 | 2 | not counted |

The December rows count every frame heard in the steps that sent the code. The rows of Logitech's definition count the
frames the comparison still recognised as this family, which leaves out most frames whose flashes faded, so they count
no fading; the Harmony 300's October runs hold at least three such frames and one other broken frame the table leaves
out, and one frame of 49 flashes and pauses among the 650's is counted in no column. The Harmony 300's run was
recorded under "point at the KPN box", the wording before the test was changed, and was pointed at the receiver.

**Measured**:

* **A start run together never came from the box's own remote**, 0 of 169 frames; its first flash was never heard
  longer than 504 microseconds.
* **In December only the 650's Channel Up runs show it**, 12 of 44 frames, some in each of its four steps, against 1 of
  12 on the 600 and none of the 665's, 700's, One's, 300's and 350's 64 frames. Those 650 runs are the only December
  runs worded as pointed at the box, so sender and aim are one variable there. **In the October runs** it came from the
  600, 650 and 700 at about a quarter of their frames, 29 of 97, against none of the One's 23 and 2 of the 300's 258.
* **The learned record is not needed for it.** Logitech's definition of the box's codes broke the same way: on the 650 at
  its learned code's rate, 12 of 46 against 12 of 44, and on the 600 and 700 in October at 11 of 41 and 6 of 10, where
  their learned codes in December broke 1 of 12 and 0 of 12.
* **The build does not predict it.** The Harmony 700 on 2.8 ran 6 of 10 frames together in October and 0 of 12 in
  December, the Harmony 600 on 0.2, the 650's own program, 11 of 41 against 1 of 12. The player is the same instructions
  on every build read, the Harmony One's with one test more, and each switch of the lamp is timed from when its timer ran
  out, [sending](../../reference/infrared/sending.md#how-a-flash-and-a-pause-are-timed); so the shared player predicts
  the same rate on every model, and what differs between these runs is not in it.
* **A first flash heard short is common and named**: the first flash 290 to 340 microseconds and the first pause 590 to
  630, inside the tolerance, in 8 of the box's own remote's 169 frames and 1 to 3 of 12 on the 350, 600, 665, 700 and
  One in December, and in none of the 650's 56 December frames.
* **Fading flashes are not particular to a Harmony**: the box's own remote reached the Flirc so in 10 of its 169 frames,
  as the 650's learned Mute did in 6 of 12; whether they are the Flirc's or the light reaching it is not separated.
* **It is not the monitor's split or its reading of the short pauses.** A broken frame arrives as one line of the
  Flirc's own, so the monitor's split plays no part; and no frame whose flashes are still whole departs in its run of
  short pauses: a frame departs at its start or where its flashes begin to fade. What the monitor does with this family
  is its module's header, `packages/bench/src/irmonitor.ts`.

**Not settled**: whether a start run together is the lamp, a switch the player made late while the remote did
something else, or the Flirc's receiver at the start of a burst. A late switch gives the arithmetic of the long first
flash, one flash longer and the next pause shorter by the same amount, and several late at once a merged start; a
receiver holding its output on after a burst begins gives the same. Nothing that holds the player's interrupt off was
read, the Flirc's firmware is outside this repository, and aim was never varied with sender held fixed. A run of one
remote pointed at the receiver and then at the box, or a second receiver or an oscilloscope on the lamp, would separate
them.

**The monitor takes this family's larger bias out since.** Over the 85 monitor logs the lab held, 17473 frames, each
compared with every stored frame of the bench's configurations, the Harmony Touch's sets and the builds of the learned
codes, by the carrier of the record: against records of 56.1 to 56.7 kHz 1255 frames were named whole, their flashes
heard 93 microseconds long and their pauses 133 short on the median, against 48 and 76 over 13704 frames of every other
carrier. The monitor now shortens a heard flash by the difference, 45, and lengthens a pause by 55, before comparing it
with a record of 50 kHz or more, `receiverBias` in `packages/bench/src/irmonitor.ts`, where the reasoning is: the
family's worst pause goes from 250 short, the tolerance itself, to 195. Under it 11 frames more are named and none
fewer, each a flash heard long and the pause after it short by the same 230 to 300 microseconds, a start run together
at its mildest: two each from the 600, 650 and 700 and two from the 300 sending Logitech's definition in October, and
three heard in November with no run beside them; each is the code the rest of its press was, or where none of the rest
was named, the same code as the frame beside it. No frame is named as two codes before or after. Every replayed run test
of the bench gives the counts it gave before, since none of them reads those runs.

A start run together further than that is named by its tail since: the durations after the start each the record's,
more than half of them, and the start lasting within 250 microseconds of the record's with more light in it than the
record has there, `sameTail` in `packages/bench/src/irmonitor.ts`, where the reasoning is. The monitor marks such a
frame, `byTail`, and a run's verdict says "matched by its tail". Over the 92 monitor logs, 19148 frames, it names 66
frames nothing named whole, every one of the KPN's 56 kHz family and each the code of the frames around it, among them
the two frames section 303 identified by their place in the run, so both its runs' steps now hold,
`packages/bench/test/irmonitor/irmonitor.test.ts`. A frame whose flashes fade stays unnamed.

## The version request repeated from the moment it is plugged in, 3 December 2026

Looking for the second silence on one connection that the 650 and the 665 had each met once, the 650 was read with
`packages/usb/bin/read-version-repeat.ts --label h650 --wait-for-plug`, which waits for the remote to be listed, opens
it at once and sends the bare version request and nothing else. Read only. Five runs, each journal in the lab's `reads/`
as the name below with `-h650-version-repeat.txt`; two more journals, `20261203T154547Z` and `20261203T155103Z`, hold
only their command line, from runs that refused to start because the remote was still on the cable.

| journal | before it | requests | silent |
|---|---|---|---|
| `20261203T154441Z` | put on the cable, the first plug of the series | 10 on each of two connections, 2 s apart | the first only |
| `20261203T154714Z` | replugged | 2 on each of two connections, 6 s apart, the first held back 6 s | none |
| `20261203T154839Z` | replugged | 3 on one connection, 1 s apart | none |
| `20261203T154910Z` | replugged | 3 on one connection, 1 s apart | none |
| `20261203T155127Z` | batteries out and back in, then plugged in | 5 on each of two connections, 2 s apart | the first only |

Every answer came 13 to 21 ms after its request, and every second request on a connection was answered. So the first
request after a start was dropped as the firmware reading says, after the restart for certain; three replugs in a row
were not met with it; and the double silence did not come back. What told the first plug from the replugs is not
known. The script stays for when it happens again; the 665 was not run.

## The learn as MyHarmony drives it, the KPN's Channel Up, 4 December 2026

The bench test `packages/bench/irtests/done/every-remote-learns-channel-up.json`, "Every learning remote learning the
KPN's Channel Up, the learn as MyHarmony drives it", one learn step per learning unit, the KPN box's own remote
held close each time, after the learn session was brought in line with Logitech's client: its waits, the stop and
the close after a wait that runs out, a cancel moving on to the rest, and the file and Touch readers taking the
first report's own sequence. Record `reads/20261204T084649Z-ir-test-every-learning-remote-learning-the-kpn-s-channel-up-the-learn-as-myharmony-drives-it.json`.

This unit's learn, `reads/20261204T085356Z-h650-learn-run.json` with its two session files and journal, firmware 0.2,
skin 72: press 1, 71 learn reports, 137 flashes and pauses in four frames, and press 2, 58 learn reports, 103 in three,
both at 56291 Hz, agree, and press 2, the shorter, is kept. Against this unit's own earlier kept capture of the same key,
`reads/20261201T122219Z-h650-learn-run.json`, it agrees by `capturesAgree`, the first frames within 5 microseconds. A learn writes no configuration, so the unit holds the one it held. Held by `packages/bench/test/learning/myharmony-learns-runs.test.ts`.

## A learned Channel Up held down, 4 December 2026

The lab's `work/learned-650/h650-learned-held.json` is the learned Channel Up document, `h650-learned-channel-up.json`,
with the KPN's ChannelUp made again by `codeOfCapture` from the same kept capture,
`reads/20261201T122219Z-h650-learn-run.json`, so that it carries the held run of decision 61: the capture's last
frame, 33 flashes and pauses, and the pause before it, 85342 microseconds, a repeat every 100.0 ms. It is not the
document the unit held last, `h650-learned-key.json`, which also put the learned code on TV kijken's keys; the run
presses the KPN's Channel Up in device mode, which both give the learned code. Synced through the adoption record:
a clean dry run, then the commit, 958833 bytes, the whole configuration read back identical, restarted.

Bench test `packages/bench/irtests/done/learned-channel-up-held.json`, "Harmony 650 and 300, a learned Channel Up held
down", the 650's half first, pointed at the Flirc; run
`reads/20261204T092055Z-ir-test-harmony-650-and-300-a-learned-channel-up-held-down.json`, frames in
`reads/20261204T0657Z-ir-monitor.jsonl`. The steps name no expectation, so the run judged nothing; its record still
lists the presses the monitor split the frames into, 21 and 3.

| step | heard, by the receiver |
|---|---|
| Devices, KPN, Channel Up held about two seconds | 25 frames over 2412 ms, every silence 85 or 86 ms, each frame starting 99.2 to 101.0 ms after the one before; 13 named as the learned record by the build, 12 heard broken, the first frame whole |
| Channel Up once, briefly | 6 frames over 513 ms, the same silences; 4 whole, 2 broken, the first frame broken |

**Settled**: the 650 on 0.2 plays a learned code's held block again and again while the key is held, at the held
part's rhythm, and a held key no longer sends the four frames once. With the code before, which had no held block,
every press of the same key in the run of 1 December was four frames. **Measured against the prediction**: the hold
as predicted, about twenty frames predicted and 25 heard; the brief press 6 frames, the four and two repeats, where
at most one repeat was predicted. No file records how long the key was down, so why is not known. The broken frames
are the shapes "The KPN's 56 kHz frames the Flirc hears broken" describes. The hold is frames 195 to 219 of the log:
the receiver's silence before frame 195 is 49 seconds and every silence after it up to frame 219 is 85 or 86 ms; a
grouping by the host's clock that starts at frame 200 leaves out the press's own first frames. Held by
`packages/bench/test/learning/learned-held-runs.test.ts`, which also builds the document again to the bytes the sync
wrote and finds exactly one infrared record changed, the KPN's ChannelUp, now with a held block.

## A device made of learned codes, 4 December 2026

The lab's `work/learned-650/h650-learned-device.json` is the held Channel Up document above with one device added
through the toolkit, `learnedDevice` and `addDevice`: Old TV, maker Acme, model X1, a television, power by one toggle,
a power on delay of 3.5 seconds, its three codes this unit's own filed learns made into codes by `codeOfCapture`:
Power Toggle the KPN box's Mute, Mute the LG television's Mute, Volume Up the Denon receiver's Mute. Synced through the
adoption record on the fast route: a clean dry run, then the commit, 982749 bytes, every block read back as written,
restarted. The unit holds this configuration.

Bench test `packages/bench/irtests/done/learned-device-650.json`, "Harmony 650, a device made of learned codes", run
`reads/20261204T093451Z-ir-test-harmony-650-a-device-made-of-learned-codes.json`, pointed at the Flirc, frames in the
same monitor log. Every verdict held:

| step | heard |
|---|---|
| Devices, Old TV, Mute | the LG's NEC Mute and 22 repeat frames, named Old TV's code 1, heard at 13.19 s; five of the repeats came after the next step was marked started |
| Volume Up | the Denon's Mute, five frames, named Old TV's code 2, heard at 17.26 s |
| Power Toggle on the screen | the KPN's Mute, six frames, named Old TV's code 3 and code 0, the same capture kept a second time for the device's power, heard at 21.63 s |
| Channel Up | nothing, as predicted: Old TV has no Channel Up |
| Devices, KPN, Channel Down | the KPN definition's ChannelDown, heard at 37.23 s |

A takeover of the build the sync wrote, which every block's read back shows is what the unit holds, reads our record
as Old TV learned, Acme X1 of type 1, and finishes it as `learned/0`, source learned, with PowerToggle, VolumeMute and
VolumeUp kept as read off the configuration. **Settled**: a device the catalogue does not know, made of codes the 650
learned off original remotes, is built, written to the 650, sent from its device mode keys and screen, and read back
as learned. Held by `packages/bench/test/harmony-600-650-700/learned-device-runs.test.ts`, which judges every verdict
again with the bench's judge, Old TV's also on presses named afresh from the preview build alone, and holds that each
of Old TV's expectations fails on the other steps' presses. The devices themselves were not watched.

## Whether it holds what its record says, 4 December 2026

`node packages/remote/bin/check-record.ts --adopted h650`, `holdsWhatItsRecordSays` on the unit alone on the cable,
reading only: it reported architecture 14, skin 72, firmware 0.2, the unit the record's, and its header, stamp,
checksum and our record the record's, answering **holds**. **The control**, the same unit against the bench Harmony
600's record, `--adopted h600`: **not-the-unit**, a remote of skin 72 where the record is of a Harmony 600 of skin 71.
Nothing was sent that changes a remote.

## A sync meeting a remote that differs from its record, 4 December 2026

The record the sync went through is the unit's first, its adoption, `adopted/h650.json.2026-11-19T075628177Z.before`,
copied to `adopted/h650_older.json`; the unit held `h650-learned-device.json`'s build by then, so it differs from that
record, and `check-record.ts --adopted h650_older` answered **differs**, its header not the record's.

* **Stopped by default.** `write-config.ts --document ../lab/work/learned-650/h650-learned-device.json --adopted
  h650_older --fast`, a dry run and then `--commit` with `HARMONY_ENABLE_WRITES=1`: both ended **differs, the remote
  as-before**, the remote's header differing from the record's at `0x30004`, nothing erased. After the commit the record
  was as before, and `check-record.ts --adopted h650` still answered **holds**.
* **Asked to write.** With `--when-differs write` the same document built byte for byte to what the unit held, since
  the script reran its last run's build at that run's stamp, and ended **nothing-to-write**. So the document before it,
  `h650-learned-held.json`: a dry run, then `--commit` with `HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1`, journal
  `h650-learned-held.json.sync-2026-12-04T115855261Z.log`. No backup was taken: the 15 blocks the write lands in, from
  `0x30000`, were read off the remote so what lies past the new configuration in them went back as it was; each block
  erased, written and read back byte for byte as written; the restart sent; ended **written, the remote
  new-configuration**. The record returned kept the adoption's backup unchanged and gained what was written.
  `check-record.ts --adopted h650_older` then answered **holds**, and against the record the unit held before,
  `--adopted h650`, **differs**.

The returned record is now `adopted/h650.json`, the one before it beside it as `h650.json.2026-12-04T120139000Z.before`,
and `check-record.ts --adopted h650` answers **holds**. The unit holds `h650-learned-held.json`'s build, without the
learned device. **Found on the way**: on the fast route `write-config.ts` takes a run that never read the whole
configuration back for an unfinished one and builds again at its stamp, saying it "erased flash and never read the
configuration back", which the fast route never does by design. Corrected after this run: `stoppedAfterErase` in
`packages/remote/src/stamp.ts` counts a run whose every written block read back as finished.

## The Plasma's power keys send the long press version, 4 December 2026

The unit holds `h650-learned-held.json`'s build. In it the Plasma's power steps are long press versions, records 63
(on) and 64 (off) of group 1, seven frames each, where an ordinary press of the same code is three, records 45 and 44;
`longPressVersions` lists both, and `pointPowerKeysAtLongPress` finds nothing to change, since our build points device
mode's Power On and Power Off at them already. Bench test `packages/bench/irtests/done/650-plasma-power-long-press.json`,
"Harmony 650, the Plasma's power keys send the long press version", run
`reads/20261204T121910Z-ir-test-harmony-650-the-plasma-s-power-keys-send-the-long-press-version.json`, frames in
`reads/20261204T1218Z-ir-monitor.jsonl`. A first try heard nothing: the receiver's program refused to listen with
"version >= 4.6.x required" while the Flirc reports 4.10.7, and listened after the bench was started again; why is not
recorded.

| key | heard |
|---|---|
| Devices, Plasma, Power On | 7 frames of `400401007c7d`, 48 bits, each named the Plasma's PowerOn, 123 to 141 ms apart by the host's clock |
| Power Off | 7 frames of `40040100fcfd`, 48 bits, each named the Plasma's PowerOff, 131 to 137 ms apart |

**Settled**: on the 650 on 0.2 the long press version of a power off command is sent whole from device mode, seven
frames, as the long press version of power on was seen to switch the Panasonic plasma on. This is the record
`pointPowerKeysAtLongPress` points a Logitech compile's Power Off at; that edit itself, on a compile, has not been
written to a unit. No television was at the bench, so neither was seen to switch.

## The Remote Assistant built by us, 5 December 2026

The test setup built with `RemoteAssistant` on, `work/remote-assistant/h650-assistant.json`, synced through the
adoption record with `--fast`. The first dry run ended **differs**: the configuration was the record's, but past it, at
`0x120000` in the last block the write erases, the remote held `0xb1` where the record holds `0x00`. Erased flash reads
`0xFF`, so the record's zeros there are no reading of the remote. With `--when-differs write` the 16 blocks the write
lands in were read off the remote, so what lay past the new configuration went back as it was; written, journal
`h650-assistant.json.sync-2026-12-05T140140658Z.log`. Bench test `packages/bench/irtests/done/650-remote-assistant.json`, "Harmony
650, the Remote Assistant built by us", run `reads/20261205T140542Z-ir-test-harmony-650-the-remote-assistant-built-by-us.json`.
The screens were reported afterwards, the run file holding no notes.

| step | predicted | seen or heard |
|---|---|---|
| All Off, nothing running | the Remote Assistant screen, "If any devices are still On press "Help" now." | that screen; nothing sent |
| Watch TV, and Watch TV again | its start, then the Assistant screen in place of the activity's | the start's five codes and the Assistant screen; again, the two inputs and the Assistant screen |
| Help, then Yes | TV kijken's help sending the LG's and the Denon's power and inputs; the screen after Yes not predicted | those four codes; after Yes, TV kijken's own screen |
| Turn off Assistant, Watch TV, All Off | the activity's own screen, then All Off with no Assistant until a restart | the inputs on Watch TV, the three power codes on All Off, and **the Assistant screen again** after All Off; the screen after Watch TV was not reported |

**Settled**: our build's Assistant screens show after a start and after All Off, and Help from the Assistant screen is
the running activity's help. **Not as predicted**: after "Turn off Assistant", with no restart between, All Off showed
the Assistant screen again, where the reading of Logitech's compiles has the lower left key write 1 into the Assistant's
variable and stop both screens (`compiler.md`, "The welcome tour and the Remote Assistant"). Why our build shows it is
not read; whether the press reached that key is not recorded either.

## The Remote Assistant screen without blended letters, again, 5 December 2026

Section 370's control, `work/fonts-8-2/h650-8-2-bright-config.bin`, one bit letters and no blending, written again over
the Remote Assistant build above, through `--config` against a region read taken just before,
`reads/20261205T1416Z-h650-assistant-on-region.bin`, 15 blocks, read back whole and identical, restarted. Bench test
`packages/bench/irtests/done/650-8-2-6-control.json`, run
`reads/20261205T142430Z-ir-test-harmony-650-the-remote-assistant-screen-without-blended-letters.json`. On the cable after
the restart the Assistant screen showed for about two seconds before the USB screen; its bottom bar was not looked at.
Off the cable, after All Off twice: "Exit" on a white background, nothing behind it, the letters visibly one bit.

This repeats the first control's result. It does not settle section 370's question, since the blended file written
back afterwards never showed "your system" behind "Exit" again either: one sighting, two candidates, still watched.

**The unit now holds this control file**, which its adoption record does not know: `check-record.ts --adopted h650`
would answer differs, and the next sync through the record needs `--when-differs write`.

## Power Off pointed at the long press version, written and heard, 5 December 2026

The unit's region read first, `reads/20261205T1740Z-h650-chapter7-base-region.bin`, registered as `h650_chapter7_base`, and
the compile built from it with `pointPowerKeysAtLongPress` applied, `work/chapter7-bench/h650-panasonic-power-off-long-press.bin`,
written with `write-config.ts --config --dump h650_chapter7_base`, read back whole and identical, restarted. Bench test
`packages/bench/irtests/done/650-power-off-long-press.json`, "Harmony 650, Power Off in device mode pointed at the long press
version", run `reads/20261205T174841Z-ir-test-harmony-650-power-off-in-device-mode-pointed-at-the-long-press-version.json`.

| key, in the Panasonic's device mode | the compile before | heard |
|---|---|---|
| Power On | the long press version, seven frames | `400401007c7d`, seven frames |
| Power Off | the short press, three frames | `40040100fcfd`, **seven frames**, the long press version |

**Settled**: the function's edit on a Logitech compile reaches the remote, Power Off sending the whole long press version.
No television was at the bench.

## The Remote Assistant's variable after Turn off Assistant, 5 December 2026

The Remote Assistant build written again through the adoption record with `--when-differs write`, the unit holding the
control file above, `work/remote-assistant/h650-assistant.json.sync-2026-12-05T175154300Z.log`. Its variable is 71 in this
build, read over USB at data memory `0xE57` with `read-ram.ts`, a read only. Bench test
`packages/bench/irtests/done/650-assistant-variable.json`, run
`reads/20261205T175536Z-ir-test-harmony-650-the-remote-assistant-s-variable-after-turn-off-assistant.json`.

| moment | variable 71 | screen |
|---|---|---|
| after the write and restart | 0 | the Assistant's "If any devices are still..." |
| Watch TV, then Turn off Assistant | 1 | TV kijken's own screen |
| All Off | 1 | the activity menu, no Assistant |
| Watch TV, All Off again | not read | TV kijken's screen, then the menu |
| after the batteries came out | 0, the clock back at the build's stamp | the Assistant screen again |

**Settled**: Turn off Assistant writes 1 and it holds through All Off and further starts until the remote starts afresh,
which seeds 0 again, as the reading of Logitech's compiles has it. The earlier sighting of the Assistant after All Off
(the section before last) is not reproduced; whether that press reached the key was not recorded.

## A lead in, a count from a key, a sequence and a screen entry, and the Plasma's Mute held, 5 December 2026

The subscreens and tuned setup with four more commands tuned, `work/chapter7-bench/h650-chapter7-tuned.json`: the KPN's 1
and Teletext at `copies: 5`, the Plasma's HDMI 1 at `copies: 5` with `leadInMs: 2000`, the Plasma's Mute at `holdMs: 1000`.
Synced through the adoption record with `--fast --when-differs write`, the remote holding bytes past the configuration at
`0x130000` the record does not know; 18 blocks, read back identical, restarted. Bench test
`packages/bench/irtests/done/650-chapter7-tuned.json`, run
`reads/20261205T180816Z-ir-test-harmony-650-a-lead-in-a-count-from-a-key-a-sequence-and-a-screen-entry-and-the-plasma-s-mute-held.json`,
frames 853 to 903 of `reads/20261204T1218Z-ir-monitor.jsonl`.

| what | predicted from the build | heard |
|---|---|---|
| Plasma kijken's start, the Plasma's HDMI 1 | five frames, its first about 1.95 s later than untuned | five frames, 8.507 s after the Plasma's power on, where every earlier untuned start of this activity on the unit took 6.465 to 6.637 s |
| 1, from its key | six frames | six |
| Radio, the sequence | the 1's six frames, a pause of 2 s, the 2's two | six, then the 2 2.67 s after the 1's first frame, two frames |
| Teletext, from a screen entry | six frames | six |
| the Plasma's Mute, a tap | eight frames in 1049 ms, no held block | eight, the last starting 909.5 ms after the first by the receiver, 917 by the host |
| All Off | the Plasma's power off, seven frames, and the KPN's power | those |

**Settled on this unit**: a count sent by a key, a sequence and a screen entry, a lead in on an activity's start, and a
hold on a tap, each as the document states it. The unit holds this configuration.

## Where the 650's work is planned

`todo-compile-650.md` is the plan for composing whole configurations for this model, and the place to
look for what is next on it.

## The battery reported by a sync, 7 December 2026

A dry run through the adoption record, `write-config.ts --document ../lab/work/chapter7-bench/h650-chapter7-tuned.json --adopted h650 --fast` without
`--commit`, the unit on the cable holding that document's build. It read the identity, the version, the battery and
the configuration's header and wrote nothing. **The battery answered 2755 mV, judged fine**: low at or below 2200 mV by
the curve the configuration holds, cut off below 1900 mV on 0.2; the multimeter had shown 2.92 V on its cells before, when the read answered 2860, so the cells have run down since or the two differ; no meter was put on them at this run. The journal is beside the document, the
lab's `h650_battery_dry_run_journal`, held by `packages/bench/test/harmony-600-650-700/battery-runs.test.ts`. Nothing changed on the remote.

## Safe mode by keys

Play held while the batteries went in put the unit into safe mode, and a restart with no key held brought it back
to its application, tried by hand on 8 December 2026 on all four bench units of this platform, the Harmony 600,
650, 665 and 700. OK held while the batteries went in, tried by hand after it on 8 December 2026, did the same on all four.


## Firmware 0.4 installed, 8 December 2026

The unit went from its 0.2 to Logitech's 0.4, the version the libraries support on a Harmony 650.

* **Before**: the embedded configuration at external `0x020000`, the screens safe mode shows, read off the unit,
  was the 0.4 package's region 3 byte for byte, so the install writing the application alone leaves nothing of
  Logitech's install undone. The staging region held no image that verifies, as on a 650 as it comes.
* **The install**, in safe mode, entered by hand with Play held while the batteries went in, since an install from
  0.2's application is not admitted: `install-firmware.ts --unit h650 --file harmony-650-0.4-591df4b1.zip --commit`
  kept the staging region, staged the 0.4 and read it back identical, and set the status byte and restarted. The
  remote came back in its application on 0.4, and **the firmware read back out of the processor was 0.4, 75392
  bytes, the image byte for byte**, outcome `installed`.
* **The configuration after**, decision 18: the one it held, document `h650-chapter7-tuned`, found intact through
  the record and written again on 0.4, three blocks of its stamp, each erase measured on both sides to stay inside
  its block, the first such measurement on 0.4. The remote worked as before, seen at the bench.

* **The dump**, `read-firmware.ts`, read only: 75392 bytes of 0.4, verifying, Logitech's 0.4 image byte for byte.
* **The repair**, in safe mode by hand again: `install-firmware.ts --unit h650 --commit` with no file asked safe
  mode to install the 0.4 it kept staged, nothing written to flash by the host; the remote came back on 0.4, the
  firmware read back out of the processor the image byte for byte, and a dry run of a sync through the record
  afterwards found the configuration as the record says.

**The unit held 0.4, staged and running, and the chapter 7 document's build, its record current**, until the reset
below. Held by `packages/bench/test/harmony-600-650-700/install-650-runs.test.ts`; the files are the lab's
`work/h650-install-run/`.

## A reset from safe mode, 8 December 2026

`reset-remote.ts --unit h650 --firmware harmony-650-0.4-591df4b1.zip --commit`, the unit in safe mode by hand, Play
held while the batteries went in, since the install rail does not admit 0.4 from its application, though its status byte handler is read.

* **The first run stopped with nothing sent**: the reset asked the configuration write, in a dry run, whether it would
  go through, and the write refuses a remote in safe mode even then. `resetRemote` was changed: where a firmware is
  given, its dry run is read first, and a remote in safe mode is held to its adoption record and the document built
  against a pretend remote instead, its saved delays read only once it runs the application again.
* **The second ran whole**, with the first run's document, the model's empty one: the remote held what its record
  says; the 0.4 staged and installed, **the firmware read back out of the processor 0.4, 75392 bytes, the image byte
  for byte**; the empty document written through the record on 0.4, six blocks, each erase measured on both sides to
  stay inside its block; and the store read, holding no delay, so nothing was cleared. Outcome `reset`.
* **The screen afterwards** showed the empty configuration, seen at the bench. The document written, the model's
  empty one with no device and no activity, is kept beside the journal as `reset-document.json`.

**The unit holds 0.4, staged and running, and the empty configuration, its record current.** Held by
`install-650-runs.test.ts`; the journal is the lab's `work/h650-install-run/reset-journal.txt`.

## A learn and the saved delays on 0.4, 8 December 2026

On 0.4, the version the libraries support on a Harmony 650:

* **The saved delays**, `read-settings.ts --product 0xc122`, read only: 65 settings read, no saved delay, so there was
  nothing to clear. The output is kept as the lab's `work/h650-learn-04/settings-read.txt`.
* **A learn**, `learn-code.ts --unit h650 --commit` with `HARMONY_ENABLE_WRITES=1 HARMONY_LEARN=1`, one key of another
  remote pressed close to the learning eye: three sessions, each heard, the first frame of press 1 holding 33 flashes
  and pauses and those of presses 2 and 3 35, so press 1 agreed with neither and presses 2 and 3 agreed; the code of
  press 2 kept. The carrier 57 kHz. The run, its sessions and the journal are the lab's `work/h650-learn-04/`.

With these every step of the support on 0.4 has run on this unit: a configuration written on the fast route, a learn,
the saved delays, the dump, the install, the repair and the reset. Held by
`packages/bench/test/harmony-600-650-700/install-650-runs.test.ts`.
