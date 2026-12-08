# Harmony 300 test notes

The bench Harmony 300: how it arrived, what was read off it and what it settled. What it showed about the
model is in `reference/remotes/harmony-300/` and about the family in
`reference/architectures/harmony-300-350/`; this file keeps what is one unit's, and the sources the
reference could not cite.

## The unit

**A second hand Harmony 300, on the bench since 27 August 2026**, sections 195 and 264. **It is the
European model, skin 79, with the European printing**: it reports 79 in its own `/sys/sysinfo` and its
configuration, and 78 in its `bcdDevice`. Its printing differs from the US Harmony 300's, which Logitech's
setup guide shows, in two places, as stated by the person holding it with a photograph of its upper half
shown at the bench: the colour keys run red, green, yellow, blue with no letters, as on the 350, where the US
printing runs yellow, blue, red, green lettered A to D; and the favourite block prints 1 left of TV Input and
3 right of it, and below them 2, Teletext with a teletext glyph, and 4, where the US printing has favourites 1
to 5. The drawing of this printing is `packages/silhouettes/src/models/h300eu.ts`, and every bench test and
note that names a key of this unit uses this printing. It is read as files through `openFileBasedRemote`. This said nothing had ever been written to it and that the
family was on no write list; decision 26 made it a permitted write target, written through the file write
rail as unit `h300`, and the section below says what was written.

## The two reads

Both were predicted in writing before they were taken, and each section scores its predictions:

| read | predictions | scored in |
|---|---|---|
| as it arrived | `docs/predictions/harmony-300.md` | section 264 |
| after four devices were programmed | `docs/predictions/harmony-300-programmed.md` | section 265 |

**As it arrived**, section 264: a configuration built in 2011 by its own timestamp, 41234 bytes, holding a
previous owner's two devices in groups 0 and 1 of four. Nobody here had programmed it, so the device count
was unknown before the read. This is the configuration whose empty raw slot 8 was first blamed on the
model and then, by the second read, on the fifteen year older compiler.

**Programmed**, section 265: the unit was added to a test account and given one device per device key
through Logitech's service, a KPN VIP1853 set top box on Cable/Sat, a Panasonic DVD-S35 on DVD, a
Panasonic TX-P42GT30E television on TV and a Sony SLV-N700 video recorder on VCR/Aux, with favourite
channels 1, 2, 3 and 666 for the set top box. 97474 bytes. The favourites were entered on this remote,
which a prediction had assumed otherwise because nothing was said about them; that is the lesson
section 265 records about asking what somebody did in Logitech's client.

The two reads are the lab fixtures `h300_config` and `h300_programmed_config`, registered in
`packages/lab/src/index.ts` and `tests/lab.py` outside every corpus wide population.

## What the unit settled that the reference states

* The group index is the device key, by identifying each group of the programmed read in Logitech's
  catalogue, section 265.
* Four infrared groups whatever the device count, the model's stated maximum, section 264.
* `bcdDevice` names the base skin and `/sys/sysinfo` the regional one, sections 195 and 264.
* The Watch TV shortcut, as described by the person who set it up: "not really an activity, more like a
  shortcut button to turn on multiple devices at once", section 265.
* **The face is the Harmony 350's moulding**, a statement made holding both units, which is why
  `packages/silhouettes/src/models/h300.ts` takes every shape from the 350's drawing. The setup guide's
  photograph suggests the pause half of the play key is a separate inset; the unit outranks the
  photograph.
* **The European printing**, above, which is why the model has two drawings, `h300.ts` for skin 78 and
  `h300eu.ts` for skin 79, and the reference's keys page describes both.
* **Every key raises the code of the 350 key in the same place**, 49 keys tied by pressing them, 2.2 below.

## Sources the reference could not cite

The reference's footnotes name an archive section, a test or a public address. These sources have none, so
the facts resting on them are marked not checked in the reference until one exists:

* **Logitech's Harmony 300 setup guide**, in the lab as `Docs/300 manual.pdf`; the printing on the keys is
  read off its cover photograph, PDF page 2, and its quotes about device keys, Watch TV and favourite
  channels are in the model's `behaviour.md` and `features.md`. No public copy of the English guide with
  those sentences was found.

Logitech's service's capability answer for a skin 79 entry, `UserAccountDirector/GetProductCapabilities2`,
asked on 7 October 2026 ([accounts.md](accounts.md)), was on this list until plan 009's step 3.4: sections
264 and 265 held only its device and favourite maxima and its activity capability, and now
`tests/logitech/test_product_capabilities.py` holds the whole answer and `tests/logitech/test_host_client.py` skin 78's
favourite maximum of 5.

## Adopted, and the first configuration built as a 300 synced through its record

On 19 November 2026, the door an application writes a user's own remote through, decision 47, on the bench 300 by
`adopt-remote.ts --unit h300` and `file-family-sync.ts --adopted h300`, through `syncDocument`. The unit held the
Harmony 350's final build, as the run of 2 November left it.

| step | outcome |
|---|---|
| adoption | the first try got no reply to its first request, as usual on this family; after a replug and a key, the configuration file read twice and identical, 124166 bytes as served; the record kept in the lab as `adopted/h300.json`, skin 79, firmware 1.4.0 |
| the document | the Harmony 350's test setup, the repository's reference, with its model set to the Harmony 300, skin 79, in the lab's `work/adoption-300/` |
| the first dry runs | refused in the build, each in turn: a television, then, with devices removed, a device on a long press, "the infrared table holds 4 groups, so there is no group 6". Both were the build holding a 300's document to what Logitech's service gives the model, which this unit had already run past; the build was changed in the same session to give a 300 what a 350 gets |
| the dry run after that | the check refused the setup's five favourite channels, the European 300's keypad having four favourite keys; the fifth channel taken out of the lab's copy. Then a configuration of 132068 bytes for skin 79 with our record in it, eight devices, and the remote holding the record's backup |
| the committed sync | the file written in 43 write commands, 132064 bytes read back identical less the end marker, the check answering `m`, the reboot sent; the record returned kept in place of the first, the first beside it |
| the configuration built | our record in it reads back as the document the sync used, as `recipe.open` gives it, checked on the built file |
| on the remote | asked for: a device key's short press, a long press, the four favourite keys and Watch TV, on the infrared monitor. The person at the bench: everything works, "I think"; nothing was recorded, and which of the four was tried is not written down |
| a dry run through the returned record | the first try got no reply to its first request; the second found the remote holding the record's written copy |

**This is the first configuration built as a Harmony 300 that a 300 has run**; the earlier runs on this unit were
the 350's builds.

### The recorded infrared run

`packages/bench/irtests/done/300-built-as-300.json`, fifteen steps and 31 expected codes, every expectation derived
from the built file, `packages/bench/test/harmony-300-350/builtas300.test.ts`, and committed before the run. The
batteries were taken out and put back before it, by the person at the bench; for how long is not recorded. A first
start was stopped in step 2, `reads/20261119T145847Z-ir-test-harmony-300-*.json`; the whole run is
`reads/20261119T145910Z-ir-test-harmony-300-the-test-setup-built-as-a-harmony-300.json`: 24 of 31 held, and every
code heard was one this file holds.

| steps | heard |
|---|---|
| 1, 3, 5, 7, the four short press devices | as predicted |
| 2 and 4, the long presses on TV and Cable/Sat | the Knoll's Timer from infrared group 4 and Kodi's Exit from group 5; in step 4 a first try sent the Plasma's codes, a short press, and the try after it held |
| 6 and 8, the long presses on DVD and VCR/Aux | the short press device's code last, the Denon's 1 (twice) and the KPN's Stop: not held in this run |
| 9 | the Plasma's PowerOn and then its PowerOff, the order the file seeds |
| 10, Watch TV | the LG TV's PowerOff, the Denon's power off (code 27) and the KPN's PowerToggle: the off sequence, complete |
| 11 and 12, the four favourite keys | the KPN's 1, 2 and 3, and its 6 three times about a third of a second apart |
| 13, Teletext | nothing |
| 14 | the KPN's Channel Up and 1 |
| 15, Watch TV | the LG TV's PowerOn, the Denon's power on (code 26), the KPN's PowerToggle and, two seconds later, the Denon's CBL/SAT input: the on sequence, complete |

**Steps 6 and 8 done again**, `irtests/done/300-built-as-300-long-presses.json`, the lab's
`reads/20261119T150504Z-ir-test-harmony-300-built-as-a-harmony-300-the-two-long-presses-again.json`: 4 of 4, the
Switch's Input1 from group 6 and the Sony HT's Stop from group 7. So all four long press devices, groups 4 to 7,
were heard from this build; why the two did not take in the whole run is not measured, hold times not being recorded.

**Watch TV ran in the other order**, off at step 10 and on at step 15, each sequence whole. The activity had been
started on this unit after the sync and before the batteries came out, so the remote held "Watch TV is on" through
that battery pull, while the Plasma's variable stood at off, which is both its seed and what an untouched variable
would hold. What this does not settle: whether a longer time without batteries reseeds the state; the seeder runs
only when its memory check fails, `reference/architectures/harmony-300-350/memory.md`.

## Not done

* No skin 78 Harmony 300 has been pressed, so the US printing's codes and what its colour keys send are
  not measured.
* Clear, Enter, TV Input, Live and the two arrows between Menu, Info, Exit and Guide have no code: the
  unit's own file binds nothing to them in either mode and they sent nothing in 2.2, and 2.1's file gave
  them Info's command, as it gave twelve codes besides Info's, so they all sent Info there. Teletext was
  heard once, in 2.1, and not pressed in 2.2.

This list said no infrared bench run existed for this unit until 1.4, below.
* The firmware version it runs: `/sys/sysinfo`'s version field was not recorded, and only the product
  string says 1.4.0.
* No other file on `INERT_PATHS` was read off it.

## Its own configuration written back, todo-compile-300 1.2 to 1.4

On 31 October 2026. The unit's identity was recorded as the lab's `units/h300.txt`, and every file on the
inert path list was read into `reads/20261031T1205Z-h300-backup/`, the configuration a second time into
`-second/`, identical: 97470 bytes, the programmed configuration of section 265 byte for byte less the end
marker, so the unit still held what Logitech's service had put on it. `/cfg/log` was 131072 bytes of `0xFF`,
as on the 350. The first two identity reads after plugging in got no reply and the third answered, one more
than the 350 has needed.

The write rail compares the skin in `/sys/sysinfo`, 79, and not the `bcdDevice`'s 78, so the dry run passed
unchanged. `write-file-config.ts --unit h300` then wrote `h300_programmed_config` back: verified by reading,
check answered `m`, restarted. Off the cable, `packages/bench/irtests/done/300-1-4-own-config.json` passed
every step, the run in the lab's `reads/20261031T121348Z-ir-test-harmony-300-its-own-configuration-written-back.json`:
the TV's Volume Up, Channel Up and 1, the KPN's codes 35 and 43, the DVD player's 1 with Volume Up still the
television's, and the recorder's Channel Up and 1. One unreadable fragment followed the KPN's digit by a
third of a second. The monitor names the 300's codes since `h300_programmed_config` joined its list.

## The first change, todo-compile-300 1.5

The television's power on delay, on 31 October 2026, with `packages/bench/irtests/done/300-1-5-delay-10s.json`
and `-5s.json`; the files are the lab's `work/300-delay/`. **On this configuration the delay that any key
reaches is the copy inside Watch TV's own list**: Watch TV toggles the KPN's power, waits 15 tenths,
toggles the television's power and waits 50 tenths, and only then selects the KPN's mode. The Power key
sends the television's toggle code alone, and the copy in the television's power state list is reached by
no key. `packages/config/bin/set-delay.ts` changed only that unreached copy, so `after.bin` was made with
both copies at 100 tenths instead. Since `todo-compile-350.md` 4.6 it changes both, and given `before.bin`,
group 0 and 100 tenths it writes `after.bin` byte for byte, `packages/config/test/families/harmony-300-350/filefamilydelays.test.ts`.

1. `after.bin` written on the second attempt, verified and restarted. The first run lost the TV key and
   Volume Up pressed during Watch TV, `reads/20261031T122346Z-...-10-s.json`. The second, with Volume Up
   pressed five times at once while the remote was still in the television's mode, heard the first Volume
   Up 11.545 s after the television's power code and the other four at about 0.55 s intervals after it,
   `reads/20261031T123224Z-...-10-s.json`. The lights stayed on for about ten seconds.
2. `before.bin` written back on the second attempt, verified and restarted; the same steps, starting in the
   television's mode, heard the first Volume Up 6.543 s after the power code,
   `reads/20261031T124638Z-...-5-s.json`.

The two gaps differ by 5.002 s where the delay changed by 50 tenths, so a unit is a tenth here as on the
350. Both carry the same 1.5 s more than the delay, which is the length of the KPN's wait before the
television's toggle; that the two add is what the numbers show, and why is not traced. Keys pressed while
Watch TV runs are taken in the mode the remote is in at the press and sent once it has finished; the TV key
pressed then was lost. Watch TV ends in the KPN's mode, which binds no Volume Up, as was confirmed at the
bench. The remote holds `before.bin` again, its own configuration.

## Every key sends something, todo-compile-300 2.1

On 31 October 2026, with no cleaning beforehand. The lab's `work/300-every-key/every-key.bin` is the unit's
own configuration with the television's map given a press for the 12 scan codes it left unbound and the
key table does not bind, 2, 8, 9, 16, 19, 25, 26, 34, 35, 43, 54 and 56, each calling Info's list; its `NOTE.md` says how
it was built. Written on the second attempt, verified and restarted. `packages/bench/irtests/done/300-2-1-every-key.json`,
whose every expectation was traced through that file's lists, passed all 18 steps, the run in the lab's
`reads/20261031T125339Z-ir-test-harmony-300-every-key-sends-something.json`: every key sent its expected
code in order, and no press went unheard or was heard twice, apart from two Info codes more than the
favourites step asked for. The device keys and Watch TV passed by what the next key sent. This checks the
keypad; which code each key raises is 2.2.


## Its three firmware images read, and compared with the 350's

The unit's three images, read as the files `/fw/normalmode`, `/fw/bootloader` and `/fw/safemode`, read only,
each twice with identical results: the lab's `reads/20261031T-h300-fw/` and `-second/`, each with a note and
the unit's `/sys/sysinfo` (its guid is not quoted anywhere). The first request after plugging in got no
reply, as usual on this family, and was repeated. The unit reports firmware 1.4.0, skin `0x4F`.

Sizes served: the application 73464 bytes, the bootloader 4096, safe mode 25400. The same day the
Harmony 350's application was read the same way, `reads/20261031T-h350-fw-first/` and `-second/`, 73464
bytes and byte for byte the first 73464 bytes of Logitech's package image. So the comparison in
`tests/harmony_300_350/test_harmony_300_350_images.py` is unit against unit. Its result, against the belief that both
models run one image: the applications are one program but for a mask on the send kind, the bootloaders are
different builds, and this unit's safe mode image is version 1.2 where the 350's is 1.4. Nothing was written
to the unit. Which image Logitech's service would serve this unit, asked by its own skin, was not asked.
The favourites step heard seven presses where five keys were named: six Info, which every key of the block
but Teletext sends on that file, and one the television's Teletext; the steps were worded for the US printing, and on this
unit the key the step called favourite 3 is Teletext and there is no favourite 5. 2.2 holds the run again
from its pulses, `packages/bench/test/harmony-300-350/keys300.test.ts`, which ties Teletext to code 11 from that press, by
elimination, and ties the colour keys from step 7, pressed left to right: red, green, yellow and blue sent
the television's Red, Green, Yellow and Blue, codes 13, 27, 28 and 29.

## Every key in two modes, todo-compile-300 2.2

On 31 October 2026. The unit held its own configuration, `h300_programmed_config` (the lab's
`work/300-delay/before.bin`), written back after 2.1. The predictions, `docs/predictions/harmony-300-keys.md`,
and the bench test, `packages/bench/irtests/done/300-2-2-keys.json`, were committed before the run, the test
generated from the file by the lab's `work/300-every-key/k2300.ts`, each step expecting what the file binds
to the code of the 350 key in the same place. The run is the lab's
`reads/20261031T131916Z-ir-test-harmony-300-every-key-in-the-tv-s-and-the-kpn-s-modes.json`, fixture
`h300_keys_ir`; 2.1's is `h300_every_key_ir`. `packages/bench/test/harmony-300-350/keys300.test.ts` matches both runs again
from their pulses and holds every step to what the file sends for the presses this unit's printing implies.

**Four steps failed their stored verdicts, 6, 9, 15 and 18, and all four are the test's wording**, step 6
with a press order of the person's own on top. The steps named keys by the US printing, and this unit has
the European one:

* **Step 6**, the colour keys in the television's mode, "A (yellow), B (blue), C (red), D (green)": there
  are no letters on this unit. Heard were the television's Red, Yellow, Blue, Red and Green, five presses,
  one press more than asked, and the person noted pressing in the wrong order. Each is the code of one
  colour key, so the step is consistent with the file and ties nothing; it would have failed on the
  letters alone.
* **Step 9**, TV Input and favourites 1 to 5 in the television's mode, expecting Teletext from the key the
  US printing calls favourite 3: nothing was heard, and the person noted that there is no favourite 5, only
  Teletext. TV Input and the four favourites send nothing in that mode, as predicted; Teletext was not
  pressed.
* **Step 15**, the colour keys in the KPN box's mode, pressed by the colour named, yellow, blue, red, green:
  heard the KPN's codes 38, 1, 10 and 18, which the file binds to codes 28, 29, 13 and 27, the 350's yellow,
  blue, red and green. The verdict expected the US places' order, 10, 18, 38 and 1.
* **Step 18**, the favourites in the KPN box's mode, pressed by their printed numbers 1 to 4: channel 1,
  channel 3, channel 2 and 666. The verdict expected channels in the US places' order and code 22 from the
  favourite 3 place, which on this unit is Teletext and was not pressed.

**Every other step passed as stored**, and every step of both runs, matched again, is what the file sends
for the presses this printing implies: 53 sends in 2.1 outside its favourites step and 79 in 2.2,
compared code by code. Five of the 79 are step 6, held to the order heard rather than one asked, so they
test nothing. Five unreadable fragments in 2.2 each follow a readable frame of the press before them within
90 ms of silence, so they are more of that press, its tail or a repeat, and not presses of their own.

**49 keys are tied to one code**, each the one of the 56 that, raised in the key's place with every other
key on its 350 code, gives what was heard from there to the end of the run, and **every one is the code of
the 350 key in the same place**: `DECIDED` in that test, carried by `h300eu.ts`. **Every tie takes the keys
to have been pressed in the order the step names**, since the receiver hears codes and not keys. Where that
order carries the tie alone:

* the colour keys: the one other reading of the four that fits both 2.1's step 7 and 2.2's step 15 has
  neither pressed in the order asked;
* the favourites: pressed by printed number they are 8, 9, 2 and 34; pressed by the step's places,
  skipping Teletext, the keys printed 3 and 4 would trade 2 and 34, against the 350's measured places;
* Teletext: one press of the favourite block in 2.1 sent the television's Teletext, which only code 11
  sends, and every other key of the block holds another code or was silent where 11 sends.

The six left, Clear, Enter, TV Input, Live and the two arrows, sent nothing in both modes of 2.2, where the
unit's own file binds nothing to them, and Info's command in 2.1, where the file gave it to them and to
several other codes; neither run tells them apart. The favourites printed 1, 2 and 3
send a digit the digit keys send too, and are told apart from them by the television's mode, where the
digit keys send and they do not. The KPN's Play and Pause are one frame in this file, codes 20 and 31 the
same bytes; the television's mode decides them.

The predictions, scored:

* **P1**, every key raises the 350's code for its place: **holds** for all 49 keys tied, with the press
  order above; no key sent another key's code and no key predicted silent sent anything. Its counts of keys the file could tie per mode, 39
  and 32, are the file's and were not re-measured.
* **P2**, the nine keys the file cannot tie: **holds**. Clear, Enter, TV Input, Live and the two arrows sent
  nothing in either mode. The three favourites that send a digit, which it named 1, 2 and 5 by the US places
  and which this unit prints 1, 2 and 3, were tied by position after all, through the television's mode.
* **P3**, the device keys: **holds**. TV selected the television's mode and Cable/Sat the KPN's, neither
  sending anything; in 2.1 DVD, VCR/Aux and Watch TV were tied the same way, codes 7, 4 and 6.
* **P4**, the favourites in the KPN's mode, by the US places: **holds for the four pressed**, read by
  printed number as above. The place of
  favourite 1 sent channel 1, favourite 2's channel 3, favourite 4's 666 and favourite 5's channel 2, which
  on this unit are the keys printed 1, 2, 4 and 3. Favourite 3's place, predicted to send the KPN's code 22,
  is this unit's Teletext key, not pressed in that mode. The prediction left a favourite sending 3 and
  another sending code 22 unexplained; the second is explained by the printing, and the order of the
  channels on the keys printed 2 and 3 is reported and not explained.
* **P5**, every other key as the test's expectations state: **holds**, with steps 6, 9, 15 and 18 restated
  for the European printing.

**What the run settled for the drawing**: the 49 codes on `h300eu.ts`, source `t-harmony-300-keys-u`. The US
drawing, `h300.ts`, takes none, since no skin 78 unit was pressed. The bench test moved to
`packages/bench/irtests/done/`; the remote still holds its own configuration.

## Logitech's compile of the Harmony 350's test setup, written to this unit, todo-compile-300 4.3

On 1 November 2026. The unit held Logitech's compile of the Harmony 350's test setup, eight devices on
infrared groups 0 to 7, the lab's `work/setups/h350-test/compile-Result.EzHex`, written through
`write-file-config.ts` (the write's journal sits beside the file in the lab, `compile-Result.EzHex.write-*.log`).
The predictions, `docs/predictions/harmony-300-as-350.md`, and the bench test,
`packages/bench/irtests/done/300-4-3-350-compile.json`, were committed before the run. Three runs, the lab's
`reads/20261101T074757Z-*`, `075108Z-*` and `075344Z-*` (`ir-test-harmony-300-logitech-s-compile-...json`).

**What was heard.** Step 1 (the LG TV, group 0) sent Volume Up and Info as predicted in all three. Step 2: a long
press of the top left key chose the Knoll (group 4), Volume Up sent the Denon's code, group 2 as the map
routes it, as predicted, and then the up key, which in the Knoll's map sends the Knoll's `Timer` from group 4,
**sent nothing**, three runs of three presses, each heard 0 of 1. Everything up to the up key was as
predicted and the up key was the first thing that was not. Runs 1 and 2 ended there. Run 3 went on to step 3
(Cable/Sat, the Plasma): its Volume Up and Menu were heard 0 of 1 each, so after the group 4 press the
following presses sent nothing either. That is what the trace predicts (a sender that stays in its first state), but
the Plasma's group was not checked and the step does not separate a stuck sender from a group that fails the
same way. From the group 4 press on, the remote **stopped responding to most keys**, and **a device key pressed
afterwards stayed lit permanently**. **Removing the batteries recovered it**, each time. Prediction P7 (a
send from groups 4 to 7 changes a pin's list and no code) was wrong, see the next paragraph.

**What it is, in the image.** `tests/harmony_300_350/test_harmony_300_group_4_send.py`: a group above 3 is send kind `0xFF` on
the 300's build, which raises event `0xFF`; nothing is bound to it, the list ending in `07 FFFA` that would
clear the sender's wait flag never runs, and the sender stays in its first state. The earlier reading, that
the 300 would raise group 0's event, was a misread default. That the later keys fail for this reason and that
the pins are the key lights are not read. Checkable without a unit: a 350 configuration holding groups 0 to 3
only should work on this unit; a binding of event `0xFF` to a list ending in `07 FFFA` should make a group 4 send
work. The second was then written and run, below.

**The two boards compared, by a person.** The Harmony 300 and the Harmony 350 were opened and the boards
photographed side by side, the lab's `reference/images/300-350-pcb.jpeg`. Same silkscreen on both, `PEPSI PA3`
and `Logitech P/N 210-000767_010`, and by the person's inspection the same parts and traces. One printing
differs, the board maker's mark: `CPS 94V-0 E243951` with a date-like `15 16` on the 350's and
`EET-2 E246995 94V-0` on the 300's. The two boards' large chips carry different dot marks in the photo (two
cyan on the 350's, one blue and a scratch on the 300's); whether that is a part difference is not known, it
is a photograph and not a reading. A pad row at the bottom is labelled `ICD_VPP`, `RB7`, `RB6`, `DGND`,
`VDD_3V3`, `VBATT`, `UART1 RXD`, `UART1 TXD`: the PIC's in circuit programming connection and a serial port.
Nothing was connected to them.

### The same file with event 0xFF bound, written and run

On 1 November 2026. The lab's `work/300-event-ff/h350-compile-event-ff.bin` is the compile above with one entry
added to key map 0: tag `0xFF`, the opcode and operand of the entry tagged `0x30`, so a send from a group above 3
runs the list a 350 runs there, which ends in `07 FFFA`. `bind-ff.ts` beside it made the file from the compile with
the codec's `withMapEntries` and `restamped`, 118513 bytes to 118517; `packages/config/test/families/harmony-300-350/noscreeneventff.test.ts`
makes it again byte for byte. It was written through `write-file-config.ts` (the journals sit beside it,
`h350-compile-event-ff.bin.write-*.log`) and read back identical.

* The whole bench test, the lab's `reads/20261101T083956Z-ir-test-harmony-300-*.json` (fixture `h300_event_ff_ir`):
  all 20 steps ran, the remote answered through them and no battery was pulled. Group 5 (Kodi's Exit, step 4) and
  group 7 (Sony HT's Stop, step 8) were heard. **The long presses of the TV key (step 2) and the DVD key (step 6)
  did not take**: the remote stayed in the LG TV's mode and the Denon's, and the keys after them sent those
  devices' codes. How long each was held was not recorded.
* Steps 1 and 2 done again, `reads/20261101T085419Z-ir-test-harmony-300-*.json` (`h300_event_ff_ir_redo`): the
  Denon's Volume Up, then the Knoll's Timer from group 4, which the three runs without the entry never heard.
* Step 6 done again live, from the monitor log `reads/20261031T1211Z-ir-monitor.jsonl` (`h300_event_ff_monitor`)
  at 08:57:25 to 08:57:35 UTC: the Denon's Volume Up and then the Switch's Input 1, group 6. The log's two- and
  three-pulse fragments match every code and are not read.

So each of groups 4 to 7 sent from this one configuration on this unit, from one press at least. The same file
was written to the bench Harmony 350 and a two step check heard the Denon, the Knoll's Timer and the LG TV, the
remote working throughout (`harmony-350.md`); the entry is harmless there. The predictions, scored,
are in `docs/predictions/harmony-300-as-350.md`; the arguments are in `tests/harmony_300_350/test_harmony_300_group_4_send.py` and
`packages/bench/test/harmony-300-350/eventff300.test.ts`. **Decision 27, installing the 350's application on this unit, was not
exercised and is not needed**: nothing was written to the unit's firmware.

After the 4.3 runs the unit was given its own configuration back, `harmony-300-programmed-config.bin`, read back identical; the bench 350 likewise holds Logitech's compile of the test setup again.

Why the TV and DVD long presses did not take in the first 4.3 run, by the person at the bench afterwards: a device key flashes once when its long press registers, and the key can be let go before that flash, which then counts as a short press; most likely that happened on the first run. Not measured, since hold times are not recorded. Bench tests since write a long press as "Long press DVD".

## todo-compile-350 5.3: the Harmony 350's final build on this unit

The same file as the bench 350's 5.3 run, the lab's `work/setups/h350-test/from-nothing-5.4.bin`, 124170 bytes, built from nothing with firmware event 0xFF bound, was written to the unit over its own configuration (`harmony-300-programmed-config.bin`, the backup the writer checked), read back identical, 124166 bytes less the end marker, and the remote restarted; the first attempt got no reply to its first request and the second went through. Then `packages/bench/irtests/done/300-5-3-final.json`, the 350's fifteen steps worded for the European printing, the lab's `reads/20261102T064721Z-ir-test-harmony-300-the-final-test-setup-with-event-0xff-bound.json`: 33 of 33 expected codes heard, every step passing, the four long presses (groups 4 to 7) included, and no battery pull. Every long press took on the first try in this run. The unit keeps that file.

## Its own configuration taken over, built by us and heard, 26 November 2026

Logitech's compile for this unit, `h300_programmed_config` (the Panasonic TV, the KPN box, the Panasonic DVD and the
Sony VCR, four favourite channels and Watch TV), taken over as a document with nothing chosen, every device kept on
the codes the remote stored, `beginTakeover` and `finishTakeover`; the document is the lab's
`work/takeover-300/h300-takeover.json`, built by us and synced through the adoption record:

    node packages/remote/bin/file-family-sync.ts --document ../lab/work/takeover-300/h300-takeover.json --adopted h300
    HARMONY_ENABLE_WRITES=1 HARMONY_FILE_WRITE=1 node packages/remote/bin/file-family-sync.ts \
      --document ../lab/work/takeover-300/h300-takeover.json --adopted h300 --commit

| step | outcome |
|---|---|
| the takeover | every code kept, 50, 44, 25 and 35 on the four devices, the favourites and Watch TV, nothing reported as left out |
| dry run | the first try got no reply to its first request; the second identified the unit by `/sys/guid` against the record, the remote holding what its record says, 87257 bytes to write |
| the committed sync | the configuration erased by the open, 29 writes, the check answered, flushed and closed, 87253 bytes read back identical less the end marker, the reboot sent |
| each device key, then a volume key and keys of its own | the television's volume on every device, and each device's own codes |
| the television's and the KPN's Power | one toggle each |
| the four favourite keys | the KPN's digits for channels 1, 3, 2 and 666, the last as three codes half a second apart |
| the DVD's key, a long press of the television's, Info, Play | the DVD's Play alone: our build selects a device as its key is let go, where Logitech's file selects as it goes down, so held past the hold time the remote stayed on the DVD, as predicted |
| the DVD's key, Watch TV, Channel Up, Play | the KPN's power, the television's toggle half a second later, then the KPN's Channel Up and Play: Watch TV ended in the KPN's map |
| Watch TV again | the KPN's power and the television's toggle again |

The infrared test `300-takeover`, run `20261126T152959Z-ir-test-harmony-300-its-own-configuration-taken-over.json` in
the lab's `reads/`, judged 23 of 23, every send predicted from the built file and, but for the long press, the code
Logitech's compile sends for the same key, `packages/bench/test/harmony-300-350/takeover300.test.ts`. One code before
the first judged step, the television's toggle, was a press outside the test. The monitor names the television's
codes by another configuration's device that shares them. The unit keeps this configuration.

## An input that holds a key and steps, built by us and heard, 28 November 2026

The unit's test setup with the Knoll taken out and the catalogue's Philips 55POS9002 added on the long press of the
first device key, TV kijken putting it on its Satellite input in the display and the channel changing role, the
Denon on CBL/SAT: the lab's `work/held-input-300/h300-held-input.json`, synced through the adoption record with
`file-family-sync.ts --adopted h300` (a first dry run got no reply to its first command, the second was clean; 149419
bytes written whole, read back, restarted). Pressed: Off, Watch TV, Off.

What the monitor heard on Watch TV, the Philips's frames grouped by their shape since the monitor names none of them:

| moment | what |
|---|---|
| 19.9 s | the Denon's power on, 5 frames, and 0.4 s later one frame of the Philips, its power toggle |
| 22.4 s | the Denon's CBL/SAT input |
| 37.5 s | one frame of a second shape, Source |
| 37.9 s to 39.8 s | nineteen frames of a third shape 107.6 ms apart on average, 0.4 s after Source: DirectionUp held |
| 40.1 s | one frame of a fourth shape, DirectionDown |
| 40.3 s | one frame of a fifth shape, OK |

That is the order Logitech's compile of the same input holds: Source, a pause, DirectionUp as nineteen frames in one
run, DirectionDown, OK. This note first said the frames were not compared with the document's codes and that two
things heard were not looked into; both were done afterwards,
`packages/bench/test/harmony-300-350/heldinput300.test.ts`. Every frame is a code the built file stores: Source,
DirectionUp's long press version, whose block holds nineteen frames 107.6 ms apart, DirectionDown and OK. The first
Off sent the LG TV's power on because the configuration starts in the map of its first device, the LG TV, where the
power key switches that device, recorded as off; the run fits the restart having run that start up step and does not
prove it. The last Off sent one frame of the Philips and nothing of the Denon because Watch TV ends in the Philips's
map, where the power key sends the Philips's own power code alone, so nothing was cut off. The run is the lab's
`reads/20261128T090523Z-ir-test-harmony-300-an-input-that-holds-a-key-and-steps.json`; the test is
`packages/bench/irtests/done/300-held-input.json`. The unit holds this setup.

## The first learn, the KPN's Channel Up, 1 December 2026

**The 300 has a learning receiver**, which nothing written down said: its 1.4 runs the 650's learn session behind
`/ir/ir_cap`, read in its firmware, and the file family's learn rail, `assertFileLearnAllowed`, lets the four requests
through for this unit, decision 61. The bench test `packages/bench/irtests/done/300-learn-kpn-channel-up.json`, "Harmony
300 learning the KPN's Channel Up", one learn step, the KPN box's own remote held close to the 300; run
`reads/20261201T164713Z-ir-test-harmony-300-learning-the-kpn-s-channel-up.json`, learn run
`reads/20261201T164724Z-h300-learn-run.json` with its two session files and journal. The unit was read as the recorded
`h300`, firmware 1.4.0, skin 79. A journal from a few seconds before, `reads/20261201T164716Z-h300-learn-journal.txt`,
holds only its opening line: that run stopped before its first session, cause not recorded. Where the cause of a first request unanswered now lives is `reference/usb-protocol/transport.md`, "The first report after the USB layer starts".

| session | heard | the capture |
|---|---|---|
| 1 | 83 learn reports | 56478 Hz, 171 flashes and pauses, five frames |
| 2 | 70 learn reports | 56291 Hz, 137 flashes and pauses, four frames |

The two presses agree on their first frame and press 2, the shorter, is kept. Against the 650's kept capture of the
same key, `reads/20261201T122219Z-h650-learn-run.json`, it agrees by `capturesAgree`: 137 flashes and pauses each, the
first frames within 1 microsecond, the same carrier. At the bench the key had to be pressed several times, as reported
there; how many presses each session saw before it heard one is not recorded.

## The first Start learning after the opening ping's resend, 3 December 2026

The bench restarted with the file protocol's opening ping resent once to a remote that has never answered,
`reference/usb-protocol/transport.md`, "The first report after the USB layer starts". Bench test
`packages/bench/irtests/done/300-first-start-learning.json`, the lab's
`reads/20261203T093254Z-ir-test-harmony-300-the-first-start-learning-after-plugging-in.json`: **Start learning was
clicked once and the learn ran**, `reads/20261203T093258Z-h300-learn-run.json`, firmware 1.4.0, skin 79, presses 1
and 2 agreeing and press 2 kept. It was the first request this bench sent the remote since the bench started, and before the
resend the first request on this unit had failed every time it was recorded. **What it does not settle**: the
journal does not record the ping, so whether the first ping met silence and the second was answered, or the first
was answered, is not known from this run.

## Start learning straight after a replug, 3 December 2026

Bench test `packages/bench/irtests/done/300-start-learning-after-replug.json`, run twice, the lab's
`reads/20261203T104330Z-ir-test-harmony-300-start-learning-straight-after-a-replug.json` and
`reads/20261203T104415Z-...`, each with one learn, `reads/20261203T104332Z-h300-learn-run.json` and
`reads/20261203T104424Z-h300-learn-run.json`, KPN Channel Up, firmware 1.4.0, skin 79.

* **Both journals say the opening ping was answered at the first try.** The prediction, from the firmware's restart of
  the USB layer after a stay on a host, was a first ping met with silence and a second answered; it did not hold. The
  steps asked for the 300 to be unplugged and plugged in before Start learning; when that happened relative to each
  learn is not recorded, the learn opening 2 seconds after the first test record began and 9 seconds after the second.
  Nothing else in the bench sends the 300 a report: the bench's own reads go through `openHarmony`, which refuses the
  file protocol.
* **The first learn kept press 1 of two that agreed**, both at 56291 Hz.
* **The second learn took four presses.** Press 1 came back with a first frame of 23 flashes and pauses where the code
  has 35, its opening ragged and a pause of 90002 microseconds inside it. Presses 2 and 3 agreed in every flash and
  pause but not in carrier, 56856 against 56291 Hz, 565 Hz or 1.0% of the lower, 2 Hz over the 1% tolerance the
  Harmony 650's learns had set. Press 4, 56478 Hz, agreed with both and was kept. Press 3 was heard 2658 ms into its
  session, before the page said Press now.
* **The carriers this family has measured on one key**, over every 300 and 350 learn filed: 56291, 56478, 56667, 56856
  and, on the broken press, 57252 Hz, steps of about 189 Hz. The tolerance is 2% since, decision 61, and the pair of
  this run is held in `packages/usb/test/write/learncapture.test.ts`.

## The replug as a step of its own, 3 December 2026

Bench test `packages/bench/irtests/done/300-replug-then-learn.json`, the lab's
`reads/20261203T124907Z-ir-test-harmony-300-unplug-wait-plug-in-then-start-learning.json`: step 1, unplug, count to
ten, plug in, ended 23.8 s into the test, the time off the cable itself not recorded; the learn, `reads/20261203T124935Z-h300-learn-run.json`, opened about 4 s
later. **The journal says the opening ping was answered at the first try**, the third time after a replug; the two runs
of the section above were each begun after a replug as well, by the account given at the bench. KPN Channel Up, three presses: press 2 came back with a
first frame of 33 flashes and pauses where the code has 35, presses 1 and 3 agreed, 56478 and 56291 Hz, and press 1 was
kept. The reference now says a 300 has answered its first request after three replugs, one recorded and two recalled,
`reference/remotes/harmony-300/usb.md`; whether a replug ever drops it is not checked.

## A learned code sent by the 300: the KPN's Channel Up as it learned it, 3 December 2026

The unit's held input setup, `work/held-input-300/h300-held-input.json`, with one change made through the toolkit
(`setDeviceCommand`): the KPN's ChannelUp given `codeOfCapture` of the capture kept by the 300's first learn,
`reads/20261201T164724Z-h300-learn-run.json`, 56291 Hz, 137 flashes and pauses, where the KPN definition's ChannelUp is
the Toshiba 32 bit code 20FF00FF at about 38 kHz. The lab's `work/learned-300/h300-learned-channel-up.json`, built to
149711 bytes against 149415 held, synced through the adoption record with `file-family-sync.ts --adopted h300`: a clean
dry run, then the commit, written whole, read back identical, restarted. The device mode map was not touched: the KPN's
Channel Up key falls to its ChannelUp by default.

Bench test `packages/bench/irtests/done/300-learned-channel-up.json`, "Harmony 300, the KPN's Channel Up learned off its
own remote", run `reads/20261203T131808Z-ir-test-harmony-300-the-kpn-s-channel-up-learned-off-its-own-remote.json`, the
300 off the cable and pointed at the Flirc; the KPN box was tried afterwards, below. The run's record carries step 1 as "point at the KPN box", the wording before the test was changed to the
receiver.

| step | heard |
|---|---|
| VCR/Aux, Channel Up three times | four presses of the learned code, each four frames 85 or 86 ms apart, shaped 35, 33, 33, 33 flashes and pauses as the box's own remote's are; 15 of the 16 frames are frames of the learned record and of the box's own remote as the same Flirc heard it, by the monitor's tolerance, and every first frame is the record's opening frame. The sixteenth, the last repeat of the second press, matches the original's repeat over its first 30 durations and reached the Flirc with its last three as five |
| Channel Down | the KPN definition's ChannelDown, named by the monitor, verdict held |

**Settled**: a code the 300 learned, built into a device through the toolkit and written to the 300, is sent by the
300 with the original remote's shape. Before this write the key sent a 38 kHz code of another shape, so the 56 kHz
frames are the learned code's. The 300 plays it far more cleanly to the Flirc than the 650 played its own learned copy,
15 of 16 frames whole against one first frame in three. Held by
`packages/bench/test/harmony-300-350/learned-channel-up-runs.test.ts`, which also rebuilds the document to the bytes
the sync wrote and finds exactly one of 335 infrared records changed, the KPN group's place 13. **Not settled**: four
presses were heard where three were asked, each the whole learned code, which the record does not explain.

**The box takes it**: afterwards, at the KPN box, Channel Up in VCR/Aux mode changed the channel, as reported at the
bench; no record of that test was kept.

This section first said five first frames were heard, one broken from flash 20 on, and three of five within 100
microseconds of the original; the bench run's own record split the second press in two, and the frame taken for a
fifth first frame is that press's last repeat, compared with the wrong frame of the original. It also gave the capture
as 138 flashes and pauses, which counts the closing pause `codeOfCapture` adds; the capture holds 137. The unit holds
this configuration.

## The learn as MyHarmony drives it, the KPN's Channel Up, 4 December 2026

The bench test `packages/bench/irtests/done/every-remote-learns-channel-up.json`, "Every learning remote learning the
KPN's Channel Up, the learn as MyHarmony drives it", one learn step per learning unit, the KPN box's own remote
held close each time, after the learn session was brought in line with Logitech's client: its waits, the stop and
the close after a wait that runs out, a cancel moving on to the rest, and the file and Touch readers taking the
first report's own sequence. Record `reads/20261204T084649Z-ir-test-every-learning-remote-learning-the-kpn-s-channel-up-the-learn-as-myharmony-drives-it.json`.

**A first Start learning went unanswered**: the bench's record says no reply came to the first request within 5000 ms,
and the attempt filed a journal of its opening line alone, `reads/20261204T084859Z-h300-learn-journal.txt`; nothing was
sent after it. Why is not known, `reference/usb-protocol/transport.md`, "The first report after the USB layer starts".
Start learning was pressed again, by the account given at the bench, and the learn ran,
`reads/20261204T084914Z-h300-learn-run.json` with its three session files and journal, firmware 1.4.0, skin 79:

| session | heard | the capture |
|---|---|---|
| 1 | 47 learn reports | 56478 Hz, 75 flashes and pauses, three frames, a first frame of 35 |
| 2 | 56 learn reports | 56856 Hz, 101 flashes and pauses, three frames, a first frame of 33 |
| 3 | 59 learn reports | 56478 Hz, 101 flashes and pauses, three frames, a first frame of 33 |

Every session's learn reports start at 9. Presses 2 and 3 agree and press 2 is kept. **The kept code does not agree with
the 650's kept capture of the same key**, `reads/20261201T122219Z-h650-learn-run.json`: its first frame holds 33 flashes
and pauses where the 650's holds 35. The two frames last as long, 14686 microseconds each, agree in their first 20
places and part at flash 11, 308 microseconds in the 650's and 625 in this one; the rest of each is other flashes and
pauses in the same time. Press 1 here is the 650's form. The 33 form is the one the 600's press 2 of its first learn
caught, `reads/20261201T161528Z-h600-learn-2.json`, which agrees with this kept code, and so does the 350's press 1 of
the same bench test. So the KPN box's remote sends its Channel Up in two forms; why is not measured. A learn writes no configuration, so the unit holds the one it held. Held by `packages/bench/test/learning/myharmony-learns-runs.test.ts`.

## A learned Channel Up held down, 4 December 2026

The lab's `work/learned-300/h300-learned-held.json` is the unit's learned Channel Up document,
`work/learned-300/h300-learned-channel-up.json`, the one it held, with the KPN's ChannelUp made again by `codeOfCapture`
from the same kept capture, `reads/20261201T164724Z-h300-learn-run.json`, so that it carries the held run of decision
61: the capture's last frame, 33 flashes and pauses, and the pause before it, 85341 microseconds, a repeat every 100.0
ms. Synced through the adoption record with `file-family-sync.ts --adopted h300`: built to 149787 bytes, written whole,
149783 read back identical, the end marker the remote does not serve left out, restarted. The unit holds this
configuration.

Bench test `packages/bench/irtests/done/learned-channel-up-held.json`, "Harmony 650 and 300, a learned Channel Up held
down", the 300's half after the 650's, pointed at the Flirc; run
`reads/20261204T092055Z-ir-test-harmony-650-and-300-a-learned-channel-up-held-down.json`, frames in
`reads/20261204T0657Z-ir-monitor.jsonl`. The steps name no expectation, so the run judged nothing; its record still
lists the presses the monitor split the frames into, 14 and 3.

| step | heard, by the receiver |
|---|---|
| VCR/Aux, Channel Up held about two seconds | 25 frames over 2411 ms, every silence 85 to 89 ms, each frame starting 99.0 to 100.3 ms after the one before; 18 named as the learned record by the build, 7 heard broken, the first frame whole |
| Channel Up once, briefly | 6 frames over 516 ms, silences of 86 and 88 ms; 5 whole, 1 broken, the first frame whole |

**Settled**: the 300 on 1.4.0 plays a learned code's held block again and again while the key is held, at the held
part's rhythm. With the code before, which had no held block, every press of the same key in the run of 3 December
was four frames. **Measured against the prediction**: the hold as predicted, about twenty frames predicted and 25
heard; the brief press 6 frames, the four and two repeats, where at most one repeat was predicted, as on the 650. No
file records how long the key was down, so why is not known. Held by
`packages/bench/test/learning/learned-held-runs.test.ts`, which also builds the document again to the bytes the sync
wrote and finds exactly one infrared record changed, the KPN's ChannelUp, now with a held block.


## Two commands tuned, 5 December 2026

The test setup with the Philips television's Info at `copies: 3` and the Denon's Volume Up at `heldDelayMs: 600` and
`heldPaceMs: 200`, the lab's `work/tuned-bench/h300-tuned.json`, synced through the adoption record. The build differs
from the build before in two infrared records and the clock. Two bench tests: `packages/bench/irtests/done/300-tuned.json`,
in which Volume Up in Watch TV went to the Philips, since the 300's Watch TV ends in the television's map and a
television keeps its own volume, and `300-tuned-denon-key.json`, the Denon's Volume Up held on its own device key. Runs
`reads/20261205T143039Z-ir-test-harmony-300-two-commands-tuned.json` and
`reads/20261205T143738Z-ir-test-harmony-300-the-denon-s-held-volume-up-tuned-on-its-device-key.json`, every frame in the
monitor's log `reads/20261204T1218Z-ir-monitor.jsonl`.

| command | the build | heard |
|---|---|---|
| the Denon's Volume Up held, on its own key | a first block of 600 ms and a held block of 200, where the build before waits 398.4 and paces 132.8 | sixteen frames, the first repeat 596.0 ms after the press, then every 199.1 ms by the receiver, 200.7 by the host |
| the Philips's Info at a count of 3 | three frames of the tuned record | three frames, 107.2 and 214.3 ms after the first |
| the Philips's Volume Up, untuned | its own pace | tapped, three frames; held in the first run, twenty seven frames 107.2 ms apart |

**Not shown**: the count of 3, since the Philips's untuned codes send three frames on a tap too, so the count is not told
from a press; a count check needs a code whose tap sends fewer frames than the count. The last Off sent the Philips's
PowerToggle twice, 5393 ms apart, the second with its toggle bit flipped; the second run's Off was the Denon's power off,
the first run having left it on. **Settled on this unit**: the held key's wait and pace as stated. The unit holds this
configuration. Held by `packages/bench/test/harmony-300-350/tuned-commands-300-runs.test.ts`.

## The empty configuration through the record, and safe mode tried, 8 December 2026

* **The empty configuration**: the model's empty document from `recipe.create`, the lab's `work/h300-empty/h300-empty.json`,
  synced through the record, `file-family-sync.ts --adopted h300 --document ... --commit` with `HARMONY_ENABLE_WRITES=1
  HARMONY_FILE_WRITE=1`, after its dry run: the remote held what its record says, 1297 bytes written in one write
  command, 1293 read back identical less the end marker, and the reboot sent; written. The journal is beside the
  document.
* **Safe mode by a held key, the first time on a unit**: Play held while the batteries went in; the keys blinked, and
  the product string on the cable read `Harmony Remote 4-1.2.0`, safe mode with the unit's safe mode image 1.2, as read
  in its firmware. A dry run of the same sync then read `/cfg/usercfg` in safe mode, served as 1293 bytes, our empty
  configuration, so **the configuration is readable in safe mode**. It then refused, correctly: **in safe mode the unit
  states skin 78**, `0x4E`, where its application and its configuration state 79. Nothing was written. Its journal is beside the
  document, the run of 19:48:39.

**The unit holds the empty configuration, its record current**; whether it was started again out of safe mode is
not recorded here. Held by
`packages/bench/test/harmony-300-350/empty-300-runs.test.ts`.
