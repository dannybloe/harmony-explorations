# Harmony One test notes

#### A third prediction, for the second Harmony One

The One's internal dump rests on its own three checksums and nothing else, because arch 12 keeps no
copy of that memory in any package. A second Harmony One running the same firmware would supply what
the 600 had all along: an independent copy.

Written down before it is attached.

| Predicted | What it would settle |
|---|---|
| both pages byte identical to the spare's, **except** the identity block at `0xFF` `+0xF400`, the record at `+0xF640` and the four bytes at `+0xF580` | that the pages are firmware, not per unit state |
| its own three GUIDs from `concordance -i`, at `+0x00`, `+0x10`, `+0x20` | the identity block on a third unit |
| version block fields 8 and 9 both unchanged, `0x34` and `0x16` | that field 9 tracks the image and not the unit |

The first row is the one with teeth, because it predicts an exact set of exceptions. Anything
differing outside those three regions falsifies "this is the firmware" and means part of what was
read is per unit state that happens to look like code.

One thing it cannot settle: whether the serial field is genuinely unused. It is `0xEE` filled on the
spare One and on the 600, and the spare has never been programmed, so a programmed unit with a real
serial there would be informative and a third `0xEE` would make it look like a field nobody writes.

#### The second One, measured

| Predicted | Measured |
|---|---|
| both pages identical except three regions | `0xFE` identical over all 65534 bytes; `0xFF` differs in **39 bytes and nowhere else** |
| its three GUIDs at `+0x00`, `+0x10`, `+0x20` | all three, same offsets, same mixed endian order as the spare |
| fields 8 and 9 unchanged, `0x34` and `0x16` | the version block is identical to the spare's, byte for byte |

The 39 differing bytes are 32 inside the identity block, two at `+0xF582` and seven at `+0xF643`,
which is the predicted set of exceptions and nothing outside it. So **the internal pages are
firmware**, and section 23's caveat that the One's dump had no second copy to check against is
answered: it has one now, another physical remote.

Two things fell out of it.

**The serial field is one nobody writes.** It is `0xEE` filled on all three remotes now, including
both programmed ones, so the earlier reading that a blank meant "never programmed" was wrong: the
spare being unprogrammed had nothing to do with it. The GUIDs that do carry values are the second
and third.

**Their byte order tracks the architecture.** Both Harmony Ones store the second and third GUID in
mixed endian and the Harmony 600 stores them big endian, which one remote per architecture could not
have separated from a per unit quirk.
#### Every bench remote, checked against its own backups

The question this answered was whether there is enough on disk to restore these remotes if something
goes wrong. A directory listing cannot answer it, so each stored file was read back off the device it
came from and compared. All three units, read only:

| | user config | application firmware | safe mode region | internal pages |
|---|---|---|---|---|
| One, operational | 1672832 of 1672832 | 60050 of 60050 | 65536 of 65536 | both, complete |
| One, spare | 1232237 of 1232237 | 60050 of 60050 | 65536 of 65536 | both, complete |
| Harmony 600 | 738149 of 738149 | 70336, own checksum | the image at `0xFE` `+0x1000`, own checksum | both, complete |

No differences anywhere. The two Ones run bit for bit the same application firmware as the archived
3.4 package, and the same `0xFE` internal page as each other.

Three things this changes, none of them about bytes:

* **A backup nobody has compared against the device is an assumption.** These are not assumptions
  now. That is a different statement from "the files exist", which is all that could be said before.
* **The 600's recovery file was the wrong file**, see `archive/findings.md` section 23, and only a
  comparison against the device could have shown it.
* **Restoring is still untested.** The one write this project has performed, section 222, reproduced
  bytes that were already there and so never needed a restore, so every one of these
  backups is verified as a *copy* and unverified as a *restore*. (This said the flash write data path
  "does not exist", which section 175 read on 25 August 2026 and `packages/usb/src/writes.ts` now
  builds. What has never happened is the sending, and that is the half this bullet is about.) That gap is procedural rather than a gap in the data, and it is why the spare was the
  first write target when writing arrived, and why the units permitted since, the Harmony 525 and the
  Harmony 650, are ones a failed restore would not cost the everyday Harmony One.

**The Ones here are European units**: a Harmony One configuration read here carries skin 59, the Harmony
One EMEA, in base slot 1, section 131, as the Harmony 600's carries 73, and the remotes are Dutch units. This sat in the
configuration format's header records page until plan 009's step 4.1.

## Three runs on the spare of what a document states, 30 November 2026

Each a document built from the test setup, the lab's `work/fast-sync-one/one-test.json`, written through the adoption
record on the fast path and heard on the infrared monitor. A frame count is the first frame and the run file's
`repeats` after it.

**An activity's start and end running a sequence**, `work/sequence-step-one/one-sequence-step.json`, 8 blocks: TV
kijken given Radio (the KPN's 1, a pause of 2.0 seconds, the KPN's 2) at its start and Zero (the KPN's 0) at its end.
`packages/bench/irtests/done/one-sequence-step.json`, run
`reads/20261130T142328Z-ir-test-spare-harmony-one-an-activity-s-start-and-end-run-a-sequence.json`. TV kijken sent the
LG TV's PowerOn, the KPN's PowerToggle, the Denon's PowerOn, the KPN's 1, the Denon's InputCbl/Sat, the KPN's 2 and
the LG TV's InputHdmi1; Off sent the KPN's 0, the Denon's PowerOff, the LG TV's PowerOff and the KPN's PowerToggle. Each
of the sequences' codes once, the 1 before both inputs as on the Harmony 650; the KPN's 2 started 2368 ms after its 1
started, the Denon's input between them.

**Keys chosen, steps of their own, a repeat count and an activity switched off**, `work/combined-one/one-combined.json`,
15 blocks: TV kijken's Channel Up given the Denon's Mute and its Channel Down nothing; Film kijken's start given a pause
of 3.0 seconds and the Plasma's Aspect, its end the Plasma's Mute; the Plasma stating a repeat count of 5 where its
codes state 3; the KPN's own Volume Up given the Denon's VolumeUp; Muziek switched off.
`packages/bench/irtests/done/one-combined.json`, run
`reads/20261130T142851Z-ir-test-spare-harmony-one-keys-chosen-steps-at-a-start-and-an-end-a-repeat-count-and-an-activity-switched-off.json`.

| step | heard |
|---|---|
| TV kijken, Channel Up | the start; the Denon's Mute |
| Channel Down | nothing |
| Film kijken | the Plasma's PowerOn, the Kodi's PowerToggle, the Denon's InputMediaPlayer, the LG TV's PowerOff, the Plasma's InputHdmi2, and 3166 ms later the Plasma's Aspect, once |
| Off | the Plasma's Mute, once; the Denon's PowerOff, the Plasma's PowerOff, the KPN's PowerToggle, the Kodi's PowerToggle |
| Devices, Plasma, Menu | the Plasma's Menu, 5 frames |
| Devices, KPN, Volume Up | the Denon's VolumeUp; then the KPN's ChannelUp, the next step's key pressed early, as said at the bench |
| Channel Up | the KPN's ChannelUp |
| Activities | no Muziek in the list, as seen at the bench |

The Plasma's input, Aspect and Mute were 5 frames each as its Menu was, and its PowerOn and PowerOff 7.

**A device and an activity removed, and a power on delay stated**, `work/removals-one/one-removals.json`, 15 blocks:
the toolkit's `remove` of the Kodi and then of Plasma kijken, and the Plasma stating a power on delay of 9.0 seconds
where its definition gives 5.0. A first build, which also stated a delay between devices for the Denon, was refused:
the One's build does not read that member. `packages/bench/irtests/done/one-removals.json`, run
`reads/20261130T143549Z-ir-test-spare-harmony-one-a-device-and-an-activity-removed-and-a-power-on-delay-stated.json`.
Film kijken sent the Plasma's PowerOn, the Denon's PowerOn, the Denon's InputMediaPlayer and the Plasma's InputHdmi2,
no code of the Kodi; Play sent nothing; Off the Plasma's and the Denon's PowerOff; Muziek the Sony HT's PowerToggle and
its Function three times, and Off its PowerToggle. The lists under Devices and Activities showed no Kodi and no Plasma
kijken, as seen at the bench. The Plasma's input started 10097 ms after its PowerOn started, where the run before, with
5.0 seconds, had 6122 ms. The spare holds this configuration.

## The first learn on the spare, the KPN's Channel Up, 1 December 2026

The spare joined the learn units after its 3.4 build was read to run the 650's learn session with its data moved,
decision 61; the everyday One has no unit record and stays refused. The bench test
`packages/bench/irtests/done/one-learn-kpn-channel-up.json`, "Harmony One learning the KPN's Channel Up", one learn
step, the KPN box's own remote held close to the spare; run
`reads/20261201T162706Z-ir-test-harmony-one-learning-the-kpn-s-channel-up.json`, learn run
`reads/20261201T162709Z-one_spare-learn-run.json` with its two session files and journal. The unit was read as the
recorded spare, firmware 3.4, skin 54.

| session | heard | the capture |
|---|---|---|
| 1 | 72 learn reports | 56291 Hz, 137 flashes and pauses, four frames |
| 2 | 72 learn reports | 56291 Hz, 137 flashes and pauses, four frames |

The two presses agree and press 1 is kept. Against the 650's kept capture of the same key,
`reads/20261201T122219Z-h650-learn-run.json`, it agrees by `capturesAgree`: 137 flashes and pauses each, the first
frames within 2 microseconds, the same carrier.

## The memory maps of the Harmony Ones read here

Moved out of the Harmony One's memory map and the architecture folder's memory page when plan 009's step
3.2 put the One's memory into `reference/architectures/harmony-one/memory.md`, which states the layout
without saying whose remote it was read off.

**Which units.** The map was written from three Harmony Ones, all read only at the time: two programmed
and one unprogrammed spare. The spare has been written to since, from section 222 on, so "unprogrammed"
describes it as it was read and not as it is; the friend's Harmony One of decision 21 was not among the
three.

**The flash map, read end to end on the operational unit.** Asked whether the operational One's firmware
had ever been downloaded, the answer at that point was no: every read had gone to internal memory or to
the configuration at `0x040000`, and on this architecture the application runs from external NOR at
`0x020000`, an address `READ_FLASH` accepts and nobody had asked for. It reads:

| flash | contents | checked against |
|---|---|---|
| `0x000000` to `0x010000` | the safe mode region, a `GSPM` container at `0x002000` | that unit's own `--dump-safemode`, **65536 of 65536** |
| `0x010000` to `0x020000` | erased | |
| `0x020000` to `0x02EA92` | the application, 60050 bytes, 3.4 | the image decoded from the 3.4 `.hfw`, **60050 of 60050**, and its own header checksum |
| `0x02EA92` to `0x040000` | erased | |
| `0x040000` onward | the user configuration, 1672832 bytes | that unit's own `.EZHex`, **1672832 of 1672832** |

**One number in that table came from a mistake worth recording.** The safe mode comparison first reported
13586 differing bytes: `concordance --dump-safemode` starts at flash zero and the read started at
`0x002000`, so two windows 8192 bytes apart were laid on top of each other. Reading the same region as the
dump gives 65536 of 65536. A mismatch whose first difference is at offset zero should have suggested
alignment before corruption.

**The last two rows of the external table were found late**, section 88, and the reason is instructive:
`packages/usb` refused every address above `0x200000` on this architecture, because the Harmony 600's
bound had been applied to the One too. So the upper half of the flash had never been read, and the map
claimed it was erased. Both the stored firmware copy at `0x3D0000` and the `00 FF` block at `0x3F0000`
were read off both programmed remotes and are identical on them.

**The two configurations read here** occupy 1672832 and 1232237 bytes of the region, which is the ground
for the reference's statement that a configuration's length varies and only the region is fixed.

**What concordance returns on this architecture.** `concordance --dump-safemode` returns `0x000000` to
`0x010000`, all 64 KiB, mostly erased. So does `--dump-firmware`, which is why that option was useless
here: on this architecture it contains no code at all. `docs/concordance-notes.md` has why.

**The record at `0xFF` `+0xF640` on the spare** reads `09 00 20 11 02 18 e0 3c 00 67 01`, and seven of its
bytes, from `+0xF643`, differ on the other One, so it is per unit data of some kind; nothing identifies it.

**The battery scale.** The calibration words at `0xFF` `+0xF5C0` had been in the lab for a day, filed as
"unidentified" two rows above the note that the two remotes differ at `+0xF582`, before section 105 joined
the two facts up.

## What moved out of the model folder

Moved here when plan 009's step 3.1 cleaned `reference/remotes/harmony-one/`, which now states what a
Harmony One does without saying whose remote it was seen on. The archive sections named are where each
observation is argued.

### The units behind the reference's measurements

* **The spare Harmony One was the first remote this project wrote to**, section 222, and every write to a
  One since went to it. The everyday One is never written.
* **The calibration configuration** that names 32 keys against a scan, and decides the two arrow pairs, was
  compiled through an account this project controls, sections 133 and 398, [accounts.md](accounts.md).
* **The clock on screen**, `Sun 3:42` after a battery pull, was seen on the spare, section 242. On the
  everyday One, in its owner's account, it "runs badly wrong after a while" and has never been used, section
  111; its rate was deliberately not measured.
* **The everyday One's compile is the odd one out among the nineteen**: it has another Options menu and no
  Remote Assistant, so fifteen value maps where the others have sixteen, sections 405, 412 and 416.
* **The font set past the eighteenth**: a configuration carrying 31 sets showed its screens in sets 21 to 28
  on the spare, section 399.
* **The click**: a composed device page written without the click read as a touch that had not registered on
  the spare, and with it clicked once on every touch, section 404.
* **The configuration without the tour and the assistant** was written to the spare and seen to start on its
  ordinary screen, section 421.
* **The screen light raised to 60 seconds** stayed lit about 60 seconds on the spare, section 400.
* **Safe mode by holding Off while inserting the battery** was entered on a bench unit, announced in about
  five seconds, section 190.
* **Safe mode by holding Play, and by holding OK**, while inserting the battery, tried by hand on 8 December 2026 on
  the spare: each entered safe mode, and a restart with no key held brought the
  application back, as on the Harmony 600 family.

### Reads on the spare that the reference states without the unit

Moved here from the USB protocol pages when plan 009's step 4.2 rewrote them, and from the configuration
format pages in step 4.1.

* **The identity block's three values were matched against concordance**, section 22: `concordance -i`
  output filed in the lab for this exact unit months earlier names three GUIDs, and all three appear in
  the block, in that order, at `+0x00`, `+0x10` and `+0x20`. The first is the serial field, `0xEE` filled,
  which concordance also reports as all E's.
* **The odd count rail was narrowed on the spare**, section 93: internal reads of 64 and 124 bytes were
  repeated there and returned, before section 94 explained that the count's parity is the hazard.
* **A connected One was found running**, section 111: on the spare, its display light band, saved state
  and cached level agree with each other through its own base slot 15 and its clock ticks. The special
  function registers answered on the same unit, `UCON` `0x08`, `PORTA` `0x29`, `PORTC` `0xB8`, `LATC`
  `0x37`, `T1CON` `0x1F`, with `TMR1H:TMR1L` advancing between reads; `UCON` is the positive control.
* **Its log region reads full**, section 111: the top sixteen bytes of flash, `0x3FFFF0`, are the end of
  the `00 FF` pattern block at `0x3F0000`, the same on both programmed Ones, so the boot scan recovers the
  cursor at the region's limit and the append refuses.
* **The first write**, section 222: one block of the spare's own configuration erased and written back
  unchanged, on 30 August 2026, the first flash write this project made to any remote.
* **The first write that changed a remote showed nothing**, section 236: a television's power on delay
  raised from 5.0 to 10.0 seconds on the spare, verified byte for byte, and no pause seen when the
  activity started, because a delay holds back that device's next command and the activity sent it one.
* **The first container the codec emitted was written there**, section 237: one device's power on delay,
  six seconds to ten, a two block write since the trailer checksum sits 1.3 MiB from the operand, read
  back byte identical.
* **The full write sequence**, section 247: the cache drop sent as the first step of a two block write
  and the restart at the end; the remote left the bus, came back running its application and did not
  ask to be synced, where every earlier write had left it asking until its battery came out.
* **The control**, section 248: the same container written again with the drop and without the restart
  also left the ordinary screen, so the drop is what closed the symptom.
* **A device added**, section 242: 25 blocks written on 3 September 2026, after which the television
  answered the new device.
* **Neither command**, section 250: a two block write with the drop and the restart both withheld left the
  verdict byte, the re-check flag and all three cached descriptors byte for byte as they were, and the
  ordinary screen once the cable was out, which refuted section 248's reading of what the drop is for.
* **The drop alone**, section 251: the drop with no erase and no write, then the cable out and back in. The
  verdict came back on its own and the remote's clock showed it had never restarted, so the re-check runs
  on the cable's removal and the restart seen after a write is the write's.
* **Moved here from `CLAUDE.md` by plan 009 step 6.1**, which keeps one line per unit there: this list and
  the bullets above are the spare's write history.
* **The bare send**, section 278: three writes, the composed activity's send without its `0x7C` went out
  on a key press and not when the start's transition ran it; with the pair the television came on.
* **The variable painted over**, section 276: a device composed with base slot 13's `count` raised alone
  appeared on the activity menu, beeped when pressed and started nothing; a read only look at the connected
  spare found the `0xFE` run beginning at exactly the byte `narrow + 2 * wide` predicts, the activity's own
  variable the first casualty. That is what `assertStateTableConsistent` answers.
* **The 25 step sequence that hung a One**, 23 August 2026: three hangs out of three under heavy tapping of
  the touch panel, the battery out each time, against five gentle or untouched runs that completed. It was
  deliberately not written up as a finding; the run table and the notes sit in the lab beside the
  configuration, `../lab/reads/20260823T1408Z-onres-sequence-NOTES.md`, so a missing section does not mean
  it is unread. The queue depth behind the rail is section 238.
* **The nine device lists carried the old page total**, section 293: the seventh device composed in
  section 241 gave every device list a third page and the headers still drew `2`; the configuration
  written in section 293 restated all nine.

### The empty configuration and the setup on it

Runs of `todo-compile-one.md` chapters 7 and 8 whose record is that file and the lab's reads rather than
an archive section:

* **The empty configuration**, 7.2: `empty-one.bin`, 486460 bytes, written as eight erase blocks and read
  back byte for byte. It started on My Activities with no activity, the clock ran, the device list opened
  empty, and All Off with no activity redrew My Activities once and stayed there.
* **The test setup composed onto it**, 8.2, `packages/bench/irtests/done/one-setup-on-empty.json`: every
  one of the 16 codes heard was the file's own and nothing else was sent, the Denon and the LG went to the
  inputs asked for, the television and the Denon switched on with no wait before their power codes, and a
  device page's clock updated. The KPN box on the bench answered none of the catalogue's KPN TV6000COK
  codes, which is the setup's choice of model and not the codec's. Findings section 435.
* **The charging screen** was seen on the spare during 7.1.2's work, the gauge at one level only and the
  cross not shown.

### The first command dropped after idling

Observed twice on 6 August 2026, both times on a Harmony One, both times the first command after the device
was opened:

| Command | Symptom | Immediately afterwards |
|---|---|---|
| `READ_FLASH`, 256 bytes at `0x040000` | `flash read returned 0 of 256 bytes` | the same test passed, and a 60050 byte firmware read passed in the same run |
| `GET_VERSION` | `no reply to command 0x10 within 3 polls of 2000 ms` | a rerun read the whole 1232237 byte config without a hiccup |

The Harmony 600 has not done it, on either occasion, including runs where its first command came before the
One's. Section 155 then caught a third occurrence on the spare with the clock read straight after, which
settled what the two above could not: no restart in between, nothing unplugged, no command sent before, so
idleness is what the cases share. The reference states that; the open question left is why idleness does it.

Where the cause now lives, read in the firmware, is `reference/usb-protocol/transport.md`, "The first report after the USB layer starts".

The workaround is one retry of the **first** command only, and only on silence, in `packages/remote`
(`firstCommand` in `packages/remote/src/read.ts`). Everything after the first command stays strict. The same
rule, with the same two message shapes, is in `packages/usb/test/transport/hardware.test.ts`. Both comments name idleness
as what the cases share, after section 155, and point here.

### Stranding

A Harmony One occasionally strands after sitting idle on USB, which a battery pull clears, `CLAUDE.md`.
Section 155 is the occurrence that was measured, and it was cleared by a retry alone, without a battery pull;
whether every stranding is that same dropped first command is not settled.

The history, moved here from the `probe-remote` skill by plan 009's step 6.2:

* **Two strandings needed a battery pull**, both on the spare, which by then had been synced by Logitech's
  software, hung deliberately more than a dozen times and had its batteries pulled repeatedly. It is the
  only remote it has happened to, and on that reading the question was **parked** on 10 August 2026: what
  reopens it is another occurrence, nothing else.
* **Three leads were followed and all three are dead.** The disconnect on its own: three control rounds of
  one plain 32 byte read and the cable out each left the spare out of USB mode on its normal display,
  section 99. The hang's corruption of data memory: refuted by mechanism, since a hang ends in a genuine
  device reset that reinitialises data memory and resets the clock, section 100. The charger to USB
  transition: it behaved like every other round, the same day.
* **Untested, and not leads until something suggests a mechanism**: both strandings came in sessions that
  sent dozens of commands where each control round sent one, and both followed hours of continuous bench
  work rather than a remote picked up cold.
* **Neither earlier occurrence recorded** how many commands the session had sent or whether the screen still
  said USB mode before anything was unplugged. Section 155's milder case recorded both: zero commands, and
  "USB Connected" on the screen after about forty minutes idle following a sync, which is why idleness
  rather than traffic is what the cases share.
* **The instruments**: `packages/usb/bin/session-end-control.ts [--from-charger]`, whose charger mode refuses to start with
  the remote already on USB because its first wait is the measurement; `packages/usb/bin/idle-flags-after-hang.ts`, kept for
  its baseline leg and for demonstrating the reset, behind `HARMONY_ODD_READ_EXPERIMENT=1`; and
  `packages/usb/bin/end-session-experiment.ts`, gated by `assertSessionEndAllowed` and deliberately never run, because the
  controls made it unnecessary.

### The spare listed by the libraries

On 20 November 2026 the spare was plugged in and listed by the libraries' own listing, `listHarmony`, which opens
nothing and sends nothing. It was on the list of remotes the libraries open, with product id `0xC121` and release
word `0x1054`; `skinId` read that as skin 54 and the answer about that skin named it a Harmony One. Which of the two
Ones it is, the listing does not say: that is read off the unit, below.
`packages/remote/test/write/sync-adopted.test.ts` walks the same values.

### Telling the two Ones apart

The two Harmony Ones on the bench enumerate identically, so the write rails compare the identity block read
off the remote with the lab's record of the spare, `assertUnitIsPermitted`, section 226. The record is
`units/one_spare.txt` in the lab and never in this repository.

### Images in the lab

Never in this repository. Checksums are in `docs/checksums.md`: Logitech's 3.4 package,
`harmony_one_firmware_3_4.hfw` from the repair site, its decoded region, the application cut from it, the
safe mode configuration, and the internal `0xFE` page, read off two units and byte identical, so any One on
3.4 reproduces it.

### Four keys chosen in a document

**A document written to the spare by the sync.** A document, the bench test setup opened through the recipe
toolkit and given four key choices, went to the spare through `syncDocument`, by `write-config.ts --document`,
a dry run first and then the write. The spare held a build of the same setup with no key chosen, read into
the lab first as the compare base, `one_spare_sync_base`. A first try at that read stopped with no reply to
its first command, the symptom of "The first command dropped after idling" above; it was seen in the session
and no file records it, and the read filed is the second try. The sync built the configuration, wrote the
three blocks that differed, `0x40000`, `0x70000` and `0x110000`, read the whole configuration back identical
and restarted the remote; its journal reports no read retried. The region read after it,
`one_spare_sync_written`, differs from the base in 22 bytes, and is the document's build at the journal's
moment byte for byte.

**The run**, `packages/bench/irtests/done/one-key-choices.json`, nine steps on the infrared monitor, the Flirc
on firmware 4.10.7. A first run was stopped after its first step, the activity's start, and started again;
the second is the one judged. In the activity TV kijken, Info sent the Denon's Info and Mute sent nothing; in
the LG TV's device mode, Volume Up sent the Denon's VolumeUp and Volume Down the LG TV's own; in the Denon's
device mode, Mute sent nothing; Volume Up sent the Denon's VolumeUp in the activity and in the Denon's device
mode, where nobody had chosen otherwise. The person at the bench reported that the Mute key sent no infrared
code. The monitor's log holds no line in either silent step. `packages/bench/test/harmony-one/one-key-choices-runs.test.ts` holds all of it, with the configuration
the spare held before as its control.

**Two of the bench's verdicts in that run say "heard 0 of 1", both in the activity's start, and both are the
test definition's.** It expected the Denon's PowerOn by name, and the bench's book has no command name for
that code under the device name Denon; and it expected the LG TV's input before the Denon's, where the remote
sent the Denon's fourth, where the configuration's start lists it, and the LG TV's fifth, 10441 ms after the
LG TV's power code. The definition is kept as it ran. The configuration's start lists four sends more, for
the four devices the activity does not use, and none was heard; no cause was looked for.

Off was left without an expectation and sent a power code of the LG TV, one of the Denon and one of the KPN
box, in that order.

### Infrared bench runs

`packages/bench/irtests/done/one-key-choices.json` is the run of the section above.

`packages/bench/irtests/done/one-spare-activities.json` records what four activities and Off send on the spare
One, with no prediction attached. The others in the same folder carry one: `one-1-3-composed-setup.json`,
the test setup composed onto Logitech's compile, section 403, whose run heard the Denon's and the LG's
inputs as other commands, the Denon's CBL/SAT as Mode Pure, which section 436 traced to the composed file; `one-1-3b-row-click.json`, the click on
composed screen rows, section 404; and `one-setup-on-empty.json`, the 8.2 run above.

### A held volume key of the everyday One beside the receiver's own remote

On 15 November 2026 the infrared monitor heard Volume Up of a Denon receiver held about three seconds, twice from
the everyday One, off the cable and never written, and once from the receiver's own remote, by the word of the
person pressing; the monitor's file is `reads/20261115T1138Z-ir-monitor.jsonl` in the lab. The receiver was in
another room and heard none of it.

| held | codes | one code | pause between codes | from the first code to the last |
|---|---|---|---|---|
| the everyday One, first | 20 | 57.7 ms | 73 or 74 ms | 2.53 s |
| the everyday One, second | 24 | 57.7 ms | 73 or 74 ms | 3.06 s |
| the receiver's own remote | 28 | 58.9 ms | 75 or 76 ms | 3.65 s |

All 72 codes carry one bit pattern, and the monitor matched each to the Denon's Volume Up of `one_config`. The
One's stream is even from its first code: nothing in the pauses marks where the three codes of a press end and the
repeating begins. The configuration states that record as a first block of 448.4 ms and a held block of 132.8 ms,
three sends to a press. So the One sends what the receiver's own remote sends, about two percent faster.

**What this does not settle**: what the receiver does with either stream, since it was not listening. The
complaint that prompted the measurement, a held volume key that starts late and then runs too fast, is about the
receiver's answer, and whether its own remote gets the same answer was not observed.

### Short presses of the everyday One's channel keys beside the set top box's own remote

The same day, same monitor, `reads/20261115T1233Z-ir-monitor.jsonl` in the lab, the everyday One off the cable; which
key was pressed on which remote is the word of the person pressing. No set top box was listening.

| pressed | presses heard | codes to a press | what else |
|---|---|---|---|
| the everyday One, Channel Down, short, and two long | 22 groups | 4: one opening code and three in the repeat form, 85 or 86 ms apart | 4 of the short ones were followed by a second whole group, opening code included, 283 or 284 ms after the first ended; one long press by such a group 328 ms after it |
| the everyday One, Channel Up, short | 10 groups | 4, the same | no second group; the pauses between presses ran from 532 to 916 ms |
| the set top box's own remote, short | 10 groups | 2: one opening code and one in the repeat form, 86 ms apart | none |

| the everyday One, thirty short presses of one channel key, then thirty of the other | 60 groups, two opening codes, 30 and 30 | 4, the same | no second group; the shortest pause between two presses was 507 ms |

A held key on the One sends the repeat form on and on with no second opening code, so a second group is not a key
held a little long. **What this does not settle**: why the One sent a second group five times in the first run and
never in the sixty presses of the last, which were pressed one at a time; a second press arriving while the first
group was still going out, sent after a fixed wait, would look the same as a key that registers twice, and nothing
here tells them apart. Nor whether the box counts the One's four codes as one press or as more, since it was not
listening.

### The spare adopted and written through its record

On 19 November 2026, the first write through the adoption door of decision 47, on the spare Harmony One. Its identity
was read first and matched the lab's `units/one_spare.txt`.

| step | outcome |
|---|---|
| adoption, `adopt-remote.ts --unit one_spare` | the whole configuration region read twice and identical; the record kept in the lab as `adopted/one_spare.json` |
| dry run of the test setup, `write-config.ts --document one-test.json --adopted one_spare` | a configuration of 913333 bytes with our record in it; 12 blocks to write, every block compared with the record's copy first and matching |
| the committed sync | **stopped by the session, not by the remote**, in the third of twelve blocks: the write had been started inside a monitor whose output filter let every chunk through, and the monitor was stopped for its output rate, taking the write with it |
| a dry run after the stop | recognised all three touched blocks as an interrupted write of the same file, at the stopped run's moment |
| the committed rerun | built at a new moment, because the bench script took the dry run's journal as the last run, and was **refused before any erase**, the remote differing from the record at `0x40004`. The script now takes only journals of runs that erased |
| the rerun at the stopped run's moment | all twelve blocks written, the whole configuration read back byte for byte, the remote restarted; the record returned by the sync kept in place of the first, the first beside it |
| on the remote | it started normally and showed the test setup's activities, by eye |
| the configuration read back | byte for byte the file built; our record in it reads back as the document the sync used, as `recipe.open` gives it, with the ids it adds |
| a second dry run through the returned record | the region matches the returned record byte for byte; a sync at a new moment would change 6 bytes in 3 blocks |
| a second committed sync through the returned record | at a new moment, 3 blocks written, the whole configuration read back byte for byte, the remote restarted, and the record it returned kept in place of the one before; it started normally and showed the test setup's activities, by eye |

Two lessons for the bench, both about the session and not about the remote: a write is never run under a watcher that
can stop it, and a dry run between a stopped write and its rerun must not change which moment the rerun builds at.

### A device and an activity removed through the toolkit

On 20 November 2026, on the spare, through its adoption record. The document was the test setup it held, with the
device Switch and then the activity Plasma kijken removed by the toolkit's `remove`: the removal took the Switch out
of Kodi kijken and marked that activity as needing attention, and the check listed nothing. The document and its
journals are the lab's `work/removal-one/`.

| step | outcome |
|---|---|
| dry run, `write-config.ts --document one-removed.json --adopted one_spare` | a configuration of 906468 bytes; 14 blocks to write, every one matching the record's copy first |
| the committed sync | all 14 blocks written, the whole configuration read back byte for byte, the remote restarted, and the record it returned kept in place of the one before |
| on the remote, by eye | the activity list without Plasma kijken, Kodi kijken alone on its second page; the device list without the Switch |
| the bench run, `irtests/done/one-removal.json` | 6 of 6 expectations held: Kodi kijken from everything off sent the LG's power on, Kodi's power and the LG to HDMI 3, three codes and none of the Switch, where the setup before also sent the Switch's power and input; volume up sent the LG's; Off sent the LG's power off and Kodi's power |

The run is the lab's `reads/20261120T155933Z-ir-test-spare-harmony-one-a-device-and-an-activity-removed-through-the-toolkit.json`.
`packages/config/test/recipe/toolkitremovalbuilds.test.ts` makes the same two removals and holds what the build then
holds. **Not shown**: the keys of Kodi kijken beyond volume, and the other three activities, which were not started.

### A configuration of Logitech's taken over, built by us and heard, 27 November 2026

A Harmony One configuration as Logitech's software compiled it, `one_config` (the Denon, the PS3, the television, Kodi
and the KPN box, eight activities), taken over as a document with nothing chosen, every device kept on the codes the
remote stored, `beginTakeover` and `finishTakeover`; the document is the lab's `work/takeover-one/one-takeover.json`,
built by us and synced to the spare through its adoption record:

    node packages/remote/bin/write-config.ts --document ../lab/work/takeover-one/one-takeover.json --adopted one_spare
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --document ../lab/work/takeover-one/one-takeover.json --adopted one_spare --commit

| step | outcome |
|---|---|
| dry run | a configuration of 881757 bytes for skin 54; 14 blocks to write, each read off the remote first and equal to the record's copy |
| the committed sync | the cache drop, the 14 blocks erased, written and read back, one read asked for again after a chunk out of sequence; the whole configuration read back identical; the restart sent |
| TV kijken, then Volume Up, Channel Up, Info | the KPN box's and the television's power on, the Denon's power, the television's HDMI 2 and the Denon's CBL/SAT; then the Denon's volume and two codes of the KPN box |
| the Denon's device mode, Volume Up, Info | the Denon's volume and the Denon's Info |
| PlayStation 3, Kodi kijken, Bluetooth, LG WebOS, HDMI Extra, Chromecast, Heos/Spotify, each with Play, Volume Up, Off | each started with its devices' power and inputs, Play went to the activity's player, Volume Up to the Denon, and Off switched its devices off |

The infrared test `one-takeover`, run
`20261127T130445Z-ir-test-spare-harmony-one-a-configuration-of-logitech-s-taken-over.json` in the lab's `reads/`,
judged 61 of 61, every send predicted from the built file, `packages/bench/test/takeover/takeoverone.test.ts`. The
monitor names several of the KPN box's and the PS3's codes by device alone. The spare kept this configuration until
the subscreens run below.

### Subscreens and an activity's own icon, 28 November 2026

The One's test setup with subscreens and an icon, the lab's `work/subscreens-one-spare/one-subscreens-icon.json`: the
Denon's own screen Mute, Inputs and Sound, Inputs holding six inputs and Tuner, a subscreen inside it holding the tuner
input, Sound three sound modes, TV kijken's screen given Extra with the Denon's movie mode, and Muziek, a music
activity, given the icon `gamepad-variant`. Synced through the adoption record: 956136 bytes, 15 blocks written, read
back identical with two reads asked for again, restarted. The build and the three journals are beside the document. The
bench test `packages/bench/irtests/done/one-subscreens-icon.json`, run
`reads/20261128T180440Z-ir-test-harmony-one-subscreens-and-an-activity-s-own-icon.json`:

| step | seen and heard |
|---|---|
| Off | nothing, the remote having nothing on after its restart |
| Devices, Denon, Inputs | the Inputs subscreen, titled Inputs, "Denon" on the left key below the screen, nothing sent |
| InputCbl/Sat | the Denon's CBL/SAT, once |
| page right, Tuner, InputTuner | Inputs' second page and the Tuner subscreen inside it, "Inputs" on the left key; the Denon's tuner input, once |
| the left key twice | back to Inputs and to the Denon's screen, nothing sent |
| Sound, ModeStereo, the left key | the Denon's stereo mode, once; back to the Denon's screen, nothing sent |
| Muziek, Off | the start, Kodi's and the Sony's power and the Sony's Function three times; Off, Kodi and the Sony |
| TV kijken, Extra, ModeMovie, the left key | the start; the Extra subscreen, "TV kijken" on the left key; the Denon's movie mode, once; back to TV kijken's screen, nothing sent |
| Off | the LG TV, the Denon and the KPN box |

Seen at the bench: the subscreens, each titled with its own name, the left key below the screen naming the screen
above, and the game controller on Muziek's row of the activity menu and on its start up screen, where the other
activities show their type's picture. `packages/bench/test/harmony-one/one-subscreens-icon-runs.test.ts` holds every
code against the build and the commands the document states on each subscreen, the word the left key draws against the
key the run pressed, and Muziek's pictures against the same document built with Muziek as a game. Exit and the other
hard keys were not pressed on a subscreen. The spare holds this configuration.


### A subscreen's way back marked with `<`, 29 November 2026

The setup of the section above built again with each subscreen's way back drawn `<` and the name of the screen above with
no space, "<Denon", for the room on the left key's line, the lab's `work/way-back-one-spare/one-way-back.json`. Synced
through the adoption record, the journals of the dry run and the committed sync beside the document. The bench test
`packages/bench/irtests/done/one-subscreen-way-back.json`, run
`reads/20261129T103137Z-ir-test-harmony-one-a-subscreen-s-way-back-marked-with.json`: every step looked right on the unit.
No test holds this run's codes against the build. The spare holds this configuration.

### Its settings set by the document, 29 November 2026

The setup with three settings stated, the lab's `work/settings-one-spare/one-settings.json`: screen sounds off, screen
sensitivity Very Low (level 1 of the five) and a clock of 24 hours. Synced through the adoption record, the journals beside
the document. The bench test `packages/bench/irtests/done/one-settings.json`, run
`reads/20261129T103802Z-ir-test-harmony-one-its-settings-set-by-the-document.json`: the sounds off, the sensitivity Very
Low and the 24 hour clock were seen on the screen.

The running remote was read with `packages/usb/bin/read-one-settings.ts`, read only, at three moments:

| moment | screen sounds | sensitivity level read |
|---|---|---|
| after the write | off | 1 |
| after the person changed both on the remote's own Options | on | 5 |
| after a battery pull | off | 1 |

So the configuration applies its settings at every start: what the person set on the remote did not survive the pull. And
with no level stated in the document, the panel came back at level 3 after a battery pull, so the One does not keep a
sensitivity by itself. Each read was taken once on this unit. The spare holds this configuration.

### The battery read, 29 November 2026

`packages/usb/bin/read-battery.ts` sent to the spare read 3951 mV where a multimeter on the same cell gave 3.99 V. A
measurement taken once, no cause stated for the 39 mV between them.

### A sync timed on the full and the fast path, 29 November 2026

The same syncs through the adoption record on both paths, like for like: `write-config.ts --document <document>
--adopted one_spare --commit`, with and without `--fast`. The documents are the repository's references `one-empty` and
`one-test`, copied into the lab's `work/fast-sync-one/`; each run's output is `timing-*.log` beside them, two warm up
runs first, and each sync's journal beside its document. The unit reported firmware 3.4 and flash id `1F:C8`.

| sync | full path | fast path |
|---|---|---|
| the empty setup | 222 s, 8 blocks, the neighbours read around each erase | 69 s, 8 blocks, no neighbour read |
| the test setup over the empty one | 252 s, 9 blocks | 79 s, 9 blocks |
| the same setup again, nothing to write | 54 s | 15 s |

A first try of the test setup on the fast path did not start: the remote was not back on the bus 30 seconds after the
restart the run before ended with, and the sync ended in identify with nothing written. The three runs of the last two
rows were taken on 30 November 2026, each waiting until the remote was listed again, `timing-6-test-fast.log`,
`timing-7-same-full.log` and `timing-8-same-fast.log`. So the spare holds the test setup. MyHarmony's own sync of this
unit is not timed.


## A learned code sent by the spare: the KPN's Channel Up as it learned it, 3 December 2026

The unit's removals setup, `work/removals-one/one-removals.json`, with one change made through the toolkit (`setDeviceCommand`): the KPN's
ChannelUp given `codeOfCapture` of the capture kept by its first learn, `reads/20261201T162709Z-one_spare-learn-run.json`, where the KPN definition's ChannelUp
is the Toshiba 32 bit code 20FF00FF at about 38 kHz. The lab's `work/learned-one/one-learned-channel-up.json`, built to 942713 bytes, written through the
adoption record with `write-config.ts --adopted`: a clean dry run, every block matching the record, then the commit,
14 blocks, the whole configuration read back identical, restarted. Device mode's Channel Up falls to the KPN's
ChannelUp by default.

Bench test `packages/bench/irtests/done/learned-channel-up-four.json`, "The 600, 665, 700 and spare One, the KPN's
Channel Up each learned off its own remote", run `reads/20261203T143534Z-ir-test-the-600-665-700-and-spare-one-the-kpn-s-channel-up-each-learned-off-its-own-remote.json`, steps 7 and 8 and its step at the box.

| step | heard |
|---|---|
| Devices, KPN, Channel Up three times, at the Flirc | three presses of first frames of 35 flashes and pauses, within 118, 18 and 18 microseconds of the box's own remote's first frame, each with three repeats |
| Channel Down | the KPN definition's ChannelDown, named by the monitor, verdict held |
| at the KPN box, Channel Up | the box went up a channel, as reported at the bench |

**Settled**: a code the spare learned, built into a device through the toolkit and written to it, is sent with the original
remote's shape and the KPN box obeys it. Before this write the key sent a 38 kHz code the box ignores, so the channel
change is the learned code's. The unit holds this configuration.

## The learn as MyHarmony drives it, the KPN's Channel Up, 4 December 2026

The bench test `packages/bench/irtests/done/every-remote-learns-channel-up.json`, "Every learning remote learning the
KPN's Channel Up, the learn as MyHarmony drives it", one learn step per learning unit, the KPN box's own remote
held close each time, after the learn session was brought in line with Logitech's client: its waits, the stop and
the close after a wait that runs out, a cancel moving on to the rest, and the file and Touch readers taking the
first report's own sequence. Record `reads/20261204T084649Z-ir-test-every-learning-remote-learning-the-kpn-s-channel-up-the-learn-as-myharmony-drives-it.json`.

The spare's learn, `reads/20261204T085824Z-one_spare-learn-run.json` with its two session files and journal, firmware
3.4, skin 54: two presses, 70 and 71 learn reports, 137 flashes and pauses in four frames at 56478 Hz each, agree, and
press 1 is kept. Against the 650's kept capture of the same key, `reads/20261201T122219Z-h650-learn-run.json`, it agrees
by `capturesAgree`, the first frames within 2 microseconds. Press 2's first report came before the page said Press now.
A learn writes no configuration, so the unit holds the one it held. Held by `packages/bench/test/learning/myharmony-learns-runs.test.ts`.

## The firmware read off the spare, 5 December 2026

`packages/remote/bin/read-firmware.ts --label one-spare`, through `readFirmware`: 60050 bytes from external flash at
`0x020000`, version 3.4 by its header and by the remote, checksum verified, in 2.0 s, filed as
`reads/20261205T1440Z-one-spare-firmware.bin` with its description. Byte for byte `firmware/derived/one-3.4-code-base0x20000.bin`.
All reads.

## Help in an activity, built by us, 5 December 2026

The test setup, `packages/config/test/references/one-test.json` copied to `work/help-one/one-test-help.json`, synced
through the adoption record with `--fast --activity-help`, 15 blocks, journal beside the document; before it the tuned
setup of the same session. Bench test `packages/bench/irtests/done/one-activity-help.json`, "Harmony One, Help in an
activity", run `reads/20261205T145229Z-ir-test-harmony-one-help-in-an-activity.json`. Each step's note is the screen at
the start of that step, so the result of the press before; Off at the end was pressed after the run had stopped.

| activity | heard and seen |
|---|---|
| TV kijken | Help: the LG's and the Denon's power on, the LG's HDMI 1 and the Denon's CBL/SAT, then "Did that fix the problem? If not...". No: "Is the KPN on?", nothing sent. No: the KPN's power once, "Now is the KPN on?". Yes: "Did that fix the problem?". No: the LG's power on, "Is the LG TV on?". Yes: the Denon's power, "Is the Denon on?". Yes: HDMI 1, "Is the LG set to HDMI 1?". Yes: CBL/SAT, "Is the Denon set to CBL/SAT?". Yes: TV kijken's own screen, nothing sent |
| Muziek | Help: nothing sent, every command of its start a toggle, "Did that fix the problem?". Yes: Muziek's screen |
| Film kijken | Help: the Plasma's power on, the Denon's power on, the Plasma's HDMI 2 and the Denon's Media Player, "Did that fix the problem?". No: "Is the Kodi on?", nothing sent. Help: Film kijken's screen, nothing sent |

Every help screen was titled with the activity's name, in orange, reported afterwards. The picture under each question
was not reported on. **Settled**: an activity's help built from a document runs on the spare One as predicted from the
build, question for question and code for code. **One step not as the walk predicts**: at the start of Muziek the walk, from the file's starting
values, predicts the Sony home theatre's Function key three times and the remote sent none; the rest of the start was as
walked, and the subscreens run on this unit did send the three. That fits the remote keeping its state values across a
write, which nothing read. Held by `packages/bench/test/harmony-one/one-activity-help-runs.test.ts`, which also builds the
document again to the bytes the sync wrote and holds each of the fourteen typed screen notes to the screen the walk is on.


## Three commands tuned and the Plasma's input sent again, 5 December 2026

The test setup with the KPN box's Info at `copies: 3`, the Denon's Volume Up at `heldDelayMs: 600` and `heldPaceMs: 200`,
the Denon's Mute at `holdMs: 1000`, and the Plasma's input sent on every start, the lab's `work/tuned-bench/one-tuned.json`,
synced through the adoption record with `--fast`. The build differs from the build before in three infrared records and
the Plasma's input state. Bench test `packages/bench/irtests/done/one-tuned-and-always-send.json`, run
`reads/20261205T144452Z-ir-test-harmony-one-three-commands-tuned-and-the-plasma-s-input-sent-again.json`, every frame in
the monitor's log `reads/20261204T1218Z-ir-monitor.jsonl`.

| command | the build | heard |
|---|---|---|
| Info at a count of 3 | the frame and three repeat frames | four frames, 107.9, 216.7 and 324.6 ms after the first |
| the Denon's Volume Up held | a first block of 600 ms and a held block of 200 | the first repeat 598 ms after the press, then every 199.1 ms by the receiver, 204 by the host; tapped, three frames either way |
| the Denon's Mute held a second on one press | eight frames, the fewest that last the second; seven would be 941.3 ms | eight frames, the eighth 933.5 ms after the first |
| Film kijken pressed again while it runs | the Plasma's HDMI 2 sent again, then the Denon's Media Player | those two |

**Settled on this unit**: every tuned value as the document states it, and R95 met on the One. It was written again
afterwards for the help run, so it no longer holds this file. Held by
`packages/bench/test/harmony-one/one-tuned-commands-runs.test.ts`.

## The battery reported by a sync, 7 December 2026

A dry run through the adoption record, `write-config.ts --document ../lab/work/help-one/one-test-help.json --adopted one_spare --fast` without
`--commit`, the spare on the cable holding that document's build. It read the identity, the version, the battery and
the configuration's header and wrote nothing. **The battery answered 3899 mV, judged fine**: low at or below 3674 mV by
the curve the configuration holds, cut off below 3400 mV on 3.4; the multimeter had shown 3.99 V before, when the read answered 3951; no meter was put on the cells at this run. The journal is beside the document, the
lab's `one_spare_battery_dry_run_journal`, held by `packages/bench/test/harmony-600-650-700/battery-runs.test.ts`. Nothing changed on the remote.

## Firmware 3.4 installed over the stored copy, 8 December 2026

The spare's application installed from Logitech's 3.4 package, `harmony-one-3.4-812350ea.zip`, through the route of
decision 62: `install-firmware.ts --unit one_spare --file harmony-one-3.4-812350ea.zip --commit`, from the application
on 3.4. The stored copy at external `0x3D0000` held a 3.4 that verifies; the run read that region twice, identical, and
kept it beside the journal, wrote the status byte 0, erased the region, wrote the 60050 bytes in 3150 byte transfers,
read them back identical, and set the status byte 2 and restarted. The remote came back in its application on 3.4, and
**the firmware read back out of the processor was 3.4, 60050 bytes, the image byte for byte**, outcome `installed`.
`check-record.ts --adopted one_spare` afterwards answered that the remote holds what its record says, so the
configuration came through the install untouched. The journal and the region as found are the lab's
`work/one-install-run/`, `one_spare_install_journal`.

## A repair from safe mode through the record, 8 December 2026

The spare put in safe mode by hand; `make remotes` listed it as Harmony Remote 4-3.4.0. A dry run of
`reset-remote.ts --unit one_spare --repair` read the copy the remote keeps as 3.4, the version its record says it ran,
and held the remote to its record, so the configuration was to be kept; the commit ran the same checks, set the status
byte 2 and restarted, and the remote came back in its application on 3.4, **the firmware read back out of the processor
3.4, 60050 bytes, byte for byte**, then found again and held to its record once more: outcome `repaired`, configuration
kept. Nothing was written to the configuration region and the record was not replaced. A first dry run before it got
no answer to its first command, the usual first report after a start, and a second answered. The journal and the
document named are the lab's `work/one-install-run/`, `one_spare_repair_journal`.

**Settled on this unit**: R70 and R71 on the Harmony One, held by
`packages/bench/test/harmony-one/one-install-runs.test.ts`. The spare holds the configuration it held before both runs.

## A reset through the record, 8 December 2026

`reset-remote.ts --unit one_spare --firmware harmony-one-3.4-812350ea.zip --commit`, from the application after its dry
run: the 3.4 written over the stored copy and read back identical, installed, **read back from external flash 3.4,
60050 bytes, byte for byte**, then the model's empty document written through the record, eight blocks. The One keeps
nothing a person sets outside its configuration, so there was no store to clear. Outcome `reset`; the screen showed the
empty configuration afterwards, seen at the bench. The journal is the lab's `work/one-install-run/reset-journal.txt`.

**The spare holds 3.4 and the empty configuration, its record current.** Held by
`packages/bench/test/harmony-one/one-install-runs.test.ts`.
