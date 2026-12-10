# Header records: base slots 0, 1 and 3

Three small records at the front of every configuration say what it is rather than what it does: **names**
for the things it controls (base slot 0), **which remote** it was built for (base slot 1) and **when** it
was built (base slot 3). The first two are read by the host software and by nothing on the remote, so a
wrong value in them changes nothing the remote does. The third is the moment the remote measures
the configuration's age from.

How base slots relate to the raw slots of each architecture's section table is in
[the container](container.md#one-table-four-architectures). The Harmony 890 and 895 are the exception
throughout this page: they have no base slot 0 and keep their architecture record in raw slot 0, which
[their memory page](../architectures/harmony-890-895/memory.md) describes.

## Base slot 0: the name tree

A tree of named nodes, and the only `0xFEED` framed section in a container: exactly one frame, always at
base slot 0, and no other `0xFEED` byte pair in a container closes as a frame. Every container has one, and
in the Harmony One's factory safe mode container it is empty.

```
+0x00  u16      0xFEED        stored little endian, so `ed fe` in the bytes
+0x02  u24      length        counted from the tag, stops short of the terminator
+0x05  ...      nodes         packed end to end, up to +length
+len   u16      0xBEEF
```

**The length is three bytes, as Logitech's client reads it.** The byte at `+0x04` is zero in every
container read, because the largest name tree read is 2326 bytes, so no configuration separates a two byte
reading from a three byte one; a reader takes the wider one, which survives a bigger tree.

**The section is `length + 2` bytes**, the terminator sitting outside the field, and the base slot 1
pointer lands on exactly that byte in every container read. **An empty frame states a length of zero** and is seven bytes, `ed fe 00 00 00 ef be`,
with its terminator five bytes in: read `length == 0` as "empty" rather than as an offset. Nothing
on the remote reads this section, so no firmware rule decides the empty case.

A node:

```
+0x00  u8       A7            the tag
+0x01  u16      n             4 + the name's length, so the field counts level, index and name
+0x03  u16      level         0 is the top of the tree
+0x05  u16      index         within its level
+0x07  u8       name[n - 4]   the name's bytes, not terminated
```

**A name is one byte a character, in Latin-1, where Logitech's compiler writes a letter beyond ASCII**: a French
Harmony 650 compile spells its device names' `é` as `0xE9`, the one configuration read whose names hold a letter
beyond ASCII. The SDK writes a name the same way where every character is one of Latin-1's, and in UTF-8 where one
is beyond it, or where its Latin-1 bytes would also read as UTF-8, so a reader takes a name holding a byte past
ASCII as UTF-8 where it is well formed UTF-8 and as Latin-1 otherwise. Nothing on the remote reads the tree, so
the choice of UTF-8 decides nothing the remote does.

**The nine bytes `A7 08 00 00 00 00 00 "Root"` are one node**, the node named `Root` at level 0 index 0,
whose `08` is its own length field. Every user configuration holds it first and the Harmony 525's safe
mode container holds it third, so a reader must not depend on the position.

The nodes tile the frame exactly in every container with a non-empty frame: the walk lands on the byte
`length` names, with nothing left over and nothing short. A walk that does not land there has misread the
tree, and none of its nodes are to be trusted.

Two properties make this a tree rather than a list of strings:

* **Level 0's indices are a permutation of `0..n-1`**, in every container, whatever order the nodes
  appear in. So the index is the node's place and the file order is free.
* **Every level 1 index is below base slot 13's state variable count**, in every container, at 93 of 94
  on a Harmony 700 and 19 of 21 on a Harmony 525. So **level 1 names
  [base slot 13's state variables](state.md), entry by entry.**

Level 2 appears on the Harmony 880 and 885 and the Harmony 525 only, holding a small menu under
`HarmonyAssistant`. The order Logitech's compiler stores the nodes in, a hash order of the variable
index, is in [the layout](layout.md#the-order-is-a-hash-tables-bucket-order).

A level 1 name is three parts, `<label>_<qualifier>_<values>`:

* **`values` is the variable's range**, the `max` field of its base slot 13 record plus one, in all 250
  named variables read.
* the **qualifier** is a Logitech device identifier on the Harmony 600 and 700 configurations, six digits
  or more and never stored in the container as a number, and a small number on the older
  generators.
* the **label** is what the variable is: a device's name and a function of it, or one of the words the
  generator always emits. `CurrentActivityState_0_<values>` is in every container that has a name tree,
  and its `max` is the number of activities the configuration defines.

No firmware routine reads this section, so the correspondence with base slot 13 rests on the index and
the range agreeing, not on a consumer.

### No build read reaches base slot 0

**On every firmware build in the table below, no read in the code reaches base slot 0, and the trailer checksum
crosses it.** Each of these programs reaches a configuration's header through one routine that sets the read address to the container's
start plus an offset held in one variable, and three things hold on every image:

1. **The section seeker is never asked for raw slot 0 or 1.** It computes `0x0B + 4 * slot`, and every call site
   stores a literal slot just before the call: raw slots 2 to 19 but 8 on the Harmony One, 3 to 17 on the
   Harmony 600, 650, 665 and 700, and 3 to 12 on the Harmony 300 and 350.
2. **The header routine is called by the seeker and the boot validator alone**, six call sites, the validator's
   five with offsets 0, the end marker's, 4, 4 and 0. So the pointers at `0x0B` and `0x0F` are read by nothing
   that names them.
3. **Nothing else names the container's start from a constant**: every other read of a configuration starts
   from an address taken from data, a pointer the configuration states or a position saved from an earlier read.

The one read that crosses base slot 0's bytes is the validator's trailer checksum, which sums every word from
the start to `end_addr` and interprets none.

| build | section seeker | header routine |
|---|---|---|
| Harmony One 3.4 | `0x2BA76` | `0x2BA2C` |
| Harmony 600 0.2 and Harmony 650 0.2 | `0x18020` | `0x18008` |
| Harmony 650 0.4 | `0x10B72` | `0x10B5A` |
| Harmony 700 2.5 | `0x182E8` | `0x182D0` |
| Harmony 700 2.8 | `0x10B92` | `0x10B7A` |
| Harmony 665 0.5 | `0x18D1C` | `0x18D04` |
| Harmony 300 and 350 1.4, as packaged and as read off a remote | `0x10BCE` | `0x10BBA` |

**What it does not show.** An address assembled in data memory from constants would escape the third check, so on
the six Harmony 600, 650, 665 and 700 builds every variable later moved into the table pointer's top byte was
searched for a stored constant start. Each build has one, a 3 that is the first of the light levels' fallback, 3, 5, 10 and 32, in
a scratch byte the handlers that read an address operand share; those handlers fill it with the address the
configuration states, or the position being read, before it reaches the table pointer, so the 3 never becomes an
address. Whether the Harmony One and the Harmony 300 and 350 hold such a constant is not known, and where a
configuration states an address, it is the configuration that decides what it reaches. On the Harmony 525 the
seeker is never asked for raw slot 0 or 1 either, and its header routine is not read for this; the Harmony 880,
885, 890 and 895 are not read for it at all.

### Our record, after the tree

**A configuration the SDK builds carries a record of its own in base slot 0, after the tree's `0xBEEF` and
before base slot 1**, and only for a model whose firmware builds are listed above. The record says what built
the configuration and names the document it was built from, without carrying it: the document's id, a checksum of
the document, and per device its name and the catalogue device it was chosen as, per activity its name and its type,
so a configuration read back off a remote can be held against the document a person keeps, and taken over with those
choices made where the document is gone. The tree is left as Logitech's software writes it, so a reader that walks the frame by its own length never meets it, and base slot 1's
pointer lands after the record rather than on the tree's terminator. A configuration without one, Logitech's among
them, holds nothing between the two.

```
+0x00  char[8]  "FHSDKREC"      the mark
+0x08  u8       2               the record's own version
+0x09  u24      length          bytes from +0x0C to the record's end
+0x0C  u8       n               the length of the FHSDK's version
+0x0D  char[n]  version         printable ASCII
       u16      text length     the content's JSON, in UTF-8 bytes
       char[]   text            the content, below
       u32      CRC-32          of the bytes from +0x0C to here
       0 to 15  zero bytes, so the whole record is a multiple of 16 bytes
```

Little endian, as the rest of the container. **The first twelve bytes are the same in every version**, so a record of
a version a reader does not know is still found, measured and stepped over by its length; such a record is answered as
of another version and not read further. The content is one JSON object with its members sorted by name and no
spaces: `documentId`, where the document has one; `checksum`, the SHA-256 of the document's JSON written the same way,
as 64 hexadecimal digits, so the same document gives the same checksum whatever order its members were written in;
`devices`, in the document's order, each `name` and, unless the device is kept on the codes a remote stored,
`catalogue` with its `entry` in the catalogue and, where the definition states them, `source`, `manufacturer` and
`model`; and `activities`, each `name` and `type`. No command, code, key, sequence or setting is in it.

The whole record is at most 8 KiB, a bound of the SDK's rather than the format's, since nothing on the remote
bounds base slot 0. A setup of nine devices kept on their own codes and seven activities takes 688 bytes, where
the document itself is three and a half megabytes. **It never identifies a remote**: the same
file can sit on two remotes, so the record says who built a configuration and from what, and nothing about which
remote holds it.

## Base slot 1: the architecture record

Seven bytes, and the only place a configuration states which remote it is for. A configuration read off
a remote over USB arrives with no [EZHex header](ezhex.md), and the cookie is not enough because `GSPM`
covers the Harmony One, the Harmony 600, 650 and 700 and the Harmony 300 and 350 alike, so this record is
what makes a configuration describe itself. Its architecture number is the format's own value: 8 is the
Harmony 880 and 885 family, 9 the Harmony 525 family, 12 the Harmony One, 14 the Harmony 600, 650, 665 and
700, and 16 the Harmony 300 and 350.

```
+0x00  u8       architecture   8, 9, 12, 14 or 16
+0x01  u8       architecture   the same value again
+0x02  u16      version word   low byte the skin, the model's number; high byte 0x0D
+0x04  u8[3]    00 00 00
```

Examples: `0c 0c 3b 0d` on a Harmony One, `0e 0e 49 0d` and `0e 0e 42 0d` on a Harmony 600 and 700,
`09 09 16 0d` on a Harmony 525, `09 09 43 0d` on a Harmony 515 and `09 09 30 0d` on a Harmony 555, `0e 0e 4b 0d` on a Harmony 665, `08 08 0f 0d` and `08 08 11 0d` on a Harmony 880 and 885. The
Harmony 350 states architecture 16 and skin 104 the same way, `10 10 68 0d`, and the Harmony 300 states its own skin, `10 10 4f 0d`, 79 on the European model. The skins are the model numbers
in [the remotes index](../remotes/README.md). On the Harmony 890 and 895 the record is raw slot 0,
`0a 0a 13 0d` and `0a 0a 17 0d`.

On seventeen containers of the Harmony 880 and 885, the 525, the One and the 600 and 700, each with its
architecture known from the EZHex header's `PROTOCOL` field or from the firmware package it was taken from, the
record states that architecture.

**The record is up to seven bytes, not exactly seven.** The Harmony 525's safe mode container carries
three, with base slot 2 starting immediately after, so the record's extent is the gap to the next pointer
like every other section's, and a reader that takes a fixed seven reads base slot 2's first byte as part
of the version word. **And a container can carry the record without stating anything in it**: the
Harmony 880 and 885's safe mode container, inside their firmware images, has two bytes and both are zero,
so it declares architecture 0. That makes three behaviours over three safe mode containers: the
Harmony One's names its own model exactly, the Harmony 525's names skin 18 where the remote it came from is
skin 22, both being what Logitech's table calls the Mocha Decaf family, and the Harmony 880's names
nothing. The one inside a Harmony 515's application image names skin 67, the skin of the remote it was read
off, in a full seven byte record. The one inside a Harmony 555's names skin 41, the Harmony
550, in three bytes, where the remote it was read off is 48, so **the skin a safe mode container names is not
always the remote's own**. 18, 67 and 41 are each the lower skin of their regional pair, which fits all three on the Harmony 525
family; what decides the skin a safe mode container names is not known. On the Harmony 600, 650, 665 and 700
the safe mode configuration at external `0x020000`, the status screen library, names the remote's own skin in a
full record where it was read: 71 on a Harmony 600 and 75 on a Harmony 665, the 665's built
in 2017 where the 600's was built in 2009. **So a reader must not take a model or an architecture out of a safe mode container**; the
record is load bearing for user configurations only.

### The version word

What the word means as a whole is **not known**. The values read:

| container | architecture | word |
|---|---|---|
| Harmony One safe mode container, from firmware 3.4 | 12 | 3126 |
| Harmony 880 and 885 user configurations | 8 | 3343, and 3345 on one 885 |
| Harmony 525 user configuration | 9 | 3350 |
| Harmony 515 user configuration | 9 | 3395 |
| Harmony 515 safe mode container, inside its application image | 9 | 3139 |
| Harmony 555 user configuration | 9 | 3376 |
| Harmony One user configurations | 12 | 3387 and 3382 |
| Harmony 700 user configuration, and the container inside 700 firmware 2.8 | 14 | 3394 |
| Harmony 600 user configuration | 14 | 3401 |
| Harmony 665 user configuration | 14 | 3403 |

It is not the architecture, since the Harmony 600, 665 and 700 show three values; not the contents, since
Harmony 880 and 885 configurations that differ in 73 to 84 percent of their bytes share it; and **not fixed per remote**: one Harmony One
carries 3387 before a sync with Logitech's service and 3382 after it.

**The low byte is a skin number** in Logitech's own numbering, in plain binary on every
architecture. Seven of the nine containers read whose remote's skin is known from elsewhere carry it exactly, 54, 66, 71, 72, 22, 15 and 17. The two that do not carry 59 and 73, the **European variants of
those same two models**, the Harmony One EMEA and the Harmony 600 EMEA, per Logitech's product
catalogue. A Harmony 515's configuration, read off a remote whose descriptor states skin 67, carries
67 as well, and a Harmony 555's, read off a remote whose descriptor states skin 48, carries 48, and a Harmony
665's, read off a remote whose descriptor states skin 75, carries 75. So it names a model the way a skin does. **Which member of a regional pair a
configuration carries is not known**: the locale passed to the compiler and the product the account holds are
both candidates. The high byte is `0x0D` in every container built from 2009 on and `0x0C`
in the Harmony One's 2007 factory container, and in the safe mode container a Harmony 515's application
image carries, built in 2008.

**Nothing on the remote reads this section, or base slot 0.** The firmware's section seeker is called with
raw slots 2 to 19 but 8 on the Harmony One and 3 to 17 on the Harmony 600, 650, 665 and 700, and with 0 and 1
on none of them, so both
are host side records. That is why a wrong value here has no effect on the remote, and why an editor
**copies** the word rather than computing it.

## Base slot 3: when the configuration was built

An eleven byte framed record:

```
+0x00  u16      0xADDF         tag
+0x02  u8       second         0 to 59
+0x03  u8       minute
+0x04  u8       hour           24 hour
+0x05  u8       day of month   0 to 30, so the date is this plus one
+0x06  u8       day of week    0 = Sunday, 1 = Monday, ... 6 = Saturday
+0x07  u8       month          0 = January
+0x08  u8       year           offset from 2000
+0x09  u16      0xEFBF         terminator
```

Of the 24 orders of the four date bytes, times two month bases, times seven weekday offsets, this is the only
one consistent with every container read.

**The day of week is not an independent field.** It is the weekday of the date, counted from Sunday as 0,
and the date is the stored day **plus one**: the firmware's month end routine compares the stored day
against one less than each month's length on every image read, those of the Harmony 880 and 885, the 525, the
One, the 600, 650 and 700 and the 300 and 350, and twenty three stamps with a date known from outside decode to it.
A record whose weekday disagrees with its date, or whose day is past its month's last index, is to be refused
rather than reported.

The tag pair, `0xADDF` and `0xEFBF`, occurs **exactly once in every container read**, unlike base slot 0's `0xFEED`, which occurs
about once per 64 KiB by chance, so this record can be found without a pointer. That is what
[the container's base address](container.md#finding-the-base-address) is anchored on.

**The section is fourteen bytes and the record eleven.** The three bytes after the terminator are zero in
every container; the record closes at `0xEFBF`, so those three are the section's own tail rather than
framing, and a writer emits them as zeros.

### What the remote does with it

**On the Harmony One the remote's clock agrees with this record at every cold start, and does not come
from it.** A Harmony One read 90 seconds after a power cycle holds this record's date exactly and its time
plus 90 seconds, in this record's own encoding field for field. The clock is base slot 13's first
seven state variables, which the firmware seeds from their records; Logitech's compiler stamps those
records and this one from the same moment, which is why they agree. What the firmware does with
this record is subtract it from the clock, accumulating the difference in seconds and in days, so the
remote knows how long ago the configuration was built; the subtraction skips the weekday on both sides,
since the firmware derives it.

**The boot read of three bytes at index 10 fills the counter of time since the build, not the clock**, on
the Harmony One, 600 and 700 images: the same variable the subtraction writes. The Harmony 300 and
350's image does the same, into the counter its clock's tick adds to. What it loads is
`EF 00 00` in every container read, the five of the Harmony 300 and 350 among them, and why is not known.

**On the Harmony 300 and 350 the clock this record seeds stops at the minute**: the seven clock records
of the five configurations read carry none of the transitions that carry it into the hour on every other architecture, so the hour and
the date stay at the stamp's until the next cold start,
[their memory page](../architectures/harmony-300-350/memory.md#the-state-variables).

**A writer stamps this record with the moment it writes**, together with base slot 13's clock records,
which are where a stale moment shows: a clock wrong after every power cycle by exactly the staleness. A
Harmony One shows it on its screen. A Harmony 600, 650 or 700 shows no clock at all, and on the
Harmony 650 a restart sets the clock in memory back to the stamp. Reproducing an input configuration's timestamp
is right for a round trip and wrong for a save. The day of week is computed from the date, never written
separately.

### What the Harmony 880 and 885 do with it

**On the Harmony 880 and 885 this record is not the clock and never reaches it**: the clock is base slot
13's first seven variables, reseeded at every start, and this record feeds only a counter of **seconds since
the configuration was built**, 24 bits, at data `0x1CB`. **Its boot read cannot load anything
on their application 4.4**: the read at index 10 is gated on a configuration having passed its start check, and the
start clears that gate before the read and, as far as every direct write of the gate goes, sets it only in
the check, which runs after it. So the counter is 0 after every start, and the `EF 00 00` at index 10 is
never loaded there. The Harmony 720's application clears the gate the same way before its own boot read;
whether anything else sets it there is not known. The counter is recomputed as the clock minus this record, the time of day in
seconds plus 86400 for each day from this record's date to the clock's, the weekday skipped, when an action
list runs `0x07` with a low byte of `0xF9`, when it runs `0x0F` with a low byte `0xCC` to `0xCF`, when a host
sends write misc selector 8, or when state variable 0 is written with its transitions skipped; after that
the tick adds the elapsed seconds to it. The recalculate reads the fields from index 2 on and
does not test the tag.

**Nothing in a configuration read reads the counter.** On the remote, as far as a census of the counter's
direct accesses goes, only the opcodes `0x0F` to `0x1E` with a low byte from `0xC0` to `0xCF` reach it, which
this interpreter takes as one opcode: the low two bits pick a byte and the next two read it into the byte
register, write it from there, do nothing or recalculate. No instruction of those opcodes in the sixteen
Harmony 880 and 885 containers read, copies of six configurations, has a low byte from `0xC0` to `0xCF`, while every
container carries 120 `0x07 0xFFF9`, so a wrong stamp changes nothing a person sees with any of
them. Logitech's classic client dates a log record of these
remotes as signed seconds after this record's date, finding the record by its tag and terminator,
which is what the counter would be if a configuration logged it; none read does.

**So a writer for these remotes** stamps this record and base slot 13's records 0 to 6 from the same
moment, which all sixteen do and which is what makes the counter's 0 at start right; keeps
the tag and the terminator, which Logitech's client finds the record by, and the three
zero bytes every configuration carries; and never emits an opcode from `0x0F` to `0x1E` with
a low byte `0xC3` or `0xC7`, whose index 3 reaches `0x1CE`, a byte the scheduler's set up clears with its
own state, rather than the counter.
Whether the boot read can run on the Harmony One, 600 and 700, which would bear on the `EF 00 00` above, is
not read.

### Dating a configuration, and where that fails

Every configuration can be dated from this record, which is provenance nobody has to write down, and a
configuration read over USB gets a "built on" date where there is no EZHex header to take one from. The
Harmony One's factory container, read off a remote and extracted from firmware 3.4, reads 2007-10-25
02:22:08 in both, and the factory container inside Harmony 700 firmware 2.8 reads 2009-04-16, both
matching when those models shipped.

**A timestamp does not order two configurations of the same remote.** Two configurations of one Harmony
700, published with one documented change between them, are ordered by their build timestamps the opposite
way round from the stated direction of the change, and why is not known. A pair whose direction is known
for certain, one Harmony One before and after a sync with Logitech's service, is ordered correctly by it.

