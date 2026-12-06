/**
 * The room two measured durations of an infrared code agree within, `src/agreement.ts`.
 *
 * An infrared command is a lamp blinking in a precise rhythm, and a remote that learns one measures how long the
 * lamp is lit and dark in turn. An application meets this function twice: a learn keeps a code only once two presses
 * agree, and the codec takes the part a held key repeats from two frames of one capture once they agree. Both ask it
 * per pair of durations, in microseconds, so the room is this one function and nothing else.
 *
 * **Why it has a test of its own.** Until this file the room was held only through its callers, `capturesAgree` over
 * whole captures, and two bench tests wrote the formula out by hand to find where two captures part, which is a
 * second copy of the rule a change here would not have moved. Those two call this function now, and its edges are
 * stated here: the floor of 100 microseconds, the share of 15%, that the share is of the shorter of the two, where
 * the one takes over from the other, and that the order of the two durations does not matter.
 *
 * The numbers in the last test are the ones the constants were chosen against, quoted from the source's own
 * description of its measurements: the widest spread of one code heard several times, and the narrowest difference
 * between two different codes.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { AGREE_SHARE, AGREE_US, durationsAgree } from '../src/agreement.ts';

/** Asked both ways round, since nothing says which of two hearings is the first. */
function agree(one: number, other: number): boolean {

  const forward = durationsAgree(one, other);

  assert.equal(durationsAgree(other, one), forward, `${one} and ${other} answer the same in either order`);

  return forward;

}

test('a duration agrees with itself, and with one that differs by nothing', () => {
  assert.equal(agree(564, 564), true);
  assert.equal(agree(0, 0), true);
});

test('short durations agree within 100 microseconds, the floor, and not a microsecond past it', () => {

  // On 310 microseconds the share gives 46.5, less than the floor, so the floor is the room.
  assert.equal(agree(310, 356), true, 'inside the share');
  assert.equal(agree(310, 357), true, 'past the share and inside the floor');
  assert.equal(agree(310, 410), true, 'on the floor: the room is inclusive');
  assert.equal(agree(310, 411), false, 'one past the floor');

  // The floor does not shrink with the duration: against nothing at all it is still 100.
  assert.equal(agree(0, 100), true);
  assert.equal(agree(0, 101), false);

});

test('long durations agree within 15% of the shorter, and not a microsecond past it', () => {

  // On 1000 microseconds the share gives 150, more than the floor.
  assert.equal(agree(1000, 1100), true, 'inside the floor');
  assert.equal(agree(1000, 1101), true, 'past the floor and inside the share');
  assert.equal(agree(1000, 1150), true, 'on the share: the room is inclusive');
  assert.equal(agree(1000, 1151), false, 'one past the share');

  assert.equal(agree(9000, 10350), true);
  assert.equal(agree(9000, 10351), false);

});

test('the share is of the shorter of the two, so the longer does not widen its own room', () => {

  // 1000 against 1160 differ by 160: more than 15% of 1000, less than 15% of 1160, which is 174.
  assert.equal(agree(1000, 1160), false);
  assert.equal(agree(1160, 1000), false);

});

test('the share takes over from the floor between 666 and 667 microseconds', () => {

  // 15% of 666 is 99.9, so the floor still rules; 15% of 667 is 100.05, so the share does, by a hair.
  assert.equal(agree(666, 766), true);
  assert.equal(agree(666, 766.05), false, 'the floor is 100 and no more');
  assert.equal(agree(667, 767.05), true, 'the share is 100.05');
  assert.equal(agree(667, 767.06), false);

});

test('the room is the two constants and nothing else: the larger of the share and the floor', () => {

  assert.equal(AGREE_SHARE, 0.15);
  assert.equal(AGREE_US, 100);

  // Every whole duration up to 2000 against every difference up to 400, held to the rule written out once
  // here. The count of pairs that agree is stated, so a room that moved either way moves the number:
  // 101 differences for each of the 667 durations the floor rules, 67367, and 267534 where the share does.
  let agreeing = 0;

  for (let shorter = 0; shorter <= 2000; shorter += 1) {
    for (let apart = 0; apart <= 400; apart += 1) {
      const expected = apart <= Math.max(AGREE_SHARE * shorter, AGREE_US);

      assert.equal(durationsAgree(shorter, shorter + apart), expected, `${shorter} and ${shorter + apart}`);
      agreeing += expected ? 1 : 0;
    }
  }

  assert.equal(agreeing, 334_901);

});

test('one code heard twice agrees and two different codes do not, on the measured differences', () => {

  // The widest spread of one code over nine captures: 32 microseconds, 6.0% of the shorter.
  assert.equal(agree(533, 565), true);

  // Two different codes of the same length: a pause of 564 against 1692, and one of 330 against 650,
  // the narrowest difference measured between two codes.
  assert.equal(agree(564, 1692), false);
  assert.equal(agree(330, 650), false);

});
