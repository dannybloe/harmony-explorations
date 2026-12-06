/**
 * The shape builders a geometry table is written with, on `@freeharmony-sdk/silhouettes/internal`: the ones no
 * drawing of ours uses today, `pill`, `circle`, `arcRing` and `cross`, asked the way a new drawing would ask them.
 *
 * **Why they have a test and no caller.** Every model drawn so far was traced from its photograph, so the committed
 * drawings use `traced`, `segment` and a few others, and these four went unused. They stay because they are the
 * vocabulary the `draw-remote` skill writes a key with where a photograph shows a plain form (a pill shaped key, a
 * round one, a segment of a ring, a direction pad's cross), and a builder nobody calls is a builder whose numbers
 * nobody checks. A drawing leans on two things from each: that the centre and size it reports are the shape it
 * draws, since a label and a mark are placed against them, and that the key under a point is found inside it, which
 * is the click.
 *
 * **What is claimed**, per builder:
 *
 * * the extent of the path drawn, `pathBounds`, is the box the shape reports, centre and size, to a thousandth
 *   (the builders round coordinates to three decimals);
 * * the reported centre is inside the path and a point just outside the box is not, by `pointInPath`, the hit test
 *   an application clicks with. For `arcRing` the centre reported is the middle of the segment's own arc, so a label
 *   lands on the blade, and the centre of the ring is outside it;
 * * `pill` is a rounded rectangle whose radius is half its shorter side, and says so in its form.
 *
 * No lab needed: the shapes are this repository's own code.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  arcRing,
  circle,
  cross,
  pathBounds,
  pill,
  pointInPath,
} from '../src/internal.ts';
import type { Shape } from '../src/types.ts';

/** Equal to a thousandth, the precision the builders write coordinates at. */
function near(actual: number, expected: number, what: string): void {
  assert.ok(Math.abs(actual - expected) <= 0.001, `${what}: ${actual} against ${expected}`);
}

/** The box a shape reports, its centre and size, against the extent of the path it draws. */
function reportsWhatItDraws(shape: Shape, what: string): void {

  const box = pathBounds(shape.path);

  near((box.minX + box.maxX) / 2, shape.cx, `${what}'s centre across`);
  near((box.minY + box.maxY) / 2, shape.cy, `${what}'s centre down`);
  near(box.maxX - box.minX, shape.w, `${what}'s width`);
  near(box.maxY - box.minY, shape.h, `${what}'s height`);

}

test('a pill, a circle and a cross report the box they draw, hold their centre and not a point past their edge', () => {

  const shapes: readonly [string, Shape][] = [
    ['a wide pill', pill(10, 20, 60, 20)],
    ['a tall pill', pill(5, 5, 12, 40)],
    ['a circle', circle(50, 50, 18)],
    ['a cross', cross(40, 60, 22, 7, 2)],
  ];

  for (const [what, shape] of shapes) {
    reportsWhatItDraws(shape, what);

    assert.equal(pointInPath(shape.path, shape.cx, shape.cy), true, `${what} holds its centre`);
    assert.equal(pointInPath(shape.path, shape.cx + shape.w / 2 + 0.5, shape.cy), false, `${what} ends at its right edge`);
    assert.equal(pointInPath(shape.path, shape.cx, shape.cy - shape.h / 2 - 0.5), false, `${what} ends at its top edge`);
  }

  // A pill is a rounded rectangle whose ends are semicircles, so it names itself one.
  assert.equal(pill(10, 20, 60, 20).form, 'pill');

  // A cross is a clover and not a square: the corner of its box, between two arms, is outside it.
  const pad = cross(40, 60, 22, 7, 2);

  assert.equal(pointInPath(pad.path, 40 - 20, 60 - 20), false);
  assert.equal(pointInPath(pad.path, 40 - 20, 60), true, 'the end of the left arm');

});

test('a segment of a ring reports the middle of its own arc as its centre, which it holds, and leaves the ring\'s centre out', () => {

  // The Harmony 525's volume blade, as the module header describes it: from about ten o'clock round to seven,
  // clockwise from twelve, between two radii.
  const blade = arcRing(100, 100, 30, 45, 210, 300);

  assert.equal(blade.form, 'arc');
  assert.equal(pointInPath(blade.path, blade.cx, blade.cy), true, 'the blade holds its reported centre');
  assert.equal(pointInPath(blade.path, 100, 100), false, 'the ring\'s centre is the hole');

  // The reported centre is on the middle radius, at the middle angle: half way from 210 to 300 degrees is 255,
  // which is left of the ring's centre and a little below it.
  near(Math.hypot(blade.cx - 100, blade.cy - 100), 37.5, 'the centre\'s distance from the ring\'s');
  // Clockwise from twelve, an angle a puts a point at x = r sin a and y = -r cos a from the centre, y growing down.
  const middle = (255 * Math.PI) / 180;

  near(blade.cx, 100 + 37.5 * Math.sin(middle), 'the centre\'s x, left of the ring\'s centre');
  near(blade.cy, 100 - 37.5 * Math.cos(middle), 'the centre\'s y, a little below the ring\'s centre');

  // A point at the same angle inside the inner radius and one past the outer radius are both outside the blade.
  const at = (r: number): [number, number] => {
    const rad = ((255 - 90) * Math.PI) / 180;
    return [100 + r * Math.cos(rad), 100 + r * Math.sin(rad)];
  };

  assert.equal(pointInPath(blade.path, ...at(28)), false, 'inside the inner radius');
  assert.equal(pointInPath(blade.path, ...at(47)), false, 'past the outer radius');
  assert.equal(pointInPath(blade.path, ...at(31)), true, 'just inside the blade');

});
