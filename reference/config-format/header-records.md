# Header records: base slots 0, 1 and 3

Three small records at the front of every configuration say what it is rather than what it does: **names**
for the things it controls (base slot 0), **which remote** it was built for (base slot 1) and **when** it
was built (base slot 3). The first two are read by the host software and by nothing on the remote, so a
wrong value in them changes nothing the remote does.[^s81] The third is the moment the remote measures
the configuration's age from.[^s138]

How base slots relate to the raw slots of each architecture's section table is in
[the container](container.md#one-table-four-architectures). The Harmony 890 and 895 are the exception
throughout this page: they have no base slot 0 and keep their architecture record in raw slot 0, which
[their memory page](../architectures/harmony-890-895/memory.md) describes.[^s182]

## Base slot 0: the name tree

A tree of named nodes, and the only `0xFEED` framed section in a container: exactly one frame, always at
base slot 0, and validating every other `0xFEED` byte pair in a container finds none that closes.[^s15]
Every container has one[^t-gspm], and in the Harmony One's factory safe mode container it is empty.[^s83]

```
+0x00  u16      0xFEED        stored little endian, so `ed fe` in the bytes
+0x02  u24      length        counted from the tag, stops short of the terminator
+0x05  ...      nodes         packed end to end, up to +length
+len   u16      0xBEEF
```

**The length is three bytes on the word of Logitech's client.** The byte at `+0x04` is zero in every
container because the largest name tree measured is 2326 bytes, so no configuration separates a two
byte reading from a three byte one; both codecs take the wider one, the one that survives a bigger
tree.[^t-name-tree-width]

**The section is `length + 2` bytes**, the terminator sitting outside the field, and the base slot 1
pointer lands on exactly that byte in every container, which confirms the length rule from a second place
in the file.[^s15] **An empty frame states a length of zero** and is seven bytes, `ed fe 00 00 00 ef be`,
with its terminator five bytes in: read `length == 0` as "empty" rather than as an offset.[^s83] Nothing
on the remote reads this section, so no firmware rule decides the empty case.[^s81]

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
beyond ASCII.[^t-name-latin1] This said a name was ASCII<!--superseded--> until that compile was read. Our builds
write a name the same way where every character is one of Latin-1's, and in UTF-8 where one is beyond it, or where
its Latin-1 bytes would also read as UTF-8, so a reader takes a name holding a byte past ASCII as UTF-8 where it is
well formed UTF-8 and as Latin-1 otherwise.[^t-name-bytes] Nothing on the remote reads the tree, so the choice of
UTF-8 is ours and decides nothing the remote does.[^s81]

**The nine bytes `A7 08 00 00 00 00 00 "Root"` are one node**, the node named `Root` at level 0 index 0,
whose `08` is its own length field. Every user configuration holds it first and the Harmony 525's safe
mode container holds it third, so a reader must not depend on the position.[^s77]

The nodes tile the frame exactly in every container with a non-empty frame: the walk lands on the byte
`length` names, with nothing left over and nothing short. `nameNodes` returns nothing at all rather than
a partial list when it fails.[^s77]

Two properties make this a tree rather than a list of strings:[^s77]

* **Level 0's indices are a permutation of `0..n-1`**, in every container, whatever order the nodes
  appear in. So the index is the node's place and the file order is free.
* **Every level 1 index is below base slot 13's state variable count**, in every container, at 93 of 94
  on a Harmony 700 and 19 of 21 on a Harmony 525. So **level 1 names
  [base slot 13's state variables](state.md), entry by entry.**

Level 2 appears on the Harmony 880 and 885 and the Harmony 525 only, holding a small menu under
`HarmonyAssistant`.[^s77] The order Logitech's compiler stores the nodes in, a hash order of the variable
index, is in [the layout](layout.md#the-order-is-a-hash-tables-bucket-order).[^s324]

A level 1 name is three parts, `<label>_<qualifier>_<values>`:

* **`values` is the variable's range**, the `max` field of its base slot 13 record plus one, in all 250
  named variables measured.[^s86]
* the **qualifier** is a Logitech device identifier on the Harmony 600 and 700 configurations, six digits
  or more and never stored in the container as a number, and a small number on the older
  generators.[^s86]
* the **label** is what the variable is: a device's name and a function of it, or one of the words the
  generator always emits. `CurrentActivityState_0_<values>` is in every container that has a name tree,
  and its `max` is the number of activities the configuration defines.[^s86]

No firmware routine reads this section, so the correspondence with base slot 13 rests on the index and
the range agreeing, not on a consumer.[^s81]

### No build read reaches base slot 0

**On every firmware build read for it, no read found in the code reaches base slot 0, and the trailer checksum crosses
it.** Each of these programs reaches a configuration's header through one routine that sets the read address to the container's
start plus an offset held in one variable, and three things hold on every image:[^t-slot-0-unread]

1. **The section seeker is never asked for raw slot 0 or 1.** It computes `0x0B + 4 * slot`, and every call site
   stores a literal slot just before the call: raw slots 2 to 19 but 8 on the Harmony One, 3 to 17 on the
   Harmony 600, 650, 665 and 700, and 3 to 12 on the Harmony 300 and 350.
2. **The header routine is called by the seeker and the boot validator alone**, six call sites, the validator's
   five with offsets 0, the end marker's, 4, 4 and 0. So the pointers at `0x0B` and `0x0F` are read by nothing
   that names them.
3. **Nothing else names the container's start from a constant**: every other read of a configuration starts
   from an address taken from data, a pointer the configuration states or a position saved from an earlier read.

The one read that crosses base slot 0's bytes is the validator's trailer checksum, which sums every word from
the start to `end_addr` and interprets none.[^t-slot-0-unread]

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
the six Harmony 600, 650, 665 and 700 builds every variable later moved into the table pointer's top byte was scanned for
a stored constant start. Each build has one, a 3 that is the first of the light levels' fallback, 3, 5, 10 and 32, in
a scratch byte the handlers that read an address operand share; those handlers fill it with the address the
configuration states, or the position being read, before it reaches the table pointer, so the 3 never becomes an
address.[^t-slot-0-unread] The Harmony One and the Harmony 300 and 350 were not scanned this way,[^unchecked] and
where a configuration states an address, it is the configuration that decides what it reaches. On the
Harmony 525 the seeker is never asked for raw slot 0 or 1 either,[^s274] and its header routine is not read for
this; the Harmony 880, 885, 890 and 895 are not read for it at all.[^unchecked]

### Our record, after the tree

**A configuration this project builds carries a record of its own in base slot 0, after the tree's `0xBEEF` and
before base slot 1**, and only for a model whose firmware builds are listed above.[^d48] The record says what built
the configuration and names the document it was built from, without carrying it: the document's id, a checksum of
the document, and per device its name and the catalogue device it was chosen as, per activity its name and its type,
so a configuration read back off a remote can be held against the document a person keeps, and taken over with those
choices made where the document is gone.[^d52] This said the record carried the document whole, so that reading it
back gave the document again,<!--superseded--> until decision 52 changed what it holds.[^d52] The tree is left as
Logitech's software writes it, so a reader that walks the frame by its own length never meets it, and base slot 1's
pointer lands after the record rather than on the tree's terminator. A configuration without one, Logitech's among
them, holds nothing between the two.[^s15]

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
of another version and not read further.[^d52] The content is one JSON object with its members sorted by name and no
spaces: `documentId`, where the document has one; `checksum`, the SHA-256 of the document's JSON written the same way,
as 64 hexadecimal digits, so the same document gives the same checksum whatever order its members were written in;
`devices`, in the document's order, each `name` and, unless the device is kept on the codes a remote stored,
`catalogue` with its `entry` in the catalogue and, where the definition states them, `source`, `manufacturer` and
`model`; and `activities`, each `name` and `type`. No command, code, key, sequence or setting is in it.[^d52]

The whole record is at most 8 KiB, a bound of this project's rather than the format's, since nothing on the remote
bounds base slot 0.[^d52] A setup of nine devices kept on their own codes and seven activities takes 688 bytes, where
the document itself is three and a half megabytes.[^t-record-nine-devices] **It never identifies a unit**: the same
file can sit on two remotes, so the record says who built a configuration and from what, and nothing about which
remote holds it.[^d47]

## Base slot 1: the architecture record

Seven bytes, and the only place a configuration states which remote it is for. A configuration read off
a remote over USB arrives with no [EZHex header](ezhex.md), and the cookie is not enough because `GSPM`
covers the Harmony One, the Harmony 600, 650 and 700 and the Harmony 300 and 350 alike, so this record is
what makes a configuration describe itself.[^s15]

```
+0x00  u8       architecture   8, 9, 12, 14 or 16
+0x01  u8       architecture   the same value again
+0x02  u16      version word   low byte the skin, the model's number; high byte 0x0D
+0x04  u8[3]    00 00 00
```

Examples: `0c 0c 3b 0d` on a Harmony One, `0e 0e 49 0d` and `0e 0e 42 0d` on a Harmony 600 and 700,
`09 09 16 0d` on a Harmony 525, `09 09 43 0d` on a Harmony 515[^t-harmony-515-c] and `09 09 30 0d` on a Harmony 555,[^t-harmony-555-c] `0e 0e 4b 0d` on a Harmony 665,[^t-harmony-665-c] `08 08 0f 0d` and `08 08 11 0d` on a Harmony 880 and 885.[^s182] The
Harmony 350 states architecture 16 and skin 104 the same way, `10 10 68 0d`, and the Harmony 300 states its own skin, `10 10 4f 0d`, 79 on the European model.[^s259][^t-harmony-350-skin-c] The skins are the model numbers
in [the remotes index](../remotes/README.md). On the Harmony 890 and 895 the record is raw slot 0,
`0a 0a 13 0d` and `0a 0a 17 0d`.[^s182]

Confirmed on seventeen containers spanning architectures 8, 9, 12 and 14, each with its architecture known
independently of this record, from the EZHex header's `PROTOCOL` field or from the firmware package the
container was taken from, so each is a calibration case rather than a check of the record against
itself.[^s15]

**The record is up to seven bytes, not exactly seven.** The Harmony 525's safe mode container carries
three, with base slot 2 starting immediately after, so the record's extent is the gap to the next pointer
like every other section's, and a reader that takes a fixed seven reads base slot 2's first byte as part
of the version word.[^s79] **And a container can carry the record without stating anything in it**: the
Harmony 880 and 885's safe mode container, inside their firmware images, has two bytes and both are zero,
so it declares architecture 0.[^s114] That makes three behaviours over three safe mode containers: the
Harmony One's names its own model exactly, the Harmony 525's names skin 18 where the remote it came from is
skin 22, both being what Logitech's table calls the Mocha Decaf family, and the Harmony 880's names
nothing. The one inside a Harmony 515's application image names skin 67, the skin of the unit it was read
off, in a full seven byte record.[^t-harmony-515-c] The one inside a Harmony 555's names skin 41, the Harmony
550, in three bytes, where the remote it was read off is 48, so **the skin a safe mode container names is not
always the remote's own**. 18, 67 and 41 are each the lower skin of their regional pair, which fits all three on this
architecture; what decides the skin a safe mode container names is still not established.[^t-harmony-555-c] On
architecture 14 the safe mode configuration at external `0x020000`, the status screen library, names the remote's own
skin in a full record on the two read off units with it: 71 on a Harmony 600 and 75 on a Harmony 665, the 665's built
in 2017 where the 600's was built in 2009.[^t-harmony-665] **So a reader must not take a model or an architecture out of a safe mode container**; the
record is load bearing for user configurations only.[^s114]

### The version word

What the word means as a whole is **not established**. Measured:[^s15][^s81b]

| container | architecture | word |
|---|---|---|
| Harmony One safe mode container, from firmware 3.4 | 12 | 3126 |
| Harmony 880 and 885 user configurations | 8 | 3343, and 3345 on one 885 |
| Harmony 525 user configuration | 9 | 3350 |
| Harmony 515 user configuration | 9 | 3395[^t-harmony-515-c] |
| Harmony 515 safe mode container, inside its application image | 9 | 3139[^t-harmony-515-c] |
| Harmony 555 user configuration | 9 | 3376[^t-harmony-555-c] |
| Harmony One user configurations | 12 | 3387 and 3382 |
| Harmony 700 user configuration, and the container inside 700 firmware 2.8 | 14 | 3394 |
| Harmony 600 user configuration | 14 | 3401 |
| Harmony 665 user configuration | 14 | 3403[^t-harmony-665-c] |

It is not the architecture, since arch 14 shows two values; not the contents, since arch 8 configurations
that differ in 73 to 84 percent of their bytes share it; and **not fixed per remote**: one Harmony One
carries 3387 before a sync with Logitech's service and 3382 after it.[^s81b]

**The low byte is a skin number** in Logitech's own numbering, in plain binary on every
architecture.[^s81b][^s113] Seven of the nine containers whose remote's skin is known independently carry
it exactly, 54, 66, 71, 72, 22, 15 and 17. The two that do not carry 59 and 73, the **European variants of
those same two models**, the Harmony One EMEA and the Harmony 600 EMEA, per Logitech's product
catalogue.[^s131] A Harmony 515's configuration, read off a unit whose descriptor states skin 67, carries
67 as well, outside that count,[^t-harmony-515-c] and a Harmony 555's, read off a unit whose descriptor states
skin 48, carries 48,[^t-harmony-555-c] and a Harmony 665's, read off a unit whose descriptor states skin 75,
carries 75.[^t-harmony-665-c] So it names a model the way a skin does. **Which member of a regional pair a
configuration carries is not established**: the locale passed to the compiler and the product the account
holds are both candidates.[^s131] The high byte is `0x0D` in every container built from 2009 on and `0x0C`
in the Harmony One's 2007 factory container,[^s81b] and in the safe mode container a Harmony 515's application
image carries, built in 2008.[^t-harmony-515-c]

**Nothing on the remote reads this section, or base slot 0.** The firmware's section seeker is called with
raw slots 2 to 19 on the Harmony One and 3 to 17 on the Harmony 700, and with 0 and 1 on neither, so both
are host side records. That is why a wrong value here has no effect on the remote, and why an editor
**copies** the word rather than computing it.[^s81]

## Base slot 3: when the configuration was built

An eleven byte framed record:[^s21]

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

The field assignment is a search result rather than a reading: of the 24 orders of the four date bytes,
times two month bases, times seven weekday offsets, exactly one is consistent with every container.[^s21]

**The day of week is not an independent field.** It is the weekday of the date, counted from Sunday as 0,
and the date is the stored day **plus one**: the firmware's month end routine compares the stored day
against one less than each month's length on every image read, arch 8, 9, 12, 14 and 16, and twenty three
stamps with a date known from outside decode to it.[^s322] A record whose weekday disagrees with its date,
or whose day is past its month's last index, is refused rather than reported, by both readers.[^t-gspm]

The tag pair, `0xADDF` and `0xEFBF`, occurs **exactly once in every container**, unlike base slot 0's `0xFEED`, which occurs
about once per 64 KiB by chance, so this record can be found without a pointer.[^t-gspm] That is what
[the container's base address](container.md#finding-the-base-address) is anchored on.

**The section is fourteen bytes and the record eleven.** The three bytes after the terminator are zero in
every container; the record closes at `0xEFBF`, so those three are the section's own tail rather than
framing, and a writer emits them as zeros.[^s84]

### What the remote does with it

**On the Harmony One the remote's clock agrees with this record at every cold start, and does not come
from it.** A Harmony One power cycled and read 90 seconds later held this record's date exactly and its time
plus 90 seconds, in this record's own encoding field for field.[^s111] The clock is base slot 13's first
seven state variables, which the firmware seeds from their records; Logitech's compiler stamps those
records and this one from the same moment, which is why they agree.[^s138] What the firmware does with
this record is subtract it from the clock, accumulating the difference in seconds and in days, so the
remote knows how long ago the configuration was built; the subtraction skips the weekday on both sides,
since the firmware derives it.[^s138]

**The boot read of three bytes at index 10 fills the counter of time since the build, not the clock**, on
the Harmony One, 600 and 700 images: the same variable the subtraction writes.[^s310] The Harmony 300 and
350's image does the same, into the counter its clock's tick adds to.[^t-harmony-350-clock] What it loads is
`EF 00 00` in every container measured, which is unexplained, and in the five of the Harmony 300 and 350
too.[^s310b][^t-harmony-350-clock-c]

**On the Harmony 300 and 350 the clock this record seeds stops at the minute**: the seven clock records
of the five configurations read carry none of the transitions that carry it into the hour on every other architecture, so the hour and
the date stay at the stamp's until the next cold start,
[their memory page](../architectures/harmony-300-350/memory.md#the-state-variables).[^t-harmony-350-clock-c]

**A writer stamps this record with the moment it writes**, together with base slot 13's clock records,
which are where a stale moment shows: a clock wrong after every power cycle by exactly the staleness. A
Harmony One shows it on its screen.[^s111] A Harmony 600, 650 or 700 shows no clock at all, and on the
Harmony 650 a restart sets the clock in memory back to the stamp.[^s283] Reproducing an input configuration's timestamp is right
for a round trip and wrong for a save, and that distinction is in the code: `FIELD_RULES` in
`packages/config/src/edit/edit.ts` lists every field whose treatment on a write is not "carry it unchanged",
`applyEdits` is the faithful path and `saveEdits` stamps, and `emit.ts` is deliberately the round trip
side, since its whole measurement is byte equality with its input. The record is encoded in exactly one
place, `clockRecordFields` in `packages/config/src/container/clock.ts`, the inverse of `clockRecord`; the day of week
is computed there and never taken from a caller.[^t-edit]

### What the Harmony 880 and 885 do with it

**On the Harmony 880 and 885 this record is not the clock and never reaches it**: the clock is base slot
13's first seven variables, reseeded at every start, and this record feeds only a counter of **seconds since
the configuration was built**, 24 bits, at data `0x1CB`.[^t-885-stamp] **Its boot read cannot load anything
on this build**: the read at index 10 is gated on a configuration having passed its start check, and the
start clears that gate before the read and, as far as every direct write of the gate goes, sets it only in
the check, which runs after it. So the counter is 0 after every start, and the `EF 00 00` at index 10 is
never loaded there. The Harmony 720's application clears the gate the same way before its own boot read;
that nothing else sets it there is not asserted.[^t-885-stamp] The counter is recomputed as the clock minus this record, the time of day in
seconds plus 86400 for each day from this record's date to the clock's, the weekday skipped, when an action
list runs `0x07` with a low byte of `0xF9`, when it runs `0x0F` with a low byte `0xCC` to `0xCF`, when a host
sends write misc selector 8, or when state variable 0 is written with its transitions skipped; after that
the tick adds the elapsed seconds to it.[^t-885-stamp] The recalculate reads the fields from index 2 on and
does not test the tag.[^t-885-stamp]

**Nothing in a configuration read reads the counter.** On the remote, as far as a census of the counter's
direct accesses goes, only the opcodes `0x0F` to `0x1E` with a low byte from `0xC0` to `0xCF` reach it, which
this interpreter takes as one opcode: the low two bits pick a byte and the next two read it into the byte
register, write it from there, do nothing or recalculate. No instruction of those opcodes in the sixteen
arch 8 containers read, copies of six configurations, has a low byte from `0xC0` to `0xCF`, while every
container carries 120 `0x07 0xFFF9`, so a wrong stamp changes nothing a person sees with any of
them.[^t-885-stamp][^t-885-stamp-c] Logitech's classic client dates a log record of this
architecture as signed seconds after this record's date, finding the record by its tag and terminator,
which is what the counter would be if a configuration logged it; none read does.[^t-885-stamp-client]

**So a writer for these remotes** stamps this record and base slot 13's records 0 to 6 from the same
moment, which all sixteen do and which is what makes the counter's 0 at start right;[^t-885-stamp-c] keeps
the tag and the terminator, which Logitech's client finds the record by,[^t-885-stamp-client] and the three
zero bytes every configuration carries;[^t-885-stamp-c] and never emits an opcode from `0x0F` to `0x1E` with
a low byte `0xC3` or `0xC7`, whose index 3 reaches `0x1CE`, a byte the scheduler's set up clears with its
own state, rather than the counter.[^t-885-stamp]
Whether the boot read can run on the Harmony One, 600 and 700, which would bear on the `EF 00 00` above, is
not read.[^unchecked]

### Dating a configuration, and where that fails

Every configuration can be dated from this record, which is provenance nobody has to write down, and a
configuration read over USB gets a "built on" date where there is no EZHex header to take one from. The
Harmony One's factory container, read off a remote and extracted from firmware 3.4, reads 2007-10-25
02:22:08 in both, and the factory container inside Harmony 700 firmware 2.8 reads 2009-04-16, both
matching when those models shipped.[^s21][^s322]

**A timestamp does not order two configurations of the same remote.** Two configurations of one Harmony
700, published by their owner with one documented change between them, are the only controlled pair
measured, and their build timestamps order them the opposite way round from the owner's stated direction
of the change. That is unresolved.[^s16][^s21] A pair whose direction was observed rather than reported,
one Harmony One before and after a sync with Logitech's service, is ordered correctly by it.[^s58]

[^s81]: Read in the firmware. [Section 81](../../docs/findings.md#s81)
[^t-name-latin1]: Measured in configurations. [The test](../../packages/config/test/screens/text.test.ts)
[^t-name-bytes]: Measured in configurations. [The test](../../packages/config/test/container/sections.test.ts)
[^s138]: Read in the firmware. [Section 138](../../docs/findings.md#s138)
[^s182]: Measured in configurations. [Section 182](../../docs/findings.md#s182)
[^s15]: Measured in configurations. [Section 15](../../docs/findings.md#s15)
[^t-gspm]: Measured in configurations. [The test](../../tests/config_format/test_gspm.py)
[^t-name-tree-width]: Stated by Logitech, in their client. [The test](../../tests/config_format/test_gspm.py)
[^s83]: Measured in configurations. [Section 83](../../docs/findings.md#s83)
[^s77]: Measured in configurations. [Section 77](../../docs/findings.md#s77)
[^s324]: Measured in configurations. [Section 324](../../docs/findings.md#s324)
[^s86]: Measured in configurations. [Section 86](../../docs/findings.md#s86)
[^s259]: Measured in configurations. [Section 259](../../docs/findings.md#s259)
[^t-harmony-350-skin-c]: Measured in configurations. [The test](../../tests/harmony_300_350/test_harmony_350_skin.py)
[^t-harmony-515-c]: Measured in configurations. [The test](../../tests/harmony_5xx/test_harmony_515.py)
[^t-harmony-555-c]: Measured in configurations. [The test](../../tests/harmony_5xx/test_harmony_555.py)
[^t-harmony-665]: Measured on a unit. [The test](../../tests/harmony_600_650_700/test_harmony_665.py)
[^t-harmony-665-c]: Measured in configurations. [The test](../../tests/harmony_600_650_700/test_harmony_665.py)
[^s79]: Measured in configurations. [Section 79](../../docs/findings.md#s79)
[^s114]: Measured in configurations. [Section 114](../../docs/findings.md#s114)
[^s81b]: Measured in configurations. [Section 81](../../docs/findings.md#s81)
[^s113]: Measured on a unit. [Section 113](../../docs/findings.md#s113)
[^s131]: Stated by Logitech, by their service. [Section 131](../../docs/findings.md#s131)
[^s21]: Measured in configurations. [Section 21](../../docs/findings.md#s21)
[^s322]: Read in the firmware. [Section 322](../../docs/findings.md#s322)
[^s84]: Measured in configurations. [Section 84](../../docs/findings.md#s84)
[^s111]: Measured on a unit. [Section 111](../../docs/findings.md#s111)
[^s310]: Read in the firmware. [Section 310](../../docs/findings.md#s310)
[^s310b]: Measured in configurations. [Section 310](../../docs/findings.md#s310)
[^s283]: Measured on a unit. [Section 283](../../docs/findings.md#s283)
[^t-edit]: Measured in configurations. [The test](../../packages/config/test/edit/edit.test.ts)
[^s16]: Measured in configurations. [Section 16](../../docs/findings.md#s16)
[^s58]: Measured in configurations. [Section 58](../../docs/findings.md#s58)
[^t-harmony-350-clock]: Read in the firmware. [The test](../../tests/harmony_300_350/test_harmony_350_clock.py)
[^t-harmony-350-clock-c]: Measured in configurations. [The test](../../tests/harmony_300_350/test_harmony_350_clock.py)
[^unchecked]: Not checked.
[^t-885-stamp]: Read in the firmware. [The test](../../tests/harmony_880_885/test_harmony_885_stamp.py)
[^t-885-stamp-c]: Measured in configurations. [The test](../../tests/harmony_880_885/test_harmony_885_stamp.py)
[^t-885-stamp-client]: Stated by Logitech, in their client. [The test](../../tests/harmony_880_885/test_harmony_885_stamp.py)
[^s274]: Read in the firmware. [Section 274](../../docs/findings.md#s274)
[^t-slot-0-unread]: Read in the firmware. [The test](../../tests/firmware/test_base_slot_0_unread.py)
[^d47]: Chosen by this project. [Decision 47](../../docs/decisions.md#d47)
[^d48]: Chosen by this project. [Decision 48](../../docs/decisions.md#d48)
[^d52]: Chosen by this project. [Decision 52](../../docs/decisions.md#d52)
[^t-record-nine-devices]: Measured in configurations. [The test](../../packages/config/test/recipe/takeover.test.ts)
