---
name: harmony-650
description: "Everything needed before working on the Harmony 650: where its facts are (read them first), how a configuration is written to the bench unit step by step, and how a bench test is written and run with the Flirc. Use before any task on the Harmony 650 or a todo/done/todo-compile-650.md item, before composing, writing or reading a 650 configuration, before writing a bench test for it, and in every agent brief for 650 work."
---

# Working on the Harmony 650

**This skill holds no facts about the remote. It says where they are, and it holds the procedure that
has no other home.** The facts live in the public reference and are not repeated here, because two
copies of a fact are two copies until one of them moves.

The reason this exists: on 7 October 2026 a session proposed checking the 650's clock by looking at its
screen. The 650 shows no clock, and the reference said so in its key numbers table. Nothing was
missing; nobody had read it. So the first section below is not optional.

## 1. Read these before anything else

In this order, every time, including in an agent:

1. `reference/remotes/harmony-650/README.md`: the key numbers and the map of its nine topic files; the
   unit on the bench is in `docs/test-notes/harmony-650.md`. Then open the topic file the task
   touches: `keys.md`, `display.md`, `features.md`, `behaviour.md`, `memory.md`, `firmware.md`, `usb.md`, `hardware.md`, `misc.md`.
2. `reference/architectures/harmony-600-650-700/README.md`: what the 650 shares with the 600 and 700,
   architecture 14, including its memory layout. In conversation say "the Harmony 650", never the bare
   architecture number.
3. `todo/done/todo-compile-650.md`: the plan, which item the task is, and the evidence already recorded on it.
4. `reference/how-a-harmony-works.md` when the task touches what the remote does for a person: activities,
   device mode, Help, the device list.

**When the reference does not answer a question about the remote, ask** before designing around
the gap, and land the answer in the reference afterwards with its source.

## 2. Writing a configuration to the bench 650

The 650 is a permitted write target. Writing to it follows "Never write to a remote" in `CLAUDE.md` and
the `writing-a-config` skill; this is the procedure on top of those, in the order it is done.

1. **Read the remote's current region into the lab first.** That read is the compare base the write is
   checked against, and the restore point if it fails:

       node packages/remote/bin/read-region.ts --label <name> --address 0x30000 --count 0x110000

2. **Register that read** under a name like `h650_<what>_base`, in four places: `IMAGES` in
   `packages/lab/src/index.ts` and in `tests/lab.py`, `PARSEABLE_EXCLUDED` in both (a region read is not
   a container), and `H650_DUMPS` in `packages/remote/bin/write-config.ts`. Then raise the two counts
   in `packages/lab/test/parity.test.ts`. The test fails until all four agree.

   The sequence is `writeConfiguration` in `packages/remote/src/writeconfig.ts`, on `@freeharmony-sdk/remote/write`
   since `todo/done/todo-sequence.md` 7.3.10, so an application writes through the same function; the script is its bench
   front, and the steps here stay the script's.
3. **Dry run**, which reads only and prints which blocks would be written:

       node packages/remote/bin/write-config.ts --config <file> --dump <base name>

4. **Commit**:

       HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
         --config <file> --dump <base name> --commit

   The writer stamps the configuration with the moment of writing and saves the stamped file over
   `--config` before it erases anything. `--as-is` writes a file's own stamp, for a Logitech compile
   put back unchanged. Each run appends a journal beside the configuration, `<config>.write-*.log`.
5. **After the restart, the remote shows its ordinary screen**, `reference/remotes/harmony-650/behaviour.md`.
   Its clock is checked by reading memory over USB, never by looking: it has no clock on screen.

**Through an adoption record, the route an application takes**, decision 47. No region read is registered
and no `--dump` is named: the record is the compare base and the restore point.

    node packages/remote/bin/adopt-remote.ts --unit h650
    node packages/remote/bin/write-config.ts --document <document.json> --adopted h650
    HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 node packages/remote/bin/write-config.ts \
      --document <document.json> --adopted h650 --commit

* The adoption reads the identity and the whole configuration region twice into the lab's `adopted/h650.json`
  and refuses a unit that does not match `units/h650.txt`; an existing record is replaced only with `--force`.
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

Done so far: adopted and written through its record, then many more syncs through it; the end of `docs/test-notes/harmony-650.md` says what it holds now, from "Adopted and written through its record" on.

**A delay the remote saved may override the configuration's.** `read-settings.ts` reads the store and
`write-settings.ts --unit h650 --table 'power on' --key <key>` clears a slot, read only without `--commit`; `--commit`
needs `HARMONY_ENABLE_WRITES=1` and `HARMONY_SETTINGS_WRITE=1`. The rail, `assertSettingsWriteAllowed`, names the
650's build 0.4 since its settings path was read; the clear itself has been sent to the 600 on 0.2 and the 700 on 2.8,
the `harmony-600` and `harmony-700` skills.

**When a write stops part way, rerun it with exactly the same arguments.** The rerun recognises the half
written blocks and writes the file the stopped run saved. Do not unplug the remote or take its
batteries out first.

**Three things the bench does that are not faults:**

* The remote drops off USB when it sits idle, and every command then answers "no matching Harmony
  remote attached". Whoever is at the bench wakes or replugs it.
* A read sometimes fails with a chunk out of sequence when the machine is busy, for instance while a
  test suite runs. Wait for the load to finish and run it again.
* A failed read can leave the connection holding stale data, and every read after it fails. A replug
  clears it.

## 3. Writing and running a bench test

A bench test is a JSON file in `packages/bench/irtests/` that the person at the bench performs on the remote while the
infrared monitor at `/ir.html` (`make bench`) records what the Flirc receiver hears. The run is filed in
the lab's `reads/`; when it is done, the test file moves to `irtests/done/`.

The shape: `{ "name", "description", "steps": [{ "instruction", "expect": [...] }] }`. An `expect`
entry names a `device` and either a `command` or a `code` with the `config` it is a number in, and may
give `times` and `pauseMs`. Write what is predicted in `description` before the run, so the run can
prove it wrong.

**Rules for the instructions, each learned at the bench:**

* **An instruction says only which keys to press, in order, and nothing else**: "Long press TV → Volume Up →
  Up". No prediction, no explanation of what a key chooses, no conditional prose: what is expected shows
  on the bench page from `expect`, and why goes in `description` and the predictions document. A
  conditional action is a step of its own. Asked for at the bench on 1 November 2026, after a long press
  buried in a long sentence was missed twice in one run.
* **A long press is written "Long press DVD"** and nothing more: the person holds until the key flashes, the
  moment its held event fires; let go before that, it counts as a short press.
* **Take every screen from the written file itself**, drawn by the bench (`GET /api/screen`) or by
  `make render`, never from memory or from another configuration. The device list exists in several
  copies, each with its own order, and the one the ordinary screen opens is the one to describe.
* **Plain English, as a person holding the remote reads it.** Name a key by what is printed on it or
  by its place beside the screen ("the button beside Plasma, bottom right"), and say what the screen
  should show at each step.
* **Trace the path in the file before asking anyone at the bench to look**: which key opens which page, and what
  that page binds. A step that asks him to check something the file can answer wastes a bench run.
* **The monitor counts frames.** A held or timed power code shows its total number of frames, so "7
  frames" is one press of a code sent seven times.
* **The Flirc must be on firmware 4.10.7 or later**; older firmware drops the Denon's long codes
  without a trace.

## Where things live

| what | where |
|---|---|
| the public reference | `reference/remotes/harmony-650/` and `reference/architectures/harmony-600-650-700/` |
| the bench unit: its reads, writes, account and bench runs | `docs/test-notes/harmony-650.md`, with the account in `docs/test-notes/accounts.md` |
| the plan | `todo/done/todo-compile-650.md` |
| the drawing | `packages/silhouettes/src/models/h650.ts`, rendered into `reference/silhouettes/h650.svg` |
| the unit record | the lab's `units/h650.txt`, never copied into this repository |
| region reads and compiles | the lab's `reads/`, named in `packages/lab` and `tests/lab.py` with the prefix `h650_` |
| bench tests | `packages/bench/irtests/`, done ones in `irtests/done/` with names starting `650-` |

## Related

* `writing-a-config`: every rail a configuration must respect, before changing any byte.
* `probe-remote`: reading the remote read only, and the gate before any experimental packet.
* `recovering-a-remote`: what to do if a write leaves the remote unable to start.
* `myharmony-service`: Logitech's compile, when a step needs a configuration from their service.
