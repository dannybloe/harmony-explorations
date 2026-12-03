/**
 * A capture of a learn as the code a device's command holds, `codeOfCapture`.
 *
 * **Every capture here is constructed.** The lab holds no capture of a learn, Logitech's own or ours: its register,
 * the classic client's run log and the Harmony Touch's bridge logs were searched, and none of them recorded a learn
 * session. So the captures are built the way a Harmony 600 or 650 on 0.2 reports one, the flashes and pauses of a code
 * as its receiver measures them, `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code": a flash from
 * its first edge to its last, which is one carrier cycle short of the lamp's own, and a pause from the end of that to
 * the next flash's first edge, which is one cycle long. The first real capture is a bench run's.
 *
 * **The closure** is the codec's own frame reader, `codeReadings`, which a takeover reads a kept code's first run with
 * and which was written for records of Logitech's compiles, not for this: it reads the NEC frame of address `0x04` and
 * command `0x08` out of the code a capture became, measured or exact, to the same number, the frame's 32 bits in the
 * order they were sent. Built here from the four bytes and not taken from the reader.
 *
 * **What a held key repeats**, `codeOfCapture`'s held run, a rule of this project's own, decision 61: where a capture's
 * last two whole frames are alike, the held run is the last frame and the pause in front of it, and the first run closes
 * on that pause. Held here two ways:
 *
 * * **On the learns the bench filed**, each capture as the learn handed it over and the lab keeps it as `capture`: the
 *   six of the KPN box's Mute off its own remote on the Harmony 650, each a frame and two to three copies of the KPN's
 *   repeat frame, give a held run of its 33 flashes and pauses and a pause; the nine of the LG TV's Mute, sent by a Harmony
 *   One, give one where the frame is followed by two repeat frames and none where by one; the Denon's whole captures
 *   give one and its capture with a broken middle frame none; and the Harmony Touch's KPN Channel Up, which stopped in
 *   a flash, gives one from its last whole frames. **The closure** is the period of each held run, frame and pause,
 *   against the repeat the codes' definitions in Logitech's catalogue state, `Kreatel IP 22 Bit`'s 100000 microseconds
 *   and `Toshiba 32 Bit`'s repeat frame every 107865: the definitions are typed here as numbers, read off the archive,
 *   which no test reads, and the captures are the lab's.
 * * **On captures built here** for the shapes no filed capture holds alone: a frame and one unlike repeat frame, a
 *   capture stopped in a flash, a broken middle frame, the bound a frame is cut at and the room two frames agree in.
 *
 * Every one with its control: the same capture changed in the one place the claim rests on, and the answer changing.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { require_, skipUnless } from '@freeharmony-sdk/lab';

import { GAP_US } from '../../src/infrared/irframe.ts';
import {
  CODE_LEARNED,
  LEARNED_CLOSING_PAUSE_US,
  captureNumbers,
  codeOfCapture,
  type LearnedCapture,
} from '../../src/recipe/learning.ts';
import { RecipeError, pulsesOfRun, readRecipe } from '../../src/recipe/recipe.ts';
import { codeReadings } from '../../src/infrared/stated.ts';
import { recipe } from '../../src/index.ts';

const BYTES = [0x04, 0xfb, 0x08, 0xf7];

// The NEC frame as sent: a header of 9000 and 4500, a flash of 560 and a pause of 560 or 1690 per bit, low bit first,
// and a closing flash of 560.
const NEC: number[] = [9000, 4500];

for (const byte of BYTES) {
  for (let bit = 0; bit < 8; bit += 1) NEC.push(560, (byte >> bit) & 1 ? 1690 : 560);
}

NEC.push(560);

// The frame's 32 bits in the order sent, first bit highest, which is how the frame reader states a frame's value.
const SENT_BITS = BigInt(`0b${BYTES.map((byte) => [...byte.toString(2).padStart(8, '0')].reverse().join('')).join('')}`);

// The same frame as a 38 kHz receiver measures it: every flash a cycle short and every pause a cycle long.
const MEASURED = NEC.map((us, at) => (at % 2 === 0 ? us - 26 : us + 26));

test('a capture is kept word for word, with a closing pause after its last flash, the carrier truncated to nanoseconds', () => {

  const code = codeOfCapture({ carrierHz: 37999, durations: MEASURED });

  assert.deepEqual(code.learned, [...MEASURED, LEARNED_CLOSING_PAUSE_US]);
  assert.equal(code.periodNs, 26316);
  assert.equal(code.source, CODE_LEARNED);
  assert.equal(code.held, undefined);
  assert.equal(code.release, undefined);
  assert.equal(code.toggled, undefined);

});

test('the code a capture becomes reads as the frame that was sent, exact or as a receiver measured it', () => {

  assert.equal(SENT_BITS, 0x20df10efn);

  for (const durations of [NEC, MEASURED]) {
    const code = codeOfCapture({ carrierHz: 38000, durations });
    assert.deepEqual(codeReadings(pulsesOfRun(code.learned), code.periodNs), [{ values: [SENT_BITS] }]);
  }

});

test('the numbers a capture reads as are the frame\'s, keyed as the catalogue keys them, and none for a lone flash', () => {

  // The infrared monitor keys a heard frame's number the same way, so the bench holds the two side by side.
  for (const durations of [NEC, MEASURED]) {
    assert.deepEqual(captureNumbers({ carrierHz: 38000, durations }), ['20df10ef']);
  }

  // One flash is no frame, so the reader reads no number; the code is still kept, as `codeOfCapture` keeps any.
  assert.deepEqual(captureNumbers({ carrierHz: 38000, durations: [9000] }), []);

});

// A frame at 108 ms intervals followed by NEC repeat frames, as the original remote sends while a key is held.
const FRAME_US = NEC.reduce((sum, us) => sum + us, 0);
const REPEAT = [9000, 2250, 560];
const AFTER_FRAME = 108_000 - FRAME_US;
const AFTER_REPEAT = 108_000 - 11_810;

test('a capture of a key held down keeps its repeats, and its last repeat frame with the pause in front of it is what a held key repeats', () => {

  const heard = [...NEC, AFTER_FRAME, ...REPEAT, AFTER_REPEAT, ...REPEAT];
  const code = codeOfCapture({ carrierHz: 38000, durations: heard });

  // The first run is the capture as heard, closing on the pause measured in front of the last frame, so the first
  // repeat follows the press at the original's rhythm rather than after the 50 ms a code with no held run closes on.
  assert.deepEqual(code.learned, [...heard, AFTER_REPEAT]);
  assert.deepEqual(code.held, [...REPEAT, AFTER_REPEAT]);
  assert.equal(code.release, undefined);
  assert.equal(code.held.reduce((sum, us) => sum + us, 0), 108_000);
  assert.deepEqual(codeReadings(pulsesOfRun(code.learned), code.periodNs), [{ values: [SENT_BITS] }]);

  // The control: the last repeat frame's flash 20% longer than the one before, and nothing repeats.
  const unlike = [...NEC, AFTER_FRAME, ...REPEAT, AFTER_REPEAT, 10_800, 2250, 560];
  const declined = codeOfCapture({ carrierHz: 38000, durations: unlike });

  assert.equal(declined.held, undefined);
  assert.deepEqual(declined.learned, [...unlike, LEARNED_CLOSING_PAUSE_US]);

});

test('a frame and one repeat frame unlike it show nothing that repeats, so there is no held run', () => {

  const heard = [...NEC, AFTER_FRAME, ...REPEAT];
  const code = codeOfCapture({ carrierHz: 38000, durations: heard });

  assert.equal(code.held, undefined);
  assert.deepEqual(code.learned, [...heard, LEARNED_CLOSING_PAUSE_US]);

  // The control: a second repeat frame, and the two repeat frames are the last two alike.
  assert.deepEqual(codeOfCapture({ carrierHz: 38000, durations: [...heard, AFTER_REPEAT, ...REPEAT] }).held, [...REPEAT, AFTER_REPEAT]);

});

test('a capture that stopped in a flash leaves its unfinished last frame out of the comparison and of both runs', () => {

  // Two whole repeat frames and then the opening flash and pause of a third, where the learn stopped in its next flash.
  const whole = [...NEC, AFTER_FRAME, ...REPEAT, AFTER_REPEAT, ...REPEAT];
  const heard = [...whole, AFTER_REPEAT, 9000, 2250, 300];
  const code = codeOfCapture({
    carrierHz: 38000,
    durations: heard,
    cutInAFlash: true,
  });

  assert.deepEqual(code.held, [...REPEAT, AFTER_REPEAT]);
  assert.deepEqual(code.learned, [...whole, AFTER_REPEAT]);

  // The control: the same durations with the learn not stopped in a flash, so the last frame is taken as whole, is
  // compared, is unlike, and the capture is kept as heard with no held run.
  const kept = codeOfCapture({ carrierHz: 38000, durations: heard });

  assert.equal(kept.held, undefined);
  assert.deepEqual(kept.learned, [...heard, LEARNED_CLOSING_PAUSE_US]);

  // And a capture stopped in a flash with one whole frame before the cut has no two frames to compare.
  assert.equal(codeOfCapture({ carrierHz: 38000, durations: [...NEC, AFTER_FRAME, ...REPEAT], cutInAFlash: true }).held, undefined);

});

test('a broken middle frame is kept as heard in the first run, and only the last two frames decide what repeats', () => {

  const broken = [9000, 4500, 560, 560, 560];
  const heard = [...NEC, AFTER_FRAME, ...broken, 60_000, ...REPEAT, AFTER_REPEAT, ...REPEAT];
  const code = codeOfCapture({ carrierHz: 38000, durations: heard });

  assert.deepEqual(code.held, [...REPEAT, AFTER_REPEAT]);
  assert.deepEqual(code.learned, [...heard, AFTER_REPEAT]);

  // The control: the broken frame one of the last two, and nothing repeats.
  const last = [...NEC, AFTER_FRAME, ...REPEAT, AFTER_REPEAT, ...broken];

  assert.equal(codeOfCapture({ carrierHz: 38000, durations: last }).held, undefined);

});

test('frames are cut at a pause longer than the frame reader\'s own bound, and alike within the room a learn\'s two presses agree in', () => {

  assert.equal(GAP_US, 8000);

  // Three alike frames, each a header and two bits, apart by exactly the bound: one frame to the reader, nothing to
  // compare. One microsecond more and they are three frames, the last two alike.
  const frame = [3000, 1500, 500, 500, 500, 1500, 500];
  const apart = (pause: number): number[] => [...frame, pause, ...frame, pause, ...frame];

  assert.equal(codeOfCapture({ carrierHz: 38000, durations: apart(GAP_US) }).held, undefined);
  assert.deepEqual(codeOfCapture({ carrierHz: 38000, durations: apart(GAP_US + 1) }).held, [...frame, GAP_US + 1]);

  // The last frame's header pause 15% of the shorter longer than the frame before's is the same pause; a microsecond
  // more is not. A short flash 100 microseconds longer is the same flash, where 15% of it would be 75; one more is not.
  const lastFrame = (header: number, flash: number): number[] => [3000, header, flash, 500, 500, 1500, 500];
  const held = (last: number[]) => codeOfCapture({ carrierHz: 38000, durations: [...frame, 20_000, ...frame, 20_000, ...last] }).held;

  assert.ok(held(lastFrame(1725, 500)) !== undefined);
  assert.equal(held(lastFrame(1726, 500)), undefined);
  assert.ok(held(lastFrame(1500, 600)) !== undefined);
  assert.equal(held(lastFrame(1500, 601)), undefined);

});

/** A learn's capture as the lab keeps it, `capture` of a learn's file: the object the learn handed over. */
function filed(name: string): LearnedCapture {
  return (JSON.parse(new TextDecoder().decode(require_(name))) as { capture: LearnedCapture }).capture;
}

/** The sum of a run's durations, one period of a held run. */
const periodOf = (run: readonly number[]): number => run.reduce((sum, us) => sum + us, 0);

const KPN_MUTE = Array.from({ length: 6 }, (_, at) => `h650_learn_kpn_mute_${at + 1}`);
const LG_MUTE = Array.from({ length: 9 }, (_, at) => `h650_learn_lg_mute_${at + 1}`);
const DENON = ['h650_learn_denon_mute_1', 'h650_learn_denon_mute_2', 'h650_learn_denon_mute_broken_middle'];

test('the KPN box\'s Mute as the Harmony 650 learned it repeats its last frame every 100 ms, the period its definition states', skipUnless(...KPN_MUTE), () => {

  for (const name of KPN_MUTE) {
    const capture = filed(name);
    const { durations } = capture;
    const code = codeOfCapture(capture);
    const pause = durations[durations.length - 34] as number;

    // The last frame is the KPN's repeat frame, 33 flashes and pauses, and the pause in front of it some 85 ms.
    assert.deepEqual(code.held, [...durations.slice(-33), pause], name);
    assert.deepEqual(code.learned, [...durations, pause], name);
  }

  // Each the opening frame of 35 and two or three copies of the repeat frame, 103 or 137 flashes and pauses in all.
  assert.deepEqual(KPN_MUTE.map((name) => filed(name).durations.length), [137, 103, 103, 137, 137, 103]);

  // The pauses in front of each last frame, some 85.7 ms.
  assert.deepEqual(KPN_MUTE.map((name) => {
    const { durations } = filed(name);

    return durations[durations.length - 34];
  }), [85677, 85676, 85675, 85650, 85679, 85678]);

  // Each period, frame and pause, against the 100000 microseconds `Kreatel IP 22 Bit` states, within 0.1%.
  const periods = KPN_MUTE.map((name) => periodOf(codeOfCapture(filed(name)).held ?? []));

  assert.deepEqual(periods, [100042, 100046, 100043, 100015, 100045, 100047]);

  for (const period of periods) assert.ok(Math.abs(period - 100_000) <= 100, `${period}`);

  // The control: the first capture with its last frame's first pause moved from one cell to two, a different frame,
  // and nothing repeats; the code closes on the 50 ms a code with no held run closes on.
  const changed = [...filed(KPN_MUTE[0]!).durations];
  const at = changed.length - 32;

  changed[at] = (changed[at] as number) * 2;

  const declined = codeOfCapture({ carrierHz: 56291, durations: changed });

  assert.equal(declined.held, undefined);
  assert.equal(declined.learned.at(-1), LEARNED_CLOSING_PAUSE_US);

});

test('the LG TV\'s Mute repeats its repeat frame where two followed the frame, and nothing where one did', skipUnless(...LG_MUTE), () => {

  const codes = LG_MUTE.map((name) => codeOfCapture(filed(name)));

  // Five captures hold the frame and two repeat frames, 75 flashes and pauses; four the frame and one, 71.
  assert.deepEqual(LG_MUTE.map((name) => filed(name).durations.length), [75, 75, 75, 75, 75, 71, 71, 71, 71]);
  assert.deepEqual(codes.map((code) => code.held?.length), [4, 4, 4, 4, 4, undefined, undefined, undefined, undefined]);

  // Each period against `Toshiba 32 Bit`'s repeat frame every 107865 microseconds, within 0.1%.
  const periods = codes.flatMap((code) => (code.held === undefined ? [] : [periodOf(code.held)]));

  assert.deepEqual(periods, [107888, 107862, 107888, 107862, 107862]);

  for (const period of periods) assert.ok(Math.abs(period - 107_865) <= 108, `${period}`);

  // The control is the four of one repeat frame, above: the frame and the repeat frame are not alike.
  for (const code of codes.slice(5)) assert.equal(code.learned.at(-1), LEARNED_CLOSING_PAUSE_US);

});

test('the Denon\'s whole captures repeat their last frame, and the one whose middle frame came back broken repeats nothing', skipUnless(...DENON), () => {

  const [one, two, broken] = DENON.map(filed) as [LearnedCapture, LearnedCapture, LearnedCapture];

  assert.deepEqual([one, two].map((capture) => periodOf(codeOfCapture(capture).held ?? [])), [136930, 136951]);
  assert.deepEqual([one, two].map((capture) => codeOfCapture(capture).held?.length), [100, 100]);

  // Frames of 99, 45, 13 and 99 flashes and pauses: the last two unlike, so the capture is kept as heard.
  assert.equal(broken.durations.length, 259);
  assert.equal(codeOfCapture(broken).held, undefined);
  assert.deepEqual(codeOfCapture(broken).learned, [...broken.durations, LEARNED_CLOSING_PAUSE_US]);

});

test('the Harmony Touch\'s Channel Up, stopped in a flash, repeats its last whole frame and leaves the unfinished one out', skipUnless('touch_learn_kpn_channel_up_cut'), () => {

  const capture = filed('touch_learn_kpn_channel_up_cut');
  const { durations } = capture;

  assert.equal(capture.cutInAFlash, true);
  assert.equal(durations.length, 243);

  // Seven frames, of 35, 33 five times and 37 flashes and pauses; the 37 is the one the learn stopped in.
  const code = codeOfCapture(capture);
  const lastWholeEnds = durations.length - 38;
  const pause = durations[lastWholeEnds - 34] as number;

  assert.deepEqual(code.held, [...durations.slice(lastWholeEnds - 33, lastWholeEnds), pause]);
  assert.deepEqual(code.learned, [...durations.slice(0, lastWholeEnds), pause]);
  assert.equal(periodOf(code.held ?? []), 100036);

  // The control: the same capture not marked as stopped in a flash, so the unfinished frame is compared, and is unlike.
  assert.equal(codeOfCapture({ ...capture, cutInAFlash: false }).held, undefined);

});

test('a flash heard as a single edge becomes one carrier cycle, never a 0, which a run reads as something else', () => {

  const code = codeOfCapture({ carrierHz: 38000, durations: [9000, 4500, 0, 20_000, 560] });

  assert.deepEqual(code.learned, [9000, 4500, 27, 20_000, 560, LEARNED_CLOSING_PAUSE_US]);

  // A pause of no length between two flashes is a 0 the run notation does hold, two flashes side by side, and stays.
  assert.deepEqual(codeOfCapture({ carrierHz: 38000, durations: [560, 0, 560] }).learned, [560, 0, 560, LEARNED_CLOSING_PAUSE_US]);

});

test('the code goes into a document as a command\'s code and comes back out of the document reader as it went in', () => {

  const code = codeOfCapture({ carrierHz: 37999, durations: MEASURED });
  const document = {
    ...recipe.create({ name: 'Harmony 650', skin: 72 }),
    devices: [{ id: 'd1', name: 'Projector', device: 'Projector', commands: { Learned: { code } } }],
  };

  const read = readRecipe(JSON.parse(JSON.stringify(document)));

  assert.deepEqual(read.devices[0]?.commands?.['Learned']?.code, code);

});

test('a capture no learn makes is refused, naming what is wrong', () => {

  const refused = (capture: { carrierHz: number; durations: number[] }, pattern: RegExp) => assert.throws(
    () => codeOfCapture(capture),
    (error: unknown) => error instanceof RecipeError && pattern.test(error.message),
  );

  refused({ carrierHz: 0, durations: NEC }, /carrier of 0 hertz/);
  refused({ carrierHz: Number.NaN, durations: NEC }, /is not a carrier/);
  refused({ carrierHz: 38000, durations: [] }, /0 durations does not run from a flash to a flash/);
  refused({ carrierHz: 38000, durations: [9000, 4500] }, /2 durations/);
  refused({ carrierHz: 38000, durations: [9000, 4500.5, 560] }, /duration 2, 4500.5/);
  refused({ carrierHz: 38000, durations: [9000, -1, 560] }, /duration 2, -1/);

});
