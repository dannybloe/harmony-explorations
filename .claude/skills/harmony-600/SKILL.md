---
name: harmony-600
description: "Everything needed before working on the Harmony 600: where its facts are (read them first), how a configuration is written to the bench unit step by step, how a delay the remote saved is read and cleared, and how a bench test is run. Use before any task on the Harmony 600, before composing, writing or reading a 600 configuration, before touching its settings store, before writing a bench test for it, and in every agent brief for 600 work."
---

# Working on the Harmony 600

**This skill holds no facts about the remote. It says where they are, and it holds the procedure that
has no other home.** The facts live in the public reference and are not repeated here, because two
copies of a fact are two copies until one of them moves.

## 1. Read these before anything else

In this order, every time, including in an agent:

1. `reference/remotes/harmony-600/README.md`: the key numbers and the map of its nine topic files. Then
   open the topic file the task touches: `keys.md`, `display.md`, `features.md`, `behaviour.md`,
   `memory.md`, `firmware.md`, `usb.md`, `hardware.md`, `misc.md`.
2. `reference/architectures/harmony-600-650-700/README.md`: what the 600 shares with the 650 and 700,
   architecture 14, including its memory layout. In conversation say "the Harmony 600", never the bare
   architecture number.
3. `reference/remotes/harmony-600/memory.md`: the 600's measured map row by row, beside the
   architecture's `memory.md`, which holds the 0.2 build's data memory.
4. `reference/how-a-harmony-works.md` when the task touches what the remote does for a person: activities,
   device mode, Help, the device list.

**When the reference does not answer a question about the remote, ask** before designing around the gap,
and land the answer in the reference afterwards.

**What catches a session out on the 600**, in the reference: Logitech's manual calls its screen monochrome and
Logitech drew its pictures in grey, while the panel shows colour and the SDK draws it as the 650. And, like the 650, 665 and 700, it **keeps delays saved on the
remote** that override the configuration's at every start, so a delay changed in the file can do
nothing: the settings store belongs to the whole family, `reference/architectures/harmony-600-650-700/compiler.md`.
Read `features.md` and `memory.md` on the settings store before any delay work.

## 2. Writing a configuration to the bench 600

The bench 600 is a permitted write target. Writing to it follows the write rails in `packages/usb/src/rails.ts`
and the `writing-a-config` skill; this is the procedure on top of those, the same as the Harmony 650's in
`harmony-650` with the 600's names.

1. **Read the remote's current region into the lab first**, the compare base and the restore point:

       node packages/remote/bin/read-region.ts --label <name> --address 0x30000 --count 0x1d0000

2. **Register that read** under a name like `h600_<what>_region`: `IMAGES` in `packages/lab/src/index.ts`
   and in `tests/lab.py`, `PARSEABLE_EXCLUDED` in both, and `H600_DUMPS` in
   `packages/remote/bin/write-config.ts`. Then raise the two counts in `packages/lab/test/parity.test.ts`.

   The sequence is `writeConfiguration` in `packages/remote/src/writeconfig.ts`, on `@freeharmony-sdk/remote/write`,
   so an application writes through the same function; the script is its bench front, and the steps here stay the
   script's.
3. **Dry run**, which reads only:

       node packages/remote/bin/write-config.ts --config <file> --dump <region name>

4. **Commit**:

       HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
         --config <file> --dump <region name> --commit

   The dump names which unit is expected and the identity block read off the remote must match the
   lab's `h600` record; the 650 enumerates identically and is refused by that check. The writer refuses
   a firmware build other than 0.2, whose cache drop and restart were read.
5. **A change to a delay may not be heard** if the remote holds a saved value for that device. Read the
   store first:

       node packages/usb/bin/read-settings.ts --unit h600

   which prints every saved delay per device key, whether the checksum is checked at start and the store's room,
   through `readSavedSettings`, the read an application makes; `--unit` holds it to the unit's identity. Clear a saved
   slot, read only without `--commit`:

       HARMONY_ENABLE_WRITES=1 HARMONY_SETTINGS_WRITE=1 \
         node packages/usb/bin/write-settings.ts --unit h600 --table 'power on' --key <key> --commit

   Every saved slot at once is `clear-saved-delays.ts --unit h600`, or `--adopted h600` through the adoption record,
   the route an application takes, `clearSavedDelays`; the same flags.

   This has been sent to the 600 on its build 0.2, the 650 on 0.4, the 665 on 0.5 and the 700 on 2.8, and the rail names builds 0.2, 0.4, 0.5 and 2.8 (`SETTINGS_WRITE_READ_ON`). The store's layout
   is `reference/architectures/harmony-600-650-700/memory.md`.

**Through an adoption record, the route an application takes.** No region read is registered
and no `--dump` is named: the record is the compare base and the restore point.

    node packages/remote/bin/adopt-remote.ts --unit h600
    node packages/remote/bin/write-config.ts --document <document.json> --adopted h600
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --document <document.json> --adopted h600 --commit

* The adoption reads the identity and the whole configuration region twice into the lab's `adopted/h600.json`
  and refuses a unit that does not match `units/h600.txt`; an existing record is replaced only with `--force`.
* The write builds the document with our record inside, as `<document>.built.bin`, and compares every block it
  will erase with the record's copy before the first erase. After a written result it keeps the record the sync
  returned in place of the old one, which goes beside it as `.before`. The next sync goes through the new one.
* Give the document a folder of its own under the lab's `work/`, since the built file and the journals land
  beside it.
* **Run the commit with `run_in_background` and watch its output file with a separate monitor.** A write
  started inside a monitor dies with it, and a monitor is stopped when its output runs too fast.
* A rerun after a stop takes the same document; the script builds at the moment of the last run that erased,
  so a dry run in between does not move it.
* **`--fast` runs the checks an application's sync makes**, `SyncRequest.checks`: the remote's identity read in place of
  every block, a whole backup first where it differs, no neighbour read on a model, build and flash part the writer's
  table `eraseShownOn` lists, and one read back, per block. Without it a sync through the record runs the full sequence.

What the unit holds now: the lab's `adopted/h600.json` is the copy of what was last written through it, and a
read of the remote is what says what it holds. **The unit reports skin 71**, the Harmony 600, while Logitech's compiles for it state 73, so a document for it says skin 71.

When a write stops part way, rerun it with exactly the same arguments, and do not unplug the remote or
take its batteries out first. The 650 skill's notes on idle disconnects and out of sequence reads apply
to this architecture as a whole.

**The 600 has no clock on its screen.** A clock is checked by reading memory over USB, never by looking:
on the cable the 600's state variables are live, clock included, and where they sit on build 0.2 is
`reference/remotes/harmony-600/memory.md`, "Data memory". An older reading that a connected 600 had not
loaded its configuration measured another kind of variable and is not a reason to distrust such a read.

## 3. Bench tests

The shape, the rules and the Flirc's firmware requirement are the `harmony-650` skill's section 3, and
they apply unchanged. The 600's runs are in `packages/bench/irtests/done/`, those whose names start
`600-`; their recordings are in the lab's `reads/`.

## Where things live

| what | where |
|---|---|
| the public reference | `reference/remotes/harmony-600/` and `reference/architectures/harmony-600-650-700/` |
| the measured map | `reference/remotes/harmony-600/memory.md` |
| the firmware image to read | `600-0.2-code-base0x9000-COMPLETE.bin` in the lab's `firmware/derived/` |
| the unit record | the lab's `units/h600.txt`, never copied into this repository |
| region reads and compiles | the lab's `reads/`, named in `packages/lab` and `tests/lab.py` with the prefix `h600_` |
| the button map's calibration | the lab's configuration `calibration_h600`, compiled through the calibration account; the scan codes are `packages/silhouettes/src/models/h600.ts` |
| notes of earlier runs, for looking up | `archive/test-notes/harmony-600.md` |

## Related

* `harmony-650`: the sibling's skill, whose bench procedure this one borrows.
* `writing-a-config`: every rail a configuration must respect, before changing any byte.
* `probe-remote`: reading the remote read only, and the gate before any experimental packet.
* `recovering-a-remote`: what to do if a write leaves the remote unable to start.
* `myharmony-service`: Logitech's compile, when a step needs a configuration from their service.
