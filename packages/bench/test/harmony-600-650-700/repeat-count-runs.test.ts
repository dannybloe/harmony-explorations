/**
 * A device's repeat count stated in a document, as it ran on a Harmony 650: the Plasma stating a count of 3 and then of
 * 5, each document synced to the bench unit through its adoption record and its Plasma's commands heard on the infrared
 * monitor.
 *
 * **What was run.** The lab's `work/combined-650/h650-combined.json`, the test setup with five changes, the Plasma's
 * `timing.pressMinRepeats` 3 among them, and `work/repeat-count-650/h650-repeat-count.json`, the same document with the
 * count at 5; each build kept beside its document. The bench tests `irtests/done/650-combined.json` and
 * `650-repeat-count.json`: in both, the Plasma's Menu from its own screen, Watch a Movie, which sends the Plasma's power,
 * its input and the start's own step, its Aspect, and All Off, which sends the end's step, its Mute, and its power off.
 *
 * **What a run holds and what the log adds.** A run keeps a press as its first frame and a count of the frames the
 * monitor took as its repeats, `RunPress.repeats`, which counts the frames **after** the first: a press of three frames
 * has `repeats` 2. The frames themselves are in the monitor's log of the session, read here, so a count heard is the
 * number of frames the log holds for the press.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The build writes the count into the Plasma's commands**: its Menu, its input HDMI 2 and the start's and end's
 *    copies of its Aspect and Mute each hold a first block of as many frames as the document's count, 3 and 5, and the
 *    first three read the count back off the record, `irSendsPerPress`. The build with 5 is 26520 bytes longer.
 * 2. **Each of those presses was heard as that many frames**, the log's frames the build's block in order, `sameFrame`:
 *    three each at a count of 3, five each at a count of 5. So the count stated is the number of frames a press sends.
 * 3. **What the count does not reach did not move**: the Plasma's power codes, whose first blocks hold seven frames and
 *    no count in both builds, heard as seven frames in both runs; and the Denon's power and the Kodi's power, devices
 *    stating no count of their own, heard as the same frames in both, six and two.
 *
 * **The notes read the run's `repeats` as the frames heard and counted one short**: they said a count of 3 is heard as
 * 2 frames and a count of 5 as 4, and the power codes as 6, where the log holds 3, 5 and 7. The same reading was
 * corrected once before, for the tuned Info of `tuned-commands-runs.test.ts`, and the notes are corrected in place.
 *
 * **What would have falsified it**: a Plasma command heard as other than the frames its block holds; a count of 5
 * reaching the power codes or another device's; the build's block not following the document's count.
 *
 * **What this does not show**: a count on a device whose codes' family states a count of its own, which the build refuses
 * (`cataloguePressRepeats`); a count of 1, 2 or 0; any model but the 650.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-650.md`, "Keys chosen, steps of their own, a
 * repeat count and an activity switched off"; `reference/config-format/infrared-records.md`, "Once, held and tail"; the
 * codec's rule for a device's count, `cataloguePressRepeats` in `packages/config/src/compose/cataloguecodes.ts`;
 * `tuned-commands-runs.test.ts`, whose reading of the log this follows. Logitech's client was not consulted: the
 * question is what a configuration of ours does on a remote. **Which architectures**: the Harmony 650 on application 0.4,
 * one unit, one run each; the 600, 665 and 700 build the same records and have not sent them.
 *
 * The documents carry the setup and no account; this file asserts equalities and counts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { irGroups, parse, type Container, type Pulse } from '@freeharmony-sdk/config/node';
import {
  irBlockWords,
  irHeaderPointers,
  irSendsPerPress,
  pulsesOfWords,
} from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';

import { framesOfTrain, sameFrame } from '../../src/irmonitor.ts';
import type { Run } from '../../src/irsession.ts';
import {
  builtOf,
  documentOf,
  framesOfPress,
  heardCodes,
  heardNames,
  loggedFrames,
  runOf,
} from './runs650.ts';

/** The two runs, each with its document and the monitor's log of its session, and the count its document states. */
const RUNS = {
  three: { document: 'h650_combined_document', run: 'h650_combined_run', log: 'h650_combined_monitor_log', count: 3 },
  five: { document: 'h650_repeat_count_document', run: 'h650_repeat_count_run', log: 'h650_repeat_count_monitor_log', count: 5 },
} as const;
type Way = keyof typeof RUNS;

const skips = (...ways: Way[]) => lab.skipUnless(...ways.flatMap((way) => [RUNS[way].document, RUNS[way].run, RUNS[way].log]));

/** The Plasma's commands both runs pressed, by the document's names, and its two power codes. */
const COMMANDS = ['Plasma Menu', 'Plasma InputHdmi2', 'Plasma Aspect', 'Plasma Mute'];
const POWER = ['Plasma PowerOn', 'Plasma PowerOff'];
/** Codes of devices that state no count of their own. */
const OTHERS = ['Denon PowerOn or Denon PowerOn-MainZone', 'Denon PowerOff or Denon PowerOff-MainZone', 'Kodi PowerToggle'];

/** The blocks of a build's code, `group.code`: its first block and its held block, each as its frames. */
function blocksOf(c: Container, code: string): { readonly once: Pulse[][]; readonly held: Pulse[][] } {

  const [group, place] = code.split('.').map(Number);
  const address = irGroups(c)![group!]!.addresses[place!]!;
  const [once, held] = irHeaderPointers(c, address);
  const frames = (pointer: number | undefined): Pulse[][] => (pointer
    ? framesOfTrain(pulsesOfWords(irBlockWords(c, pointer)!))
    : []);

  return { once: frames(once), held: frames(held) };

}

/** A heard press of a run: the document's name for it, the code of the build it is, and its frames in the log. */
interface Heard {
  readonly name: string;
  readonly code: string;
  readonly frames: number;
  /**
   * Whether the frames are the code's first block whole and then its held block, played while the key is down: of the
   * codes stored alike, the one `code` names.
   */
  readonly asStored: boolean;
}

/** Every press of a run, after the preamble, named, matched to its code and counted in the log. */
function heardOf(way: Way): Heard[] {

  const built = builtOf(RUNS[way].document);
  const c = parse(built);
  const run: Run = runOf(RUNS[way].run);
  const log = loggedFrames(RUNS[way].log);
  const codes = heardCodes(built, run).flat();
  const names = heardNames(documentOf(RUNS[way].document), run).flat();
  const presses = run.steps
    .slice(1)
    .flatMap((step) => step.presses);

  return presses.map((press, at) => {

    const frames = framesOfPress(log, press);

    const asStoredBy = (code: string): boolean => {

      const { once, held } = blocksOf(c, code);
      const storedAt = (k: number): Pulse[] | undefined => (k < once.length
        ? once[k]
        : held[(k - once.length) % Math.max(held.length, 1)]);

      return frames.length >= once.length
        && frames.every((one, k) => storedAt(k) !== undefined && sameFrame(storedAt(k)!, one.pulses));

    };

    // Two codes stored alike open with the same frame: the press is the one whose first block its frames are whole, and
    // otherwise the one whose first block and then held block they are, the key still down as the first block ended.
    const exactly = (code: string): boolean => asStoredBy(code) && blocksOf(c, code).once.length === frames.length;
    const code = codes[at]!.find(exactly) ?? codes[at]!.find(asStoredBy);

    return {
      name: names[at]!,
      code: code ?? codes[at]![0]!,
      frames: frames.length,
      asStored: code !== undefined,
    };

  });

}

test('the build writes the document\'s count into the Plasma\'s commands, a first block of that many frames, and not into its power codes',
  skips('three', 'five'), () => {

    for (const way of ['three', 'five'] as const) {

      const document = documentOf(RUNS[way].document) as unknown as { devices: { name: string; timing?: object }[] };

      assert.deepEqual(document.devices.find((one) => one.name === 'Plasma')!.timing, { pressMinRepeats: RUNS[way].count });

      const c = parse(builtOf(RUNS[way].document));
      const heard = heardOf(way);
      const codeOf = (name: string): string => heard.find((one) => one.name === name)!.code;
      const record = (name: string): number | undefined => {

        const [group, place] = codeOf(name).split('.').map(Number);

        return irSendsPerPress(c, irGroups(c)![group!]!.addresses[place!]!);

      };

      assert.deepEqual(COMMANDS.map((name) => blocksOf(c, codeOf(name)).once.length), COMMANDS.map(() => RUNS[way].count), way);
      assert.deepEqual(['Plasma Menu', 'Plasma InputHdmi2'].map(record), [RUNS[way].count, RUNS[way].count], way);
      assert.deepEqual(POWER.map((name) => blocksOf(c, codeOf(name)).once.length), [7, 7], way);
      assert.deepEqual(POWER.map(record), [undefined, undefined], way);

    }

    assert.equal(builtOf(RUNS.five.document).length - builtOf(RUNS.three.document).length, 26520);

  });

test('each of the Plasma\'s commands was heard as the frames of its block, three at a count of 3 and five at a count of 5, its power codes and other devices\' as before',
  skips('three', 'five'), () => {

    proves(17, ['harmony-650'], [
      'packages/bench/test/harmony-600-650-700/repeat-count-runs.test.ts',
      'docs/test-notes/harmony-650.md#keys-chosen-steps-of-their-own-a-repeat-count-and-an-activity-switched-off-30-november-2026',
    ]);

    const counted = (way: Way, names: readonly string[]): [string, number][] => heardOf(way)
      .filter((one) => names.includes(one.name))
      .map((one) => [one.name, one.frames]);

    for (const way of ['three', 'five'] as const) {

      const heard = heardOf(way);

      // Every press of the run is the build's own frames, from its first.
      assert.ok(heard.every((one) => one.asStored), way);

      // The Plasma's commands, each heard once, as many frames as the count.
      assert.deepEqual(
        counted(way, COMMANDS).sort(),
        COMMANDS.map((name): [string, number] => [name, RUNS[way].count]).sort(),
        way,
      );
      assert.deepEqual(counted(way, POWER).sort(), [['Plasma PowerOff', 7], ['Plasma PowerOn', 7]], way);

    }

    // Another device's codes, the same frames under either count.
    for (const way of ['three', 'five'] as const) {
      assert.deepEqual(counted(way, OTHERS).sort(), [
        ['Denon PowerOff or Denon PowerOff-MainZone', 6],
        ['Denon PowerOn or Denon PowerOn-MainZone', 6],
        ['Kodi PowerToggle', 2],
        ['Kodi PowerToggle', 2],
      ], way);
    }

  });
