# Layout: how Logitech's compiler places a container

Logitech's compiler, which ran on their servers, turned a person's devices and activities into the
configuration file a remote holds. This page is about **where that compiler puts things** inside the file: the
fixed frame at the start and the end, the order of the tables in between, and the order of the entries inside a
list. Almost none of it matters to the remote, which finds what it needs by the addresses the file states. It
matters to anyone who wants to write a file Logitech's compiler could have written, and to anyone comparing two
compiles, because two compiles of the same account can differ in most of their bytes and still mean the same.

What each structure is lives on its own page: [the container](container.md) for the header, the section table
and the trailer, and the page for each base slot for its table. What it costs to move something once it is
placed is [relocation](relocation.md).

**Which remotes this covers.** The frame and the placement hold on Logitech's compiles read for the Harmony 600,
650 and 700, the Harmony One and the Harmony 300 and 350; on the 300 and 350 where the key maps and the timer
records sit relative to their tables is not known. The Harmony 525, 880, 885, 890 and 895 are not read for
this, and the SDK lays out no container for them. The hash order at the end of this page holds more widely,
and says where.

## The frame

On the Harmony 600, 650 and 700 every byte of the frame is decided by the content, the skin and the build time.
Laid out by the rule below, all thirteen of Logitech's compiles read for these models come back byte for byte,
with every address field zeroed first.

| bytes | value | decided by |
|---|---|---|
| `0x00` | `GSPM` | constant |
| `0x04` | `end_addr` | the flash base plus the length less four |
| `0x08` | `0x1400`, two bytes, then a zero | constant: twenty slots, [the container](container.md). Read as a `u32` it runs into `0x0B`, the first item's spare byte |
| `0x0B` | twenty `{ 0; u24 }` items | where each table landed; base slots 18 and 19 NULL |
| `0x5B` | `LWJL` | constant |
| base slot 1 | `0e 0e` skin `0d 00 00 00` | the skin is an **input**: the two Harmony 600 compiles state 71 and 73 |
| base slot 3 | `df ad` seven fields `bf ef 00 00 00` | the build time, [header records](header-records.md) |
| every address field | `u24` | where its target landed |
| `end - 6` | checksum | the trailer checksum, [the container](container.md), over whole 16 bit words |
| `end - 4` | `PTYY` | constant |

**The Harmony One's frame is laid out by the same rule**, with these differences: the word `0x1600` at `0x08`,
which is the pointer count and so twenty two slots, raw slot 8 NULL, raw slot 18 two zero bytes with nothing
parked in front of it, base slot 17 the touch hit map's own table, with the picture bank on the byte after it,
and the configuration at flash `0x040000`. All nineteen distinct compiles Logitech made for the One that were
read come back byte for byte. The One's safe mode configuration, stamped 2007, comes back but for the one byte
of its architecture record that every configuration from 2009 on states differently,
[header records](header-records.md).

**The Harmony 300 and 350's frame is laid out by the same rule too**, though their container is further from
the base layout: fifteen slots, so `0x0F00` at `0x08`, the marker at `0x47` and the key table at `0x4B`; nine base
slots and five sections of the family's own that no base slot names, raw slots 5, 6, 8, 12 and 13, with raw slot
14 NULL, [the container](container.md#the-harmony-300-and-350s-slots); the key table found as the first entry of
the key map table, raw slot 6, since there is no mode table; no picture bank; and the configuration at flash
`0x020000`. All seven Logitech configurations of the two models read, five of a Harmony 350 and two of a Harmony
300, come back byte for byte.

Base slot 13's clock records and base slot 3 carry the same build time in Logitech's compiles. The remote does
not check that they agree.

## Where everything else goes

In order, with no padding anywhere:

```
0x5F             the key table, mode 0's record
                 the body: every structure reached only through an address, in Logitech's order
base slot 0..17  each table, preceded by what Logitech parks in front of it:
                   5   base slot 5's infrared groups, in the order the table names them
                   7   per font set in the table's order: its glyphs in field order, then the set
                   9   the mode pages' own tagged lists, in an order only partly stated (below)
                   10  the action lists the body does not hold, which are the table's tail, in
                       table order
                   15  base slot 15's parameter groups, in the order the table names them
                 the picture bank, immediately after base slot 17
end - 6          the trailer
```

On the Harmony 600, 650 and 700 base slot 17 is two bytes and the bank follows them; on the Harmony One base
slot 17 is the hit map's table and the bank follows that.

**On the Harmony 300 and 350 the tables go in raw slot order**, base slot 0 to 3, then the infrared groups and the
infrared table, then every other section in raw slot order, the family's own among them, and last the
metadata archive at raw slot 13, which runs up to the trailer, since there is no bank. **The infrared
groups follow the clock record directly**: base slot 4, which sits between base slot 3 and base slot 5's groups
on every other architecture laid out, is not on these two models, and the groups are still parked in front of
base slot 5's table as on the Harmony 600, 650, 700 and One. Apart from those groups and the parameter groups,
nothing whose position is known is parked in front of any table in all seven compiles, and **the parameter
groups sit between base slot 13's table and base slot 15's**, the whole gap, in all 13 compiles read.

**What is parked, and in what order, is decided by the content**: a parked structure follows everything it names,
and the parked pieces of a table come in the table's own field order. Placed by that rule from an unordered set,
the pieces come out in Logitech's order exactly for base slots 5, 7, 10 and 15, on all thirteen compiles read for
the Harmony 600, 650 and 700 and on all nineteen of the Harmony One's. On the One no glyph is shared between font
sets, and the parked action lists are base slot 10's tail, as on the 600, 650 and 700.

## Two orders the content does not fix

**The picture bank and the mode pages' lists come out in a different order in compiles that hold the same
pictures.** Two Harmony 700 compiles that hold the same pictures, named in the same order, and differ in 14 body
pieces and their build time put them in different permutations, and no two compiles for the Harmony 600, 650 and
700 holding the same pictures put more than 3 at the same place. On the Harmony One two compiles whose bodies
differ in five clock records put 3 of 75 pictures and 1 of 198 page lists at the same place. What fixes the order
is not known.

One constraint on the page lists holds in every compile: each action list parked in front of base slot 10 is
called once, by instruction `0x7F`, from exactly one page list, and the page lists call them in ascending
number. A Harmony 650 runs configurations that break it, so it is Logitech's habit and not the remote's demand.
Keeping that order, with the other page lists in their pages' body order and the pictures in the order a screen
program first names them, gives Logitech's files back byte for byte once Logitech's two permutations are
substituted, and every Harmony One mode page placed that way draws pixel for pixel as Logitech's.

**So two compiles of one account are not one file.** Three Harmony 880 and 885 configurations made in one sitting
differ in 73 to 84 percent of their bytes, and two compiles of an unchanged Harmony One account differ in 67
percent. Two compiles that share a build timestamp are byte identical, so the reshuffle travels with that field.

## Nothing on the remote reads these positions

Read on the Harmony 600 0.2, 650 0.2 and 0.4 and 700 2.8 images:

* **base slot 17 is fetched at two call sites, and both index it as the hit map's** `count, u24[]`; neither adds
  the two bytes that lead to the picture bank;
* **past the header, the container validator's only fixed offset is the marker at `0x5B`**: it reads the cookie at
  0 and `end_addr` at 4, then compares `LWJL` at `0x5B`, and finds the end marker and the checksum through
  `end_addr`;
* **no instruction that loads a literal loads `0x5F`**, the key table's offset. That is a negative over literals,
  and an offset computed from the marker would not show in it; mode 0 is reached through base slot 6.

Pictures are drawn by the address a screen program states. So placement is free as far as anything read on these
images reads it, and configurations with parked pieces moved run on a Harmony 650. No container with the key
table or the bank elsewhere has been written to a remote, and the firmware half is not read on the Harmony One.

## The order is a hash table's bucket order

**Where the compiler builds a list out of a map keyed by small numbers, it stores the entries in that map's
iteration order**, which is ascending

    hash(k) & (capacity - 1),   hash(k) = k ^ (k >>> 7) ^ (k >>> 4)

with a capacity of 16 doubled while the entry count exceeds three quarters of it. That is `java.util.HashMap` in
Java 6 and 7, whose supplemental hash has two more terms that are zero for a key below 4096; Java 5 and earlier
hash differently and fail every list read, and Java 8 and later hash such a key to itself. That Logitech's
compiler is written in Java is an inference from this alone.

It holds on four kinds of list:

| list | key | where it holds |
|---|---|---|
| mode 0's key list after the end marker | the tag | 39 lists of two or more entries, 12 distinct, on the Harmony 880 and 885, the 890 and 895, the One, the 600, 650 and 700 and the 300 and 350, with no step down; the hash is pinned term by term |
| every mode and page tagged list | the tag | 6921 of 6921 lists of two or more tags in the thirteen compiles for the Harmony 600, 650 and 700, every device mode page included, and the key sets of 40 of 40 activities |
| the name tree's level 1 nodes | the state variable's index | 13 of 13 compiles for the Harmony 600, 650 and 700, and none fits in index order; 22 distinct trees for the Harmony 880 and 885, the 525, the One and the 300 and 350 with no step down |
| base slot 14's cases | the case value | all 410 records of two or more cases in the thirteen compiles for the Harmony 600, 650 and 700; the 332 that are not ascending hold only the key sets 0 to 20 and 0 to 450, 166 records each, each set in one identical order, and the other 78 have every key below 16, so those two sets are what pin it |

**The capacity is pinned only in places.** Two Harmony 300 and 350 key lists, of 11 and 13 entries, fit 16 and 32
buckets and fail at the other, so the threshold lies between them; the 55 to 59 entry lists fit both 64 and 128
and are pinned from above only; the two Harmony 600 name trees, 32 and 41 nodes, fit 64 buckets and fail at 128.
The starting 16 is Java's default, adopted rather than measured. For base slot 14 the table size is unknown, and a
key set outside the ones read, 0 to 15 and the runs 0 to 20 and 0 to 450, may come out in another order: keys 2 to
13 and 16 would put 16 first under one rule and last under the other.

**Two keys in one bucket keep an order the rule does not give.** 33 of the 39 key lists hold such a tie, and
mode 0's list on a Harmony 600, 650 and 700 holds none, since at 256 buckets the hash is a one to one map of a
byte. In a device mode's key map `0x2D` precedes `0xA4` in their shared bucket on 83 of 83; in other modes'
lists `0xC3` is stored before `0x87` on 454 lists and after it on 117, which fits a map that puts a new entry at
the head of its bucket, so a tie shows the order the compiler inserted the keys in. **On the Harmony 300 and 350
one pair comes out in opposite orders at two table sizes**: the key table's `0x2E` and `0x85`, which share a
bucket at 16 and at 32, are stored `0x85` first in three tables of 16 buckets and `0x2E` first in three of 32,
which fits Java 6 again, since doubling the table moves each bucket's entries over one at a time to the head of
their new bucket and so reverses them. It fits only given each compile's own insertion order, which is not
known, and another pair, `0x2D` and `0x86`, keeps its order across the doubling in two of the three tables of 32
and not in the third. And a compile whose only difference from another is five favourite channels stores the
favourites' map as the other's with the five tags put in at the heads of their buckets: one of the five, `0x82`,
shares a bucket with two tags already there and is stored ahead of both, where putting it in at the tail would
store it behind them. No name tree for the Harmony 600, 650 and 700 has a tie; for the Harmony 880 and 885 and
the One ten distinct pairs tie, fifteen times, and every time the larger index is stored first.

**Where it does not hold, or is not settled**: the Harmony 525's safe mode configuration's mode 0 list steps down
at every capacity from 16 to 256; for the Harmony 880 and 885, the 525 and the One base slot 14's cases all have
keys below 16, where the hash is the key itself, the largest 9 over 65 records, so they fit any rule; the Harmony
890 and 895 have no name tree, and their value maps are not read for this.

**Nothing on the remote reads any of these orders.** A key lookup takes the first equal tag, base slot 14's exact
match walks the cases in stored order and leaves at the first equal key, trying the range table only when none
matched, `0x19A2E` on the Harmony 600's 0.2 image and `0x1B30A` on the Harmony 700's 2.8, and base slot 0, the
name tree, is read by the host and not by the remote, [header records](header-records.md). The order matters
only so that a written file is one Logitech's compiler could have written; the SDK generates it, and refuses a tie
whose order is not known.

## For a writer

* **Make minimal changes to an existing configuration.** Reproducing what Logitech's compiler would have written
  for a changed account is not possible, because the bank's and the page lists' order is not fixed by the
  content.
* **Keep the key table directly after the marker and the picture bank directly after base slot 17.** Nothing
  read on the remote demands it, and nothing with them elsewhere has been written to a remote.
* **Order a new list's entries by the bucket rule** where the file is meant to match Logitech's, and leave a tie
  in an existing list as it is stored.
