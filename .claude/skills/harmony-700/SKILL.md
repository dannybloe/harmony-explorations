---
name: harmony-700
description: "Everything needed before working on the Harmony 700: where its facts are (read them first), how a configuration is written to the bench unit step by step, how its firmware is reinstalled or staged, and how a bench test is run. Use before any task on the Harmony 700, before composing, writing or reading a 700 configuration, before any firmware step on it, before writing a bench test for it, and in every agent brief for 700 work."
---

# Working on the Harmony 700

**This skill holds no facts about the remote. It says where they are, and it holds the procedure that
has no other home.** The facts live in the public reference and are not repeated here, because two
copies of a fact are two copies until one of them moves.

The reason this exists is the Harmony 650's: a session once proposed checking that model's clock by
looking at its screen, and the reference already said it shows none. The 700 shows none either.
Nothing was missing; nobody had read it. So the first section below is not optional.

## 1. Read these before anything else

In this order, every time, including in an agent:

1. `reference/remotes/harmony-700/README.md`: the key numbers and the map of its nine topic files. Then
   open the topic file the task touches: `keys.md`, `display.md`, `features.md`, `behaviour.md`,
   `memory.md`, `firmware.md`, `usb.md`, `hardware.md`, `misc.md`.
2. `reference/architectures/harmony-600-650-700/README.md`: what the 700 shares with the 600 and 650,
   architecture 14. In conversation say "the Harmony 700", never the bare architecture number.
3. `reference/how-a-harmony-works.md` when the task touches what the remote does for a person.

**The 700's memory map was written before any 700 was measured**, was corrected against the bench unit
on 9 October 2026, and is folded into the reference's `memory.md`; the unit's own history is
`docs/test-notes/harmony-700.md`.

**When the reference does not answer a question about the remote, ask** before designing around the gap,
and land the answer in the reference afterwards with its source.

**What differs from the 650 and catches a session out**: the 700 runs build 2.8, not 0.2, so no address
read on the 0.2 builds transfers without checking; its first modes are a charging battery, so every mode
number the 650 uses shifts, `reference/remotes/harmony-700/display.md`; and it charges, so it may be on
its adaptor rather than on a computer.

## 2. Writing a configuration to the bench 700

The bench 700 is a permitted write target since 29 September 2026. Writing to it follows "Never write to a
remote" in `CLAUDE.md` and the `writing-a-config` skill; this is the procedure on top of those, the same
as the Harmony 650's in `harmony-650` with the 700's names.

1. **Read the remote's current region into the lab first**, the compare base and the restore point:

       node packages/remote/bin/read-region.ts --label <name> --address 0x30000 --count 0x120000

   which covers the configuration as it has been with room to spare; take more if the file has grown.
2. **Register that read** under a name like `h700_<what>_region`: `IMAGES` in `packages/lab/src/index.ts`
   and in `tests/lab.py`, `PARSEABLE_EXCLUDED` in both, and `H700_DUMPS` in
   `packages/remote/bin/write-config.ts`. Then raise the two counts in `packages/lab/test/parity.test.ts`.

   The sequence is `writeConfiguration` in `packages/remote/src/writeconfig.ts`, on `@freeharmony-sdk/remote/write`
   since `todo/done/todo-sequence.md` 7.3.10, so an application writes through the same function; the script is its bench
   front, and the steps here stay the script's.
3. **Dry run**, which reads only:

       node packages/remote/bin/write-config.ts --config <file> --dump <region name>

4. **Commit**:

       HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
         --config <file> --dump <region name> --commit

   The identity block read off the remote must match the lab's `h700` record, and the writer refuses a
   build other than 2.8, whose cache drop and restart were read,
   `reference/architectures/harmony-600-650-700/firmware.md`.

**Through an adoption record, the route an application takes**, decision 47. No region read is registered
and no `--dump` is named: the record is the compare base and the restore point.

    node packages/remote/bin/adopt-remote.ts --unit h700
    node packages/remote/bin/write-config.ts --document <document.json> --adopted h700
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --document <document.json> --adopted h700 --commit

* The adoption reads the identity and the whole configuration region twice into the lab's `adopted/h700.json`
  and refuses a unit that does not match `units/h700.txt`; an existing record is replaced only with `--force`.
* The write builds the document with our record inside, as `<document>.built.bin`, and compares every block it
  will erase with the record's copy before the first erase. After a written result it keeps the record the sync
  returned in place of the old one, which goes beside it as `.before`. The next sync goes through the new one.
* Give the document a folder of its own under the lab's `work/`, since the built file and the journals land
  beside it, and register that folder.
* **Run the commit with `run_in_background` and watch its output file with a separate monitor.** A write
  started inside a monitor dies with it, and a monitor is stopped when its output runs too fast.
* A rerun after a stop takes the same document; the script builds at the moment of the last run that erased,
  so a dry run in between does not move it.
* **`--fast` runs the checks an application's sync makes**, `SyncRequest.checks`: the remote's identity read in place of
  every block, a whole backup first where it differs, no neighbour read on a model, build and flash part the writer's
  table `eraseShownOn` lists, and one read back, per block. Without it a sync through the record runs the full sequence.

Done so far: adopted and written through its record, then more syncs, a learn and a saved delay cleared over USB on 2.8; the end of `docs/test-notes/harmony-700.md` says what it holds now. After the first write the
remote stopped answering on the cable until it was restarted off the cable, which that section records.

**A delay the remote saved may override the configuration's.** Read the store with `read-settings.ts --product 0xc122`
and clear a saved slot with `write-settings.ts --unit h700 --table 'power on' --key <key>`, read only without `--commit`;
`--commit` needs `HARMONY_ENABLE_WRITES=1` and `HARMONY_SETTINGS_WRITE=1`. The clear ran on the bench 700 on 2.8 and the
store read back as predicted, `docs/test-notes/harmony-700.md`, "A saved delay cleared over USB". The rail is
`assertSettingsWriteAllowed` and names the builds 0.2, 0.4, 0.5 and 2.8, so the 700's 2.5 is refused.

When a write stops part way, rerun it with exactly the same arguments, and do not unplug the remote or
take its batteries out first.

## 3. Firmware: reinstalling and staging

The 700 is the one model both install routes were run on. Read the `recovering-a-remote` skill and the
reference's `firmware.md` first. The script is `packages/usb/bin/reinstall-firmware.ts`, read only without
`--commit`:

    HARMONY_ENABLE_WRITES=1 HARMONY_FIRMWARE_REINSTALL=1 \
      node packages/usb/bin/reinstall-firmware.ts --unit h700 --commit

reinstalls what is staged. Staging Logitech's own unmodified image first adds `--image <file> --backup
<lab read of the staging region>` and `HARMONY_FIRMWARE_STAGE=1`, decision 18; the backup must equal the
remote's region before anything is erased, which is the script's check and not the rail's. Nothing here
writes the processor's flash and nothing modifies firmware.

## 4. Bench tests

The shape, the rules and the Flirc's firmware requirement are the `harmony-650` skill's section 3, and
they apply unchanged. The 700's runs are in `packages/bench/irtests/done/`, those whose names start
`700-`; their recordings are in the lab's `reads/`.

## Where things live

| what | where |
|---|---|
| the public reference | `reference/remotes/harmony-700/` and `reference/architectures/harmony-600-650-700/` |
| the bench unit: its arrival, repair, firmware update, writes and runs | `docs/test-notes/harmony-700.md` |
| the firmware images | `700-2.8-Region_2-code-base0x9000.bin` and the 2.8 package in the lab's `firmware/` |
| the unit record | the lab's `units/h700.txt`, never copied into this repository |
| region reads and compiles | the lab's `reads/`, named in `packages/lab` and `tests/lab.py` with the prefix `h700_` |
| the published pair of a contributor's 700 | `h700_config` and its sibling, `docs/test-notes/corpus.md` and `docs/checksums.md` |

## Related

* `harmony-650`: the sibling's skill, whose bench procedure this one borrows.
* `writing-a-config`: every rail a configuration must respect, before changing any byte.
* `recovering-a-remote`: safe mode, the reinstall and the staging route.
* `probe-remote`: reading the remote read only, and the gate before any experimental packet.
* `myharmony-service`: Logitech's compile, and the software update service.
