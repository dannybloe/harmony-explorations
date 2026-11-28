---
name: harmony-880
description: "Everything needed before working on the Harmony 880: where its facts are (read them first), what it shares with the Harmony 885 and what it does not (the 885's application 4.4 with its own skin, and a bootloader build of its own), the bench unit, the reads that were taken and how, the key page and Glow, and where writing stands (permitted by decision 59, no write path names the unit, nothing written). Use before any task on the Harmony 880, before plugging the 880 in, before reading, writing or composing an 880 configuration, before any item of todo/todo-harmony-880.md, and in every agent brief for 880 work."
---

# Working on the Harmony 880

**This skill holds no facts about the remote. It says where they are, and it holds the procedure that has no
other home.** The facts live in the public reference and are not repeated here, because two copies of a fact are
two copies until one of them moves.

**The 880 runs the Harmony 885's application and is not an 885 below it.** Its application is the 885's build 4.4
with the skin bytes set to 15, so every reading of the 885's application holds for it; its bootloader is a build
of its own, the one in the contributed 880 images, so a reading of the 885's bootloader does not. Every rail of the
`harmony-885` skill applies to the 880 unchanged, and **every procedure there was established on 885 units**: a
step that passes through the bootloader, the restart and the staged install above all, is checked against the
880's own bootloader before it is carried over.

## 1. Read these before anything else

In this order, every time, including in an agent:

1. `reference/remotes/harmony-880/README.md` and the topic file the task touches; for keys `keys.md`, for the
   flash `memory.md` and `firmware.md`.
2. The `harmony-885` skill, all of it: the platform's read hazards, the write end, the backup a write needs and the
   cable. Its write procedure, section 4, names the 885 units and is not this unit's until section 4 below is done.
3. `reference/architectures/harmony-880-885/README.md`, `memory.md`, `firmware.md` and `usb.md`, whose "How a write
   ends" is the write sequence.
4. `docs/test-notes/harmony-880.md`: what has been done to the bench unit, in order.
5. `todo/todo-harmony-880.md`: the remote's own work.
6. The `recovering-a-remote` skill's section "The Harmony 880 and 885" **before planning any write**, and before
   anything that touches the bootloader, the staged install or the identity block.

In conversation say "the Harmony 880", or "the Harmony 880 and 885" for the platform, never the bare architecture
number.

**The architecture question, every step**: a reading of the application holds for the 880 and the 885; a reading
of a bootloader holds for the build it was read in, and the 880 and the 885 carry two; what was measured on the 885
units holds for the 880 once an 880 confirms it, and its keys, its version block and its flash have.

## 2. The unit

`h880`, recorded in the lab's `units/h880.txt` on first contact. **It reports the product id the 885s and 785s
report**, `0xC110`, so which remote is on the cable is read off its identity block against that record, never
assumed from the skin, the port or a sticker. With an 885 or a 785 also on the desk, compare the block with their
records before recording or trusting anything.

## 3. Reads

The reads the unit took on first contact, all safe on this platform:

    node packages/usb/bin/read-identity.ts --product 0xc110 --record h880
    node packages/remote/bin/read-config.ts --label h880-asfound --product 0xc110
    node packages/remote/bin/read-region.ts --label h880-flash --address 0x000000 --count 0x1FE000 --anywhere --product 0xc110

the last twice, the second with `--label h880-flash-2`, and the two compared; the whole output of each kept in the
lab's `reads/`. Both finished with no window retried. A read that fails after its retries is reported, not rerun
blind.

**The keys** were read with the key page, `reference/key-reader/`, built by `make key-reader`: every key asked by
name, and Glow pressed only in the free pressing before them, since on a bench 885 Glow while the page polled
turned the screen off and dropped the connection. The confirming pass was not run. The log is the lab's
`h880_keys_keypage`, and the drawing carries what it measured.

## 4. Writing

**The unit may be written, decision 59, and no write path names it yet; nothing has been written.** The order is
the 885s', each step its own item in `todo/todo-harmony-880.md`:

1. The whole flash in the lab twice and identical. Done: `h880_flash` and `h880_flash_2`.
2. The 880's bootloader read where the 885's write end passes through it: the restart's start up, the staged
   install status and its refusal of an erase or a write below `0x010000`. The application's half of the write end
   is the 885's build and is read.
3. The unit in the block rehearsal's list, which is a change to the rails and its own commit, then one block of
   remains written back unchanged. Choose a block with no live configuration either side: the configuration ends
   at `0x08CC3A`, and the test notes say what lies after it.
4. Then a whole configuration through `write-config.ts`, the unit's own restamped first.

**Never** send the unlock, `WRITE_MISC` selector 7 or selector `0x0A`, and never set the install status: the
`harmony-885` skill says why, and nothing here makes those safer on an 880.

## Where things live

| what | where |
|---|---|
| the public reference | `reference/remotes/harmony-880/`, `reference/architectures/harmony-880-885/` |
| the bench unit's record | `docs/test-notes/harmony-880.md` |
| the remote's own work | `todo/todo-harmony-880.md` |
| the drawing | `packages/silhouettes/src/models/h880.ts`, rendered into `reference/silhouettes/h880.svg` |
| the reads | the lab, named `h880_*` in `packages/lab` and `tests/lab.py` |
| the unit record | the lab's `units/h880.txt`, never copied into this repository |
| what the reads show | `tests/harmony_880_885/test_harmony_880.py` and `test_harmony_880_pressed_keys.py` |
| the decision | `docs/decisions.md` decision 59 |

## Related

* `harmony-885`: the platform's rails, reads, write end and recovery.
* `recovering-a-remote`: the bootloader and the staged install on this platform.
* `writing-a-config`: every rail a configuration must respect.
* `probe-remote`: reading a remote read only, and the gate before any experimental packet.
* `draw-remote`: the 880's drawing.
* `trace-section`: reading the 880's bootloader.
