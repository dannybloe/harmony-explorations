# Activities and devices

An **activity** is "Watch TV": pressing it switches devices on, sets their inputs, and points the keypad
at a mix of them, volume to the amplifier and channels to the set top box. A **device** is one piece of
equipment the remote controls, with its own commands and its own screen of them.
[How a Harmony works](../how-a-harmony-works.md) is the product side of both.

Nothing in a configuration is labelled "activity", and nothing is labelled "device" either. An activity
is a value of one counting variable; its keypad map is one entry of the key map table; a row on the
activity menu starts it; and its start does not list the commands to send but the state each device
should be in, power on, input 2, and the commands come out of each device's own reaction to that state.
A device is spread out the same way: its infrared codes are a group in the infrared records, its power
and its input are state variables, and its screen and keypad map are a mode.

This page first says how a configuration's devices are found and named and what a button sends, then
takes an activity apart into the seven structures a builder has to touch, each with a rule for building
one and a count that shows the structure is read right.

## Devices

### Which devices a configuration drives, and what each one is called

On the 15 user configurations read across four architectures, the method below names 63 of 63 devices. A
device that sends codes is an infrared group, so the list starts from base slot 5's group array and the
question is the name.

**A device can send nothing.** On the Harmony One and on the Harmony 600, 650 and 700 the drawn device
list itself is the population, and a row whose mode reaches no group is a device with no group and no
codes, unless its label names exactly one device already found that has no mode yet,
underscores read as spaces and a trailing `..` being the screen's elision. That exception rests on one case,
a Harmony 600's Chromecast, a group of no codes and a mode whose one page binds nothing, against one row that
names nothing, a Wii; a cut the screen does not mark with `..` is not matched.

**On the Harmony 880 and 885 the device list is read the same way.** A row is two instructions, enter the
device's mode and write 1 to the configuration's device mode mark, with no beep, as on the Harmony 600, 650 and
700, and its label sits in the cell of its key: eight keys beside the screen, two columns of four. The figures
here are over eight configurations read, five of them Harmony 880s' and three Harmony 885s' by the skin each
states, two of which carry one remote's identical device list, so that list counts twice; which key a cell
belongs to was seen on a Harmony 885 only. Every row's mode reaches exactly one infrared group, one row per device; and of the 44 devices base slot 0
names, 38 without the repeated list, the label in the cell of the key that enters the device's mode spells the
name 40 times whole and 4 times cut, 3 distinct cuts, where pairing each row with the cell beside it matches none
of the 42 rows that have a cell beside them. **In two configurations of the Harmony 885, four
devices have no state variable**, so base slot 0 does not name them, and the configuration's text never spells
their names: the device list draws them, one cut by the screen with two dots.

**On the Harmony 880 and 885 the device list is several copies, one per context the Devices key is pressed in.**
Each activity's key map binds the Devices key to a list that enters a copy of its own, the key map in force
outside every activity binds it to another, and one further copy is entered by nothing found; every
copy lists every device once, so a configuration holds as many copies as it has activities, plus two, on each of
the eight configurations read. An activity's copy lists one to four devices first and the rest in the order of
the copy outside every activity, which the unentered copy shares. That order is not the infrared groups' order on
any of the eight, and what it is is not known. **A writer adding a device puts its row on every
copy**, or the device is missing from the list in every context whose copy was left out.

A level 1 name in the name tree that belongs to a device is spelled

```
<label>_<property>_<values>
```

where `<label>` is the person's own words for the device, underscores included and up to four tokens,
and `<property>` is one word: `Power`, `Input`, `InputType`, `TVInput`, `CompAVInput`, `Screen`.
**A name belonging to the configuration has a number in the property's place instead**,
`CurrentActivityState_0_4`, `CurrentLocation_1`, and on the Harmony 600, 650 and 700 the delay family
whose qualifier is a Logitech device identifier. No property is spelled as a number, and that is the
discriminator.

Which infrared group a label belongs to comes from base slot 13. The variable's record carries its
transitions, each holding one action list instruction; for a device's `Power` or `Input` variable that
instruction is `0x7F`, and the list it names carries the `0x7D` that sends the code, whose operand's high
byte is the group. Three routes name a device, in this order:

| route | devices | how |
|---|---|---|
| the names | 55 | the variable's transitions reach exactly one group |
| elimination | 5 | one label and one group left unpaired |
| the screen | 3 | the title of the device's own mode, when one candidate survives |

**The screen route is not taken on the Harmony 880 and 885.** A device mode there draws the device's name as a
title only when it has one page: 10 of 10 such modes against none of 41 longer ones over the same eight
configurations, 9 and 35 without the repeated list, so its top row is mostly a command; and the device list labels
every device, 51 rows of 51, 44 without the repeat, so a device the first two routes leave is named by its device
list row instead. Taken there, the screen route names a device no state variable names in a Harmony 885
configuration `Pwr`, the first line of a wrapped command label, the highest line its own mode draws.

102 device variables reach exactly one group, 13 reach none because the variable has nothing to switch
between, and **none reaches two**. No two variables of one device disagree and no two devices claim one
group; a reader refuses both rather than choosing, and neither happens in the configurations read.

Two independent checks on the pairing:

* **the label is drawn**, 53 of 55 exactly and 2 as a prefix a menu truncated, base slot 0's text and base
  slot 7's glyph pixels agreeing;
* **on the Harmony 525 and the Harmony 600, 650 and 700 the device's own mode draws its label as a
  title**, 17 of 17, where shifting the pairing to the next group breaks 16 of 16 shiftable cases. The
  Harmony 880 and 885 draw the label as a title 1 time in 31, over the devices the names route reaches in six
  of their configurations, and the Harmony One 0 of 7, which is why this is the last route and not the first.
  On the Harmony 880 and 885 a title is drawn only on a device mode of one page, and of those 31 devices one has
  such a mode, which is why there it is no route at all.

### What a button sends

**A command has no name.** An infrared record is a code and an index in its group, so an editor names a
command only where a screen draws a label for the key that sends it.

**What a button sends** is the codes of the base slot 10 list a tagged list binds it to, and **both kinds
of tagged list carry such bindings**: a mode page's list holds the screen keys, 3106 of them, and a base
slot 9 set holds the keypad keys while an activity runs, 1342. A Harmony One's volume keys are in
its activities' sets and in no mode page at all. 85 bindings send several codes, which is a macro, so the
order is part of what the binding does. **4431 of the 4448 are event type `0x80`, a press**, and
the seventeen that are not are event type 0 in a set, tags 1, 2 and 5, which are its enter and leave
handlers rather than keys: nothing sends a code on a release or a repeat.

A device's own keypad and screen map, what device mode gives a person, is its mode record,
[Modes and keys](modes-and-keys.md#a-devices-mode-is-device-modes-keypad-map).

### Which devices an activity drives

The groups its base slot 9 set addresses, that set being the key map the activity installs. One
to three per activity in the configurations read, and every group is one the configuration has.
Taken over the whole set rather than the start sequence alone, since an activity that sends the volume
to a receiver is using it either way.

## The seven structures, in the order a builder touches them

**An activity is not a list of commands.** It is a statement of what the room should look like, and the
commands come out of the gap between that and what the remote believes the room looks like now.

The example below is a Harmony One configuration Logitech compiled for one television, named TV, and one
activity, Watch TV, the smallest form of every structure an activity needs. Each rule, P1 to P9, holds on the
configurations read; where a rule holds only on some architectures, it says which.

### 1. A value of the activity counter

The configuration has one state variable that counts activities, named `CurrentActivityState` by its own
name tree. **An activity is a value of it.** That configuration's variable takes two values: the
activity is 0, and 1 is the idle value, meaning no activity is running.

**How an activity is numbered**, over all fifteen user configurations read. The variable takes the
values `0` to its record's `second`, and:

| | configurations |
|---|---|
| those values are **exactly** the activity values plus the idle value, no gap and nothing spare | 15 of 15 |
| `second` equals the **activity count** | 15 of 15 |
| the idle value is never itself an activity value | 15 of 15 |
| base slot 9 holds one activity entry per activity value, no duplicate and no spare | 15 of 15 |
| the idle value is the maximum | 12 of 15 |
| the idle value sits **inside** the run, an activity holding the maximum | 3 of 15 |
| and where it does, it is exactly **one below** the maximum | 3 of 3 |

The first row follows from the second and third, and holds on its own as well. The three with the
idle value inside the run are a Harmony One configuration and the Harmony 880 and 885
configurations.

**The idle value is the record's `first` field**, base slot 13 at `+0x00`, and no binding writes it, in
fifteen of fifteen user configurations. The firmware seeds every state variable from its record's
`first` at boot, on the Harmony One, the Harmony 700 and the Harmony 525, so **nothing has to work out which
value is idle**: it is the counter's ordinary starting value, [State](state.md#base-slot-13-the-state-variable-table).
The last two rows of the table describe where a compiler happened to put a number rather than anything a
reader needs to infer. The Harmony 525's safe mode container is the one place read where a list writes the
idle value, and it is the one with zero activities: that list returns the remote to idle rather than starting
anything.

**The name tree states the value count as well**: the node is `CurrentActivityState_0_<values>` and the
trailing number is `second + 1`, which is the rule for every named variable, over 276 read.
Because the count is text, raising it can make the name **longer**, and then changing the activity count
is a length edit to base slot 0 and not a field poke. One configuration in fifteen read is at that boundary,
nine values going to ten.

**An activity has no name tree node of its own**, where a device does: the tree names the variable, and
the activity's own label is drawn on the menu page as pixels. So structure 7 is where an activity gets its
name, and this structure touches the tree only for that count.

The number of action lists that write this variable equals the number of activities: 8 and 8 on a Harmony
One configuration with eight activities, and 3 and 3 on a Harmony 600 configuration.

**P1.** A builder adding an activity adds one value to this variable's range and writes that value from
exactly one place. Where the idle value sits varies, so **a builder must not assume the idle value is the
highest**, nor take `second + 1` for unused without checking the record. The rule for adding one is an
inference, since no addition has been watched: raise `second` by one, give the new activity the new maximum,
and leave the idle value where it is.

### 2. One entry in the key map table

Base slot 9. The activity's own keypad map, in a table that is a fixed per model prefix the configuration
never selects, one entry per activity, and exactly one more,
[Modes and keys](modes-and-keys.md#what-an-entry-is-a-fixed-prefix-one-per-activity-and-one-more).
The one television configuration has 9 entries, of which 7 are the prefix, 1 is this activity and 1 is the left
over.

Its activity's entry is a tagged list of 29 entries: three lifecycle handlers on tags 1, 2 and 5,
one binding for the Devices key, one for a help screen, and 24 keys that send an infrared
code.

**An entry's position in base slot 9 does not encode its activity number.** Of the ten user configurations
read holding more than one activity, none has its activity entries in value order; the five that are in order
are exactly the five holding a single activity. One Harmony One configuration's eight read 2, 0, 3, 4, 6,
8, 1, 5. The number is carried by the write inside the enter list, structure 4, and by nothing
structural.

The table's length is the model's prefix plus the activity count plus one: 16 = 7 + 8 + 1 on a Harmony One
configuration and 9 = 5 + 3 + 1 on a Harmony 600's.

**P2.** A builder adds exactly one entry here per activity, after the prefix, and the prefix never moves.
Appending is safe, since the position says nothing.

### 3. Three lifecycle handlers on that entry

**A lifecycle handler has event type 0.** A tag carries an event type in its top two bits and a scan code
in the rest, so a **release** of scan 3 is `0x43` and sits below `0x80` looking exactly like a handler;
every activity on the Harmony 600, 650 and 700 carries one, Help's release. What separates
the two is the event type, not the size.

Every activity in the configurations read carries the same three handlers of event type 0:

| tag | what it is |
|---|---|
| 1 | **enter**: run when the activity starts. This is the whole of the start sequence |
| 2 | **leave**: run when it stops. Cancels the timers and restores the display |
| 5 | **picked again**: run when the activity asked for is the one already running. It re-sends the inputs with no power change and goes to the working screen, directly or through the Remote Assistant's branch, without the start up screen |

**Tag 5's state writes are a subset of tag 1's**, on 50 of 50, and empty on 24. The tighter
reading that they are a **prefix** of tag 1's holds on 28 of 50, so 4 of the 26 that write anything, and
on every activity of all four Harmony 880 and 885 configurations; "the enter list without the power
writes" matches 0 of 50. Tag 5 always runs a real list and never the null instruction. On
the Harmony 600, 650 and 700 Logitech's compiler fills it with `S := 1`, tag 1's input steps, `F := 1`,
the working screen step tag 1 defers taken directly, and `S := 0`, on 43 of 43 of its activities, with no
start up screen, power write or activity write.

**A leave handler may be a null instruction**, opcode 0 operand 0: 21 of the 50, all of them on the
Harmony 880 and 885 and the Harmony 525, against 29 that run a list.

**The left over entry has no leave handler**: it carries tags 1 and 5 on 15 of 15, where all 50 activity
entries carry exactly 1, 2 and 5. That is what lets it be recognised from its own bytes rather
than only defined by exclusion.

Every activity entry has all three, and every one of the 63 activity bindings read reaches an entry carrying
them.

**P3.** Tag 5 is present on every activity on every architecture, and a builder must emit it. Pointing it
at the enter list is not what Logitech compiles: it replays the whole start, start up screen and power writes
included, where Logitech's re-pick leaves both out, and what that does on a remote is not known. The SDK does
that only where it cannot do better, and on the Harmony 600, 650 and 700 with a screen builds Logitech's own
list instead: the start variable, the input writes, the flag and the working screen, nothing switched. A
builder must not give the left over entry a tag 2, and may emit a null leave handler where there is nothing
to undo.

### 4. The start sequence, which sets state rather than sending codes

**This is the load bearing structure for a builder and it is the opposite of the obvious design.** The
enter list does not name the codes the activity sends. It writes the **device's** state variables, and
the code goes out because that variable's transition runs a list that sends it.

The one television activity's enter list, in order:

1. enter a screen mode that binds every key to a list that does nothing, which is the "starting" screen
2. cancel all four running timers
3. set the television's power variable to 1
4. set the television's input variable to 0
5. set the activity counter to this activity's value
6. run three shared routines: one that silences the next state write, one helper chain, one that sets the
   display's backlight

Steps 3 and 4 are where the device is actually driven. What reaches the send queue, in order, is the power
code, a ten second delay, then the input code three times with a two second delay after the first. None
of those six things is written in the activity.

Walk the enter list following only the nested calls and count the sends; count again following each state
write into the transition it triggers, and a write that transition itself makes. Over all the configurations
read **443** sends are found the second way and **12** the first. A list two calls reach is sent twice, so a
walk counts it once per branch, not once per walk.

**P4.** A builder produces an activity by deciding the target state of each device it drives, and the
codes follow from the transitions the device already has. It never emits a send instruction of its own,
except for an extra step a person gave the activity, a command at its start or its end, which on the Harmony 600,
650 and 700 and on the Harmony One is a call of a send list from the start's input list and from the leave list,
[their compiler](../architectures/harmony-600-650-700/compiler.md#an-activitys-extra-steps) and
[the One's](../architectures/harmony-one/compiler.md#an-activitys-extra-steps).

**P5.** The 12 inline sends are on the Harmony 880 and 885 and the Harmony 525, and they are not explained. A
builder that emits none matches 97% of the configurations read, and a reader must not assume none exist.

### 5. A power on delay that belongs to the device, not to the activity

The delay is a per device quantity pushed onto the send queue, and the queue holds back a command only
when an earlier entry names the same device. So the delay stalls exactly one thing, the next
command to its own device, and an activity that sends a device its power code and nothing else cannot
show that device's delay however large it is: 37 of 129 pairs read of an activity and a device it switches on
cannot.

**Where the delay is kept is per architecture**. On the Harmony 880 and 885, the Harmony 525 and
the Harmony One it is a `0x7C` inline in the list that switches the device on, so the activity inherits
it from the device's list. On the Harmony 600, 650 and 700 it is a **state variable** of the device, so
there is no inline delay to inherit, and the count above takes no pairs from them. The
encoding is [Actions](actions.md#0x7c-is-a-per-device-delay-in-tenths-of-a-second).

The one television activity has one device with a ten second delay and sends it three further commands, so the
delay is felt.

Per activity and device, the number of further commands the activity sends that device says whether the
delay is felt: zero means never.

**On the Harmony 880 and 885 the list that switches a device on is one call and one wait**: every power
variable of the eight configurations read goes from 0 to 1 through a list of two instructions, a call of the
power command's send list and a `0x7C` naming the device's own group, and no `0x7C` in them waits longer than 100
tenths.

**P6.** A builder does not put a delay in the activity. It sets the device's delay, in the device's list
or the device's variable as the architecture keeps it, and the activity inherits it.

### 6. A row on the activity menu, which is what starts it

The keypad map does not start the activity. A screen page does: one row on the activity menu, bound to an
action list that sounds a tone, selects the activity's key map, and sets the variable that says which top
level screen the remote is on.

**Which key starts which activity** takes four hops, and the reason it takes four is that nothing in the
format names an activity directly:

1. a mode page's tagged list binds a key code to opcode `0x7F`, whose operand indexes base slot 10
2. that action list carries opcode `0x1F` with operand `0xFF | set`, selecting base slot 9 entry `set`
3. that entry's own tagged list carries a `0x7F` naming another base slot 10 list
4. that list writes `CurrentActivityState` with `0x80 | index`, and the operand is the activity

This holds on all eleven containers read that carry a name tree, on four architectures. Every binding read is
a press. Every activity is reachable from a key, and **all of an activity's
keys are on one page**, so an activity belongs to one screen. An activity page's `0x7F` operands are a
**contiguous ascending run** of base slot 10 indices in the tagged list's own order, on 16 of 16 activity
pages against under half of pages generally, so a fresh run of action lists per activity menu is how the
compiler lays one out.

**How many keys is per architecture**: an activity is bound by **two** keys on the Harmony 600, 650 and
700 and by exactly one on the Harmony 880 and 885, the Harmony 525 and the Harmony One, in 15 of 15 user
configurations read. Both of a Harmony 600's pair are presses of different keys on the same page, so the
second is not the first key's release. Which physical keys the four scan codes involved are is on
[the Harmony 600's keys page](../remotes/harmony-600/keys.md#what-the-drawing-does-not-yet-carry).

**An activity menu may be several pages.** 5 of the fifteen user configurations read spread their activities
over more than one page and 10 use one, with three pages the most any of them uses. On the
Harmony One a menu page holds **three** rows, so eight activities sit on pages of 3, 3 and 2, a full page,
a full page and the remainder.

**On the Harmony One the page a row goes on is not a device list page**. An activity menu page
enables **both** keys below the display where a device list page enables only the left one, so it offers
a different number of touch rectangles; neither menu binds a page turn, which the two keys beside the
display do. A row's scan code is its **position** in the page, so a row is appended after the last
rectangle and before the two edges, [Modes and keys](modes-and-keys.md#what-a-code-says).

**A menu may carry an entry that is not an activity**: one Harmony 880 configuration's menu has five
entries for four activities, the fifth being the remote's own settings, so a count taken from the menu
would be wrong. The description its owner gave says four devices and four activities, which is what the
method on this page finds.

Every activity is reachable from a key, and all of one activity's keys are on one page; on the Harmony 600,
650 and 700 both keys are on that page.

**P7.** A builder adds one row to the activity menu per activity, which is a screen edit and a tagged
list entry, and the rows of one menu are a contiguous run of action list indices. When the last page is
full the builder adds a **page**: a new page record, its own tagged list, its own screen program, and the
navigation that reaches it. On the Harmony 600, 650 and 700 it emits **two**
bindings per activity, or half the menu is dead.

### 7. A drawn name, and the screens the activity enters

The activity's name is drawn on the menu page, as pixels, at a stated position. It is also drawn by the
modes the activity's chain enters, since a remote entering an activity says which one, and that is what
lets a name be attributed to an activity at all.

**A drawn name is attributed through the modes the chain enters**, not through geometry. An activity's
action lists also carry opcode `0x7E`, entering base slot 6 modes, and those modes' pages draw the
activity's own name, so the page's string that relates to one of those strings is that activity's
label. Four rules make it a function rather than a guess, in this order:

1. **A string the modes say exactly beats one they only contain.** Containment either way is what the
   Harmony 700 needs, since its menu label is the name plus a qualifier and its splash screen is a verb
   plus the name, and it is too loose on its own: an activity's chain also enters the mode that lists the
   devices, so every activity of a configuration says every device's name, and a label that is the first
   word of one becomes a candidate for all of them.
2. **Chrome is dropped**: a string several activities of a page claim is a title or a footer, and so is
   one that another activity page of the same mode draws identically.
3. **One label belongs to one activity**, a constraint to propagate rather than a preference.
4. **A label the menu wraps onto a second row** is looked for only where nothing on one row resolved. The
   candidate is the row's text joined to a text on the next row down, and it is accepted when it is a
   **prefix** of something the modes say, since a menu truncates a long name to the rows it has. Not the
   same column: on the Harmony 525 the second line is not aligned with the first.

**On the Harmony One none of those four rules is used, because the container states the answer**.
A One's activity mode does not repeat the name its menu draws, and its scan codes cannot stand in for
position: the three activity pages of one configuration bind activities on scans {50,51,52}, {50,48,49}
and {48,49} while all three draw their labels on the same rows, so no fixed code to row map can exist.
Instead the key's own rectangle is looked up in base slot 17 through the mode page's `lead` index, and the
label is the text the firmware's own hit test puts inside it. One distinct label per rectangle, and the
eight activities of that configuration resolve on eight distinct keys. This route runs **first**, before
the string matching, because a stated answer beats an inferred one.

Together that names 50 of the 50 activities read, on all four architectures: **Harmony 880 and 885 22 of 22, Harmony 525 4 of 4, Harmony One 11
of 11, Harmony 600 and 700 13 of 13**.

**P8.** Spelling a name from the glyph sets a container already holds is the same job as spelling a device's
name on its screen, so it needs no new encoder.

## What an activity shares with a device, and must not duplicate

**The per key action lists are the device's**, not the activity's. In the one television configuration all 24
keys that send a code hold the same command as the device's own map, with none differing and none
missing; the device's map carries 6 keys the activity does not. Across the configurations read 1343 of 1676
activity key bindings are identical to a binding in the device's own map.

**How much of a device's map an activity reuses varies**, and the one television configuration is at one
extreme: across the eight activities of one Harmony One configuration the share runs from 35 of 35 down
to 4 of 29. So "reference what the devices already put there" is right about the configurations read as a
whole and would leave a builder badly wrong about an activity that is mostly its own bindings.

**The infrared codes are entirely the device's.** An activity adds nothing to the infrared records.

**Most of the action lists it reaches are shared machinery.** The one television activity reaches 109 action lists
and only **28** of them are reached by nothing else; across the configurations read an activity owns between
10 and 29 exclusively. The rest are the backlight, the I2C work and the helper chains that every activity and every
device page runs.

**P9.** Composing an activity is on the order of 10 to 29 new action lists, one key map entry, one menu row,
one name, and one value on the activity counter. Everything else is reference to what the devices already
put there.

## Not known

* What adding an activity does to a running remote, and whether Logitech's compiler renumbers activities
  on a full compile, which would explain the three configurations whose idle value sits inside the run.
* Why the Harmony 600, 650 and 700 bind each activity with two keys.
* What a tag 5 that replays the whole start does on a remote.

