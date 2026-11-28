/**
 * **An activity's own icon on a Harmony Touch, drawn into the activity's own picture**, decision 49: the build names a
 * picture of ours in the activity list, `ImageKey` and `BaseImageUri`, and delivers the picture and its twin with our
 * background, `ourActivityPicture`.
 *
 * **What the code leans on**, `reference/architectures/harmony-touch/activities-and-buttons.md`, "An activity's own
 * picture": the screens ask for an activity's picture at `BaseImageUri` and `ImageKey`, and its twin with `_small`
 * before `.png`; they take the stored name out of the key by a folder of letters and a name of letters, digits, `_` and
 * `-`; the start up screen draws the picture at its own size and the activity list the twin at 45 by 45; and every
 * picture built into the remote is 70 by 70 with a twin of 45 by 45, a glyph on a clear ground.
 *
 * **What this file holds**, on the reference document, `test/references/touch-test.json`, with Watch TV given the icon
 * `television-play`:
 *
 * * the two drawings: PNGs of eight bits a channel with alpha, 70 by 70 and 45 by 45, named by their bytes, at
 *   addresses the gate's `pictureRefusals` passes, which refuses a picture a pixel too wide at the same address, the
 *   control, and still holds a background's address to a background's box;
 * * the build: Watch TV names the picture, the other activities none, and the pictures a sync delivers are our
 *   background's two and the activity's two, once each though two activities name one icon;
 * * the composer refusing a key the screens store no picture under;
 * * a document stating none: no activity names a picture and the pictures are the background's alone.
 *
 * **What it does not settle**: what the remote shows, which a run on a unit says. **Which architectures**: the Harmony
 * Touch alone, firmware 4.15.330; its firmware reports 17 and Logitech's templates file it under 18.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import '../../../src/support/resources.node.ts';
import { buildFromRecipe, readPng, recipe, type Recipe } from '../../../src/node.ts';
import {
  ACTIVITY_PICTURE_BOX,
  ACTIVITY_PICTURE_TWIN_BOX,
  OUR_ACTIVITY_PICTURE_STORE,
  ourActivityPicture,
} from '../../../src/families/harmony-touch/activitypicture.ts';
import { ComposeRefusal, composeTouchActivity } from '../../../src/families/harmony-touch/compose.ts';
import type { SyncDocuments } from '../../../src/families/harmony-touch/documents.ts';
import { encodePng } from '../../../src/screens/png.ts';
import { pictureRefusals } from '../../../src/families/harmony-touch/favourites.ts';
import { ourBackground } from '../../../src/families/harmony-touch/fromnothing.ts';

const REFERENCES = new URL('../../references/', import.meta.url);
const ACCOUNT = JSON.parse(readFileSync(new URL('john-doe-account.json', REFERENCES), 'utf8')) as never;
const BUILT_AT = '2026-11-28T09:00:00';
const ICON = 'television-play';

/** The reference document, opened as an application opens it. */
const reference = (): Recipe => recipe.open(JSON.parse(readFileSync(new URL('touch-test.json', REFERENCES), 'utf8')) as Recipe);

/** The reference with the activities named given `icon`. */
function withIcon(names: readonly string[], icon: string = ICON): Recipe {

  let document = reference();

  for (const name of names) {
    const id = document.activities.find((one) => one.name === name)!.id!;
    document = recipe.setActivity(document, id, { icon }).document;
  }

  return document;

}

/** A document built for a Harmony Touch: its documents and the pictures a sync delivers. */
function built(document: Recipe): { documents: SyncDocuments; pictures: { uri: string; png: Uint8Array }[] } {

  const result = buildFromRecipe(document, { builtAt: BUILT_AT, account: ACCOUNT });
  assert.equal(result.kind, 'documents');

  return result as never;

}

/** Each activity's name with the picture it names, `ImageKey` and `BaseImageUri`. */
function named(documents: SyncDocuments): [unknown, unknown, unknown][] {
  return documents.ActivityList!.Activities.map((one) => [one.Name, one.ImageKey ?? null, one.BaseImageUri ?? null]);
}

test('an activity\'s picture of an icon is drawn at the remote\'s 70 by 70 and its twin at 45 by 45, in eight bits a channel with alpha, named by its bytes, and passes the gate', () => {
  const drawn = ourActivityPicture(ICON);

  for (const [png, box] of [[drawn.picture, ACTIVITY_PICTURE_BOX], [drawn.twin, ACTIVITY_PICTURE_TWIN_BOX]] as const) {
    const header = readPng(png);
    assert.deepEqual([header.width, header.height, header.bitDepth, header.colourType, header.interlace], [box.width, box.height, 8, 6, 0]);
  }
  assert.match(drawn.imageKey, /^Activity\/[0-9a-f]{32}\.png$/);
  assert.equal(drawn.baseImageUri, OUR_ACTIVITY_PICTURE_STORE);
  assert.equal(drawn.addresses.picture, `${OUR_ACTIVITY_PICTURE_STORE}${drawn.imageKey}`);
  assert.equal(drawn.addresses.twin, `${OUR_ACTIVITY_PICTURE_STORE}${drawn.imageKey.replace(/\.png$/, '_small.png')}`);
  // Another icon is another drawing and another name; the same icon is the same.
  assert.notEqual(ourActivityPicture('music').imageKey, drawn.imageKey);
  assert.equal(ourActivityPicture(ICON).imageKey, drawn.imageKey);

  assert.deepEqual(pictureRefusals(drawn.addresses.picture, drawn.picture), []);
  assert.deepEqual(pictureRefusals(drawn.addresses.twin, drawn.twin), []);
  // The control: a pixel too wide at the same address is refused, a twin the picture's size too, and the background's
  // box still holds a background's address.
  const wide = encodePng(71, 70, new Uint8Array(71 * 70 * 4), 4);
  assert.deepEqual(pictureRefusals(drawn.addresses.picture, wide), ['the picture is 71 by 70, larger than the 70 by 70 an activity\'s picture is drawn in']);
  assert.deepEqual(pictureRefusals(drawn.addresses.twin, drawn.picture), ['the picture is 70 by 70, larger than the 45 by 45 an activity\'s picture is drawn in']);
  const background = ourBackground();
  assert.deepEqual(pictureRefusals(background.addresses.picture, background.picture), []);
});

test('the build names the picture in the activity list on the activity stating an icon and on no other, and delivers it with our background, each picture once', () => {
  const drawn = ourActivityPicture(ICON);
  const background = ourBackground();
  const one = built(withIcon(['Watch TV']));

  assert.deepEqual(named(one.documents).filter((row) => row[1] !== null), [['Watch TV', drawn.imageKey, drawn.baseImageUri]]);
  assert.deepEqual(one.pictures.map((p) => p.uri), [
    background.addresses.picture,
    background.addresses.twin,
    drawn.addresses.picture,
    drawn.addresses.twin,
  ]);
  assert.deepEqual(one.pictures[2]!.png, drawn.picture);
  assert.deepEqual(one.pictures[3]!.png, drawn.twin);

  // Two activities of one icon name one picture, delivered once.
  const two = built(withIcon(['Watch TV', 'Listen to Music']));
  assert.deepEqual(named(two.documents).filter((row) => row[1] !== null).map((row) => [row[0], row[1]]), [
    ['Watch TV', drawn.imageKey],
    ['Listen to Music', drawn.imageKey],
  ]);
  assert.equal(two.pictures.length, 4);
});

test('a document stating no icon names no picture of an activity, and its pictures are our background\'s alone', () => {
  const plain = built(reference());
  const background = ourBackground();

  assert.deepEqual(named(plain.documents).filter((row) => row[1] !== null || row[2] !== null), []);
  assert.deepEqual(plain.pictures.map((p) => p.uri), [background.addresses.picture, background.addresses.twin]);
});

test('the composer refuses a picture key the screens store no picture under, and takes ours', () => {
  const documents = built(reference()).documents;
  const activity = {
    id: 900000901,
    name: 'Test Picture',
    type: 'Custom',
    startScreen: 'Commands',
    devices: [{ device: 'LG TV', roles: ['DisplayActivityRole'], powerOn: 1, powerOff: 1 }],
  } as never as Parameters<typeof composeTouchActivity>[0];
  const drawn = ourActivityPicture(ICON);

  const ours = composeTouchActivity({ ...activity, picture: { imageKey: drawn.imageKey, baseImageUri: drawn.baseImageUri } }, documents);
  assert.deepEqual([ours.activity.ImageKey, ours.activity.BaseImageUri], [drawn.imageKey, drawn.baseImageUri]);
  for (const imageKey of ['picture.png', 'Activity/a.b.png', 'Activity/name.jpg']) {
    assert.throws(
      () => composeTouchActivity({ ...activity, picture: { imageKey, baseImageUri: OUR_ACTIVITY_PICTURE_STORE } }, documents),
      (error: unknown) => error instanceof ComposeRefusal && /is not a folder and a name the screens store a picture under/.test(error.message),
      imageKey,
    );
  }
});
