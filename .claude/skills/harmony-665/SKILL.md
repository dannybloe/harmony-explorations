---
name: harmony-665
description: "Everything needed before working on the Harmony 665: where its facts are (read them first), what it shares with the Harmony 600, 650 and 700 and what it does not (an application 0.5 no image of has been read, the 700's face with its own model number, a whole flash read that carries the unit's identity), how the bench unit was read, and why nothing is written to it before its application 0.5 is read, though decision 56 permits writing it. Use before any task on the Harmony 665, before plugging the 665 in, before reading or composing a 665 configuration, before any item of todo/todo-harmony-665.md, and in every agent brief for 665 work."
---

# Working on the Harmony 665

**This skill holds no facts about the remote. It says where they are, and it holds the procedure that has no
other home.** The facts live in the public reference and are not repeated here.

**The 665 runs on the platform of the Harmony 600, 650 and 700 and is none of them.** Its application is 0.5, a
build no image here is of, where the 600 and 650 run 0.2 and the 700 2.8; its face is the 700's with its own
model number. **Every rail of `CLAUDE.md`'s "Never write to a remote" applies to it**, and every procedure in the
`harmony-600`, `harmony-650` and `harmony-700` skills was established on those builds: none of it is carried to
the 665 without reading the 665's own build first.

## 1. Read these before anything else

In this order, every time, including in an agent:

1. `reference/remotes/harmony-665/README.md` and the topic file the task touches.
2. `reference/architectures/harmony-600-650-700/README.md`, `memory.md`, `firmware.md` and `usb.md`: the
   platform, and the builds each routine was read in.
3. `docs/test-notes/harmony-665.md`: what has been done to the bench unit, in order.
4. `todo/todo-harmony-665.md`: the remote's own work.
5. `reference/how-a-harmony-works.md` when the task touches what the remote does for a person.
6. The `recovering-a-remote` skill before planning any write.

In conversation say "the Harmony 665", never the bare architecture number. **Whether the 665's screen shows a
clock is not checked**; its clock, like the 600's, 650's and 700's, is checked by reading memory over USB, never by
asking anybody to look at the screen.

**The architecture question, every step**: a reading of the 0.2 builds or the 700's 2.8 holds for those builds;
the 665's 0.5 is read on its own before anything rests on it.

## 2. The unit

`h665`, our own remote, recorded in the lab's `units/`. It enumerates with the product id of the 600, 650 and
700, so which model is on the cable is read off its skin in `bcdDevice` or its version block, and which unit off
its identity. `PROFILES` in `packages/remote/src/read.ts` prints "Harmony 600 or 700" for it.

## 3. Reads

What the unit has taken, all read only:

    node packages/usb/bin/read-identity.ts --product 0xc122 --record h665
    node packages/remote/bin/read-config.ts --label h665-asfound --product 0xc122
    node packages/remote/bin/read-region.ts --label h665-flash --address 0x0 --count 0x200000 --anywhere --product 0xc122

the whole flash twice, the second as `h665-flash-2`, and compared. Keep a long read's whole output in a lab file.
**A whole flash read of a 665 carries the unit's identity** in its first 48 bytes, as a 650's does: never print
those bytes, and compare them in a test without echoing them. The processor's own flash, which holds the 0.5
application, has not been read; it is a step of its own and **never an odd count internal read**.

## 4. Writing

**No decision permits writing the 665**, so it is read only and no rail list names it. A permission is a decision
of its own in `docs/decisions.md`, never a side effect of other work. The configuration writer refuses a commit on
a build whose cache drop and restart nobody has read, so a write also waits on reading those two in the 0.5
build; after that the order every unit has taken: one block of its configuration written back unchanged, then a
whole configuration, and an adoption record only once a write is permitted.

## Where things live

| what | where |
|---|---|
| the public reference | `reference/remotes/harmony-665/`, `reference/architectures/harmony-600-650-700/` |
| the bench unit's record | `docs/test-notes/harmony-665.md`, and the prediction `docs/predictions/harmony-665.md` |
| the remote's own work | `todo/todo-harmony-665.md` |
| the reads | the lab, named `h665_*` in `packages/lab` and `tests/lab.py`; the configuration also in `dumps/danny/harmony-665-asfound/` |
| the unit record | the lab's `units/h665.txt`, never copied into this repository |
| what the reads show | `tests/harmony_600_650_700/test_harmony_665.py` |
| the drawing | `packages/silhouettes/src/models/h665.ts`, the 700's taken by reference, rendered into `reference/silhouettes/h665.svg` |

## Related

* `harmony-600`, `harmony-650`, `harmony-700`: the platform's procedures, on their own builds.
* `onboarding-a-remote`: the order the 665 was taken through, and what is a decision rather than onboarding.
* `recovering-a-remote`: safe mode and the reinstall routes on this platform.
* `probe-remote`: reading a remote read only, and the gate before any experimental packet.
