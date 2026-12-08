/**
 * Three runs on the spare Harmony One of what a document states, R17, R30 and R92: an activity's start and end given
 * steps of their own, a device's repeat count, and an activity switched off and on again. Each document was synced to
 * the spare through its adoption record on the fast path and run on the infrared monitor. The Harmony 650's runs of the
 * same three are `../harmony-600-650-700/activity-steps-runs.test.ts`, `repeat-count-runs.test.ts` and
 * `key-choices-runs.test.ts`, whose reading of runs and logs this follows.
 *
 * **What was run.** Three documents of the lab, each the spare's test setup, `work/fast-sync-one/one-test.json`, with
 * changes, each build kept beside its document as `.built.bin` and the sync's journals beside that:
 *
 * * `work/sequence-step-one/one-sequence-step.json`: TV kijken given two sequences, Radio (the KPN's 1, a pause of 20
 *   tenths, the KPN's 2) run by a step of its start and Zero (the KPN's 0) run by a step of its end. The bench test
 *   `irtests/done/one-sequence-step.json`: TV kijken from Activities, then Off. **Two run files carry its name**; the
 *   first, started 24 seconds before the other, holds six presses in its preamble and its two steps empty and no time long:
 *   the start was pressed before the run had begun, and the run was stopped and started again. The second is read here.
 *   The monitor's log of the session holds that start whole and an Off after it, 31 frames, before the second began.
 * * `work/combined-one/one-combined.json`: TV kijken's Channel Up given the Denon's Mute and its Channel Down nothing,
 *   Film kijken's start given a pause of 30 tenths and the Plasma's Aspect as steps of their own and its end the Plasma's
 *   Mute, the Plasma stating a repeat count of 5 where its codes state 3, the KPN's own Volume Up given the Denon's
 *   VolumeUp, and Muziek switched off. The bench test `irtests/done/one-combined.json`: TV kijken, Channel Up, Channel
 *   Down, Film kijken, Off, the Plasma from Devices and its Menu, the KPN from Devices and its Volume Up and Channel Up,
 *   and the list of activities looked at.
 * * `work/removals-one/one-removals.json`: the Kodi and Plasma kijken removed and the Plasma stating a power on delay,
 *   with Muziek in it as the test setup has it. The bench test `irtests/done/one-removals.json`, whose Film kijken, Off
 *   and Muziek are read here: Muziek's start is the activity on again, and the Plasma's codes there, stating no count of
 *   their own, are the count the codes state, heard.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **Every press is a code its build stores, and every step is what the takeover walk of that build sends**, as a set
 *    and in the order the walk is sure of: matched from the pulses against the build alone, `runs650.ts`, so the
 *    monitor's names take no part, and named again by the document's own definitions. One step is read as two: in the
 *    KPN's Volume Up the KPN's Channel Up followed, the next step's key pressed early, as said at the bench. And Off after
 *    the sequence's end sent the Denon's power off before the LG TV's, where the walk holds the LG TV's first, both free
 *    at the same moment; as on the Harmony 650, where two power offs free together fall is not read, so that Off is held
 *    to the end's code first and the rest as a set. Each log holds exactly its run's frames inside the run's steps.
 * 2. **R30, steps at a start and an end.** The build states the document's steps, the takeover's reading of each build's
 *    start and end, `statedOf`: a run of the sequence's codes and pause where the document gives a step running a
 *    sequence, the pause and the code where it gives them as steps of their own, each pause in the tenths the document
 *    states. Each step's code was heard once where the build puts it: the KPN's 1 and 2 in TV kijken, in the sequence's
 *    order, and its 0 as Off's first press; the Plasma's Aspect as Film kijken's last press and its Mute as Off's first.
 *    The pauses were kept: from the KPN's 1 to its 2, start to start by the host's clock, 2368 ms where the sequence
 *    pauses 2.0 s, the Denon's input sent between them; and the receiver heard 3166 ms of silence before the Aspect,
 *    where the start pauses 3.0 s before it.
 * 3. **R17, a repeat count.** The build writes the document's count into the Plasma's commands: its Menu, its input HDMI
 *    2 and the start's and end's Aspect and Mute each hold a first block of 5 frames and read a count of 5 back off the
 *    record, `irSendsPerPress`, where the build of the test setup, the same codes with no count stated, holds 3 frames
 *    and reads 3. Each of the four was heard once, as 5 frames, each the build's frame at its place, `sameFrame`. What the
 *    count does not reach did not move: the Plasma's power codes, records of 7 frames and no count in both builds, heard
 *    as 7; the Denon's power, 6, and the Kodi's, 2. And in the removals run, whose document states no count, the
 *    Plasma's input HDMI 2 was heard as 3 frames and its power codes as 7, the same unit in the same session.
 * 4. **R92, an activity switched off and on again.** The build holds every activity but Muziek, the committed sync's
 *    journal says it was left out as switched off and that the configuration was written, and the step that looked at
 *    the list holds no press and the log no frame. That the list did not show Muziek was seen at the bench and is in no
 *    run file; what the build holds is asserted instead, as for the 650. **On again**: the next document synced, the
 *    removals, holds Muziek switched on as the test setup does, its build holds it, and Muziek's start sent the Sony HT's
 *    power and its Function three times, as the walk of that build predicts.
 *
 * **The control** judges the two runs against the build of the test setup without the changes: the sequence run fails
 * at its start and at its Off, since that build's TV kijken starts and ends with no step of its own, and the combined
 * run fails at Channel Up, Channel Down, Film kijken, Off and the KPN's Volume Up, which the changes are, and holds at
 * the rest; and that build holds Muziek.
 *
 * **What would have falsified it**: a step's code heard twice, or not at all, or outside its start or end; the KPN's 2
 * before its 1; an interval under the pause the build states; a Plasma command heard as other than the 5 frames its
 * block holds, or a count of 5 reaching its power codes or another device's; Muziek in the build, or the sync not naming
 * it; Muziek's start on again sending other than the walk says; a press no code of the build matches.
 *
 * **What this does not show**: a pause at an end, a sequence of more than one code at an end, an activity switched from
 * another rather than started from Off; a count on a device whose codes' family states its own, a count of 1, 2 or 0,
 * or a count on a key held down; the list of activities as the remote drew it; what the Muziek key would have done,
 * since the One has no key of its own for an activity and its list showed none to press.
 *
 * **Sources checked first**: the spare's test notes, `docs/test-notes/harmony-one.md`, "Three runs on the spare of what
 * a document states"; the 650's three tests named above and the runs they read; `reference/architectures/harmony-one/
 * compiler.md` for where the build puts a start's steps; `reference/config-format/infrared-records.md`, "Once, held and
 * tail"; the codec's tests of an activity switched off, `packages/config/test/recipe/toolkitattention.test.ts`.
 * Logitech's client was not consulted: the question is what a configuration of ours does on a remote. **Which
 * architectures**: the Harmony One on application 3.4, the spare, one run of each document. The Harmony 650's runs are
 * the tests named above and the Harmony 600's its own session tests; the 665 and 700 have not run these.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  activities,
  irGroups,
  parse,
  type Container,
  type Pulse,
} from '@freeharmony-sdk/config/node';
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
import type { Step } from '../takeover/takeoverbench.ts';
import {
  PREAMBLE,
  asWalked,
  builtOf,
  committedJournal,
  documentOf,
  documentStepsOf,
  framesInSteps,
  framesOfPress,
  heardCodes,
  heardNames,
  loggedFrames,
  runOf,
  statedOf,
  walkedCodes,
  type Stated,
} from '../harmony-600-650-700/runs650.ts';

/** The three runs, each with its document and the monitor's log of its session, by lab name. */
const RUNS = {
  sequence: {
    document: 'one_spare_sequence_step_document',
    run: 'one_spare_sequence_step_run',
    log: 'one_spare_sequence_step_monitor_log',
  },
  combined: {
    document: 'one_spare_combined_document',
    run: 'one_spare_combined_run',
    log: 'one_spare_combined_monitor_log',
  },
  removals: {
    document: 'one_spare_removals_document',
    run: 'one_spare_removals_run',
    log: 'one_spare_removals_monitor_log',
  },
} as const;
type Way = keyof typeof RUNS;

/** The test setup the three documents were made from, the control's build. */
const PLAIN = 'one_spare_test_document';

const skips = (...ways: Way[]) => lab.skipUnless(...ways.flatMap((way) => [
  RUNS[way].document,
  RUNS[way].run,
  RUNS[way].log,
]));

const ALL_OFF: Step = { keys: ['Off'], presses: [{ allOff: true }] };

/** An activity started from the list under Activities, the One having no key of its own for one. */
const startOf = (name: string): Step => ({
  keys: ['Activities', name],
  presses: [{ start: name }],
});

/** Each run's steps after the preamble, as the walk reads them; a step that only moves between screens has no press. */
const STEPS: { readonly [way in Way]: readonly Step[] } = {
  sequence: [startOf('TV kijken'), ALL_OFF],
  combined: [
    startOf('TV kijken'),
    { keys: ['Channel Up'], presses: [{ key: 'ChannelUp' }] },
    { keys: ['Channel Down'], presses: [{ key: 'ChannelDown' }] },
    startOf('Film kijken'),
    ALL_OFF,
    { keys: ['Devices', 'Plasma'], presses: [] },
    { keys: ['Menu'], presses: [{ device: 'Plasma', key: 'Menu' }] },
    { keys: ['Devices', 'KPN'], presses: [] },
    // The next step's Channel Up was pressed early, inside this step, as said at the bench.
    {
      keys: ['Volume Up', 'Channel Up'],
      presses: [{ device: 'KPN', key: 'VolumeUp' }, { device: 'KPN', key: 'ChannelUp' }],
    },
    { keys: ['Channel Up'], presses: [{ device: 'KPN', key: 'ChannelUp' }] },
    { keys: ['Activities'], presses: [] },
  ],
  removals: [
    startOf('Film kijken'),
    { keys: ['Play'], presses: [{ key: 'Play' }] },
    ALL_OFF,
    startOf('Muziek'),
    ALL_OFF,
    { keys: ['Devices'], presses: [] },
    { keys: ['Activities'], presses: [] },
  ],
};

/** Each run's instructions, as the bench test gave them and the run file keeps them. */
const INSTRUCTIONS: { readonly [way in Way]: readonly string[] } = {
  sequence: [
    PREAMBLE,
    'Activities → TV kijken, wait until the remote is done',
    'Off, wait until the remote is done',
  ],
  combined: [
    PREAMBLE,
    'Activities → TV kijken, wait until the remote is done',
    'Channel Up',
    'Channel Down',
    'Activities → Film kijken, wait until the remote is done',
    'Off, wait until the remote is done',
    'Devices → Plasma',
    'Menu',
    'Devices → KPN',
    'Volume Up',
    'Channel Up',
    'Activities, look whether Muziek is in the list',
  ],
  removals: [
    PREAMBLE,
    'Activities → Film kijken, wait until the remote is done',
    'Play',
    'Off, wait until the remote is done',
    'Activities → Muziek, wait until the remote is done',
    'Off, wait until the remote is done',
    'Devices, look whether Kodi is in the list',
    'Activities, look whether Plasma kijken is in the list',
  ],
};

/** The places in the combined run's `STEPS` of the activities' starts and Off, and of the look at the list. */
const COMBINED_FILM = 3;
const COMBINED_OFF = 4;
const COMBINED_LIST = 10;

/** The place in the removals run's `STEPS` of Muziek's start. */
const REMOVALS_MUZIEK = 3;

/** A tenth of a second, the unit a document and a configuration state a pause in, in milliseconds. */
const TENTH = 100;

/** The count the Plasma's codes state, which the test setup's build writes, and the count the document states. */
const CODES_COUNT = 3;
const DOCUMENT_COUNT = 5;

/** The Plasma's commands the combined run sent, by the document's names, and its two power codes. */
const COMMANDS = ['Plasma Menu', 'Plasma InputHdmi2', 'Plasma Aspect', 'Plasma Mute'];
const POWER = ['Plasma PowerOn', 'Plasma PowerOff'];

/** Codes of devices that state no count of their own, by the document's names. */
const OTHERS = [
  'Denon PowerOn or Denon PowerOn-MainZone',
  'Denon PowerOff or Denon PowerOff-MainZone',
  'Kodi PowerToggle',
];

/** The codes of a start or end, without its pauses. */
const codesOf = (stated: readonly Stated[]): string[] => stated.filter((one): one is string => typeof one === 'string');

/** The places among a step's presses of the presses that are `code`. */
const placesOf = (heard: readonly (readonly string[])[], code: string): number[] => heard
  .map((codes, at) => (codes.includes(code) ? at : -1))
  .filter((at) => at >= 0);

/** The press of a run's step at `at`, by its place among the steps after the preamble. */
const pressOf = (run: Run, step: number, at: number) => run.steps[step + 1]!.presses[at]!;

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

/** The count a build's code reads back off its record, `group.code`. */
function countOf(c: Container, code: string): number | undefined {

  const [group, place] = code.split('.').map(Number);

  return irSendsPerPress(c, irGroups(c)![group!]!.addresses[place!]!);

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

/**
 * Every press of a run, after the preamble, named, matched to its code and counted in the log: the Harmony 650's
 * reading in `repeat-count-runs.test.ts`, over a One's build, whose records the same codec readers read.
 */
function heardOf(way: Way): Heard[] {

  const built = builtOf(RUNS[way].document);
  const c = parse(built);
  const run = runOf(RUNS[way].run);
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

/** The heard presses of a run whose name is among `names`, as the name and the frames heard, sorted. */
function counted(way: Way, names: readonly string[]): [string, number][] {
  return heardOf(way)
    .filter((one) => names.includes(one.name))
    .map((one): [string, number] => [one.name, one.frames])
    .sort();
}

/**
 * Whether each step of a run, after the preamble, is what the walk of `built` sends: as a set and in the walk's order,
 * but for Off after the sequence run's end, which is held to the end's code first and the rest as a set, since where
 * two power offs free at the same moment fall is not read.
 */
function heldTo(way: Way, built: Uint8Array): boolean[] {

  const c = parse(built);
  const heard = heardCodes(built, runOf(RUNS[way].run));
  const walked = walkedCodes(c, STEPS[way]);
  const end = codesOf(statedOf(c, 'TV kijken', 'end'));

  return walked.map((step, at) => {

    if (way !== 'sequence' || STEPS[way][at] !== ALL_OFF) return asWalked(heard[at]!, step);

    const first = end.length === 0 || heard[at]![0]!.includes(end[0]!);

    return first && asWalked(heard[at]!, { sent: step.sent, heard: end });

  });

}

test('each run is its bench test\'s steps, every press a code its build stores and every step the walk\'s, and each log holds exactly the frames of its run\'s steps',
  skips('sequence', 'combined', 'removals'), () => {

    for (const way of ['sequence', 'combined', 'removals'] as const) {

      const built = builtOf(RUNS[way].document);
      const run = runOf(RUNS[way].run);

      assert.deepEqual(run.steps.map((step) => step.instruction), INSTRUCTIONS[way], way);
      assert.deepEqual(run.steps[0]!.presses, [], way);

      const heard = heardCodes(built, run);

      assert.ok(heard.flat().every((codes) => codes.length > 0), `${way}: every press a code of the build`);
      assert.deepEqual(heldTo(way, built), STEPS[way].map(() => true), way);

      // The log: per step the frames the run holds, its presses and their repeats.
      const log = loggedFrames(RUNS[way].log);
      const inRun = run.steps.map((step) => step.presses.reduce((sum, one) => sum + 1 + one.repeats, 0));

      assert.deepEqual(framesInSteps(log, run), inRun, way);

    }

    // Off after the sequence's end in the walk's whole order would not hold: the walk puts the LG TV's power off before
    // the Denon's, and the remote sent the Denon's first.
    const sequence = builtOf(RUNS.sequence.document);
    const off = STEPS.sequence.indexOf(ALL_OFF);
    const heardOff = heardCodes(sequence, runOf(RUNS.sequence.run))[off]!;

    assert.deepEqual(heardCodes(sequence, runOf(RUNS.sequence.run)).map((step) => step.length), [7, 4]);
    assert.equal(asWalked(heardOff, walkedCodes(parse(sequence), STEPS.sequence)[off]!), false);

    // The combined run's log holds nothing outside the run; the sequence run's holds, before it, the first try.
    const frames = (way: Way): number => loggedFrames(RUNS[way].log).length;
    const inRun = (way: Way): number => framesInSteps(loggedFrames(RUNS[way].log), runOf(RUNS[way].run))
      .reduce((sum, one) => sum + one, 0);
    const before = (way: Way): number => loggedFrames(RUNS[way].log)
      .filter((one) => Date.parse(one.at) < Date.parse(runOf(RUNS[way].run).startedAt))
      .length;

    assert.deepEqual([frames('combined'), inRun('combined'), before('combined')], [76, 76, 0]);
    assert.deepEqual([frames('sequence'), inRun('sequence'), before('sequence')], [62, 31, 31]);

  });

test('a step running a sequence at a start and at an end, and a pause and a command at a start and a command at an end, each heard once where the build puts it, the pauses kept',
  skips('sequence', 'combined'), () => {

    proves(30, ['harmony-one'], [
      'packages/bench/test/harmony-one/one-combined-runs.test.ts',
      'docs/test-notes/harmony-one.md#three-runs-on-the-spare-of-what-a-document-states-30-november-2026',
    ]);

    // TV kijken's sequences: the start is the first step after the preamble, Off the second.
    {
      const built = builtOf(RUNS.sequence.document);
      const c = parse(built);
      const run = runOf(RUNS.sequence.run);
      const heard = heardCodes(built, run);
      const names = heardNames(documentOf(RUNS.sequence.document), run);
      const stated = {
        start: statedOf(c, 'TV kijken', 'start'),
        end: statedOf(c, 'TV kijken', 'end'),
      };

      // The document's steps, a sequence opened, and the build's: the same pause, and codes the document's names give.
      assert.deepEqual(documentStepsOf(RUNS.sequence.document, 'TV kijken', 'start'), ['KPN 1', 20, 'KPN 2']);
      assert.deepEqual(documentStepsOf(RUNS.sequence.document, 'TV kijken', 'end'), ['KPN 0']);
      assert.deepEqual(stated.start.map((one) => typeof one), ['string', 'number', 'string']);
      assert.equal(stated.start[1], 20);
      assert.deepEqual(stated.end.map((one) => typeof one), ['string']);

      // Each code once in its step, named as the document names it, the start's in the sequence's order.
      const [one, two] = codesOf(stated.start);
      const [zero] = codesOf(stated.end);
      const first = placesOf(heard[0]!, one!);
      const second = placesOf(heard[0]!, two!);

      assert.deepEqual([first, second], [[3], [5]]);
      assert.deepEqual([names[0]![3], names[0]![5]], ['KPN 1', 'KPN 2']);
      assert.deepEqual(placesOf(heard[1]!, zero!), [0]);
      assert.equal(names[1]![0], 'KPN 0');
      assert.equal(heard.flat().filter((codes) => [one, two, zero].some((code) => codes.includes(code!))).length, 3);

      // The pause between the two codes: start to start, by the host's clock, the Denon's input sent between them.
      const interval = pressOf(run, 0, 5).atMs - pressOf(run, 0, 3).atMs;

      assert.equal(names[0]![4], 'Denon InputCbl/Sat');
      assert.equal(interval, 2368);
      assert.ok(interval >= (stated.start[1] as number) * TENTH, `${interval} ms`);
    }

    // Film kijken's pause and command at its start and command at its end.
    {
      const built = builtOf(RUNS.combined.document);
      const c = parse(built);
      const run = runOf(RUNS.combined.run);
      const heard = heardCodes(built, run);
      const names = heardNames(documentOf(RUNS.combined.document), run);
      const stated = {
        start: statedOf(c, 'Film kijken', 'start'),
        end: statedOf(c, 'Film kijken', 'end'),
      };

      assert.deepEqual(documentStepsOf(RUNS.combined.document, 'Film kijken', 'start'), [30, 'Plasma Aspect']);
      assert.deepEqual(documentStepsOf(RUNS.combined.document, 'Film kijken', 'end'), ['Plasma Mute']);
      assert.deepEqual(stated.start.map((one) => typeof one), ['number', 'string']);
      assert.equal(stated.start[0], 30);

      const [aspect] = codesOf(stated.start);
      const [mute] = codesOf(stated.end);

      // The Aspect once, the start's last press; the Mute once, Off's first.
      assert.deepEqual(placesOf(heard[COMBINED_FILM]!, aspect!), [heard[COMBINED_FILM]!.length - 1]);
      assert.equal(names[COMBINED_FILM]!.at(-1), 'Plasma Aspect');
      assert.deepEqual(placesOf(heard[COMBINED_OFF]!, mute!), [0]);
      assert.equal(names[COMBINED_OFF]![0], 'Plasma Mute');
      assert.equal(heard.flat().filter((codes) => codes.includes(aspect!) || codes.includes(mute!)).length, 2);

      // The pause of 30 tenths in front of the Aspect, as the silence the receiver read before it.
      const silence = run.steps[COMBINED_FILM + 1]!.presses.at(-1)!.frame.gapUs! / 1000;

      assert.equal(silence, 3166);
      assert.ok(silence >= (stated.start[0] as number) * TENTH);
    }

  });

test('the build writes the document\'s count of 5 into the Plasma\'s commands, where the test setup\'s build writes the 3 its codes state, and not into its power codes',
  lab.skipUnless(RUNS.combined.document, RUNS.combined.run, RUNS.combined.log, PLAIN), () => {

    const document = documentOf(RUNS.combined.document) as unknown as { devices: { name: string; timing?: object }[] };
    const plain = documentOf(PLAIN) as unknown as { devices: { name: string; timing?: object }[] };

    assert.deepEqual(document.devices.find((one) => one.name === 'Plasma')!.timing, { pressMinRepeats: DOCUMENT_COUNT });
    assert.equal(plain.devices.find((one) => one.name === 'Plasma')!.timing, undefined);

    // The codes the run heard, by the document's names; the two builds store the Plasma's at the same places.
    const heard = heardOf('combined');
    const codeOf = (name: string): string => heard.find((one) => one.name === name)!.code;
    const counts = (c: Container, names: readonly string[]) => names.map((name) => [
      blocksOf(c, codeOf(name)).once.length,
      countOf(c, codeOf(name)),
    ]);

    const ours = parse(builtOf(RUNS.combined.document));
    const setup = parse(builtOf(PLAIN));

    assert.deepEqual(counts(ours, COMMANDS), COMMANDS.map(() => [DOCUMENT_COUNT, DOCUMENT_COUNT]));
    assert.deepEqual(counts(setup, COMMANDS), COMMANDS.map(() => [CODES_COUNT, CODES_COUNT]));
    assert.deepEqual(counts(ours, POWER), [[7, undefined], [7, undefined]]);
    assert.deepEqual(counts(setup, POWER), [[7, undefined], [7, undefined]]);

  });

test('each of the Plasma\'s commands was heard as the 5 frames of its block, its power codes and other devices\' codes as their records, and with no count stated its input as 3',
  skips('combined', 'removals'), () => {

    proves(17, ['harmony-one'], [
      'packages/bench/test/harmony-one/one-combined-runs.test.ts',
      'docs/test-notes/harmony-one.md#three-runs-on-the-spare-of-what-a-document-states-30-november-2026',
    ]);

    // Every press of both runs is its build's own frames, from its first.
    assert.ok(heardOf('combined').every((one) => one.asStored), 'combined');
    assert.ok(heardOf('removals').every((one) => one.asStored), 'removals');

    // The Plasma's commands, each heard once, as many frames as the document's count.
    assert.deepEqual(counted('combined', COMMANDS), COMMANDS.map((name): [string, number] => [name, DOCUMENT_COUNT]).sort());

    // What the count does not reach: the Plasma's power codes and another device's codes, as their records hold them.
    assert.deepEqual(counted('combined', POWER), [['Plasma PowerOff', 7], ['Plasma PowerOn', 7]]);
    assert.deepEqual(counted('combined', OTHERS), [
      ['Denon PowerOff or Denon PowerOff-MainZone', 6],
      ['Denon PowerOn or Denon PowerOn-MainZone', 6],
      ['Kodi PowerToggle', 2],
      ['Kodi PowerToggle', 2],
    ]);

    // The removals, whose document states no count: the same input as the count its codes state, the rest as before.
    assert.deepEqual(counted('removals', ['Plasma InputHdmi2']), [['Plasma InputHdmi2', CODES_COUNT]]);
    assert.deepEqual(counted('removals', POWER), [['Plasma PowerOff', 7], ['Plasma PowerOn', 7]]);
    assert.deepEqual(counted('removals', OTHERS), [
      ['Denon PowerOff or Denon PowerOff-MainZone', 6],
      ['Denon PowerOn or Denon PowerOn-MainZone', 6],
    ]);

  });

test('an activity switched off is left out of the build and named by the sync, the look at the list sent nothing, and switched on in the next document it started as walked',
  skips('combined', 'removals'), () => {

    proves(92, ['harmony-one'], [
      'packages/bench/test/harmony-one/one-combined-runs.test.ts',
      'docs/test-notes/harmony-one.md#three-runs-on-the-spare-of-what-a-document-states-30-november-2026',
    ]);

    type Activities = { activities: { name: string; enabled?: boolean }[] };
    const document = documentOf(RUNS.combined.document) as unknown as Activities;

    assert.deepEqual(document.activities.map((one) => [one.name, one.enabled]), [
      ['TV kijken', undefined],
      ['Film kijken', undefined],
      ['Muziek', false],
      ['Kodi kijken', undefined],
      ['Plasma kijken', undefined],
    ]);

    // The build holds every activity but it, and the committed sync said which it left out and that it wrote.
    const journal = committedJournal(RUNS.combined.document);

    assert.deepEqual(
      activities(parse(builtOf(RUNS.combined.document))).map((one) => one.name),
      ['TV kijken', 'Film kijken', 'Kodi kijken', 'Plasma kijken'],
    );
    assert.match(journal, /^sync: left out, switched off: activity Muziek \(a3\)$/m);
    assert.match(journal, /^sync: written, the remote new-configuration$/m);

    // The look at the list: no press, no frame in the log, over the whole step.
    const run = runOf(RUNS.combined.run);

    assert.deepEqual(run.steps[COMBINED_LIST + 1]!.presses, []);
    assert.equal(framesInSteps(loggedFrames(RUNS.combined.log), run)[COMBINED_LIST + 1], 0);

    // On again: the next document holds Muziek switched on, its build holds it, and its start sent what the walk says.
    const later = documentOf(RUNS.removals.document) as unknown as Activities;
    const muziek = later.activities.find((one) => one.name === 'Muziek');

    assert.ok(muziek !== undefined && muziek.enabled === undefined, 'Muziek switched on');

    const built = builtOf(RUNS.removals.document);
    const laterRun = runOf(RUNS.removals.run);
    const walked = walkedCodes(parse(built), STEPS.removals);

    assert.ok(activities(parse(built)).some((one) => one.name === 'Muziek'));
    assert.match(committedJournal(RUNS.removals.document), /^sync: written, the remote new-configuration$/m);
    assert.ok(asWalked(heardCodes(built, laterRun)[REMOVALS_MUZIEK]!, walked[REMOVALS_MUZIEK]!));
    assert.deepEqual(heardNames(documentOf(RUNS.removals.document), laterRun)[REMOVALS_MUZIEK], [
      'Sony HT PowerToggle',
      'Sony HT Function',
      'Sony HT Function',
      'Sony HT Function',
    ]);

  });

test('the control: the two runs judged by the test setup\'s build fail at the sequence run\'s start and Off and at the five steps the combined changes are, and that build holds Muziek',
  lab.skipUnless(PLAIN, RUNS.sequence.run, RUNS.combined.run), () => {

    const plain = builtOf(PLAIN);
    const c = parse(plain);

    assert.deepEqual([statedOf(c, 'TV kijken', 'start'), statedOf(c, 'TV kijken', 'end')], [[], []]);
    assert.deepEqual([statedOf(c, 'Film kijken', 'start'), statedOf(c, 'Film kijken', 'end')], [[], []]);

    const changed = [1, 2, COMBINED_FILM, COMBINED_OFF, 8];

    assert.deepEqual(heldTo('sequence', plain), [false, false]);
    assert.deepEqual(heldTo('combined', plain), STEPS.combined.map((_, at) => !changed.includes(at)));
    assert.ok(activities(c).some((one) => one.name === 'Muziek'));

  });
