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
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { CODE_LEARNED, LEARNED_CLOSING_PAUSE_US, captureNumbers, codeOfCapture } from '../../src/recipe/learning.ts';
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

test('a capture of a key held down keeps its repeats, so a press sends them too', () => {

  // A frame at 108 ms intervals followed by two NEC repeat frames, as the original remote sends while a key is held.
  const frame = NEC.reduce((sum, us) => sum + us, 0);
  const repeat = [9000, 2250, 560];
  const held = [...NEC, 108_000 - frame, ...repeat, 108_000 - 11_810, ...repeat];
  const code = codeOfCapture({ carrierHz: 38000, durations: held });

  assert.deepEqual(code.learned, [...held, LEARNED_CLOSING_PAUSE_US]);
  assert.equal(code.held, undefined);
  assert.deepEqual(codeReadings(pulsesOfRun(code.learned), code.periodNs), [{ values: [SENT_BITS] }]);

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
