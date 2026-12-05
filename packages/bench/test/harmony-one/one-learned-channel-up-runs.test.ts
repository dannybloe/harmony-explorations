/**
 * A code the spare Harmony One learned, built into a device and sent by the unit, R55: the KPN box's Channel Up, learned
 * off the box's own remote, given to the KPN's ChannelUp of the spare's removals setup through the toolkit, written to
 * the unit through its adoption record and run on the infrared monitor with the remote pointed at the receiver. The
 * Harmony 600, 665 and 700, run in the same bench test, are
 * `harmony-600-650-700/learned-channel-up-600-665-700-runs.test.ts`. Every claim is the shared one of
 * `../learning/learnedchannelup.ts`, whose header holds the argument, asked of the spare against its own files.
 *
 * **What was run.** The spare's first learn, a learn step of its learn test: two presses that agree, a 56291 hertz code
 * of four frames, a first frame of 35 flashes and pauses and three repeats of 33, 137 durations in all. The lab's
 * `work/learned-one/one-learned-channel-up.json` is the spare's removals setup, `work/removals-one/one-removals.json`,
 * with one change made through the toolkit, `recipe.setDeviceCommand`: the KPN's ChannelUp given the code of the kept
 * capture with no held run, `../learning/learnedchannelup.ts` claim 1. Device mode's map was not touched, since the
 * KPN's Channel Up key falls to its ChannelUp by default. The build written is kept beside the document as
 * `.built.bin`, and the write's journals beside that. The bench test `irtests/done/learned-channel-up-four.json` ran the spare last of four: Devices, KPN,
 * Channel Up three times, then Channel Down, then a step at the box.
 *
 * **What it measured.** The KPN's group, 3, holds its ChannelUp at place 14 and its ChannelDown at 12, and one record of
 * 358 differs from the build before. The monitor's log holds three presses of four whole frames, each the same frame as
 * the original remote's at its place, at the capture's pauses of 85 ms.
 *
 * **What would have falsified it**: a second record differing between the builds, or the learned one not playing the
 * capture; Channel Up sending another place; a frame of the step that neither the build names nor the original remote
 * sent at its place.
 *
 * **What this does not show**: a learned code on a screen button or as an input's step, which this run did not send.
 * **Which architectures**: the Harmony One on application 3.4, the spare, one run.
 *
 * **Sources checked first**: the unit's test notes, "A learned code sent by the spare"; the Harmony 650's run of the
 * same key, `harmony-600-650-700/learned-channel-up-runs.test.ts`. Logitech's client was not consulted: the question
 * is what a configuration of ours does on a remote.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { Container } from '@freeharmony-sdk/config/node';
import * as lab from '@freeharmony-sdk/lab';

import type { Step } from '../takeover/takeoverbench.ts';
import { CHANNEL_DOWN_NAME, learnedChannelUpTests } from '../learning/learnedchannelup.ts';
import { framesOfStep, loggedFrames, runOf, walkedCodes } from '../harmony-600-650-700/runs650.ts';

const RUN = 'learned_channel_up_four_units_run';
const LOG = 'learned_channel_up_four_units_monitor_log';

/** The steps of the spare's part of the bench test, as the walk reads them. */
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

learnedChannelUpTests({
  model: 'Harmony One',
  document: 'one_spare_learned_channel_up_document',
  before: 'one_spare_removals_document',
  learn: 'one_spare_learn_kpn_channel_up_run',
  run: RUN,
  log: LOG,
  channelUpStep: 6,
  channelDownStep: 7,
  instructions: [
    'One: off the cable, point at the receiver → Devices → KPN → Channel Up → Channel Up → Channel Up',
    'One: Channel Down',
  ],
  kpn: {
    group: 3,
    channelUp: 14,
    channelDown: 12,
  },
  carrierHz: 56291,
  stamp: '2026-12-03T15:28:54',
  bytes: 942713,
  slowBuild: true,
  // The file on the spare was built before the Harmony One's build gave every activity its help by default.
  withoutActivityHelp: true,
  groups: [65, 65, 120, 39, 12, 57],
  walk: (c: Container) => walkedCodes(c, STEPS).map((step) => step.sent),
  walked: [[], ['3.14'], ['3.12']],
  heard: [
    [35, 33, 33, 33],
    [35, 33, 33, 33],
    [35, 33, 33, 33],
  ],
  between: [386000, 351000],
  broken: undefined,
  same: [
    [2, 2, 2, 2],
    [2, 2, 2, 2],
    [2, 2, 2, 2],
  ],
  met: [[3, 3, 3, 3], [3, 3, 3, 3]],
  recorded: [[35, 3], [35, 3], [35, 3]],
  channelDown: [CHANNEL_DOWN_NAME],
});

test('Harmony One: the step at the KPN box holds no frame in the log',
  lab.skipUnless(RUN, LOG), () => {

    const run = runOf(RUN);

    assert.equal(run.steps[11]!.instruction, 'At the KPN box, One: Channel Up');
    assert.deepEqual(framesOfStep(loggedFrames(LOG), run, 11), []);

  });
