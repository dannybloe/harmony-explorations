# Modes and keys

A Harmony shows one screen at a time, and a configuration calls each such screen a **mode**: the activity
menu, a device's own page of commands, a help message, the "Starting" screen of an activity. A mode can
run over several **pages**, the screenfuls a person moves between. This page is about how a configuration
says what pressing a key does on whichever screen is showing.

The answer is a lookup. Each page carries a short map from keys to actions, each mode carries one more,
and an activity, while it runs, installs a map of its own underneath them. A key press is looked up in
the page's map first, then the mode's, then the activity's and a few fixed maps the remote always has,
and the first map that knows the key decides. So a screen can give a key a meaning of its own, and every
key the screen does not mention falls through to the activity.

Those are the two maps a person meets, [How a Harmony works](../how-a-harmony-works.md). **A device's
map**, what device mode gives you, is that device's mode's own map: pick the device and every key
points at it. **An activity's map** is one entry of a table of key maps, installed when the activity
starts. Two devices holding the same key is no conflict, since each device's map holds that device
alone.

A key is known by its **scan code**, the number the keypad reports for it, and a press, a release and
a held repeat are three different events of one scan code. On the Harmony One the touch screen reports
scan codes too, through a table of rectangles.

Below, in order: how a press is resolved; the mode table (base slot 6), its key table and its pages;
the one encoding every map shares; the activities' key maps (base slot 9); the screen keys' bindings
(base slot 8); the touch rectangles (base slot 17), which the Harmony 880 and 885 read as a digit entry
table instead; and what a scan code is on each architecture.

## How a key press is resolved

A press is looked up in the current page's own map, then the current mode's own map, then a stack of
key maps the activity and the remote install, and **the first entry whose tag matches decides**: the
firmware runs that entry's instruction and nothing else. So a page **overrides** its mode rather
than replacing it. That walk is read in the firmware of the Harmony 600, 650 and 700, where the mode
itself is one place on the stack; on the other models it is not read.

**On the Harmony 600, 650 and 700 the stack is read in the firmware**, on the 700's 2.8 and the 600's
and 650's 0.2 images, and three of the values it can hold are indirections rather than entries:

| stack byte | resolves through |
|---|---|
| `0xFD` | the current mode: its page's list, then the mode's own list |
| `0xFE` | the running activity's entry, the one `0x1F` band `0xFF` selects (`0x120` on the 700, `0x217` on the 600 and 650) |
| `0xFC` | the entry `0x1F` band `0xE8` names (`0x121`, `0x218`) |
| anything else | that base slot 9 index itself |

One variable holds the running entry, so an activity replaces the idle entry rather than stacking on
it. On all thirteen of Logitech's compiles for these models read there, one boot list pushes
`01, FE, FD, FC, 02` in that order, and band `0xE8` names entry 0, 3 or 4, so a key is looked up in entry
2, the `0xE8` entry, the current mode, the running entry, then entry 1. Entries 2 and 3 bind the
press of all 54 scans to shared lists; whether those lists consume a press depends on a return value
that is not known. Device mode leaves the running entry alone: no device list row selects or
pushes one.

**The order is the mechanism**: it is what lets one map override another rather than merely coexist
with it. The push and the pop are opcode `0x1F` with high byte `0xFE` and `0xFD` and the base
slot 9 index in the low byte, run by an entry's enter and leave handlers.

**Help is scan 3, and among the key maps only the running entry binds it**, on these three models: the
release and the repeat on 40 of 40 activity entries and 13 of 13 idle entries and on no other entry, and
scan 3 in no device mode, 0 of 83. Modes bind it too, 467 of them, all the remote's own help,
delay and status screens and none a device mode, start up screen or working screen. So an entry
with no scan 3 binding makes Help do nothing on its own screens and in device mode entered from it,
which is the form a composed activity takes. What Help does for a person is
[How a Harmony works](../how-a-harmony-works.md#help-belongs-to-what-is-running-never-to-a-device).

## Base slot 6: the mode table

Every screen the remote can show is an entry of this table, which is why it has hundreds of entries
where a Harmony has a handful of activities. No field says what kind of screen an entry is.

```
+0x00  u24  count
+0x03  u24  address[count]
```

A `u24` count, where the six pointer arrays use a `u8` or a `u16`, so this slot does not have their shape.
This holds on the 15 user configurations read across four architectures.

**The count is exactly one more than the largest `0x7E` operand, in every configuration read**, over counts
from 75 to 374, and every value in base slot 4's event map is in range too. So `0x7E` and
the event map both index this table, and `0x7E` is the instruction that **switches to the entry its
operand names**.

**The pointer does not land on the entry.** It lands inside the record, on a discriminator byte with a
`u24` back pointer to the record's start immediately after it, as base slot 5's infrared records
do:

```
at the record start   u8 count; { u8 tag; u16 operand; u8 opcode }[count]
at the table pointer  u8 kind; u24 the record's own start; u16 pages; u24 page[pages]
```

Records are contiguous and run to about seven hundred bytes, so the pointer lands hundreds of bytes past
the head. Over 2926 records in 21 containers read, the back pointer always points backwards, and the count read
at the start always gives a list that fits inside the record, where a wrong start overruns.

`kind` is 0 in 2326 entries read and 1 in 70, all of the latter on the Harmony 880 and 885 and the Harmony One.
The firmware tests its bit 0 and branches, so it is a flag; on the Harmony One a mode with it set is not drawn
by the mode switch, [below](#entering-a-mode).

The entry is `6 + 3 * pages` bytes: the offset and the stride are the two literals the consumer at
`0x16816` on the Harmony 700 feeds to its `3 * index + literal` helper.

The record's list maps a **tag** to one action list instruction, in the encoding under
[Tagged lists](#tagged-lists). Two tags are the handlers: **tag 7 when the mode is left and tag 6 when it
is entered**, the only two the Harmony 700's and the Harmony 600's images select, and on the Harmony One every mode
carries exactly one of each, 379 of 379. The other tags are key codes.

### A device's mode is device mode's keypad map

**Those key codes are device mode's keypad map**. The record's own list is the keypad and its
pages are the screen. The mode's two handlers, tag 6 and tag 7, sit in the same list and are not keys.
For every infrared group read whose device mode binds a key, the mode whose two maps are
largest for that group is unique, exists, and sends **only** that device:

| | count |
|---|---|
| device groups with at least one infrared code | 62 |
| a device mode found for it, sending only that device | 62 |
| keypad bindings across the 62 | 1607 |
| screen bindings across the 62 | 1826 |

Over the fifteen user configurations read on four architectures. Two of the 62 are one device on two configurations of one Harmony 700, an A/V switch whose own map binds
every key to **nothing** and whose screen is the whole of its device mode: no mode's keypad sends it, so
its mode is the one the device list's row enters. The two halves are
comparable in size and **which is larger varies**: the screen half is larger in 10 of the fifteen and the
keypad half in 5, so the total is not a statement that device mode is mostly screen. They are disjoint
populations: no scan code appears in both halves in any of the fifteen.

A mode's enter handler is not a key. Counted as one, a Help screen whose enter handler sends a device's input
code would look like that device's keypad.

**On the Harmony One the drawn device list's own row enters exactly this mode**, 8 of 8 over four
configurations. **On the Harmony 600, 650 and 700 the same holds for all 23 rows that can be compared**, over
five configurations.

**On those three models a device's mode binds every key**: on all 21 device modes of the four user
configurations the mode's own list holds 47 entries, the mode's two navigation entries, a `0x72` and a
`0x73`, and one per key, each sending that device's command or bound to **nothing**, never left
out.

How a device's map relates to the activities' maps is [base slot 9](#a-set-is-one-activitys-keypad-map)
below.

### The key table is the first mode record

**The container's key table, the table after the marker that closes the section table (`LWJL` or `WLWL`), is the first mode record**, byte for
byte: same offset, same count, same four byte entries. The tagged list encoding and the key table
encoding are one encoding.

So its length is the record's, and a record has two forms: **an empty one is the wide form**, a zero
lead byte and a zero count, two bytes where `1 + 4 * count` says one. That is the whole of it on
the Harmony 600's, 650's and 700's safe mode containers. On the Harmony 525 there is no key table at the
marker at all, and the record there is an ordinary mode record, 189 bytes in its safe mode
container.

**It is mode 0's own tagged list**, and each entry is a key event with one action list instruction, run
when mode 0 is on screen and the event matches, read in the Harmony 600's 0.2 firmware. Mode 0 is
the "Use the Harmony setup software to add an Activity on this button" screen on a Harmony 600 and 650,
which an activity key with no activity opens by pushing the mode and entering mode 0; a page with no text
on a Harmony 700, whose placeholder is mode 4; and "The battery level is low!" on a Harmony One.
An entry of `00 00 00` is a deliberate swallow: the key matches, the all zero instruction is dropped,
and nothing below it sees the key.

```
u8   event_code    event type in the top two bits, scan code in the rest
u16  operand       the operand of one action list instruction
u8   opcode        that instruction's opcode
```

**Logitech's compiler writes it as a constant per model**, ordered by
[the hash rule](layout.md#the-order-is-a-hash-tables-bucket-order):

| model | entries | content | containers carrying exactly these bytes |
|---|---|---|---|
| Harmony 600 and 650 | 162 | every scan 1 to 54 as release, press and repeat, each `00 00 00`, except the press of scan 25, `FC FF 07`: instruction `0x07` with `0xFFFC`, pop the mode stack | 19 |
| Harmony 700 | 163 | an enter handler, tag `0x06`, setting one state variable to 1 (opcode `0x80` plus its number: the low battery flag, the variable the Low Battery screen's Exit clears, which every battery screen sets on entry; 40, 43 or 44 in the configurations read), then the 600's 162 key events in the same order, all `00 00 00`, scan 25 included | 10, in 3 variants by that one byte |
| Harmony One | 55 | 52 presses plus `0x06`, `0x07` and `0x2D` with no event bits, each `0x7F`, calling the action list numbered by its own position, 0 to 54 | 34, every user configuration |
| Harmony 880 and 885 | 56 or 58 | 53 presses plus the same three as the One, in the same order on five configurations, with operands differing in 2 of 56; one Harmony 885 configuration has 58 | not one constant |
| the Harmony One's safe mode configuration | 2 | the presses of scans 47 and 46, a two button recovery screen | |
| the Harmony 700's region 3 | 0 | empty | |
| Harmony 525 | none | the byte where a count would sit after `CMAH` is zero; the keys are bound in the mode records instead, [its keys page](../remotes/harmony-525/keys.md#fifty-keys-and-every-one-is-bound) | |

On the Harmony 880 and 885, 890, and 300 and 350 it is not one constant: configurations agree in some
pairs and differ in others. **On the Harmony 300 and 350, which have no mode table, it is not a
mode's list at all**: it is entry 0 of base slot 9, the map looked up last, holding the device keys and the
activity's key, [their memory page](../architectures/harmony-300-350/memory.md#the-six-slots-the-firmware-was-read-for).

So the Harmony 600, 650 and 700 enumerate all three event types for every key, while the Harmony One and
the Harmony 880 and 885 record presses only.

**A screen program follows the list**, at the record's start plus the list's length, and every record
has one on **every** architecture read: 374 of 374, 237 of 237, 268 of 268, 103 of 103, 114 of 114, and 35 of
35 in a safe mode container. That program is where the region's large pictures are addressed
from.

### A mode's pages

Each `page[]` address is a record of two pointers, and on the Harmony One one byte in front of them, on
seventeen containers read across four architectures:

```
880 and 885, 525, 600 family   u24 list; u24 program                 6 bytes
Harmony One                     u8 lead; u24 list; u24 program        7 bytes
```

`list` is a tagged list and `program` is a screen program. The firmware searches the page's list for a
tag first and the mode record's own list second, and both offsets are read off the code: one routine
runs the list at `page + 0` and then the one at `entry + 1`. The lead byte is the zero based
index into base slot 17's hit map, stating which page of touch rectangles a touch on this mode page
consults, [below](#which-hit-page-a-mode-page-uses).

Two tags are searched in a page's list either side of the code that moves a wrapping page cursor,
`0x29` and `0x2A`; the mode switch looks them up too, [below](#entering-a-mode).

**Every page's list also has a second copy**, which nothing reads, [below](#the-pool-of-lists-and-the-copies).

2906 of 2906 page pointers read resolve; the page abutting an entry sits exactly six bytes before it on the
Harmony 880 and 885, the 525 and the 600 family and exactly seven on the Harmony One, in 2396 of 2396 entries,
which is how the record's length is known, since nothing states it; every `list` decodes as a tagged list and
lands in the run above base slot 7's table, which it fills to within 4 to 34 bytes; every `program` decodes as a
screen program.

**Prefer `program` over the root computed from the record.** On the Harmony 880 and 885, the 525 and the 600
family the first page's program is usually the same address; on the Harmony One it never is, because the stated
program begins with a call (opcode 22) to the fragment sitting where the computation lands.

### Entering a mode

**Entering a mode always shows its first page**, whatever entered it: an `0x7E`, the event map or the mode
stack. On the Harmony 600, 650, 665 and 700 the firmware's one mode switch looks up tag `0x2A` and then tag
7 in the mode being left, sets the current mode, **sets the page number to 0**, looks up tag 6 and then
tag `0x29` in the new mode, and draws its first page. **The Harmony One's 3.4 does the same, in
the same order**: tag `0x2A` and tag 7 in the mode being left, the current mode set, the page number set to 0,
tag 6 and tag `0x29` in the new mode, and its first page drawn, whose lead byte names the hit page a touch is
looked up in. One thing differs: a mode whose kind byte has bit 0 set is not drawn by the
switch and draws itself from its tag `0x29` list. On the nineteen Harmony One configurations of Logitech's read,
139 of 3594 modes have that bit set and 139 bind tag `0x29` in their own list, the same 139, every one a picker of
the clock's hour, minute, day, month or year. So nothing comes back to the page it left: a screen entered again,
by a key leading back to it or off the stack, opens on its first page. The other models are not read for this.

**A plain `0x7E` keeps nothing of where it came from**, so one page entering another and the other
entering it back holds no state on the remote, however many pages deep. **The mode stack does, and it is
three places with no check**, on the Harmony 600, 650, 665 and 700: instruction `0x07` with operand
`0xFFFD` pushes the current
mode, and with `0xFFFC` takes the last one off and enters it, doing nothing where it finds `0xFEFE`, the
value the remote fills the three places with at start. Neither compares the depth with anything, so a
fourth push writes over the bytes after the stack and a pop with nothing pushed reads the byte below
it. Logitech's compiles push and pop around the screens the remote comes back from by itself, the "add an
Activity" placeholder and Help's delay fixing, and enter a page of an activity's own plainly
both ways, [the favourites page](../architectures/harmony-600-650-700/compiler.md#a-page-that-opens-another-the-favourites-page).
**On the Harmony One the stack is one place**: `0xFFFD` copies the current mode into it, writing over what it
held, and `0xFFFC` enters what it holds unless that is `0xFEFE` and then empties it, so a second push loses the
first and nothing nests through it. Its touch buttons open other screens plainly instead,
the click and an `0x7E`, and its favourites page is entered and left so too,
[a touch button that opens another screen](../architectures/harmony-one/compiler.md#a-touch-button-that-opens-another-screen-the-favourites-page).

## Tagged lists

Base slots 6 and 9 both point at lists in this encoding, and one firmware routine reads both. Which of
the two forms applies is decided by the first byte, as the firmware decides it:

```
+0x00  u8   count                                     when nonzero
+0x01  { u8 tag; u16 operand; u8 opcode }[count]
```

```
+0x00  u8   0
+0x01  u8   count
+0x02  { u8 flags; u8 tag; u16 operand; u8 opcode }[count]
```

The firmware stops at the **first** entry whose tag matches and runs nothing else, so a duplicate tag is
unreachable through anything but its first copy. Bit 0 of `flags` in the second form is tested
after the match; what it selects is not known.

**Read the form from the byte that states it, never from the entries.** An empty wide list has no entry to
carry a flags byte, so judged from its entries it looks narrow and comes out a byte short.

A tag is a **key event code** where its top two bits are nonzero, by the split under
[Key codes](#key-codes-and-scan-codes): `0x81` is a press of scan code 1. A tag whose event type is 0 is a
handler or one of a handful of codes that are not key events.

## Base slot 9: the key map table

```
+0x00  u8   count
+0x01  u24  address[count]
```

Six to seventeen entries, each pointing at a tagged list, on the 15 user configurations read across four
architectures. **The largest index any configuration uses is exactly the count minus one, in all fifteen**,
over counts from 6 to 17.

**The pointer is the list**, unlike base slot 6's, which lands inside a record. Read a slot 9 target as
slot 6's shape, a `u8` and a `u24` back pointer, and not one of the 54 sets read gives an address below itself
where all 1616 of slot 6's do. So the extent is the list's own declared length.

The index is carried by opcode `0x1F` with the operand's high byte `0xFF` and the index in the low byte.
When it changes, the firmware runs the outgoing entry's list with **tag 2** and the incoming one's with
**tag 1**, the same leave and enter arrangement base slot 6 has with tags 7 and 6. Those two
handlers are the pop and the push of [the lookup stack](#how-a-key-press-is-resolved). An entry's
other tags are key event codes, so an entry is a set of key bindings with a lifecycle.

Of two configurations of one Harmony 700, compiled before and after one standard button was assigned
in one activity, this section differs in exactly one place: one added press binding in one
entry.

### What an entry is: a fixed prefix, one per activity, and one more

**An entry is one of three things, and a device is never one of them.** Split the table by which entries
the configuration's own `0x1F` ever selects:

| population | what it is | how many |
|---|---|---|
| never selected | a contiguous prefix, per model | 7 on the Harmony 880 and 885 and the One, 5 on the 600 family, 4 on the 525 |
| an activity's key map | one per activity | one per activity |
| the one left over | selected, and carries a tag 1 enter handler and no leave handler | exactly one |

15 of 15 user configurations read on all four architectures, and the prefix length moves with neither the
device count nor the activity count. On the Harmony 600, 650 and 700 the left over entry is
the **idle** entry, the one the `0xFE` indirection names when no activity runs, and its Help bindings
are the idle ones above. On a Harmony One configuration compiled for one television and one activity it is installed from the boot
chain and binds the Devices key, which is consistent with its being the idle map there too; its bindings send infrared codes in 6 of the 15 and not in the other 9.

How an activity is numbered and where its entry goes is
[Activities and devices](activities-and-devices.md#1-a-value-of-the-activity-counter).

**The Harmony 300 and 350 fill the table differently**, read in their firmware and on their five
configurations read, outside the fifteen above: entry 0 is the key table, entries 1 to N are the devices' maps,
one per device, and the activity has no entry, its key selecting a device's map instead,
[their memory page](../architectures/harmony-300-350/memory.md#the-six-slots-the-firmware-was-read-for).

### A set is one activity's keypad map

Over the fifteen user configurations read: 158 sets, 65 installed by something in the configuration, 50 of
those by an activity, and **exactly those 50 send an infrared code**. No set an activity does not
install sends one, so base slot 9 holds no spares. The other 108 send nothing, and 38 of them bind fifty
or more keys to lists of comparisons, register work and mode entries, which is a menu.

**Device mode's map is not here**: a device's own map is its mode record's own list,
[above](#a-devices-mode-is-device-modes-keypad-map). The Harmony 300 and 350, with no mode table,
are the exception, above.

For every pair of a device and a scan code, the command that pair sends is the **same in every activity
map that binds it**, 1096 of 1105, and 47 of 50 devices agree on every one of their buttons. The
nine exceptions are per activity overrides, an amplifier's input selection being the clearest. 970 of the
1096 are bound in every activity that drives that device and 126 in only some, which is authoring rather
than structure.

**Another device often holds the button in some of a device's activities.** Asked the other way round, over
the same 1105 pairs: in every activity that drives the device the button is that device's on 973, another
device holds it in at least one such activity on 101, nothing holds it in at least one on 82, and both on
51. A map entry that enters a screen carries the screen's number where a list's index would be, so it is not
read as a call of a list. It is concentrated: the
Harmony One's receiver in one configuration has 35 buttons, eight activities drive it, and 3 of the 35 are its
own in all eight. So a change written into every activity that
drives a device would take most of that receiver's buttons off another device, which is the writer's rule
[below](#for-a-writer).

**Reconstructing a device's map from that agreement is not sound and is not needed**, since a device's
own map is stated. Held against it: of 1123 pairs of a device and a key that some activity binds, the
device's own map holds the same command on 896 and a different one on 136 where every activity agrees,
and it binds a further 566 keys no activity binds at all. So the reconstruction is wrong on 13% of
what it can see and blind to a third again as much.

### The pool of lists, and the copies

The sets sit in a pool of tagged lists packed end to end, which also holds one list per mode page. The
pool is bounded at both ends without searching: it begins on the byte after a mode entry's page array
and ends at the lowest address above that which another reader already names, and a run must hold at
least one set on a list boundary. 29 runs in seventeen containers read, tiling exactly.

The lists that are not sets are **a second copy of every mode page's own list**, in mode table order: the
k-th copy belongs to the k-th page, 2906 of 2906 in all seventeen containers read with nothing left over on
either side. Every empty copy is in the wide form and every wide form one is empty.

The copy is identical in **meaning** and not in bytes. Form, entry count, tag, flags, opcode and operand
all agree per entry, with one exception: opcode `0x7F`'s operand is an index into base slot 10, and the
two copies name different table entries whose **action lists decode identically**, 5861 of 5861
pairs. A byte comparison of the two runs therefore reports a difference that is not one.

**Nothing reads a copy.** The tagged list runner has five references on each of the two architectures
read for it, the Harmony 700 and the Harmony One, and every one takes its pointer from a page record or
from a mode entry. Reading every byte position in a container as a `u24` finds 27 that name a copy
across seventeen containers, against 148.8 that chance predicts. Their position is implied by
everything packed before them, as a picture's is. Why the compiler emits them is not known.

## Base slot 8: the screen keys' bindings

```
+0x00  u8 count; { u16 operand; u8 opcode }[count]      one ordinary action list
       then repeated to the end of the section:
         u8 count; { u8 tag; u16 operand; u8 opcode }[count]
         0x00 bytes between records are skipped
```

An entry is an action list instruction with a tag byte in front. The walk consumes the section exactly, on
seven configurations read of the Harmony 880 and 885, the 525, the One and the 600 family, and a walk that starts
one byte out desynchronises immediately.

**The repeated records are the mode page lists**. Every mode page's list is inside this section in
all nineteen containers, and the leading action list plus those lists tile the section exactly, so the
walk above and the tagged list reading of base slot 6 are two names for one structure: a record is a
narrow tagged list, and the `0x00` it skips is the wide form's lead byte. The leading list is the
section's own and is `1 + 3 * count` bytes, 4 on the Harmony 880 and 885 and the One and 34 on the 525 and the
600 family.
**On the Harmony 880 and 885 the leading list runs at start only when it holds exactly one instruction**:
the start check's tail reads the count in the configuration in use and spools the one instruction after it
only when the count is 1, so
a list of two or more runs nothing, with no error. All sixteen Harmony 880 and 885 containers read hold one,
`0x7F 0x000A`.
On the Harmony 600, 650 and 700 it is the eleven start up entry points the firmware queues by index,
[the firmware's own wiring](../architectures/harmony-600-650-700/compiler.md#the-firmwares-own-wiring-on-arch-14).
Slot 8's `0x7F` instructions also call **every** action list in the final packed run, exactly once each,
which is the only thing that reaches those lists, [Actions](actions.md#0x7f-calls-a-list-by-its-index).

**A tag is a key press.** Under the event and scan split, every tag read is a press, `0x80`,
and the scan codes are model specific: 2, 8, 9 and 34 on the Harmony 600, 650 and 700; 43, 44 and 48 to
53 on the Harmony One; 30, 31, 38 and 39 on the Harmony 525; 5 to 8, 44 to 46 and 48 on the Harmony 880
and 885.

**Those are the keys the screen labels, and the two populations are disjoint**. A scan bound here
is a key the screen speaks for; a scan bound by a base slot 9 set is a key on the keypad, and in the
configurations read the two share no code at all on the 525, the One and the 600 family and exactly one on the
Harmony 880 and 885. One
Harmony 525 configuration binds a fifth screen key, scan 22, on a page that labels nothing.

**A screen key's label is the text drawn in its place**, and the place comes from two sources. On
the Harmony One base slot 17 states it: the key's rectangle, with the label attributed to the
**nearest** region rather than the first one containing its start point, and several strings in one
region joined in reading order. Elsewhere the keys sit in two columns beside the screen at rows measured
per model, from where activities whose names are derived without geometry are drawn; each model's keys
page states its rows. A row's band is about a line and a half deep, since an item may wrap; a
continuation line is at most 16 pixels below the line it continues, which keeps a menu footer out of a
label. A row holds one item across, belonging to both its keys, or one per column, split at the widest
gap between adjacent x positions when that gap is at least 24 pixels. 2001 labels come from the hit map
and 4914 from the rows, 98.9% of every screen key binding read, and they agree with the activity chain on 62
of the 63 keys where both give a name.

**Two configurations of one Harmony 700 show it.** The description of the one change between them
includes two new additional buttons; slot 8 grew by 8 bytes, an entry is 4, the record count is
unchanged, and exactly one record went from two entries to four.

**The key table is not the button to action map.** It is byte identical across that pair while the
change reassigned buttons. Slot 8 is where a screen key's press meets an action list.

## Base slot 17: the touch screen hit map

**On the Harmony 880 and 885 the firmware reads this slot as a digit entry table instead**, below; what
follows here is the Harmony One's.

**On the Harmony One this is where a touch lands**: a list of rectangles per page, each reporting a scan
code, read on the Harmony One 3.4 image and two configurations. It is empty, with a count of
zero, in every other container read, since the One is the only remote among them with a touch panel.
Where it is empty the section is **two** zero bytes rather than one, because the pointer lands two bytes
in front of the picture bank that follows it, which is the same bias the bank walk starts from; both
bytes are zero in all thirteen containers that do this.

```
+0x00  u8   pages
+0x01  u24  page[pages]
```

each page

```
+0x00  u8   areas
+0x01  u24  area[areas]
```

each area, twelve bytes

```
+0x00  u16  x
+0x02  u16  width
+0x04  u16  y
+0x06  u16  height
+0x08  u8   the key code a hit reports
+0x09  u24  the record's own address
```

The firmware walks a page in order and **returns the first rectangle containing the point**, with the
test half open on both axes, `x <= X < x + width`. Rectangles on a page do overlap, 104 pairs
in the configurations read, so a page's order is meaningful. The panel reports thirteen bit coordinates
and the largest rectangle reaches 4437.

A page's areas are laid out contiguously immediately before the page's own header, and each area's last
three bytes are its own address; both hold for every page and every area in both configurations.

### On the Harmony 880 and 885, a digit entry table

**The Harmony 880 and 885's firmware reads base slot 17 as a digit entry table**: a count, then three byte
pointers to entries, each entry opening with a flags byte, a number of digits and a timeout. With the flags'
bit 0 set, the finish turns at most six entered digits into a number; what the entry holds otherwise is not
known. The Harmony 350's raw slot 12 is read as a digit entry table too,
[the Harmony 300 and 350's slots](container.md#the-harmony-300-and-350s-slots); whether the two are one
structure is not known. An action list instruction `0x3F` in band `0xE0` arms, disarms, cancels or finishes an entry by its
index, and opcode `0x74` enters a digit. **The count byte is never
read**: both readers step over it to the entry's pointer, so nothing compares an index with the count.
The Harmony 720's application seeks the same slots in the same order.

**Every Harmony 880 and 885 container read leaves the table empty**, `00 00`, and no action list in them holds
opcode `0x74` or a `0x3F` instruction in that band. What the same slot is on the Harmony 525, 600, 650 and 700,
and how it lines up with the Harmony One's raw slots, is not read.

### What a code says

The code at `+0x08` takes ten values, 43, 44, 46, 47 and 48 to 53, which sit inside the block of scan
codes the One's key table carries where the Harmony 600, 650 and 700 number 41 to 54. A page's codes run
48 upward consecutively, then 43 and 44 for the two largest pages, and always end with 46 and 47, which
are a tall strip at each edge of the panel. Nine page shapes exist and no others.

**A code is a position, not a name**: the first area a page stores is scan 48, the second 49 and so on,
with 46 and 47 carried by the two edges wherever they sit. So which scan is which row differs
from page to page, and it does: on one configuration's activity menu the three rows are scans 50, 51 and
52 on the first page and 48, 49 and 50 on the second.

**A short device list page is the full page's rectangles**: for `r` rows it carries the full page's
first `r` row rectangles under scans 48 upward, the full page's bottom key rectangle under scan
`48 + r`, then the two edges, as the one row and two row pages beside a full page show on two configurations.

### The keys beside and below the screen

**The two rectangles at the panel's edges are the page turn keys, and no page binds them**. All
778 mode pages of four Harmony One containers offer both, and 0 of them carry a binding on scan 46 or
47. Those two rectangles sit outside the drawn area, which is the geometry saying the keys are beside
the screen rather than on it.

**They are bound in two other places**, neither of which ends in an infrared code, so a count of bindings that
send a code finds none for these scans:

* **Base slot 9 entries 1, 2, 3 and 4**, a press of each scan in each, so 8 bindings per container on
  all four. Those are the fixed prefix nothing selects. Entry 1 is the only one giving the two scans
  different lists, a beep then opcode `0x0f` with `0xFFA0` against `0xFFA1`, not decoded.
* **A mode record's own tagged list, exactly when the mode has one page.** Both keys on 538 of 538
  single page modes and neither on 0 of 58 multi page ones, 1076 bindings, every one a press, and 966 of
  them the **null instruction** of opcode 0 with operand 0.

So paging is a default the firmware supplies, and a screen with nowhere to page turns it **off**. All 12
one page list menus read carry those bindings.

**A mode of several pages states its page count in two more places**, on the Harmony One, over six
containers:

```
header (the program every page calls first, one per mode, 656 of 656 distinct)
  op 4 or 5 at (0x17, 0x12)   the total, equal to the page count, 58 of 58; absent on a one page mode
  op 4 or 5 at (0x23, 0x12)   the word, "pages" on all six
  op 0x17; op 0               a one page mode's header ends here, 598 of 598
each page, in its own program or where its switch arms rejoin, after a second switch on 7 of 73
  op 4 or 5 at (18 - w, 18)   its number, right aligned: w is the text's width in its font, so a "4"
                              starts at 12 and a "10" at 8; every page of all 58
  op 4 or 5 at (18, 18)       "/"
```

A one page mode draws neither the total nor a number. **531 of the 598 bind both page turn keys to the
null instruction**, 1086 of 1196 bindings; the other 67 name a list on one key or both, 15 of them only
lists of three null instructions. The total, the numbers and the bindings are independent of
each other.

**The two keys below the display are rectangles too**, and which of them a page enables is the
difference between the two list menus: a device list page has a rectangle for the left key only,
on 29 of 29 pages, bound to opcode `0x72`; an activity menu page has both, on 6 of 6, bound to mode
entries. **A key with no rectangle is not enabled**, which is what the right one is in device mode. The
left one is labelled "Activities" there and "Options" in an activity, with "Devices" on the right, and its
`0x72` maps a state variable's value rather than turning a page, variable 35 in one user configuration
and 40 in one compiled for a single television, so where it goes depends on what is running.

**The geometry is not user data.** Two Harmony Ones with entirely different configurations carry the
same 35 rectangle sizes and share 70 of 70 distinct records; only the number of pages differs.
The rectangles' places on the panel, the grid they form and the transform from panel units to pixels are
[the Harmony One's display page](../remotes/harmony-one/display.md#where-a-touch-lands-the-hit-map).

### Which hit page a mode page uses

**It is stated by the mode page**, in the Harmony One's `lead` byte in front of a mode page record's two
pointers, a zero based index into `page[]` above. Over two configurations read, 330 and 152 mode pages
and 42 and 32 hit map pages: every value in range with no gaps, every hit page named by at least one
mode page, and **no mode page binds a key code its indexed hit page does not offer**, on 268 and 104
pages. Shifting the index breaks 54 to 227 of them.

How Logitech's compiler numbers and places the hit pages, and the rules that build one from what a page
draws, are [the Harmony One's compiler page](../architectures/harmony-one/compiler.md#the-hit-pages-the-fixed-screens-name).

## Key codes and scan codes

A key event code is not a matrix address. **The top two bits are the event type and the rest is the
keypad scanner's own scan code**, mask `0xC0` for the event and `0x3F` for the scan code:

| Bits 7,6 | Event |
|---|---|
| `00` | none, the handful of codes that are not keypad events at all |
| `01` | release |
| `10` | press |
| `11` | repeat |

The split makes the Harmony 700's table 54 scan codes times three events, which a keypad can be. **On the 1.4
image the Harmony 300 and 350 run, the `11` event does not repeat**:
it fires once, when a key has been held for a time the configuration sets, and a press then ends in it or
in the release and never both, [their firmware](../architectures/harmony-300-350/firmware.md#a-held-key).
**On the Harmony 880 and 885 it does not repeat either**: it fires once, when a key has been down for the
hold delay, and the release is raised only for a key let go before that, [the 885's
keys](../remotes/harmony-885/keys.md#a-press-a-hold-and-a-release).

**A scan code's arithmetic is per architecture**, because the scanner that produces it is not one
routine across the family, so the same number means a different place on each:

| architecture | scan code | where it is stated |
|---|---|---|
| Harmony 880 and 885 | `(line - 1) * 4 + input`, 1 to 64, on a 4 by 16 lattice; nothing binds 64 | [the platform](../architectures/harmony-880-885/README.md) |
| Harmony 525 | `group * 8 + column`, 1 to 64, on an 8 by 8 matrix; nothing binds a multiple of 8 | [the platform](../architectures/harmony-5xx/README.md) |
| Harmony 600, 650 and 700 | `(row - 1) * 4 + column`, 14 rows of 4, 1 to 56, 54 bound | [the Harmony 600's keys](../remotes/harmony-600/keys.md#where-the-scan-codes-come-from) |
| Harmony One | not known, 1 to 55 bound; sixteen buttons share one sense line, so no count of the lines yields a code | [the Harmony One's keys](../remotes/harmony-one/keys.md#where-the-scan-codes-come-from) |

The first three are read in the firmware, and pressing every key of a Harmony 600 shows the column too,
`(code - 1) mod 4`.

The **position** of a key is a separate question and is not given by any encoding: an encoding says
which cell a code is, not which printed button sits in that cell. It does not follow from the codes
either, since no divisor puts a Harmony 600's digit row on one line. Each model's keys page names
its keys and says where each name came from.

## For a writer

* **A duplicate tag is dead data.** The firmware stops at the first matching entry, so a writer that emits
  two entries with one tag has emitted an unreachable one, silently.
* **Every mode page's list has a second copy, and an editor changes both.** Nothing reads the copy, so an
  emitter that omits it still passes every check the remote makes, and its position is implied by what
  is packed before it rather than stated. Because the copy sits 72 to 214 KiB away from the page's
  own list, an edit to a page's bindings touches two 64 KiB erase blocks, 187 of 187 editable pages across
  five configurations read on two architectures.
* **A one page screen deadens the two page turn keys, and growing it to two pages must undo that**, on
  the Harmony One. Leave the two null bindings and the file closes every count, passes both checksums,
  renders every page identically, and the second page cannot be reached. The header's total and
  each page's number have to be restated too, or the old total stays drawn. Cutting only the null
  instruction is conservative, since 15 of the 67 other one page modes bind lists of null instructions
  there.
* **A row is recognised by geometry, never by its code**, and an area appended anywhere but after the last
  content area renumbers every area after it, which silently moves a binding the page already
  had.
* **A Harmony 600, 650 or 700 device mode binds every key**, each to the device's command or to nothing,
  and a composed one must too: a key a mode leaves out is resolved further down the stack, against a map
  the device does not own. What a left out key then does on these remotes is not known.
* **A device's button is stated in its own map and again in every activity map that binds it**, so a
  change to it has to be written into each of them, or it is invisible in the activity a person is
  sitting in. An activity where another device holds that button is left as it is, and named
  before the change is made, rather than refused as a whole or overwritten.
* **An entry with no scan 3 binding has no Help**, on the Harmony 600, 650 and 700, on its own screens and
  in device mode entered from it.

## Not known

* What `kind`'s bit 0 in a mode entry selects on the Harmony 880 and 885 and the Harmony 600, 650 and 700.
* What bit 0 of `flags` in a wide tagged list entry selects.
* What a binding under tags `0x29` and `0x2A` is for on the Harmony 600, 650, 665 and 700: the mode switch
  looks up `0x2A` when a mode is left and `0x29` when one is entered, and Logitech's compiles for those models
  bind neither.
* Why Logitech's compiler emits the copies of the page lists; no configuration can answer it.
* Whether the left over base slot 9 entry is the idle map on the Harmony One, 880 and 885 and 525, as the
  Harmony 600, 650 and 700 firmware shows it to be there, and why its bindings send codes in only some
  configurations.
* Whether entries 2 and 3's press bindings on the Harmony 600, 650 and 700 consume a press.
* The order of the key lookup on the Harmony One, 880 and 885 and 525, which is read in the firmware on
  the Harmony 600, 650 and 700 only.
* What base slot 9 entry 1's `0x0f` instructions on the page turn keys do.
* The Harmony One's scan code arithmetic, and the position of a key on any model from its code
  alone.

## Where this is in the firmware

* **The mode switch on the Harmony 600, 650, 665 and 700**: at `0x147BA` in the Harmony 600's and 650's 0.2
  builds, at `0x1654C` in the 650's 0.4 and the 665's 0.5, and at `0x1679E` in the 700's 2.8. Before it writes
  the current mode it looks up tag `0x2A` and then tag 7; after it clears the page number (`0x0A3` on 0.2,
  `0x0CF` on 0.4 and 0.5, `0xF23` on 2.8) the page's address is read at offset 6 with stride 3, then it looks
  up tag 6 and then tag `0x29`, and draws that page.
* **The mode switch on the Harmony One 3.4**, at `0x281E2`: where a mode is current it looks up tag `0x2A`
  through `0x283F6`, the page's list and then the mode's own, and tag 7 in the mode's own list through the
  runner at `0x2E2F2`, before it writes the current mode `0x222`; then it clears the page number `0x21D` at
  `0x282AC`, reads page 0's address, reads the record's kind byte into `0xD38` at `0x28302`, looks up tag 6 at
  `0x28346` and tag `0x29` at `0x28350`, and unless bit 0 of the kind byte is set calls `0x28166`, which keeps
  the page's lead byte in `0x21C` and draws the page's program.
* **The mode stack on the Harmony 600, 650, 665 and 700**: the push and pop arms of instruction `0x07` are at
  `0x0F20A` in the Harmony 600's and 650's 0.2 builds, with the stack at `0x208` and its index at `0x207`, and
  at `0x0F64E` in the 650's 0.4, `0x0F864` in the 665's 0.5 and `0x0F660` in the 700's 2.8, with the stack at
  `0x111` and its index at `0x110`. The start routine fills the three places with `0xFEFE`, at `0x0E4F2`,
  `0x0E8C6`, `0x0EADC` and `0x0E8D8` in the same builds. Neither arm compares the index with anything.
* **The mode stack on the Harmony One 3.4**: instruction `0x07` with `0xFFFD` copies the current mode `0x222`
  into `0xE17` at `0x25820`, and with `0xFFFC` enters what `0xE17` holds through the mode switch at `0x25836`
  where it is not `0xFEFE`, then writes `0xFEFE` there. One place and no index.

