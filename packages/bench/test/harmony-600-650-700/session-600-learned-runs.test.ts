/**
 * **A device the catalogue does not know, made of codes the Harmony 600 learned off original remotes, sent from its
 * device mode and read back as a learned device**, R11 for the Harmony 600: the last two bench tests of a session of nine
 * on the bench unit. Three Mutes learned through the unit's own receiver, made into Old TV, Acme X1, a television powered
 * by one toggle, by `recipe.learnedDevice` and `recipe.addDevice`, synced through the unit's adoption record and run on
 * the infrared monitor.
 *
 * **What was run.** The bench test `irtests/done/600-learn-three-mutes.json`, "Harmony 600 learning three Mutes as learn
 * steps", with the 600 on the cable and the bench started with its learn switches: the KPN box's Mute off the box's own
 * remote, the LG TV's off the spare Harmony One in the LG TV's device mode, the Denon's off the receiver's own remote,
 * each a learn of two presses that agree, filed in the lab's `reads/` as a run naming its two sessions and its journal.
 * The folder's `make-docs.ts --learned` made `work/bench-600-session/h600-session-c.json` of the three: the session's
 * second document, `h600-session-b.json`, with Old TV added, its Power Toggle the KPN's Mute, its Mute the LG TV's and
 * its Volume Up the Denon's, so the monitor tells each apart and none is a code Old TV is meant to have. Its build is
 * kept beside it. The bench test `600-learned-device.json`, "Harmony 600, a device made of codes it learned": Devices,
 * Old TV, Mute, Volume Up, the screen's Power Toggle, Channel Up; then the KPN, Channel Up.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **Each learn kept a code from two presses that agree**, on the unit and build the journal names, the 600 on 0.2 with
 *    skin 71; the LG TV's reads as the number the receiver heard from the spare One, and the Denon's as the number the
 *    receiver heard from its own remote, both by the run, and the KPN's as no number a reader names. **Each kept capture is the Harmony 650's of the same key**, its filed learns of the three that the
 *    codec's learned device test pins, by `capturesAgree`, and agrees with neither of the other two.
 * 2. **The document is B with Old TV added**, by `recipe.addDevice` of `recipe.learnedDevice` over the three kept
 *    captures made into codes by `recipe.codeOfCapture`, and with nothing else.
 * 3. **The document built again is the file the sync wrote**, byte for byte, at the moment its committed journal states,
 *    so the family's builder made the bytes read below. In the slow tier, since a build takes about twenty seconds.
 * 4. **The build the unit was given is taken over as a learned device**: our record names Old TV learned, Acme X1 of
 *    type 1, with no catalogue device; its device mode's Mute and Volume Up keys send its codes 1 and 2, its screen one
 *    entry, Power Toggle, sending code 3, which is its power on and off too. Finished with no choice, the device is
 *    `learned/0` with the source `learned` and the three commands, each kept as read off the configuration.
 * 5. **The run heard each of Old TV's codes from its key, and nothing from Channel Up**: each press named from its
 *    pulses against the build alone, Mute's opening frame as Old TV's code 1, which the build stores alike as the LG
 *    TV's Mute, Volume Up's as its code 2, alike as the Denon's Mute, and the screen's Power Toggle as its code 3 and
 *    code 0, the same capture kept a second time for the device's power. Channel Up holds no frame in the run or in the
 *    monitor's log, and the KPN's Channel Up after it sent the KPN's own learned code.
 *
 * **The control**: each of Old TV's codes held to the next step's press, the last to the first's, is not heard there;
 * and each kept capture against the 650's captures of the other two keys disagrees.
 *
 * **What would have falsified it**: a learn ending without two agreeing presses, or a kept capture not the 650's of the
 * same key; the document differing from the toolkit's; a key sending another code or none, or Channel Up sending
 * anything; the takeover reading Old TV as a device kept on the remote's codes.
 *
 * **What this does not show**: what Old TV's devices did, none was watched; how the screens looked, seen at the bench;
 * a learned device on any model but the 600 and the 650.
 *
 * **Sources checked first**: the session's test notes, `docs/test-notes/harmony-600.md`, "A bench session of nine
 * tests", session C; the Harmony 650's `learned-device-runs.test.ts`, whose shape this follows, and
 * `packages/bench/test/learning/first-learns-runs.test.ts` for the 600's learn session; the codec's learned device test,
 * `packages/config/test/families/learned-device.test.ts`. Logitech's client was not consulted here: the device's names
 * and its power come from the toolkit, whose test header, `packages/config/test/recipe/learneddevice.test.ts`, records
 * what the client asks. **Which architectures**: the Harmony 600 on application 0.2, one unit, one run of each.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { beginTakeover, buildFromRecipe, finishTakeover, parse, recipe, type Recipe } from '@freeharmony-sdk/config/node';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';
import { capturesAgree, type LearnCapture } from '@freeharmony-sdk/usb/write';

import {
  PREAMBLE,
  builtOf,
  codesOfFrame,
  committedJournal,
  documentOf,
  framesOfStep,
  loggedFrames,
  runOf,
  stampOf,
  text,
} from './runs650.ts';

const DOCUMENT = 'h600_session_c_document';
const BEFORE = 'h600_session_b_document';
const JOURNAL = 'h600_session_c_journal';
const LEARNS_RUN = 'h600_session_learns_run';
const RUN = 'h600_session_learned_device_run';
/** The monitor's log of the learns and the learned device's run: only the run's window of it is read. */
const LOG = 'h600_session_learned_monitor_log';

/** The three learns on the 600, by the command of Old TV each became, in the order they were learned. */
const LEARNED = {
  PowerToggle: 'h600_session_learn_kpn_mute_run',
  Mute: 'h600_session_learn_lg_mute_run',
  VolumeUp: 'h600_session_learn_denon_mute_run',
} as const;
type Command = keyof typeof LEARNED;

/** The Harmony 650's filed learns of the same three keys. */
const ON_THE_650: Record<Command, string> = {
  PowerToggle: 'h650_learn_kpn_mute_1',
  Mute: 'h650_learn_lg_mute_1',
  VolumeUp: 'h650_learn_denon_mute_1',
};

/** Old TV's infrared group in the build, the fifth device. */
const OLD_TV = 4;

/** The run's steps by their place, the preamble included, and the code of Old TV's each sends. */
const MUTE_STEP = 2;
const VOLUME_UP_STEP = 3;
const POWER_STEP = 4;
const CHANNEL_UP_STEP = 5;
const KPN_CHANNEL_UP_STEP = 7;
const OLD_TV_CODES = new Map([[MUTE_STEP, `${OLD_TV}.1`], [VOLUME_UP_STEP, `${OLD_TV}.2`], [POWER_STEP, `${OLD_TV}.3`]]);

/** A learn run as the lab's learn page filed it, the part read here. */
interface LearnRun {
  readonly unit: string;
  readonly firmware: string;
  readonly skin: number;
  readonly result: string;
  readonly agreed: readonly number[];
  readonly kept: number;
  readonly sessions: readonly { readonly session: number; readonly result: string; readonly agreesWith: readonly number[] }[];
  readonly captureNumbers: readonly string[];
  readonly capture: LearnCapture;
}

const learnOf = (name: string): LearnRun => JSON.parse(text(name)) as LearnRun;

/** A capture as a learn files it. */
const captureOf = (name: string): LearnCapture => (JSON.parse(text(name)) as { capture: LearnCapture }).capture;

test('each of the three learns kept a code from two presses that agree on the 600, and each is the Harmony 650\'s capture of the same key and of neither other',
  lab.skipUnless(LEARNS_RUN, ...Object.values(LEARNED), ...Object.values(ON_THE_650)), () => {

    const runs = Object.values(LEARNED).map(learnOf);

    assert.deepEqual(runs.map((one) => [one.unit, one.firmware, one.skin, one.result, one.agreed]), [
      ['h600', '0.2', 71, 'agreed', [1, 2]],
      ['h600', '0.2', 71, 'agreed', [1, 2]],
      ['h600', '0.2', 71, 'agreed', [1, 2]],
    ]);
    assert.deepEqual(runs.map((one) => one.sessions.map((session) => [session.result, session.agreesWith])), [
      [['captured', []], ['captured', [1]]],
      [['captured', []], ['captured', [1]]],
      [['captured', []], ['captured', [1]]],
    ]);
    assert.deepEqual(runs.map((one) => [one.kept, one.captureNumbers]), [[1, []], [1, ['20df906f']], [2, ['2a4c0284e86e']]]);

    // The bench test of the learns: every verdict held, the two senders the receiver could name heard as they sent.
    const bench = runOf(LEARNS_RUN);

    assert.deepEqual(bench.steps.map((step) => step.verdicts.map((one) => one.ok)), [[true], [], [true, true], [true, true]]);

    // Each kept capture against the 650's of the three keys: its own key's alone.
    const commands = Object.keys(LEARNED) as Command[];
    const agreement = commands.map((mine) => commands.map((theirs) => capturesAgree(
      learnOf(LEARNED[mine]).capture,
      captureOf(ON_THE_650[theirs]),
    ).agree));

    assert.deepEqual(agreement, [[true, false, false], [false, true, false], [false, false, true]]);

  });

test('the document is B with Old TV added, a learned device of the three kept captures\' codes, and nothing else',
  lab.skipUnless(DOCUMENT, BEFORE, ...Object.values(LEARNED)), () => {

    const codes = Object.fromEntries(Object.entries(LEARNED).map(([name, run]) => [name, recipe.codeOfCapture(learnOf(run).capture)]));
    const device = recipe.learnedDevice({
      name: 'Old TV',
      manufacturer: 'Acme',
      model: 'X1',
      type: 1,
      power: 'toggle',
      commands: codes,
    });
    const added = recipe.addDevice(recipe.open(documentOf(BEFORE) as unknown as Recipe), device).document;
    const withoutAbout = (document: unknown): unknown => {

      const copy = JSON.parse(JSON.stringify(document)) as { about?: unknown };
      delete copy.about;

      return copy;

    };

    assert.deepEqual(withoutAbout(added), withoutAbout(documentOf(DOCUMENT)));

    const before = documentOf(BEFORE) as unknown as Recipe;
    const after = documentOf(DOCUMENT) as unknown as Recipe;

    assert.deepEqual(after.devices.map((one) => one.name), [...before.devices.map((one) => one.name), 'Old TV']);

  });

test('the document built again is the file the unit was given, byte for byte, at the moment its journal states',
  lab.needing(lab.skipUnless(DOCUMENT, JOURNAL), lab.slow()), () => {

    const stamp = stampOf(DOCUMENT);
    assert.equal(stamp, '2026-12-07T15:39:32');

    const built = buildFromRecipe(JSON.parse(text(DOCUMENT)), { builtAt: stamp });
    assert.equal(built.kind, 'configuration');

    const bytes = (built as { bytes: Uint8Array }).bytes;

    assert.deepEqual([bytes.length, Buffer.from(bytes).equals(Buffer.from(builtOf(DOCUMENT)))], [881639, true]);
    assert.equal(committedJournal(DOCUMENT), text(JOURNAL));
    assert.match(text(JOURNAL), /every block written read back byte for byte as written/);

  });

test('the build the unit was given is taken over as Old TV, learned, Acme X1 of type 1, its keys and screen sending its codes, and finished as learned/0 with its three commands',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    proves(11, ['harmony-600'], [
      'packages/bench/test/harmony-600-650-700/session-600-learned-runs.test.ts',
      'docs/test-notes/harmony-600.md#a-bench-session-of-nine-tests-7-december-2026',
    ]);

    const document = documentOf(DOCUMENT) as unknown as Recipe;
    const takeover = beginTakeover(parse(builtOf(DOCUMENT)));
    const tv = takeover.devices.find((one) => one.name === 'Old TV')!;

    // Our record names it learned, with its maker, model and kind, and offers no catalogue device.
    assert.equal(tv.index, OLD_TV);
    assert.deepEqual(tv.learned, {
      manufacturer: 'Acme',
      model: 'X1',
      type: 1,
    });
    assert.equal(tv.catalogue, undefined);

    // Device mode: Mute and Volume Up send codes 1 and 2, the screen's one entry code 3, which is also its power.
    const keys = tv.keys as readonly { key: string; steps: readonly { device: number; code?: number }[] }[];

    assert.deepEqual(keys.map((one) => [one.key, one.steps.map((step) => `${step.device}.${step.code}`)]).sort(), [
      ['VolumeMute', [`${OLD_TV}.1`]],
      ['VolumeUp', [`${OLD_TV}.2`]],
    ]);
    assert.deepEqual(tv.screen, [{
      label: 'Power Toggle',
      deviceLabel: true,
      steps: [{
        device: OLD_TV,
        code: 3,
      }],
    }]);
    assert.deepEqual(tv.power, {
      on: [3],
      off: [3],
    });

    // Finished with no choice, the document's device is learned again, its commands as read off the configuration.
    const done = finishTakeover(takeover, { model: document.model, devices: [] });
    const back = done.document.devices.find((one) => one.name === 'Old TV')!;

    assert.equal(back.device, 'learned/0');
    assert.equal(back.definition?.source, 'learned');
    assert.deepEqual(Object.keys(back.commands ?? {}).sort(), ['PowerToggle', 'VolumeMute', 'VolumeUp']);
    assert.ok(Object.values(back.commands ?? {}).every((command) => command.code?.source === 'configuration'));
    assert.equal(recipe.devices(done.document).find((one) => one.name === 'Old TV')?.learned, true);

    // The run: each of Old TV's keys heard as its code, Channel Up as nothing, the KPN's Channel Up as its own.
    const run = runOf(RUN);
    const built = builtOf(DOCUMENT);
    const heard = run.steps.map((step) => step.presses.map((press) => codesOfFrame(built, press.frame)));

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'Centre key under Devices, right arrow, Old TV',
      'Mute',
      'Volume Up',
      'Power Toggle',
      'Channel Up',
      'Back, KPN',
      'Channel Up',
      'Back, Activities',
    ]);
    assert.deepEqual(heard, [
      [],
      [],
      [['0.38', '0.65', `${OLD_TV}.1`]],
      [['2.75', `${OLD_TV}.2`]],
      [[`${OLD_TV}.0`, `${OLD_TV}.3`]],
      [],
      [],
      [['3.14']],
      [],
    ]);

    // By the monitor's log over the run's window: nothing in Channel Up, and each press's frames.
    const log = loggedFrames(LOG);

    assert.equal(framesOfStep(log, run, CHANNEL_UP_STEP).length, 0);
    assert.deepEqual(run.steps.map((_, at) => framesOfStep(log, run, at).length), [0, 0, 2, 4, 3, 0, 0, 4, 0]);
    assert.equal(heard[KPN_CHANNEL_UP_STEP]!.length, 1);

  });

test('the control: each of Old TV\'s codes held to the next step\'s press is not heard there',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const run = runOf(RUN);
    const built = builtOf(DOCUMENT);
    const steps = [...OLD_TV_CODES.keys()];
    const heardIn = (at: number): string[] => run.steps[at]!.presses.flatMap((press) => codesOfFrame(built, press.frame));

    assert.deepEqual(steps.map((at) => heardIn(at).includes(OLD_TV_CODES.get(at)!)), [true, true, true]);
    assert.deepEqual(steps.map((at, k) => heardIn(steps[(k + 1) % steps.length]!).includes(OLD_TV_CODES.get(at)!)), [false, false, false]);

  });
