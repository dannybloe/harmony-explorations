/**
 * A command sent five times a press, as it ran on the bench Harmony 350: the KPN box's Channel Down, whose untuned
 * press sends two frames, sent six on a short tap. The Harmony 300 ran a count of three on the Philips's Info, and its
 * three frames could not be told from a press, `tuned-commands-300-runs.test.ts`; the KPN's code is NEC, whose untuned
 * record here is one opening frame and one repeat, so a count shows in the number of repeats.
 *
 * **What a count is.** A command's `sending` may state `copies`, how many times one press sends it. The family builds
 * that into the command's infrared record: the record's first block, sent once a press, holds the code's opening frame
 * and then its repeat frame as many times as the count says, where the definition's own first block holds one repeat.
 * The held block, sent while a key stays down, is untouched.
 *
 * **What was run.** The lab's `work/chapter7-bench/h350-chapter7-count.json`, the unit's document before,
 * `work/learned-350/h350-learned-channel-up.json`, with the Denon's Volume Up wait and pace, the tuning the 350 had
 * run before in `heldkey350.test.ts`, and one new tuning, `copies` 5 on the KPN's ChannelDown. It was synced through the
 * adoption record, its build kept beside it as `.built.bin` and the sync's journals beside that. The bench test
 * `irtests/done/350-count.json`: DVD/Music, which selects the KPN; Channel Down tapped, twice, each its own step; then
 * Channel Up, the learned code, as a control the count does not touch.
 *
 * **What a run holds and what the log adds**: a run keeps a press as its first frame and counts the frames after it as
 * `repeats`; the monitor's log of the session keeps every frame with the silence before it, one log for every run of
 * the session, `reads/20261204T1218Z-ir-monitor.jsonl`.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The document differs from the one before in the count alone**, read as JSON, the Denon's tuning being the one
 *    the document before held already, and **built again it is the file the unit was given**, 125660 bytes, at the
 *    moment the committed sync's journal states.
 * 2. **The build differs from the build before in one infrared record**, the KPN's ChannelDown, 3.11: its first block
 *    holds the opening frame and five repeats, six frames lasting 647.2 ms from the first mark, where the build before's
 *    holds the opening frame and one repeat, 215.7 ms; its held block, one repeat frame of 107.9 ms, is the same in both.
 * 3. **The walk is the family's model of the remote**, `filemodel.ts`: DVD/Music sends nothing, each Channel Down the
 *    KPN's 3.11 and Channel Up its learned 3.13, the same in the build before, so what changed is the record and not
 *    the key.
 * 4. **Heard**, from the monitor's log, a second file written by another path than the run: **each tap of Channel Down
 *    sent six frames**, each the record's first block's frame at its place, the run's own record a press decoded as
 *    `20ff807f` with five repeats; the receiver's starts 107.8 ms apart on average. **Channel Up sent its learned code's
 *    four frames**, which the monitor decodes as no number. Nothing was heard in the preamble or at DVD/Music.
 *
 * **The control**: the KPN's other record that opens with the same frame, 3.15, holds two frames and a held block, as
 * 3.11 did in the build before; six frames at their places are 3.11's tuned first block and no other record's.
 *
 * **What would have falsified it**: a tap heard as two frames, the untuned count; a frame at its place other than the
 * tuned block's; a second record differing between the builds.
 *
 * **What this does not show**: that the KPN box went down five channels, since no file holds what the box did; a tap
 * told apart from a key held for half a second, since a repeat of the first block and a repeat of the held block are
 * the same frame, so six frames on a short tap are consistent with the count and the run names the press a short tap;
 * a count on an activity's step, a favourite or an input. **Which architectures**: the Harmony 350 on build 1.4.0, one
 * unit, one run; the Harmony 300 runs the same build.
 *
 * **Sources checked first**: `tuned-commands-300-runs.test.ts` and `learned-channel-up-runs.test.ts`,
 * whose readings this follows; `reference/infrared/sending.md`; `reference/config-format/infrared-records.md`;
 * `reference/remotes/harmony-350/keys.md` for the scan codes. Logitech's client was not consulted: the question is what
 * a configuration of ours does on a remote.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and lengths.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

import { buildFromRecipe, parse, recipe, type Container } from '@freeharmony-sdk/config/node';
import * as lab from '@freeharmony-sdk/lab';

import { framesOfTrain, sameFrame } from '../../src/irmonitor.ts';
import {
  PREAMBLE,
  builtOf,
  documentOf,
  framesInSteps,
  framesOfPress,
  fromFirstMark,
  heldRecords,
  lengthOf,
  loggedFrames,
  ms,
  pace,
  recordAt,
  runOf,
  shapes,
  stampOf,
  startsOf,
  text,
  tuningsOf,
  untunedOf,
  withRecordOf,
} from '../harmony-600-650-700/runs650.ts';
import { Remote, type Action, type Key } from './filemodel.ts';

const DOCUMENT = 'h350_count_document';
const BEFORE = 'h350_learned_channel_up_document';
const RUN = 'h350_count_run';
const LOG = 'tuned_and_help_monitor_log';

/** The KPN's group in these builds and the places of its ChannelDown, its learned ChannelUp and the record sharing ChannelDown's opening frame. */
const KPN = {
  group: 3,
  channelDown: 11,
  channelUp: 13,
  sharingTheOpening: 15,
};

/** The keys the run presses, by the scan codes `reference/remotes/harmony-350/keys.md` gives them. */
const SCANS: Readonly<Record<string, number>> = {
  DvdMusic: 4,
  ChannelDown: 41,
  ChannelUp: 55,
};
const scanOf = (key: Key): number => (typeof key === 'number' ? key : SCANS[key]!);

/** The run's steps after the preamble: the device key's short press, Channel Down twice, Channel Up. */
const ACTIONS: readonly Action[] = [
  { short: 'DvdMusic' },
  { press: 'ChannelDown' },
  { press: 'ChannelDown' },
  { press: 'ChannelUp' },
];

/** Each step's sends as `group.code`, walked by the family's model of the remote from the start up. */
function walked(c: Container): string[][] {

  const remote = new Remote(c, scanOf);
  assert.deepEqual(remote.start(), [], 'the start up sends nothing');

  return ACTIONS.map((action) => remote.act(action).map((one) => `${one.group}.${one.code}`));

}

test('Harmony 350: the document is the one before with the count alone, and the build differs from the build before in the KPN\'s Channel Down record',
  lab.skipUnless(DOCUMENT, BEFORE), () => {

    const document = documentOf(DOCUMENT);

    // The Denon's wait and pace the document before held already; the count on the KPN's Channel Down is new.
    assert.deepEqual(tuningsOf(document), {
      sending: [
        ['Denon VolumeUp', { heldDelayMs: 600, heldPaceMs: 200 }],
        ['KPN ChannelDown', { copies: 5 }],
      ],
      alwaysSendInput: [],
    });
    assert.deepEqual(tuningsOf(documentOf(BEFORE)), {
      sending: [['Denon VolumeUp', { heldDelayMs: 600, heldPaceMs: 200 }]],
      alwaysSendInput: [],
    });
    assert.deepEqual(untunedOf(document), untunedOf(documentOf(BEFORE)));

    const now = heldRecords(parse(builtOf(DOCUMENT)));
    const was = heldRecords(parse(builtOf(BEFORE)));

    const differing = now.flatMap((group, g) => group
      .map((record, r) => (isDeepStrictEqual(record, was[g]![r]) ? '' : `${g}.${r}`))
      .filter((one) => one !== ''));

    assert.deepEqual(now.map((group) => group.length), [51, 51, 47, 45, 8, 47, 5, 26]);
    assert.deepEqual(was.map((group) => group.length), [51, 51, 47, 45, 8, 47, 5, 26]);
    assert.deepEqual(differing, [`${KPN.group}.${KPN.channelDown}`]);

  });

test('Harmony 350: the document built again is the file the unit was given, byte for byte, at the moment its journal states',
  lab.skipUnless(DOCUMENT), () => {

    const built = buildFromRecipe(recipe.open(JSON.parse(text(DOCUMENT))), { builtAt: stampOf(DOCUMENT) });
    assert.equal(built.kind, 'configuration');

    const bytes = (built as { bytes: Uint8Array }).bytes;

    assert.equal(stampOf(DOCUMENT), '2026-12-05T19:11:43');
    assert.deepEqual([bytes.length, Buffer.from(withRecordOf(bytes, builtOf(DOCUMENT))).equals(Buffer.from(builtOf(DOCUMENT)))], [125660, true]);

  });

test('Harmony 350: Channel Down\'s first block holds the opening frame and five repeats where the build before\'s holds one, the held block the same in both, and the record sharing its opening holds two',
  lab.skipUnless(DOCUMENT, BEFORE), () => {

    const now = recordAt(builtOf(DOCUMENT), KPN.group, KPN.channelDown);
    const was = recordAt(builtOf(BEFORE), KPN.group, KPN.channelDown);

    assert.deepEqual([shapes(now.once), shapes(now.held)], [[67, 3, 3, 3, 3, 3], [3]]);
    assert.deepEqual([shapes(was.once), shapes(was.held)], [[67, 3], [3]]);
    assert.deepEqual([ms(fromFirstMark(now.once)), ms(fromFirstMark(was.once))], [647.2, 215.7]);
    assert.deepEqual([ms(lengthOf(now.held)), ms(lengthOf(was.held))], [107.9, 107.9]);

    // The control: the KPN's other record that opens with the same frame keeps two frames, as 3.11 did before.
    const sharing = recordAt(builtOf(DOCUMENT), KPN.group, KPN.sharingTheOpening);

    assert.deepEqual([shapes(sharing.once), shapes(sharing.held)], [[67, 3], [3]]);

  });

test('Harmony 350: each tap of Channel Down sent the six frames of the tuned first block, and Channel Up its learned code\'s four, each step the family\'s walk of the build',
  lab.skipUnless(DOCUMENT, BEFORE, RUN, LOG), () => {

    const c = parse(builtOf(DOCUMENT));
    const run = runOf(RUN);
    const log = loggedFrames(LOG);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'DVD/Music',
      'Channel Down, a short tap',
      'Channel Down, a short tap',
      'Channel Up',
    ]);
    assert.ok(run.steps.every((step) => step.reached), 'every step reached');

    // The walk, the same in the build before: the record changed, not the key.
    const expected = [[], ['3.11'], ['3.11'], ['3.13']];

    assert.deepEqual(walked(c), expected);
    assert.deepEqual(walked(parse(builtOf(BEFORE))), expected);

    // Each tap: one press of five repeats in the run, six frames in the log, each the tuned first block's at its place.
    const once = framesOfTrain(recordAt(builtOf(DOCUMENT), KPN.group, KPN.channelDown).once);

    for (const at of [2, 3]) {

      const presses = run.steps[at]!.presses;
      const frames = framesOfPress(log, presses[0]!);

      assert.deepEqual(presses.map((press) => [press.frame.number, press.repeats]), [['20ff807f', 5]], run.steps[at]!.instruction);
      assert.deepEqual(frames.map((one, k) => sameFrame(once[k]!, one.pulses)), Array(6).fill(true), run.steps[at]!.instruction);
      assert.equal(ms(pace(startsOf(frames), 0)), 107.8, run.steps[at]!.instruction);

    }

    // Channel Up: the learned code, four frames of 35, 33, 33 and 33 durations, decoded as no number.
    const up = run.steps[4]!.presses;
    const upFrames = framesOfPress(log, up[0]!);
    const learned = framesOfTrain(recordAt(builtOf(DOCUMENT), KPN.group, KPN.channelUp).once);

    assert.deepEqual(up.map((press) => [press.frame.number, press.repeats]), [[undefined, 3]]);
    assert.deepEqual(upFrames.map((one) => one.pulses.length), [35, 33, 33, 33]);
    assert.deepEqual(upFrames.map((one, k) => sameFrame(learned[k]!, one.pulses)), [true, true, true, true]);

    // Nothing else in the log inside the run's steps.
    assert.deepEqual(framesInSteps(log, run), [0, 0, 6, 6, 4]);

  });
