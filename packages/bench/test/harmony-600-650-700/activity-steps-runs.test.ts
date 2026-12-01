/**
 * An activity's start and end given steps of their own in a document, as they ran on a Harmony 650: a step running a
 * sequence at a start and at an end, and a pause and a command at a start and a command at an end, each document synced
 * to the bench unit through its adoption record and run on the infrared monitor.
 *
 * **What was run.** Four documents of the lab, each the test setup with changes, its build kept beside it as `.built.bin`:
 *
 * * `work/sequence-step-650/h650-sequence-step.json`: TV kijken given two sequences, Radio (the KPN's 1, a pause of 20
 *   tenths, the KPN's 2) run by a step of its start and Zero (the KPN's 0) run by a step of its end. The bench test
 *   `irtests/done/650-sequence-step.json`: All Off, Watch TV, All Off.
 * * `work/sequence-pause-first-650/h650-sequence-pause-first.json`: the same with Radio opening with a pause of 50 tenths.
 *   The bench test `650-sequence-pause-first.json`: Watch TV, All Off.
 * * `work/combined-650/h650-combined.json`: among five changes, Film kijken's start given a pause of 30 tenths and the
 *   Plasma's Aspect as steps of their own, and its end the Plasma's Mute. The bench test `650-combined.json`, whose Watch
 *   a Movie and All Off are read here; `key-choices-runs.test.ts` and `repeat-count-runs.test.ts` read the rest of it.
 * * `work/repeat-count-650/h650-repeat-count.json`: the same setup with the Plasma's repeat count at 5, its Watch a Movie
 *   and All Off a second hearing of the same steps.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The build states the document's steps**: the takeover's reading of each build's start and end, `beginTakeover`,
 *    is a run of the sequence's codes and pauses where the document gives a step running a sequence, and the pause and
 *    the code where it gives them as steps of their own; each pause in the tenths the document states.
 * 2. **Each step's code was heard once, where the build puts it**: every press is matched from its pulses against the
 *    build alone, `runs650.ts`, so the monitor's names take no part, and named again by the document's own definitions,
 *    which give the document's commands: the KPN's 1 and 2 in Watch TV, in the sequence's order, and its 0 as All Off's
 *    first press; the Plasma's Aspect as Watch a Movie's last press and its Mute as All Off's first.
 * 3. **The pauses were kept.** From the KPN's 1 to its 2, start to start by the host's clock, 3345 ms and 3247 ms where
 *    the sequence pauses 2.0 s: the bench unit holds a delay between devices of 1.0 s for the KPN that it saved itself
 *    and a sync does not erase, `docs/test-notes/harmony-650.md`, "A sync timed on the full and the fast path", and on
 *    these remotes that delay is waited in front of every code of a start, so the interval is the pause and that wait
 *    and the time a code takes. The opening pause of 5.0 s: from the KPN's power code to its 1, 2794 ms without it and
 *    7873 ms with it, 5079 ms more, held within a tenth of a second, the unit a configuration states a pause in, of the
 *    pause the build states. The Plasma's Aspect came after a silence of 3625 ms in both runs, where the start pauses
 *    3.0 s before it.
 * 4. **The rest of each step is what the takeover walk of the build sends**, as a set: every code it sends heard once and
 *    nothing else, and in the order the walk is sure of but in two places. Where a start's sequence goes out among the
 *    inputs is not read, `docs/test-notes/harmony-650.md`: the KPN's 1 went out between the inputs in the first run and
 *    after both in the second, where the walk puts it after them in the first and before the LG TV's in the second; so
 *    the start's own codes are held in their own order and the rest in the walk's. And in All Off after an end step the
 *    walk holds the LG TV's power off before the Denon's, both free half a second after the end's code by the
 *    configuration's delays, and both sequence runs sent the Denon's first; where two power offs free at the same
 *    moment fall is not read, so those two All Offs are held to the end's code first and the rest as a set.
 *
 * **The control** judges the two sequence runs against the build of the test setup without the steps, the lab's
 * `work/help-650/h650-help.json`, which is the repository's reference `h650-test`: All Off before the start holds, and
 * the start and the All Off after it do not, since that build's TV kijken starts and ends with no step of its own.
 *
 * **What would have falsified it**: a step's code heard twice, or not at all, or outside its start or end; the KPN's 2
 * before its 1; an interval under the pause the build states; a press no code of the build matches.
 *
 * **What this does not show**: a pause at an end, a step running a sequence of more than one code at an end, an activity
 * switched from another rather than started from Off, and a start or end on any model but the 650. What the remote's own
 * saved delay adds is read off the intervals, not separated from the time a code takes.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-650.md`, the sections "An activity's start
 * and end running a sequence" and "Keys chosen, steps of their own, a repeat count and an activity switched off";
 * `reference/architectures/harmony-600-650-700/compiler.md` for where the build puts a start's steps; the codec's reading
 * of them, `TakeoverActivityStep`; `always-send-input-runs.test.ts`, whose shape this follows. Logitech's client was not
 * consulted: the question is what a configuration of ours does on a remote. **Which architectures**: the Harmony 650 on
 * application 0.2, one unit, one run of each document; the 600, 665 and 700 build the same and have not run it.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and lengths.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  beginTakeover,
  devices,
  parse,
  type Container,
  type TakeoverActivityStep,
} from '@freeharmony-sdk/config/node';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';

import type { Run } from '../../src/irsession.ts';
import type { Step } from '../takeover/takeoverbench.ts';
import {
  PREAMBLE,
  asWalked,
  builtOf,
  documentOf,
  heardCodes,
  heardNames,
  runOf,
  walkedCodes,
} from './runs650.ts';

/** The four runs, each with its document by lab name. */
const RUNS = {
  sequence: { document: 'h650_sequence_step_document', run: 'h650_sequence_step_run' },
  pauseFirst: { document: 'h650_sequence_pause_first_document', run: 'h650_sequence_pause_first_run' },
  combined: { document: 'h650_combined_document', run: 'h650_combined_run' },
  repeatCount: { document: 'h650_repeat_count_document', run: 'h650_repeat_count_run' },
} as const;
type Way = keyof typeof RUNS;

/** The test setup without the steps, the control's build. */
const PLAIN = 'h650_help_document';

const ALL_OFF: Step = { keys: ['All Off'], presses: [{ allOff: true }] };
const WATCH_TV: Step = { keys: ['Watch TV'], presses: [{ start: 'TV kijken' }] };

/** The steps after the preamble of the two sequence runs: the first ran All Off with everything off first. */
const SEQUENCE_STEPS: { readonly [way in 'sequence' | 'pauseFirst']: readonly Step[] } = {
  sequence: [ALL_OFF, WATCH_TV, ALL_OFF],
  pauseFirst: [WATCH_TV, ALL_OFF],
};

/** One step of a start or an end as the build states it: a code as `group.code`, a pause in tenths of a second. */
type Stated = string | number;

/** A tenth of a second, the unit a document and a configuration state a pause in, in milliseconds. */
const TENTH = 100;

const skips = (...ways: Way[]) => lab.skipUnless(...ways.flatMap((way) => [RUNS[way].document, RUNS[way].run]));

/**
 * An activity's start or end as the takeover reads it off a build: each step, a run of a sequence opened into its
 * steps, a code as the group of its device in the configuration and its place there.
 */
function statedOf(
  c: Container,
  activity: string,
  which: 'start' | 'end',
): Stated[] {

  const takeover = beginTakeover(c);
  const found = takeover.activities.find((one) => one.name === activity);
  assert.ok(found !== undefined, `the build holds ${activity}`);

  const steps = found[which];
  assert.ok(steps !== 'not-read', `${activity}'s ${which} is read`);

  const groupOf = (device: number): number => {

    const label = takeover.devices[device]!.name?.replaceAll(' ', '_');
    const group = devices(c).find((one) => one.name === label)?.group;
    assert.ok(group !== undefined, `a group for ${label}`);

    return group;

  };

  return steps
    .flatMap((one: TakeoverActivityStep) => ('runs' in one ? one.runs : [one]))
    .map((one) => ('pause' in one ? one.pause : `${groupOf(one.device!)}.${one.code!}`));

}

/** The steps of a document's activity's start or end, a sequence opened into its steps, a command as its device and name. */
function documentStepsOf(
  way: Way,
  activity: string,
  which: 'start' | 'end',
): (string | number)[] {

  type Said = { device?: string; command?: string; pause?: number; sequence?: string };
  const document = documentOf(RUNS[way].document) as unknown as {
    activities: { name: string; start?: Said[]; end?: Said[]; sequences?: { name: string; steps: Said[] }[] }[];
  };
  const found = document.activities.find((one) => one.name === activity)!;
  const opened = (one: Said): Said[] => (one.sequence === undefined
    ? [one]
    : found.sequences!.find((sequence) => sequence.name === one.sequence)!.steps);

  return (found[which] ?? [])
    .flatMap(opened)
    .map((one) => (one.pause !== undefined ? one.pause : `${one.device!} ${one.command!}`));

}

/** The codes of a start or end, without its pauses. */
const codesOf = (stated: readonly Stated[]): string[] => stated.filter((one): one is string => typeof one === 'string');

/** The places among a step's presses of the presses that are `code`. */
const placesOf = (heard: readonly (readonly string[])[], code: string): number[] => heard
  .map((codes, at) => (codes.includes(code) ? at : -1))
  .filter((at) => at >= 0);

/** The press of a run's step at `at`, by its place among the steps after the preamble. */
const pressOf = (run: Run, step: number, at: number) => run.steps[step + 1]!.presses[at]!;

for (const way of ['sequence', 'pauseFirst'] as const) {

  test(`${way === 'sequence' ? 'a sequence at a start and an end' : 'the same sequence opening with a pause'}: every press a code of the build, each step the walk's set, the order held but where the start's own codes and two power offs fall`,
    skips(way), () => {

      const built = builtOf(RUNS[way].document);
      const c = parse(built);
      const run = runOf(RUNS[way].run);
      const steps = SEQUENCE_STEPS[way];

      assert.deepEqual(run.steps.map((step) => step.instruction), [
        PREAMBLE,
        ...steps.map((step) => `${step.keys[0]!}, wait until the remote is done`),
      ]);
      assert.deepEqual(run.steps[0]!.presses, []);

      const heard = heardCodes(built, run);
      const walked = walkedCodes(c, steps);
      const own = { start: codesOf(statedOf(c, 'TV kijken', 'start')), end: codesOf(statedOf(c, 'TV kijken', 'end')) };

      assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
      assert.deepEqual(heard.map((step) => step.length), way === 'sequence' ? [0, 7, 4] : [7, 4]);

      steps.forEach((step, at) => {

        const { sent } = walked[at]!;

        if (step === WATCH_TV) {

          // The start's own codes in their order, and the rest in the walk's.
          assert.ok(asWalked(heard[at]!, { sent, heard: own.start }), 'the start\'s own codes in their order');
          assert.ok(asWalked(heard[at]!, { sent, heard: walked[at]!.heard.filter((one) => !own.start.includes(one)) }), 'the rest in the walk\'s');

        } else if (sent.length > 0) {

          // All Off after the start: the end's code first, the power offs as a set.
          assert.ok(heard[at]![0]!.includes(own.end[0]!), 'the end\'s code first');
          assert.ok(asWalked(heard[at]!, { sent, heard: own.end }), 'All Off\'s set');

        } else {
          assert.ok(asWalked(heard[at]!, walked[at]!), 'All Off with everything off');
        }

      });

    });

}

test('a step running a sequence at a start and at an end, and a pause and a command at a start and a command at an end, each heard once where the build puts it, the pauses kept',
  skips('sequence', 'pauseFirst', 'combined', 'repeatCount'), () => {

    proves(30, ['harmony-650'], [
      'packages/bench/test/harmony-600-650-700/activity-steps-runs.test.ts',
      'docs/test-notes/harmony-650.md#an-activitys-start-and-end-running-a-sequence-30-november-2026',
      'docs/test-notes/harmony-650.md#keys-chosen-steps-of-their-own-a-repeat-count-and-an-activity-switched-off-30-november-2026',
    ]);

    // The sequences: Watch TV is the step after the preamble in the second run and the one after All Off in the first.
    const sequenceKpnPower: number[] = [];
    const openingPauses: number[] = [];

    for (const [way, start] of [['sequence', 1], ['pauseFirst', 0]] as const) {

      const built = builtOf(RUNS[way].document);
      const c = parse(built);
      const run = runOf(RUNS[way].run);
      const heard = heardCodes(built, run);
      const names = heardNames(documentOf(RUNS[way].document), run);
      const stated = { start: statedOf(c, 'TV kijken', 'start'), end: statedOf(c, 'TV kijken', 'end') };
      const opening = way === 'pauseFirst' ? [50] : [];

      // The document's steps, a sequence opened, and the build's: the same pauses, and codes the document's names give.
      assert.deepEqual(documentStepsOf(way, 'TV kijken', 'start'), [...opening, 'KPN 1', 20, 'KPN 2'], way);
      assert.deepEqual(documentStepsOf(way, 'TV kijken', 'end'), ['KPN 0'], way);
      assert.deepEqual(stated.start.filter((one) => typeof one === 'number'), [...opening, 20], way);
      assert.deepEqual(stated.end.filter((one) => typeof one === 'number'), [], way);

      // Each code once in its step, named as the document names it, the start's in the sequence's order.
      const [one, two] = codesOf(stated.start);
      const [zero] = codesOf(stated.end);
      const first = placesOf(heard[start]!, one!);
      const second = placesOf(heard[start]!, two!);

      assert.deepEqual([first.length, second.length], [1, 1], way);
      assert.ok(first[0]! < second[0]!, `${way}: the 1 before the 2`);
      assert.deepEqual([names[start]![first[0]!], names[start]![second[0]!]], ['KPN 1', 'KPN 2'], way);
      assert.deepEqual(placesOf(heard[start + 1]!, zero!), [0], way);
      assert.equal(names[start + 1]![0], 'KPN 0', way);
      assert.equal(heard.flat().filter((codes) => [one, two, zero].some((code) => codes.includes(code!))).length, 3, way);

      // The pause between the two codes, the build's last: start to start, by the host's clock.
      const pauses = stated.start.filter((one): one is number => typeof one === 'number');
      const interval = pressOf(run, start, second[0]!).atMs - pressOf(run, start, first[0]!).atMs;

      openingPauses.push(pauses.length > 1 ? pauses[0]! : 0);
      assert.ok(interval >= pauses.at(-1)! * TENTH, `${way}: ${interval} ms`);
      assert.equal(interval, way === 'sequence' ? 3345 : 3247);

      // From the KPN's power code, the start's second press, to its 1.
      assert.ok(heard[start]![1]!.includes(walkedCodes(c, [WATCH_TV])[0]!.sent[1]!), `${way}: the KPN's power second`);
      sequenceKpnPower.push(pressOf(run, start, first[0]!).atMs - pressOf(run, start, 1).atMs);

    }

    // The opening pause, 50 tenths in the second build and none in the first: 5079 ms more, within a tenth of it.
    const opened = (openingPauses[1]! - openingPauses[0]!) * TENTH;

    assert.deepEqual([sequenceKpnPower, openingPauses], [[2794, 7873], [0, 50]]);
    assert.ok(Math.abs(sequenceKpnPower[1]! - sequenceKpnPower[0]! - opened) < TENTH);

    // A pause and a command at Film kijken's start and a command at its end, in two runs of builds holding the same.
    for (const way of ['combined', 'repeatCount'] as const) {

      const built = builtOf(RUNS[way].document);
      const c = parse(built);
      const run = runOf(RUNS[way].run);
      const heard = heardCodes(built, run);
      const names = heardNames(documentOf(RUNS[way].document), run);
      const stated = { start: statedOf(c, 'Film kijken', 'start'), end: statedOf(c, 'Film kijken', 'end') };
      const movie = run.steps.findIndex((step) => step.instruction.startsWith('Watch a Movie')) - 1;
      const allOff = movie + 1;

      assert.deepEqual(documentStepsOf(way, 'Film kijken', 'start'), [30, 'Plasma Aspect'], way);
      assert.deepEqual(documentStepsOf(way, 'Film kijken', 'end'), ['Plasma Mute'], way);
      assert.deepEqual(stated.start.map((one) => typeof one), ['number', 'string'], way);
      assert.equal(stated.start[0], 30, way);

      const [aspect] = codesOf(stated.start);
      const [mute] = codesOf(stated.end);

      // The Aspect once, the start's last press; the Mute once, All Off's first.
      assert.deepEqual(placesOf(heard[movie]!, aspect!), [heard[movie]!.length - 1], way);
      assert.equal(names[movie]!.at(-1), 'Plasma Aspect', way);
      assert.deepEqual(placesOf(heard[allOff]!, mute!), [0], way);
      assert.equal(names[allOff]![0], 'Plasma Mute', way);
      assert.equal(heard.flat().filter((codes) => codes.includes(aspect!) || codes.includes(mute!)).length, 2, way);

      // The pause of 30 tenths in front of the Aspect, as the silence the receiver read before it.
      const silence = run.steps[movie + 1]!.presses.at(-1)!.frame.gapUs! / 1000;

      assert.equal(silence, 3625, way);
      assert.ok(silence >= (stated.start[0] as number) * TENTH, way);

    }

  });

test('the control: the two sequence runs judged by the test setup\'s build, whose TV kijken has no step of its own, fail at the start and the All Off after it',
  lab.skipUnless(PLAIN, RUNS.sequence.document, RUNS.sequence.run, RUNS.pauseFirst.document, RUNS.pauseFirst.run), () => {

    const plain = builtOf(PLAIN);
    const c = parse(plain);

    assert.deepEqual([statedOf(c, 'TV kijken', 'start'), statedOf(c, 'TV kijken', 'end')], [[], []]);

    for (const way of ['sequence', 'pauseFirst'] as const) {

      const steps = SEQUENCE_STEPS[way];
      const heard = heardCodes(plain, runOf(RUNS[way].run));
      const walked = walkedCodes(c, steps);
      const held = steps.map((_, at) => asWalked(heard[at]!, walked[at]!));

      assert.deepEqual(held, way === 'sequence' ? [true, false, false] : [false, false], way);

    }

  });

