/**
 * `keyAt`, the key under a point of a model's drawing, on every drawing the package holds.
 *
 * An application shows the drawing and has to say which key a person clicked. Asking each key's outline whether it
 * holds the point finds exactly one key only on the Harmony 300 and 350 drawings: everywhere else outlines stack or
 * reach past what is drawn. Select sits inside the direction pad, which is one moulding under it; on the Harmony 600,
 * 650, 665 and 700 Pause is inset in the lower half of Play's outline; a moulding's halves are regions wider than the
 * moulding, clipped to it, so a half's region reaches over the case and, on some drawings, over other keys; and the
 * Harmony 880 family's eight keys beside the screen are drawn turned about their centres, so the outline as written
 * is not the outline on screen.
 *
 * `keyAt` answers as the browser does, the key drawn last that paints the point, and these tests hold it to that on
 * the cases above and on every key of every drawing.
 *
 * **Why some keys are found by another point than their centre.** A key's centre is the middle of its outline's box.
 * For a moulding's segment that box is the segment's region, so its middle can fall off the moulding: in a pad arm's
 * triangle beyond the pad, past a band's inner edge, or over the key next to it. For a crescent it falls in the
 * hollow. And Play's centre on the Harmony 600 is under Pause. Each such key is found instead by a point the drawing
 * itself says is on the key, in this order: where its symbol is printed (`markAt`), where its word is printed at a
 * place of its own, the middle of its own printed mark, or, for the Harmony Touch's pad, which prints nothing, a point
 * stated below. Each of those points is shown to be on that key alone: with the key taken out of the drawing, nothing
 * is under the point.
 *
 * No lab needed: the drawings are this repository's own data.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  H350,
  H525,
  H600,
  H880,
  MODELS,
  ONE,
  TOUCH,
  keyAt,
  keyOf,
  pathBounds,
  pointInPath,
} from '../src/index.ts';
import type { Key, Model } from '../src/types.ts';

/** Which of the drawing's own points finds a key whose centre does not. */
type OtherPoint =
  | 'markAt'
  | 'label'
  | 'mark'
  | 'stated';

/**
 * The keys of each drawing that are not found by their own centre, and the point that finds each. Every other key
 * is found by its centre, so the count of those is the key count less this list, asserted per model below.
 *
 * Measured on the drawings as they stand; a key added, moved or redrawn moves this table in the diff.
 */
const NOT_BY_CENTRE: Readonly<Record<string, Readonly<Record<string, OtherPoint>>>> = {
  h300: {},
  h300eu: {},
  h350: {},
  // The band's four ends are wedges reaching past the band, and Glow's region reaches over the 8.
  h515: {
    ChannelUp: 'markAt',
    ChannelDown: 'markAt',
    Glow: 'label',
    VolumeDown: 'markAt',
    VolumeUp: 'markAt',
  },
  h525: {
    ChannelUp: 'markAt',
    ChannelDown: 'markAt',
    Glow: 'label',
    VolumeDown: 'markAt',
    VolumeUp: 'markAt',
  },
  h555: {
    ChannelUp: 'markAt',
    ChannelDown: 'markAt',
    Glow: 'label',
    VolumeDown: 'markAt',
    VolumeUp: 'markAt',
  },
  // Play's centre is under Pause, which is drawn after it.
  h600: { Play: 'mark' },
  h650: { Play: 'mark' },
  h665: { Play: 'mark' },
  h700: { Play: 'mark' },
  h720: {},
  h785: {},
  // The two crescents' centres fall in their hollows, and the band's and the edge keys' regions reach past them.
  h880: {
    Device: 'label',
    Media: 'label',
    VolumeUp: 'markAt',
    UpArrow: 'markAt',
    DownArrow: 'markAt',
    ChannelUp: 'markAt',
  },
  h880pro: {
    Device: 'label',
    Media: 'label',
    VolumeUp: 'markAt',
    VolumeMute: 'label',
    DownArrow: 'markAt',
    UpArrow: 'markAt',
    PrevChannel: 'label',
    ChannelUp: 'markAt',
  },
  h885: {
    Device: 'label',
    Media: 'label',
    VolumeUp: 'markAt',
    Red: 'markAt',
    Green: 'markAt',
    Yellow: 'markAt',
    Blue: 'markAt',
    ChannelUp: 'markAt',
  },
  h890pro: {
    Device: 'label',
    Media: 'label',
    VolumeUp: 'markAt',
    VolumeMute: 'label',
    DownArrow: 'markAt',
    UpArrow: 'markAt',
    PrevChannel: 'label',
    ChannelUp: 'markAt',
  },
  // The pad's four arms are triangles from its centre reaching far past the pad.
  one: {
    DirectionUp: 'markAt',
    DirectionRight: 'markAt',
    DirectionDown: 'markAt',
    DirectionLeft: 'markAt',
  },
  touch: {
    DirectionUp: 'stated',
    DirectionRight: 'stated',
    DirectionDown: 'stated',
    DirectionLeft: 'stated',
  },
};

/** How many keys each drawing has that are found by their own centre, counted exactly. */
const BY_CENTRE: Readonly<Record<string, number>> = {
  h300: 55,
  h300eu: 55,
  h350: 55,
  h515: 45,
  h525: 45,
  h555: 47,
  h600: 53,
  h650: 53,
  h665: 53,
  h700: 53,
  h720: 49,
  h785: 53,
  h880: 47,
  h880pro: 47,
  h885: 47,
  h890pro: 47,
  one: 40,
  touch: 25,
};

/**
 * The Harmony Touch's pad prints nothing on its arms, so no point of the drawing marks them. Each point here is on
 * the arm's centre line, 49 units from the pad's centre at 151.139, 675.347: halfway between the edge of Select,
 * 27 units out, and the edge of the pad, about 71.7 units out.
 */
const STATED: Readonly<Record<string, readonly [number, number]>> = {
  DirectionUp: [151.139, 626.347],
  DirectionRight: [200.139, 675.347],
  DirectionDown: [151.139, 724.347],
  DirectionLeft: [102.139, 675.347],
};

/** A key by name, or a failure that names it: a renamed key should not read as a missed point. */
function key(model: Model, name: string): Key {

  const found = keyOf(model, name);

  assert.ok(found, `${model.id} draws no key named ${name}`);

  return found;

}

/** The name `keyAt` answers, which reads better in a failure than a whole key. */
function nameAt(
  model: Model,
  x: number,
  y: number,
): string | undefined {
  return keyAt(model, x, y)?.name;
}

/** The point a key is found by, when its centre does not find it: the kind of point the table names. */
function otherPoint(
  model: Model,
  found: Key,
  kind: OtherPoint,
): readonly [number, number] {

  if (kind === 'markAt') {
    assert.ok(found.markAt, `${model.id} ${found.name} states where its symbol is printed`);
    return [found.markAt.x, found.markAt.y];
  }

  if (kind === 'label') {
    const placed = found.labels?.find((label) => label.x !== undefined && label.y !== undefined);

    assert.ok(placed, `${model.id} ${found.name} prints a word at a place of its own`);

    return [placed.x!, placed.y!];
  }

  if (kind === 'mark') {
    const first = found.marks?.[0];

    assert.ok(first, `${model.id} ${found.name} carries a printed mark`);

    const box = pathBounds(first);

    return [(box.minX + box.maxX) / 2, (box.minY + box.maxY) / 2];
  }

  const stated = STATED[found.name];

  assert.ok(stated, `${model.id} ${found.name} has a stated point`);

  return stated;

}

test('every key of every drawing is found, by its centre or by the point its drawing marks on it', () => {

  // The two tables name the same drawings as the package does, so a drawing added without them fails here.
  assert.deepEqual(Object.keys(NOT_BY_CENTRE).sort(), Object.keys(MODELS).sort());
  assert.deepEqual(Object.keys(BY_CENTRE).sort(), Object.keys(MODELS).sort());

  for (const [id, model] of Object.entries(MODELS)) {
    const others = NOT_BY_CENTRE[id]!;
    const byCentre = model.keys.filter((candidate) => {
      const { cx, cy } = candidate.shape;

      return keyAt(model, cx, cy) === candidate;
    });
    const missed = model.keys
      .filter((candidate) => !byCentre.includes(candidate))
      .map((candidate) => candidate.name);

    assert.equal(byCentre.length, BY_CENTRE[id], `${id}: the keys found by their centre`);
    assert.deepEqual(missed.sort(), Object.keys(others).sort(), `${id}: the keys their centre does not find`);
    assert.equal(byCentre.length + missed.length, model.keys.length);

    for (const [name, kind] of Object.entries(others)) {
      const found = key(model, name);
      const [x, y] = otherPoint(model, found, kind);

      assert.equal(nameAt(model, x, y), name, `${id} ${name} by its ${kind} point at ${x}, ${y}`);

      // On that key alone: with the key taken out of the drawing, nothing is under the point.
      const without = {
        ...model,
        keys: model.keys.filter((candidate) => candidate !== found),
      };

      assert.equal(nameAt(without, x, y), undefined, `${id} ${name}: the point is under no other key`);
    }
  }

});

test('a point off every key answers nothing: off the remote, and on the case above the keys', () => {

  for (const model of Object.values(MODELS)) {

    // Outside the drawing altogether, on both sides.
    assert.equal(nameAt(model, -10, -10), undefined, `${model.id} above and left of the drawing`);
    assert.equal(nameAt(model, model.width + 10, model.height / 2), undefined, `${model.id} right of it`);

    // Two units below the top of the case on its centre line: plastic, and no key on any drawing.
    const x = model.width / 2;
    const y = 2;

    assert.equal(pointInPath(model.case, x, y), true, `${model.id}: the point is on the remote`);
    assert.equal(nameAt(model, x, y), undefined, `${model.id}: no key at the top of the case`);
  }

  // Between two keys of a row: halfway between the 1 and the 2 of the Harmony 350, on the line through their centres.
  const one = key(H350, 'Number1');
  const two = key(H350, 'Number2');

  assert.equal(nameAt(H350, (one.shape.cx + two.shape.cx) / 2, one.shape.cy), undefined);

});

test('Select answers Select, though the direction pad lies under it', () => {

  // Select is drawn after the four arms of the pad, and the pad's moulding runs under it, so its centre is held by
  // Select and by one arm on every drawing that has a pad. The answer is Select, the key on top.
  const drawings = [H525, H600, ONE, TOUCH];

  for (const model of drawings) {
    const select = key(model, 'Select');
    const { cx, cy } = select.shape;
    const arms = model.keys.filter((candidate) => candidate.name.startsWith('Direction'));
    const under = arms.filter((arm) => keyAt({ ...model, keys: [arm] }, cx, cy) !== undefined);

    assert.equal(under.length, 1, `${model.id}: one arm of the pad lies under Select's centre`);
    const drawnLater = model.keys.indexOf(select) > model.keys.indexOf(under[0]!);

    assert.equal(drawnLater, true, `${model.id}: Select is drawn later`);
    assert.equal(nameAt(model, cx, cy), 'Select', `${model.id}: Select's centre`);
  }

  // And on the pad beyond Select, the arm: the Harmony 600's, by where its symbol is printed.
  const up = key(H600, 'DirectionUp');
  const mark = pathBounds(up.marks![0]!);

  assert.equal(nameAt(H600, (mark.minX + mark.maxX) / 2, (mark.minY + mark.maxY) / 2), 'DirectionUp');

});

test('on the Harmony 600 Pause answers Pause and the rest of Play\'s outline answers Play', () => {

  // Play is one outline the length of the column, and Pause is inset in its lower half, drawn after it.
  const play = key(H600, 'Play');
  const pause = key(H600, 'Pause');

  assert.equal(H600.keys.indexOf(pause) > H600.keys.indexOf(play), true, 'Pause is drawn after Play');
  assert.equal(pointInPath(play.shape.path, pause.shape.cx, pause.shape.cy), true, 'Play\'s outline holds Pause');

  // Pause's centre, and Play's own centre, which is inside Pause too.
  assert.equal(nameAt(H600, pause.shape.cx, pause.shape.cy), 'Pause');
  assert.equal(pointInPath(pause.shape.path, play.shape.cx, play.shape.cy), true);
  assert.equal(nameAt(H600, play.shape.cx, play.shape.cy), 'Pause');

  // Above Pause, on Play's printed symbol: Play.
  assert.equal(nameAt(H600, play.shape.cx, 660), 'Play');
  assert.equal(pointInPath(pause.shape.path, play.shape.cx, 660), false);

});

test('a Harmony 880 key beside the screen answers where it is drawn turned, not where its path is written', () => {

  // ScreenLeft1 is drawn turned 5.2 degrees about its centre. At row 169, near its top, the turned outline reaches
  // past the written path on the right and stops short of it on the left; both points measured on this drawing.
  const left1 = key(H880, 'ScreenLeft1');
  const onTheTurnedKey = [41.5, 169] as const;
  const onTheWrittenPathOnly = [30.5, 169] as const;

  assert.equal(left1.angle, 5.2);
  assert.equal(pointInPath(left1.shape.path, ...onTheTurnedKey), false, 'outside the path as written');
  assert.equal(pointInPath(left1.shape.path, ...onTheWrittenPathOnly), true, 'inside the path as written');

  assert.equal(nameAt(H880, ...onTheTurnedKey), 'ScreenLeft1');
  assert.equal(nameAt(H880, ...onTheWrittenPathOnly), undefined);

  // The eight turned keys all answer for their own centres, which a turn about the centre leaves in place.
  const turned = H880.keys.filter((candidate) => candidate.angle !== 0);

  const ownCentre = turned.filter((candidate) => {
    const { cx, cy } = candidate.shape;

    return keyAt(H880, cx, cy) === candidate;
  });

  assert.equal(turned.length, 8);
  assert.equal(ownCentre.length, 8);

});

test('each half of a moulding answers for itself, and its region off the moulding answers for nothing of it', () => {

  // The Harmony 600's volume rocker: one moulding, two halves, each found by its own centre.
  const volumeUp = key(H600, 'VolumeUp');
  const volumeDown = key(H600, 'VolumeDown');

  assert.equal(nameAt(H600, volumeUp.shape.cx, volumeUp.shape.cy), 'VolumeUp');
  assert.equal(nameAt(H600, volumeDown.shape.cx, volumeDown.shape.cy), 'VolumeDown');

  // The Harmony 525's Glow is the bottom of a band, and its region, which the moulding clips, reaches over the 8. Its
  // region's centre is on the 8, and the 8 is what a click there hits.
  const glow = key(H525, 'Glow');

  assert.equal(pointInPath(glow.shape.path, glow.shape.cx, glow.shape.cy), true, 'the point is in Glow\'s region');
  assert.equal(nameAt(H525, glow.shape.cx, glow.shape.cy), 'Number8');

  // The Harmony Touch's pad arms are triangles from its centre 200 units long, on a pad 72 units across. The right
  // arm's region centre is over the channel rocker, and the up arm's over bare case.
  const right = key(TOUCH, 'DirectionRight');
  const up = key(TOUCH, 'DirectionUp');

  assert.equal(nameAt(TOUCH, right.shape.cx, right.shape.cy), 'ChannelUp');
  assert.equal(nameAt(TOUCH, up.shape.cx, up.shape.cy), undefined);

});
