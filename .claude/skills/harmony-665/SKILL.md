---
name: harmony-665
description: "Everything needed before working on the Harmony 665: where its facts are (read them first), what it shares with the Harmony 600, 650 and 700 and what it does not (an application 0.5 of its own, read out of its processor's flash and closest to the 650's 0.4, the 700's face with its own model number, a whole flash read and its processor's second page that carry the unit's identity), how the bench unit was read, and what the configuration writer needs before its first write to it. Use before any task on the Harmony 665, before plugging the 665 in, before reading or composing a 665 configuration, before any item of todo/todo-harmony-665.md, and in every agent brief for 665 work."
---

# Working on the Harmony 665

**This skill holds no facts about the remote. It says where they are, and it holds the procedure that has no
other home.** The facts live in the public reference and are not repeated here.

**The 665 runs on the platform of the Harmony 600, 650 and 700 and is none of them.** Its application is 0.5, read
off the unit into the lab, where the 600 and 650 run 0.2 and the 700 2.8; its face is the 700's with its own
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
the 665's 0.5 is read on its own before anything rests on it. Its image is `h665_code` in the lab, loaded at
`0x9000` like the others; it is closest to the 650's 0.4 package, and an address of 0.4's is a lead there, never a
reading.

## 2. The unit

`h665`, our own remote, recorded in the lab's `units/`. It enumerates with the product id of the 600, 650 and
700, so which model is on the cable is read off its skin in `bcdDevice` or its version block, and which unit off
its identity. `PROFILES` in `packages/remote/src/read.ts` prints "Harmony 600, 650, 665 or 700" for it, the product
id's four models.

## 3. Reads

What the unit has taken, all read only:

    node packages/usb/bin/read-identity.ts --product 0xc122 --record h665
    node packages/remote/bin/read-config.ts --label h665-asfound --product 0xc122
    node packages/remote/bin/read-region.ts --label h665-flash --address 0x0 --count 0x200000 --anywhere --product 0xc122

the whole flash twice, the second as `h665-flash-2`, and compared. Keep a long read's whole output in a lab file.
**A whole flash read of a 665 carries the unit's identity** in its first 48 bytes, as a 650's does: never print
those bytes, and compare them in a test without echoing them. **The processor's own flash** was read the same way,
both pages twice through `read-region.ts --anywhere` at `0xfe0000` and `0xff0000`, `0x10000` each, and the
application cut out of them, `h665_code`; **page `0xFF` carries the identity block** at `+0xF400`, so it is handled
as the whole flash read is. Never an odd count internal read.

## 4. Writing

**Decision 56 permits writing the bench 665.** Its 0.5 build's cache drop and restart are read, and our record may go
into a 665 configuration. **The configuration writer names it**: `CONFIG_WRITE_MODELS` holds the Harmony 665 on 0.5 and
`CONFIG_WRITE_UNITS` the unit as `h665`, and `write-config.ts` and `rehearse-block.ts` take the label, each checking the
identity block read off the remote against the lab's `units/h665.txt`. **It is one of `ADOPTABLE_MODELS` and
`ADOPTED_CONFIG_WRITE_MODELS`**, the adoption door of decision 47, on 0.5, since the unit was adopted and written
through its record.

The compare base is its configuration region, read twice from `0x030000` and registered as `h665_config_region`:

    node packages/remote/bin/read-region.ts --label h665-config-region --address 0x30000 --count 0x1d0000 --product 0xc122

What it has taken, in order, `docs/test-notes/harmony-665.md`: one block written back unchanged,

    node packages/usb/bin/rehearse-block.ts --dump h665_config_region --block 0x030000
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/usb/bin/rehearse-block.ts \
      --dump h665_config_region --block 0x030000 --commit

then the test setup of ours, the reference `h665-test`, synced as an application does, a dry run first, from a folder
of its own under the lab's `work/`, since the built file and the journals land beside the document:

    node packages/remote/bin/write-config.ts --document ../lab/work/h665-sync/h665-test.json --dump h665_config_region
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --document ../lab/work/h665-sync/h665-test.json --dump h665_config_region --commit

Run the commit with `run_in_background` and watch its output with a separate monitor. After the restart the remote
leaves the bus and comes back on its own. **The compare base is the region before the test setup**: the remote no
longer matches it, so a later write goes through the adoption record, the lab's `adopted/h665.json`, which each sync
moves on to what it wrote:

    node packages/remote/bin/write-config.ts --document <document.json> --adopted h665
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --document <document.json> --adopted h665 --commit

with the document in a folder of its own under the lab's `work/`, as `work/adoption-665/` is.
`--fast` after `--adopted` runs the checks an application's sync makes, `SyncRequest.checks`: the remote's identity
read in place of every block, a whole backup first where it differs, no neighbour read on 0.5 with flash part `15:1C`, which the
writer's table `eraseShownOn` lists, and one read back, per block. Without it the full sequence runs.

**Where the unit stands now.** Through the record it took the test setup, the empty configuration and the combined
bench document; then its own configuration as found was put back around the record, against the region read under the
combined document, `h665_combined_on`:

    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --config ../lab/work/adoption-665/h665-asfound-restore.bin --as-is --dump h665_combined_on --commit

So the unit held its own configuration again, the whole region from `0x030000` equal to `h665_config_region`, and the
adoption record was stale until the unit was adopted again, `adopt-remote.ts --unit h665 --force`, which the script
needs since it keeps an existing record otherwise. That was done, and the unit has since taken more documents through
its record: activity keys a person chose, a learned code, and a tuned test setup synced with `--fast`. **It now holds
the tuned test setup, and the record is the one the last sync returned**, the end of `docs/test-notes/harmony-665.md`. Its
keys were pressed for their column, `watch-columns.ts`, the 600's census button for button; which variable of 0.5
holds a pressed key is not established, since a remote on the cable runs no keypad handler.

**A delay the remote saved may override the configuration's.** `write-settings.ts --unit h665 --table 'power on' --key <key>`
clears a slot, read only without `--commit`; `--commit` needs `HARMONY_ENABLE_WRITES=1` and `HARMONY_SETTINGS_WRITE=1`.
The rail names the 665's build 0.5, and the clear has not been sent to this unit; it ran on the 600 and the 700, the
`harmony-600` and `harmony-700` skills.

A bench test is a file in `packages/bench/irtests/` run on the infrared monitor, as the `harmony-650` skill's section 3
gives it, named `665-`. **Take the order of an expectation from the remote, not from another model's prediction**: on
the 665 an activity's inputs went out before the power off of a device it leaves, and the monitor names neither the
Denon's power codes nor the Sony's Function.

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
