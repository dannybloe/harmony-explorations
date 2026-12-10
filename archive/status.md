# Where the work stands

> **Archive.** Not kept up to date and never an instruction. What holds now is the code, the reference and `CLAUDE.md`.

The current state of the reverse engineering: what reads, what is measured, what the corpus holds.
A snapshot, dated by its commit, and it is the document [README.md](../README.md) points a reader at
who wants more than the front page.

**This is not the plan.** [../todo.md](../todo.md) is the plan of record: the decisions, the
milestones and the sequence, and what gets answered next and why that one. **Nor is it a summary of
what is known**: that is [the reference](../reference/README.md), where every conclusion carries a
footnote naming the archive section that argues it, and [findings.md](findings.md) is the archive of
those arguments. This page says where the work stands today, and where a number appears here it
carries a `fact:` marker that `make facts` recomputes from the corpus.

*Until plan 009's step 5.1 this page also carried about 1900 lines of summaries of findings: a status
narrative, headline findings and a rolling account of the newest sections. Step 5.1 checked every one of
the archive's 436 sections against the reference, added what was missing there, and then removed those
summaries, so a claim now has one home.*

## What reads

The units on the bench are listed in [test-notes/README.md](test-notes/README.md), and which models share
an architecture in [the architectures](../reference/architectures/README.md).

**The container** is one format across the architectures, and everything in the lab that parses is
48<!--fact:parseable_containers--> containers over six architectures, [the container](../reference/config-format/container.md).

**The two languages and the text.** Every one of 67303<!--fact:inline_string_codes--> inline string codes
in the corpus resolves to a glyph of the font its own program selected, 22846<!--fact:screen_programs-->
screen programs across 19<!--fact:containers--> containers decode with nothing left over, and
170922<!--fact:text_read--> of 170922<!--fact:text_glyphs--> drawn glyphs read back as characters,
[screens](../reference/config-format/screens.md).

**What a configuration is for.** Every activity in the corpus has its name, 50<!--fact:activities_named-->
of 50<!--fact:activities_total-->, and every device, 63<!--fact:devices_named--> of
63<!--fact:devices_total--> across 15<!--fact:user_configs--> user configurations,
[activities and devices](../reference/config-format/activities-and-devices.md).

**Infrared.** The rhythm table holds 681<!--fact:protocol_entries--> entries over
681<!--fact:protocol_families--> distinct families, 37<!--fact:protocol_measured--> measured and
644<!--fact:protocol_stated--> converted from Logitech's own definitions, and 33<!--fact:protocol_tails_stated-->
of the stated rows carry a whole block, [families](../reference/infrared/families.md).

**The action list language**, by the depth of what is known about each instruction, recomputed by
`make reading` over the population `packages/config/bin/reading.ts` defines:

| | share of 86947<!--fact:action_instructions--> instructions |
|---|---|
| meaning | 98.6%<!--fact:reading_meaning--> |
| placement only | 1.4%<!--fact:reading_placement--> |
| no reading at all | 0<!--fact:reading_unread--> instructions, nothing left anywhere in the corpus |

Per architecture: 98.6%<!--fact:reading_arch14--> on arch 14, 98.8%<!--fact:reading_arch12--> on arch 12,
98.6%<!--fact:reading_arch8--> on arch 8 and 95.9%<!--fact:reading_arch9--> on arch 9. The population leaves
out 58<!--fact:reading_arguments--> slots that are the arguments of six byte instructions rather than
instructions of their own. What the instructions are is [actions](../reference/config-format/actions.md).

### Byte accounting

*The table below replaced a five row summary of itself on 6 September 2026. That summary lived here
while the full history lived in the roadmap that was retired that day, and it was a strict subset:
the same measurement
with two samples missing and every intermediate column dropped. Two copies of one measurement in two
documents is what the retirement of that document was for, so the full one moved here and the summary
went. `tests/project/test_documents.py` holds this table's shape.*

**The fraction of a configuration attributed to a structure the codec understands**, with any two
structures claiming the same byte reported as the defect it is. `packages/config/src/container/coverage.ts` answers it
and `make coverage` prints it. Each column is named by the archive section that moved it:

| sample | at the start | readers ported | mode records, 53 | opcode 23, 54 | the bank, 55 | infrared, 61 | arch 9, 63 to 65 | pages, 66 | slot 9, 67 | the pool, 67 | header groups, 75 | class 5, 82 | the residue, 83 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Harmony 700 | 11.4% | 26.3% | 59.3% | 87.8% | 91.9% | 98.1% | 98.1% | 99.5% | 99.6% | 100.0% | 100.0% | 100.0% | **100.0%<!--fact:coverage_h700_config-->** |
| Harmony 600 | 9.5% | 24.8% | 57.5% | 86.4% | 87.4% | 98.7% | 98.7% | 99.6% | 99.7% | 100.0% | 100.0% | 100.0% | **100.0%<!--fact:coverage_h600_config-->** |
| Harmony One | 3.2% | 8.0% | 8.6% | 47.9% | 90.0% | 98.0% | 98.0% | 99.6% | 99.8% | 100.0% | 100.0% | 100.0% | **100.0%<!--fact:coverage_one_config-->** |
| Harmony One, spare | 3.2% | 7.5% | 7.9% | 54.5% | 97.0% | 98.6% | 98.6% | 99.8% | 99.8% | 100.0% | 100.0% | 100.0% | **100.0%<!--fact:coverage_one_config_unprogrammed-->** |
| 880, arch 8 | 3.6% | 16.4% | 50.6% | 80.2% | 82.2% | 94.4% | 94.4% | 97.0% | 97.2% | 97.7% | 100.0% | 100.0% | **100.0%<!--fact:coverage_arch8_config_a-->** |
| Harmony 525, arch 9 | 7.2% | 10.4% | 14.1% | 14.1% | 14.1% | 14.6% | 55.1% | 64.1% | 65.1% | 66.4% | 67.1% | 99.9% | **100.0%<!--fact:coverage_h525_config-->** |
| the three safe mode containers | 4.2% | 70.2% | 89.5% | 89.5% | 89.5% | 91.8% | 91.8% | 98.2% | 98.4% | 99.4% | 99.4% | 99.4% | **100.0%<!--fact:coverage_h700_gspm-->** |

**Only the last column carries a `fact:` marker**, and that is the rule rather than an accident: a
historical column is a fixed number and the live one is recomputed from the corpus. Putting a marker
on a history column makes `make facts-write` rewrite the past, which is exactly what happened to
this table for one commit.

**No container in this table has an unaccounted byte left**, and zero bytes are claimed twice: on
eighteen of the nineteen containers every byte belongs to a known structure,
[the configuration format](../reference/config-format/README.md), and the emitter rebuilds every owner the
accounting claims.

## Coverage, and why it is a problem

Everything here is derived from the remotes on a bench, [test-notes/README.md](test-notes/README.md), and a
handful of files. Logitech shipped rather more than that. This said two remotes on a bench<!--superseded-->
until the bench grew past them.

| | count |
|---|---|
| models listed on the harmony-remote-forum comparison page | 42 |
| named models in concordance's skin table | 71, in 120 table positions |
| architectures concordance knows models for | 11 (arch 2, 3, 7, 8, 9, 10, 12, 14, 15, 16, 17) |
| architectures with hardware on this bench | **6** (arch 8, 9, 12, 14 and 16, and the Harmony Touch's, which reports 17 and which Logitech's templates call 18), counted from [the units](test-notes/README.md) |
| architectures with sample files only | **2** (arch 10, and arch 15, whose one contributed configuration `make corpus` does not count) |
| architectures with firmware in the lab | **6** (arch 8, 9, 12, 14 and 16, and the Harmony Touch's) |

So the container claims are validated across **five** architectures and the HID command protocol's
across **four**, arch 8, 9, 12 and 14, arch 8 read only, with the file protocol's on two more, out of at least eleven. The
rows above said three architectures on the bench, arch 8 among the sample only ones and firmware for
four<!--superseded-->, until the Harmony 885s, the file based family and the Touch were counted in. One boundary is visible without owning anything: the 900, 1000 and
1100 are arch 15 and enumerate as a network class rather than plain HID, so the transport here cannot
reach them at all, never mind parse them.

There is a sharper version of the same point. Logitech's own discontinuation notice of 28 May 2025
names forty models whose accounts it closed, and **not one of them is arch 12 or arch 14**; they
are the older EasyZapper platform, spanning at least six architectures. Six of the bench's models are
on it, the Harmony 515, 525, 555, 785, 880 and 885; it said five<!--superseded--> until the 880 arrived, and
three, the 525, 515 and 885, leaving the 785 out, until the 555 arrived. This said the bench held two
remotes from the platform that came after<!--superseded--> until they arrived. [The product line](../reference/logitech/product-line.md) has the
list and [the architectures](../reference/architectures/README.md) the mapping.

That gap is what step 8 exists for, and **as of 12 August 2026 it is not what the project spends its
time on**: decision 10 below puts the application first and stops soliciting dumps. The gap is real, the
table above stays honest about it, and closing it is not the next job.

*Moved out of `archive/plans/002-the-roadmap.md` on 6 September 2026 when that document was retired. It is a
measurement of where the reading stands, which is this document's job, and `tests/project/test_documents.py`
holds the table's shape.*

## What the corpus holds

27<!--fact:corpus_dumps--> dumps from 12<!--fact:corpus_contributors--> contributors, carrying
48<!--fact:corpus_configs--> configs across 5<!--fact:corpus_architectures--> architectures, plus the
firmware images and bootloaders the table lists per architecture. `make corpus` inventories it and, importantly, reports which
dumps nobody has described: a dump whose contributor has moved on is far harder to label later than one
described on arrival.

| arch | models | dumps | configs | firmware held | what would help most |
|---|---|---|---|---|---|
| 2 | 745 | 0 | 0 | none | anything at all |
| 3 | 748, 768 | 0 | 0 | none | anything at all |
| 7 | 610, 620, 628, 659, 670, 676, 680, 688 | 0 | 0 | none | anything at all: eight models and no sample |
| 8 | 880, 885, 880 Pro, 720, 785 | 7<!--fact:corpus_arch8_dumps--> | 17<!--fact:corpus_arch8_configs--> | 880, 885 and 720, application and bootloader; the 880 Pro's is the 880's build with its own skin; the 785's read off two bench units, the 720's application and two bootloaders; an 880's read off a bench unit, the 880 images' application and bootloader | a 785 configuration in the corpus: the bench 785s' and the bench 880's reads are counted in no total |
| 9 | 510, 515, 520, 525, 550, 555 | 6<!--fact:corpus_arch9_dumps--> | 6<!--fact:corpus_arch9_configs--> | 525, 515 and 555, application and safe mode, three different builds; a 550's image has arrived and is not read yet | a 510 or 520 |
| 10 | 890, 895, 890 Pro | 2<!--fact:corpus_arch10_dumps--> | 12<!--fact:corpus_arch10_configs--> | **none** | **firmware**, which is the single hardest blocker here |
| 12 | One | 2<!--fact:corpus_arch12_dumps--> | 2<!--fact:corpus_arch12_configs--> | One 3.4, plus safe mode and both internal pages | nothing: this one is covered |
| 14 | 600, 650, 665, 700 | 6<!--fact:corpus_arch14_dumps--> | 7<!--fact:corpus_arch14_configs--> | 600, 650, 700 and 665, the 665's 0.5 read off the bench unit's own flash | a 665 configuration in the corpus: the bench 665's reads are counted in no total. This said "a 665 config" until one was read off a bench unit |
| 15 | 900, 1000, 1000i, 1100, 1100i | 0 | 0 | none | out of reach by construction: a network class device, not HID, so this library cannot address one. One contributed 900 configuration sits in the lab, a file system of XML and settings files that `make corpus` does not count |

**Arch 10 is read from configurations alone**: what reads there, the slot mapping and the read defect
that makes a contributed Harmony 890 configuration need its checksum verified before it is believed are
[the Harmony 890 and 895](../reference/architectures/harmony-890-895/README.md).

**Arch 8 is a control rather than a target.** Eleven configs and two application images arrived on 10
August 2026 and what they bought was a counterexample supply: they broke the skin rule, they gave
`GET_VERSION` field 6 its fourth value, and they showed that "whatever parses as a container" is not a
corpus. Reach for them when a claim holds on every architecture, because a claim nothing can contradict
is this project's recorded failure mode.

## What the catalogue composer writes

`make composecensus` runs the composer over every command of the infrared archive, a command counted as written when
it composes for every device serving its code set. **The archive moves with every pull, so these are a measurement of
a moment and carry no marker**; the todo files point here rather than quote them, `tests/project/test_todos.py`. Taken
on 7 December 2026, over 2087266 commands in 54610 code sets, 259439 devices and 687 families:

| | the rhythm table alone | the composer |
|---|---|---|
| commands written | 1692037 | 2082744 |
| families refusing a command | 641 | 423 |
| families writing nothing | 631 | 45 |
| code sets writing nothing | 10137 | 73 |
| devices writing every command | 183791 | 257226 |

Why each of the 4522 refused commands is refused, by its first refusing device: 3396 because the device states a
repeat count and a family on its code set states another, where Logitech's compiler does not always use the
device's; 875 because the device states a count of 0, which no compile in the lab shows; 187 because the keycode
reader declines the code; 64 because the rhythm table's block and the definition send a different number of frames
at the device's count. 1337 commands write for some of their code set's devices and not all, and count as refused.
The first two are what compiles on Logitech's service would settle, `todo/todo-logitech.md` G2.6.

## Where the work stands

*Moved out of `CLAUDE.md` on 29 August 2026, where it was a second copy of this document's own subject.*

`todo.md` is the plan of record and tracks its own progress. Steps 1, 2, 4 and 5 are done,
and step 3 is done as far as the firmware can take it. **This section is a status board, not a
summary of what is known**: that is [the reference](../reference/README.md), and the arguments are
`archive/findings.md`'s 436<!--fact:findings_sections--> sections. Section numbers below are the pointer into them.

**The read path works, and flash has been written on eight units**, the first in section 222:
one 64 KiB block of the spare Harmony One's own configuration, erased and put back unchanged on 30
August 2026, verified over the block and over the whole configuration. This said "one write has been
performed" long after it stopped being true; the spare Harmony One, the Harmony 525 and the Harmony 650
have all been written since, and a Harmony 700 was sent one reinstall request, section 295, which
writes no flash from the host, and then had Logitech's 2.8 image staged into its external flash and
installed by its own safe mode image, section 297, which is the one write outside a configuration
region, decision 18, and then had one configuration block written back unchanged, section 300, and its Denon's power on delay
raised and put back, section 301, the change heard by an infrared receiver both ways; and the Harmony
600 had one configuration block written back unchanged after a full backup, section 302, and its KPN box's power on
delay raised and put back, section 303, which landed and was overridden by a delay saved on the remote; the Harmony 665 and both bench Harmony 885s have been written since, `archive/test-notes/harmony-665.md` and `archive/test-notes/harmony-885.md`. `GET_VERSION`, `READ_MISC`
and `READ_FLASH` run from our own host code on both bench architectures, a config read matches each
unit's lab dump byte for byte, and the four remotes this library could open when this sentence was written are fully read and verified
against their backups: user config, application firmware, safe mode, and the internal pages where the architecture
serves them, no differences. What is
verified is that each backup is faithful; **restoring firmware or an internal page from one has never been tried**, while a configuration has been restored from its backup: the Harmony 665's own, as found, was put back whole, `archive/test-notes/harmony-665.md`.

**The file based family is written too, through its own railed path**, decision 26: the bench Harmony 300 and 350
take a whole configuration as a file, `/cfg/usercfg`, and each has been given its own back after other files. As of
2 November 2026 `archive/todo/todo-compile-350.md` chapter 5 is done: one configuration built from nothing, every byte named by
the generator that wrote it, with firmware event 0xFF bound so it serves both models (decision 28), sent 33 of 33
expected codes on the bench 350 and the same file 33 of 33 on the bench 300, `packages/config/test/families/harmony-300-350/noscreenfinalunits.test.ts`.
Two Harmony 885s are on the bench as well, one of which has taken whole configurations, and two Harmony 785s, which may
be written by decision 34 and have only been read. A Harmony 880, which runs the 885's application with its own skin
and a bootloader of its own, may be written by decision 59 and has only been read: its whole flash twice and every
key, the two chevron keys the drawing had left open among them. A Harmony 665, on the platform of the 600, 650 and 700 with a
firmware 0.5 of its own, may be written by decision 56: one block of its own configuration was written back unchanged,
and then the Harmony 650's test setup, with only the model changed, was synced to it through the function an
application calls, read back identical and heard on the infrared monitor; through its adoption record it then took the
empty configuration and a bench document that left an input alone and stated a device screen, heard as well, and last
its own configuration as found was put back, `archive/test-notes/harmony-665.md`.

**The Harmony Touch is described from its own reading, sixty five syncs of ours have run on it, sixty three committed, its first full bench test has run, a device, an activity and favourites with a logo composed by us have each been delivered to it and heard, a Settings of ours has been delivered and seen, an activity and a device of Logitech's have been taken out and the rest heard without them, a whole setup composed by us has run its full bench test, the empty configuration has been delivered, started on and put back, and a configuration built by us from nothing has been delivered, run and put back, the track's finish line, and delivered again from its recipe through the function an application calls.** Its configuration
is Logitech's documents rather than a file, fetched by the remote through the computer during a sync, and both
directions of a sync are recorded, `packages/usb/test/touch/touch-recording-decoder.test.ts`. The documents are described
field by field in [its platform pages](../reference/architectures/harmony-touch/README.md) and read by the codec,
`packages/config/src/families/harmony-touch/`; what a host other than Logitech's server would have to answer is
[answering a sync](../reference/architectures/harmony-touch/answering-a-sync.md). The bench Touch may be written,
decision 29: the rail for its request channel exists, `assertTouchRequestAllowed` behind
`HARMONY_TOUCH_REQUESTS`, `archive/todo/todo-touch.md` 6.3, with the abort, the delete of the stored documents and the restart
as a recovery tier behind `HARMONY_TOUCH_RECOVERY`, 6.3.1. Two reads went through it first, 6.4, then the first
sync answered by this project, 6.7, `packages/remote/test/touch/touch-answer-rule-runs.test.ts`: the remote's changed settings
handed up and written back under a tag of ours, the six configuration documents answered 304 and taken, and a stop
at the favourites, which a Touch synced through a computer always asks for without a tag,
`tests/harmony_touch/test_harmony_touch_favourites_untagged.py`; the abort, the read and the restart cleared it. The answerer now
answers a favourites request 304, and the second sync it answered ran to its end and was committed,
`packages/remote/test/touch/touch-answer-rule-runs.test.ts`: nothing handed up, the six documents, the three favourites and ten
pictures each answered 304, `proxy://Finished` answered 200, the configuration hash the same before and after,
and the remote starting normally with its favourites in place. So 6.7 is done, every answer of it a 304 or the
finish. In 6.8 the remote's own six documents went back with 200 under tags of ours, in one write of 19 chunks,
and were committed: the configuration hash then carried the tags of ours, a further `--unchanged` run was asked
for all six with them, and the remote came back with its activities, settings and favourites,
`packages/usb/test/touch/touch-own-set-sync.test.ts`. In 6.9 the first changes of content reached it: four syncs each
delivered one document with one value changed, or put back, with 200 and the other five 304, and each was
committed. A sequence's delay went from 1 second to 3 and the pause between its two infrared codes grew by about
two seconds, then came back when the value did; an activity's name changed on the activity list and changed
back. A closing `--unchanged` run was asked for the six with the last set's tags,
`packages/usb/test/touch/touch-changed-set-sync.test.ts`. Documents composed whole by this project reached it in 8.6, below.
In 7.1 the Touch's first full bench test ran on the documents it holds, ten tests on the infrared monitor: every
activity started, switched and stopped, the five favourites, every key of every activity's map and of six devices'
own maps, tapped and held. 413 of the 418 expected codes and pauses held, every code in the order the model of its
engine predicts; three single presses were missed and each heard on a retest, and two pauses ran late after a code
the remote holds for two seconds, which a rule for held codes now allows,
`packages/bench/test/harmony-touch/touch-full-bench-runs.test.ts`. In 8.1 a device composed by this project reached it: Test Projector,
eleven commands in a Sony 12 bit definition written from our own rhythm table under identifiers of ours, added to
the device, map and protocol lists and delivered with those three 200 and the other three 304. The remote
committed it and listed the device, and 15 of 15 expected codes were heard in device mode, its ten keys and the
Blu-ray's five as a control, and its Power entry sent PowerToggle when tapped. A second sync took it out again and
a closing `--unchanged` run was asked with that set's tags, `packages/bench/test/harmony-touch/touch-device-runs.test.ts`. In 8.2 an
activity composed by this project reached it: Test Cinema, a Custom activity of the Blu-ray and the LG TV under an
identifier of ours, with start and end steps, a map sending to both devices and four screen entries under labels of
ours, added to the activity and map lists and delivered with those two 200 and the other four 304. The remote
committed it and listed it last with the custom picture, and 33 of 33 expected codes were heard: its start from Off,
every key and entry, a switch to Watch TV and back, and Off, every timed pause in band. A second sync took it out
again and a closing `--unchanged` run was asked with that set's tags, `packages/bench/test/harmony-touch/touch-activity-runs.test.ts`. In
8.3 favourites composed by this project reached it: the user's favourites document with channel 61 added from the
line up and the order reversed, and a logo drawn by us at that channel's station logo address, delivered with those
two 200 and every other request 304. The remote committed them and showed the six in the new order with our logo on
61, and 18 of 18 expected codes were heard, 61 sending 0 6 1 from the line up's number; the next sync asked for the
logo with our tag, the configuration hash not moving since favourites are not in it. A second sync put both back,
the closing `--unchanged` run asked for the logo with its old tag, and 7.1's favourites test held 15 of 15 after
it, `packages/bench/test/harmony-touch/touch-favourites-runs.test.ts`. In 8.4 a Settings and a Context composed by this project reached it:
the remote's own Settings with the screen brightness from 100 to 20 and the timeout from 10 to 30 seconds, and a
Context rebuilt from a description of the seven fields a Touch reads, equal in content to the remote's, delivered
with those two 200 and the other four 304. The remote committed both: the configuration hash carried Context's new
tag, the screen was dimmed and, off the cable, took about 30 seconds after a touch to dim, with no restart. A
second sync put both back, full brightness and about 10 seconds returned, and its first list had asked for the two
with our tags; a closing `--unchanged` run followed, `packages/remote/test/touch/touch-settings-runs.test.ts`. In 8.5 an activity
and a device of Logitech's were taken out: Listen to Music and the Denon AV Receiver, with the receiver's role in three
other activities, their volume keys and swipes, one screen entry and the two infrared definitions only it used,
delivered as four documents with 200 and Context and Settings 304. The remote committed them and listed four
activities and six devices; the three activities that had used the receiver were heard 11 of 11 with no code of it,
the volume keys sending nothing. A second sync put the four back. A first try stopped on a USB read timeout while
its 13 chunk write was going out and the remote was seen restarting; the configuration hash then still answered with
the set before's tags, and the same set went through on the next try. What made it stop is not known,
`packages/bench/test/harmony-touch/touch-removal-runs.test.ts`. In 8.6 the whole test setup was composed by this project: the seven
devices, five activities and 616 keys, gestures and screen entries the remote held, described and composed again under
identifiers of ours onto the set with the four lists emptied, every device's record and codes carried from its
catalogue entry, and compared with Logitech's documents field by field with nothing unexplained. Delivered as the four
documents with 200 and Context and Settings 304, the remote committed it, and the ten 7.1 tests, unchanged, held 418
of 418 on it, against 413 on Logitech's own; three attempts were started again, the person at the bench reporting a few mistakes here and there. A second
sync put the remote's own four back, `packages/bench/test/harmony-touch/touch-setup-runs.test.ts`. In 9.2 the empty configuration went to
it: the four lists with no device and no activity, Context and Settings its own. The remote committed it, asked for no
favourites document in that sync and for only the two pictures of its background, and started on it after the person
at the bench restarted it, its favourites page on its own screen for no favourites, no activity page, an empty device
page; a text seen once right after the sync was not identified. The put back delivered the four and the three
favourites documents with 200, the tuning device's favourites and the line up for the first time, and every stored
picture had survived, `packages/bench/test/harmony-touch/touch-empty-runs.test.ts`. In 9.4 the test setup built from nothing went to it:
all six documents and a background picture written by this project from a setup file, the archive of the catalogue,
our rhythm table and a description of the account, every one of its 10671 fields credited to the generator that wrote
it and none carried from a Logitech document, 9.3. The remote committed it, asked for our background at our own
address, and test 1 of 7.1, every activity started from off and ended, held 38 of 38 on it, hearing all seven devices
and all five code families of our definitions, the first time the remote played definitions of ours for those
families; the other nine tests were left out by decision, since what the set changes against 8.6 is its definitions
and records, not which code sits under which key. A band at the foot of every screen was consistent with our
background. The put back delivered the remote's own six, `packages/bench/test/harmony-touch/touch-from-nothing-runs.test.ts`. With it
`archive/todo/todo-touch.md` is done. Since then the unit has been adopted through a record holding its six documents and
its three favourites documents read back, synced through that record with the account taken from it, a set of
Logitech's taken over from the record and synced, a code learned off another remote delivered and heard, held and not
held, and its screens set to Dutch, all in `archive/test-notes/harmony-touch.md`. The sync count above is those syncs
counted by hand from the test notes: every run of `touch-sync.ts` that answered requests and finished, an adoption's
sync that changes nothing included, and no read back, take up or learn.

## What is still open

*Moved out of `CLAUDE.md` on 29 August 2026. The entries answered since left in plan 009's step 5.1,
their conclusions being in the reference. Read when a session needs them rather than carried into
every one.*

* **`GET_VERSION` field 6**, a compiled in `0x0C` with no reading, and **field 9's accessor**, a
  table read at program `0x020024` whose byte is `0xDE` while the remote reports `0x16`. The other
  ten fields have a reading, section 59 and section 87. The installed image is ruled out as the
  explanation: the One's own flash dump is byte identical to the package there, so what is left is
  what a `TBLRD` does past the on-chip flash, which is a hardware question and not a firmware one.
  **Field 6 has a reading now and it is unconfirmed rather than absent**, section 116: it names a
  **platform**, not an architecture, and arch 12 and arch 14 are one platform under it. `0x0C` on both
  of those across six images, `0x09` on arch 9, `0x08` on arch 8. **What a recovery role image
  answers is per architecture**, sections 118 and 190: a live Harmony 525 in safe mode reports `0x00`,
  as the arch 8 bootloaders do, and a live **Harmony One in safe mode reports `0x0C`**, the same as
  running normally. So section 118's "for an application image only" was one architecture written as a
  rule, which is what it had just criticised section 116 for in the other direction, and section 116's
  arch 12 figure turns out to have been right. Arch 14 is unmeasured on hardware. The mechanism is
  section 189's, that arch 9 copies its safe mode image over the application and arch 12 copies
  nothing, so the two findings predict each other. **Field 4's low nibble is what actually says which
  state a remote is in**, 0 running and 4 in safe mode, and on a Harmony One it is the only one of the
  twelve fields that moves between them. Everything else already grouped those two: same MCU family, same
  `GSPM` cookie, and Logitech's own platform table calls arch 12 the Gin family. What moved it was the
  population going from four images to eleven; four could not tell "equals the architecture, except
  once" from "equals the platform, always". The `bcdDevice` high byte has the same shape and different
  values, `0x08`, `0x09`, `0x10`, `0x10`, so the two are not one variable.
* **What the One's analogue channel 1 measures**, section 103, and **USB cannot settle it**, section
  111. Two readings fit and they differ only in the sensor's wiring, so the firmware cannot choose, and
  the bench read that was meant to choose landed on outcome 2: the converter is off and its result
  register frozen across 60 seconds while the clock ticks in the same poll, so covering the sensor
  cannot move `0x110`. What the read did settle is that the band, the state and the level in RAM agree
  with each other through the config's own base slot 15, which is how we know an arch 12 remote on USB
  has read its config. Finishing the sensor needs the remote off USB, which no read path reaches.
  Channel 0 is the battery, `0x111`, eight levels, and it reads 7 of 8 on a charging remote.
* **Arch 9 (Harmony 525) has no read path to its data memory at all**, section 137, which the same round
  established with a control worth copying: the `READ_FLASH` window at top byte `0x40` answers zero for
  the bank 2 bytes holding the offset and buffer pointer of the read in progress, so the zeros are the
  window's and not the memory's. `READ_MISC` was already dead there, section 90. So the reading of a
  Harmony 600 (arch 14) is the only bench measurement left of the two, and on arch 14 a remote does not
  load its config on USB at all, section 110, which would make a null result there mean less than it looks.
* **Which routine increments the minute on arch 12 (Harmony One)**, section 111, and the reason it was
  never found is closed rather than the routine: `0x109` is **state variable 1**, section 138, and every
  write to a state variable goes through a store whose `FSR0` is computed from a literal 8 and an index.
  So there is no direct write and no `LFSR` because there is no pointer variable, which was the dead end
  `trace-section` names first and it was the right dead end for the wrong reason. What is left is which
  caller passes index 1, and **nothing depends on it**: the field is named from the firmware's own
  subtraction against base slot 3's record and its behaviour is measured twice.
* **Which I2C device sits at address 0x60 on the Harmony One**, section 106. Thirteen channels of
  three states, two eight bit level registers, an enable on `LATC` bit 5 and no readback, which is the
  shape of an LED driver and most plausibly the keypad backlight, dimmed by the same band that dims
  the screen. **Not confirmed and deliberately not named.** A datasheet search on the address and the
  register numbers, or a photograph of the board, settles it; firmware cannot.
* **Three of the four infrared encoding classes**, used by no config in the corpus, so a firmware
  problem rather than a decoding one, section 42. **Why they are unused is settled**: Logitech's own
  user manuals say the learned signal was uploaded to their web site, which did the pattern matching
  and chose the storage form, so the class was a server decision and the unused ones are the ones
  that service never emitted for these devices. A miss was "stored as-is in its original format",
  which predicts a raw class. That matters for FreeHarmony: the service that made the choice is the
  discontinued one, so learning a code without it means making that choice locally. **Read since in the
  players**: classes 2 to 4 are a byte count and commands, not durations, a carrier made in software, bits
  played from program memory and a call of a program address, so the local choice is class 1 and the record
  builder refuses any other, `reference/config-format/infrared-records.md`, "Classes".
* **The physical button map**, meaning the matrix keypad. **The Harmony One's touch panel is mapped**,
  section 125, and out of the config rather than the hardware: base slot 17's rectangles, the mode page
  byte saying which page is in force, and a transform onto the display. That leaves the 40 keys around
  the panel, and every other model; this said 44 until 9 October 2026, the drawing's count, which
  includes the panel's four touch areas. **A Harmony 885's keys have been mapped since**, every key on one
  unit and sixteen again on a second, by watching the key held in data memory over USB while it was
  pressed, `tests/harmony_880_885/test_harmony_885_keys.py` and `reference/remotes/harmony-885/keys.md`, because an 885
  scans its keys on the cable, and a Harmony 880's every key on one unit with the key page,
  `tests/harmony_880_885/test_harmony_880_pressed_keys.py`. The rest of this paragraph is about the Harmony 600 and the One. Measured as far as USB allows and no further, section 48: a
  remote on USB never runs its **keypad handler**, because USB mode's own loop does not scan the matrix. It does
  run the rest of its application, section 111, and "never runs its application" was the wording here
  until a Harmony One was watched ticking. **On arch 14 it does not even load its config**, section
  110: the journal's five variables are zero on the 600, so neither the container's marker check nor
  the allocator has run, and anything the host wants to know it computes from the bytes itself. On arch
  12 it does load it, section 111, because the config is memory mapped and there is no load step.
  Arch 14 yields the **column**
  only, `(code - 1) mod 4`, and arch 12 yields nothing at all, since sixteen buttons from every
  region of the One share one sense line. Finishing it **over USB** needs a RAM write to drive the
  rows, which the rails forbid, and **that is not proposed here.**
  **The cheapest route needs no remote on the bus at all, and it is the board**, section 144: a
  survey of an 885's circuit board, done by somebody else and checked here against our own configs,
  is what settled arch 8's lattice as 4 by 16 with `scan = (line - 1) * 4 + input`. The 885 config's
  column census and that board agree at 14, 14, 14, 13 through routes with nothing in common. **The
  arithmetic is per architecture and must not be ported**: arch 9 (Harmony 525) is `group * 8 +
  column`, arch 14 (Harmony 600 and 700) is 4 by 14, and searching all nine images this project
  holds finds arch 8's encoder in the four arch 8 ones and in none of the others. On arch 12
  (Harmony One) the board is the **only** route left, since a live census there yields nothing.
  **There is a second route that needs no write**,
  section 123: the 525 implements infrared learning, so pointing the original equipment's own remote
  at it and matching the capture against the class 5 records section 82 read names the command, and
  the config already binds a scan code to it. `0x70` is a command that changes a remote's
  state rather than reading it, so `READ_ONLY_COMMANDS` refuses it. **The refusal is that allow list and not the write flag**, which this said until 29 August 2026. Learning has its own rail since decision 61 (a learn session's own switches and rail): `assertLearnAllowed` and `HARMONY_LEARN=1` on top of the write flag, and a learn has run on the bench Harmony 650, 600, 700 and 665, the spare Harmony One, the Harmony 350 and the Harmony Touch, `packages/usb/src/rails.ts`. Neither of Logitech's own applications has
  it either, checked on 9 August 2026: a host names buttons and the firmware resolves the name to
  hardware, so no host ever held the map. `reference/logitech/service.md`.
  **Arch 9 sits below both and needs no census**, section 89: the 525 senses on a single line like
  the One, so a press is not even worth a column, and its matrix falls out of the firmware instead.
  8 by 8, scan code `group * 8 + column` running 1 to 64, and both its configs bind the same 50
  codes, none a multiple of eight and contiguous in the resulting lattice to 57. So **the 525 has
  fifty matrix buttons**, predicted from firmware plus config and then **counted on the remote**,
  which makes it the one architecture where every matrix button is bound and no bound code lacks a
  button. **Counted a third way on 11 August 2026 and it is fifty**, from a product photograph, which
  is a free confirmation of a number that had cost a firmware read and a hardware census.
  `reference/silhouettes/h525.svg` is that count as a drawing, and what it does
  **not** carry is any scan code, because arch 9 (Harmony 525) has none measured at all: the positions
  are drawn and the assignment is open, since section 48 is why no read path here can produce it. Nor is
  it yet a usable map of **where** the keys are, since every key in it sits on a horizontal axis and a
  525's rows do not, which is what the traced geometry fixes on the models that have it. The four soft keys are narrowed to the set
  `{30, 31, 38, 39}` and deliberately not assigned within it, because nothing establishes which of
  columns 6 and 7 is the left one. A test refuses a `data-scan` attribute anywhere in the file, so
  filling one in has to be a deliberate change with a measurement behind it.
  **The 600 and the One are drawn too**, and the pair is instructive about what a third count is
  worth. The **600 came to 54**, which is exactly what section 17's field split and section 48's
  column census of 14, 14, 13 and 13 both give, so three independent routes agree. The **One came to
  44 and nothing can check it**: arch 12 yields no column from a USB census because sixteen buttons
  share one sense line, so that number is a count of a photograph and the drawing says so rather than
  implying confirmation. Both carry `data-scan` on their measured keys since the traced geometry
  landed on 21 August 2026: the 600 its 36 mapped buttons, the One its 32 plus the two touch arrows
  section 125 placed, which corrects the next paragraph's original ending in place.
  **A scan code has a name now, read only, and it still has no place**, section 133: the code a scan
  sends decodes back into the **bit frame** the device sees, `packages/config/src/infrared/irframe.ts`, and a frame
  matched against the command catalogue and button maps of the account that generated a config names the
  button. 32 buttons of a Harmony One and 36 of a Harmony 600, the drawings' keys pages, with nothing
  written to anything. **It is a calibration instrument and not a reader**: it needs the generating
  account, so it works on the two configs Logitech compiled to our specification and cannot name a key in
  a contributed config. Three things to carry. The ambiguity was mostly a **scope** error, eight scans a
  remote down to four: a scan's command is per activity and its button is not, only an `ActivityButtonMap`
  may name an activity's set, and the assignment is globally injective because a button is one physical
  key. The four that remain are real, two up keys and two down keys sending one command each, and no
  decoding breaks a symmetry. So the tables stay out of `packages/base/src/models.ts`, since the rest is
  **unbound**: these configs drive three devices in two activities and a library answering for a scan
  they never bound would answer from nothing. The silhouettes were going to get no `data-scan` on the
  same ground and got them on 21 August 2026 anyway, for the measured keys only, which serves both: a
  drawn key answers with its code or with nothing, never from nothing. And **the
  geometry does not
  follow**: under section 48's own column formula the digits 1, 2 and 3 of a Harmony 600 sit in columns 3,
  2 and 2, and no divisor to 19 in either direction puts a digit row on one line, so a matrix position is
  a wiring decision and a test asserts it cannot be recovered.
* **`MCU_ID` is unreachable by construction**, not a task: a PIC18 keeps its device id at `0x3FFFFE`
  and the internal read window is two 64 KiB pages. The arch 12 part number stays inferred.

### The configuration format's open questions

1. ~~What are the 19, 20 or 21 section slots?~~ **Answered.** All twenty base slots are accounted
   for: two header records, sixteen named sections, and 18 and 19 NULL in all 21 containers.
   Section 47 closed the last one. What is open is now one level down, inside the sections, and
   each entry above says which part of itself is not established.
2. Three of the four IR encoding classes. The dispatcher routes four selectors and only one is
   traced. **Corrected here:** this entry used to say arch 8's second population with headers near
   303 / 310 was one of the other classes. It is not. Every record's first byte is its class, and
   all 2858 records on arch 8, 12 and 14 are class 1, so the records the framer cannot read are
   class 1 too. The other three classes are used by no config in the corpus at all, which makes
   them a firmware-only problem rather than a decoding one. `archive/findings.md` section 42.
   Arch 9 reads a fifth value, 5, which is not one of the four the firmware dispatches over; its
   header is read and its blocks are not, `archive/findings.md` section 65. **Answered for 2 to 4**: each
   is a byte count and a stream of commands its own player reads, read in the Harmony 700's 2.8 image,
   `reference/config-format/infrared-records.md`, "Classes"; class 5's blocks are read since too.
3. The key table's semantic difference between architectures, and the meaning of `flags`
   (`0x00`, `0x07`, `0x73`, `0x7F` observed) and of `index` (sequential on the One, all zero on
   the 600, small values plus an outlier on arch 8).
4. The 288-byte table at arch 12 flash `0x000000-0x00011F`, in which every nibble is one of
   {6, 7, E, F}. On NOR flash that is the signature of a counter advanced by clearing one bit
   at a time. Boot counter, config generation counter and wear map are all plausible. Diffing
   that range across two dumps of the same remote taken at different times would settle it.

## Known unknowns

*Moved out of `archive/plans/002-the-roadmap.md` on 6 September 2026. It sat there as a second list of open questions
beside "What is still open" above, both with corrections written in place, and neither knowing about
the other. They are deliberately **not** merged into one list: the section above is about what a
reader or a writer cannot yet do, and this one is about what the firmware has not told us. Where they
overlap, the overlap is the interesting part.*

The heading said "unchanged" until 25 August 2026, and by then five of its entries were answered in
this document's own body, which is the drift `make facts` cannot see: a list of open questions has no
number to recompute. Answered entries are corrected in place below rather than deleted.

* Three of the four IR encoding classes at the dispatcher `0x12F08`. No config in the corpus
  carries one, section 42, so the firmware is the only evidence there will be. **Answered from the
  firmware**: the players of classes 2 to 4 are read, `reference/config-format/infrared-records.md`,
  "Classes".
* The encoder from raw learned timings to a config IR record. This ran on Logitech's servers, so
  nobody had it. **Mostly built since**: a code stated as a name and a number becomes pulses through
  the rhythm table, sections 157 to 169, and the block spelling matches Logitech's own generator byte
  for byte, section 174. What learning still needs is the tail shape, section 152; the storage class
  is class 1, the one class whose player reads durations. And a capture to turn into timings: the
  session per model is read, `reference/usb-protocol/commands.md` and `file-protocol.md`, and a learned code
  has been built and sent on the Harmony 665 and others, so what is left is the encoder's tail shape above.
* Activity semantics. **Closed**: the accumulator machine is read, section 34, the screen
  interpreter is read, section 40, and a binding table entry is an activity's handler set in the four
  hop chain that starts it, sections 120 and 121, all fifty activities named.
* The LWJL difference between architectures. The other half of this entry, the translation from
  the scanner's linear index to config event codes, is answered: the codes carry the index directly,
  section 89 and the step 6 narrative above.
* Whether the firmware implements event injection over USB. **Answered no on arch 14**, in this
  document's own step 6 narrative; arch 12 unexamined and nothing wants it. **Queueing an action
  instruction is another matter**: the Harmony 600, 650 and 700 do it through command state `0x34`,
  section 326, read and never sent.
* **What the log area holds.** Base slot 2 is named, section 47, so the pointer table is complete.
  **One of the five append cases is read**, section 111: case 3's six bytes are the clock's own fields
  copied in descending significance, so its record is a timestamp. What remains is the other four, and
  why the region is measured in eight byte units on arch 9 and arch 14, whose firmware is not known to
  write it. **On arch 8 it is answered**: the Harmony 880 and 885's application appends records of up to
  seven data bytes and their count to wherever base slot 2 points, and two of that platform's
  containers append, `tests/harmony_880_885/test_harmony_885_log_area.py`. The same list sits in a Harmony 525
  configuration, where the band is not read. This said three architectures' firmware
  never reads it and nothing in the corpus appends<!--superseded--> until then. Elsewhere it stays a
  firmware only question, like the three unused IR classes above, and on **arch 12 it is worse than
  unused**: both bench Harmony Ones already have the
  declared region written, so the appender disarms itself at the first attempt, section 111.
* **Which activity a drawn name belongs to.** **Closed**, sections 120, 121, 124 and 125: all
  50<!--fact:activities_total--> activities in the corpus carry their drawn name, through the modes an
  activity's chain enters on three architectures and through the hit map on the Harmony One, and
  `make activities` prints it. The sentence that used to stand here, that the tie from a name to an
  activity number was not read, was already contradicted by the M3 section above when the list's
  heading said "unchanged". A **writer** still has to build a font set and number
  it rather than look a character up, since the codes are assigned per config in the order characters
  first appear in the generator's string list.
