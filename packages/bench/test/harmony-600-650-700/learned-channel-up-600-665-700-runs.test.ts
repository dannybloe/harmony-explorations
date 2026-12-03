/**
 * A code the Harmony 600, the Harmony 665 and the Harmony 700 each learned, built into a device and sent by the unit,
 * R55: the KPN box's Channel Up, learned by each unit off the box's own remote, given to the KPN's ChannelUp of each
 * unit's activity keys setup through the toolkit, written to the unit through its adoption record and run on the
 * infrared monitor with the remote pointed at the receiver. The Harmony 650's run of the same key is
 * `learned-channel-up-runs.test.ts` beside this file; the spare Harmony One, run in the same bench test, is
 * `harmony-one/one-learned-channel-up-runs.test.ts`. Every claim is the shared one of
 * `../learning/learnedchannelup.ts`, whose header holds the argument, asked of each unit against its own files, `UNITS`.
 *
 * **What was run.** Each unit's first learn, a learn step of its learn test: two presses that agree, a code of four
 * frames, a first frame of 35 flashes and pauses and three repeats of 33, 137 durations in all; at 56667 hertz on the
 * 600, 56291 on the 665 and 56106 on the 700. The lab's `work/learned-600/h600-learned-channel-up.json` is the 600's
 * activity keys setup, `work/activity-keys-600/h600-activity-keys.json`, with one change made through the toolkit,
 * `recipe.setDeviceCommand`: the KPN's ChannelUp given the code of the unit's kept capture with no held run,
 * `../learning/learnedchannelup.ts` claim 1; the 665's and
 * the 700's are the same change to theirs. Device mode's map was not touched, since the KPN's Channel Up key falls to its
 * ChannelUp by default. Each build written is kept beside its document as `.built.bin`, and the write's journals beside
 * that. One bench test ran all four units, `irtests/done/learned-channel-up-four.json`: per unit, Devices, KPN, Channel
 * Up three times, then Channel Down, then a step per unit at the box.
 *
 * **What it measured, per unit.** The KPN's group, 3, holds its ChannelUp at place 14 and its ChannelDown at 12 in all
 * three builds, and one record of 351 on the 600 and of 420 on the 665 and the 700 differs from the build before. The
 * monitor's log holds three presses of four frames per unit. Every frame of the 665 and the 700 is whole and the same
 * frame as the original remote's at its place. On the 600 one repeat reached the receiver broken, the last of the
 * second press, 27 durations that differ from the original's repeat from the first; the run's own record took it for a
 * press of its own. And the 600's repeats come at the 600's own capture's pauses, which hold 185 ms between the first
 * and the second repeat where the original remote leaves 86: the 600 plays what it captured, pause and all, and the box
 * took it.
 *
 * **What would have falsified it**: a second record differing between the builds, or the learned one not playing the
 * capture; Channel Up sending another place; a frame of the step that neither the build names nor the original remote
 * sent at its place, past the one heard broken.
 *
 * **The steps at the box**: in the 665's and the 700's the log holds no frame, the remote pointed at the box and not at
 * the receiver. In the 600's it holds five short frames no code of the document names, and one whole frame late in that
 * long step, which the document names as the KPN's Pause: none of them a frame of the learned code.
 *
 * **What this does not show**: why the 600 captured a pause twice as long as the box's own remote leaves at one place;
 * a learned code on a screen button or as an input's step, which this run did not send. **Which architectures**: the
 * Harmony 600 on application 0.2, the 665 on 0.5 and the 700 on 2.8, one unit and one run each.
 *
 * **Sources checked first**: the units' test notes, "A learned code sent by the 600", "by the 665" and "by the 700";
 * the 650's run of the same key beside this file. Logitech's client was not consulted: the question is what a
 * configuration of ours does on a remote.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { Container } from '@freeharmony-sdk/config/node';
import * as lab from '@freeharmony-sdk/lab';

import type { Step } from '../takeover/takeoverbench.ts';
import { documentCodes, namesOf } from '../irmonitor/documentcodes.ts';
import { CHANNEL_DOWN_NAME, learnedChannelUpTests, type LearnedChannelUpUnit } from '../learning/learnedchannelup.ts';
import {
  builtOf,
  codesOfFrame,
  documentOf,
  framesOfStep,
  loggedFrames,
  runOf,
  walkedCodes,
} from './runs650.ts';

const RUN = 'learned_channel_up_four_units_run';
const LOG = 'learned_channel_up_four_units_monitor_log';

/** The KPN's group in these builds and the places of its ChannelUp and ChannelDown, as all three store them. */
const KPN = {
  group: 3,
  channelUp: 14,
  channelDown: 12,
};

/** The steps of each unit's part of the bench test, as the walk reads them. */
const STEPS: readonly Step[] = [
  {
    keys: ['Devices', 'KPN'],
    presses: [],
  },
  {
    keys: ['Channel Up'],
    presses: [{
      device: 'KPN',
      key: 'ChannelUp',
    }],
  },
  {
    keys: ['Channel Down'],
    presses: [{
      device: 'KPN',
      key: 'ChannelDown',
    }],
  },
];

/** The takeover's walk of a build through `STEPS`: what each step sends, as `group.code`. */
const walk = (c: Container): readonly (readonly string[])[] => walkedCodes(c, STEPS).map((step) => step.sent);

/** Device mode selects the KPN and sends nothing; Channel Up sends its ChannelUp, Channel Down its ChannelDown. */
const WALKED = [[], ['3.14'], ['3.12']];

/** Three presses of four whole frames, the first of 35 durations and the repeats of 33. */
const WHOLE = [
  [35, 33, 33, 33],
  [35, 33, 33, 33],
  [35, 33, 33, 33],
];

/** Every heard frame the same as the original's at its place in both of its presses. */
const ALL_SAME = [
  [2, 2, 2, 2],
  [2, 2, 2, 2],
  [2, 2, 2, 2],
];

/** Every frame of the original met in all three heard presses. */
const ALL_MET = [[3, 3, 3, 3], [3, 3, 3, 3]];

/** The run's record of three whole presses: a first frame of 35 durations and three repeats each. */
const THREE_WHOLE: readonly [number, number][] = [[35, 3], [35, 3], [35, 3]];

const UNITS: readonly LearnedChannelUpUnit[] = [
  {
    model: 'Harmony 600',
    document: 'h600_learned_channel_up_document',
    before: 'h600_activity_keys_document',
    learn: 'h600_learn_kpn_channel_up_run',
    run: RUN,
    log: LOG,
    channelUpStep: 0,
    channelDownStep: 1,
    instructions: [
      '600: off the cable, point at the receiver → Devices → KPN → Channel Up → Channel Up → Channel Up',
      '600: Channel Down',
    ],
    kpn: KPN,
    carrierHz: 56667,
    stamp: '2026-12-03T14:50:46',
    bytes: 786305,
    slowBuild: true,
    groups: [65, 65, 120, 41, 60],
    walk,
    walked: WALKED,
    heard: [
      [35, 33, 33, 33],
      [35, 33, 33, 27],
      [35, 33, 33, 33],
    ],
    between: [256000, 249000],
    broken: {
      press: 1,
      at: 3,
      durations: 27,
      agreeing: 0,
    },
    same: [
      [2, 2, 2, 2],
      [2, 2, 2, 0],
      [2, 2, 2, 2],
    ],
    met: [[3, 3, 3, 2], [3, 3, 3, 2]],
    recorded: [[35, 3], [35, 2], [27, 0], [35, 3]],
    channelDown: [CHANNEL_DOWN_NAME],
  },
  {
    model: 'Harmony 665',
    document: 'h665_learned_channel_up_document',
    before: 'h665_activity_keys_document',
    learn: 'h665_learn_kpn_channel_up_run',
    run: RUN,
    log: LOG,
    channelUpStep: 2,
    channelDownStep: 3,
    instructions: [
      '665: off the cable, point at the receiver → Devices → KPN → Channel Up → Channel Up → Channel Up',
      '665: Channel Down',
    ],
    kpn: KPN,
    carrierHz: 56291,
    stamp: '2026-12-03T15:09:29',
    bytes: 999540,
    slowBuild: true,
    groups: [65, 65, 120, 41, 60, 12, 57],
    walk,
    walked: WALKED,
    heard: WHOLE,
    between: [542000, 386000],
    broken: undefined,
    same: ALL_SAME,
    met: ALL_MET,
    recorded: THREE_WHOLE,
    channelDown: [CHANNEL_DOWN_NAME],
  },
  {
    model: 'Harmony 700',
    document: 'h700_learned_channel_up_document',
    before: 'h700_activity_keys_document',
    learn: 'h700_learn_kpn_channel_up_run',
    run: RUN,
    log: LOG,
    channelUpStep: 4,
    channelDownStep: 5,
    instructions: [
      '700: off the cable, point at the receiver → Devices → KPN → Channel Up → Channel Up → Channel Up',
      '700: Channel Down',
    ],
    kpn: KPN,
    carrierHz: 56106,
    stamp: '2026-12-03T15:19:59',
    bytes: 1167468,
    slowBuild: true,
    groups: [65, 65, 120, 41, 60, 12, 57],
    walk,
    walked: WALKED,
    heard: WHOLE,
    between: [370000, 374000],
    broken: undefined,
    same: ALL_SAME,
    met: ALL_MET,
    recorded: THREE_WHOLE,
    channelDown: [CHANNEL_DOWN_NAME],
  },
];

for (const unit of UNITS) learnedChannelUpTests(unit);

test('the steps at the KPN box: the 665\'s and the 700\'s hold no frame, the 600\'s none of a learned code',
  lab.skipUnless(RUN, LOG, ...UNITS.map((unit) => unit.document)), () => {

    const run = runOf(RUN);
    const frames = loggedFrames(LOG);

    assert.deepEqual([8, 9, 10].map((at) => run.steps[at]!.instruction), [
      'At the KPN box, 600: Channel Up',
      'At the KPN box, 665: Channel Up',
      'At the KPN box, 700: Channel Up',
    ]);
    assert.deepEqual([9, 10].map((at) => framesOfStep(frames, run, at)), [[], []]);

    // The 600's step: five short frames the document names by nothing, and one whole one it names as the KPN's Pause.
    const step = framesOfStep(frames, run, 8);
    const codes = documentCodes(documentOf(UNITS[0]!.document));

    assert.deepEqual(step.map((frame) => frame.pulses.length), [15, 17, 19, 5, 67, 3]);
    assert.deepEqual(step.map((frame) => namesOf(codes, frame.pulses).join(' or ')), ['', '', '', '', 'KPN Pause', '']);

    // None of them is a frame of a learned code, by any of the three builds.
    const learned = UNITS.flatMap((unit) => step.flatMap((frame) => codesOfFrame(builtOf(unit.document), frame, true)))
      .filter((one) => one === '3.14');

    assert.deepEqual(learned, []);

  });
