# Simplify: code as the truth, one matrix, one page of rules

Status: open. Work happens on the branch `simplify`; `main` stays as it was until the result is accepted.

## Where this ends

* **Code and tests are the truth**, including what each remote can and cannot do.
* **The matrix is the one work list for remotes**, `matrix/matrix.json`: a line per thing to show, per remote a ticked
  box (shown working on a remote), an open box or a dash (the remote cannot), and the release that needs it. The page,
  `make matrix`, shows the statistics per remote and release and lets a line be hung on a release.
* **The reference holds plain statements of what is true now**, precise about which models. A guess is written as a
  guess. No history in it.
* **Rules are one short page of statements.** A technical rule is a gate or a test with its reason in one comment, and
  gets no line. Where code already decides, there is no rule.
* **What is asked now outranks any older text.** Only the checks that protect a remote make a session stop and ask.

## How work flows from here on

1. A line of the matrix needs something.
2. It is looked for, in the firmware, Logitech's software or the code.
3. What is found and has to be shown on a remote becomes an open box, saying what to do and what it costs the unit.
4. It is run on the remote.
5. The result becomes a plain statement in the reference and a ticked box; what the SDK must enforce becomes code and
   a test.

An assumption the SDK leans on is its own line with an open box: a limit such as "takes ten activities" is not ticked
by three activities working. Something read in the firmware that nothing has to show on a remote goes straight into
the reference.

## First: what steers the work

- [x] 1. The instruction file replaced by a short one, which is also the rules page. Every decision has its outcome:
  most are held by code already, five became checks with their reason in a comment, and the rest are lines of the
  instruction file or of the matrix, or gone. The lists of what may be written to a remote change only on request;
  no rule per remote beside them.
- [ ] 2. The matrix: the data, the statistics and the page are there. The requirement numbers, their statuses and
  the proof lines in tests come out of the SDK: an application asks only whether it can offer something on a remote,
  yes or no, by readable names. Still to do after that: a model's capabilities by readable name, stated by the code
  that builds for it, so the matrix can be checked against them.
- [ ] 3. The checks: what tests code or protects a remote or the public repository stays; what guards documents,
  counts, wording, the list of retired claims and the lab's register goes, one by one. A first batch is gone: the
  retired claims check, the todo number check, the lab register's tests and hook, the footnote, wording and link
  guards on the reference, and the test that counted documents naming the write path. The two hook scripts in `bin/`
  stay until no running session calls them, then go.
- [x] 4. The decisions, the findings, the list of retired claims, the per remote run notes, the lab's register and
  the status page marked as archive where they stand, with one line at the top. They are not moved: thousands of
  links point at them and they go altogether in the clean up.
- [x] 5. The skills that prescribe the old way shortened or removed, and the saved notes pruned to what is still a
  preference.

## After that: the clean up

- [ ] 6. Tests that only restate what a file in the lab holds, and tests that reread a run's journal to prove a box,
  removed. A box is ticked by the person who saw it work, with the run's recording named.
- [ ] 7. The reference pages rewritten to plain current statements, the eight release remotes first.
- [ ] 8. Comments in code and tests that cite a decision or a requirement number reworded to stand on their own.
- [ ] 9. The archive deleted.

## What is kept on purpose

The checks in the code that decide what may be written to which remote, and their tests. The check that keeps
firmware, configurations and serial numbers out of the public repository. The reference as the place for what is known
about a remote and has no code to live in, such as what must never be done to it.
