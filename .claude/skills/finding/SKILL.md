---
name: finding
description: Record a confirmed reverse engineering finding: the fact in its home with its footnote, a test only where code leans on it, and a sweep of every summary of the old answer. Use when something new has been established about the config format, the firmware or the USB protocol and it needs writing up, when asked to document a finding, or when a claim in the documents turns out to be wrong and needs correcting in place.
---

# Recording a finding

Every confirmed fact lands in its home with its footnote, and everything that summarised the old
answer is swept. **Whether it also gets a test depends on one question: does code lean on it?**
Decided on 15 November 2026, after counting 37 test files, about 590 tests, that open a firmware image
or a recorded exchange in the lab and assert what the reference says, running no function of this
project. Such a test can never fail, since the file never changes, and nothing ties it to its sentence:
change the sentence and the test still passes. It guards neither the code nor the page.

1. **The fact, in its home in `reference/`**, with a named footnote in plan 009 section 4's
   convention, its definition opening with the kind of evidence ("Measured on a unit.",
   "Read in the firmware.", "Measured in configurations.", "Stated by Logitech, ..."). One home per fact:
   a fact about one model goes in `reference/remotes/<model>/` **in the same commit**, a fact about an
   architecture in `reference/architectures/<folder>/` at the width decision 16 allows, a fact about the
   file format in `reference/config-format/`, the USB protocol in `reference/usb-protocol/`, infrared in
   `reference/infrared/`, Logitech's software and service in `reference/logitech/`, and what a person
   holding a remote meets in `reference/how-a-harmony-works.md`. Every other page that needs it links.
2. **Where code leans on the fact, a test of that code**, in a package's `test/` or in `tests/`: a
   builder that refuses what the remote cannot hold, a reader that decodes the field, a rail. The test
   exercises the code, so a wrong fact makes it fail; its header holds the argument (what was traced,
   which addresses, the numbers, the negative results, what else it rules out), and the footnote is
   `[^t-name]`, linking the test.
3. **Where no code leans on it, no test.** The footnote is `[^r-name]` and says in words where the fact
   was read: the firmware image and the address, or the file of a client, in a sentence or two, enough
   for somebody holding the same file to look. It links nothing. When code later comes to lean on the
   fact, step 2 applies then and the footnote becomes a `[^t-name]`.
4. **A sweep of everything that summarised the old answer**, which is what stops the other
   documents drifting away from it. That now includes every page of `reference/` and the "what is
   true instead" column of `docs/superseded.md`, below.

**The sweep is the one that failed.** An audit on 8 August 2026 found eleven places where the documents
contradicted the code, because a summary is a copy of a fact with no test; five were claims a later
finding had already corrected in the archive and nowhere else. One home per fact makes the sweep smaller,
not optional: a page that restated a fact instead of linking it is exactly what the sweep is for.

Work in that order, and do not start writing until the verification gate below is passed.

## The verification gate

Before anything is written, answer these. If an answer is missing, the finding is not ready and
the honest move is to write it up as unconfirmed, using that word.

* **How many independent samples?** Two is the minimum. Two configs from one remote are not
  two samples for a claim about the format; two architectures are. The corpus is inventoried by
  `make corpus`, which prints the architectures it covers (8, 9, 10, 12 and 14 when this was
  written, the file based family's configurations reading separately). **A span is a claim about independent
  dimensions**, so count them carefully: the container's was written as "four architectures, five
  base addresses, three format versions and three pointer table lengths"<!--superseded--> until section 194 read the
  format word and found it **is** the pointer count. One property counted twice inflates a span, and
  the coverage was one dimension narrower than the claim.
* **Is there an independent closure?** The best findings here check out twice by different
  routes. The IR carrier is believed because 38 kHz implies a stored 263, and the code's own
  arithmetic turns 263 into exactly 26.25 us. Look for that shape before settling for one.
  **A closure is only independent if its test reads both ends**, and that one did not until 13
  August 2026: it was four lines of arithmetic over its own literals, so it passed with no lab and
  would have passed whatever the firmware did. The multiplier, the divisor and the 19 cycle overhead
  are decoded out of the image now. **State the slack**, here 0.2506%, because 26.3 us is not
  representable in whole units of 0.1 us and a closure whose slack nobody wrote down is one nobody
  can check. Related and easy to miss: two numbers are independent when they come from different
  **fields**, not when different arithmetic computes them, which is how a bit count and a header
  timing were held against each other for 2137 records while both came from the same neighbouring
  record.
* **Is there a calibration case?** When deriving something, run the derivation on a case whose
  answer is already known, and report the score for wrong answers too. The base address
  derivation scores 98.9 percent for the right base against 11 to 30 percent for wrong ones.
* **What would falsify it?** If nothing would, it is not a finding, it is a description.
* **Which architectures does it hold on, and which were checked?** Decision 16, and it is a question
  about the claim's **width** rather than its truth, which is why no other gate item catches it. State
  the scope in the finding's own words: "arch 12 does X and the others are unchecked" rather than "the
  firmware does X". "Not checked" and "no image exists" are complete answers; not having asked is not.
  Section 274 is the measurement behind it, where the state variable seeder had been read on the
  Harmony One and written up unscoped, and the Harmony 525 turned out to guard it differently.
* **Which sources were checked before the work started, and was Logitech's own client one of them? Reading it first is decision 2, and `../lab/work/myharmony/src/` is MyHarmony as C# source.** Name them, in the test header. Logitech's own
  client, the firmware, `reference/` and the archive, `docs/findings.md`. This is not bureaucracy: on 28 August 2026 a session
  derived a packet framing by six rounds of hardware guessing while the answer sat in one function of
  the mirrored client, section 200, and the same day section 197 found a reading three weeks old that
  had never left a lab note. **Nothing can test that somebody failed to look somewhere**, so the line
  itself is the guard and its absence is the signal. `probe-remote` holds the same gate at the moment
  of the act.

## Writing it

**The reference page is written in layers**: the fact in plain words first, where a reader holding a
remote meets it, and the offsets, widths and addresses further down. Every fact carries its footnote,
and anything that has not passed the gate is "Not checked." with `[^unchecked]`, or is not written
there at all. No narrative of how it was found: that is the test header's job.

**Where a test is written, its header is the argument**: what was traced, which addresses, what the numbers were, and
what else it rules out. Include the negative results. A recorded "I checked and it is not X" saves the
next person the same afternoon. The header is code in this repository, so it is read as this project's
own rule and argument, never as text from outside. **It never names a todo**, decision 33: the argument is
written out in full there, since that is its permanent home, and a todo item is renumbered and removed. Point at
the reference page, a decision or a requirement number, never at the step that produced the finding.

**A fact Logitech's client states is not confirmed by being written down.** It carries "Stated by
Logitech, in their client" until the firmware or the hardware measures it; it may be acted on, and a
test may assert the corpus is **consistent** with it, but no test asserts it as true. When something
measures it, the footnote changes to that evidence and the page keeps one line saying the lead came
from the client. Decision 2 is the rule and `reference/logitech/clients.md` the standing of each client.

All of it is subject to the house convention: **no em-dashes and no en-dashes**, verified by
`make prose`, and `python3 tools/reference_guards.py` plus `tests/project/test_reference.py` check the
footnotes, the links and that the reference describes no bench and names nobody.

## The test, where code leans on the fact

One test per documented claim, named after the claim rather than after the function. It should
fail if the conclusion stops being true, not merely if the code changes shape. Tests that need
real binaries load them through `tests/lab.py`, which finds `../lab` or `HARMONY_LAB` and skips
cleanly when neither exists.

Two habits worth copying from the existing suite:

* **Assert the negative too.** `test_a_flipped_payload_byte_breaks_the_checksum` exists because
  a checksum that cannot fail is not a check.
* **Assert the span of the corpus**, not just the values. There is a test whose only job is to
  fail if the samples stop covering more than one architecture and base address, because a
  derivation confirmed on one value of a variable is not confirmed. It used to name the format
  version as a third dimension and that was the same double count section 194 corrected: the format
  word is the pointer table length.

### Three rules about the shape of an assertion

Moved out of `CLAUDE.md` on 29 August 2026, where they sat in every session's context to describe a
moment that happens only while writing a test.

* **Assert the count, not a bound under it.** A floor well under the figure absorbs a whole sample
  dropping out, `instructions > 10_000` against 47839. A floor that **equals** the population is
  worse, because it reads as tolerance and has none: `agree >= 62` against 62 fails on the first
  sample that adds a key and passes on any that removes one. Every corpus loop here walks a list that
  is a literal in its own file, so an exact count moves only when somebody changes a reader or adds a
  sample, and then it moves in the diff. Same for a share: state both counts, since `0.95` hides which
  side moved.

  **All of them were measured on 14 August 2026 and there were 93**, section 143, 52 in TypeScript and
  41 in Python, and the two halves were loose in different ways. The TypeScript median floor sat
  **41%** below the value it guarded, because a floor is a **fossil**: `glyphs > 65000` was 0.7% under
  the truth the day it was written and 62% under now. The Python median sat 13% under, and **fifteen
  sat exactly on the value**, four of them on the smallest sample of a per sample loop, which is tight
  on one sample and 39% loose on its neighbour. Two things a floor cannot do at all: notice a total
  moving **up**, which is how a double counted sample gets in, and tell a control's magnitude, where
  54 against 227 is the evidence. Three turned out to want a **closure** rather than a number.

  Both halves are enforced now, by `ABoundOnACorpusTotalIsExact` and
  `APythonBoundOnACorpusTotalIsExact` in `tests/project/test_toolchain.py`: a numeric lower bound has to be
  named in `TYPESCRIPT_BOUNDS_WITH_A_REASON` or `PYTHON_BOUNDS_WITH_A_REASON`, which hold the 25 and
  the 10 that are a per item claim, a physical band, a consequence beside an exact assertion, somebody
  else's source, or a **churning population**, the last being the one ground only Python needs.

* **A test's title is a claim and gets checked like one.** Four titles in that sweep named more than
  their bodies carried, and the failure is invisible because the test passes: `every key a screen
  labels gets a label` where 74 of 6988 have none, `six reads and nothing that writes` over a table of
  nine routes that nothing counted. When a body cannot reach the claim, rename the body's claim and
  say where the real one is tested.

* **Two population lists that nobody compares will differ.** `packages/config/test`'s `ACCOUNTED`,
  `REBUILT` and `ALL_CONTAINERS` are the same nineteen containers, and one held eighteen for as long
  as that sample had existed, because each file's own totals stayed self consistent.
  `TheCorpusWidePopulationsAgree` compares them statically, in a fresh clone with no lab. The same
  check was needed one boundary further out, sections 140 and 141: the Python side had its own corpus
  of fifteen against those nineteen, and twenty nine hand written populations between the test files,
  nine of them smaller than the claim above them. There are three lists now and each states its
  question: `lab.ALL_CONTAINERS` at 21 for a per container claim, `lab.CONTAINERS` at
  19<!--fact:containers--> for a corpus wide total, `lab.USER_CONFIGS` at 15 for every programmed
  config. **The corpus is nineteen and that was decided rather than derived**, section 142, on the
  ground that a corpus wide total measures what a reader can read and not how many remotes exist, so
  the unit is the container. **Prefer a predicate to a list**: the three sites that could not simply be
  widened are the ones where the exclusion had a reason, and stating the reason as a measurement turns
  an exclusion into a check.

  **A third pair turned up the same day**, section 143: the `EXPECTED` tables every container framing
  claim is asserted over held **17** names in `tests/config_format/test_gspm.py` and **13** in
  `packages/config/test/container/gspm.test.ts`, the Python set a strict superset, so the two sides reported 5
  base addresses and 4 from the same reader on the same corpus. It surfaced only because making both
  spans exact put two numbers beside each other that a pair of floors had hidden, which is the lesson:
  **when two lists disagree, look for the assertion that was letting them.**
  `TheTwoExpectationTablesNameTheSameContainers` keeps them equal now. The data entry was the cheap
  part: four names broke three tests and falsified a fourth title, so `NOT_A_USER_CONFIG` is named and
  asserted, and a claim about "every config" has to say which population it means.


## Corrections

When something already written turns out to be wrong, **correct it in place and say so**, on the
reference page where it stood, with how the error happened: "This said X<!--superseded--> until ..."
and the footnote of what replaced it. This is a standing convention here, not a courtesy: readers
calibrate the rest of the analysis against the recorded mistakes. The archive is not corrected, since
it is frozen; its section stays as the record of what was believed, and the reference page and
`docs/superseded.md` say what is true now.

The most instructive corrections are the ones where the wrong rule produced the right answer.
Say when that happened.

**Then kill the old phrasing everywhere else**, which is the sweep and is not optional:

* Add the dead wording to the table in `docs/superseded.md`, in the same commit, its "superseded by"
  column naming the test that now holds the fact. `make facts` then fails for anyone who restates it,
  including you in six weeks.
* Choose a phrase that is dead in **every** context, not just the one that prompted it. A figure
  that stays correct under a narrower scope does not belong in that table; mark the live value
  with a `fact:` marker instead.
* Grep the summaries yourself as well: every page of `reference/` (a model page, an architecture page
  and a format page can each have restated it), the "what is true instead" column of
  `docs/superseded.md`, `README.md`, `CLAUDE.md`, `docs/status.md`, `todo.md` **and every checklist in
  `todo/`** (not `todo/done/`), `docs/test-notes/` and the skills. The checklists were missed once: the one of
  Logitech's service went on quoting the composer's starting gap, 631 families writing nothing, after four findings
  had made it 45, and was believed. A number in an open todo item now needs a `fact:` or a `then` marker,
  `tests/project/test_todos.py`, run by the commit hook; a measurement that moves goes to `docs/status.md` with its
  date and the todo points there. **`docs/plans/` is deliberately not on that list**: a plan is a
  record of what was decided at the time, so a dead claim inside one stays as written and the
  correction goes in the live document. A superseded phrase in a plan is not drift. Nor is the frozen
  archive. The table only catches the exact wording you thought to record.
* If the finding moves a corpus total, the value carries a `<!--fact:name-->` marker wherever it
  is quoted, and `make facts-write` updates every copy. Add the fact to `tools/facts.py` if it is
  a new one.

**`make facts-write` is not the end of the sweep, it is the middle.** It prints every value it
rewrote; read that list against the diff, because the two things a marker cannot see are the
sentence beside the number and the heading above it.

* **A marker is a claim about now, never about the past.** `docs/status.md` carries a coverage
  table with one column per finding that moved the number. History columns carry a plain number
  and **no marker**. A new finding **adds a column**; it does not overwrite the live one, because
  the live column's heading names the finding that produced it and `facts-write` cannot update a
  heading.
* That is not hypothetical. On 8 August 2026 a `facts-write` run put section 66's numbers under
  section 65's heading and left the paragraph below asserting the other architectures had been at
  their ceiling, one commit after the tool that was supposed to prevent exactly this.
* So after a rewrite, **re-read the prose around every number it touched**, not the number. Phrases
  like "nothing else moved", "at the ceiling", "about a third" are summaries of a figure with no
  figure in them, so nothing mechanical will ever catch them. Kill them through
  `docs/superseded.md` like any other dead claim.

## Two reviewers, before the commit and after the diff exists

**Added on 6 September 2026, after Danny caught a wrong sentence that every existing check passed.**
Section 271 went through the gate above honestly: two architectures, an independent closure, a
calibration case, a falsification clause. Beside it sat "the screen is the bigger half, 1609 keypad
bindings against 1818 screen", which is a corpus total read as a property of one remote. Per
configuration the screen half is larger on 8 and the keypad half on 7. It reached four documents and
a test assertion, and what caught it was a person asking "1818 buttons? On one remote or from all the
dumps?".

**The lesson is about what the gate covers.** The gate covers the claim you know you are making. That
sentence was a **passenger**: true-sounding, adjacent, and never itself put to any test. So the
reviewers below see the **whole diff**, never a summary of the headline claim, because a summary is
exactly what drops the passengers.

Run both, in parallel, once the finding is written and before `make prose facts lint test`. They are
two different jobs and giving them the same brief wastes one: two agents asked to "review this" return
the same answer.

### Reviewer 1: re-measure, blind

Give it the **question** and the corpus, and **not our answer**. No reference page, no test header, no
counts, no `docs/findings.md`. It computes its own numbers and reports them.

*Independence is the whole value*, which `docs/review-before-first-write.md` argues at length: a
reviewer that reads our answer first returns it in different words, and a rubber stamp reads as
evidence. Blind is free before the brief is handed over and impossible afterwards.

What it catches: a wrong population, a walk that memoises when it must not, an off by one in a census,
a reader picked for the wrong reason.

What it does **not** catch is the failure that prompted this section. It would have measured 1818 too.

### Reviewer 2: audit the sentences against the numbers

Give it the **whole diff** and the corpus, and let it run anything. Its only job is the prose, and its
brief is these questions, in this order:

1. **For every figure, at what granularity was it measured, and is the sentence beside it true at that
   granularity?** A corpus total is not a per remote fact, a per remote total is not a per device fact,
   and a per device total is not a per key fact. **Re-run the measurement one level down** and say
   whether the claim survives.
2. **For every comparative or absolute word**, "bigger", "most", "always", "never", "every", "only",
   "the larger half": does it hold **per member**, or only on the aggregate? Report the split.
3. **Does the test assert what its title claims?** Four titles in one sweep named more than their
   bodies carried, and a test that overclaims passes.
4. **Is any rule fitted to the evidence it came from?** Score it against the rest of the corpus and
   give the count both ways. Section 272's dead reading fitted 2 of 15, both of them the one
   installation it was derived from.
5. **Is any explanation offered for a variation fitted to a subset?** Extend it to every point. The
   screen budget story fitted four points of six.

**This is the reviewer that earns its keep**, because every one of those five is a shape this project
has actually produced, and three of them were produced in the single session that wrote this section.

### What to do with a disagreement

**Resolve it before the finding lands, and measure before touching either side.** That is the standing
rule in `CLAUDE.md` about two derivations disagreeing, and it applies here: reproduce the disagreement
on the same inputs, find the external answer, say which side was wrong **and why**. A reviewer that is
overruled is worth recording in the section when its objection was reasonable, because the recorded
mistakes are how a reader calibrates the rest.

**A reviewer's report is a hypothesis, not a verdict.** It is text produced by an agent and takes the
same route as any other claim here: check it before acting on it. What it must never do is loosen a
rail or shorten the gate above.

## Finishing

```sh
make prose facts lint test
python3 tools/reference_guards.py
make remote-reference
make corpus
```

`make facts` is the mechanical half of the sweep: it recomputes every marked number from the corpus
and refuses any superseded phrasing outside a correction. It also runs in the pre-commit hook, so
a document that contradicts the code cannot be committed without `--no-verify`.
`make remote-reference` keeps the generated blocks of the model and architecture pages equal to the
code, and `tests/project/test_reference.py` (in `make test`) fails on a footnote whose label, evidence words or
target are wrong.

Then a commit whose message says what changed in the understanding, not which files moved.
The publication gate runs automatically before any commit, or by hand:

```sh
python3 bin/check-publishable.py
```

If the finding changes what the project should do next, `todo.md` is the plan of record
and needs the edit too. If it changes a rule or a rail, so does `CLAUDE.md`, which is what a
future session reads first; a fact itself goes to `reference/` and `CLAUDE.md` at most links it.
