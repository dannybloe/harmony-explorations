# Sending

A remote rarely sends a code once. One press of a key usually sends it three times in a row, so a
receiver that missed the first still catches one; holding the key sends it again and again for as long as
the key is down; and some devices only switch on if their power code keeps arriving for a second or two,
which a Harmony does by holding the power code for a stated time. Underneath all of it the lamp does not
simply shine: it flickers tens of thousands of times a second while it is "on", the **carrier**, and a
receiver listens only for light flickering at that rate.

This page is about all of that: how many times a press sends a code and where that number comes from,
what a held key, a held learned key and a held power code send, how Logitech's compiler spells a block of durations, and how
the processor makes the carrier. How the durations sit in a configuration is
[infrared records](../config-format/infrared-records.md); what the number inside a code is,
[Frames](frames.md); which family a code belongs to, [Families](families.md).

## How many times a press sends a code

**How many times a press sends the code is how many copies of its held block end its first
block.**[^t-press-repetitions] A record holds a first block, sent once on a press, and a held block,
repeated while the key stays down, and the second one is the repeat rate a person feels.[^s127] Logitech's
definition writes a press as the code's start once and its repetition as many times as a press repeats it,
and the held block is one repetition,[^s228] so the count is the number of copies of the held block, from
its first pulse to its last with a silence of any length after each, that close the first block. Of the
1913 records that name both blocks 1808 answer, one value to a device group on all 60 groups they fall in,
1 on 1351 records and 3 on 457; the other 105 are every such record of the Harmony 525, whose blocks are
not durations.[^t-press-repetitions] It is 3 on all six device groups of the two configurations Logitech
compiled for chosen devices, where their service states 3 for each.[^s258] `irSendsPerPress` in
`irframe.ts`.

This page said the count is the ratio of a record's two blocks<!--superseded-->, the first block's copies
divided by the held block's, with 1, 2, 3 and 4 measured: the two readings differ on three kinds of record
and agree on every other.[^t-press-repetitions] A code sent once and then followed by a short repeat
frame, `Toshiba 32 Bit`'s, holds the frame and a repeat frame for each repetition, and the short frame is
no copy by a count of segments, so the ratio read 1 at any count; a start that is a frame of its own, the
`Kreatel IP 22 Bit` intro below and a dual family's first frame, was counted as one more copy; and the
Harmony 525's words read 1 though they are not intervals.

Matching the held block is what makes it a device's count rather than a family's spelling: a family
sending a frame and its complement stores six copies and two, and one sending a single frame stores three
and one, and both are three sends.[^s258] **A family whose definition states an intro section of a
different code word** holds one copy more than the count, the intro, which the count leaves out:
`Kreatel IP 22 Bit`.[^s348] There the intro is the number a command's keycode states first and every copy
after it, the held block's too, the number it states second, as the family's definition has its start
sequence send the one and its repeat sequence the other.[^r-kreatel-intro]

**On a code with a short repeat frame the count is its repeat frames**: Logitech's compile of a device
stating 3 on a `Toshiba 32 Bit` code writes the frame once and three repeat frames,[^s348] and a count a
document states for such a command is built and read back the same way, the frame and that many repeat
frames.[^d49] **Heard so on a Harmony 650**: a count of 3 on such a code sent the frame and three repeat frames, four
frames, where the same code at a count of 1 sends the frame and one, and three when the key is still down as that
first block ends, the held block following it,
[once, held and tail](../config-format/infrared-records.md#once-held-and-tail).[^t-650-tuned-runs]

**The count is stated twice outside the file, and both agree with it**:[^s258] `pressMinimumRepeats`
on 39 of the 684 protocol definitions in Logitech's catalogue, values 0, 1 and 3; and `PressMinRepeats`
with `DefaultPressMinRepeats` per device on their service, the same values.[^s258b] `HoldMinRepeats` is 0
on all 24 device records read from their service and `HoldMinimumRepeats` is null on all 684
definitions, which is consistent with the held block always holding exactly one press.[^s228]

**Where the family's definition states no count, a press repeats the device's own.**[^s348] Logitech's
catalogue states a press count per device as well as per family, and a record's first block is the
definition's start group, the repeat group that many times, and the finish group. Confirmed on 45 of 47
catalogue devices of MyHarmony compiles for the Harmony One, 600, 650 and 700, 3391 records, of which only
three devices state 1 and so separate it from a default of 3; a family that states a count is written at
it, 1021 records.[^s348] **Unconfirmed** where the device's codeset holds a family stating a different
count: two devices were written at their main family's stated 1 against their own 3, one record at the
device's 3 against its family's stated 1, and the composer refuses such a device. Also refused as
unknown: a device count of 0, and a code naming a release group. A count of 2 is built as the rule says
and is unconfirmed, since no compile shows one.[^s348] **Heard so on a Harmony 650** for a count a document states on a device whose
codes' family states none and repeats its whole frame: each command sent three frames a press at a count of 3 and five
at 5, the first block whole, and the device's power codes, a held power code of seven frames, stayed at seven under
either count.[^t-650-repeat-count-runs]

**The rhythm table's whole blocks for the 26 families stating no count carry the count their measured
records repeat**:[^s350] 1 for `Memorex 32 Bit`, `MemorexO1 32 Bit` and `Samsung 38 Bit`, 3 for the other
23, `TABLE_PRESS_REPEATS` in `cataloguecodes.ts`. That is the count most of a family's codes rebuild at
when its table blocks are rebuilt from the definition; for `MemorexO1 32 Bit` and `Samsung 38 Bit` a
minority rebuild at any count. Where a device states another count, the composer builds the command from
the definition at the device's count, both blocks; it sends the table's block where the counts agree or
the device's count is refused, and refuses the 252 codes whose table block and definition differ in how
many frames a press sends. Against Logitech's compiles, 2586 of 2636 records of these families are right
where the table alone was right on 2551, and what moved is two devices: the Dell 2300MP's 34
`Memorex 32 Bit` records at its 3, and one `Philips Hurd 16 Bit LongToggle` record at the Philips
70FA930's 1.[^s350] **Unconfirmed** beyond those two: 21 of the 23 families at 3 have no record on a device
stating another count, and the 3989 codes whose definition differs from the table in a duration only,
`MemorexO1 32 Bit`'s gap above all, follow the definition with no compile showing either. Left: the
Yamaha DSP-A592's 4, whose count is refused, and 46 long toggle records the table writes one microsecond
short at the end, which is the table's long toggle shape and not the count.[^s350]

## What a learned key sends while it is held

**A code learned off an original remote repeats its last frame while the key is held, where the capture shows
one.**[^d61] A learn hears one press of the original remote, from its first flash to its last, and that press is
itself an opening frame or none followed by one frame sent again and again for as long as the person held the key:
six presses of a set top box's `Kreatel IP 22 Bit` key were each its opening frame and two or three copies of its
repeat frame, the last copy 100015 to 100047 microseconds after the one before against the 100000 its family's
definition states, and five presses of a `Toshiba 32 Bit` key, as a Harmony sends it, the frame and two repeat frames,
the last 107862 to 107888 microseconds after the one before against the definition's 107865.[^t-learned-held] So a learned code is built from the capture in two
parts:

* **The held part is the capture's last frame and the pause in front of it**, one period of the original remote's
  repeat, where the last two whole frames are alike: as many flashes and pauses, each within 15% of the shorter or
  100 microseconds. It goes in the record's held block, which the remote plays again while the key stays down,
  [once, held and tail](../config-format/infrared-records.md#once-held-and-tail).[^d61]
* **The first part is the capture as heard**, closing on that same pause, so the first repeat follows the press at
  the original's rhythm. It goes in the record's first block.[^d61]

The frames are cut where a pause runs longer than the codec's frame reader ends a frame on, 8 milliseconds or four
times the capture's median pause; a capture that stopped in the middle of a flash leaves its unfinished last frame
out of both parts.[^d61] **Where the last two frames are not alike nothing repeats**, and the record is the capture
alone with 50 milliseconds of silence after it, which a held key sends once: a frame and one repeat frame, which
cannot show which of the two repeats; a broken or fading last frame; a lone frame; and a code whose repetition is two
frames, a frame and its complement, as `Sharp 15 Bit` sends.[^d61] **No release part is ever built**, since a capture
of one press cannot show what a key sends as it comes up.[^d61]

This rule is this project's own: Logitech's client sends a learned code to Logitech's analysis service, which
answers with a catalogue code whose family's definition supplies the first, held and release parts, and keeps a code
it does not recognise as one run.[^d61]

**A Harmony 650 on 0.2, a Harmony 300 on 1.4.0 and a Harmony 665 on 0.5 play a learned code's held part again and
again while the key is held**, each repeat starting the held part's length after the one before, about 100 ms for a
set top box's code: held about two seconds, the code's four frames and then its last frame over and over, 25 frames on
each. The same key with a code of no held part sent its four frames once a press.[^t-learned-held-runs] This page said
what a remote sends from a learned code's held block while the key is held was not measured<!--superseded--> until a
run on the 650 and the 300, and then that the 665's was not known until a run on a 665; its 0.5 record player is still
not read in the firmware[^unchecked]. A brief press sent the four frames and two repeats on the 650 and the 300 and the
four frames and one repeat on the 665; how long the key was down is not recorded, so the count of repeats a tap sends
is not settled[^unchecked].

**A Harmony Touch on 4.15.330 plays a learned code's first part again and again, whole, while the key is held, and
never its held part.** It builds a learned code from its first part alone, as one repeat sequence, so held about two
seconds it sent a set top box's code of three frames over and over, the code's first frame, of its opening form,
starting every repeat, each frame starting the length of the one before and its pause after it, so the silence between
two repeats is the first part's own closing pause and the Touch adds none the receiver hears, to its millisecond;
pressed briefly, the three frames once.[^t-learned-held-touch-runs] This page said what a Touch sends while the key is
held was not checked<!--superseded--> until a run on a unit. So on a Touch a learned code's first part is also what repeats, and a
code whose first frame differs from its repeats sends that first frame again each time round. Whether a device obeys
a repeat built so, on any model, is not checked[^unchecked], nor the other models' players with a learned held
part[^unchecked].

## Which block a catalogue code gets

**The table's whole block is sent only for a code the family's name reads too.**[^s359] Every row was
measured or derived over such codes, and a code only the definition reads is built from the definition at
the device's count, since on 78 of the 2976 such codes a row takes, it sends fewer frames than the code
states. On the codes both read, the table's block is the same on 101454 of 101678 and differs on 224
codes of three Quad Toggle families, where the name's block is no count of the definition. Confirmed word
for word on three devices of one Harmony One compile, 183 records of which 74 are such codes, of
`Microsoft 30 Bit`, `Sony 20 Bit` and `LG 32 Bit`; the width reading proper is checked against Logitech
only as trains, `Philips RC5Ex` and `Russound 9 Bit Quad` against a Harmony 350 and a Harmony 880
configuration whose devices or settings are not known.[^s359] **Unconfirmed** for the other 122 families
admitted, composed from the definition alone. How a code's widths are read is
[Families](families.md#how-the-catalogue-writes-a-code).

**A code whose family's whole table block does not take it is built from the definition at the device's
count**, as a code only the definition reads is:[^s361] `Entone 56 Bit` codes stating their value in the
start group alone, `Galaxis 16 Bit Quad Toggle` and `Philips Hurd 16 Bit LongToggle` codes stating three
frames, and a `Pioneer 32 Bit Dual` code stating one value. Confirmed word for word on three such codes of
two devices in two Harmony One compiles; on the codes the four rows do take, the definition at the row's
count sends the row's train on 4797 of 4834.[^s361] **Unconfirmed** for `Entone 56 Bit`,
`Galaxis 16 Bit Quad Toggle` and the `Ada 40 Bit`, `AudioAnalogue 14 bit`, `DAM 12 Bit` and
`Intellibus 17 Bit ` spellings, which no compile measured holds.

## Holding the power key for a stated time

**Logitech's catalogue can state a power step with a duration**, a command and a hold in
milliseconds,[^s305] and the compiler then fills that step's record with frames for the hold.

**The rule: a held power press holds as many frames as start inside the hold, on the frame lengths the
protocol definition states**, so the count is `ceil(hold / length)`.[^s308] Every step of a power action
list is a record of its own, with no held block and, on the Harmony 650 and 700, no lead in, holding what an
ordinary press sends; the ordinary press of the same command keeps its own record. A frame's stated length is its segment's
`TotalLength`, or else the segment's header, trailer and `NumberOfBits` times the mean of its two cell
lengths; the frames are the definition's `KeyCode`, its `Start` segments and then its `Repeat` for as long
as needed, an opening segment with no payload joining the frame after it. A frame is what lies between
spaces over 10 ms, so a family that repeats a shorter frame counts those repeats. All 27 long press
versions of the devices in six compiles for a Harmony 700 and a Harmony 650, ten families, measured on
those two models only.[^s308]

Where a code is sent much shorter than its stated length, the Panasonic power codes of
`PanasonicV2 48 Bit` at 134.6 and 136.4 ms against 143.3, the hold can hold fewer frames than would start
inside it at the sent length, as it does on 12 of their 13 records.[^s307] **Unconfirmed**: that the length
is the mean cell rather than anything from 24 to 28 long bits of 48, which only that family separates, and
that the Panasonic codes are not simply counted as whole copies with a floor, which also fits every
record. **Unmeasured**: families with several repeat segments or more than two cells, and whether a hold
shorter than an ordinary press can send fewer frames, which no record needs.[^s308]

**The long press version is the ordinary press's frames cycled to the count**:[^s309] no
lead in, the frames carrying the code's first slot once and the second slot's cycled to the count, each
followed by the gap the press gives it, the last gap getting back the microsecond the press ends in. 26 of
27 rebuild word for word, on the Harmony 650 and 700 only; `longPressBlockOfStatedCode` assumes the
press's frames are the code's walk in order.

**A hold a person states for a command is counted at the length the code plays**, where the catalogue's
held power steps are counted at the lengths the definition states, as Logitech's compiler counts them: the
same frames cycled, as many as it takes for the block to last the hold, so it lasts the hold or more and
less than the hold and its last frame.[^d49] A second on a pulse distance code whose frame
plays 131135 us, where its definition states 143315, is eight frames and 1049081 us; counted as the
compiler counts, it would be seven and 917946 us, short of the second. Read back on a code of each kind:
that one, a frame padded to a fixed length, and a frame followed by short repeat frames.[^d49] Heard on a Harmony 650
on the last kind: a second's hold on a frame followed by short repeat frames sent ten frames, the tenth starting 973.5
ms after the first, the fewest that last the second.[^t-650-tuned-runs]

**On the Harmony 880 and 885 the long press version opens with the device's delay between devices**, as every
code a switch of a device sends there does, [below](#the-delay-between-devices-on-the-harmony-880-and-885), and is
otherwise the same frames: a Panasonic television's power on and off, held a second each in the catalogue, are
seven frames led by its 800 ms, and the catalogue's codes cycled to the count with that silence in front rebuild
both records word for word.[^t-885-power] Of the eight devices of those configurations the catalogue names, this
is the one whose entry holds the key, and its two records are the only power records of seven frames, so this
rests on two records of one configuration.[^t-885-power] Two other devices' power records are six frames, a
LaserDisc player's, which the catalogue rebuilds at its ordinary press, and a DVD player's the catalogue does not
name, where nothing explains the count.[^unchecked]

## How Logitech's compiler spells a block

**These are the generator's conventions**, and a writer that wants byte identity with a compiled
configuration follows them, as `compiledBlockWords` in `compose.ts` does.[^s174] **On the Harmony 880 and 885
two of them are not free**: the player stops a released key at the one microsecond word, and a word below six
microseconds plays as about 65.5 ms, [below](#how-the-harmony-880-and-885-play-a-record).[^t-885-infrared] This
said the firmware plays any legal spelling identically<!--superseded--> before a player was read against it;
whether the other architectures' players read the microsecond is not checked.[^unchecked] With them, a television composed from the catalogue
is block for block what Logitech's compiler wrote for the same codes,[^s174] and respelling every merged
space run of every block reproduces three Harmony One compiles exactly, 492, 415 and 415
blocks.[^s174]

* **Every first block opens with a lead in silence**, 2032 of 2032 across four configurations spanning
  both generator eras: 50 ms on most commands, 500 ms or a second on the ones that get a settling time. A
  held block never leads, 0 of 67.[^s174]
* **A power step without a hold is the ordinary press without its lead in**, the same words otherwise,
  three devices of one compile for the Harmony 650.[^s309] **On the Harmony One the record a power
  transition sends opens with the device's delay between devices instead**, the catalogue's
  `interDeviceDelay`, 100, 500 or 1000 ms, on 8 of 8 catalogue devices of three compiles (six at 500), the
  inter key delay naming it on 1,[^s433] where the Harmony 600, 650 and 700 wait through a delay step
  instead.[^s337] `composeDevice` gives a power step no lead in on both, so a device composed for a Harmony
  One sends its power codes without that silence in front. **Unconfirmed**: how the Harmony One plays it, and
  whether a device needs it. The Harmony 880 and 885 carry a silence of the same kind, and how they play it is
  read, [below](#the-delay-between-devices-on-the-harmony-880-and-885).[^t-885-delay]
* **A duration too long for one word is spelt as maximal 32767 us words with the remainder balanced
  across the last two, smaller half first, and no word below half the maximum**: 50000 is `32767, 17233`;
  40222 is `20111, 20111`; 500000 is fourteen maximals then `20631, 20631`.[^s174]
* **A silence longer than one word is spelt whole**:[^s359] `compiledBlockWords` joins the 32767
  microsecond chunks a definition's literal gap comes in before the rule above spells it, so
  `Microsoft 30 Bit`'s 68643 is 32767, 17938 and 17938, as Logitech writes it in every compiled
  configuration measured that holds it, on the Harmony 880 and 885 family, the Harmony One, the Harmony
  600, 650 and 700 family and the Harmony 300 and 350 family, and not 32767, 32767 and 3109. Only a space of whole chunks is joined; two adjacent biphase half
  cells stay two words, as Logitech stores them.
* **The trailing gap gives up its final microsecond before it is split**, and the microsecond closes the
  block as a 1 us word: `..., 30543, 1`, and the Panasonic family's 74801 is `32767, 21016, 21017,
  1`.[^s309] Carving the last word after the split gives the same words except where the split ends in a
  balanced pair whose total is odd, and there it is wrong: over the configurations with infrared and the
  six power hold compiles, carving first alone fits 1757 blocks on the Harmony 880 and 885 family, the
  Harmony One and the Harmony 600, 650 and 700 family, and carving after alone fits none. The Harmony 525's blocks end in no microsecond at all.[^s309]

## How the compiler wires a device's power

Measured on compiles for the Harmony 650 and 700 only, 17 device instances of 15 catalogue devices, every
power send and delay reproduced by `composeDevice` from the catalogue entry alone; the input state lists
the on transition ends in are not composed.[^s320]

* **The actions are the catalogue's.** A `discrete` device's `Power` variable sends its `on` action going
  from 0 to 1 and its `off` action going from 1 to 0; a `toggle` device sends its one `toggle` action both
  ways, one record and one send list.[^s320]
* **An action of one step is that step's send list itself**: the off transition's operand is the send
  list, `{0x7F, 0x7D, 0x7C}`. **An action of several steps is a list of `0x7F` calls**, one per step in
  order, a step stated more than once being one record and one send list called again: the Knoll
  HDP-1100's off, its power toggle held 500 ms three times, is one list calling one send list three
  times. The only such action in the compiles, so one device.[^s320]
* **The on transition is a list of calls**: the on action's send list, then the device's power on delay
  list, one `0x72`, then one list per input state the catalogue's `onReset` names. **Unconfirmed**: that
  an on action of several steps is called step by step in that list rather than through a list of its
  own, since no compile measured holds one.[^s320]
* **The three delays are the catalogue entry's**, in tenths of a second: the `PowerOnDelay` variable's
  first value is `powerOnDelay`, the `InterDeviceDelay` variable's is `interDeviceDelay`, and the `0x7C`
  after a power step's send is `interKeyDelay`, on every device instance.[^s320]

**The Harmony 880 and 885's compiles send power at a device's ordinary quantity instead**, measured over the 44
power variables of eight configurations of those two models, five 880s' and three 885s', four of them copies of
one account, so 28 distinct devices: the `0x7C` after each power send is 0, 1 or 2, on 26, 60 and 2 of the 88
transitions, and on every one it is the most common quantity of the device's other sends of a record with no held
block, 88 of 88.[^t-885-power] By model, per power variable: on the 880s' 1 on 13 of 24, 0 on 10 and 2 on 1, on the
885s' 1 on 17 of 20 and 0 on 3.[^t-885-power] It is not a function of the code: one DVD player's identical power
records are sent at 1 in one configuration and at 0 in another.[^t-885-power] Of the eight devices of these
configurations the catalogue names, the two whose entry states an inter key delay of 500 ms, a VCR and a
LaserDisc player of one configuration, are sent at 1, and those two are all the evidence that the power send does
not follow the inter key delay here.[^t-885-power] What chooses 0 or 2 is not read.[^unchecked] The record each transition sends is one block,
never with a held part, 88 of 88, a device's on and off records open with the same silence, and every on
transition ends in the device's power on delay, 44 of 44, where no off transition has a wait.[^t-885-power]

## The carrier

**On the Harmony 700 2.8 a software modulator was read**, a loop of cycle counted delays and a mask that
switches the emitter per half cycle, and taken for the carrier.[^s13] Which of it and the hardware drives the
lamp there is not settled: the same image, and the Harmony One's, 600's and 525's, put the capture and compare
module CCP1 in PWM mode[^s91], and on the Harmony 880 and 885 that PWM is the carrier,
[below](#how-the-harmony-880-and-885-play-a-record).[^t-885-infrared] This page said the carrier is made in software, not by a hardware timer<!--superseded-->,
of every Harmony. A configuration states a code's
carrier as a period and an on time in nanoseconds, the on time being half the period: 38 kHz is stored as
26315, truncated rather than rounded.[^s92] A Harmony Touch, which builds its codes itself, rounds instead and
gives 26316 for 38 kHz, [its devices and infrared](../architectures/harmony-touch/devices-and-infrared.md#against-a-compiled-configuration)[^t-touch-engine].

**On the Harmony 650's 0.2 a class 1 record's carrier is the PWM's**, and class 1 is the only class a configuration
holds, [infrared records](../config-format/infrared-records.md#classes). The record loader keeps the period and the
on time as they are stored, nanoseconds, clamping the period at 256000 and nothing below; when a code is sent, the
player of class 1 rounds each to the nearest 250 nanoseconds and sets the timer and the duty of the capture and
compare module in PWM mode from them. So the lamp flickers in steps of 250 nanoseconds: 38 kHz, stored as 26315,
plays at 105 steps, 38095 Hz, the figure the software modulator's arithmetic gives below; 56.3 kHz, stored as 17761,
plays at 71 steps, 56338 Hz, and so does a code learned at 56291 Hz, stored as 17764, its on time 36 steps of the
71[^r-650-carrier]. A period from 65536 nanoseconds up is divided by four with the timer's prescaler set to match,
read on the Harmony 700's 2.8 as well[^s92b]. The same rounding before the timer is found on the Harmony 600's 0.2,
the 650's 0.4, the 665's 0.5 and the 700's 2.8, and on the Harmony 350's 1.4 and the Harmony One's 3.4, and not read
there[^r-650-carrier]. How each flash and pause is then timed is [below](#how-a-flash-and-a-pause-are-timed).

The modulator works from a pair of values in data memory, read in the Harmony 700's 2.8 firmware:[^s13]

```
0x00  u16  carrier period
0x02  u8   carrier on time
```

Both are converted to instruction cycles with `value * 4 / 10`, then a fixed loop overhead is subtracted,
19 cycles for the period and 8 for the on time, clamped at zero. The off time is then `period - on`.[^s13]
The `* 4 / 10` means 4 instruction cycles per 0.1 microsecond, a 4 MIPS core at 16 MHz: 38 kHz is a 26.3
us period, stored here as 263, and `263 * 4 / 10` is 105 cycles, which at 4 MIPS is 26.25 us, 38095 Hz,
within a quarter of a percent.[^s13]

**The unit here is the modulator's, not the configuration's.** The configuration's 26315 nanoseconds
divided by 100 is 263.15, so the two readings agree, the second reached from the configuration side and
the first from the transmit side.[^s92] The division by 100 is the record loader's class 2 arm's, which no
configuration reaches, [infrared records](../config-format/infrared-records.md#classes)[^t-record-class]; a class 1
record's carrier goes to the PWM instead, above[^r-650-carrier]. Not checked on the Harmony One or the Harmony
525.[^unchecked]

*Where the division by 100 happens was written here as not established<!--superseded-->, the class 1 arm not doing
it, until the Harmony 650's 0.2 was read to send a class 1 carrier through the PWM.*

## How a flash and a pause are timed

**On the Harmony One, 300, 350, 600, 650, 665 and 700 a record is played one stored duration at a time by a timer
interrupt, and each switch of the lamp is timed from the moment the timer ran out, not from the moment the switch
was made.**[^r-class1-word] When the timer counting a duration runs out, the interrupt handler takes the record's next
word: a flash writes the carrier's on time into the PWM's duty, a pause clears the duty, six come off the word's duration,
six microseconds if the timer counts microseconds as its setting implies, and the timer is loaded with that duration less the time it has already counted since it ran
out. Where that time is already past, the handler takes the next word at once.[^r-class1-word]

So a switch the handler makes late moves that one edge and no other: the flash or pause before it plays longer by
the delay, the one after it shorter by the same amount, and the rest of the record keeps its schedule. The routine is
the same instructions, its data moved, on the Harmony 600's and 650's 0.2, the 650's 0.4, the 665's 0.5, the 700's
2.8 and the Harmony 350's 1.4, which the Harmony 300 runs as well; on the Harmony One's 3.4 it is the same with one
test more, a flash's duty written only while port B bit 1 is set and zero otherwise.[^r-class1-word] What that line is
on the One, and what can hold the interrupt off while a record plays and for how long, is not read.[^unchecked]

## How the Harmony 880 and 885 play a record

Read in the firmware of the Harmony 885 and of the 880, whose player is the same bytes, and compared with
the Harmony 720's, whose class 1 start, word and stop routines match the 885's; its loader, toggle and
transmitter are not compared.[^t-885-infrared][^unchecked] How the record itself is read, through its own
start, is [infrared records](../config-format/infrared-records.md).

**The carrier comes from the processor's PWM hardware**: the record's period in nanoseconds is rounded to whole
250 ns counts, and on the ten carriers the configurations hold, 36 to 58 kHz, the carrier played is within
0.45% of the one stored.[^t-885-infrared][^t-885-infrared-corpus] **There is no clamp**: a period above 64124 ns, a carrier below about 15.6 kHz, overflows the
hardware's eight bit period and plays another carrier. Truncating or rounding a carrier in whole hundreds of
hertz from 16 to 100 kHz gives the same carrier on the air.[^t-885-infrared] The 250 ns count rests on the
division in the code and the register names of the processor family, which are inferred.[^unchecked]

**Every duration has six microseconds taken off before it is timed**, so a word whose duration bits are 0 to 5,
other than the bare `0x0000` and `0x0001`, wraps and plays as about 65.5 ms: a mark of 0 to 5 us or a space of
2 to 5 us. A word of `0x0000` ends the code, and the bare
`0x0001` is skipped unless the key has been released.[^t-885-infrared] No configuration read holds a word
shorter than 30 us.[^t-885-infrared-corpus]

**A held key stops at the end of the copy on the air.** The player reads ahead of what it sends, and when it
finds the key released it stops at the next one microsecond word, which every once and held block ends in and
no tail does, 5940, 2946 and 0 of 464 block pointers over the configurations read.[^t-885-infrared][^t-885-infrared-corpus]
A held block without that word would go on repeating what had been read ahead. **A tail after a held key goes
out as a second transmission**, the carrier started again.[^t-885-infrared] Whether a tail goes out after a tap,
which the code reads as cut at the once block's last word, is not checked on a unit.[^unchecked]

### The delay between devices on the Harmony 880 and 885

**The codes a device's switching sends open with a silence of that device's own**, as the Harmony One's power
codes open with its delay between devices: every code a state transition or an activity start sends opens with
its device's silence, 200 ms to a second on 80 of the 84 device groups of the sixteen containers read and 50 ms on
the other 4, where every code with a held block opens with 50 ms. The sixteen are copies of six configurations,
so 800 ms is one device of one configuration and 200 ms three devices of another. It is per device: 14 of the 16
containers carry two or three values.[^t-885-delay-corpus] **The remote has one transmitter and starts a code only when the
last one has finished**, so the silence in front of one device's code holds every code after it, to every
device; a `0x7C` holds only its own device.[^t-885-delay] Each silence is spelled as the bullets above give,
`32767, 17233` for 50 ms.[^t-885-delay-corpus] **That this silence is the account's inter device delay is inferred**, from the
Harmony One's closure and this structure; no compile of an account with known delays and no timing on a unit
confirms it here, and why four devices carry 50 ms is not known.[^unchecked]

**A power code is that silence and the press, as one block.** Every record a power transition sends in the
eight configurations of the Harmony 880 and 885 read with their power variables, 88 transitions of 44 power
variables, 28 distinct devices since four of the configurations are copies of one account, is one block with no
held part, and a device's on and off records open with the same silence: 50 ms on 3 variables and 1 distinct
device, 200 ms on 3 and 3, 500 ms on 34 and 20, 800 ms on 1 and 1, a second on 3 and 3.[^t-885-power] **The silence
is the device's, not the power key's**: on the codes of the 41 power variables whose power code opens with more
than 50 ms, every code with no held part opens with that device's silence, 1375 of 1375, every code with a held part
opens with 50 ms, 1140 of 1140, and no held or release part opens with a silence, copies counted each
time.[^t-885-power] With
each device's own silence put in front, the catalogue's power codes rebuild Logitech's records word for word on
seven of the eight devices of those configurations the catalogue names, 14 transitions, the long press version
among them; the eighth's records differ in the code's bits alone.[^t-885-power] That closes how the silence is
spelled and placed, not what value an account gives it, which stays inferred.[^unchecked]

[^s258]: Measured in configurations. [Section 258](../../docs/findings.md#s258)
[^s127]: Measured in configurations. [Section 127](../../docs/findings.md#s127)
[^s348]: Measured in configurations. [Section 348](../../docs/findings.md#s348)
[^r-kreatel-intro]: Measured in configurations. Every record of a `Kreatel IP 22 Bit` set top box in two of Logitech's Harmony One compiles, 56 and 58 records, each of its blocks cut at its gaps and every frame read through the rhythm table, held against the box's catalogue code set: the first frame of the first block is the number one of its commands' keycodes states first, and every later frame of the first block and the held block's one frame the number the same keycode states second; the family's definition in Logitech's catalogue states its start sequence as the first value and its repeat sequence as the second.
[^s258b]: Stated by Logitech, by their service. [Section 258](../../docs/findings.md#s258)
[^s228]: Stated by Logitech, in their catalogue. [Section 228](../../docs/findings.md#s228)
[^s350]: Measured in configurations. [Section 350](../../docs/findings.md#s350)
[^s359]: Measured in configurations. [Section 359](../../docs/findings.md#s359)
[^s361]: Measured in configurations. [Section 361](../../docs/findings.md#s361)
[^s305]: Stated by Logitech, in their catalogue. [Section 305](../../docs/findings.md#s305)
[^s308]: Measured in configurations. [Section 308](../../docs/findings.md#s308)
[^s307]: Measured in configurations. [Section 307](../../docs/findings.md#s307)
[^s309]: Measured in configurations. [Section 309](../../docs/findings.md#s309)
[^s174]: Measured in configurations. [Section 174](../../docs/findings.md#s174)
[^s433]: Measured in configurations. [Section 433](../../docs/findings.md#s433)
[^s337]: Measured in configurations. [Section 337](../../docs/findings.md#s337)
[^s320]: Measured in configurations. [Section 320](../../docs/findings.md#s320)
[^s13]: Read in the firmware. [Section 13](../../docs/findings.md#s13)
[^r-650-carrier]: Read in the firmware. The Harmony 650's 0.2 build: the record loader's class 1 arm at `0x165E4` writes the class to `0x3DD`, compares the period with 256000 at `0x16604` and nothing else, and keeps the period and the on time as two `u16` at `0x3E3`, the address `0x1289C` gives it; `0x126AE` points `0x3E7` at the same `0x3E3` and goes to the class dispatch at `0x11C8A`, which sends class 1 to `0x19650`. There each value has 125 added and is divided by 250 with the divide at `0x1A204`; the period's quotient less one is written to `PR2` at `0x1968A`, the on time's kept at `0x3DF` and written to `CCPR1L` at `0x19768` while a flash plays and cleared for a pause, with `CCP1CON` set to `0x0C`, PWM mode, at `0x196DA`. The instructions from the add of 125 to the call of the divide are at `0x19662` on the Harmony 600's 0.2, `0x1AA78` on the Harmony 650's 0.4, `0x1AC28` on the Harmony 665's 0.5, `0x1AF3E` on the Harmony 700's 2.8, `0x1A3F4` on the Harmony 350's 1.4 and `0x2D9EC` on the Harmony One's 3.4, each followed by its write to `PR2`.
[^r-class1-word]: Read in the firmware. The word routine starts at `0x196EE` on the Harmony 600's and 650's 0.2, `0x1AB04` on the 650's 0.4, `0x1ACB4` on the 665's 0.5, `0x1AFCA` on the 700's 2.8, `0x1A480` on the Harmony 350's 1.4 and `0x2DA78` on the Harmony One's 3.4. On the 650's 0.2 it takes a word out of the buffer at `0x500`, ends the record when the buffer is empty, tests the word's top bit at `0x19764` and writes the on time with `MOVFF 0x3DF,CCPR1L` at `0x19768` for a flash or `CLRF CCPR1L` at `0x19772` for a pause, subtracts 6 at `0x19774`, stops timer 0 at `0x19780`, reads it, subtracts the duration from what it holds and writes the result back to `TMR0H` and `TMR0L` by `0x197A0`, sets `INTCON` bit 2, timer 0's overflow flag, at `0x197A8` where the subtraction leaves no borrow, the timer having already counted the whole duration, and starts the timer again. Timer 0 is set to `0x01` at `0x1A01A`, sixteen bits with a prescaler of 4, so it counts a microsecond if the instruction clock is the 250 ns the carrier's steps are counted in, which is inferred. Over 77 instructions, from 60 before the timer's read to 16 after it, with every address masked, the routine is the same on the 650's 0.2, 650's 0.4, 665's 0.5, 700's 2.8 and the 350's 1.4, and the 600's 0.2 is the 650's at the same addresses; the One's reads `PORTB` at `0x2DAF2` and writes zero to the duty unless bit 1 is set. Each build calls it from a routine its interrupt handler calls at `0x09828`, `0x20828` on the One, after testing `INTCON` bits 2 and 5, timer 0's overflow and its enable.
[^t-record-class]: Read in the firmware. [The test](../../packages/config/test/infrared/recordclass.test.ts)
[^s92]: Measured in configurations. [Section 92](../../docs/findings.md#s92)
[^s92b]: Read in the firmware. [Section 92](../../docs/findings.md#s92)
[^unchecked]: Not checked.
[^s91]: Read in the firmware. [Section 91](../../docs/findings.md#s91)
[^t-885-infrared]: Read in the firmware. [The test](../../tests/harmony_880_885/test_harmony_885_infrared.py)
[^t-885-infrared-corpus]: Measured in configurations. [The test](../../tests/harmony_880_885/test_harmony_885_infrared.py)
[^t-885-delay]: Read in the firmware. [The test](../../tests/harmony_880_885/test_harmony_885_delay.py)
[^t-885-delay-corpus]: Measured in configurations. [The test](../../tests/harmony_880_885/test_harmony_885_delay.py)
[^t-885-power]: Measured in configurations. [The test](../../packages/config/test/families/harmony-880-885/sidekeysdevice.test.ts)
[^t-press-repetitions]: Measured in configurations. [The test](../../packages/config/test/infrared/irframe.test.ts)
[^d49]: Chosen by this project. [Decision 49](../../docs/decisions.md#d49)
[^d61]: Chosen by this project. [Decision 61](../../docs/decisions.md#d61)
[^t-learned-held]: Measured on a unit. [The test](../../packages/config/test/recipe/learning.test.ts)
[^t-650-tuned-runs]: Measured on a unit. [The test](../../packages/bench/test/harmony-600-650-700/tuned-commands-runs.test.ts)
[^t-learned-held-runs]: Measured on a unit. [The test](../../packages/bench/test/learning/learned-held-runs.test.ts)
[^t-learned-held-touch-runs]: Measured on a unit. [The test](../../packages/bench/test/learning/learned-held-touch-runs.test.ts)
[^t-650-repeat-count-runs]: Measured on a unit. [The test](../../packages/bench/test/harmony-600-650-700/repeat-count-runs.test.ts)
[^t-touch-engine]: Read in the firmware. [The test](../../tests/harmony_touch/test_harmony_touch_devices.py)
