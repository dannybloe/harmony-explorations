/**
 * A code a Harmony 300 or a Harmony 350 learned, built into a device and sent by the unit, R55: the KPN box's Channel
 * Up, learned off the box's own remote, given to the KPN's ChannelUp, synced to the bench unit through its adoption
 * record and run on the infrared monitor with the remote pointed at the receiver. One file for both, because the two
 * are one family for configurations and each run is the same change made to the unit's own setup: every claim below is
 * asked of each unit, against that unit's own files and expectations, `UNITS`. The claims are the shared ones of
 * `../learning/learnedchannelup.ts`, which the Harmony 600, 665 and 700 and the spare Harmony One are held to as well;
 * what follows is what they measured here.
 *
 * **What was run, per unit.** The learn, the unit's first, a learn step of the bench test "Harmony 300 learning the
 * KPN's Channel Up" or its 350 twin: two presses that agree, a code of four frames, a first frame of 35 flashes and
 * pauses and three repeats of 33, 137 durations in all; at 56291 hertz on the 300 and 56478 on the 350. The lab's
 * `work/learned-300/h300-learned-channel-up.json` is the 300's held input setup, `work/held-input-300/h300-held-input.json`,
 * and `work/learned-350/h350-learned-channel-up.json` the 350's held key setup, `work/held-key-350/h350-held-key.json`,
 * each with one change made through the toolkit, `recipe.setDeviceCommand`: the KPN's ChannelUp given the code of that
 * unit's kept capture with no held run, `learnedchannelup.ts` claim 1. Device mode's map was not touched, since the KPN's Channel Up key
 * falls to its ChannelUp by default. Each build the sync wrote is kept beside its document as `.built.bin`, and the
 * sync's journals beside that. The bench tests `irtests/done/300-learned-channel-up.json` and
 * `irtests/done/350-learned-channel-up.json`: the device key that selects the KPN, VCR/Aux on the 300 and DVD/Music on
 * the 350, then Channel Up three times, then Channel Down; the 350's has a last step at the box.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The document holds the learn's code**: its KPN ChannelUp is the learn run's kept capture word for word and the
 *    50 ms closing pause, with no held run, the KPN stated no command of its own before, and nothing else of the
 *    document differs from the one before.
 * 2. **The document built again here is the file the sync wrote**, byte for byte, 149711 bytes on the 300 and 125454
 *    on the 350, at the moment its committed journal states, so the family's builder is what made the bytes read below.
 * 3. **The build holds one record the build before did not**, and it plays the capture word for word. Every infrared
 *    record of both builds is compared by what it holds, its class, carrier, count of pointer groups and the words of
 *    every block, and exactly one differs, of 335 on the 300 and 280 on the 350: the KPN's group, 3, at place 13, where
 *    the definition's ChannelUp sits in both builds and was a 38 kHz code with a held block. The family fills a
 *    device's commands into one of its eight fixed infrared groups, `fillIrGroup` in
 *    `packages/config/src/shared/infrared.ts`, and a code held as pulses takes the same record shape as on the Harmony
 *    650: class 1, the one class whose player reads duration words, its carrier `floor(1e9 / hertz)` nanoseconds, one
 *    pointer group of a first block alone, and that block's words read back here as flashes and pauses, through the
 *    codec's own reader of a block, are the capture's durations and the closing pause of a code with no held run.
 * 4. **Device mode's Channel Up sends that record.** Walked by the family's model of the remote, `filemodel.ts`, which
 *    reads the configuration's own key maps, with the scan codes `reference/remotes/harmony-300/keys.md` and
 *    `reference/remotes/harmony-350/keys.md` give: the device key sends nothing, each Channel Up the KPN's code 13 and
 *    Channel Down its code 11. The walk is the same in the build before, so it is the record behind the key that
 *    changed and not the key map.
 * 5. **The run heard whole presses of four frames.** The monitor's log, a second file written by another path than
 *    the run, holds four presses on the 300 and three on the 350 inside the Channel Up step, four frames each about 86
 *    ms apart, with half a second or more between two. All but one frame of each run are the learned code's frames at
 *    their places: matched from their pulses against the unit's build alone, every first frame as the record's opening
 *    frame and the repeats as its frames; and each the same frame, by the monitor's own tolerance, as the frame at the
 *    same place of a press of the KPN box's own remote, heard by the same receiver in the Harmony 650's learn test of
 *    that key. The one left over is a repeat at its place that reached the receiver broken: on the 300 the last of the
 *    second press, 35 durations whose first 30 are the original's repeat; on the 350 the second repeat of the third
 *    press, 31 durations whose first 24 are. Each run's own record split that press in two, so it lists five presses
 *    where the log holds four or three.
 * 6. **Channel Down** sent the KPN definition's ChannelDown, named so by the document's own definitions. On the 350 the
 *    step also holds nine short frames of 5 to 9 durations, named by no code of the document.
 *
 * **The control**: the build the unit held before names none of the step's frames as any code, opening or repeat,
 * while its walk sends the same place: before the write that key sent a 38 kHz code of another shape, so the 56 kHz
 * frames are the learned code's.
 *
 * **That the KPN box obeyed** is the report of the person at the bench, recorded in the test notes,
 * `docs/test-notes/harmony-300.md` and `docs/test-notes/harmony-350.md`, "A learned code sent by the 300" and "by the
 * 350": the box went up a channel at Channel Up in the KPN's mode. No file here holds what the box did, so this file
 * does not claim it; the 350's run names a step at the box, in which the log holds no frame.
 *
 * **What would have falsified it**: a second record differing between the builds, or the learned one not playing the
 * capture; Channel Up sending another place; a frame of the step that neither the build names nor the original remote
 * sent at its place, past the one heard broken.
 *
 * **What this does not show**: why the 300's run holds four presses where its bench test asked for three, which
 * nothing in the file explains, the device key sending nothing; where the 350's nine short frames after Channel Down
 * came from; a learned code as an input's step, which no test builds for either. **Which architectures**: the European
 * Harmony 300 and the Harmony 350 on firmware 1.4.0, one unit and one run each.
 *
 * **Sources checked first**: the units' test notes; the Harmony 650's run of the same key,
 * `harmony-600-650-700/learned-channel-up-runs.test.ts`, whose helpers for a run, a build and the monitor's log this
 * uses; `heldinput300.test.ts` for rebuilding a document at its journal's moment; `reference/config-format/infrared-records.md`
 * for a class 1 record. Logitech's client was not consulted: the question is what a configuration of ours does on a
 * remote.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { Container } from '@freeharmony-sdk/config/node';
import * as lab from '@freeharmony-sdk/lab';

import { CHANNEL_DOWN_NAME, learnedChannelUpTests, type LearnedChannelUpUnit } from '../learning/learnedchannelup.ts';
import { framesOfStep, loggedFrames, runOf } from '../harmony-600-650-700/runs650.ts';
import { Remote, type Action, type Key, type Send } from './filemodel.ts';

/** The KPN's group in these builds and the places of its ChannelUp and ChannelDown, as the builds of both store them. */
const KPN = {
  group: 3,
  channelUp: 13,
  channelDown: 11,
};

/** Channel Up and Channel Down, at the scan codes both models' key pages give them. */
const CHANNEL_SCANS: Readonly<Record<string, number>> = {
  ChannelUp: 55,
  ChannelDown: 41,
};

/** The device key whose short press selects the KPN, by the key page's name and scan code. */
interface DeviceKey {
  readonly name: string;
  readonly scan: number;
}

/**
 * The walk of a build from its start up, by the family's model of the remote: the unit's device key's short press,
 * Channel Up three times, Channel Down, each action's codes as `group.code`.
 */
function walkFrom(deviceKey: DeviceKey): (c: Container) => string[][] {
  return (c) => {

    const scans: Readonly<Record<string, number>> = {
      ...CHANNEL_SCANS,
      [deviceKey.name]: deviceKey.scan,
    };
    const remote = new Remote(c, (key: Key) => (typeof key === 'number' ? key : scans[key]!));
    const code = (one: Send): string => `${one.group}.${one.code}`;
    const actions: readonly Action[] = [
      { short: deviceKey.name },
      { press: 'ChannelUp' },
      { press: 'ChannelUp' },
      { press: 'ChannelUp' },
      { press: 'ChannelDown' },
    ];

    assert.deepEqual(remote.start(), [], 'the start up sends nothing');

    return actions.map((action) => remote.act(action).map(code));

  };
}

/** The device key sends nothing, each Channel Up the KPN's place 13 and Channel Down its place 11. */
const WALKED = [[], ['3.13'], ['3.13'], ['3.13'], ['3.11']];

/** Each unit's table, and every step its run holds, by instruction. */
const UNITS: readonly (LearnedChannelUpUnit & { readonly steps: readonly string[] })[] = [
  {
    model: 'Harmony 300',
    document: 'h300_learned_channel_up_document',
    before: 'h300_held_input_document',
    learn: 'h300_learn_kpn_channel_up_run',
    run: 'h300_learned_channel_up_run',
    log: 'h300_learned_channel_up_monitor_log',
    channelUpStep: 1,
    channelDownStep: 2,
    instructions: [
      'VCR/Aux (bottom right device key) → Channel Up → Channel Up → Channel Up',
      'Channel Down',
    ],
    steps: [
      'Off the cable, point at the KPN box',
      'VCR/Aux (bottom right device key) → Channel Up → Channel Up → Channel Up',
      'Channel Down',
    ],
    kpn: KPN,
    carrierHz: 56291,
    stamp: '2026-12-03T14:08:01',
    bytes: 149711,
    slowBuild: false,
    // The KPN's, the Kodi's, the Switch's and the Sony's, the held input document's devices.
    volumeRerouted: 4,
    groups: [51, 51, 47, 45, 63, 47, 5, 26],
    walk: walkFrom({
      name: 'VcrAux',
      scan: 4,
    }),
    walked: WALKED,
    heard: [
      [35, 33, 33, 33],
      [35, 33, 33, 35],
      [35, 33, 33, 33],
      [35, 33, 33, 33],
    ],
    between: [720000, 755000, 630000],
    broken: {
      press: 1,
      at: 3,
      durations: 35,
      agreeing: 30,
    },
    same: [
      [2, 2, 2, 2],
      [2, 2, 2, 0],
      [2, 2, 2, 2],
      [2, 2, 2, 2],
    ],
    met: [[4, 4, 4, 3], [4, 4, 4, 3]],
    // The run's own record split the press with the broken frame in two, so it lists five presses.
    recorded: [[35, 3], [35, 2], [35, 0], [35, 3], [35, 3]],
    channelDown: [CHANNEL_DOWN_NAME],
  },
  {
    model: 'Harmony 350',
    document: 'h350_learned_channel_up_document',
    before: 'h350_held_key_document',
    learn: 'h350_learn_kpn_channel_up_run',
    run: 'h350_learned_channel_up_run',
    log: 'h350_learned_channel_up_monitor_log',
    channelUpStep: 1,
    channelDownStep: 2,
    instructions: [
      'DVD/Music (bottom right device key) → Channel Up → Channel Up → Channel Up',
      'Channel Down',
    ],
    steps: [
      'Off the cable, point at the receiver',
      'DVD/Music (bottom right device key) → Channel Up → Channel Up → Channel Up',
      'Channel Down',
      'Point at the KPN box → Channel Up',
    ],
    kpn: KPN,
    carrierHz: 56478,
    stamp: '2026-12-03T14:36:55',
    bytes: 125454,
    slowBuild: false,
    groups: [51, 51, 47, 45, 8, 47, 5, 26],
    walk: walkFrom({
      name: 'DvdMusic',
      scan: 4,
    }),
    walked: WALKED,
    heard: [
      [35, 33, 33, 33],
      [35, 33, 33, 33],
      [35, 33, 31, 33],
    ],
    between: [772000, 538000],
    broken: {
      press: 2,
      at: 2,
      durations: 31,
      agreeing: 24,
    },
    same: [
      [2, 2, 2, 2],
      [2, 2, 2, 2],
      [2, 2, 0, 2],
    ],
    met: [[3, 3, 2, 3], [3, 3, 2, 3]],
    // The run's own record split the press with the broken frame in two, so it lists five presses.
    recorded: [[35, 3], [35, 3], [35, 1], [31, 0], [33, 0]],
    channelDown: [CHANNEL_DOWN_NAME, '', '', '', '', '', '', '', '', ''],
  },
];

for (const unit of UNITS) {

  learnedChannelUpTests(unit);

  test(`${unit.model}: the run holds the steps the bench test names, and the log no frame before Channel Up`,
    lab.skipUnless(unit.run, unit.log), () => {

      const run = runOf(unit.run);

      assert.deepEqual(run.steps.map((step) => step.instruction), unit.steps);
      assert.deepEqual(framesOfStep(loggedFrames(unit.log), run, 0), []);

    });

}

test('Harmony 350: the step at the KPN box holds no frame in the log and no press in the run',
  lab.skipUnless('h350_learned_channel_up_run', 'h350_learned_channel_up_monitor_log'), () => {

    const unit = UNITS[1]!;
    const run = runOf(unit.run);

    assert.deepEqual(framesOfStep(loggedFrames(unit.log), run, 3), []);
    assert.deepEqual(run.steps[3]!.presses, []);

  });
