# Families

Every maker of televisions, receivers and set top boxes picked a way of spelling numbers in light, and
many picked several. Each of those ways is a **protocol family**: Sony's twelve bit scheme, NEC's, the
RC-6 that Philips and Microsoft use, and several hundred more. A family fixes the rhythm, how long the
opening flash is, how long a zero and a one last, how many bits there are, and what follows the number.
Two codes of one family differ only in the number they carry.

Logitech's device catalogue names a family for every code it holds and states each family's rhythm, which
is what lets a code stated as "Sony 12 Bit, number 0x910" be turned into light without ever having heard
it. This page is that bridge: how a family is named, how the catalogue writes a code, the rhythm table
that holds every family's rhythm, and what of a whole command a family's rhythm does and does not say.
How the number itself is spelt is [Frames](frames.md); how often a press sends it is [Sending](sending.md).
What this page says of the catalogue and the service is what Logitech's catalogue and service state; what it
says of configurations is measured in Logitech's compiles read.

## A family is named by Logitech's catalogue

**A family is named by Logitech's catalogue, matched on the rhythm their own definition states, and never
by their analyser.** Logitech's analysis service, which answers a list of durations with a family
and a number, is a decoder of their own database rather than of infrared: it accepts two rhythms their
compiler does not emit and names both, it returns a fifteen bit Sharp code as `Makita 10 Bit` with
ten of its bits, and it misnames three families the catalogue names otherwise. Its family names are also
coarser than the catalogue's, and it recognises a rhythm only at the bit counts on its own list.

The lookup key is the carrier, the header and the four durations, matched exactly, with the width from
the definition's keycode field narrowing the 24 rhythms that more than one family holds; 17 rhythms stay
ambiguous after that and keep the name they carry, since a guess is worse. A row of the rhythm table records the
analyser's name in `heardAs` where the two differ.

**One entry per family, and one carrier per family.** No family arrives at two carriers, Logitech's
definitions stating one each, and the carrier is in the key because a rhythm is only a rhythm at a
frequency. The analyser calls two families by one name, `Sharp 48 Bit 2` at 38 kHz and `PanasonicV2 48 Bit`
at 36.4 kHz.

**`Toshiba 32 Bit` is the NEC rhythm exactly**, a header of 8990 and 4490 and cells of 568, 552 and
1662, and it is the largest family in Logitech's catalogue, more than a third of the distinct codes
measured. A `Dual` family is the same rhythm as its sibling, to the microsecond, so the word counts
frames rather than describing durations.

**The calibration is what makes a name taken from the catalogue believable**: 34 of the 35 rhythms
measured off Logitech's compiles are reproduced from Logitech's own definitions field for field and none
disagrees, and 29 of 29 measured blocks rebuild from them. The two routes have nothing in common:
one is durations read off configurations Logitech's compiler produced, the other their statement of the
protocol.

## How the catalogue writes a code

**A code is `G:<family>:(<A>)(<B>)(<C>):<n>`, and slots A and B both hold content.** Slot C is
empty and the trailing number is 3 in every one of 2921 distinct codes over 5219 commands. A slot holds
items joined by `_`; an item is a **value**, a one digit position prefix and hexadecimal digits, or a
**word** naming a standard frame of the protocol instead of stating it. Seven slot shapes occur, and six item
sequences once the two slots are read as one list, since a value in each slot and two values in slot B both
read as two values:

| distinct codes | slot A | slot B | families like |
|---|---|---|---|
| 1026 | a value | `Repeat` | Toshiba 32 Bit |
| 936 | empty | a value | Sony 12 Bit |
| 512 | empty | two values | Sharp 15 Bit, Samsung 38 Bit |
| 293 | `Start` | a value | JVC 16 Bit |
| 119 | empty | three values | Philips Hurd 16 Bit LongToggle |
| 28 | empty | `Start`, two values, `Trailer` | MitsubishiO1 Dual 8 16 Bit |
| 7 | a value | a value | Pioneer 32 Bit 2 |

Reading slot B alone refuses every Toshiba code, since it finds the word `Repeat` where it wants a number,
and on a two value code such as `Pioneer 32 Bit 2` it sends the second frame as the whole command, which
parses and sends half of what it should. `Repeat` is the protocol's ditto frame, `Start` a lead in
sent once before the payload and `Trailer` a closing frame. **A word is the name of a segment**, and over
the whole catalogue there are fourteen of them, each naming a segment its own family holds on 1158009 of
1158024 occurrences; a word naming no segment of its family is refused. In order the position
digits form exactly four runs, `0`, `00`, `01` and `012`. **The digit is a segment id**: a Harmony
Touch's firmware splits an item with an `x` in second place into a segment id and a value, and names its
segments by the same rule, so `0x` is segment 0 and a separator, [the Touch's devices and
infrared](../architectures/harmony-touch/devices-and-infrared.md#how-a-code-becomes-durations).

**`Start` tells two codes of one value apart.** A device can state the same number twice, under two families
whose rhythms differ: one JVC device in the catalogue states 0xC508 as a `JVC 16 Bit` code and its complement,
0x3AF7, as a `Panasonic 16 Bit` code, and both read as 0xC508 off their records, so a match on the value alone
hands the Panasonic record to JVC. JVC's code states `Start` and Panasonic's does not, and the JVC record opens
with a lead in where the Panasonic record opens on its first bit, so **a code stating `Start` is matched only
by a record that opens with a lead in**. Two families state the word, `JVC 16 Bit` on all 457 of its
commands and `MitsubishiO1 Dual 8 16 Bit` on all 28, and every record of both opens with a lead in. The
converse does not hold: `Sony 12 Bit` states no word and opens with a lead in, so a code without the word says
nothing about one.

**A value is read at the widths and in the bases its family's definition states, never its name's.**
A family's name states one width per value, `Samsung 16 and 20 Bit` a 16 and a 20, but the name's
number is the digit count on some families, neither the digit nor the bit count on as many, absent on
others, and right but overflowed by the value on a few, so reading the name refuses 53304 catalogue
commands of 156 families. The definition reads all but 172, which are not infrared codes (`HID 16
Bit`, `Roku IP`, `Sonos IP`) or are misspelt in the catalogue. The base comes from the definition's
cell count, and **it is per field**: `Grundig 7 Bit Quad` writes one plain bit and then seven
quaternary digits. Read with the base right, the notation reads whole, 2921 of 2921 distinct codes
and 33 of 33 families in a census of 5219 commands: `Galaxis 16 Bit Quad Toggle` writes its digits in
base four, and the width check that refuses all 69 of its codes in hexadecimal accepts all 69 in base
four. `Quad` in a family's name is not the base, though: it is nothing at all on `Quad 5 Bit`,
which states two symbols and five bits. In the SDK `statedCodeOfDefinition` is the reader.

**A code's family is the definition its keycode spells, or, where none is spelt so, the one spelt the same
but for letter case and spacing**: trimmed, runs of white space made one, case set aside. Five
spellings in the catalogue name no definition, 222 commands (`Ada 40 Bit`, `AudioAnalogue 14 bit`, `DAM 12
Bit`, `toshiba 32 Bit`, `Intellibus 17 Bit ` with a trailing space), and Logitech's own `ProtocolId`, which
every command of their service carries beside its keycode, names the folded match on every one of them and
the exact spelling on every other command carrying a keycode, 13292991 of 13293293 counted per
device. The 684 definitions fold to 684 spellings, so a folded spelling never fits two.
In the SDK `catalogueProtocol` is the lookup.

**A definition's `KeyCode` field states a block's shape whole.** It carries three lists, `Start`,
`Repeat` and `Finish`, each naming segments by name and by kind, an infrared segment carrying a payload
or a code segment of literal durations. `Repeat` is one repetition in order, `Start` precedes the first
one, and `Finish` is what a key release sends.

**A command can state more than its family's definition does, and where the two differ the command
wins.** Five shapes occur in the catalogue:

* **A command's keycode states its own cycles**, and the definition's `KeyCode` is only the family's
  default: `RCAV1 24 Bit 2`'s definition repeats its second segment, whose lead in is 4000 us, while every
  one of its 815 commands names segment 0 in both groups, whose lead in is 19800.
* **How many frames a code sends is the greater of the fields its definition declares and the values the
  code states**: `Revox 11 Bit` declares one field and every one of its codes states two values, and 79
  commands over six families have that shape.
* **A frame's width is its field's, and the name may state the total instead**: on 23 of the 202 families
  whose codes state several values, so `Daewoo 16 Bit` sends two frames of eight bits.
* **A second segment states its own header**, which need not be the frame's: `Samsung 16 and 20 Bit`'s
  second frame has none and opens on a bit cell, and `BelCanto 16 Bit`'s is 525 and 4200 where the frame's
  is 8400 and 4200. A repeated segment's period likewise runs from the start of its own segment, its own
  lead in included: `Daewoo 40 Bit` repeats a segment leading in with 9000 and 2260 where the frame's is
  9000 and 4500.
* **A toggle bit's position counts from the top of the field**: `Thomson 12 Bit Toggle` states `toggleBit`
  4 over 12 bits and its protocol string writes `Code0A:4, T:1, Code0B:7`, so the toggle is the fifth bit
  sent.

## The rhythm table

**The SDK's rhythm table holds one entry per family, 681 of them**, generated into `protocols.ts` in
`packages/config/src` and never edited by hand. An entry is a family at its carrier, the frame in one of the six
shapes [Frames](frames.md) describes, and, where known, the whole first block and the held block.

**`source` says where an entry's durations came from, and it is the field to filter on.** 37 entries were
measured, most off configurations Logitech's compiler produced for chosen devices and some off configurations
people use; **644 are `source: 'stated'`, Logitech's own definitions converted for families no configuration
measured holds a record of**. A stated row carries `codes: 0`, `exact: 0` and `spread: 0`, which are the true
numbers rather than placeholders, and no `tailExact` and no `heldExact`, since those count the records that
rebuilt from the row and there are none. Anything counting what reproduces a recorded code excludes those rows.
`exact` is how many of a measured family's codes the row reproduces to the microsecond, and `spread` the tightest
band covering all of them, zero on every row.

**`carriedFirst` says a cell states the half that carries the bit first**: seven stated rows set it, and
only where storing the pair the other way round would change the wire, which is why 30 further families
stating it that way do not. No measured row sets it, a decoder reading a stored train as mark and
space pairs by construction.

**33 of the 644 stated rows carry a whole block, `tail` and `held`, derived from the definition rather than
measured**, and the others carry a frame and nothing after it, so `blockOfStatedCode` refuses them. The
derivation reproduces all 29 blocks measured off Logitech's compiler to the microsecond, which is why a derived
one is believed. What a definition mostly does not state is **how many times a repetition is sent**:
`pressMinimumRepeats` is stated on 39 of the 684 definitions and null on 645, and where it is stated for a
measured family it is right on five of five. The table never defaults it, because three would fit 22 of 24
unstated measured families and that is a fit rather than a derivation; a code of such a family is built at the
device's own count instead, [Sending](sending.md).

**`also` holds a family's other rhythms**, for a family that sends more than one inside a press, below;
four rows carry it.

## What follows the frame

**The timings are the device's, not the command's.** 52 of 58 device groups measured use one set
of timings for every code they carry, and six use two. Logitech's service states a code as a family and a
number with the durations null, `Raw` null on all 5219 commands of a census, so a command fetched
from it can be written using the timings of any code of the same device a configuration already holds,
and the rhythm table serves the rest.

**Nothing after the frame is derived from the frame.** A block repeats the frame 1, 3, 7, 11 or 30
times, the gap between consecutive copies is byte identical in all 3502 records that frame, and what
follows the last copy is 140 distinct shapes, copied rather than computed. A block's tail is
copies, literal words and pads sharing one value, measured per family, and a tail can hold a second
command: 226 records of Logitech's compiles read hold a second, different code in one block, a complement, a
near variant or a constant lead in, systematic per group rather than authored, so a tail copied from a sibling
code sends the sibling's second command.

**Two things a derived block does not claim.** Its long gaps are chunked greedily into stored
words of at most 32767 microseconds, where Logitech's compiler chunks inconsistently, so it matches on
the wire and not necessarily word for word; and a family whose codes all carry the same number of set
bits cannot show whether its gap is padded or literal, which is why the measured rows keep their measured
blocks.

## Several rhythms in one press

**One family can send more than one rhythm inside one press, and 44 of Logitech's 684 definitions
do.** `Classe 16 Bit Toggle` sends a lead in, four mode bits at a 442 microsecond half cell,
**one** bit at 880 and sixteen data bits back at 442, as three segments with three different cells, which
is RC-6's shape. One rhythm per family would send a third of such a command, and those families hold 84694
catalogue commands.

`also` on a table row holds the family's other rhythms, and a block's copy item carries `shape`, an index
into that list offset by one because index 0 is the row itself. **A copy naming a rhythm the row
does not hold throws rather than falling back on the first**: a fallback would send one segment in
another's rhythm and produce a waveform that looks well formed. 481 of the 504 derivable blocks are one
shape, 14 send two and 9 send three.

**A lead in is part of a rhythm's identity for the two shapes that have no bare form.** A pulse
timing copy can be emitted bare, by zeroing its header, so a segment differing only in its lead still
takes the route of literal words in front of a bare copy. A biphase or cell table copy has no bare form,
so its own lead has to be its own rhythm.

**A digit's width is per segment.** `Motorola 16 Bit Quad Toggle` states eight base four digits,
one plain bit, then seven more base four digits, so one multiplier for the family is wrong for two of its
three segments. **A segment states its own width inside `Payload`**, which is the only place a secondary
segment's width is stated.

**Which of the code's values a copy carries** is the k-th field of that group with that segment, for the
k-th time the group names it, which reduces to counting payloads where every field names one
segment. The field order is `sequence` then `token`, and `token` alone is ambiguous on 103 of the
681 definitions that state fields. Three guards are needed: a position asked for needs a field of its own, or
the payload counter is used instead; the widths repeat where a code states a whole multiple of them, and a count
that is not a whole multiple stays a refusal; and the ceiling on a frame index is the code's own value count,
since a code may state fewer values than the definition has fields.

## Naming the commands a configuration sends

**A configuration numbers its codes and names none of them, and Logitech's catalogue names them.**
Nothing in a configuration says which of a device's ninety codes is volume up: the record carries
durations and the action list carries an index. Logitech's device catalogue states a name beside every
code, and a device group is identified in it by the **numbers its records decode to**, which works
because a number is specific: in one edition of the catalogue, 104938 distinct numbers covered 2067863
commands, and in a later edition 105006 covered 2087266. Over Logitech's compiles read, 36 of 38 device groups identify, 31 of them on every number they send,
and 537 of 598 button bindings get a command name; on two configurations Logitech compiled for chosen devices
every binding does, 70 of 70 and 78 of 78.

The name must be taken from the identified device's **own** codeset and never from the catalogue at
large, since a number alone is held by several manufacturers. And the identification's margin is
part of its answer: the catalogue holds ranges of near identical codesets, so a device matching 108 of
108 often has a runner up at 105, and the true answer is a model range. In the SDK `catalogue.ts` in
`packages/config/src` is the reader, and a definition taken from it records so per code, as information that
limits nothing.
