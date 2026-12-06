/**
 * Which key a point falls in, on a model's real drawing.
 *
 * An application draws a remote from this package and makes it clickable: a click arrives as a point in the
 * model's own coordinates, and `pointInPath` on each key's outline says which key it landed on. Every other
 * test of this package asks about a path's extent or its flattened polygon; none asked the question the
 * interface asks, so a change to the crossing rule, or to how a curve is flattened before it is crossed,
 * would have reached an application unseen.
 *
 * **The Harmony 350's drawing is the one used**, for a measured reason: on it every one of the 55 keys is
 * found by its own centre and by that centre alone, with the key's outline as the only thing asked. That is
 * not true of every model, and an application has to know it. Where a moulding pivots, its halves are drawn
 * as wedges or rectangles wider than the moulding and clipped to the moulding's outline, `Model.rockers`,
 * and where one key sits on another (Select on a direction pad, Pause on the Harmony 600's play column) both
 * outlines hold the point and the one drawn later is on top. So on those models a hit test asks the rocker's
 * path as well and takes the last key that holds the point; that hit test is `keyAt`, held on every drawing by
 * `keyat.test.ts`. The 350's four rockers have halves that are
 * rectangles meeting on one line, which is what makes its seam the right place to assert the rule for a
 * point on an edge.
 *
 * **What the rule on an edge is**, asserted because two keys that share an edge must not both claim a click
 * on it, nor neither: the crossing count takes an outline's left and top edge as inside and its right and
 * bottom edge as outside. So the line two halves of a rocker meet on belongs to the lower half alone.
 *
 * No lab needed: the drawings are this repository's own data.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { H350, H785, keyOf, pathBounds, pointInPath } from '../src/index.ts';
import type { Key, Model } from '../src/types.ts';

/** The names of every key whose own outline holds the point, in the model's drawing order. */
function keysHolding(
  model: Model,
  x: number,
  y: number,
): string[] {

  return model.keys
    .filter((key) => pointInPath(key.shape.path, x, y))
    .map((key) => key.name);

}

/** A key by name, or a failure that names it: a renamed key should not read as a missed point. */
function key(model: Model, name: string): Key {

  const found = keyOf(model, name);

  assert.ok(found, `${model.id} draws no key named ${name}`);

  return found;

}

test('a point in the middle of a key is inside that key and inside no other', () => {

  // Select sits in the middle of the direction pad, with a key on each of its four sides, so a rule
  // that reached a neighbour would show here first.
  const select = key(H350, 'Select');
  const { cx, cy } = select.shape;

  assert.equal(pointInPath(select.shape.path, cx, cy), true);
  assert.deepEqual(keysHolding(H350, cx, cy), ['Select']);

});

test('a point on the case between two keys is inside the case and inside no key', () => {

  // Halfway between the 1 and the 2, on the line through their centres: plastic, and no key.
  const one = key(H350, 'Number1');
  const two = key(H350, 'Number2');
  const x = (one.shape.cx + two.shape.cx) / 2;
  const y = one.shape.cy;

  assert.equal(pointInPath(H350.case, x, y), true, 'the point is on the remote');
  assert.deepEqual(keysHolding(H350, x, y), []);

});

test('a point off the remote is inside nothing, the case included', () => {

  // Outside the drawing altogether, and just inside its box where the case's rounded corner is not.
  for (const [x, y] of [[-10, -10], [1, 1], [H350.width + 10, H350.height / 2]] as const) {
    assert.equal(pointInPath(H350.case, x, y), false, `${x}, ${y} is off the case`);
    assert.deepEqual(keysHolding(H350, x, y), []);
  }

});

test('the corner of a curved key is outside it, though inside its box', () => {

  // A key drawn with cubics, the Harmony 350's Watch TV, and one drawn with arcs, the Harmony 785's
  // Activities: the two kinds of curve a path here holds. Half a unit in from the corner of the key's
  // extent is inside the box and outside the rounding, which is the difference between asking the
  // outline and asking the box.
  const curved: readonly (readonly [Model, string, RegExp])[] = [
    [H350, 'WatchTV', / C /],
    [H785, 'Activities', / A /],
  ];

  for (const [model, name, command] of curved) {
    const { shape } = key(model, name);
    const box = pathBounds(shape.path, true);

    assert.match(shape.path, command, `${model.id} ${name} is drawn with the curve this case is about`);
    assert.equal(pointInPath(shape.path, shape.cx, shape.cy), true, `${model.id} ${name}: its centre`);

    const corners = [
      [box.minX + 0.5, box.minY + 0.5],
      [box.maxX - 0.5, box.minY + 0.5],
      [box.maxX - 0.5, box.maxY - 0.5],
      [box.minX + 0.5, box.maxY - 0.5],
    ] as const;

    for (const [x, y] of corners) {
      assert.equal(pointInPath(shape.path, x, y), false, `${model.id} ${name}: the corner at ${x}, ${y}`);
    }
  }

});

test('a point on the line two halves of a rocker meet on falls in the lower half alone', () => {

  // The four rockers of the Harmony 350, each two rectangles that share one horizontal line. A click on
  // that line has to land on exactly one key: the line is the lower half's top edge, which is inside,
  // and the upper half's bottom edge, which is outside.
  const halves = [
    ['UpArrow', 'DownArrow'],
    ['VolumeUp', 'VolumeDown'],
    ['ChannelUp', 'ChannelDown'],
    ['Play', 'Pause'],
  ] as const;

  assert.deepEqual(
    H350.rockers?.map((rocker) => rocker.keys),
    halves,
    'the rockers this test walks are the drawing\'s',
  );

  for (const [upperName, lowerName] of halves) {
    const upper = pathBounds(key(H350, upperName).shape.path);
    const lower = pathBounds(key(H350, lowerName).shape.path);

    assert.equal(upper.maxY, lower.minY, `${upperName} and ${lowerName} meet on one line`);

    const x = (upper.minX + upper.maxX) / 2;

    assert.deepEqual(keysHolding(H350, x, upper.maxY), [lowerName]);
  }

});

test('an outline holds its left and top edge and not its right and bottom edge', () => {

  // The rule behind the seam above, on one rectangle of the drawing, so that a change to it is named
  // by a test of its own. The rectangle's corners are literals of the drawing and are read from it.
  const { shape } = key(H350, 'UpArrow');
  const box = pathBounds(shape.path);
  const midX = (box.minX + box.maxX) / 2;
  const midY = (box.minY + box.maxY) / 2;

  assert.equal(shape.form, 'poly');
  assert.equal(pointInPath(shape.path, box.minX, midY), true, 'the left edge');
  assert.equal(pointInPath(shape.path, midX, box.minY), true, 'the top edge');
  assert.equal(pointInPath(shape.path, box.maxX, midY), false, 'the right edge');
  assert.equal(pointInPath(shape.path, midX, box.maxY), false, 'the bottom edge');

});

test('a point in the hole of a band is outside it, by the even odd rule', () => {

  // No key of a drawing is asked about its hole today, so this is a path written here: a square with a
  // square cut out of it, as a band traced outer edge then inner edge is. The rule is stated in the
  // function's own description, and an interface that draws a ring shaped key leans on it.
  const band = 'M 0 0 H 10 V 10 H 0 Z M 3 3 H 7 V 7 H 3 Z';

  assert.equal(pointInPath(band, 1, 5), true, 'in the band');
  assert.equal(pointInPath(band, 5, 5), false, 'in the hole');
  assert.equal(pointInPath(band, 11, 5), false, 'past the band');

});

test('each of the 55 keys of the Harmony 350 is found by its own centre, and by it alone', () => {

  // The population claim: no key of this drawing is unreachable by a click, and no centre is claimed
  // by two keys. Counted exactly, so a key added to the drawing moves the number in this file's diff.
  const found = H350.keys.filter((candidate) => {
    const holding = keysHolding(H350, candidate.shape.cx, candidate.shape.cy);

    return holding.length === 1 && holding[0] === candidate.name;
  });

  assert.equal(H350.keys.length, 55);
  assert.equal(found.length, 55);

  // And every key is rotated by nothing, which is what lets the centre be asked as it stands: a key
  // with an angle is drawn turned about its centre, and a point would be turned back before asking.
  assert.equal(H350.keys.filter((candidate) => candidate.angle !== 0).length, 0);

});
