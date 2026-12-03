/**
 * What a learn's capture holds, `learncapture.ts`, held against the learns the bench Harmony 650 on 0.2 brought back:
 * its first frame, whether it holds a code at all, whether two captures agree, and which of two that agree is kept.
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
 * * Agreement, on the first frame: the nine LG captures differed pairwise by at most 32 microseconds in any one flash
 *   or pause, 6.0% of the shorter, and in carrier by 5 Hz; the six KPN captures by at most 6 microseconds, 1.9%, and
 *   not at all in carrier; the Denon's two by at most 5 microseconds and 11 Hz. Two other codes with first frames as
 *   long differ from them by far more: the LG TV's VolumeUp from its Mute by 1128 microseconds in a pause, 564 against
 *   1692, and the KPN box's ChannelUp from its Mute in three places, by up to 320 microseconds, 330 against 650. So `AGREE_SHARE`, 15%, with a
 *   floor of `AGREE_US`, 100 microseconds, and `AGREE_CARRIER_SHARE`, 2%, take every pair of one code and refuse every
 *   other pair measured, the broken ones by their length.
 * * The carrier on the Harmony 300 and 350, on 1.4.0: the KPN box's ChannelUp came back as 56291, 56478, 56667 and
 *   56856 Hz over their learns, so two whole presses of one code lay 565 Hz apart, 1.0% of the lower and 2 Hz over the
 *   1% the 650's learns had suggested; a learn on the 300 asked for two presses more because of it. 2% takes that pair.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { require_, skipUnless } from '@freeharmony-sdk/lab';

import { captureOfReports, decodeLearnReport, type LearnCapture } from '../../src/learn.ts';
import {
  AGREE_CARRIER_SHARE,
  AGREE_SHARE,
  AGREE_US,
  FEWEST_FLASHES_OF_A_CODE,
  FRAME_GAP_US,
  capturesAgree,
  firstFrame,
  keptOf,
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

/** Every pair of a list once, the earlier first. */
const pairsOf = <T>(list: readonly T[]): [T, T][] => list.flatMap((one, at) => list
  .slice(at + 1)
  .map((other): [T, T] => [one, other]));

test('every two captures of one key agree: the nine of the LG TV\'s Mute, the six of the KPN box\'s and the Denon\'s two', skipUnless(...WHOLE), () => {

  assert.equal(AGREE_SHARE, 0.15);
  assert.equal(AGREE_US, 100);
  assert.equal(AGREE_CARRIER_SHARE, 0.02);

  for (const list of [LG_MUTE, KPN_MUTE, DENON_MUTE]) {
    for (const [one, other] of pairsOf(list)) {
      assert.deepEqual(capturesAgree(captureOf(one), captureOf(other)), { agree: true }, `${one} and ${other}`);
    }
  }

  // The spread the tolerances were chosen over, measured here as they were then: the widest difference of one flash or
  // pause between two captures of one code, in microseconds and as a share of the shorter, and of carriers in hertz.
  const spread = (list: readonly string[]): { us: number; share: number; hz: number } => {
    let us = 0;
    let share = 0;
    let hz = 0;

    for (const [one, other] of pairsOf(list)) {
      const a = captureOf(one);
      const b = captureOf(other);
      const fb = firstFrame(b);
      hz = Math.max(hz, Math.abs(a.carrierHz - b.carrierHz));

      firstFrame(a).forEach((x, at) => {
        const y = fb[at] as number;
        us = Math.max(us, Math.abs(x - y));
        share = Math.max(share, Math.abs(x - y) / Math.min(x, y));
      });
    }

    return { us, share: Math.round(share * 1000) / 10, hz };
  };

  assert.deepEqual(spread(LG_MUTE), { us: 32, share: 6.0, hz: 5 });
  assert.deepEqual(spread(KPN_MUTE), { us: 6, share: 1.9, hz: 0 });
  assert.deepEqual(spread(DENON_MUTE), { us: 5, share: 1.2, hz: 11 });

});

test('a broken capture and another code do not agree with a whole one, each for its reason', skipUnless(LG_MUTE[0]!, KPN_MUTE[0]!, DENON_MUTE[0]!, ...NO_CODE, ...BROKEN_BUT_A_CODE, ...OTHER_CODES), () => {

  const lg = captureOf(LG_MUTE[0]!);
  const kpn = captureOf(KPN_MUTE[0]!);
  const denon = captureOf(DENON_MUTE[0]!);
  const why = (one: LearnCapture, other: LearnCapture): string | undefined => capturesAgree(one, other).why;

  // The broken ones by their length.
  assert.equal(why(captureOf('h650_learn_lg_mute_fading'), lg), 'one first frame holds 63 flashes and pauses and the other 67');
  assert.equal(why(captureOf('h650_learn_denon_mute_fading'), denon), 'one first frame holds 31 flashes and pauses and the other 99');
  assert.equal(why(captureOf('h650_learn_lg_mute_part'), lg), 'one first frame holds 7 flashes and pauses and the other 67');
  assert.equal(why(captureOf('h650_learn_lg_volumeup_repeat_alone'), lg), 'one first frame holds 3 flashes and pauses and the other 67');

  // Two other codes as long, by a pause.
  assert.equal(why(captureOf('h650_learn_lg_volumeup'), lg), 'pause 18 differs, 564 and 1692 microseconds');
  assert.equal(why(captureOf('h650_learn_kpn_channelup'), kpn), 'flash 17 differs, 627 and 309 microseconds');

  // And two codes of one count and carrier near enough, the Denon's and the LG's, by their length again; the carrier
  // check alone would not tell them apart, 38.01 against 38.09 kHz.
  assert.ok(Math.abs(denon.carrierHz - lg.carrierHz) < AGREE_CARRIER_SHARE * lg.carrierHz);
  assert.equal(capturesAgree(denon, lg).agree, false);

});

test('the tolerances on either side: a share of the shorter or the floor, whichever is larger, and the carrier', () => {

  const nec = (durations: number[], carrierHz = 38_000) => ({ carrierHz, durations });
  const frame = [9000, 4500, 560, 1690, 560];

  // A share: 15% of the shorter of 4500 and its neighbour is 675.
  assert.equal(capturesAgree(nec(frame), nec([9000, 4500 + 675, 560, 1690, 560])).agree, true);
  assert.equal(capturesAgree(nec(frame), nec([9000, 4500 + 676, 560, 1690, 560])).agree, false);

  // The floor, where the share gives less: 15% of 560 is 84, and 100 still agrees.
  assert.equal(capturesAgree(nec(frame), nec([9000, 4500, 660, 1690, 560])).agree, true);
  assert.equal(capturesAgree(nec(frame), nec([9000, 4500, 661, 1690, 560])).agree, false);

  // The carrier: 2% of the lower.
  assert.equal(capturesAgree(nec(frame, 38_000), nec(frame, 38_760)).agree, true);
  assert.match(capturesAgree(nec(frame, 38_000), nec(frame, 38_761)).why ?? '', /the carriers differ/);

  // The two carriers a Harmony 300 measured on two whole presses of the KPN box's ChannelUp, 565 Hz apart, agree.
  assert.equal(capturesAgree(nec(frame, 56_291), nec(frame, 56_856)).agree, true);

  // And the Plasma's carrier is still told from the LG TV's, 36.37 against 38.09 kHz.
  assert.match(capturesAgree(nec(frame, 36_370), nec(frame, 38_090)).why ?? '', /the carriers differ/);

  // What follows the first frame is not compared.
  assert.equal(capturesAgree(nec(frame), nec([...frame, 40_000, 9000, 2250, 560])).agree, true);

});

test('of two that agree, the shorter whole capture is kept, and the earlier where both are as long', skipUnless(...LG_MUTE, ...KPN_MUTE), () => {

  // The LG TV's Mute came to 71 and 75, the KPN box's to 103 and 137.
  const lgShort = captureOf('h650_learn_lg_mute_6');
  const lgLong = captureOf('h650_learn_lg_mute_1');
  const kpnShort = captureOf('h650_learn_kpn_mute_2');
  const kpnLong = captureOf('h650_learn_kpn_mute_1');

  assert.deepEqual([lgShort.durations.length, lgLong.durations.length], [71, 75]);
  assert.deepEqual([kpnShort.durations.length, kpnLong.durations.length], [103, 137]);
  assert.equal(keptOf(lgLong, lgShort), lgShort);
  assert.equal(keptOf(lgShort, lgLong), lgShort);
  assert.equal(keptOf(kpnLong, kpnShort), kpnShort);

  const twin = captureOf('h650_learn_lg_mute_7');

  assert.equal(twin.durations.length, 71);
  assert.equal(keptOf(lgShort, twin), lgShort);

});
