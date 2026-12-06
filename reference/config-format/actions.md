# Actions

What a Harmony does when a key is pressed is written in a small instruction language. An **action list**
is a short program: a count and a run of three byte instructions, each an opcode and a sixteen bit
operand. A key press, a state variable changing value, a timer running out and the firmware's own events
each queue an instruction, most often a call of a list, and the remote runs what is queued one instruction
at a time from a queue of forty.

The instructions do a handful of things: send an infrared code, wait before the next code to a device, call
another list, write or test a state variable, enter a screen, look a value up, start a timer, sound a tone.
The variables, value maps and timers they work on are [state.md](state.md); the screens they enter are
[screens.md](screens.md); the codes they send are [the infrared records](infrared-records.md).

This page describes base slot 10, which holds the lists, then the queue that runs them, then each
instruction, and last the interpreter as the firmware implements it.

## Base slot 10: action lists

Each entry addresses an action list, and a list is[^s17]:

```
+0x00  u8    count
       { u16 operand; u8 opcode }[count]
```

So a list occupies `1 + 3 * count` bytes, and the lists are packed back to back: in every configuration
measured, all but exactly **four** consecutive table entries sit exactly `1 + 3 * count` apart[^s17].

| sample | lists | instructions | packed pairs |
|---|---|---|---|
| Harmony 700 user configuration, arch 14 | 8037 | 19651 | 8032 of 8036 |
| Harmony 600 user configuration, arch 14 | 4955 | 12194 | 4950 of 4954 |
| Harmony One user configuration, arch 12 | 4277 | 11640 | 4272 of 4276 |
| Harmony 880 class configuration, arch 8 | 1318 | 3311 | 1313 of 1317 |
| Harmony 525 configuration, arch 9 | 487 | 1043 | 482 of 486 |

The four exceptions per configuration are not noise. The lists are packed into exactly **five contiguous
runs**, so there are four places where the next list is elsewhere entirely; each of those gaps is tens of
kilobytes, never an off by one[^s17]. That agreement is what makes the reading believable rather than
merely consistent: the addresses come from the pointer table and the counts come from the lists, two
unrelated parts of the file describing the same layout. On the Harmony 525 an independent decompiler of the
format reports the same figures, 487 lists with 482 of 486 packed[^s17].

### `0x7F` calls a list by its index

Confirmed on arch 14 from the operand ranges rather than from the firmware[^s26]:

| | Harmony 700 | Harmony 600 |
|---|---|---|
| uses | 2795 | 1465 |
| distinct operands | 1576 | 834 |
| operand range | 52 to 7655 | 23 to 4755 |
| action lists in the configuration | 8037 | 4955 |
| the five runs end at index | 17, 4323, 5147, **7655**, 8036 | 11, 2721, 3154, **4755**, 4954 |

Every operand is a valid index into the table, and the largest is **exactly the last index before the final
run**, on both configurations, at two different values. Operands never reach into that final run at all:
381 lists on the Harmony 700 and 199 on the Harmony 600 are addressed by the table and never named by a
`0x7F`[^s26]. That is a boundary landing on a structure derived from a different part of the file, twice,
which is what makes it a reading rather than a range that happens to fit. An independent decompiler of the
format reads `0x7F` the same way on arch 9 (Harmony 525)[^s26].

**The final run is the mode pages' lists**, which base slot 8 holds. Base slot 8 holds a `u16` reference to
**every** list in the final run and to no list outside it: 381 references covering 7656 to 8036 on the
Harmony 700, and 199 covering 4756 to 4954 on the Harmony 600, a bijection[^s26]. Base slot 8's layout is
read, a leading list and then the mode pages' tagged lists, [Base slot 8](modes-and-keys.md#base-slot-8-the-screen-keys-bindings).

### Every place that names a list, and the lists nothing reaches

Confirmed on arch 14 (Harmony 600, 650 and 700), 22 compiles. A list's index is written at ten kinds of
place, each the `u16` operand of a `0x7F`: an action list's own call; a tagged list's entry, in a mode's key
map, a page list, a page list's second copy and a base slot 9 entry; a timer's instruction at record offset
4; a state transition's at value offset 5; an instruction a screen program queues with opcode 17, operand at
its offset 1; a number sender's three instructions at offsets 5, 8 and 11 and its digit tables; and base
slot 8's leading list[^s362]. `listCallSites` enumerates them and `checkRenumbering` holds a renumbering of
base slot 10 to all of them. Every list a screen program queues is named by that one instruction and by no
other holder, and a page list and its copy hold the same lists, many of them at different table entries, 426
of 700 places on one Harmony 650 configuration. Number senders' places occur on 3 of the 22[^s362].

Lists nothing reaches through any of these, following calls: 126 to 392 per Logitech compile, 6528 lists and
48801 bytes over the 22, none below the wiring's front. Dropping them all and renumbering changes nothing
`compareViews` reads and passes `checkWiring`, `checkScreenRecords` and `checkScreenTexts` on all 22 and
`checkFirmwareScreens` on the 21 it reads[^s362].

## The action queue holds forty instructions

**A list is not interpreted in place.** It is spooled whole into a ring of 120 bytes, which is exactly forty
three byte instructions, and the main loop then executes one instruction and rotates whatever that
instruction pushed from the tail of the ring to its head. So a `0x7F` runs its sublist **next** rather than
after everything already queued, the ring holds the call stack, and its depth is bounded by nesting rather
than by a list's length[^s238]. Read in the firmware of arch 12 (Harmony One), arch 14 (Harmony 600, 650 and
700) and arch 9 (Harmony 525)[^s238][^s254], and of arch 8 (Harmony 880 and 885), where the ring's start, its
wrap and the full test's literal close on forty a fourth time[^t-885-queue].

**Every push into a full ring is discarded with no error.** All three push routines test the count first and
return, and the two that report anything are called from code that ignores the answer. The ring is shared: a
key press, a state change, a display band announcement and an action queued by the host over USB push into
the same forty slots a running activity occupies[^s238]. On arch 14 the host queues one through command
state `0x34`[^s326]. **On arch 8 an instruction whose three bytes are all zero is never pushed at all**: both
instruction pushes test for it before they test for room, and the event push writes opcode `0x1F`, so
`0x00 0x0000` from a list takes no slot there, [below](#opcodes-below-0x65-the-operand-is-a-second-opcode-field)[^t-885-actions]. **So does the instruction append of the
Harmony One's 3.4 and of the Harmony 600, 650, 665 and 700's 0.2, 0.4, 0.5, 2.5 and 2.8**, the one a list call and a
state transition both go through, its all zero test before its room test; whether that holds for every other push
into the ring on those builds is not read[^t-transition-walk].

So a configuration states an implicit demand, the deepest its own lists go, and a configuration whose demand
exceeds forty is one the remote accepts and silently does less than[^s238]:

| | deepest run of any list |
|---|---|
| the configurations carrying a long hand authored sequence or fifteen devices | 35 |
| every other Harmony One configuration | 22 |
| Harmony 700 | 18 |
| Harmony 890 and Harmony 600 | 14 |
| Harmony 880 and 885, sixteen containers of six configurations | 13[^t-885-queue-corpus] |
| Harmony 525 | 9 |

**On the Harmony 525 the ring's three constants close on each other**: its base, its end and a wrap constant
of `0x78`, which is forty instructions, read on an architecture with a different register map from the
Harmony One's, so forty is measured twice with nothing in common[^s254][^s255]. The addresses are in
[the Harmony 5xx memory page](../architectures/harmony-5xx/memory.md).

Nothing measured overflows, so forty is a limit for what a writer produces rather than a description of the
configurations. `packages/config/src/container/queue.ts` computes it and `assertQueueFits` refuses; the figure it reports
follows `0x7F` only and is therefore a lower bound, since a write to a state variable also pushes[^s238].
**The rail carries over to arch 8 (Harmony 880 and 885) unchanged, as the same floor**: its main loop
executes one instruction and rotates what it pushed, as the Harmony One's does, and the model's peak for each
of the sixteen containers read, six configurations, is 13. There the model also counts the all zero
instructions the firmware never queues, and runs a deferred instruction's call at once where the firmware
releases it later, which nothing here bounds in either direction[^t-885-queue][^t-885-queue-corpus].

## A sequence is one action list of calls and per device pauses

A sequence is what a person builds in Logitech's software as "press these commands with these pauses
between them", bound to one key or screen button. Logitech's compiler writes it as one list. Confirmed on
arch 12 (Harmony One) from four compiles of one account holding the same two sequences, five of each
compile's six lists reproduced instruction for instruction from the account's statement of their
steps[^s327]; on arch 14 from a Logitech compile for a Harmony 650 holding one sequence, for the shape, the
pause's devices and order, and a 20 second pause as one `0x7C`[^s343], and from a second on the same model
for the screen copy and the record a command sends[^s349]. The send's quantity is still inferred on arch
14[^s327].

On a Harmony 650 the composed form runs as written: one press sent the three commands with the two pauses,
2 and 20 seconds, between them[^s342]. **A pause holds every device it names, and so the whole activity**: a
key pressed during the 20 second pause, Volume Up to the receiver, was sent only when the pause ended[^s342].

| step | what a list holds |
|---|---|
| a command | one `0x7F` call of that command's send list `{0x7D, 0x7C}`, whose `0x7C` is the device's **inter key delay** in tenths, so a device at 200 ms calls lists at 2 where its device mode keys call lists at 1[^s327]. The send is a single block record of its own where the key's is two blocks |
| a pause | one `0x7C (group << 8) \| tenths` per device the **activity** switches on, in the order its start switches them on, whatever device the neighbouring steps send to. Four of four compiles, three of them with the devices renumbered[^s327] |
| a pause of 20 seconds | one `0x7C` of 200 per device, not runs of 100[^s327] |
| two pauses in a row, and a pause at the end | kept as written, not merged[^s327] |

**The record a sequence's command sends.** On arch 14, measured on the Harmony 650 alone, it is the key's
**one block copy**: its first block less the opening silence, two words of 50 ms on all 407 two block records
of the Harmony 650 compiles measured, at the same carrier, with no held block and no tail. It is the group's
own copy where the configuration holds one, which one Logitech compile holds for 97 of its 407 two block
records and for none twice, and otherwise one the compiler adds to the group, numbered among the group's
records[^s349]. `composeSequence` makes the same record, appended at the group's end, and on arch 12 sends the
record named. A single block copy opens on arch 12 (Harmony One) with its device's delay between devices, 500
or 1000 ms, and on arch 14 (Harmony 600, 650 and 700) with no silence, where the wait is the delay step
below[^s337].

* **One send list per distinct command**, shared by every step and every copy that sends it[^s327].
* **One copy of the list per binding.** On arch 12 a screen button's copy opens with the click
  `0x75 0x0FCA` and has the page's second copy; a key's copy has none[^s327]. On arch 14 the screen copy is
  the key's, no click, and the page's second copy is a second list of the same body, seen on the Harmony
  650[^s349].
* **On arch 14 every send list opens with its delay step**, and a send list a sequence needs that the compile
  lacks, a code with no list at the quantity asked for, is three lists: the send, its private load, and its
  private condition calling the device's one shared delay list[^s287].
* **A copy can carry one extra call at the front**, the command the same key sent before the sequence was
  bound to it. Not composed[^s327].
* **A sequence inside an activity's start does not exist**: Logitech's schema gives an activity's enter
  actions as a command, a channel or a delay, and no compile holds one[^s327].
* **The limit is the action queue**, `assertQueueFits`: a sequence is spooled whole, so 11 commands and 14
  pauses on a three device activity is 53 instructions, past the forty, inside the 25 step limit Logitech's
  editor states. `composeSequence` refuses it[^s327][^s238].

## Sending, and waiting for a device

### `0x7D` sends an infrared code

Confirmed on 15<!--fact:user_configs--> user configs across four architectures. The operand is
`{ u8 group; u8 index }` into base slot 5's table of infrared records, and **the set of distinct operands is
exactly the set of valid `(group, index)` pairs**: every record is reached and nothing outside the table is
named, 4147<!--fact:ir_references--> records and 4147<!--fact:ir_references--> distinct operands over the
15<!--fact:user_configs--> user configs. Onto rather than one to one, since a record can be sent from more than
one list[^s33].

`0x7D` appears in exactly one list shape per configuration, `{0x7F, 0x7D, 0x7C}` on arch 14 and
`{0x7D, 0x7C}` on arch 8, 9 and 12, and in all 4267<!--fact:send_lists--> of those lists the `0x7C` operand's
high byte equals the `0x7D` operand's[^s33]. So the grouping is shared between the infrared table, `0x7C` and
`0x7D`.

**A writer must emit the pair, and a bare send is not a smaller version of it.** A list of `0x7D` alone sends
from a key press and sends **nothing** when an activity's state transition runs it, and adding the `0x7C` for
the same device fixes it[^s278]. So the shape above is a rule and not a habit. Measured on arch 12 (Harmony
One) only; the firmware's reason is unread. On arch 14 every send list also opens with a `0x7F`, a delay step
of three lists, which the composer emits[^s287]. On arch 8 (Harmony 880 and 885) no send list opens with one:
all 5917 lists holding a send in the sixteen containers read, six configurations, are exactly `{0x7D, 0x7C}`, the `0x7C` naming the
send's group[^t-885-actions-corpus]. Nothing in that firmware's infrared path reads where an entry came from,
and whether a bare send from a transition transmits there is not checked[^t-885-actions][^unchecked].

**The `0x7C` beside a send is a count of tenths, not an identifier.** It takes seven values across the
configurations, `0, 1, 2, 3, 4, 5, 10`, and is 1 in most sends. An identifier would have to separate the
records of a group, the largest group holds 111, and the firmware caps this field at 100[^s140]. On a device
freshly added from Logitech's catalogue the value is one of three, measured on 18 device instances of six
arch 14 compiles: 1, the catalogue entry's `interKeyDelay` in tenths, or its `inputDelay` in tenths, which adds
a value of 20 the user configurations do not hold. Every command has a list at 1. The power transitions'
sends are at `interKeyDelay`; on seven of the instances so is a second, uncalled list for each digit 0 to 9,
which the Barco 6300 and the Pioneer DEH-P47DH do not get at the same `interKeyDelay` of 5; and on three a
second list for some input commands is at `inputDelay`, which four others with input commands do not
get[^s320]. What decides the digit and input copies is not established. A device in a user configuration may
carry delays its owner edited: one Harmony 650 configuration has 10 lists at 4 on a device the catalogue
states with an `interKeyDelay` of 1[^s320].

On arch 16 (Harmony 300 and 350) the cover is exact rather than onto: every record is sent and no two sends
name one record, [the architecture's memory page](../architectures/harmony-300-350/memory.md)[^s261].

Read with `gspm.ir_reference` and `gspm.ir_references`.

### `0x7C` is a per device delay in tenths of a second

Confirmed on four architectures and on two firmware images. The operand is `{ u8 group; u8 value }`: the group
is an infrared group, and in 21882 uses across twelve containers it is always one the configuration's infrared
table has[^s70]. The value is 0 to 100 in those twelve, and Logitech's compiler writes 200 in one instruction
for a sequence's 20 second wait on the Harmony One, twelve times in one configuration[^s327].

**It is a delay, in tenths of a second.** Logitech's service compiled a configuration for the same three
devices twice, once for a Harmony One and once for a Harmony 600, and arch 14 states a device's power on delay
in a state variable whose unit its own screen spells out in tenths. The two agree device for device, 3 of 3,
so the operand is tenths of a second and 450 is 45 seconds[^s235]. Where each architecture keeps a device's
power on delay is [state.md](state.md#a-devices-delays): on arch 8, 9, 12 and 16 it is one of these
instructions, at the top level of the list a device's `Power` variable runs on its 0 to 1 transition, where the
nested list that sends the code carries its own `0x7C` of value 1, so a reader must stay at the top level.
`powerOnInstructions` in `packages/config`.

**How the firmware queues it.** `0x7C`'s handler is `0x7D`'s handler with one bit set: `0x13102` against
`0x130E0` on the Harmony 700, `0x26F96` against `0x26F74` on the Harmony One, sharing a worker. Both hand the
operand to the same infrared queue, a circular buffer of 30 bytes holding `{ u8 tag; u8 value }` entries where
the tag is `kind << 4 | group`; `0x7C` sets bit 6 of the group byte, which marks the entry as a quantity
rather than a send, and asks for priority 1 where `0x7D` asks for 2[^s70]. On the Harmony 700's 2.8 a quantity
folds into the last entry of the queue when the tag matches: the larger value wins and the smaller is dropped.
**The fold is refused when the queued value is already 100**, which pushes a second entry instead, and that is
what makes a quantity above 100 expressible at all[^s70]. The fold stops at 100 and does not cap a single
instruction. One instruction above 100 is waited in full on a Harmony 650 too, whose build does not fold at all,
below: a pause of one `0x7C` of 200 per device held it for its 20 seconds,
[above](#a-sequence-is-one-action-list-of-calls-and-per-device-pauses)[^s342]. Arch 12 (Harmony One) is not
measured for this[^unchecked]. This paragraph stated the fold without naming a build until the Harmony 650's 0.2
was read.

**The Harmony 600's and 650's 0.2 builds do not fold.** Their `0x7C` is their `0x7D` with bit 6 of the group
byte set, as on the Harmony 700, into a ring of 30 bytes, but the worker both call checks whether the ring
is full and then pushes, comparing nothing with what is already queued, so each `0x7C` is an entry of its own.
Since a quantity counts down only while no earlier entry names its device, below, two
in a row for one device are waited one after the other and **add up**, where the Harmony 700's 2.8 keeps the
larger[^r-650-send-wait]. The Harmony 650's 0.4 and the Harmony 665's 0.5 test bit 6 and compare with 100 in
their worker, as the 2.8 does, so they fold; their drain is not read[^r-650-send-wait][^unchecked].

**The Harmony 880 and 885 do not fold.** Their `0x7C` is their `0x7D` with bit 6 of the group byte set, into
a ring of 30 bytes, but the push compares nothing with what is already queued, so each `0x7C` is an entry of
its own[^t-885-actions]. Whether the queue's drain then counts consecutive ones for a device down one after the
other, so that they add up, is not read[^unchecked]. One configuration spells a power on delay of 320 as four,
100, 100, 100 and 20, which is 32 seconds if a unit is a tenth of a second there, not established for that
platform[^t-885-actions-corpus][^unchecked]. A
`0x7D` or `0x7C` that does not fit is put back and runs again on the next turn, so the interpreter waits for
the transmitter rather than losing it[^t-885-actions].

**The Harmony 300 and 350's 1.4 image queues it the same way**: its handler at `0x12026` is the send's at
`0x12004` with bit 6 of the group byte set, priorities 1 and 2, the ring 30 bytes, the fold refused at 100,
and a tick that counts a quantity down only while no earlier entry names its device[^t-harmony-350-delay].
How fast that tick runs, and so whether a unit is a tenth of a second on this image, is not read[^unchecked].

Two rules follow for a writer. No single `0x7C` of a power on delay on arch 8, 9 or 12 exceeds 100, and arch
14 and one arch 8 configuration spell larger ones out as several[^t-885-actions-corpus]. This said no inline
power on delay on those three exceeded 100 until a Harmony 880 Pro's 320 was read. So a delay
above 100 is spelled out as the configurations do, while a sequence's pause is
written whole as Logitech's compiler writes it[^s327]. And a configuration can hold at most **sixteen infrared
groups**, because the tag's low nibble carries the group; the configurations top out at seven[^s70].

**How a larger value is spelled out.** On arch 14 every use is in one of two shapes: lists made of nothing but
`0x7C`, or as the third instruction of `{0x7F, 0x7D, 0x7C}`. Other architectures also use it bare, a power on
delay and a sequence's pause among them. In a pure list of length `k`, every operand but the last has low byte
100 and the whole list keeps one group, so it reads as `(k - 1) * 100 + n`[^s29]:

| length | lists per group | remainders | value |
|---|---|---|---|
| 2, 3, 4 | 100 each | 1 to 100 | 101 to 400 |
| 5 | 50 | 1 to 50 | 401 to 450 |

The union is 101 to 450 per group, contiguous, each value once, and 450 is also the top of the delay
variables' range, reached from a completely different direction[^s29].

**What the delay delays is the next code to that same device, and nothing else.** Three consumers drain the
queue and two of them ask one shared helper the same question, "is there an earlier entry naming this
device": the picker emits a send only when the answer is no, and the tick subtracts one from a quantity only
when the answer is no. So the queue is ordered **per device** and never globally. The scan is `0x13204` on the
Harmony 700 and `0x2706A` on the Harmony One, and it reads identically on the two but for the kind mask, `0xF0`
against `0xE0`; the picker is `0x1338A` and `0x2711C`, the tick `0x13706` and `0x27318`[^s236]. On the
Harmony 650's 0.2 the scan is `0x11EA2`, the picker `0x12030` and the tick `0x122B6`, the tick running once in a
hundred passes of a timer routine, and they read the same way[^r-650-send-wait]. Four consequences:

* **A send's own quantity is waited after its code, before the device's next one.** The tick leaves a quantity
  alone while the send queued ahead of it is waiting or going out, so its wait starts when that code has
  finished, and it holds whatever that device queues next: a send, a pause, a delay step. Nothing else ends it,
  neither the end of the list, nor the end of an activity's start, nor a key pressed later, and a quantity whose
  device sends nothing more before it runs out is never felt. Read on the Harmony 650's 0.2[^r-650-send-wait]; the
  Harmony 700's and the Harmony One's tick asks the same question[^s236], and whether their send's entry stays
  queued while its code goes out is not read[^unchecked].

* **A power on delay an activity cannot show is not a defect.** 37<!--fact:delay_unfelt--> of
  129<!--fact:delay_pairs--> pairs of an activity and a device it switches on send that device nothing after the
  power code, so those delays run down in the background and are never felt; 13 containers hold both kinds at
  once. `powerOnDelayReach` in `packages/config` is the measurement[^s236b].
* **Two devices never wait for each other.** An activity's power codes go out one after another whatever their
  delays are, because each delay only guards its own device's queue[^s236].
* **The quantity is a duration and not a repeat count**, settled by the tick decrementing it once per tick
  regardless of what is being transmitted, which is independent of the unit's calibration and agrees with
  it[^s236].

Measured on a Harmony One both ways round: raising a television's delay to ten seconds in an activity that sends
it one command changed nothing observable, and raising the receiver's in the same activity, where an input
change follows, moved its gap from about six seconds to about ten[^s236c]. Changing a delay is a same length
edit and still erases two 64 KiB blocks, because the trailer checksum moves with it,
[the container](container.md#the-trailer-checksum)[^s237].

Arch 12 masks the kind with three bits and the device with four, so bit 4 of a tag belongs to neither field,
where arch 14 gives it to the kind. What it is for is not established, and no configuration can say: the group
is what fills those bits and none has more than seven groups, so bit 4 is never set[^s236].

### On arch 8 the remote sends nothing more until the configuration answers

**Read on arch 8 (Harmony 880 and 885).** The infrared queue's state, 0 idle, 1 only delays left, 2 codes
waiting, 3 transmitting, is kept in **state variable 17**'s byte, written directly so that variable's
transitions never fire. Every change of it raises **event `0x2D`** at the head of the action queue and holds
the transmitter, which does nothing until the configuration runs **`0x07 0xFFFA`**. The firmware goes on
without the answer only when the event could not be queued because the action queue was full[^t-885-actions].
Only a start clears the hold otherwise. So a configuration that leaves event `0x2D` unanswered on a screen
leaves the remote unable to send its next code until something runs `0x07 0xFFFA` or the remote restarts.

**Every configuration answers it, sixteen of sixteen**, which are six configurations, several read more than
once: handler set 1, which the list base slot 8's leading list calls pushes before any other set, binds the
event to `0x07 0xFFFA`, and all modes but thirty per container bind it to a screen program that switches on
variable 17 and then queues `0x07 0xFFFA`, 2351 of 2831 modes; the thirty bind nothing at all and fall to the
handler sets[^t-885-actions-corpus]. That a set pushed first is consulted last is read on other platforms and
not on this one[^unchecked]. Whether the program draws the sending mark the Harmony 600, 650 and 700 show from
the same variable[^s369], and whether arch 12 and arch 14 hold their transmitter the same way, are not
checked[^unchecked].

**The interpreter adds no delay of its own between devices**: only `0x7D`, `0x7C` and the deferred instruction
below call the infrared queue's push[^t-885-actions]. How the queue's drain orders entries by device on that
platform is not established[^unchecked]. **The codes a device's switching sends open with a silence of that
device's own** instead, and since the remote sends one code at a time it holds every later code,
[sending](../infrared/sending.md#the-delay-between-devices-on-the-harmony-880-and-885)[^t-885-delay]; that this
silence is the account's inter device delay is inferred and not checked[^unchecked].
This said where it goes was not established<!--superseded-->.

### `0x7A key; 0x6C value` saves a delay on the remote, arch 14

Confirmed on three arch 14 containers. Every `0x6C` is the second half of `[0x7A key, 0x6C value]`, and the list
holding the pair is those two instructions and nothing else, 7552 of 7552. Arch 8, 9 and 12 do not use the
opcode[^s71].

```
0x7A key          load the sixteen bit accumulator with a key naming a device
0x6C value        store value under that key in the remote's settings store
```

**These lists are the save cases of the delay variables' value maps**, [state.md](state.md#on-arch-14-a-delay-saved-on-the-remote-wins):
bit 15 of the value selects the inter device table rather than the power on one, and the key names the
device[^s303]. That is what the counts showed before it was read. 2832 of the Harmony 700's 8037 lists and 1888
of the Harmony 600's 4955 are pairs of this shape; partitioned by the key they form six groups on the 700 and
four on the 600, one per device and as many as there are infrared groups, each of exactly **472** lists, and
every group carries the **same 472 values** once each, identical on both remotes[^s28][^s71]:

```
451 values  0 to 450, contiguous, a power on delay
 21 values  0x8000 to 0x8014, which is 0 to 20 with bit 15 set, an inter device delay
```

So most of an arch 14 configuration's base slot 10 is the complete cross product of its devices with the two
delay ranges, one list per pair[^s28]. Arch 12 has an analogous pair, `{0x75 a; 0x7E b}`, with one group and a
value set that is neither the same size nor contiguous, so the structure does not transfer as it stands[^s28].

## Opcodes below `0x65`: the operand is a second opcode field

**`0x07`, `0x0F`, `0x1F` and `0x3F` never carry an operand below `0xC000`, and every other opcode in the
inventory does.** 14565<!--fact:high_band_uses--> uses of the four, no exception, in
15<!--fact:user_configs--> configs holding 85962 instructions between them[^s31].

| opcode | operands, signed | distinct | uses |
|---|---|---|---|
| `0x07` | `-14` to `-1` | 12 | 4587 |
| `0x0F` | `-192` to `-29` | 10 | 91 |
| `0x1F` | `-6400` to `-241` | 247 | 5329 |
| `0x3F` | `-16384` to `-2510` | 48 | 374 |

The operand is not a reference: it is **the rest of the opcode**. Below `0x65` the dispatcher stops testing the
opcode after five ranges and tests a byte of the operand instead, the **high** byte for opcodes from `0x1F` up
and the **low** byte below it, and `0xC000` is simply the bottom of the lowest band it tests[^s72]. Carry the
operand through unchanged, because renumbering it changes the instruction. No value is ever carried by two of
the four, and the band is not exclusive in the other direction: `0x7A` and `0x79` also reach above
`0xC000`[^s31].

`0x07` and `0x0F` draw from a **vocabulary fixed per architecture**: both configurations of arch 14, of arch 12
and of arch 8 give byte identical sets. `0x07` is `-14, -13, -11, -10, -9, -4, -3, -1` on arch 14 and
`-10, -9, -8, -7, -5, -4, -3, -1` on arch 12 and arch 8. `0x1F` and `0x3F` keep most of their values across a
pair and add configuration specific ones[^s31].

**The four opcodes are floors, not values**: the dispatcher compares the opcode against `0x3F`, `0x1F`, `0x0F`
and `0x07` in descending order, so `0x20` reaches the same handler as `0x1F` and `0x40` the same as `0x3F`.
Every configuration emits only the four canonical values, and a writer should keep to them[^s108]. **Only five
opcodes occur below `0x65` at all**, `0x00`, `0x07`, `0x0F`, `0x1F` and `0x3F`, one per range and each the top
of its own, which is `2^n - 1`[^s73].

**Opcodes below `0x07` do nothing**: the dispatcher returns before reading the operand, and the 3053 `0x00`
instructions all carry operand zero, so they are three zero bytes an emitter must keep[^s72]. **On arch 8
(Harmony 880 and 885) those three zero bytes never reach the queue from a list**, because both of its
instruction pushes drop an all zero instruction, so there `0x00 0x0000` occupies no slot and an instruction that skips "the next one" skips
whatever is queued after it. An opcode `0x01` to `0x06` with any operand is spooled and does nothing there,
the dispatcher leaving before it reads the operand; that `0x01 0x0000` behaves so on a unit is not
checked[^t-885-actions][^unchecked].

**`0x3F` with a high byte in `0xD0` to `0xDF` is a six byte instruction**: the handler pops **one byte** off the
queue per call, three calls, so the instruction's second half is an ordinary instruction read as data, `0x7F` in
55 of its 75 uses, `0x7E` in 19 and `0x72` once[^s73]. Every one of the 75 heads a **two slot list**, so the
whole list is the one instruction, and a reader has to skip the second half rather than report it as an
instruction of its own[^s139]. `takesFollowingSlot` in `packages/config/src/container/actions.ts` is the predicate; a byte
level reader still returns both slots, because an emitter reproduces the argument.

**On arch 8 (Harmony 880 and 885) it defers its argument until the infrared queue has sent what is ahead of
it.** It takes the next instruction off the action queue without testing that one is there, and puts both
into the infrared queue as one four byte entry, which the queue's drain later hands back to the action queue's
tail[^t-885-actions]. When, the low nibble of the high byte selects; by the reading of the drain, which no test
asserts, nibble 0 is released once nothing but delays and finished sends is ahead of it[^unchecked]. All 77 uses
in the sixteen containers read are `0x3F 0xD000` heading a two slot list whose argument is a
`0x7F`[^t-885-actions-corpus], so by that reading the list called runs once the codes queued before it have
gone out, without waiting out the power on delays.

### What the bands are

Every branch of both dispatchers is followed to its `RETURN`[^s73]. What a codec needs from them:

| opcode | band, on | what the bands are |
|---|---|---|
| `0x1F` | operand high byte | a register machine: a byte register, a sixteen bit accumulator, load and arithmetic on each, and load and store against the base slot 13 state variable table; timers, band `0xEB` to start and `0xEA` to cancel, [state.md](state.md#base-slot-12-the-timer-table) |
| `0x07` | operand low byte | thirteen operations with no argument: a push and pop stack, timer cancellation, clock and state variable reads |
| `0x0F` | operand low byte | peripherals and the **flash journal**, plus register moves. Its `0xE0` band appends bytes to a region of the external flash on arch 14[^s108], and on arch 8 to the log area base slot 2 declares, wherever that is, [below](#where-an-action-list-makes-the-remote-write)[^t-885-log] |
| `0x3F` | operand high byte | four bands, one of which is the six byte instruction above |

Bands the firmware tests and then ignores are part of the specification, not gaps: `0x1F` below `0xE0`; `0x0F`
bands `0xF0` and `0x50` to `0x7F` **on arch 12 and arch 14**; and, on arch 14, `0x3F`'s `0xF0` nibbles 3 and 5, which the
configurations use 84 times for the last alone[^s139] and which are the Harmony One's sound gate and screen
sensitivity, [its firmware](../architectures/harmony-one/firmware.md#the-0x3f-band-0xf0-what-the-remote-keeps-of-the-settings-set-on-it). **On arch 8 (Harmony 880 and 885)** the ladders are their
own: `0x3F` tests `0xF0`, `0xE0` and `0xD0` and nothing below, and its `0xF0` band acts on nibbles 0 to 2 only;
`0x0F` tests `0xF0`, `0xE0`, `0xD0`, `0xC0`, `0xB0`, `0xA0`, `0x80` and `0x70`, with no `0x40` band; and `0x07`
tests `0xFF` down to `0xF6` one by one and ignores everything below[^t-885-actions]. **The power down there is
`0x07` with an operand low byte of `0xF6`**, the one call of the power down routine, which waits in a loop and
restarts the remote on a wake,
[the platform's firmware](../architectures/harmony-880-885/firmware.md#restarting)[^t-885-actions].

**Three structures here are not one table across architectures**, and a band must not be ported between them:

* **`0x3F`'s lowest band is `0xB0` on arch 14 and `0xC0` on arch 12, and the routines differ**[^s73]. On arch 8
  it is `0xD0`, which is the six byte instruction[^t-885-actions].
* **The opcode block `0x65` to `0x6E` is arch 14 only**, below[^s107]. On arch 8 it is not even tested: those
  opcodes reach the `0x3F` bands[^t-885-actions].
* **`0x0F`'s bands differ on arch 9 (Harmony 525)**: the band at `0x60` is a real arm there and inside the no-op
  range on arch 12 and arch 14, the band at `0x40` is the reverse, `0xD0` is tested and ignored on arch 9 alone,
  `0x90` is gated on a port bit that no other ladder tests, and the ignored bands there are `0xF0`, `0xD0`,
  `0x70` and everything below `0x60`[^s139].

**`0x1F` band `0xFC` is how the firmware raises its own events.** The dispatcher's arm for it does nothing, and
the instruction never reaches the dispatcher: the fetch tests for opcode `0x1F` with operand high byte `0xFC`
first, on all four architectures, and delivers the low byte to the innermost active handler that accepts it
instead. No configuration emits one[^s104].

### On arch 14, `0x1F` band `0xE9` sets the screen's light and a second light

**A screen light list's `1F E9xy` names a light and a state.** The high nibble of the low byte picks the light:
0 is the **screen**, whose backlight it sets, and 1 is a **second light**, driven from parameter group 3. Bits 1
to 3 are the state: 0 and 1 are off, 2 to 5 a level, the screen's from parameter group 1 and the second light's
from group 3, each the group's first to fourth value; 6 is taken as 4; and 7 is taken as 6, and so as 4, while
that light is lit, and changes nothing while it is dark. Bit 0 chooses the routine that sets the level: clear,
the level is set at once; set, a second routine steps to it one level at a time, waiting between steps for a
value read from parameter group 0 for the screen and group 2 for the second light, a fade by that reading, not
followed to its end. A nibble above 1 does nothing[^r-e9-lights]. On the 2.8 and 0.2 builds the state and the
level are kept in the firmware's state variables, the screen's in variables 10 and 11 and the second light's in
12 and 13[^r-e9-lights][^s392].

**The second light is the keypad's backlight, seen on a Harmony 700 on 2.8**: with the screen dark, Help lit the
screen and left the keypad dark, and Exit lit both[^r-second-light-seen]. Help is one of the keys whose press leaves
the second light off and Exit is not, below. On a Harmony 600 on 0.2 the keypad lit with the screen when a remote
whose configuration has the tilt sensor on was picked up with its screen dark, which agrees and does not separate the
two lights; Help was not tried on a 600[^r-tilt-runs]. This said that the second light is the keypad's was
inferred, not seen<!--superseded-->, until the 700 was watched. A key press turns it on, except on
eleven keys, scan codes 1 to 5, 7 to 9, 11, 34 and 35, which light the screen alone[^s347]. By [the keys
page](../remotes/harmony-600/keys.md#what-the-drawing-does-not-yet-carry) they are the four keys beside the
screen, 2, 8, 9 and 34; Help above it, 3; the activity keys above it, 5, 1 and 7, the last by elimination, and
4, which More Activities is taken to be, not measured; and 11 and 35, whose keys are not measured. The centre
key below the screen, 25, is not among them, and every keypad key whose scan code is measured turns the second
light on. The manuals name a keypad backlight and say a pick up lights "the display and buttons", [the Harmony
600's hardware](../remotes/harmony-600/hardware.md), and the screen's own light is nibble 0, so by elimination
the second light is the keypad's, which the keys around the screen leaving it dark agrees with, and which the
700 then showed.

So the instructions Logitech's compiles of these models carry, on every one measured, read: a key press
`1F E90C`, the screen at its third level, and except on those eleven keys `1F E918`, the second light at its
third; the screen light timer's list `1F E910`, the second light off; the list it then runs `1F E903`, the
screen faded out, unless an infrared code is still going out, when it waits two seconds and asks again; and the
light off timer ten seconds later `1F E900`, the screen off once more[^s347][^s360]. What a person sees, and
which timer is which, is [state.md](state.md#base-slot-12-the-timer-table).

**Where it does not act, and the panel.** On the 2.8 build the state and bit 0 are forced to 0, off, while a
flag at `0x10B` is set, which two cases of one byte switch set and clear; the screen's routine is skipped while
a byte at `0xE10` holds 2; and each light's routine forces both to 0 once five measurements in a row have
read below 2200 with `PORTB` bit 1 clear. The 0.2 build has the first two, at its own addresses, and not the
third. Neither the flag nor the byte is read further[^r-e9-lights][^unchecked]. The screen's routine also sends
the display controller one byte, `0x10` when it goes off and `0x11` when it comes on, which in the standard
panel command set are sleep and wake; that they are is inferred from that standard. On 2.8 the byte goes out
only while a byte at `0x3D2` is 1 or 2, not read further; 0.2 sends it with no such test[^r-e9-lights].

Read on the Harmony 700's 2.8 build and the Harmony 600's 0.2 build. On 0.2 the screen's routine is 2.8's,
states 6 and 7 and both setters included, without the low measurement guard; the second light's has no case
for states 6 and 7, sets its level through one routine whatever bit 0 says, as a pulse width output where 2.8
drives pulses, and has no low measurement guard either[^r-e9-lights][^s392]. The Harmony 650's 0.2 build is the
600's program, [the platform's firmware](../architectures/harmony-600-650-700/firmware.md), and not read for
this; the 650's 0.4 and the 665's 0.5 are not read[^unchecked].

### On arch 14, `0x3F` band `0xF0` nibble 1 arms the tilt switch

**`3F F101`, the instruction MyHarmony's tilt sensor setting adds, arms what that setting names.** It sets the
firmware's state variable 7 to 1. While that variable is 1, the firmware enables an external interrupt, `INT2`,
before the processor sleeps, so an edge on its pin wakes it; and a check in the main loop, finding the
interrupt's flag set while the variable is 1, raises the configuration's event `0x17`, clears the flag and sets
the variable back to 0[^r-tilt-arm]. That `INT2` is the tilt switch is inferred from the setting that adds the
instruction, no pin having been traced; the firmware sets it to a falling edge, and a pick up makes one, by the runs
below[^unchecked][^r-tilt-runs]. With the setting on, Logitech's compiles bind `0x17` in base slot 9's entry 2
to a list that does what a key press does to the lights and then runs `3F F101` again, and the light off timer
runs it too, so the remote is armed again each time; with it off, nothing binds `0x17` and nothing runs
`3F F101`[^s346][^s347]. **The firmware arms it once itself at every start**, after the state variables are
seeded, whatever the configuration says[^r-tilt-arm]. So with the setting off the first edge after a start
raises an event nothing answers and disarms it, whether it wakes a sleeping processor or comes while it is
awake, since the processor sets the flag whether or not the interrupt is enabled; no edge after it wakes the
processor. On 2.8 the check runs on every third pass of the main loop, and not at all while a USB host has
addressed the remote[^r-tilt-arm].

**Both builds did so on a remote**, a Harmony 600 on 0.2 and a Harmony 700 on 2.8, each given one configuration
with the setting off and then one with it on, which differed in that alone. Read over USB, variable 7 was 1 right
after the restart that ends a write, the remote not moved, under both. With the setting off, the remote laid flat
off the cable (and off its charger, the 700), Exit pressed and the remote picked up twice once its screen was dark, the screen stayed dark both
times, and variable 7 read 0 afterwards: the start's arm was used up and nothing armed it again. With it on, the
same two pick ups lit the screen and the keypad both times, and variable 7 read 1 afterwards, armed again each
time[^r-tilt-runs]. This said that the screen stays dark with the setting off was the reading's prediction and not
seen<!--superseded--> until those runs. So a pick up makes an edge that fires the switch; whether laying the remote
down makes one too was not separated, and the 650's 0.2 build, its 0.4 and the 665's 0.5 were not run[^unchecked].

Read on the Harmony 700's 2.8 build and the Harmony 600's 0.2 build, where the same nibble writes the same
variable, at `0x907` and `0xE17`; the 650's 0.2 build, its 0.4 and the 665's 0.5 are not read[^unchecked].
**On 2.8 a value above 1 in nibble 1 sets the variable to 2**, and loads a countdown from parameter group 7,
or 10 where that group's length does not match. While the variable is 2 an edge restarts the countdown and does
not keep the processor awake, and once the countdown reads 0 with no edge pending the firmware sets the
variable to 1, arming the switch by itself. What the countdown counts, whether 0.2 does the same, and whether
any configuration emits such a value, are not read[^r-tilt-arm][^unchecked].

### Arch 9's `0x3F` band `0xC0` starts an entry, and can re-validate the configuration first

**Read on arch 9 (Harmony 525) only.** An instruction of opcode `0x3F` whose operand's high byte is `0xC0` to
`0xCF` starts the leading list's entry its low byte numbers, as arch 14's band `0xB0` does, and when the high
byte's low nibble is 2 or 3 it first makes the remote validate its containers again, in one order or the other,
and write the verdict the status screens are chosen by; it starts no entry when neither container
passes[^s255][^t-arch9-band]. This said the band was opcode `0x1F`'s<!--superseded--> and that all it did was the
re-validation, until the firmware's USB side was read: `WRITE_MISC` selector `0x0A` queues this very instruction,
[the restart command](../usb-protocol/commands.md#write_misc-selector-0x0a-is-the-restart-command), and following
it showed the dispatcher sending opcodes from `0x3F` to this ladder and opcodes `0x1F` to `0x3E` to the
sub-command one[^t-arch9-band]. **Neither other architecture can re-validate from a configuration**: on arch 12
(Harmony One) the re-validation runs from a cable transition and on arch 14 (Harmony 600, 650 and 700) from a
poll, both the firmware's decision rather than the configuration's[^s251][^s252]. So this is the only place in
the format where a configuration can ask a remote to re-check itself. **No configuration emits one**, and a
writer has no reason to[^s254]. How the firmware decodes it is
[the Harmony 525's firmware](../architectures/harmony-5xx/firmware.md#re-validation-from-an-action-list).

### Arch 12's `0x3F` band `0xC0` resolves by selector

On arch 12 (Harmony One) the operand of a `0x3F` instruction in band `0xC0` carries a five bit selector, and the
fifteen values the handler accepts set the display's light level and initialise a device on the remote's I2C bus.
Every configuration carries the same 106 of them, the compiler's fixed initialisation[^s102]. The selectors,
what each does and why a configuration that omits them leaves that device disabled are
[the Harmony One's firmware](../architectures/harmony-one/firmware.md#the-0x3f-band-0xc0).
`actions.BAND_3F_C0_SELECTOR` extracts the selector and `actions.reading` resolves the instruction.

## State variables

### `0x80 | n` writes state variable `n`

Confirmed on twelve containers across four architectures, 3011 uses. The dispatcher clears bit 7 and hands the
instruction to one routine, which indexes the base slot 13 table and writes the operand into it[^s73].

```
opcode  0x80 | index      index into base slot 13, 0 to 0x7F
operand the value
```

The **width comes from the table**, not from the instruction: an index below base slot 13's `narrow` count stores
one byte and the operand's high byte is discarded. Two closures: no instruction names a variable the table does not
have, and **none of the 2947 narrow writes carries a high byte**, which is the one an emitter has to respect[^s73].
`0x1F` bands `0xEE` and `0xED` reach the same store with the index in the operand instead, so an index above `0x7F`
is reachable only through those[^s73]. What a write then fires is
[state.md](state.md#which-transitions-a-write-fires).

### `0x70` and `0x71` test a variable, `0x72` maps one

`0x71` performs one of **eight operations on a state variable**: the operand's low byte indexes it, the low nibble
of the high byte selects the operation, and the left hand side is a byte variable. `0x70` is the same eight with
the accumulator as the left hand side, and `0x72` maps a variable's value through a base slot 14 record, low byte
the variable and high byte the record, [state.md](state.md#base-slot-14-the-state-value-map)[^s34][^s107].

The selector is `0` equal, `1` not equal, `2` greater, `3` less, `4` greater or equal, `5` less or equal, and
**`6` and `7` are not comparisons**: the left hand side is **added to** the variable and, for `7`, negated first
and so **subtracted from** it, in both cases clamped to the range base slot 13 states for that variable. Selectors
`8` to `15` reach no arm and do nothing[^s107]. **`0x71` uses exactly `0` to `5` and nothing else**, over
2477<!--fact:compare_71_uses--> uses in 15<!--fact:user_configs--> configs, and `0x70` uses `0` to `3` and also
`7`, nine times, which is what an arch 8 or arch 12 generator builds a remainder out of[^s34][^s107].

**Bit 15 says how many arms the conditional has.** The handler tests it after the comparison, on all seven
firmware images across four architectures, and with the bit set a comparison that comes out **true** zeroes the
three bytes two slots ahead in the interpreter's queue, which opcode `0x00` makes a no-op[^s140]:

```
+0x00  u8   opcode, 0x70 or 0x71
+0x01  u16  operand:
             bits  0 to  7   the base slot 13 state variable index
             bits  8 to 11   the operation, 0 to 7 above
             bits 12 to 14   read by nothing, zero in every instruction
             bit  15         set: the next two instructions are the two arms
                             clear: the next instruction runs only if the comparison holds
```

A false comparison always skips the next instruction by fetching its three bytes and discarding them, so the
untaken arm of a two armed conditional is cancelled in whichever direction it falls. The untaken arm has to be
**overwritten** rather than jumped over, because the handler returns before the arm runs, which is why the
interpreter reads its instructions out of a writable copy in data memory[^s140].

The closure is exact in both directions: a flagged conditional is followed by exactly two instructions and an
unflagged one by exactly one, and the list ends there, over 600<!--fact:compare_else_arms--> and
2084<!--fact:compare_one_arm--> instructions with no exception. No list holds two conditionals and no arm is
itself a conditional, so an action list is a straight run with at most one branch at the end of it. 2357 of the
3284<!--fact:compare_arms--> arms are `0x7F`, a call to another list, which is how a configuration puts more than
one instruction in a branch; 17 are opcode `0x00`, an explicitly empty one. Every flagged instruction is a `0x71`,
which is a fact about the configurations and not the format, since one handler serves both opcodes[^s140b].

**On arch 8 (Harmony 880 and 885) an all zero arm is no arm**, because that firmware never queues an all zero
instruction, so a skip or a cancel takes the next instruction that was queued instead. And there **selectors 6
and 7 always skip the next instruction**, since only the comparison cases set the result they test: an add or
a subtract behaves as a false comparison[^t-885-actions]. Every one of the sixteen containers read holds one
list of a subtract and an all zero filler, `0x70 0x07vv, 0x00 0x0000`, and every call of it is followed by a
load the skip takes and then a load that overwrites it, so nothing is lost there[^t-885-actions-corpus]. Whether
selectors 6 and 7 skip on the other architectures is not checked[^unchecked].

### State variables 3, 5 and 6 are the date

`0x07` with operand high byte `0xF8` steps the calendar held in the clock variables, day, month and year. The
firmware defines them; the generator does not assign them, and a writer must not reuse them[^s74]. The clock is
described with the variables, [state.md](state.md#variables-0-to-6-are-the-clock).

## Screens and sound

### `0x73` runs a screen program

**`0x73` runs the base slot 11 screen program its operand's low byte indexes**, so only the table's first 256
entries can be run this way, and the high byte is read by nothing. Read on the Harmony 600, 650, 700 and One
images[^s369]. In action lists it occurs 3927 times over eight containers, all of arch 8, 9 and 12, and nothing
names a program outside the table[^s73b]; an arch 14 configuration issues it from its mode pages, bound to the
event `0x2D`, [the compiler page](../architectures/harmony-600-650-700/compiler.md). The screen language the
programs are written in is [screens.md](screens.md).

### `0x75` sounds a tone

Confirmed on arch 8, 9 and 12, 4380 uses; arch 14 issues it never. The operand is
`{ u8 cycles; u8 half_period }`, the half period in loop iterations of seventeen instruction cycles. At the 4
MIPS the infrared carrier gives that is 4.25 us a step[^s74]:

| operand | cycles | frequency | duration | uses |
|---|---|---|---|---|
| `0x01FF` | 1 | 461 Hz | 2.2 ms | 80 |
| `0x0FCA` | 15 | 582 Hz | 26 ms | 4238 |
| `0x4664` | 70 | 1176 Hz | 60 ms | 56 |
| `0x8C19` | 140 | 4706 Hz | 30 ms | 6 |

The configurations use those four and nothing else. Counting the loop's own overhead moves the highest by about
8% and the lowest by under 1%. **On arch 12 (Harmony One) `0x3F` with high byte `0xF3` gates it**: the generator
returns without playing when that byte is zero[^s74]. Arch 8 (Harmony 880 and 885) has no gate: its tone tests
nothing before it plays, and its `0x3F` `0xF0` band has no case 3[^t-885-actions].

**On arch 12 (Harmony One) Logitech's compiler clicks before every screen send**, `0x75 0x0FCA` ahead of the
send, a convention a configuration may leave out, [its compiler page](../architectures/harmony-one/compiler.md#the-click-before-a-screen-send)[^s337].
The generator returns only when the 26 ms tone has played, and the send follows two main loop turns later. A
touch reaches the same event poster as a key, and the touch code `0x202` sets the streamer's hold flag as a held
key does[^s337].

## The introduction tour, arch 14

The tour a Harmony 650 shows after its first configuration is started by one list, which Logitech's compiler
writes in one of two forms, shown or skipped; the forms are in
[the compiler page](../architectures/harmony-600-650-700/compiler.md)[^s286]. **Skipping it is replacing the
`0x7E` that enters the tour's first screen with the `0x7F` that runs the tour's exit**, which is the vendor's own
skipped form: same length, the tour's mark still written, so the remote is left in the state a finished tour
leaves[^s286]. A Harmony 650 given the skipped form showed the Remote Assistant screen that follows the tour's exit
after its restart, and no tour[^s286b]. `introductionTour` reports the form and `skipIntroductionTour` refuses a
tour already skipped and a configuration with neither form.

## The interpreter, from the firmware

Read out of two arch 14 images, the Harmony 700 2.8 and the Harmony 600 0.2. This is what the opcodes are executed
by, so it constrains every reading of them[^s34].

An action list is spooled into a **circular queue of 120 bytes, exactly 40 three byte instructions**, and drained by
a separate loop, the same size on both images[^s34]. The host can push into the same queue over USB: on arch 14
through command state `0x34`, a version request with a payload, and not `WRITE_MISC` selector 3, which arch 14 leaves
unhandled[^s326].

The dispatch is a **binary search on the opcode**, not a jump table and not an `XORLW` chain. The Harmony 880 and
885's is a descending chain of comparisons instead, with the bands above, and the Harmony 720's is the same
instruction for instruction, [the platform's firmware](../architectures/harmony-880-885/firmware.md#the-action-interpreter)[^t-885-actions].
Its boundaries[^s34]:

| range | handling |
|---|---|
| below `0x65` | a second dispatcher, read in full[^s73]. Five distinct opcodes, 12462 uses |
| `0x65` to `0x7F` | individual handlers, twenty distinct opcodes, 83359 uses |
| `0x80` and above | **one routine**, with bit 7 stripped: a state variable write. 55 distinct, 2603 uses |

Placed by their handlers:

| opcode | meaning |
|---|---|
| `0x7A` | load the sixteen bit accumulator with the operand[^s34] |
| `0x79` | add the operand to the accumulator[^s34] |
| `0x78`, `0x77` | **multiply and divide**: one 16 by 16 multiply and one restoring division, `0x78` taking the product's low sixteen bits and `0x77` the quotient[^s107] |
| `0x7B` | build an instruction from a runtime byte and push it back on the queue[^s34] |
| `0x71` | **eight operations on a state variable**, a byte variable on the left, above[^s107] |
| `0x70` | the same eight with the accumulator on the left, above[^s107] |
| `0x72` | **map a state variable's value**: low byte a state variable, high byte a base slot 14 record[^s39] |
| `0x6D`, `0x68` | accumulator **shifted left** or **right** by the operand's low byte; a count of zero is a defined no-op. Arch 14 only[^s107] |
| `0x6B`, `0x6A`, `0x69` | accumulator **AND**, **OR**, **XOR** operand. Arch 14 only[^s107] |
| `0x6E` | accumulator **modulo** the operand: the same division as `0x77`, taking the remainder. Arch 14 only[^s107] |
| `0x6F` | **nothing**, with a mechanism: the handler tests the accumulator for zero and both arms return[^s107] |
| `0x6C` | **save a value to the settings store** under the key a preceding `0x7A` loaded, above. Arch 14 only[^s303] |
| `0x67` | the third producer into the infrared queue of `0x7C` and `0x7D`, tag `0x5`; what it means is not established[^s34] |
| `0x66`, `0x65` | **append to the flash journal**: `0x66` the operand's high byte, `0x65` its low byte and then its high byte. Arch 14 only[^s108] |
| `0x76` | **position the serial flash cursor** at the record its operand indexes, remembering the index so a later instruction walks forward; which array it indexes is not established[^s108] |
| `0x74`, `0x75` | **two instructions**: arch 14 issues neither, and the arch 12 dispatcher tests both: `0x75` **sounds a tone**, `0x74` accumulates a digit[^s74] |
| `0x7C` | **a delay before the next code to that device**, tenths of a second, above[^s70] |
| `0x7D` | **send an infrared code**, above[^s33] |
| `0x7E` | enter a mode, the base slot 6 table, [the modes](modes-and-keys.md#base-slot-6-the-mode-table)[^s37] |
| `0x7F` | call an action list, above[^s26] |
| `0x73` | **run the base slot 11 screen program** the operand's low byte indexes[^s369] |
| `0x07` with operand `0xF8xx` | **step the date** held in state variables 3, 5 and 6[^s74] |
| `0x07` with operand `0xFFxx` | **make the next state variable write silent**, one write and no more[^s332] |
| `0x3F` with operand `0xF3xx` | **the sound gate** `0x75` tests before playing anything, on arch 12[^s74]; `0xF5xx` sends the screen's sensitivity there, and the band's other nibbles are [the Harmony One's firmware](../architectures/harmony-one/firmware.md#the-0x3f-band-0xf0-what-the-remote-keeps-of-the-settings-set-on-it) |
| `0x80` and above | **write state variable `opcode & 0x7F`**, the operand its value[^s73] |
| `0x1F` with operand `0xFFxx` | **select the current binding table entry**, low byte the index into base slot 9[^s34] |
| `0x1F` to `0x3E` with operand `0xF3xx` to `0xF6xx` | send a computed number to base slot 16 or 14, from the accumulator or from a byte register[^s39] |

### The arithmetic block `0x65` to `0x6E` is arch 14 only

Arch 9 (Harmony 525) and arch 12 (Harmony One) test every one of those ten opcodes in the same descending ladder and
branch to the dispatcher's exit, so the shift, the boolean operations, the settings store write and the modulo exist
on arch 14 alone. `0x6F` is **not** in the block: it is the same do-nothing handler everywhere[^s107]. The
configurations agree without being asked: of the eleven opcodes `0x65` to `0x6F` exactly two are used anywhere,
`0x6C` and `0x6E`, both on arch 14 only. A writer must not emit one for another architecture, where it is accepted
and ignored[^s107]. **On arch 8 (Harmony 880 and 885) it is not even ignored**: that ladder compares no opcode
from `0x40` to `0x6E`, so they all reach the `0x3F` bands by their operand's high byte and act as `0x3F`
instructions; none of the sixteen containers read uses one[^t-885-actions][^t-885-actions-corpus].

**A zero operand to `0x6E`, `0x77` or `0x78` is defined rather than an error.** The division loop runs sixteen
iterations whatever it is given, so a divisor of zero returns `0xFFFF` from `0x77` and the dividend itself from
`0x6E`. Nothing traps and nothing hangs[^s107].

### Where an action list makes the remote write

**On arch 14 the firmware chooses the address and on arch 8 the configuration does.** This heading said a
configuration cannot choose where the remote writes<!--superseded-->, for every architecture, until the
Harmony 880 and 885's log append was read[^t-885-log].

`0x65` and `0x66` make the arch 14 remote write to flash, so an action list can cause a write. **What it
cannot do there is choose the address**: the bounds are in the firmware and the configuration is not
asked[^s118].

* The append routine reads five values and returns without writing if any of them is zero[^s118].
* It compares the region's limit against the write cursor and against the cursor plus the length, and out of
  range it updates a variable and returns, again without writing[^s118].
* The region itself is computed from the detected chip size and the configuration's own end, not from base
  slot 2's declared reservation[^s108][^s118].

So on arch 14 the reachable target is an append region at the top of the serial flash, and the firmware is
not on that chip at all: it is in the processor's own program memory[^s118]. The Harmony One and the
Harmony 525, whose firmware shares a flash with the configuration, do not implement either opcode, testing
both in their ladder and doing nothing[^s107]; the Harmony 880 and 885 share one too and do not implement them
either: their ladder sends `0x65` and `0x66` to the `0x3F` bands[^t-885-actions]. This said whether they
implement them was not read<!--superseded--> until their interpreter was. No configuration Logitech compiled
uses either[^s118b].
This covers the action list language and the screen language, which reaches it only by queuing action list
instructions; that no other route exists is not established[^unchecked].

**On arch 8 (Harmony 880 and 885) the route is `0x0F`'s `0xE0` to `0xE2`, and base slot 2 chooses the
address.** The application appends to the region the configuration declares there, reads its count and
start and never its limit, and checks the address only against its flash routine's floor at `0x010000`,
which leaves the configuration, the application and the device window reachable; two of the
sixteen containers of that platform read emit it, and the same list sits in a Harmony 525 configuration,
where what the band does is not read[^unchecked],
[the 880 and 885's memory page](../architectures/harmony-880-885/memory.md#what-the-remote-writes-on-its-own)[^t-885-log][^t-885-log-corpus].

[^s17]: Measured in configurations. [Section 17](../../docs/findings.md#s17)
[^s26]: Measured in configurations. [Section 26](../../docs/findings.md#s26)
[^s362]: Measured in configurations. [Section 362](../../docs/findings.md#s362)
[^s238]: Read in the firmware. [Section 238](../../docs/findings.md#s238)
[^s254]: Read in the firmware. [Section 254](../../docs/findings.md#s254)
[^s326]: Read in the firmware. [Section 326](../../docs/findings.md#s326)
[^s255]: Read in the firmware. [Section 255](../../docs/findings.md#s255)
[^s327]: Measured in configurations. [Section 327](../../docs/findings.md#s327)
[^s343]: Measured in configurations. [Section 343](../../docs/findings.md#s343)
[^s349]: Measured in configurations. [Section 349](../../docs/findings.md#s349)
[^s342]: Measured on a unit. [Section 342](../../docs/findings.md#s342)
[^s337]: Measured in configurations. [Section 337](../../docs/findings.md#s337)
[^s287]: Measured in configurations. [Section 287](../../docs/findings.md#s287)
[^s33]: Measured in configurations. [Section 33](../../docs/findings.md#s33)
[^s278]: Measured on a unit. [Section 278](../../docs/findings.md#s278)
[^s140]: Read in the firmware. [Section 140](../../docs/findings.md#s140)
[^s320]: Measured in configurations. [Section 320](../../docs/findings.md#s320)
[^s261]: Measured in configurations. [Section 261](../../docs/findings.md#s261)
[^s70]: Read in the firmware. [Section 70](../../docs/findings.md#s70)
[^s235]: Measured in configurations. [Section 235](../../docs/findings.md#s235)
[^unchecked]: Not checked.
[^s29]: Measured in configurations. [Section 29](../../docs/findings.md#s29)
[^s236]: Read in the firmware. [Section 236](../../docs/findings.md#s236)
[^r-650-send-wait]: Read in the firmware. The Harmony 650's 0.2 build: the `0x7C` arm at `0x11DA0` sets bit 6 of the group byte and calls the worker at `0x11D58`, as the send's arm at `0x11D7E` does without the bit; the worker returns unqueued when the ring from `0x3B7` holds 30 bytes, `0x11C1C`, and otherwise pushes the two bytes, comparing nothing. The scan at `0x11EA2`, asked with mode 3, answers whether any entry ahead names the device; the picker at `0x12030` gives a send out, kind 0 to 2, only where it answers no; the tick at `0x122B6`, run from `0x126CA` when the flag `0xF20` is set, takes one from a quantity, kind 4, only where it answers no and retires it at 1; the timer routine sets that flag once in a hundred passes, at `0x18A62`; the entry of a code that has gone out is retired through `0x1222C`, called at `0x1279A`. The Harmony 600's 0.2 holds the same bytes from `0x11C1C` to `0x12900` but one call target. The Harmony 650's 0.4 and the Harmony 665's 0.5 test bit 6 at `0x11F3E` and compare with 100 at `0x11FDC` in their worker from `0x11F22`, as the Harmony 700's 2.8 does at `0x12FF2` and `0x13090`.
[^s236b]: Measured in configurations. [Section 236](../../docs/findings.md#s236)
[^s236c]: Measured on a unit. [Section 236](../../docs/findings.md#s236)
[^s237]: Measured on a unit. [Section 237](../../docs/findings.md#s237)
[^s71]: Measured in configurations. [Section 71](../../docs/findings.md#s71)
[^s303]: Read in the firmware. [Section 303](../../docs/findings.md#s303)
[^s28]: Measured in configurations. [Section 28](../../docs/findings.md#s28)
[^s31]: Measured in configurations. [Section 31](../../docs/findings.md#s31)
[^s72]: Read in the firmware. [Section 72](../../docs/findings.md#s72)
[^s108]: Read in the firmware. [Section 108](../../docs/findings.md#s108)
[^s73]: Read in the firmware. [Section 73](../../docs/findings.md#s73)
[^s139]: Read in the firmware. [Section 139](../../docs/findings.md#s139)
[^s107]: Read in the firmware. [Section 107](../../docs/findings.md#s107)
[^s104]: Read in the firmware. [Section 104](../../docs/findings.md#s104)
[^s251]: Measured on a unit. [Section 251](../../docs/findings.md#s251)
[^s252]: Read in the firmware. [Section 252](../../docs/findings.md#s252)
[^s102]: Measured in configurations. [Section 102](../../docs/findings.md#s102)
[^s34]: Read in the firmware. [Section 34](../../docs/findings.md#s34)
[^s140b]: Measured in configurations. [Section 140](../../docs/findings.md#s140)
[^s74]: Read in the firmware. [Section 74](../../docs/findings.md#s74)
[^s369]: Read in the firmware. [Section 369](../../docs/findings.md#s369)
[^s73b]: Measured in configurations. [Section 73](../../docs/findings.md#s73)
[^s286]: Measured in configurations. [Section 286](../../docs/findings.md#s286)
[^s286b]: Measured on a unit. [Section 286](../../docs/findings.md#s286)
[^s37]: Measured in configurations. [Section 37](../../docs/findings.md#s37)
[^s332]: Read in the firmware. [Section 332](../../docs/findings.md#s332)
[^s39]: Read in the firmware. [Section 39](../../docs/findings.md#s39)
[^s118]: Read in the firmware. [Section 118](../../docs/findings.md#s118)
[^s118b]: Measured in configurations. [Section 118](../../docs/findings.md#s118)
[^t-harmony-350-delay]: Read in the firmware. [The test](../../tests/harmony_300_350/test_harmony_350_delay.py)
[^t-885-log]: Read in the firmware. [The test](../../tests/harmony_880_885/test_harmony_885_log_area.py)
[^t-885-log-corpus]: Measured in configurations. [The test](../../tests/harmony_880_885/test_harmony_885_log_area.py)
[^t-885-actions]: Read in the firmware. [The test](../../tests/harmony_880_885/test_harmony_885_actions.py)
[^t-transition-walk]: Read in the firmware. [The test](../../tests/firmware/test_transition_walker.py)
[^t-arch9-band]: Read in the firmware. [The test](../../packages/config/test/container/actions.test.ts)
[^t-885-actions-corpus]: Measured in configurations. [The test](../../tests/harmony_880_885/test_harmony_885_actions.py)
[^t-885-queue]: Read in the firmware. [The test](../../tests/harmony_880_885/test_harmony_885_queue.py)
[^t-885-queue-corpus]: Measured in configurations. [The test](../../tests/harmony_880_885/test_harmony_885_queue.py)
[^t-885-delay]: Read in the firmware. [The test](../../tests/harmony_880_885/test_harmony_885_delay.py)
[^s392]: Read in the firmware. [Section 392](../../docs/findings.md#s392)
[^s346]: Measured in configurations. [Section 346](../../docs/findings.md#s346)
[^s347]: Measured in configurations. [Section 347](../../docs/findings.md#s347)
[^s360]: Measured in configurations. [Section 360](../../docs/findings.md#s360)
[^r-e9-lights]: Read in the firmware. The Harmony 700's 2.8 build: the `0x1F` ladder's `0xE9` arm at `0x0F424` keeps bit 0 at `0x1BA`, bits 1 to 3 at `0x1B9` and the high nibble at `0x1B8` and calls `0x0EC52`, which clears the state and bit 0 where `0x10B` is not 0, sends nibble 1 to `0x10118`, and sends nibble 0 to `0x0FE48` unless `0x0F84A` answers 1, which it does where `0xE10` is 2 (`0x09886`); `0x10B` is set at `0x0D176` and cleared at `0x0D192` and `0x0E8D6`. `0x0FE48` clears the state and bit 0 where `0x0B3` is 5 or more, a count `0x0FD06` to `0x0FD1A` raises for each measurement below `0x0898` read while `PORTB` bit 1 is clear and clears otherwise; it turns state 7 into 6 where the level at `0x90B` is not 0 (`0x100F8`) and otherwise returns having stored nothing, then state 6 into 4; it fills four levels from parameter group 1 (offset 3, length 4, through `0x0F8F0`, which seeks base slot 15 and takes the group whose three byte pointer sits at that offset, if its length matches), 3, 5, 10 and 32 where it does not; it keeps the state at `0x90A`, gives states 2 to 5 a level and calls `0x0DEC0` before it, gives states 0 and 1 level 0 and calls `0x0DE7A` after it, and sets the level through `0x0FFA2` on `LATG` bit 4, kept at `0x90B`, or through `0x10044` when bit 0 is set, which steps by one with a wait read from group 0 (offset 0, length 1), 50 where it does not match. `0x0DE7A` and `0x0DEC0` send the panel's controller the byte `0x10` or `0x11` with `LATB` bit 3 low, through the external bus's output routine, only where `0x3D2` is 2 or 1 (`0x0DE84` to `0x0DE8C`, `0x0DECA` to `0x0DED2`), and keep a flag at `0x283`: the standard panel command set's sleep and wake, an inference from that standard. `0x10118` is group 3's routine of section 392 (offset 9), built as `0x0FE48` without the panel, with the same low measurement guard and the same states 6 and 7 (`0x1010E`), keeping the state at `0x90C` and the level at `0x90D`, on `LATG` bit 0; with bit 0 set it steps through `0x102D6`, whose wait is read from group 2 (offset 6, length 1), 25 where it does not match. The Harmony 600's 0.2 build: the arm at `0x0F022` splits the byte the same way into `0x2B1`, `0x2B0` and `0x2AF` and calls `0x0E862`, which clears the state and bit 0 where `0x202` is not 0 (`0x0E868`, `0x0E880`) and skips the screen where `0x10DE8` answers 1 (`0x0E888`), and sends nibble 1 to group 3's routine at `0x11654` and nibble 0 to `0x11394`. `0x11394` has no count guard and otherwise the states, the two setters (`0x114DE`, and `0x11580` with group 0) and the calls to the sleep at `0x12D3A` (byte `0x10`) and the wake at `0x12D64` (byte `0x11`) of 2.8's routine, with no test like `0x3D2`'s; it keeps the state at `0xE1A` and the level at `0xE1B` and drives `LATG` bit 4. `0x11654` has cases for states 0 to 5 only, keeps the state at `0xE1C` and the level at `0xE1D`, and sets the level through `0x1172C` alone, a PWM on `CCP3`; the bit 0 it is handed, at `0x6F8`, is written at `0x0E870` and read nowhere.
[^r-tilt-arm]: Read in the firmware. The Harmony 700's 2.8 build: the `0x3F` ladder's `0xF0` arm at `0x0F16E` calls `0x0EC1A`, whose case 1 stores the low byte at `0x0BE` and goes to `0x0FAD4`, which writes 0 or 1 into state variable 7 at `0x907`, and for any other value writes 2 and loads `0xF1A` from parameter group 7 (offset `0x15`, length 1), 10 where it does not match, through `0x14C5C` into the countdown at `0xF14`; both paths clear `INTCON3` bit 1, the `INT2` flag. The sleep routine at `0x1AA9A` calls `0x0F9E0` before its `SLEEP`, which sets `INTCON3` bit 4, `INT2`'s enable, while the variable is 1; after waking it calls `0x0F9EA`, which leaves the sleep loop only when the flag is set and the variable is 1. The main loop counts its passes at `0x3D5` while `0x0B0`, the flag of a USB host having addressed the remote, is 0 (`0x162CE`), and on the first of every three passes calls `0x0FA58` at `0x162E8`, which posts event `0x17` through `0x0E902` when the variable is 1 and the flag set, clears the flag and writes 0 into the variable. Where the variable is 2, `0x0F9EA` and `0x0FA58` reload the countdown on a set flag, and with the flag clear and `0xF14` at 0 write 1 into the variable (`0x0FA42`, `0x0FAAE`). The start at `0x16234`, right after the call at `0x16230`, calls `0x0F828`, which calls `0x0F9D6`, writing 1. The interrupt setup clears `INTCON2` bit 4, `INT2` on a falling edge, at `0x1B8AE`. The Harmony 600's 0.2 build: the `0xF0` arm's case 1 at `0x0E856` stores into `0x6F1` and goes to `0x11072`, writing variable 7 at `0xE17`; the enable at `0x10F7E`, the event `0x17` posted at `0x1105E`, the arming at `0x10F74` called from `0x10DCE`, which the boot path calls at `0x14FA0`, after the seeder's call at `0x14F9C`, and the falling edge at `0x19FD2`. A PIC18 sets an interrupt's flag on its edge whether or not the interrupt is enabled, in the part's data sheet.
[^r-tilt-runs]: Measured on a unit. A Harmony 600 on 0.2 and a Harmony 700 on 2.8, each written a configuration of this project's with the tilt sensor off and then one with it on, the two documents differing in that setting alone; variable 7 read over USB at `0xE17` and `0x907` after the restart, the remote not moved, and again after the pick ups; the screen and the keypad watched by eye, two pick ups under each setting, one run each.
[^r-second-light-seen]: Measured on a unit. A Harmony 700 on 2.8 holding a configuration of this project's, off the cable and off its charger, its screen dark after the glow time: Help pressed, then once dark again Exit, the screen and the keypad watched by eye, one run.
