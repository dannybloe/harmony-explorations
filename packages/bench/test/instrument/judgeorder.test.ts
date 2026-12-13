/**
 * The bench's judge of a step, `judge`, checking order across the step or per device.
 *
 * A remote keeps each device's own order, but its send queue mixes the devices by their delays: one start of the
 * Harmony 600 family's bench document went out LG TV, LG TV, KPN on the Harmony 600 and KPN, LG TV, LG TV on the
 * Harmony 650. A step stating `order: 'per device'` checks each device's order and pause among its own commands only,
 * so either mix passes, and a step stating nothing still checks the order across devices, which a power order needs.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { HeardFrame } from '../../src/irmonitor.ts';
import { judge, type Expectation, type RunPress } from '../../src/irsession.ts';

/** A press of one named command at a moment of the run, with nothing else about the frame that the judge reads. */
function press(device: string, command: string, atMs: number): RunPress {

  const frame = {
    matches: [{ device, command, config: 'built', code: 1 }],
    bare: false,
  } as unknown as HeardFrame;

  return { frame, repeats: 0, atMs };

}

// The same three commands in two mixes, the LG TV's two in their order and the KPN's one between or before them.
const EXPECT: Expectation[] = [
  { device: 'LG TV', command: 'InputNext' },
  { device: 'LG TV', command: 'OK', pauseMs: [700, 900] },
  { device: 'KPN', command: '7' },
];
const MIXED = [press('LG TV', 'InputNext', 1000), press('KPN', '7', 1400), press('LG TV', 'OK', 1800)];
const KPN_FIRST = [press('KPN', '7', 600), press('LG TV', 'InputNext', 1000), press('LG TV', 'OK', 1800)];

test('per device, each device\'s order and pause are checked among its own commands, so either mix passes', () => {

  for (const presses of [MIXED, KPN_FIRST]) {
    const verdicts = judge({ expect: EXPECT, presses, order: 'per device' });
    assert.deepEqual(verdicts.map((one) => one.ok), [true, true, true]);
  }

  // The OK's pause is counted from the LG TV's InputNext, 800 ms, not from the KPN's 7 between them.
  assert.match(judge({ expect: EXPECT, presses: MIXED, order: 'per device' })[1]!.detail, /800 ms after the previous/);

});

test('per device still fails a device\'s own commands out of order', () => {

  const swapped = [press('LG TV', 'OK', 1000), press('LG TV', 'InputNext', 1800), press('KPN', '7', 2000)];

  assert.deepEqual(judge({ expect: EXPECT, presses: swapped, order: 'per device' }).map((one) => one.ok), [true, false, true]);

});

test('the control: with no order stated the order across devices is checked, and the KPN heard first is missed', () => {

  assert.deepEqual(judge({ expect: EXPECT, presses: KPN_FIRST }).map((one) => one.ok), [true, true, false]);

});
