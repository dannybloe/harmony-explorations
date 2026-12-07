/**
 * A device and an activity removed through the toolkit, a repeat count and four delays stated and taken out again, and
 * a delay changed on the remote with Help held, as they ran on a Harmony 600: bench tests four to seven of a session of
 * nine on the bench unit, on two documents each synced through its adoption record and run on the infrared monitor.
 *
 * **What was run.** The lab's `work/bench-600-session/h600-session-a.json`, the session's first document, which
 * `session-600-keys-runs.test.ts` describes, and `h600-session-b.json`, made from it by the folder's `make-docs.ts`
 * through the toolkit: Plasma kijken switched on again, the Kodi removed and then Kodi kijken, and the timing A states
 * taken out of the Plasma, the Denon and the LG TV, so each is its definition's. Each build is kept beside its document.
 * A states the Plasma's repeat count at 5 and its power on delay at 9.0 s, the Denon's delay between devices at 2.0 s
 * and after an input change at 4.0 s, and the LG TV's delay between commands at 1.5 s; B's build holds the definitions'
 * 3, 5.0 s, 0.5 s, 1.0 s and 0.1 s. The bench tests, all in `irtests/done/`, each by its title:
 *
 * * on A, "Harmony 600, keys chosen, steps at a start and an end, and a repeat count", `600-keys-and-steps.json`, whose
 *   Watch a Movie and Listen to Music are read here, and "Harmony 600, a device's wait after a start, stated",
 *   `600-wait-stated.json`, two of whose four runs are read: Listen to Music with Guide pressed on through it, then Watch
 *   TV and Listen to Music from there with Volume Up pressed on through it. Its first run heard nothing and its third
 *   heard the start and no Mute; both were left at the bench and are not read;
 * * on B, "Harmony 600, a device and an activity removed, an activity switched on again, and a count and delays back to
 *   their defaults", `600-removals.json`; "Harmony 600, a device's wait after a start, back to its default",
 *   `600-wait-default.json`, the last of its three runs, from everything off; and "Harmony 600, a delay changed with
 *   Help held", `600-delay-fixing.json`, with a dry run of B on the cable twice inside it, each journal kept beside B.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The removals are the toolkit's**, R13 and R26: A with Plasma kijken switched on, `recipe.remove` of the Kodi and
 *    then of Kodi kijken, and the three devices' timing put back, is B but for its description. The removal of the Kodi
 *    said which activities used it and marked them as needing attention, Play in Film kijken among the keys that now
 *    send nothing. The 600 builds no favourite channels, so a removal has none to settle on it.
 * 2. **B's build holds neither**, and no code of the Kodi was heard in its run: every press, matched against A's build,
 *    which holds the Kodi, is another device's code, where A's run heard the Kodi's power at Watch a Movie and All Off.
 *    Play in Film kijken sent nothing, and so did Watch TV, Kodi kijken's key: no opening frame in the monitor's log in
 *    either step, a second file written by another path.
 * 3. **Every press of B's run is a code the build stores and every step is what the takeover walk of the build sends**,
 *    with one measured beside it: All Off from Plasma kijken sent the Plasma's power off and the KPN's power toggle as the
 *    walk does, and the run filed the toggle in the next step, marked started 138 ms before it was heard; the two steps
 *    are held together.
 * 4. **The repeat count**, R17: A's build writes 5 into the Plasma's commands, a first block of five frames, and B's the
 *    definition's 3, the key's record reading the count back and a step's one block copy of it stating none; the power
 *    codes a start and an All Off send hold seven frames and no count in both, their key's copy the count. In the
 *    monitor's log each of the Plasma's commands was heard as that many frames, five in A's run and three in B's, its
 *    power codes as seven in both, and the Denon's power codes, a device stating no count, as six in both. **The notes
 *    said B's first power off of the Plasma was heard in two frames, not settled**: the run filed two because the next
 *    step was marked started inside the code, and the log holds all seven, five of them in that next step, each a
 *    repeat of the same press; the notes are corrected in place.
 * 5. **Three of the four delays moved with the document**, R16, each read off both builds by the takeover and each
 *    interval at least the delay its build states:
 *    * **the power on delay**, 9.0 s against 5.0 s: from the Plasma's PowerOn to its input, start to start by the host,
 *      10681 ms in A's run and 6628 ms in B's, 4053 ms apart where the delays differ by 4000;
 *    * **the delay between devices**, 2.0 s against 0.5 s: the silence the receiver read in front of the Denon's PowerOn,
 *      after the KPN's power toggle, in Listen to Music from everything off, 2137 ms in A and 633 ms in B, 1504 ms apart
 *      where the delays differ by 1500;
 *    * **the delay between commands**, 1.5 s against 0.1 s: with Guide pressed on through Listen to Music from everything
 *      off, the silence in front of the LG TV's first Mute after its input, the start's last code, 3790 ms in A and
 *      2385 ms in B, 1405 ms apart where the delays differ by 1400. The presses made while the start ran were held and
 *      sent together after it, in B two presses, four Mutes back to back, so the first Mute's moment is the remote's
 *      and not a finger's.
 *
 *    Each difference is held within a tenth of a second, the unit a configuration states a delay in: what the remote
 *    adds of its own, about 2.3 s after a start, is in both runs and falls out of the difference. Why it adds it is
 *    measured and not explained.
 *
 *    **The fourth, the delay after an input change, was heard at the stated 4.0 s alone**: with Volume Up pressed once a
 *    second on through Listen to Music from Kodi kijken, the Denon's first VolumeUp came 6844 ms and 6773 ms after its
 *    input in A's two runs, and B holds no start that ends with the Denon's input, so there is no run at another value
 *    to hold it against, and a press once a second places the first one sent only to within a second. With Guide pressed
 *    on from about eight seconds into Listen to Music, in A's first run read here, nothing was sent at all.
 * 6. **A delay changed with Help held**, on the remote: the Plasma's power on delay lowered from 5.0 s to 3.0 s in the
 *    delay fixing menu. Its input came 6631 ms after its PowerOn before, 5440 ms after the change and again after the
 *    batteries were taken out and put back, and 6623 ms after Set to default; at 3.0 s the input went out after the
 *    Denon's input, 657 ms behind it. The dry run between read the delay saved on the remote and reported it against the
 *    document's 5.0 s; the dry run after Set to default read the Plasma's power on delay saved at 5.0 s and its delay
 *    between devices at 0.5 s, the definition's two, and reported nothing differing. No step of the menu sent anything,
 *    by the run and by the log.
 *
 * **The control**: B's run matched against A's build, which holds the Kodi, finds no code of it where A's own run finds
 * the Kodi's power twice; each delay's interval in A's run against B's, which hold different delays, differs by the
 * difference stated, and the frames of a press follow the count of the build it ran on.
 *
 * **What would have falsified it**: a code of the Kodi heard, or anything sent by Play or Watch TV; the Kodi or Kodi
 * kijken in B's build; B differing from the toolkit's removal; a Plasma command heard as other than its build's count,
 * or the count reaching the power codes; an interval that did not move with the delay stated; the delay changed with
 * Help held not heard, or not kept across the batteries, or not reported by the sync.
 *
 * **What this does not show**: the delay after an input change against another value, so whether the remote waits it
 * is open; why the remote adds about 2.3 s after a start, or why a step's pause comes out longer than stated; how the
 * menu's screens looked, seen at the bench; any model but the 600.
 *
 * **Sources checked first**: the session's test notes, `docs/test-notes/harmony-600.md`, "A bench session of nine
 * tests"; the session's `README.md` and each document's `.inspect.txt` in the lab, the predictions;
 * `reference/remotes/harmony-600/features.md` on delays and the delay fixing menu, and the architecture's `memory.md` on
 * the settings store; the Harmony 650's `removals-runs.test.ts`, `repeat-count-runs.test.ts` and
 * `keys-and-delays-runs.test.ts`, whose shapes this follows. Logitech's client was not consulted: the question is what a
 * configuration of ours does on a remote. **Which architectures**: the Harmony 600 on application 0.2, one unit, one run
 * of each but the stated wait, run twice; the 650 ran the same removals, count and delays, its own tests.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and lengths.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  activities,
  beginTakeover,
  devices,
  parse,
  recipe,
  type Recipe,
} from '@freeharmony-sdk/config/node';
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
  framesInSteps,
  framesOfPress,
  framesOfStep,
  heardCodes,
  heardNames,
  loggedFrames,
  recordAt,
  runOf,
  shapes,
  text,
  walkedCodes,
} from './runs650.ts';

const A = 'h600_session_a_document';
const B = 'h600_session_b_document';
/** The monitor's log every run here was filed from, shared with other sessions: only each run's window of it is read. */
const LOG = 'tuned_and_help_monitor_log';

/** The runs, each on its document. */
const KEYS_RUN = 'h600_session_keys_run';
const WAIT_STATED_RUN = 'h600_session_wait_stated_run';
const WAIT_STATED_AGAIN_RUN = 'h600_session_wait_stated_again_run';
const REMOVALS_RUN = 'h600_session_removals_run';
const WAIT_DEFAULT_RUN = 'h600_session_wait_default_run';
const DELAY_FIXING_RUN = 'h600_session_delay_fixing_run';

/** B's dry run and committed sync, before its runs. */
const B_DRY_RUN = 'h600_session_b_dry_run_journal';
const B_JOURNAL = 'h600_session_b_journal';

/** The dry runs of B inside the delay fixing run, after the change and after Set to default. */
const CHANGED_JOURNAL = 'h600_session_b_delay_changed_journal';
const DEFAULT_JOURNAL = 'h600_session_b_delay_default_journal';

/** The removals run's steps after the preamble, as the walk reads them; a step that only looks has no press. */
const REMOVALS_STEPS: readonly Step[] = [
  { keys: ['Watch a Movie'], presses: [{ start: 'Film kijken' }] },
  { keys: ['Play'], presses: [{ key: 'Play' }] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
  { keys: ['Watch TV'], presses: [] },
  { keys: ['Right arrow', 'Plasma kijken'], presses: [{ start: 'Plasma kijken' }] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
  { keys: ['Devices'], presses: [] },
  { keys: ['Plasma', 'Menu'], presses: [{ device: 'Plasma', key: 'Menu' }] },
  { keys: ['Back', 'Activities', 'Right arrow'], presses: [] },
];

/** The places in `REMOVALS_STEPS` of Watch a Movie, Play, the first All Off, Watch TV and the All Off from Plasma kijken. */
const MOVIE = 0;
const PLAY = 1;
const FIRST_ALL_OFF = 2;
const WATCH_TV = 3;
const PLASMA_ALL_OFF = 5;

/** A tenth of a second, the unit a configuration states a delay in, in milliseconds. */
const TENTH = 100;

/** The Plasma's commands both runs sent, by the document's names, and its power codes. */
const COMMANDS = ['Plasma InputHdmi2', 'Plasma Aspect', 'Plasma Mute', 'Plasma 3D', 'Plasma Menu'];
const POWER = ['Plasma PowerOn', 'Plasma PowerOff'];
const DENON_POWER = ['Denon PowerOn or Denon PowerOn-MainZone', 'Denon PowerOff or Denon PowerOff-MainZone'];

/** A device's delays as the takeover reads them off a build. */
function timingOf(built: Uint8Array, device: string): Record<string, number> {

  const found = beginTakeover(parse(built)).devices.find((one) => one.name === device);
  assert.ok(found?.timing !== undefined, `${device}'s timing is read`);

  return { ...found.timing };

}

/** The place of the press named `name` among a step's presses, by its place among the steps after the preamble. */
function placeOf(
  names: readonly (readonly string[])[],
  step: number,
  name: string,
): number {

  const at = names[step]!.indexOf(name);
  assert.ok(at >= 0, `${name} in step ${step}`);

  return at;

}

/** A run's step after the preamble whose instruction starts with `instruction`, the first or the `nth` such. */
function stepOf(
  run: Run,
  instruction: string,
  nth = 0,
): number {

  const found = run.steps
    .map((step, at) => (step.instruction.startsWith(instruction) ? at - 1 : -1))
    .filter((at) => at >= 0);
  assert.ok(found.length > nth, `${instruction} in the run`);

  return found[nth]!;

}

/** From one named press to another in a step, start to start by the host's clock, in milliseconds. */
function between(
  document: string,
  run: Run,
  step: number,
  from: string,
  to: string,
): number {

  const names = heardNames(documentOf(document), run);
  const presses = run.steps[step + 1]!.presses;

  return presses[placeOf(names, step, to)]!.atMs - presses[placeOf(names, step, from)]!.atMs;

}

/** The silence the receiver read in front of the first press named `name` in a step, in milliseconds. */
function silenceBefore(
  document: string,
  run: Run,
  step: number,
  name: string,
): number {

  const names = heardNames(documentOf(document), run);

  return run.steps[step + 1]!.presses[placeOf(names, step, name)]!.frame.gapUs! / 1000;

}

/** Every press of a run as the document's name for it and the number of frames the log holds for it. */
function framesByName(document: string, run: string): [string, number][] {

  const log = loggedFrames(LOG);
  const read = runOf(run);
  const names = heardNames(documentOf(document), read).flat();

  return read.steps
    .slice(1)
    .flatMap((step) => step.presses)
    .map((press, at): [string, number] => [names[at]!, framesOfPress(log, press).length]);

}

/** The frames of each press named in `wanted`, in the order heard. */
const framesOf = (heard: readonly [string, number][], wanted: readonly string[]): [string, number][] => heard
  .filter((one) => wanted.includes(one[0]));

test('the toolkit\'s removal of a device and an activity, built and run: the activities that used the device marked, neither in the build, no code of the device heard and its keys sending nothing',
  lab.skipUnless(A, B, KEYS_RUN, REMOVALS_RUN, LOG), () => {

    proves(13, ['harmony-600'], [
      'packages/bench/test/harmony-600-650-700/session-600-removals-delays-runs.test.ts',
      'docs/test-notes/harmony-600.md#a-bench-session-of-nine-tests-7-december-2026',
    ]);
    proves(26, ['harmony-600'], [
      'packages/bench/test/harmony-600-650-700/session-600-removals-delays-runs.test.ts',
      'docs/test-notes/harmony-600.md#a-bench-session-of-nine-tests-7-december-2026',
    ]);

    // A with Plasma kijken on again, the Kodi removed and then Kodi kijken, and the timing back: B but its description.
    const a = recipe.open(documentOf(A) as unknown as Recipe);
    const idOf = (kind: 'devices' | 'activities', name: string): string => a[kind].find((one) => one.name === name)!.id!;
    const switchedOn = recipe.setActivity(a, idOf('activities', 'Plasma kijken'), { enabled: true }).document;
    const withoutKodi = recipe.remove(switchedOn, { device: idOf('devices', 'Kodi') });
    const removed = recipe.remove(withoutKodi.document, { activity: idOf('activities', 'Kodi kijken') });
    const timed = ['Plasma', 'Denon', 'LG TV'].reduce(
      (document, name) => recipe.setDevice(document, idOf('devices', name), { timing: 'default' }).document,
      removed.document,
    );
    const withoutAbout = (document: unknown): unknown => {

      const copy = JSON.parse(JSON.stringify(document)) as { about?: unknown };
      delete copy.about;

      return copy;

    };

    assert.deepEqual(withoutAbout(timed), withoutAbout(documentOf(B)));

    // What the removal of the Kodi said: the two activities that used it, each marked; and Play in Film kijken.
    const marked = withoutKodi.effects
      .map((one) => one.message)
      .filter((one) => one.includes('needs attention'))
      .map((one) => one.split(' needs attention')[0]);

    assert.deepEqual(marked, ['activity Film kijken', 'activity Kodi kijken']);

    const b = recipe.open(documentOf(B) as unknown as Recipe);
    const film = b.activities.find((one) => one.name === 'Film kijken')!;
    const play = film.attention![0]!.keys!.find((one) => one.key === 'Play')!;

    assert.deepEqual(b.activities.map((one) => [one.name, (one.attention ?? []).map((mark) => mark.happened)]), [
      ['TV kijken', []],
      ['Film kijken', ['device-removed']],
      ['Plasma kijken', []],
    ]);
    assert.deepEqual([play.was, play.now], [{ device: 'Kodi', command: 'Play' }, { nothing: true }]);

    // B's build holds A's devices but the Kodi and its activities but Kodi kijken, with Plasma kijken on again.
    const builtA = builtOf(A);
    const builtB = builtOf(B);

    assert.deepEqual(devices(parse(builtB)).map((one) => one.name), devices(parse(builtA)).map((one) => one.name).filter((one) => one !== 'Kodi'));
    assert.deepEqual(activities(parse(builtB)).map((one) => one.name), ['TV kijken', 'Film kijken', 'Plasma kijken']);
    assert.deepEqual(activities(parse(builtA)).map((one) => one.name), ['TV kijken', 'Film kijken', 'Kodi kijken']);

    // No press of B's run is a code of the Kodi, matched against A's build, which holds it; A's own run heard it twice.
    const kodiGroup = devices(parse(builtA)).find((one) => one.name === 'Kodi')!.group;
    const ofKodi = (codes: readonly string[]): boolean => codes.some((one) => Number(one.split('.')[0]) === kodiGroup);
    const run = runOf(REMOVALS_RUN);
    const heardByA = heardCodes(builtA, run).flat();

    assert.equal(heardByA.length, 15);
    assert.ok(heardByA.every((codes) => codes.length > 0 && !ofKodi(codes)));
    assert.deepEqual(heardCodes(builtA, runOf(KEYS_RUN)).map((step) => step.filter(ofKodi).length), [0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0]);

    // Play and Watch TV: no press, and no opening frame in the log; Watch TV's frames are the power off's before it.
    const log = loggedFrames(LOG);
    const opening = (at: number) => framesOfStep(log, run, at + 1).filter((frame) => frame.repeatOf === undefined);
    const powerOff = run.steps[FIRST_ALL_OFF + 1]!.presses.at(-1)!;

    assert.deepEqual([run.steps[PLAY + 1]!.presses, run.steps[WATCH_TV + 1]!.presses], [[], []]);
    assert.deepEqual([opening(PLAY).length, opening(WATCH_TV).length], [0, 0]);
    assert.deepEqual(framesOfStep(log, run, WATCH_TV + 1).map((frame) => frame.repeatOf), Array(5).fill(powerOff.frame.seq));

  });

test('the removals run is the bench test\'s steps, every press a code the build stores and every step the walk\'s, the All Off from Plasma kijken and the step after it held together',
  lab.skipUnless(B, REMOVALS_RUN, LOG), () => {

    const built = builtOf(B);
    const run = runOf(REMOVALS_RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'Watch a Movie, wait until the remote is done',
      'Play',
      'All Off, wait until the remote is done',
      'Watch TV',
      'Right arrow, Plasma kijken, wait until the remote is done',
      'All Off, wait until the remote is done',
      'Centre key under Devices',
      'Plasma, Menu',
      'Back, Activities, right arrow',
    ]);

    const heard = heardCodes(built, run);
    const walked = walkedCodes(parse(built), REMOVALS_STEPS);

    assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
    assert.deepEqual(heard.map((step) => step.length), [5, 0, 4, 0, 3, 1, 1, 1, 0]);

    // The two steps apart, and together: the KPN's toggle of the All Off filed in the step marked started before it.
    const held = walked.map((step, at) => asWalked(heard[at]!, step));
    const together = asWalked([...heard[PLASMA_ALL_OFF]!, ...heard[PLASMA_ALL_OFF + 1]!], walked[PLASMA_ALL_OFF]!);
    const toggle = run.steps[PLASMA_ALL_OFF + 2]!.presses[0]!;

    assert.deepEqual(held, REMOVALS_STEPS.map((_, at) => at !== PLASMA_ALL_OFF && at !== PLASMA_ALL_OFF + 1));
    assert.ok(together);
    assert.equal(toggle.atMs - run.steps[PLASMA_ALL_OFF + 2]!.startedMs, 138);
    assert.deepEqual(heardNames(documentOf(B), run)[PLASMA_ALL_OFF + 1], ['KPN PowerToggle']);

    // The log over the run's window: the run's frames step for step, and in Watch TV the five frames of the power off
    // before it that the run did not count, its step marked started inside the code.
    const counted = run.steps.map((step) => step.presses.reduce((sum, one) => sum + 1 + one.repeats, 0));

    assert.deepEqual(counted, [0, 22, 0, 14, 0, 12, 7, 2, 3, 0]);
    assert.deepEqual(framesInSteps(loggedFrames(LOG), run), [0, 22, 0, 14, 5, 12, 7, 2, 3, 0]);

  });

test('the repeat count: A\'s build writes 5 into the Plasma\'s commands and B\'s the definition\'s 3, each heard as that many frames, the power codes and another device\'s as before',
  lab.skipUnless(A, B, KEYS_RUN, REMOVALS_RUN, LOG), () => {

    proves(17, ['harmony-600'], [
      'packages/bench/test/harmony-600-650-700/session-600-removals-delays-runs.test.ts',
      'docs/test-notes/harmony-600.md#a-bench-session-of-nine-tests-7-december-2026',
    ]);

    const documentA = documentOf(A) as unknown as { devices: { name: string; timing?: Record<string, number> }[] };
    const documentB = documentOf(B) as unknown as { devices: { name: string; timing?: Record<string, number> }[] };

    assert.equal(documentA.devices.find((one) => one.name === 'Plasma')!.timing!['pressMinRepeats'], 5);
    assert.equal(documentB.devices.find((one) => one.name === 'Plasma')!.timing, undefined);

    for (const [document, run, count] of [[A, KEYS_RUN, 5], [B, REMOVALS_RUN, 3]] as const) {

      // The build: every record a command's press can be, its first block as many frames as the count; the key's own
      // record, which holds a held block too, reads the count back, where a step's one block copy of it states none.
      const built = builtOf(document);
      const names = heardNames(documentOf(document), runOf(run)).flat();
      const codes = heardCodes(built, runOf(run)).flat();
      const recordsOf = (name: string) => codes[names.indexOf(name)]!.map((one) => {

        const [group, code] = one.split('.').map(Number);

        return recordAt(built, group!, code!);

      });

      for (const name of COMMANDS) {

        const records = recordsOf(name);
        const keys = records.filter((one) => one.held.length > 0);

        assert.ok(records.every((one) => shapes(one.once).length === count), `${document} ${name}`);
        assert.ok(keys.length === 1 && keys[0]!.count === count, `${document} ${name}`);

      }

      // A power code's press opens as two records do, the power code a start and an All Off send, which the walk names,
      // and the key's and screen's copy, which the count reaches; the press is the one the walk sends.
      const walked = walkedCodes(parse(built), [
        { keys: ['Watch a Movie'], presses: [{ start: 'Film kijken' }] },
        { keys: ['All Off'], presses: [{ allOff: true }] },
      ]).flatMap((step) => step.sent);
      const sentOf = (name: string) => {

        const found = codes[names.indexOf(name)]!.filter((one) => walked.includes(one));
        assert.equal(found.length, 1, `${document} ${name}: one code the walk sends`);

        const [group, code] = found[0]!.split('.').map(Number);

        return recordAt(built, group!, code!);

      };

      assert.deepEqual(POWER.map((name) => shapes(sentOf(name).once).length), [7, 7], document);
      assert.deepEqual(POWER.map((name) => sentOf(name).count), [undefined, undefined], document);
      assert.deepEqual(POWER.map((name) => recordsOf(name).map((one) => shapes(one.once).length)), [[count, 7], [count, 7]], document);

    }

    // The log: each command as many frames as its build's count, the power codes seven, the Denon's six, in both runs.
    const a = framesByName(A, KEYS_RUN);
    const b = framesByName(B, REMOVALS_RUN);

    assert.deepEqual(framesOf(a, COMMANDS), [
      ['Plasma InputHdmi2', 5],
      ['Plasma Aspect', 5],
      ['Plasma Mute', 5],
      ['Plasma 3D', 5],
      ['Plasma Menu', 5],
    ]);
    assert.deepEqual(framesOf(b, COMMANDS), [
      ['Plasma InputHdmi2', 3],
      ['Plasma Aspect', 3],
      ['Plasma Mute', 3],
      ['Plasma 3D', 3],
      ['Plasma Menu', 3],
    ]);
    assert.deepEqual(framesOf(a, POWER), [['Plasma PowerOn', 7], ['Plasma PowerOff', 7]]);
    assert.deepEqual(framesOf(b, POWER), [['Plasma PowerOn', 7], ['Plasma PowerOff', 7], ['Plasma PowerOn', 7], ['Plasma PowerOff', 7]]);
    assert.ok([...framesOf(a, DENON_POWER), ...framesOf(b, DENON_POWER)].every((one) => one[1] === 6));

    // B's first power off of the Plasma: two frames by the run, seven by the log, five in the step marked after it.
    const run = runOf(REMOVALS_RUN);
    const powerOff = run.steps[FIRST_ALL_OFF + 1]!.presses.at(-1)!;

    assert.equal(powerOff.repeats + 1, 2);
    assert.equal(framesOfPress(loggedFrames(LOG), powerOff).length, 7);

  });

test('three delays stated in A and the definitions\' in B, read off each build, and each interval heard moved with the delay; the delay after an input change heard at its stated value alone',
  lab.skipUnless(A, B, KEYS_RUN, WAIT_STATED_RUN, WAIT_STATED_AGAIN_RUN, REMOVALS_RUN, WAIT_DEFAULT_RUN), () => {

    // The builds' delays, read off them: A's the document's, B's the definitions'.
    const [builtA, builtB] = [builtOf(A), builtOf(B)];

    assert.deepEqual([timingOf(builtA, 'Plasma')['powerOnDelay'], timingOf(builtB, 'Plasma')['powerOnDelay']], [9000, 5000]);
    assert.deepEqual([timingOf(builtA, 'Denon')['interDeviceDelay'], timingOf(builtB, 'Denon')['interDeviceDelay']], [2000, 500]);
    assert.deepEqual([timingOf(builtA, 'LG TV')['interKeyDelay'], timingOf(builtB, 'LG TV')['interKeyDelay']], [1500, 100]);
    assert.deepEqual([timingOf(builtA, 'Denon')['inputDelay'], timingOf(builtB, 'Denon')['inputDelay']], [4000, 1000]);

    const within = (heard: readonly number[], stated: readonly number[]): boolean => heard.every((one, at) => one >= stated[at]!)
      && Math.abs(heard[0]! - heard[1]! - (stated[0]! - stated[1]!)) < TENTH;

    // The power on delay: from the Plasma's PowerOn to its input in Watch a Movie, start to start.
    const keys = runOf(KEYS_RUN);
    const removals = runOf(REMOVALS_RUN);
    const powerOn = [
      between(A, keys, stepOf(keys, 'Watch a Movie'), 'Plasma PowerOn', 'Plasma InputHdmi2'),
      between(B, removals, stepOf(removals, 'Watch a Movie'), 'Plasma PowerOn', 'Plasma InputHdmi2'),
    ];

    assert.deepEqual(powerOn, [10681, 6628]);
    assert.ok(within(powerOn, [9000, 5000]));

    // The delay between devices: the silence in front of the Denon's PowerOn, after the KPN's toggle, in Listen to Music.
    const waitDefault = runOf(WAIT_DEFAULT_RUN);
    const denonOn = 'Denon PowerOn or Denon PowerOn-MainZone';
    const afterKpn = (document: string, run: Run): string => {

      const names = heardNames(documentOf(document), run)[0]!;

      return names[placeOf([names], 0, denonOn) - 1]!;

    };
    const betweenDevices = [
      silenceBefore(A, keys, stepOf(keys, 'Listen to Music'), denonOn),
      silenceBefore(B, waitDefault, stepOf(waitDefault, 'Listen to Music'), denonOn),
    ];

    assert.deepEqual([afterKpn(A, keys), afterKpn(B, waitDefault)], ['KPN PowerToggle', 'KPN PowerToggle']);
    assert.deepEqual(betweenDevices, [2137, 633]);
    assert.ok(within(betweenDevices, [2000, 500]));

    // The delay between commands: the silence in front of the LG TV's first Mute after its input, the start's last code.
    const stated = runOf(WAIT_STATED_AGAIN_RUN);
    const names = {
      stated: heardNames(documentOf(A), stated)[0]!,
      default: heardNames(documentOf(B), waitDefault)[0]!,
    };
    const betweenCommands = [
      silenceBefore(A, stated, 0, 'LG TV Mute'),
      silenceBefore(B, waitDefault, 0, 'LG TV Mute'),
    ];

    assert.deepEqual([names.stated.indexOf('LG TV Mute'), names.default.indexOf('LG TV Mute')], [7, 7]);
    assert.deepEqual([names.stated[6], names.default[6]], ['LG TV InputHdmi1', 'LG TV InputHdmi1']);
    assert.deepEqual(betweenCommands, [3790, 2385]);
    assert.ok(within(betweenCommands, [1500, 100]));

    // The presses held during B's start went out together after it: four Mutes, two presses of Twice Mute, back to back.
    const mutes = waitDefault.steps[1]!.presses.slice(7);

    assert.deepEqual(mutes.map((one) => one.frame.gapUs), [2385000, 213000, 213000, 214000]);
    assert.equal(names.stated.filter((one) => one === 'LG TV Mute').length, 2);

    // The delay after an input change: from the Denon's input to its first VolumeUp, in A's two runs, nothing to hold
    // them against.
    const once = runOf(WAIT_STATED_RUN);
    const afterInput = [once, stated].map((run) => between(A, run, stepOf(run, 'Listen to Music', 1), 'Denon InputCbl/Sat', 'Denon VolumeUp'));

    assert.deepEqual(afterInput, [6844, 6773]);
    assert.ok(afterInput.every((one) => one >= timingOf(builtA, 'Denon')['inputDelay']!));

    // Guide pressed on from about eight seconds into Listen to Music in the first of them: nothing past the start.
    assert.deepEqual(heardNames(documentOf(A), once)[0], [
      'LG TV PowerOn',
      'KPN PowerToggle',
      'Denon PowerOn or Denon PowerOn-MainZone',
      'KPN 1',
      'Denon InputCbl/Sat',
      'KPN 2',
      'LG TV InputHdmi1',
    ]);

  });

test('a delay changed with Help held: the Plasma\'s power on delay heard shorter, kept across the batteries, read back and reported by a sync, and heard as before after Set to default',
  lab.skipUnless(B, DELAY_FIXING_RUN, CHANGED_JOURNAL, DEFAULT_JOURNAL, B_DRY_RUN, B_JOURNAL, LOG), () => {

    const run = runOf(DELAY_FIXING_RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'All Off, wait until the remote is done',
      'Watch a Movie, wait until the remote is done',
      'All Off, wait until the remote is done',
      'Help, held until the screen changes',
      'Yes',
      'Plasma',
      'Change Delay',
      'Power On Delay',
      '-',
      '-',
      'Done',
      'Back',
      'Back',
      'Exit',
      'Watch a Movie, wait until the remote is done',
      'All Off, wait until the remote is done',
      'Batteries out and back in',
      'Watch a Movie, wait until the remote is done',
      'All Off, wait until the remote is done',
      'Onto the cable: a dry run sync of the same document',
      PREAMBLE,
      'Help, held until the screen changes',
      'Yes',
      'Plasma',
      'Set to default',
      'OK',
      'Back',
      'Exit',
      'Watch a Movie, wait until the remote is done',
      'All Off, wait until the remote is done',
      'Onto the cable: a dry run sync of the same document',
    ]);

    // Every press a code of the build, each Watch a Movie and All Off the walk's.
    const built = builtOf(B);
    const heard = heardCodes(built, run);
    const movies = [0, 1, 2, 3].map((nth) => stepOf(run, 'Watch a Movie', nth));
    const allOffs = movies.map((at) => at + 1);
    const walked = walkedCodes(parse(built), [
      { keys: ['Watch a Movie'], presses: [{ start: 'Film kijken' }] },
      { keys: ['All Off'], presses: [{ allOff: true }] },
    ]);

    assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
    assert.ok(movies.every((at) => asWalked(heard[at]!, walked[0]!)));
    assert.ok(allOffs.every((at) => asWalked(heard[at]!, walked[1]!)));

    // No step of the menu sent anything, by the run and by the log, nor the first All Off, everything off already, the
    // two dry runs and the second preamble: 23 steps. The one frame in the first dry run's step is a repeat of the
    // power off before it.
    const log = loggedFrames(LOG);
    const quiet = run.steps
      .map((_, at) => at)
      .filter((at) => at > 0 && !movies.includes(at - 1) && !allOffs.includes(at - 1));
    const opening = quiet.map((at) => framesOfStep(log, run, at).filter((frame) => frame.repeatOf === undefined).length);

    assert.equal(quiet.length, 23);
    assert.deepEqual(quiet.map((at) => run.steps[at]!.presses.length), quiet.map(() => 0));
    assert.deepEqual(opening, quiet.map(() => 0));

    // From the Plasma's PowerOn to its input: before the change, after it, after the batteries, after Set to default.
    const intervals = movies.map((at) => between(B, run, at, 'Plasma PowerOn', 'Plasma InputHdmi2'));

    // Each at least the delay in force: the build's before the change and after Set to default, the saved one between,
    // as the dry run after the change read it off the remote in tenths.
    const saved = Number(/^saved delays: power on key 2 (\d+) tenths$/m.exec(text(CHANGED_JOURNAL))![1]) * TENTH;
    const stated = timingOf(built, 'Plasma')['powerOnDelay']!;

    assert.deepEqual(intervals, [6631, 5440, 5440, 6623]);
    assert.deepEqual([saved, stated], [3000, 5000]);
    assert.ok([stated, saved, saved, stated].every((delay, at) => intervals[at]! >= delay));

    // At 3.0 s the Plasma's input went out after the Denon's input, the code before it.
    const names = heardNames(documentOf(B), run);

    assert.deepEqual(names[movies[1]!]!.slice(2, 4), ['Denon InputMediaPlayer', 'Plasma InputHdmi2']);
    assert.equal(silenceBefore(B, run, movies[1]!, 'Plasma InputHdmi2'), 657);

    // The two dry runs: the delay saved on the remote, reported against the document; then the definition's two.
    assert.match(text(CHANGED_JOURNAL), /^saved delays: power on key 2 30 tenths$/m);
    assert.match(text(CHANGED_JOURNAL), /^sync: saved on the remote: The Plasma's power on delay of 3\.0 s saved on the remote, where the document gives 5\.0 s, which the remote keeps using\.$/m);
    assert.match(text(DEFAULT_JOURNAL), /^saved delays: power on key 2 50 tenths, inter device key 2 5 tenths$/m);
    assert.match(text(DEFAULT_JOURNAL), /^sync: saved on the remote: nothing that differs from the document$/m);

    // And the commit of B and its dry run before the runs read no saved delay at all.
    assert.equal(committedJournal(B), text(B_JOURNAL));
    assert.match(text(B_JOURNAL), /^saved delays: none$/m);
    assert.match(text(B_DRY_RUN), /^saved delays: none$/m);

  });
