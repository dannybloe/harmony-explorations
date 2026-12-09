---
name: harmony-555
description: "Everything needed before working on the Harmony 555: where its facts are (read them first), what it shares with the Harmony 525 and what it does not (an application 3.0 of its own under the 525's version string, a safe mode build that differs between units, a face nobody has drawn, the same platform hazards: an erase bounded only by the flash part, the application one block below the configuration, safe mode destroying the application), how the bench unit was read, and why it stays read only until a decision permits writing it. Use before any task on the Harmony 555 or 550, before plugging the 555 in, before reading or composing a 555 configuration, before any item of todo/todo-harmony-555.md, and in every agent brief for 555 work."
---

# Working on the Harmony 555

**This skill holds no facts about the remote. It says where they are, and it holds the procedure that has no
other home.** The facts live in the public reference and are not repeated here.

**The 555 runs on the Harmony 525's platform and is not a 525.** Its application is a build of its own that names
the 525's version, 3.0; its face has not been drawn and is not taken to be the 525's. **Every rail of the
`harmony-525` skill applies to it**, and every procedure there was established on a 525: none of it is carried to
the 555 without checking the 555's own memory first.

## 1. Read these before anything else

In this order, every time, including in an agent:

1. `reference/remotes/harmony-555/README.md` and the topic file the task touches.
2. The `harmony-525` skill, whole: its three rails are this platform's, above all **safe mode destroys the
   application on the 525 and is never entered as an experiment**, and **an erase is bounded only by the flash
   part**, with the application one 64 KiB block below the configuration.
3. `reference/architectures/harmony-5xx/README.md`, `memory.md` and `firmware.md`.
4. `docs/test-notes/harmony-555.md`: what has been done to the bench unit, in order.
5. `todo/todo-harmony-555.md`: the remote's own work.
6. The `recovering-a-remote` skill before planning any write.

In conversation say "the Harmony 555", never the bare architecture number.

**The architecture question, every step**: a reading of the 525's application holds for the 525; the 555's
application is read on its own, and so is each of its two safe mode builds; whether the 550, skin 41, is the 555's
face is not checked.

## 2. The unit

`h555`, recorded in the lab's `units/`. It enumerates with the Harmony 525's product id and product string, so
which model is on the cable is read off its skin in `bcdDevice` or its version block, and which unit off its
identity.

## 3. Reads

What the unit has taken, all read only:

    node packages/usb/bin/read-identity.ts --product 0xc111 --record h555
    node packages/remote/bin/read-config.ts --label h555-asfound --product 0xc111
    node packages/remote/bin/read-region.ts --label h555-region --address 0x820000 --count 0x50000 --product 0xc111
    node packages/remote/bin/read-region.ts --label h555-application-firmware --address 0x810000 --count 0x10000 --anywhere --product 0xc111
    node packages/remote/bin/read-region.ts --label h555-safemode-firmware --address 0x800000 --count 0x10000 --anywhere --product 0xc111

the region twice, the second as `h555-region-2`, and compared. Keep a long read's whole output in a lab file. The
processor's internal flash and its EEPROM have not been read; the 525's were, by steps that have no library
script, so that is a step of its own and **never an odd count internal read**.

## 4. Writing

**No decision permits writing the 555**, so it is read only. A permission is a decision of its own in
`docs/decisions.md`, never a side effect of other work; after it the order is the 515's: the 525's rails and
addresses checked against the 555's memory, one block of its configuration region written back unchanged, then a
whole configuration once a writer serves this platform.

## Where things live

| what | where |
|---|---|
| the public reference | `reference/remotes/harmony-555/`, `reference/architectures/harmony-5xx/` |
| the bench unit's record | `docs/test-notes/harmony-555.md` |
| the remote's own work | `todo/todo-harmony-555.md` |
| the reads | the lab, named `h555_*` in `packages/lab` and `tests/lab.py`; the configuration also in the lab's `dumps/`, `harmony-555-asfound/` |
| the unit record | the lab's `units/h555.txt`, never copied into this repository |
| what the reads show | `tests/harmony_5xx/test_harmony_555.py` |
| the drawing | none yet; `draw-remote` once photographs or a line drawing exist |

## Related

* `harmony-525`: the platform's rails, the block write and safe mode.
* `harmony-515`: the other 5xx model with an application of its own, read the same way.
* `onboarding-a-remote`: the order the 555 was taken through, and what is still open of it.
* `recovering-a-remote`: safe mode, the bootloader and the EEPROM install byte on this platform.
* `probe-remote`: reading a remote read only, and the gate before any experimental packet.
