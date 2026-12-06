/**
 * Which key lies under a point of a model's drawing: the question an interface asks when a person clicks the remote.
 *
 * A host that shows the drawing in a browser can let the browser answer it, by the element under the pointer. A
 * host that needs the answer without the SVG on screen, a test, a drawing on a canvas, a hover in a process that
 * holds only the data, asks this function, and gets the answer the browser would have given. That agreement is the
 * whole specification, so the function walks the same data `toSvg` draws, in the same order, with the same
 * transforms.
 */
import { pointInPath } from './path.ts';
import type { Key, Model } from './types.ts';

/**
 * The point turned back by a key's own angle, about the key's own centre.
 *
 * `toSvg` puts a key's angle on its group as `rotate(angle cx cy)` and leaves the path as measured, so the outline a
 * person sees is the path turned by the angle. Asking the path as written about the point as given would ask the
 * outline before it was turned, which on the Harmony 880 family's eight keys beside the screen is a different shape
 * from the one on screen by up to five degrees. Turning the point back by the same angle asks the turned outline,
 * which is the same question as turning the path and costs one rotation instead of a new path.
 */
function intoKey(
  key: Key,
  x: number,
  y: number,
): readonly [number, number] {

  if (key.angle === 0) return [x, y];

  // Back by the angle, so negative; SVG's positive angle is clockwise, y growing downward.
  const turn = (-key.angle * Math.PI) / 180;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const dx = x - key.shape.cx;
  const dy = y - key.shape.cy;

  return [
    key.shape.cx + cos * dx - sin * dy,
    key.shape.cy + sin * dx + cos * dy,
  ];

}

/**
 * The key under a point of the model's drawing, or undefined where the point is on no key.
 *
 * The point is in the drawing's own coordinates, the ones the SVG's `viewBox` states, so a host maps a click into
 * them first (`SVGGraphicsElement.getScreenCTM().inverse()` in a browser).
 *
 * **The rule is the SVG's own: the key drawn last that paints the point.** `toSvg` draws the keys in the model's
 * order, one group each, and a browser answers a click with the topmost painted shape, which is the last one drawn.
 * So where two outlines hold the point, the key later in `model.keys` is the answer: Select over the direction pad
 * it sits in, and on the Harmony 600, 650, 665 and 700 Pause over the lower half of Play, which the drawing gives
 * one outline with Pause inset in it. On every drawing the key drawn later is also the smaller of the two, so the
 * answer is the key a person sees on top and means to press.
 *
 * **What a key paints**, as `toSvg` draws it:
 *
 * * an ordinary key, its outline, turned by its angle about its centre;
 * * a segment of a moulding, a rocker half or an arm of a direction pad, the moulding's outline clipped to the
 *   segment's region. The region is a wedge or a rectangle that reaches well past the moulding, over the case and
 *   on some drawings over other keys (the Harmony 525's Glow region covers the 8), so a point in the region and
 *   outside the moulding is not on that segment, and the browser does not answer it either.
 *
 * **What is left out, deliberately.** A word printed beside a key sits in the key's group, so a browser answers a
 * click on its letters with that key; its extent depends on the font the host draws it in, which the drawing does not
 * fix, so it is not part of the key here. A key's stroke, a pixel or so wide on screen, and a moulding's outline and
 * seams, drawn on top of every segment, are left out the same way: a point on the line itself is answered by the fill
 * on either side of it, by the crossing rule of `pointInPath`, which takes an outline's left and top edge as inside.
 *
 * @privateRemarks
 * **Why draw order and not the smallest outline**, the other rule a person might expect. On the eighteen drawings as
 * this was written the two give the same answer everywhere: sampled every half unit over each whole drawing, the only
 * points two outlines hold are Select with one arm of its pad and, on the Harmony 600 family, Play with Pause, and
 * at every one of them the key drawn later is the smaller. Draw order is chosen because it is what the browser does,
 * so if a drawing ever made the two disagree, this function would still agree with the picture a person clicked.
 * `test/keyat.test.ts` holds the overlaps and every key of every drawing.
 *
 * The SVG fills by the nonzero rule and `pointInPath` counts crossings even odd. The two disagree only about a path
 * that winds round a point twice or holds a loop inside another, and every key outline and moulding of the eighteen
 * drawings is one loop, 1010 of 1010 as this was written, so here they agree.
 *
 * Every outline is flattened on each call; a model has some fifty keys, which is far below what a click or a hover
 * notices, so nothing is cached.
 */
export function keyAt(
  model: Model,
  x: number,
  y: number,
): Key | undefined {

  // The moulding each segment is clipped to, by the segment's name, as `toSvg` finds it.
  const mouldingOf = new Map<string, string>();

  for (const rocker of model.rockers ?? []) {
    for (const name of rocker.keys) mouldingOf.set(name, rocker.path);
  }

  // From the last key drawn to the first, so the first key that paints the point is the topmost.
  for (let index = model.keys.length - 1; index >= 0; index--) {
    const key = model.keys[index]!;
    const [kx, ky] = intoKey(key, x, y);

    if (!pointInPath(key.shape.path, kx, ky)) continue;

    // The clip lives inside the key's group, so it is turned with the key, as the segment's own region is.
    const moulding = mouldingOf.get(key.name);

    if (moulding !== undefined && !pointInPath(moulding, kx, ky)) continue;

    return key;
  }

  return undefined;

}
