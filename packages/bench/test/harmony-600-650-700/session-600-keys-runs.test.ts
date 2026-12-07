/**
 * Keys chosen, steps at a start and an end, a pass through device and an activity switched off and on again, as they
 * ran on a Harmony 600: the first two bench tests of a session of nine on the bench unit, on a document synced through
 * its adoption record and run on the infrared monitor, and the activity switched on again in the session's second
 * document.
 *
 * **What was run.** The lab's `work/bench-600-session/h600-session-a.json`, made by the folder's `make-docs.ts` through
 * the toolkit from the document the unit held, `work/chapter9-bench/h600-chapter9-b.json`; its build kept beside it as
 * `.built.bin`. The changes these two runs hear: TV kijken given three sequences, Radio (the KPN's 1, a pause of 20
 * tenths, the KPN's 2) run by a step of its start, Zero (the KPN's 0) run by a step of its end, and Twice Mute (the LG
 * TV's Mute twice) given to Guide, with Channel Up given the Denon's Mute and Channel Down nothing; Film kijken's start
 * given a pause of 30 tenths and the Plasma's Aspect, its end the Plasma's Mute, a pause of 20 tenths and its 3D; the
 * KPN's own Volume Up given the Denon's VolumeUp and its Channel Down nothing; the Denon added to Kodi kijken on its Media
 * Player input with no role, a pass through device; and Plasma kijken switched off. The bench tests
 * `irtests/done/600-keys-and-steps.json` and `600-pass-through.json`, "Harmony 600, keys chosen, steps at a start and an
 * end, and a repeat count" and "Harmony 600, a pass through device in an activity". The session's second document,
 * `h600-session-b.json`, switches Plasma kijken on again, and its first run, read by
 * `session-600-removals-delays-runs.test.ts`, started it. The repeat count the first run also heard is read there too.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **Every press is a code the build stores, and every step is what the takeover walk of the build sends**, matched
 *    from the pulses against the build alone, `runs650.ts`, and named again by the document's own definitions; the
 *    monitor's log, a second file written by another path, holds exactly the run's frames, step for step. One step is
 *    held more loosely, as on the Harmony 650: All Off after TV kijken, whose walk frees the LG TV's power off and the
 *    Denon's at the same moment and puts the LG TV's first, sent the Denon's first in both runs, so it is held to the
 *    end's code first and the rest as a set.
 * 2. **Keys chosen in an activity**, R31: in TV kijken Channel Up sent the Denon's Mute, Channel Down nothing, with no
 *    frame in the log over the step, and Guide the LG TV's Mute twice, the sequence Twice Mute, 333 ms apart start to
 *    start by the receiver, where the build's sequence step goes at its list's quantity of one tenth.
 * 3. **Keys chosen in device mode**, R32: the KPN's own Volume Up sent the Denon's VolumeUp, its Channel Down nothing,
 *    silent by the log too, and its Channel Up, which nobody chose, the KPN's own learned code, the one the build of the
 *    document before stores there.
 * 4. **Steps at a start and an end**, R30, read off the build by the takeover, `statedOf`, against the document, and
 *    heard where the build puts them: the KPN's 1 and then its 2 once each in Listen to Music, 4536 ms apart start to
 *    start by the host where the sequence pauses 2.0 s, and the KPN's 0 first in the All Off after it; Film kijken's
 *    Aspect last in Watch a Movie after a silence of 3623 ms where the start pauses 3.0 s; its Mute first in the All Off
 *    after it and its 3D 4523 ms later where the end pauses 2.0 s. **The predictions had said about 2.0 s for both
 *    pauses**: each came out longer, and in each another device's code fell inside the pause, the Denon's input between
 *    the KPN's 1 and 2 and the Denon's power off between the Plasma's Mute and 3D. A pause is held as at least what it
 *    states; what the remote adds is not read here.
 * 5. **A pass through device**, R24: the build's Kodi kijken holds the Denon, switches it on and sets its input, and
 *    gives it no key and no screen entry: 35 of its 38 keys send to the Kodi and 3 to the LG TV. Watch TV switched the
 *    Denon on and to its Media Player input, Volume Up sent the LG TV's VolumeUp and Play the Kodi's Play; Listen to
 *    Music from there sent no power code of the LG TV or the Denon, which both stay on, switched the Kodi off and ran
 *    the KPN's 1 and 2.
 * 6. **An activity switched off and on again**, R92: the document keeps Plasma kijken switched off, the build holds every
 *    activity but it, and the committed sync's journal, like its dry run's, says it was left out as switched off. That
 *    the list of activities did not show it was seen at the bench and is in no run file. In the next document it is on
 *    again as it was, the same activity but for the switch, its build holds it, and Plasma kijken from the list started
 *    it as the walk of that build predicts.
 *
 * **The control** judges the same two runs by the build of the document the unit held before,
 * `work/chapter9-bench/h600-chapter9-b.json`, with none of the changes: it fails at Listen to Music, Channel Up, Channel
 * Down, Guide, Watch a Movie, both All Offs and the KPN's Volume Up and Channel Down in the first, and at Watch TV,
 * Listen to Music and All Off in the second, and holds at every other step; and that build holds Plasma kijken.
 *
 * **What would have falsified it**: a frame in a step given nothing; a chosen key sending another code than the one
 * chosen; a step's code heard twice or not at all, or out of its start or end, or a pause shorter than stated; the
 * Denon left off or on another input in Kodi kijken, or switched off going to TV kijken; Plasma kijken in A's build or
 * missing from B's; the runs holding whole against the build before.
 *
 * **What this does not show**: a key given a sequence in device mode; how the screens looked, seen at the bench; why a
 * pause came out longer than stated; any model but the 600.
 *
 * **Sources checked first**: the session's test notes, `docs/test-notes/harmony-600.md`, "A bench session of nine
 * tests"; the session's `README.md` and each document's `.inspect.txt` in the lab, the predictions; the Harmony 650's
 * runs tests of the same changes, `activity-steps-runs.test.ts` and `key-choices-runs.test.ts`, whose shape this
 * follows; `reference/how-a-harmony-works.md` for the two maps. Logitech's client was not consulted: the question is
 * what a configuration of ours does on a remote. **Which architectures**: the Harmony 600 on application 0.2, one unit,
 * one run of each; the 650 ran the same changes, its own tests.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and lengths.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { activities, beginTakeover, parse } from '@freeharmony-sdk/config/node';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';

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
  framesOfStep,
  heardCodes,
  heardNames,
  loggedFrames,
  runOf,
  startsOf,
  statedOf,
  text,
  walkedCodes,
  type Stated,
  type WalkedCodes,
} from './runs650.ts';

const DOCUMENT = 'h600_session_a_document';
const DRY_RUN = 'h600_session_a_dry_run_journal';
const JOURNAL = 'h600_session_a_journal';
const KEYS_RUN = 'h600_session_keys_run';
const PASS_RUN = 'h600_session_pass_through_run';
/** The monitor's log both runs were filed from, shared with other sessions: only each run's window of it is read. */
const LOG = 'tuned_and_help_monitor_log';
/** The document the unit held before, with none of the changes, the control's build. */
const BEFORE = 'h600_tilt_on_document';
/** The session's next document, Plasma kijken on again in it, and the run that started it. */
const LATER = 'h600_session_b_document';
const LATER_RUN = 'h600_session_removals_run';

/** The first run's steps after the preamble, as the walk reads them; a step that only moves between screens has no press. */
const KEYS_STEPS: readonly Step[] = [
  { keys: ['Listen to Music'], presses: [{ start: 'TV kijken' }] },
  { keys: ['Channel Up'], presses: [{ key: 'ChannelUp' }] },
  { keys: ['Channel Down'], presses: [{ key: 'ChannelDown' }] },
  { keys: ['Guide'], presses: [{ key: 'Guide' }] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
  { keys: ['Watch a Movie'], presses: [{ start: 'Film kijken' }] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
  { keys: ['Devices', 'Plasma'], presses: [] },
  { keys: ['Menu'], presses: [{ device: 'Plasma', key: 'Menu' }] },
  { keys: ['Back', 'KPN'], presses: [] },
  { keys: ['Volume Up'], presses: [{ device: 'KPN', key: 'VolumeUp' }] },
  { keys: ['Channel Down'], presses: [{ device: 'KPN', key: 'ChannelDown' }] },
  { keys: ['Channel Up'], presses: [{ device: 'KPN', key: 'ChannelUp' }] },
  { keys: ['Back', 'Activities', 'Right arrow'], presses: [] },
];

/** The places in `KEYS_STEPS` of the steps read below. */
const LISTEN = 0;
const CHANNEL_UP = 1;
const CHANNEL_DOWN = 2;
const GUIDE = 3;
const TV_ALL_OFF = 4;
const MOVIE = 5;
const MOVIE_ALL_OFF = 6;
const KPN_VOLUME_UP = 10;
const KPN_CHANNEL_DOWN = 11;
const KPN_CHANNEL_UP = 12;
const ACTIVITIES = 13;

/** The second run's steps after the preamble. */
const PASS_STEPS: readonly Step[] = [
  { keys: ['Watch TV'], presses: [{ start: 'Kodi kijken' }] },
  { keys: ['Volume Up'], presses: [{ key: 'VolumeUp' }] },
  { keys: ['Play'], presses: [{ key: 'Play' }] },
  { keys: ['Listen to Music'], presses: [{ start: 'TV kijken' }] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
];

/** The places in `PASS_STEPS` of the switch to TV kijken and the All Off after it. */
const PASS_LISTEN = 3;
const PASS_ALL_OFF = 4;

/** The takeover's place of the Denon among the build's devices, and of the LG TV and the Kodi. */
const LG_TV = 0;
const DENON = 2;
const KODI = 4;

/** A tenth of a second, the unit a document and a configuration state a pause in, in milliseconds. */
const TENTH = 100;

/** A key of the document's, in an activity or a device: what it gives the key. */
interface Chosen {
  readonly key: string;
  readonly action: { readonly device?: string; readonly command?: string; readonly sequence?: string; readonly nothing?: true };
}

/** The keys the session's first document chooses in an activity or for a device, by its name. */
function chosenIn(kind: 'activities' | 'devices', name: string): readonly Chosen[] {

  const document = documentOf(DOCUMENT) as unknown as { [kind: string]: { name: string; keys?: Chosen[] }[] };

  return document[kind]!.find((one) => one.name === name)!.keys ?? [];

}

/** The codes of a start or end, without its pauses. */
const codesOf = (stated: readonly Stated[]): string[] => stated.filter((one): one is string => typeof one === 'string');

/** The places among a step's presses of the presses that are `code`. */
const placesOf = (heard: readonly (readonly string[])[], code: string): number[] => heard
  .map((codes, at) => (codes.includes(code) ? at : -1))
  .filter((at) => at >= 0);

/** The press of a run's step at `at`, by its place among the steps after the preamble. */
const pressOf = (run: Run, step: number, at: number) => run.steps[step + 1]!.presses[at]!;

/**
 * Whether a step's presses are the walk's, where the step is All Off after TV kijken: the end's code first and the
 * rest the walk's set, since where two power offs freed at the same moment fall is not read.
 */
function allOffAsWalked(
  heard: readonly (readonly string[])[],
  walked: WalkedCodes,
  end: string,
): boolean {
  return (heard[0] ?? []).includes(end) && asWalked(heard, { sent: walked.sent, heard: [end] });
}

/** Each step of a run held to the walk, the All Off after TV kijken held as `allOffAsWalked` holds it. */
function heldToWalk(
  document: string,
  run: string,
  steps: readonly Step[],
  allOffAfterTv: number,
): boolean[] {

  const built = builtOf(document);
  const c = parse(built);
  const heard = heardCodes(built, runOf(run));
  const walked = walkedCodes(c, steps);
  const end = codesOf(statedOf(c, 'TV kijken', 'end'))[0];

  return walked.map((step, at) => (at === allOffAfterTv && end !== undefined
    ? allOffAsWalked(heard[at]!, step, end)
    : asWalked(heard[at]!, step)));

}

/** Per step of a run, the frames the run holds, its presses and their repeats. */
const countedOf = (run: Run): number[] => run.steps.map((step) => step.presses.reduce((sum, one) => sum + 1 + one.repeats, 0));

test('the first run is the bench test\'s steps, every press a code the build stores, every step the walk\'s, and the log holds exactly its frames',
  lab.skipUnless(DOCUMENT, KEYS_RUN, LOG), () => {

    const built = builtOf(DOCUMENT);
    const run = runOf(KEYS_RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'Listen to Music, wait until the remote is done',
      'Channel Up',
      'Channel Down',
      'Guide',
      'All Off, wait until the remote is done',
      'Watch a Movie, wait until the remote is done',
      'All Off, wait until the remote is done',
      'Centre key under Devices, choose Plasma',
      'Menu',
      'Back, choose KPN',
      'Volume Up',
      'Channel Down',
      'Channel Up',
      'Back, Activities, right arrow',
    ]);
    assert.deepEqual(run.steps[0]!.presses, []);

    const heard = heardCodes(built, run);

    assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
    assert.deepEqual(heard.map((step) => step.length), [7, 1, 0, 2, 4, 6, 5, 0, 1, 0, 1, 0, 1, 0]);
    assert.deepEqual(heldToWalk(DOCUMENT, KEYS_RUN, KEYS_STEPS, TV_ALL_OFF), KEYS_STEPS.map(() => true));

    // The All Off after TV kijken held whole to the walk fails, on the order of the two power offs alone.
    const walked = walkedCodes(parse(built), KEYS_STEPS)[TV_ALL_OFF]!;

    assert.equal(asWalked(heard[TV_ALL_OFF]!, walked), false);
    assert.equal(asWalked(heard[TV_ALL_OFF]!, { sent: walked.sent, heard: [] }), true);
    assert.deepEqual(heardNames(documentOf(DOCUMENT), run)[TV_ALL_OFF], [
      'KPN 0',
      'Denon PowerOff or Denon PowerOff-MainZone',
      'LG TV PowerOff',
      'KPN PowerToggle',
    ]);

    // The log, over the run's window alone: per step the frames the run holds, its presses and their repeats.
    assert.deepEqual(framesInSteps(loggedFrames(LOG), run), countedOf(run));

  });

test('keys chosen in an activity sent the command, the sequence or nothing chosen; in device mode a key given another device\'s command sent it, one given nothing sent nothing, and the key beside them its own',
  lab.skipUnless(DOCUMENT, KEYS_RUN, LOG, BEFORE), () => {

    proves(31, ['harmony-600'], [
      'packages/bench/test/harmony-600-650-700/session-600-keys-runs.test.ts',
      'docs/test-notes/harmony-600.md#a-bench-session-of-nine-tests-7-december-2026',
    ]);
    proves(32, ['harmony-600'], [
      'packages/bench/test/harmony-600-650-700/session-600-keys-runs.test.ts',
      'docs/test-notes/harmony-600.md#a-bench-session-of-nine-tests-7-december-2026',
    ]);

    assert.deepEqual(chosenIn('activities', 'TV kijken'), [
      { key: 'ChannelUp', action: { device: 'Denon', command: 'Mute' } },
      { key: 'ChannelDown', action: { nothing: true } },
      { key: 'Guide', action: { sequence: 'Twice Mute' } },
    ]);
    assert.deepEqual(chosenIn('devices', 'KPN'), [
      { key: 'VolumeUp', action: { device: 'Denon', command: 'VolumeUp' } },
      { key: 'ChannelDown', action: { nothing: true } },
    ]);

    const run = runOf(KEYS_RUN);
    const names = heardNames(documentOf(DOCUMENT), run);
    const log = loggedFrames(LOG);

    assert.deepEqual(names[CHANNEL_UP], ['Denon Mute']);
    assert.deepEqual(names[CHANNEL_DOWN], []);
    assert.deepEqual(names[GUIDE], ['LG TV Mute', 'LG TV Mute']);
    assert.deepEqual(names[KPN_VOLUME_UP], ['Denon VolumeUp']);
    assert.deepEqual(names[KPN_CHANNEL_DOWN], []);

    // The two steps given nothing are silent by the log too, over the whole step.
    const inSteps = framesInSteps(log, run);

    assert.deepEqual([inSteps[CHANNEL_DOWN + 1], inSteps[KPN_CHANNEL_DOWN + 1]], [0, 0]);

    // Twice Mute's two Mutes: start to start by the receiver, the second press's opening frame after the first's.
    const guide = framesOfStep(log, run, GUIDE + 1);
    const starts = startsOf(guide);
    const opening = guide
      .map((frame, at) => (frame.repeatOf === undefined ? starts[at]! : -1))
      .filter((at) => at >= 0);

    assert.deepEqual(opening, [0, 332621]);

    // The KPN's Channel Up, chosen by nobody: the code the build before stores there too, its learned code, four frames.
    const kpnChannelUp = heardCodes(builtOf(DOCUMENT), run)[KPN_CHANNEL_UP]!;
    const before = parse(builtOf(BEFORE));
    const walkedBefore = walkedCodes(before, [{ keys: ['Channel Up'], presses: [{ device: 'KPN', key: 'ChannelUp' }] }])[0]!;

    assert.deepEqual(kpnChannelUp, [['3.14']]);
    assert.deepEqual(walkedBefore.sent, ['3.14']);
    assert.equal(framesOfPress(log, pressOf(run, KPN_CHANNEL_UP, 0)).length, 4);

  });

test('a step running a sequence at a start and at an end, and a pause and a command at a start and a command, a pause and a command at an end, each heard once where the build puts it, each pause at least what it states',
  lab.skipUnless(DOCUMENT, KEYS_RUN), () => {

    proves(30, ['harmony-600'], [
      'packages/bench/test/harmony-600-650-700/session-600-keys-runs.test.ts',
      'docs/test-notes/harmony-600.md#a-bench-session-of-nine-tests-7-december-2026',
    ]);

    const built = builtOf(DOCUMENT);
    const c = parse(built);
    const run = runOf(KEYS_RUN);
    const heard = heardCodes(built, run);
    const names = heardNames(documentOf(DOCUMENT), run);

    // The document's steps, a sequence opened, and the build's, the same pauses in tenths.
    assert.deepEqual(documentStepsOf(DOCUMENT, 'TV kijken', 'start'), ['KPN 1', 20, 'KPN 2']);
    assert.deepEqual(documentStepsOf(DOCUMENT, 'TV kijken', 'end'), ['KPN 0']);
    assert.deepEqual(documentStepsOf(DOCUMENT, 'Film kijken', 'start'), [30, 'Plasma Aspect']);
    assert.deepEqual(documentStepsOf(DOCUMENT, 'Film kijken', 'end'), ['Plasma Mute', 20, 'Plasma 3D']);

    const tv = { start: statedOf(c, 'TV kijken', 'start'), end: statedOf(c, 'TV kijken', 'end') };
    const film = { start: statedOf(c, 'Film kijken', 'start'), end: statedOf(c, 'Film kijken', 'end') };

    assert.deepEqual([tv.start, tv.end, film.start, film.end].map((one) => one.map((step) => typeof step)), [
      ['string', 'number', 'string'],
      ['string'],
      ['number', 'string'],
      ['string', 'number', 'string'],
    ]);
    assert.deepEqual([tv.start[1], film.start[0], film.end[1]], [20, 30, 20]);

    // TV kijken: the KPN's 1 and then its 2 once each in Listen to Music, the Denon's input between, the 0 first in All Off.
    const [one, two] = codesOf(tv.start);
    const [zero] = codesOf(tv.end);
    const first = placesOf(heard[LISTEN]!, one!);
    const second = placesOf(heard[LISTEN]!, two!);

    assert.deepEqual([first, second], [[3], [5]]);
    assert.deepEqual(names[LISTEN]!.slice(3, 6), ['KPN 1', 'Denon InputCbl/Sat', 'KPN 2']);
    assert.deepEqual(placesOf(heard[TV_ALL_OFF]!, zero!), [0]);
    assert.equal(names[TV_ALL_OFF]![0], 'KPN 0');

    const sequencePause = pressOf(run, LISTEN, second[0]!).atMs - pressOf(run, LISTEN, first[0]!).atMs;

    assert.equal(sequencePause, 4536);
    assert.ok(sequencePause >= (tv.start[1] as number) * TENTH);

    // Film kijken: the Aspect the start's last press after a silence of its pause; the Mute All Off's first, the 3D after.
    const [aspect] = codesOf(film.start);
    const [mute, threeD] = codesOf(film.end);

    assert.deepEqual(placesOf(heard[MOVIE]!, aspect!), [heard[MOVIE]!.length - 1]);
    assert.equal(names[MOVIE]!.at(-1), 'Plasma Aspect');

    const silence = pressOf(run, MOVIE, heard[MOVIE]!.length - 1).frame.gapUs! / 1000;

    assert.equal(silence, 3623);
    assert.ok(silence >= (film.start[0] as number) * TENTH);

    assert.deepEqual([placesOf(heard[MOVIE_ALL_OFF]!, mute!), placesOf(heard[MOVIE_ALL_OFF]!, threeD!)], [[0], [2]]);
    assert.deepEqual(names[MOVIE_ALL_OFF]!.slice(0, 3), ['Plasma Mute', 'Denon PowerOff or Denon PowerOff-MainZone', 'Plasma 3D']);

    const endPause = pressOf(run, MOVIE_ALL_OFF, 2).atMs - pressOf(run, MOVIE_ALL_OFF, 0).atMs;

    assert.equal(endPause, 4523);
    assert.ok(endPause >= (film.end[1] as number) * TENTH);

    // Each step's code once in the whole run.
    const own = [one, two, zero, aspect, mute, threeD];

    assert.equal(heard.flat().filter((codes) => own.some((code) => codes.includes(code!))).length, 6);

  });

test('the Denon a pass through device in Kodi kijken: switched on and to its input with no key of its own, Volume Up and Play sent to the devices of their roles, and left on going to TV kijken',
  lab.skipUnless(DOCUMENT, PASS_RUN, LOG), () => {

    proves(24, ['harmony-600'], [
      'packages/bench/test/harmony-600-650-700/session-600-keys-runs.test.ts',
      'docs/test-notes/harmony-600.md#a-bench-session-of-nine-tests-7-december-2026',
    ]);

    // The document: five devices in the activity's setup, the Denon on its Media Player input with no role.
    const document = documentOf(DOCUMENT) as unknown as {
      devices: unknown[];
      activities: { name: string; devices: { device: string; input?: string; roles: string[] }[] }[];
    };
    const kodiKijken = document.activities.find((one) => one.name === 'Kodi kijken')!;

    assert.equal(document.devices.length, 5);
    assert.deepEqual(kodiKijken.devices.find((one) => one.device === 'Denon'), { device: 'Denon', input: 'Media Player', roles: [] });

    // The build: the Denon among the activity's devices, switched on and its input set, and no key sending to it.
    const built = builtOf(DOCUMENT);
    const activity = beginTakeover(parse(built)).activities.find((one) => one.name === 'Kodi kijken')!;
    const keysTo = (device: number): number => activity.keys
      .filter((key) => key.steps.some((step) => 'device' in step && step.device === device))
      .length;

    assert.deepEqual([activity.devices, activity.switchesOn], [[LG_TV, KODI, DENON], [LG_TV, KODI, DENON]]);
    assert.deepEqual(activity.inputs.map((one) => one.device), [LG_TV, DENON]);
    assert.deepEqual([activity.keys.length, keysTo(KODI), keysTo(LG_TV), keysTo(DENON)], [38, 35, 3, 0]);

    // The run: the bench test's steps, every press a code of the build, every step the walk's, the log exactly its frames.
    const run = runOf(PASS_RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'Watch TV, wait until the remote is done',
      'Volume Up',
      'Play',
      'Listen to Music, wait until the remote is done',
      'All Off, wait until the remote is done',
    ]);
    assert.ok(heardCodes(built, run).flat().every((codes) => codes.length > 0), 'every press a code of the build');
    assert.deepEqual(heldToWalk(DOCUMENT, PASS_RUN, PASS_STEPS, PASS_ALL_OFF), PASS_STEPS.map(() => true));
    assert.deepEqual(framesInSteps(loggedFrames(LOG), run), countedOf(run));

    assert.deepEqual(heardNames(documentOf(DOCUMENT), run), [
      ['LG TV PowerOn', 'Kodi PowerToggle', 'Denon PowerOn or Denon PowerOn-MainZone', 'Denon InputMediaPlayer', 'LG TV InputHdmi3'],
      ['LG TV VolumeUp'],
      ['Kodi Play'],
      ['KPN PowerToggle', 'LG TV InputHdmi1', 'Denon InputCbl/Sat', 'KPN 1', 'Kodi PowerToggle', 'KPN 2'],
      ['KPN 0', 'Denon PowerOff or Denon PowerOff-MainZone', 'LG TV PowerOff', 'KPN PowerToggle'],
    ]);

    // Going to TV kijken, no power code of the LG TV or the Denon, which stay on: the switch's own codes alone.
    const switched = heardNames(documentOf(DOCUMENT), run)[PASS_LISTEN]!;

    assert.deepEqual(switched.filter((one) => /^(LG TV|Denon) Power/.test(one)), []);

  });

test('an activity switched off is left out of the build and named by the sync, and switched on in the next document it is the same activity, in its build, and its key started it',
  lab.skipUnless(DOCUMENT, DRY_RUN, JOURNAL, KEYS_RUN, LATER, LATER_RUN), () => {

    proves(92, ['harmony-600'], [
      'packages/bench/test/harmony-600-650-700/session-600-keys-runs.test.ts',
      'docs/test-notes/harmony-600.md#a-bench-session-of-nine-tests-7-december-2026',
    ]);

    type Activity = { name: string; enabled?: boolean };
    const document = documentOf(DOCUMENT) as unknown as { activities: Activity[] };

    assert.deepEqual(document.activities.map((one) => [one.name, one.enabled]), [
      ['TV kijken', undefined],
      ['Film kijken', undefined],
      ['Kodi kijken', undefined],
      ['Plasma kijken', false],
    ]);

    // The build holds every activity but it, and both syncs of the document, the dry run and the commit, said so.
    assert.deepEqual(activities(parse(builtOf(DOCUMENT))).map((one) => one.name), ['TV kijken', 'Film kijken', 'Kodi kijken']);

    assert.equal(committedJournal(DOCUMENT), text(JOURNAL));

    for (const journal of [text(DRY_RUN), text(JOURNAL)]) {
      assert.match(journal, /^sync: left out, switched off: activity Plasma kijken \(a4\)$/m);
    }

    // The list of activities was looked at in the run's last step, which sent nothing.
    assert.deepEqual(runOf(KEYS_RUN).steps[ACTIVITIES + 1]!.presses, []);

    // On again in the next document: the same activity but for the switch.
    const later = documentOf(LATER) as unknown as { activities: Activity[] };
    const off = document.activities.find((one) => one.name === 'Plasma kijken')!;
    const on = later.activities.find((one) => one.name === 'Plasma kijken')!;
    const { enabled: _switch, ...rest } = off;

    assert.equal(on.enabled, undefined);
    assert.deepEqual(on, rest);

    // Its build holds it, and Plasma kijken from the list started it as the walk of that build sends.
    const built = builtOf(LATER);
    const laterRun = runOf(LATER_RUN);
    const started = laterRun.steps.findIndex((one) => one.instruction.startsWith('Right arrow, Plasma kijken')) - 1;
    const steps: readonly Step[] = [
      { keys: ['Watch a Movie'], presses: [{ start: 'Film kijken' }] },
      { keys: ['Play'], presses: [{ key: 'Play' }] },
      { keys: ['All Off'], presses: [{ allOff: true }] },
      { keys: ['Watch TV'], presses: [] },
      { keys: ['Plasma kijken'], presses: [{ start: 'Plasma kijken' }] },
    ];

    assert.deepEqual(activities(parse(built)).map((one) => one.name), ['TV kijken', 'Film kijken', 'Plasma kijken']);
    assert.equal(started, 4);
    assert.ok(asWalked(heardCodes(built, laterRun)[started]!, walkedCodes(parse(built), steps)[started]!));
    assert.deepEqual(heardNames(documentOf(LATER), laterRun)[started], ['Plasma PowerOn', 'KPN PowerToggle', 'Plasma InputHdmi1']);

  });

test('the control: both runs judged by the build of the document before, with none of the changes, fail at every step a change is heard in and hold at the rest, and that build holds Plasma kijken',
  lab.skipUnless(DOCUMENT, KEYS_RUN, PASS_RUN, BEFORE), () => {

    const changedKeys = [LISTEN, CHANNEL_UP, CHANNEL_DOWN, GUIDE, TV_ALL_OFF, MOVIE, MOVIE_ALL_OFF, KPN_VOLUME_UP, KPN_CHANNEL_DOWN];
    const changedPass = [0, PASS_LISTEN, PASS_ALL_OFF];

    assert.deepEqual(heldToWalk(BEFORE, KEYS_RUN, KEYS_STEPS, TV_ALL_OFF), KEYS_STEPS.map((_, at) => !changedKeys.includes(at)));
    assert.deepEqual(heldToWalk(BEFORE, PASS_RUN, PASS_STEPS, PASS_ALL_OFF), PASS_STEPS.map((_, at) => !changedPass.includes(at)));
    assert.ok(activities(parse(builtOf(BEFORE))).some((one) => one.name === 'Plasma kijken'));

  });
