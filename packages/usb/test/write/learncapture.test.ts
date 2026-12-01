/**
 * What a learn's capture holds, `learncapture.ts`, held against the learns the bench Harmony 650 on 0.2 brought back:
 * its first frame, and whether it holds a code at all.
 *
 * **The captures are the lab's**, each a session's reports as the learn page filed them in `reads/`, read here through
 * the same decoder a learn runs, `captureOfReports`, so the test reads both ends: the remote's words and the judgement
 * made of them. They are named in `packages/lab` by what was pressed, `docs/test-notes/harmony-650.md` holding each
 * run, and a test without them skips.
 *
 * **What the bench brought back, and what each constant rests on**:
 *
 * * Whole captures of four codes: nine of the LG TV's Mute, 38.09 kHz, a first frame of 67 flashes and pauses and a
 *   whole capture of 71 or 75; six of the KPN box's Mute, 56.29 kHz, a first frame of 35 and a whole capture of 103 or
 *   137; two of the Denon's Mute, a first frame of 99. Inside a frame no pause ran longer than 4505 microseconds, the
 *   LG code's opening pause; between two frames none was shorter than 40226, the LG code's gap before its repeat frame.
 *   So the first frame ends at the first pause over `FRAME_GAP_US`, 20 milliseconds, and each code's first frame comes
 *   out the same length every time.
 * * Broken captures: a single flash of 525 microseconds and then silence, and twice a first frame of two flashes with a
 *   pause of about 2245 between, the LG code's repeat frame with nothing of the frame it repeats. These hold no code,
 *   `FEWEST_FLASHES_OF_A_CODE`. A fading LG frame of 63 where 67 belong, a fading Denon frame of 31 of 99 and an LG
 *   frame caught part way, 7 flashes and pauses, still hold enough flashes to read as a code: telling them from a whole
 *   one takes a second capture to compare with, and the judgement here is not meant to catch them.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { require_, skipUnless } from '@freeharmony-sdk/lab';

import { captureOfReports, decodeLearnReport, type LearnCapture } from '../../src/learn.ts';
import {
  FEWEST_FLASHES_OF_A_CODE,
  FRAME_GAP_US,
  firstFrame,
  notACode,
} from '../../src/learncapture.ts';

const LG_MUTE = Array.from({ length: 9 }, (_, at) => `h650_learn_lg_mute_${at + 1}`);
const KPN_MUTE = Array.from({ length: 6 }, (_, at) => `h650_learn_kpn_mute_${at + 1}`);
const DENON_MUTE = ['h650_learn_denon_mute_1', 'h650_learn_denon_mute_2'];
const WHOLE = [...LG_MUTE, ...KPN_MUTE, ...DENON_MUTE];
const NO_CODE = ['h650_learn_lg_mute_one_flash', 'h650_learn_lg_mute_repeat_alone', 'h650_learn_lg_volumeup_repeat_alone'];
const BROKEN_BUT_A_CODE = ['h650_learn_lg_mute_fading', 'h650_learn_denon_mute_fading', 'h650_learn_lg_mute_part'];
const OTHER_CODES = ['h650_learn_lg_volumeup', 'h650_learn_kpn_channelup'];

/** A filed learn's capture, through the decoder a learn runs: its learn reports, in the order read. */
function captureOf(name: string): LearnCapture {

  const record = JSON.parse(new TextDecoder().decode(require_(name))) as { reports: string[] };
  const reports = record.reports
    .map((text) => Uint8Array.from(text.split(' ').map((byte) => parseInt(byte, 16))))
    .filter((report) => report[0] === 0x90)
    .map(decodeLearnReport);

  return captureOfReports(reports);

}

/** The pauses of a capture, the odd places of its durations. */
const pausesOf = (capture: LearnCapture): number[] => capture.durations.filter((_, at) => at % 2 === 1);

test('a pause over 20 ms ends a frame, and splits every whole capture of the bench 650 between its frames', skipUnless(...WHOLE), () => {

  assert.equal(FRAME_GAP_US, 20_000);

  // Every pause of every whole capture, inside a frame or between two: the longest inside and the shortest between are
  // the two numbers the constant sits between.
  const pauses = WHOLE.flatMap((name) => pausesOf(captureOf(name)));
  const inside = pauses.filter((us) => us <= FRAME_GAP_US);
  const between = pauses.filter((us) => us > FRAME_GAP_US);

  assert.equal(Math.max(...inside), 4505);
  assert.equal(Math.min(...between), 40226);

  // So each code's first frame is as long every time, where its whole capture is not.
  assert.deepEqual(LG_MUTE.map((name) => firstFrame(captureOf(name)).length), Array(9).fill(67));
  assert.deepEqual(KPN_MUTE.map((name) => firstFrame(captureOf(name)).length), Array(6).fill(35));
  assert.deepEqual(DENON_MUTE.map((name) => firstFrame(captureOf(name)).length), [99, 99]);
  assert.deepEqual([...new Set(LG_MUTE.map((name) => captureOf(name).durations.length))].sort(), [71, 75]);
  assert.deepEqual([...new Set(KPN_MUTE.map((name) => captureOf(name).durations.length))].sort(), [103, 137]);

});

test('the first frame runs up to the first pause over the gap, and a pause of the gap itself stays inside it', () => {

  const frame = [9000, 4500, 560];

  assert.deepEqual(firstFrame({ durations: [...frame, FRAME_GAP_US, 560] }), [...frame, FRAME_GAP_US, 560]);
  assert.deepEqual(firstFrame({ durations: [...frame, FRAME_GAP_US + 1, 560] }), frame);
  // A flash is never taken for a pause, however long it is.
  assert.deepEqual(firstFrame({ durations: [FRAME_GAP_US + 5, 500, 560] }), [FRAME_GAP_US + 5, 500, 560]);

});

test('a single flash and a repeat frame alone, as the bench 650 brought them back, hold no code', skipUnless(...NO_CODE), () => {

  assert.equal(FEWEST_FLASHES_OF_A_CODE, 3);

  const [one, repeatMute, repeatVolume] = NO_CODE.map(captureOf) as [LearnCapture, LearnCapture, LearnCapture];

  assert.deepEqual(one.durations, [525]);
  assert.equal(notACode(one), 'a single flash was heard, and a code holds many');

  for (const repeat of [repeatMute, repeatVolume]) {
    assert.equal(repeat.durations.length, 3);
    assert.equal(notACode(repeat), 'only 2 flashes were heard, and a code holds many');
  }

});

test('every whole capture holds a code, and so do the fading, the part and the other codes, which a second capture is for', skipUnless(...WHOLE, ...BROKEN_BUT_A_CODE, ...OTHER_CODES), () => {

  for (const name of [...WHOLE, ...BROKEN_BUT_A_CODE, ...OTHER_CODES]) {
    assert.equal(notACode(captureOf(name)), undefined, name);
  }

  // The shortest first frame of a whole capture, the KPN box's, holds 18 flashes, and the shortest of a broken one that
  // still reads as a code 4: the floor of three sits under both and over the two shapes measured holding none.
  const flashes = (name: string): number => (firstFrame(captureOf(name)).length + 1) / 2;

  assert.equal(Math.min(...WHOLE.map(flashes)), 18);
  assert.deepEqual(BROKEN_BUT_A_CODE.map(flashes), [32, 16, 4]);

});

test('the floor of flashes, on either side of it', () => {

  // Two flashes are no code and three are, wherever the frame ends.
  assert.notEqual(notACode({ durations: [9000, 2250, 560] }), undefined);
  assert.notEqual(notACode({ durations: [9000, 2250, 560, 40_000, 9000, 4500, 560] }), undefined);
  assert.equal(notACode({ durations: [9000, 4500, 560, 560, 560] }), undefined);

});
