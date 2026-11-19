---
name: onboarding-a-remote
description: "Everything that has to happen when a remote joins the bench, in order, from the first enumeration to the last document: the prediction committed before the read, enumeration without opening, the identity recorded, the reads per family (classic, file based, Touch like, hub like) with their exact commands, every lab read filed and registered, the test notes, the tests that pin the reads, the public reference pages, the code tables, the drawing a person has to supply, the per remote skill and checklist, and what is a decision and not part of onboarding (a write permission and the adoption that follows it, joining the bench models, CLAUDE.md). Use when a new remote or a new unit of a known model arrives, before plugging it in for the first time, and in every agent brief for onboarding work."
---

# Onboarding a remote

**What this is.** The order every remote has been taken through when it joined the bench, derived from how the
Harmony 300 and 350, the 885s, the 785s, the 515, the Elite and Hub and the 555 were added, with the step each one
taught. A step names the remotes it was established on; on any other family it is a starting point to check, not a
procedure to trust.

**Onboarding is read only from start to finish.** Nothing is written, erased or reset, safe mode and the bootloader
are never entered, and no packet is sent to learn a format: the `probe-remote` skill's gate holds throughout. A
write permission is a decision of its own, taken afterwards, step 12.

Load first: `probe-remote` (the rails and what works on this machine), the skill of the platform the model runs on
(`harmony-525` for the 5xx, `harmony-885` for the 880 family, `harmony-300-350`, `harmony-touch`), and
`architecture` before any code change. In conversation name the model with every architecture number.

## 1. The prediction, committed before the read

Enumeration first, since it sends the remote nothing; then write what the reads will show, field by field, and
**commit it before anything opens the device**. A prediction written afterwards refutes nothing.

* A file of its own, `docs/predictions/harmony-<model>.md`, with "What was already seen" for the enumeration, the
  predictions, and an "Outcomes" section added beside them later (785, Elite, Hub, 300, 350).
* Or a "Prediction" section in the unit's test notes, step 6 (555).

## 2. Enumeration, without opening

```sh
ioreg -rc IOUSBHostDevice -w0 | grep -E '"(idVendor|idProduct|bcdDevice|USB Product Name)"'
node packages/usb/bin/list-remotes.ts
```

`ioreg` prints `bcdDevice` in decimal. Never `system_profiler`, which prints nothing here and exits 0. The product
id names the family, the skin in `bcdDevice` the model: several models share an id (`0xC111` the 5xx, `0xC110` the
880, 885 and 785, `0xC122` the 600, 650 and 700, `0xC12B` the Touch and the Elite). All remotes.

## 3. The identity, recorded into the lab

The unit record is what every write rail and the adoption of step 12 compare against, so it is taken on first
contact. It lives only in the
lab's `units/<label>.txt`; **its value is never copied into the repository**, a test, a commit or a reply.

| family | command | established on |
|---|---|---|
| classic command protocol (Harmony One, 600/650/700, 5xx, 880/885/785) | `node packages/usb/bin/read-identity.ts --product <id> --record <label>` | One, 600, 650, 700, 525, 515, 555, 885s, 785s |
| file based (Harmony 300, 350) | `node packages/usb/bin/read-file-identity.ts --product 0xc124 --record <label>` | 300, 350 |
| Touch like (Touch, Elite remote) | `node packages/usb/bin/read-file-identity.ts --product 0xc12b --record <label>`, a digest of the serial since `/sys/guid` is refused | Touch, Elite |
| hub like | `node packages/usb/bin/read-file-identity.ts --product 0xc129 --record <label>`, from the serial | Hub |

Labels are `h<model>` or `h<model>_a` and `_b`. **`--record` files whatever answers under the label given**, so with
two units of one model compare against the other unit's record first (785s, 885s).

## 4. The reads

Keep a long read's whole output in a lab file beside it, `reads/<date>-<label>.log`: a read that failed after its
retries once lost its error to a filtered terminal (785). A read that fails is reported, never rerun blind.

**Classic command protocol** (`packages/remote/bin/`):

```sh
node packages/remote/bin/read-config.ts --label h<model>-asfound --product <id>
node packages/remote/bin/read-region.ts --label h<model>-region   --address <base> --count <len> --product <id>
node packages/remote/bin/read-region.ts --label h<model>-region-2 --address <base> --count <len> --product <id>
cmp <first> <second>
```

| platform | region, read twice | firmware, with `--anywhere` | established on |
|---|---|---|---|
| 5xx, `0xc111` | `0x820000`, `0x50000` | application `0x810000` and safe mode `0x800000`, `0x10000` each | 525, 515, 555 |
| 880/885/785, `0xc110` | the whole flash, `0x000000`, `0x1FE000`, `--anywhere` | inside the whole flash | 885s, 785s |

Then check that the region begins with the configuration byte for byte and what lies after it, and **compare every
firmware image with every image the lab holds of that model and its siblings**, contributed ones included, before
calling a build new: the 555's application looked like a build nobody had until it was set beside the image a
contributor had posted. Never an odd count internal read; the processor's own flash and EEPROM have no library
script and are a step of their own.

**File based**: `node packages/usb/bin/read-file.ts --file /cfg/usercfg --product 0xc124`, four bytes short of a
container, so the family's end marker is appended before a parser sees it; the firmware it serves as files, read
twice (300, 350). **Touch like**: no configuration file exists; the request channel's two reads,
`touch-request.ts --request provisioning|confighash --unit <label>`, need the unit on the rail's skin list and the
request flags, which is a rail change and a decision (Elite, decision 36). **Hub like**: the identity only; its
channel stays closed until its engine is read in its own image (Hub).

## 5. Filing and registering every read

* **The as found configuration** goes to `dumps/danny/harmony-<model>-<source>/` as `h<model>-<source>-asfound-config.bin`
  with the reader's JSON and a `META.md` in the shape of `harmony-515-onyiaic/`: provenance, permission, the device
  as read, what is in the folder and what else was read off the unit (515, 525 friend, 300, 350, 555).
* **Every read the tests use is named** in `packages/lab/src/index.ts` and `tests/lab.py`, the same key and the same
  comment in both, `h<model>_*`; a contributed image it is compared with gets a name too (`h515_contributed_*`).
  A bench read that holds a configuration goes on both exclusion lists, since a bench configuration joins no corpus
  wide total until a decision brings it in; then the counts in `packages/lab/test/parity.test.ts`.
* **A new lab directory gets a row** in `docs/lab-register.md`, which moves the count of named paths in
  `tests/project/test_toolchain.py`; `make lab-check PATH_ARG=<path>` shows what is already there.
* **`docs/test-notes/corpus.md`**: a sentence in the architecture's row saying what was read and that it sits outside
  the corpus wide totals.

## 6. The test notes

`docs/test-notes/harmony-<model>.md`, our unit only: "The unit" (where it came from, whether it may be written),
the prediction if it lives there, then one section per session with a table of what was read and the outcome, and
the lab names. Then the documents that list the bench, each moved with the new remote (515, 785, 555):

* **`docs/test-notes/README.md`**: the list entry, the unit row and the unit count with its history.
* **The root `README.md`**: the sentence naming the bench remotes, and the paragraph saying what can be done with
  each; a model on a sibling's platform says what it shares and what is its own.
* **`docs/status.md`**: the places that count bench models.

## 7. The tests that pin the reads

`tests/<platform folder>/test_harmony_<model>.py`, in the shape of `tests/harmony_5xx/test_harmony_515.py`: the
measured descriptor and version block as constants, then the readers (`gspm.parse`, `usbdesc.summary`) run over the
lab reads with `lab.require`, the calibration on a sibling, and the header holding the argument, the negative
results and what it does not settle. `proves(...)` only for a model in `BENCH_MODELS`. A new file moves the test
file counts in `tests/project/test_toolchain.py`. No identity value, no bytes beyond what a reference page may
quote.

## 8. The public reference

**Nothing about our bench goes here**: no unit, label, read, session, date of a read or person.

1. `reference/remotes/harmony-<model>/`, the ten files `MODEL_FILES` names (README, keys, display, features,
   behaviour, hardware, memory, firmware, usb, misc), **all ten made at onboarding, however little is measured**,
   copied in shape from a sibling, every fact with a footnote in `reference/README.md`'s convention:
   `[^t-harmony-<model>]: Measured on a unit. [The test](...)`, `-c` for "Measured in configurations.",
   `[^x-<name>]` for a third party, `[^unchecked]: Not checked.` The placeholders are part of the page:
   * **The generated blocks**, copied as empty marker pairs and filled by step 2's generator, never by hand:
     `<!-- generated:skins -->` in the README, `keys` in keys.md, `display` in display.md, `capabilities` in
     features.md and `usb-identity` in usb.md, each closed by `<!-- /generated -->`. Without a
     drawing the keys and display blocks say none exists, and the hand written text above them says so too.
   * **A "Not checked" section** at the end of every topic page (not the README), listing what is open for this model, each line with
     `[^unchecked]`: the face and keys, the scan codes, the screen, what a sibling's page states that this model
     was never measured for. A sibling's fact is never carried over as this model's.
2. Its row in `REMOTES`, `packages/silhouettes/bin/remotes.ts`: folder, skins, architecture, and `drawing` only once
   one exists. Then `make remote-reference-write` and `make remote-reference`.
3. `mkdocs.yml` nav, beside its siblings.
4. The hand written parts that summarise models: `reference/remotes/README.md` (the skins confirmed by a remote),
   the architecture folder's model table and the pages where the model differs (`usb.md`, `firmware.md`),
   `reference/architectures/README.md`, and `reference/config-format/header-records.md` when a record was
   measured. That is the `finding` skill's sweep.
5. `python3 tools/reference_guards.py`.

Established on the 515 and 785 at onboarding, the 300, 350 and Touch earlier; the Elite and Hub have none yet.

## 9. The code tables, and what needs a person

* The skin in `MODELS_BY_SKIN`, `packages/base/src/models.ts`; a model it lacks goes in the registry's
  `MODELS_OUTSIDE_THE_TABLE`. The band's names, `.claude/skills/harmony-remote/hooks/register.tsx`.
* **The drawing needs a person**: the `draw-remote` skill, from a line drawing in Logitech's manual or from
  photographs of the face taken straight on with a ruler beside it, and its step 8 preview is a person's check.
  Until then the model has no `drawing` and its keys and display blocks say none exists. Scan codes are measured
  with the key page at the bench, a person pressing every key.

## 10. The per remote skill

`.claude/skills/harmony-<model>/SKILL.md` in the shape of `harmony-515` and `harmony-785`: it holds no facts, says
what to read first, the unit, the reads that were taken with their commands, where writing stands, and where
things live. One per bench model. Once writing is permitted, the write procedure goes in it too, the route through an
adoption record included, as in `harmony-650`.

## 11. The checklist

`todo/todo-harmony-<model>.md`. **The list in it is generated** by `make requirements-write` from the model's row
in `BENCH_MODELS` and its statuses in `packages/base/src/requirements.ts`, with the requirements documents, the
proofs and a line in `todo.md` chapter 1. **Joining `BENCH_MODELS` is a decision**, as it was for the 785, the 515
and the Elite and Hub (decisions 34, 35, 40). Until it is taken the file holds the empty marker pair and "The
remote's own work" written by hand, which the generator keeps.

## 12. What is a decision and not onboarding

* **A write permission**, its own entry in `docs/decisions.md`, then the unit in a rail's list, one block written
  back unchanged and only then a real write. Never part of onboarding.
* **Adoption**, the door through which an application writes a user's own remote, decision 47. It reads only,
  `node packages/remote/bin/adopt-remote.ts --unit <label>`, the identity checked against step 3's record and the
  whole configuration region read twice into the lab's `adopted/<label>.json`, but its only purpose is a write, so
  it follows the write permission and never comes before it. It applies to a model `adoptionAnswer` says the
  libraries write (the Harmony One, 600, 650 and 700); the 300 and 350 are adopted by `adoptFileBasedRemote` with
  no bench script, and the Touch through a sync that changes nothing. A write through the record is in the model's
  skill; the spare Harmony One and the 650 have been through it (`docs/test-notes/`).
* **Joining the corpus wide totals**, `BENCH_MODELS`, and opening a request channel.
* **`CLAUDE.md`**: its architecture table and the bench table under "Never write to a remote" are edited by the
  coordinating session only. An onboarding session proposes the lines and does not touch the file.

## 13. Finishing

```sh
make prose facts remote-reference requirements ts-typecheck
NO_COLOR=1 python3 -m unittest discover -s tests/project -t .
NO_COLOR=1 python3 -m unittest tests.<platform folder>.test_harmony_<model>
python3 tools/reference_guards.py
```

Run the tests bare, without a pipe; from a worktree, set `HARMONY_LAB` to the lab, which is found by itself only
beside the main checkout. The `finding` skill's two reviewers read the diff before the commit when the
reads changed a fact in the reference. The commit says what the unit showed, not which files moved.
