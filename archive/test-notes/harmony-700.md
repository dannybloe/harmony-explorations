# Harmony 700 test notes

The bench Harmony 700: how it arrived, what was done to it and what its reads settled. What it showed
about the model is in `reference/remotes/harmony-700/` and about the architecture in
`reference/architectures/harmony-600-650-700/`; this file keeps what is one unit's.

## Arrival and repair

**A Harmony 700 has been on the bench since 29 September 2026**, section 295. It arrived in safe mode:
its 2.5 application did not verify, because the page at internal `0x10000` to `0x10400` was erased. It
was repaired by asking safe mode to reinstall the 2.5 application already staged in its own external
flash, section 295, and was then taken to 2.8 by staging Logitech's image and installing it, section
297. Both internal pages, external flash from `0x000000` and the configuration region were read off it
before and after each step, and the reads are in the lab.

**Logitech's clients did not repair it**, section 295: MyHarmony's sync failed, for a reason not
established, and Harmony Desktop's sync wrote a configuration and left the application as it was. The
repair changed exactly the damaged page: the internal pages read afterwards differ from the arrival reads
in 1005 bytes, all in the page at `0x10000`.

* **The staging region** at external `0x000000` held the 2.5 application, 71552 bytes, verifying, when
  first read. Since section 297 it holds the 2.8 image, 76672 bytes, to `0x012B80`, and is erased past it.
* **The configuration** at `0x030000` was the previous owner's, 974009 bytes, every structural check
  passing; after a Harmony Desktop sync it was 1070416 bytes, section 295.
* **The settings store** held twelve setting `0x80` records as found, and the sync appended two more,
  `0xFE` and `0xFF`, section 296. The model page states the model's half of this, that a 700's store
  holds only setting `0x80` records and that a sync appends two; the counts are this unit's.
* **A write target since 29 September 2026**, `CLAUDE.md` "Never write to a remote", running the 2.8
  build this project staged. The architecture's README carried both in a "bench unit" column until plan
  009 step 3.1 moved them here.
* **No clock on its screen**, the observation at the bench on 4 October 2026 that
  `reference/how-a-harmony-works.md` states for the Harmony 600, 650 and 700; the reference rests it on
  section 430. A clock on this unit is checked by reading memory over USB, never by looking.

## What the unit settled

The Harmony 700's memory map was written before any 700 was connected and listed what a unit on the
bench would settle. It opened by saying that "No Harmony 700 has ever been connected"<!--superseded-->
and marked most rows presumed until it was corrected against this unit on 9 October 2026. Its list,
with each outcome:

1. **Both internal pages**: read, section 295. The safe mode image is 2.3 and 29888 bytes, and `0xFF`
   `+0xEC00` is the settings store, holding setting `0x80` records only, section 296.
2. **`GET_VERSION`**: read, section 295: firmware, software type, flash `15:1C`, architecture 14 and
   skin 66. Version block fields 7, 10 and 11 have had readings since section 59 and section 190 on
   other models. This unit's safe mode image and application carry different versions, 2.3 against 2.5
   and then 2.8, and whether its fields 7, 10 and 11 were compared against them is not recorded.
3. **External `0x020000`**: read, byte for byte the 2.8 package's region 3, section 295.
4. **The configuration region's size from `concordance -i`**: **not done**. The ceiling the reference
   gives is the firmware's, and the region's first `0x120000` bytes have been read and written back,
   section 300.
5. **The USB product id and the descriptor block**: the unit is opened through the architecture's
   profile, `0xC122`; its `bcdDevice` is **not checked**.

**The flash part**: the 2.8 package's upgrade header states `0x14:0x1C`, which the map once read as a
half sized part the model might carry; the unit reports `15:1C`, EON's 2 MiB part, and the
package's `Data.xml` states the same for skin 66, sections 295 and 297.

## Listed by the libraries

On 20 November 2026 the unit was plugged in and listed by the libraries' own listing, `listHarmony`, which opens
nothing and sends nothing. It was on the list of remotes the libraries open, with product id `0xC122`, the Harmony
600's and 650's too, and release word `0x1066`; `skinId` read that as skin 66 and the answer about that skin named it
a Harmony 700. `packages/remote/test/write/sync-adopted.test.ts` walks the same values.

## What was sent to the unit

The reference's [usb.md](../../reference/remotes/harmony-700/usb.md) states what a Harmony 700 answers;
this is the record of what was sent to this one to learn it.

* **Reads**: `GET_VERSION`, external flash from `0x000000` and both internal pages, before and after each
  step below, section 295.
* **The reinstall**, `WRITE_MISC` selector 6 and the restart, sent once to repair the unit in safe mode,
  section 295.
* **The staging region**, erased and written once with Logitech's 2.8 image under decision 18, section 297.
* **Configuration blocks**: one written back unchanged, section 300; a power on delay raised from 60 tenths
  to 90 and put back, both heard with an infrared receiver, section 301; then the configurations of
  `todo-compile-700.md`, nine 64 KiB blocks for the first, each read back byte for byte, sections 383 and 386.
* **Live data memory**, `READ_MISC` selector 7, from `0x900` on build 2.8, section 386.
* **The battery voltage**, `READ_MISC` selector `0x0C`, sent twice, in the battery section below.
* **Never sent**: the settings read and write and the charger commands `0x18` to `0x1E`.

## The configurations run on it

The reference states what a 700 does with a configuration; these are the runs it rests on.

* **The empty configuration**, section 383: no device, so nothing sent; "USB Connected" on the cable, Devices
  and Activities leading to each other, each empty activity key showing "add an Activity on this button",
  and the screen dark about 20 seconds after the last key, judged by eye. More Activities did nothing while
  the activity menu bound the press of scan 4 back to the running activity, and showed "add Activities" once
  it called that screen's list.
* **The test setup**, sections 385 and 386: six devices and then seven, every frame the receiver decoded the
  one the file sends. Its activity keys, scans 5, 1 and 7, are bound as the Harmony 650's setup binds them,
  section 385. With the Off screen's mark starting at 0 All Off showed no Off screen, and with it starting at
  1 it did; with no activity the Off screen showed on All Off and on leaving the cable, section 383.
* **The charging screens**, sections 383 and 384: on a cheap USB charger the empty configuration showed the
  charging sequence instead of "USB Connected"; on a phone charger it showed none. Logitech's own
  configuration showed no charging screen either, on the phone charger with charged cells, with defective
  ones, with none, with one flat and one full, and with the cable put in while the screen was dark; it was
  not run on the cheap charger. Neither charger's data lines were measured.
* **The tilt sensor, the Remote Assistant and the glow time at 40**: the tilt sensor off and on, the Assistant's
  variable read over USB, the screen timed and Help against Exit from a dark screen, on 6 December 2026, below.

## Adopted and written through its record

On 19 November 2026, the third unit written through the adoption door of decision 47, after the spare Harmony One and
the Harmony 650, on build 2.8. Its identity matched the lab's `units/h700.txt`.

| step | outcome |
|---|---|
| adoption, `adopt-remote.ts --unit h700` | the whole configuration region read twice and identical; the record kept in the lab as `adopted/h700.json` |
| the document | the test setup, the repository's reference `h700-test-bright.json` copied into the lab's `work/adoption-700/` |
| dry run, `write-config.ts --document h700-test.json --adopted h700` | a configuration of 1027563 bytes with our record in it; 14 blocks to write, every block compared with the record's copy first and matching |
| the committed sync | all 14 blocks written, the whole configuration read back byte for byte, the remote restarted; the record returned by the sync kept in place of the first, the first beside it |
| the configuration built | our record in it reads back as the document the sync used, as `recipe.open` gives it, checked on the built file |
| a second dry run through the returned record | stopped twice before it finished, nothing written either time; see below. Once the remote answered again: the region matches the returned record byte for byte, and a sync at a new moment would write 3 blocks |
| on the remote | the test setup's activities there and a device answering, by the word of the person at the bench |

**The remote stopped answering on the cable after this session, which no 700 here had done before.** The order: the
write and its restart; the first dry run through the returned record read eight of its sixteen blocks normally and
then lost the remote, `hid_read_timeout` and then "Device is disconnected"; the person at the bench checked the remote
off the cable and plugged it back in; two dry runs and one identity read each got no answer to `GET_VERSION`, "no
reply to command 0x10 within 3 polls of 2000 ms", the second dry run and the identity read after an unplug and a key
press. Throughout, the remote enumerated as `Harmony Remote 0-2.8.0`, under a new path after each plug, its screen
showed "USB Connected", and no other process held it. **A restart of the remote by the person at the bench, off the
cable, cleared it**: the identity read answered and the dry run above ran whole. What caused it is not known; the
Harmony One's strandings, `archive/test-notes/harmony-one.md`, are the nearest record, and there a battery pull cleared
it.

## The activity keys a person chose

The repository's reference `h700-test-bright`, with two activities moved between the activity keys by the toolkit,
`recipe.setActivity` with an `activityKey`: Muziek put on Watch TV and TV kijken on Listen to Music. The document is
the lab's `work/activity-keys-700/h700-activity-keys.json`, synced through the adoption record:

    node packages/remote/bin/write-config.ts --document ../lab/work/activity-keys-700/h700-activity-keys.json --adopted h700
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --document ../lab/work/activity-keys-700/h700-activity-keys.json --adopted h700 --commit

| step | outcome |
|---|---|
| dry run | a configuration of 1020107 bytes for skin 66; 14 blocks to write, each read off the remote first and equal to the record's copy |
| the committed sync | the cache drop, the 14 blocks erased, written and read back; the whole configuration read back byte for byte identical; the restart sent |
| Watch TV, off the cable | Kodi's power, the Sony's power, then three frames of one code the monitor does not name, the Sony's Function (Muziek) |
| Listen to Music | the LG's power on, the KPN box's power, the Denon's power on and its CBL/SAT, Kodi's and the Sony's power off, the LG's HDMI 1 after its power on delay (TV kijken) |

The infrared test `700-activity-keys`, run `20261126T123400Z-ir-test-harmony-600-activities-on-the-activity-keys-a-person-chose.json` in the lab's `reads/`, judged 7 of 7. **Each key started the
activity the document put on it**: Watch TV Muziek and Listen to Music TV kijken, where the test setup's types put
TV kijken and Muziek on them. The build and the journals are beside the document.

**The run is filed under the 600's test name**: the test was started by that name on the 700, and judged against the
700's own test it is 7 of 7. Two runs before it, `20261126T123304Z` and `20261126T123332Z`, are false starts stopped
before Listen to Music.

## The first learn, the KPN's Channel Up, 1 December 2026

The 700 joined the learn units after its 2.5 and 2.8 builds were read to run the 650's learn session with their data
moved, decision 61. The bench test `packages/bench/irtests/done/700-learn-kpn-channel-up.json`, "Harmony 700 learning
the KPN's Channel Up", one learn step, the KPN box's own remote held close to the 700; run
`reads/20261201T161958Z-ir-test-harmony-700-learning-the-kpn-s-channel-up.json`, learn run
`reads/20261201T162012Z-h700-learn-run.json` with its two session files and journal. The unit reported firmware 2.8,
skin 66.

| session | heard | the capture |
|---|---|---|
| 1 | 70 learn reports | 56106 Hz, 137 flashes and pauses, four frames |
| 2 | 71 learn reports | 56106 Hz, 137 flashes and pauses, four frames |

The two presses agree and press 1 is kept. Against the 650's kept capture of the same key,
`reads/20261201T122219Z-h650-learn-run.json`, it agrees by `capturesAgree`: 137 flashes and pauses each, the first
frames within 10 microseconds of each other, the carriers 0.3% apart.

## The battery read, 29 November 2026

`packages/usb/bin/read-battery.ts` read 2682 mV on two reads. A multimeter gave 2.55 V on the cells with them out of the
remote, so the two numbers were not taken under the same conditions, and the 130 mV difference was not looked into. A
measurement, no cause stated.

## Other records

* **Firmware images**: the 2.8 package and the two files decoded from it are in the lab's `firmware/`, with
  their checksums in `docs/checksums.md`. The 2.5 application exists only as cut out of the unit's first
  staging read, 71552 bytes, section 298. MyHarmony's version list naming 2.8 is filed in the lab's
  `firmware/packages/versiondb/`, `todo-secure-logitech.md` 4.1.
* **Logitech's service statement** for skin 66, `GetProductCapabilities2`, was asked through one account
  entry, [accounts.md](accounts.md); `tests/logitech/test_product_capabilities.py` holds it since plan 009's step 3.4.
* **The activity fill test** of `reference/how-a-harmony-works.md`, seventeen model records: whether a 700
  record was among them is not recorded.


## A learned code sent by the 700: the KPN's Channel Up as it learned it, 3 December 2026

The unit's activity keys setup, `work/activity-keys-700/h700-activity-keys.json`, with one change made through the toolkit (`setDeviceCommand`): the KPN's
ChannelUp given `codeOfCapture` of the capture kept by its first learn, `reads/20261201T162012Z-h700-learn-run.json`, where the KPN definition's ChannelUp
is the Toshiba 32 bit code 20FF00FF at about 38 kHz. The lab's `work/learned-700/h700-learned-channel-up.json`, built to 1167468 bytes, written through the
adoption record with `write-config.ts --adopted`: a clean dry run, every block matching the record, then the commit,
18 blocks, the whole configuration read back identical, restarted. Device mode's Channel Up falls to the KPN's
ChannelUp by default.

Bench test `packages/bench/irtests/done/learned-channel-up-four.json`, "The 600, 665, 700 and spare One, the KPN's
Channel Up each learned off its own remote", run `reads/20261203T143534Z-ir-test-the-600-665-700-and-spare-one-the-kpn-s-channel-up-each-learned-off-its-own-remote.json`, steps 5 and 6 and its step at the box.

| step | heard |
|---|---|
| Devices, KPN, Channel Up three times, at the Flirc | three presses of first frames of 35 flashes and pauses, within 18, 75 and 21 microseconds of the box's own remote's first frame, each with three repeats |
| Channel Down | the KPN definition's ChannelDown, named by the monitor, verdict held |
| at the KPN box, Channel Up | the box went up a channel, as reported at the bench |

**Settled**: a code the 700 learned, built into a device through the toolkit and written to it, is sent with the original
remote's shape and the KPN box obeys it. Before this write the key sent a 38 kHz code the box ignores, so the channel
change is the learned code's. The unit holds this configuration.

## The learn as MyHarmony drives it, the KPN's Channel Up, 4 December 2026

The bench test `packages/bench/irtests/done/every-remote-learns-channel-up.json`, "Every learning remote learning the
KPN's Channel Up, the learn as MyHarmony drives it", one learn step per learning unit, the KPN box's own remote
held close each time, after the learn session was brought in line with Logitech's client: its waits, the stop and
the close after a wait that runs out, a cancel moving on to the rest, and the file and Touch readers taking the
first report's own sequence. Record `reads/20261204T084649Z-ir-test-every-learning-remote-learning-the-kpn-s-channel-up-the-learn-as-myharmony-drives-it.json`.

**The 700 kept a code at its seventh and eighth learn of eight**, all on firmware 2.8, skin 66, each in the lab's
`reads/` as `<stamp>-h700-learn-run.json` with its session files and journal:

| learn | sessions | what came of it |
|---|---|---|
| `20261204T085510Z` | 8 | press 1 captured; sessions 2 to 7 refused; session 8 stopped, nothing heard |
| `20261204T085605Z` | 6 | sessions 1 to 5 refused; session 6 stopped, nothing heard |
| `20261204T085958Z` | 8 | all eight refused, the learn ending with no two presses that agree |
| `20261204T090047Z` | 4 | sessions 1 to 3 refused; session 4 stopped, nothing heard |
| `20261204T090105Z` | 3 | sessions 1 and 2 refused; session 3 stopped, nothing heard |
| `20261204T090318Z` | 1 | no press; the session's stop answered 73162 ms after it opened, nothing heard |
| `20261204T090434Z` | 2 | the two agree, press 2 kept; the 700 covered and the room's LED lighting off, per the person |
| `20261204T090455Z` | 2 | the two agree, press 1 kept; all lights on and the 700 not covered, per the person |

The first two are the bench test's 700 step. By the person, the 700 was then restarted and the bench test started again,
`reads/20261204T085942Z-ir-test-every-learning-remote-learning-the-kpn-s-channel-up-the-learn-as-myharmony-drives-it.json`,
whose 700 step holds the next three; the last three are filed by no step of either record.

* **Every refused session, 24 of them, for one reason**: "the first flash counted 1 edges after its first, fewer than
  the three a carrier is measured over". Each opened on a value twice and then 1: (60, 60, 1) in 23, and (17, 17, 1)
  in session 5 of the first learn. `reference/architectures/harmony-600-650-700/usb.md` says a flash of a single edge
  gives a fixed value twice and then 1, and that a flash ends when no edge has come for 60 microseconds where the
  byte it reads gives that; the 17 is not explained by it.
* **The one press captured among them**, the first learn's press 1, has a whole first frame that agrees with the 650's
  kept capture within 12 microseconds, at 56106 Hz, and two later frames that last as long, 14703 and 14699
  microseconds against the first's 14700, but hold 69 and 66 flashes where the first holds 18, 103 of them 0
  microseconds long.
* **The two that kept a code** agree with the 650's kept capture of the same key,
  `reads/20261201T122219Z-h650-learn-run.json`, by `capturesAgree`: 090455Z's press 1, 103 flashes and pauses at
  56291 Hz, within 6 microseconds; 090434Z's press 2, 103 at 57377 Hz, within 58, its first flash 250 microseconds
  where its press 1's was 308 and counted 15 edges after its first where press 1's counted 18, which gives the higher
  carrier, 1.9% over press 1's and inside the 2% the comparison allows.

**Not known**: what broke these sessions, and what ended it. Both the covered learn and the uncovered one after it kept
a code, so neither the cover nor the light is shown to matter. In nine of the refused sessions the first learn report
came before the page said Press now, but so it did in three captured sessions of learns that agreed, 090455Z's press 2
among them and one each on the 350 and the spare One, so a report before Press now is no sign of light the remote
heard alone. A learn writes no configuration, so the unit holds the one it held. Held by `packages/bench/test/learning/myharmony-learns-runs.test.ts`.


## Three commands tuned and the Plasma's input sent again, 5 December 2026

The test setup with the KPN box's Info at `copies: 3`, the Denon's Volume Up at `heldDelayMs: 600` and `heldPaceMs: 200`,
Kodi's Play at `holdMs: 1000`, and the Plasma's input sent on every start, the lab's `work/tuned-bench/h700-tuned.json`,
synced through the adoption record with `--fast`. The document is the one before with those four alone, and the build
differs from the build before in three infrared records and the Plasma's input state. Bench test
`packages/bench/irtests/done/700-tuned-and-always-send.json`, its keys in device mode for the tuned commands, run
`reads/20261205T135520Z-ir-test-harmony-700-three-commands-tuned-and-the-plasma-s-input-sent-again.json`, every frame in the monitor's log `reads/20261204T1218Z-ir-monitor.jsonl`.

| command | the build | heard |
|---|---|---|
| Info at a count of 3 | the frame and three repeat frames, where the build before stores the frame and one | four frames, 106.8, 214.7 and 323.5 ms after the first |
| the Denon's Volume Up held | a first block of 600 ms and a held block of 200, where the build before waits 398.4 and paces 132.8 | the first repeat 596.9 ms after the press, then every 198.9 ms by the receiver, 199.9 by the host |
| Kodi's Play held a second on one press | ten frames, the fewest that last the second; nine would be 970.8 ms | ten frames, the tenth 971.5 ms after the first |
| Watch a Movie pressed again while Film kijken runs | the Plasma's HDMI 2 sent again, then the Denon's Media Player | those two, once |

**Not as the walk of the build predicts**: at Watch a Movie from off this unit sent the Plasma's HDMI 2 before the Denon's
Media Player, where the walk is sure of the reverse; the 665 did the same and the 600, coming from Kodi kijken, sent
the reverse. The Plasma's input came 6163 ms after its own power on and the Denon's
5041 ms after its own. No cause is known; the test holds that step as a set and pins the
order in a test of its own. **Settled on this unit**: every tuned value as the document states it, and R95 met on the
700. The unit was written again afterwards, so it no longer holds this file. Held by
`packages/bench/test/harmony-600-650-700/tuned-commands-600-665-700-runs.test.ts`.

## A saved delay cleared over USB, 5 December 2026

A power on delay saved through the delay fixing menu of the tuned build the unit holds: Help held, Yes, the KPN box,
Change Delay, Power On Delay, "+" once, Done. The store read with `read-settings.ts`: power on slot 0, key `0x0004`,
20 tenths, nothing else saved. A first read before the save found no saved delays at all. Then
`write-settings.ts --unit h700 --table 'power on' --key 0x0004`, a dry run and the commit, behind
`HARMONY_SETTINGS_WRITE=1`: four records of `0xFF` appended for settings `0x00` to `0x03`, each answered
`f0 11 b3 01 01 01 00`, the store read back agreeing with the prediction on 2048 of 2048 bytes and the remote's lookup
answering `0xff 0xff 0xff 0xff`; a fresh read showed no saved delays. Store before and after and the journal:
`reads/20261205T1830Z-h700-settings-before.bin`, `-after.bin`, `-journal.txt`.

**Settled**: the clear, sent until now on the 600's build 0.2 alone, works on 2.8 as read. No configuration was written
between the save and the clear. The unit held the tuned configuration and no saved delay until the next section's writes.

## The tilt sensor off and on, the Remote Assistant and the glow time at 40, 6 December 2026

Two documents in the lab's `work/chapter9-bench/`, made from `work/tuned-bench/h700-tuned.json` with only `settings`
changed: `h700-chapter9-a.json`, the Remote Assistant on, the tilt sensor off, the glow time 40, and
`h700-chapter9-b.json`, the same with the tilt sensor on. Every read below is a memory read over USB,
`packages/usb/bin/read-ram.ts --product 0xc122`, a read only; the clock is 7 bytes from `0x900`, seconds first. Every
step off the cable was off the charger too. The firmware readings the runs tested, and every prediction read out of the
built files, are the folder's `README.md`.

1. **Document A synced through the adoption record** with `--fast`, the record current: 18 blocks, each read back as
   written, restarted. Journals `h700-chapter9-a.json.sync-2026-12-06T183925964Z.log` (dry run) and
   `...T184010804Z.log` (commit). The 700 answered on the cable after the restart this time.
2. **"Harmony 700, picked up with the tilt sensor off"**, `packages/bench/irtests/done/700-tilt-off.json`. `0x907`,
   variable 7, read straight after the restart: `01`. Off the cable and off the charger, laid flat, Exit; picked up
   twice with the screen dark: it stayed dark. On the cable: `0x907` = `00`, and `0x91A`, variable 26, = `00`, clock
   `33 29 13 05 00 0b 1a`.
3. **"Harmony 700, the Remote Assistant's variable after Turn off Assistant"**,
   `packages/bench/irtests/done/700-assistant-variable.json`. Off the cable, Listen to Music showed the Assistant
   screen; Turn off Assistant. On the cable: `0x91A` = `01`, clock `3a 2a 13 05 00 0b 1a`.
4. **"Harmony 700, the screen lit 40 seconds"**, `packages/bench/irtests/done/700-glow-40.json`, after All Off off the
   cable and off the charger, which showed no Assistant screen. After Exit, screen and keypad went dark together, which
   matched the prediction of about 40 s, timed by the person at the bench; no figure was written down. From dark, Help
   lit the screen and not the keypad; from dark, Exit lit both. On the cable: `0x91A` = `01`, clock
   `25 2d 13 05 00 0b 1a`.
5. **Document B synced** with `--fast`: 18 blocks read back, restarted. Journals
   `h700-chapter9-b.json.sync-2026-12-06T184753378Z.log` and `...T184838795Z.log`.
6. **"Harmony 700, picked up with the tilt sensor on"**, `packages/bench/irtests/done/700-tilt-on.json`. `0x907` =
   `01`. Off the cable and the charger, picked up with the screen dark, twice: screen and keypad lit both times. On the
   cable: `0x907` = `01`.

The infrared monitor ran throughout, `reads/20261204T1218Z-ir-monitor.jsonl`, the session's entries from
2026-12-06T18; the bench kept no run file per step for these tests. Read afterwards, around All Off in step 9 it holds nine frames
the monitor could not read at 18:46:46 to 18:46:48, then the Denon's power off at 18:46:48 and the Switch's power off at
18:46:50; no LG TV or KPN code is named there. Read again with the monitor's tail match, which names a frame
whose start the receiver ran together, none of the nine is named: the first has an NEC shape, which fits the LG TV, with
its header heard as six flashes and broken pauses in its middle; the next seven have the Panasonic shape, the nearest
code of the build the Plasma's, with short flashes and split pauses all through; the ninth is a Denon frame that lost
flashes in its middle. So the frames were damaged throughout, not only at their start, and what was sent there is not
settled; why the Switch, and perhaps the Plasma, was sent a power off, which the prediction did not name, is not looked
into.

**Settled on this unit**: on 2.8 the firmware arms the tilt switch at a start and the arm survives on the cable; with
the setting off the arm was used up, by the reading on the first edge, and the remote never woke on a pick up, and with
it on a pick up lit the screen and the keypad and re-armed it, every time. The Remote Assistant behaves as on the
Harmony 650: 0 before a start, 1 after Turn off Assistant, still 1 after All Off with no Assistant shown, the clock
running on between the reads. The glow time feeds the screen light timer of about 40 s, the lower index of the pair,
off the cable and off the charger, and the ten second arm was not taken. Help lighting the
screen and not the keypad, and Exit both, shows the second light of the configuration's lights is the keypad's
backlight, which the firmware reading had by elimination. **The unit holds document B's build**, the Assistant on, the
tilt sensor on, the glow time 40, its record current. Held by
`packages/bench/test/harmony-600-650-700/lights-tilt-assistant-600-700-runs.test.ts`, which holds the builds and the
journals; the reads and what was seen are in no file and are this section's alone.

## The battery reported by a sync, 7 December 2026

A dry run through the adoption record, `write-config.ts --document ../lab/work/chapter9-bench/h700-chapter9-b.json --adopted h700 --fast` without
`--commit`, the unit on the cable holding that document's build. It read the identity, the version, the battery and
the configuration's header and wrote nothing. **The battery answered 2661 mV, judged fine**: low at or below 2475 mV by
the curve the configuration holds, cut off below 2200 mV on 2.8; the read had answered 2682 twice before, where a multimeter on the cells out of the remote gave 2.55 V; no meter was put on them at this run. The journal is beside the document, the
lab's `h700_battery_dry_run_journal`, held by `packages/bench/test/harmony-600-650-700/battery-runs.test.ts`. Nothing changed on the remote.

## Safe mode by keys

Play held while the batteries went in put the unit into safe mode, and a restart with no key held brought it back
to its application, tried by hand on 8 December 2026 on all four bench units of this platform, the Harmony 600,
650, 665 and 700. OK held while the batteries went in, tried by hand after it on 8 December 2026, did the same on all four.


## Firmware installed from a file, 8 December 2026

The unit was taken from 2.8 to Logitech's 2.5 and back, so the install is shown by the version moving and by the
firmware read out of the processor, rather than by a version it already ran.

* **2.8 to 2.5**, by the bench's `packages/usb/bin/reinstall-firmware.ts` with the raw 2.5 image cut from the lab's
  firmware file and, as its backup, the staging region read just before. The 2.5 was staged and read back identical,
  the status byte set and the restart sent; the screen showed "Upgrading" and then "Upgrade successful", and the
  remote came back reporting 2.5 in its application.
* **2.5 to 2.8**, by `install-firmware.ts --file harmony-700-2.8-ae341df2.zip --commit`, `installFirmware`: the
  staging region read twice and kept in the lab before the erase, holding the 2.5 the first leg installed; the 2.8
  staged and read back identical; the screen showed "Upgrading", "Upgrade successful" and "USB Connected". The remote
  came back reporting 2.8, and **the firmware read back out of the processor was 2.8, 76672 bytes, the image
  installed byte for byte**, outcome `installed`.
* **The configuration after**, decision 18: a dry run through the record found the remote holding its configuration
  as the record says, the install having left it alone, and 10 bytes of the stamp differing in two blocks; the
  commit wrote those two blocks, read them back and restarted the remote, `written`.

**The unit holds 2.8 and document B's build, its record current**, as before the run. The 2.5 image is in the
staging region no longer: it holds the 2.8. Held by `packages/bench/test/harmony-600-650-700/install-700-runs.test.ts`;
the journals and the kept staging region are in the lab's `work/h700-install-run/`.

## A reset, 8 December 2026

`reset-remote.ts --unit h700 --firmware harmony-700-2.8-ae341df2.zip --commit`, after the install above: the 2.8
installed again and read back out of the processor byte for byte, the model's empty document written through the
record on the fast route and the remote restarted, and the settings store read, holding no saved delay, so nothing
was cleared. Outcome `reset`.

**It took three runs, and the first two are why `resetRemote` changed.** The first stopped after the install with
nothing written: the restart had put the remote on the bus at a new path, and the configuration step looked for the
old one, so the reset now finds the remote again by its product id. The second wrote the configuration and then
opened the store while the remote was still restarting, and the read timed out; the store is now opened once the
remote answers again, and a failure past the configuration no longer throws away the configuration's record. That
second run left the record saying a write had begun, and a rerun could not resume it, since every empty document
takes a new random id that is built into the configuration, todo.md 12.9.5. The unit was adopted again from what it
held, by the read only adoption, and the third run went through.

The screen showed the empty configuration afterwards, seen at the bench.

**The unit holds 2.8 and the empty configuration, its record current.** Held by
`packages/bench/test/harmony-600-650-700/install-700-runs.test.ts`; the journal is the lab's
`work/h700-install-run/reset-journal.txt`.

## The firmware dumped and a repair from safe mode, 8 December 2026

* **The dump**, `read-firmware.ts --label h700-dump-28`, read only: 76672 bytes, version 2.8 by its header and by the
  remote, the checksum verifying, filed as the lab's `work/h700-install-run/dump-28.bin`; the firmware file it would
  have kept is the supported `harmony-700-2.8-ae341df2.zip` already in the lab, so the dump is Logitech's 2.8.
* **The repair**, through the adoption record: the unit put in safe mode by hand, Play held while the batteries went
  in, listed by `make remotes` as Harmony Remote 4-2.3.0, the safe mode image's own version. A dry run of
  `reset-remote.ts --unit h700 --repair` read the staged copy as 2.8, verifying, the version the record says the remote
  ran, and held the remote to its record; the commit set the status byte 2 and restarted, the remote came back in its
  application on 2.8, **the firmware read back out of the processor 2.8, 76672 bytes, byte for byte**, and it was held
  to its record again: outcome `repaired`, configuration kept, nothing written to the configuration region and the
  record not replaced.

**The unit holds 2.8 and the empty configuration, its record current**, as before. Held by
`packages/bench/test/harmony-600-650-700/install-700-runs.test.ts`; the journal is the lab's
`work/h700-install-run/repair-journal.txt`.
