/**
 * The screen's lights, the tilt sensor and the Remote Assistant, on the bench Harmony 600 on application 0.2 and Harmony
 * 700 on 2.8: what the session's own files hold of the four configurations each unit was given, R49.
 *
 * **What the settings are, for a person holding the remote.** MyHarmony offers these models three remote settings. The
 * glow time is how long the screen stays lit after the last key. The tilt sensor wakes a remote whose screen is dark
 * when it is picked up. The Remote Assistant is a screen the remote shows after an activity starts and after All Off,
 * whose lower left key, Turn off Assistant, stops it until the remote starts afresh. A configuration of ours states all
 * three in its document's `settings`, and the family's wiring builds them: with the tilt sensor on, the flag instruction
 * `3F F101` in three lists and event `0x17` bound in base slot 9's entry 2 to `[call everyKey, 3F F101]`; with it off,
 * neither; the glow time as the lower index of the screen light pair, `screenLightTimer`; and the Assistant on one
 * variable, `packages/config/src/families/harmony-600-650-700/assistant.ts`.
 *
 * **What was run.** Four documents in the lab's `work/chapter9-bench/`, each made from the unit's tuned test setup with
 * only `settings` changed: per model, A with the Remote Assistant on and the tilt sensor off, and B, the same with the
 * tilt sensor on; the glow time 20 on the 600 as before and 40 on the 700. Each was synced through the unit's adoption
 * record with `--fast`, A then B, the 600's A with `--when-differs write` since the unit held a file its record did not
 * know; each build written is kept beside its document as `.built.bin`, and the dry run's and the commit's journals
 * beside that. Between the syncs the bench tests `irtests/done/600-tilt-off.json`, `600-assistant-variable.json`,
 * `600-tilt-on.json`, `700-tilt-off.json`, `700-assistant-variable.json`, `700-glow-40.json` and `700-tilt-on.json`
 * were run by hand: the firmware's tilt variable 7 and the Assistant's variable read over USB with `read-ram.ts`, a
 * read only, and the screen and the keypad watched. **The reads and what was seen are in no file**: they were reported
 * afterwards and are the units' test notes', so this file asserts none of them. The bench kept no run file per step.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The documents differ in their settings alone**, and B from A in `TiltSensor` alone, read as JSON.
 * 2. **Each committed journal says the write ended written**, every block read back byte for byte as written and the
 *    remote restarted, 13 blocks on the 600 and 18 on the 700, counted by the erases the journal records; and the size
 *    and trailer checksum it states are those of the build kept beside the document, a file written by another path.
 * 3. **Each document built again at the moment its journal states is the file the unit was given**, byte for byte,
 *    through `buildFromRecipe`, the function an application calls.
 * 4. **Each build carries what its document states**, read back through the codec's readers of the container: no list
 *    holding `3F F101` and nothing binding `0x17` with the tilt sensor off; three lists and one binding, in entry 2,
 *    with it on; and the screen light timer at the document's glow time, its partner at 10 seconds.
 *
 * Measured at the bench and recorded in the test notes, the facts this file's builds stand behind: with the tilt sensor
 * off the remote never woke on a pick up and the tilt variable read 1 after the restart and 0 afterwards; with it on
 * every pick up lit the screen and the keypad and the variable read 1 afterwards, on both units; the 700 went dark
 * about 40 seconds after Exit off the cable and off its charger, and from dark Help lit the screen and not the keypad
 * while Exit lit both; and the Assistant's variable read 0, then 1 after Turn off Assistant, then 1 after All Off with
 * no Assistant shown, on both. The Assistant's variable, its address and the lists that write it are held on the same
 * builds by `packages/config/test/families/harmony-600-650-700/assistant.test.ts`.
 *
 * **What would have falsified it**: a journal that did not end written, a block not read back, a build kept beside a
 * document that is not the one the journal names, or a build whose tilt flag, event binding or glow time is not what
 * its document states.
 *
 * **What this does not show**: anything the remote did, above; the Harmony 650's 0.2, its 0.4 or the 665's 0.5;
 * whether laying the remote down fires the tilt switch as picking it up does. **Which architectures**: the Harmony 600
 * on application 0.2 and the Harmony 700 on 2.8, one unit and one run each.
 *
 * **Sources checked first**: the units' test notes; the lab folder's `README.md`, which holds the firmware readings the
 * runs tested and every prediction read out of the built files; `reference/config-format/actions.md` for the `0x1F`
 * band `0xE9` and the `0x3F` band `0xF0`; `wiring.test.ts` for how the tilt sensor's lists are built. Logitech's client
 * was not consulted: the question is what a configuration of ours does on a remote.
 *
 * The documents carry the setup and no account; this file asserts equalities and counts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildFromRecipe, parse, recipe, type Container } from '@freeharmony-sdk/config/node';
import { handlerSets, screenLightTimer, taggedList, timers } from '@freeharmony-sdk/config/internal';
import { trailerChecksum } from '@freeharmony-sdk/base/trailer';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';

import { builtOf, committedJournal, documentOf, stampOf, text } from './runs650.ts';

/** `3F F101`, the tilt sensor's flag, as the action list holds it. */
const TILT_FLAG = {
  opcode: 0x3f,
  operand: 0xf101,
};

/** The event the firmware raises when the armed tilt switch fires. */
const TILT_EVENT = 0x17;

/** One model's two documents and what its builds hold. */
interface Unit {
  readonly model: string;
  readonly off: string;
  readonly on: string;
  readonly glowTime: number;
  /** The blocks each sync wrote. */
  readonly blocks: number;
  /** The size of the build with the tilt sensor off, and with it on. */
  readonly bytes: readonly [number, number];
}

const UNITS: readonly Unit[] = [
  {
    model: 'Harmony 600',
    off: 'h600_tilt_off_document',
    on: 'h600_tilt_on_document',
    glowTime: 20,
    blocks: 13,
    bytes: [787310, 787338],
  },
  {
    model: 'Harmony 700',
    off: 'h700_tilt_off_document',
    on: 'h700_tilt_on_document',
    glowTime: 40,
    blocks: 18,
    bytes: [1168614, 1168642],
  },
];

/** The settings a document states. */
function settingsOf(name: string): Record<string, unknown> {
  return documentOf(name)['settings'] as Record<string, unknown>;
}

/** The lists of a build that hold the tilt flag, by index. */
function listsWithTheFlag(c: Container): number[] {
  return (c.actionLists() ?? [])
    .map((list, index) => ({ list, index }))
    .filter((entry) => entry.list.some((one) => one.opcode === TILT_FLAG.opcode && one.operand === TILT_FLAG.operand))
    .map((entry) => entry.index);
}

/** Every binding of the tilt event in base slot 9's entries, as the entry it sits in. */
function tiltBindings(c: Container): number[] {
  return (handlerSets(c)?.addresses ?? []).flatMap((address, entry) => (taggedList(c, address)?.entries ?? [])
    .filter((one) => one.tag === TILT_EVENT)
    .map(() => entry));
}

for (const unit of UNITS) {

  test(`${unit.model}: the documents differ from each other in TiltSensor alone, the Assistant on in both`,
    lab.skipUnless(unit.off, unit.on), () => {

      const off = documentOf(unit.off);
      const on = documentOf(unit.on);
      const differing = Object
        .keys({ ...off, ...on })
        .filter((key) => JSON.stringify(off[key]) !== JSON.stringify(on[key]));

      assert.deepEqual(differing, ['settings']);
      assert.deepEqual(settingsOf(unit.off), {
        GlowTime: unit.glowTime,
        TiltSensor: false,
        RemoteAssistant: true,
      });
      assert.deepEqual(settingsOf(unit.on), {
        GlowTime: unit.glowTime,
        TiltSensor: true,
        RemoteAssistant: true,
      });

    });

  test(`${unit.model}: each committed write ended written, every one of its ${unit.blocks} blocks read back as written, and names the build kept beside its document`,
    lab.skipUnless(unit.off, unit.on), () => {

      for (const [at, document] of [unit.off, unit.on].entries()) {

        const journal = committedJournal(document);
        const built = builtOf(document);
        const erases = journal
          .split('\n')
          .filter((line) => line.startsWith('erasing 0x'));
        const stated = /built a configuration of (\d+) bytes/.exec(journal)?.[1];
        const checksum = /trailer checksum 0x([0-9a-f]+), which recomputes/.exec(journal)?.[1];

        assert.equal(erases.length, unit.blocks, `${document}: the blocks erased`);
        assert.ok(journal.includes('every block written read back byte for byte as written'), `${document}: read back`);
        assert.ok(journal.includes('the restart is sent'), `${document}: restarted`);
        assert.ok(journal.includes('sync: written, the remote new-configuration'), `${document}: written`);
        assert.deepEqual([Number(stated), built.length], [unit.bytes[at], unit.bytes[at]], `${document}: the size`);
        assert.equal(Number.parseInt(checksum!, 16), trailerChecksum(built), `${document}: the trailer checksum`);

      }

    });

  test(`${unit.model}: each document built again is the file the unit was given, byte for byte, at the moment its journal states`,
    lab.needing(lab.skipUnless(unit.off, unit.on), lab.slow()), () => {

      for (const document of [unit.off, unit.on]) {

        // Opened as the write opened it, which gives every device and activity the id our record states.
        const opened = recipe.open(JSON.parse(text(document)));
        const built = buildFromRecipe(opened, { builtAt: stampOf(document) });

        assert.equal(built.kind, 'configuration');

        const bytes = (built as { bytes: Uint8Array }).bytes;

        assert.ok(Buffer.from(bytes).equals(Buffer.from(builtOf(document))), document);

      }

    });

  test(`${unit.model}: the build with the tilt sensor off holds no tilt flag and no tilt event, the one with it on three lists and one binding in entry 2, and both the glow time of ${unit.glowTime} seconds`,
    lab.skipUnless(unit.off, unit.on), () => {

      proves(49, ['harmony-600', 'harmony-700'], [
        'docs/test-notes/harmony-600.md#the-tilt-sensor-off-and-on-and-the-remote-assistant-6-december-2026',
        'docs/test-notes/harmony-700.md#the-tilt-sensor-off-and-on-the-remote-assistant-and-the-glow-time-at-40-6-december-2026',
      ]);

      const off = parse(builtOf(unit.off));
      const on = parse(builtOf(unit.on));

      assert.deepEqual([listsWithTheFlag(off).length, tiltBindings(off)], [0, []]);
      assert.deepEqual([listsWithTheFlag(on).length, tiltBindings(on)], [3, [2]]);

      for (const c of [off, on]) {

        // The screen light pair: two timers queueing a list that opens with `1F E910`, the lower the glow time.
        const records = timers(c)!.records;
        const glow = screenLightTimer(c)!;
        const pair = records
          .map((record, index) => ({ record, index }))
          .filter((entry) => entry.index !== glow && entry.record.instruction.opcode === 0x7f)
          .filter((entry) => {

            const first = c.actionLists()?.[entry.record.instruction.operand]?.[0];

            return first?.opcode === 0x1f && first.operand === 0xe910;

          });

        assert.equal(records[glow]!.duration, unit.glowTime);
        assert.deepEqual(pair.map((entry) => entry.record.duration), [10]);
        assert.ok(pair[0]!.index > glow, 'the glow time the lower index');

      }

    });

}
