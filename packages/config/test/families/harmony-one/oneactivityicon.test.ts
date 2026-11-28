/**
 * **An activity's own icon on the Harmony One**, `RecipeActivity.icon`, decision 49: drawn on the activity's menu row and
 * its start up screen where the icon of its type is drawn, at that icon's place and size, through the pictures the
 * family draws the type's icon with, `activityIconOf`.
 *
 * **What the code leans on.** The family's two pictures of an activity's icon, `activityRowIcon` and `startupIcon`,
 * which take an icon by name and draw it in white on the row box and on the start up screen's background. The icon an
 * activity wears is its own where the document states one, and its type's otherwise, `ONE_CHOICES.activityIcons`.
 *
 * **The instrument** is the reference document, `test/references/one-test.json`, built through the one build an
 * application calls with our record left out, since the record holds the document and so differs whenever the document
 * does. Muziek, of the type `ListenToMusic`, wears `music` by its type:
 *
 * * stated as `music`, its own icon is its type's, and the build is the plain one byte for byte;
 * * stated as `gamepad-variant`, the icon of the type `PlayGame`, the build is byte for byte the one where Muziek is of
 *   that type instead, so the icon sits in the type icon's place at its size and nothing else moves;
 * * read back from that build by the picture reader, `picturesByContent`: two pictures are new to it and two of the
 *   plain build gone, the start up screen of Muziek draws one of the new ones as its icon, the last picture it draws,
 *   after the signal, its background being a fill on a build of ours, and the activity menu draws the other.
 *
 * Each build takes seconds, so the four are made once, when first asked for.
 *
 * **What it does not settle**: what the remote shows, which a run on a unit says. **Which architectures**: the Harmony
 * One alone; the Harmony 600, 650, 665 and 700 draw no icon of an activity's and refuse a document stating one,
 * `unbuilt-fields.test.ts`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import '../../../src/support/resources.node.ts';
import { activities, buildFromRecipe, parse, type Container } from '../../../src/node.ts';
import { picturesByContent } from '../../../src/build.ts';
import { bitmapReference, modeRecords, screenProgram, SCREEN_CALL, SCREEN_DRAW_IMAGE, type ScreenInstruction } from '../../../src/internal.ts';
import { oneActivityMenu } from '../../../src/families/harmony-one/activityscreen.ts';

const REFERENCE = JSON.parse(readFileSync(new URL('../../references/one-test.json', import.meta.url), 'utf8')) as {
  activities: { name: string; type: string; icon?: string }[];
};
const BUILT_AT = '2026-10-24T10:23:01';

/** The reference built with our record left out. */
function buildOf(document: unknown): Uint8Array {

  const built = buildFromRecipe(document, {
    builtAt: BUILT_AT,
    record: false,
  });
  assert.equal(built.kind, 'configuration');

  return (built as { bytes: Uint8Array }).bytes;

}

/** A build made when first asked for and kept. */
function once(make: () => Uint8Array): () => Uint8Array {

  let made: Uint8Array | undefined;

  return () => (made ??= make());

}

/** The reference with Muziek changed by `change`. */
function withMuziek(change: (activity: { type: string; icon?: string }) => void): unknown {

  const document = structuredClone(REFERENCE);
  change(document.activities.find((one) => one.name === 'Muziek')!);

  return document;

}

/** Every picture a screen program draws, following its calls, by address in the order drawn. */
function drawnBy(c: Container, address: number | undefined): number[] {

  const images: number[] = [];
  const walk = (at: number | undefined, depth: number): void => {
    for (const one of (at === undefined ? [] : screenProgram(c, at) ?? []) as ScreenInstruction[]) {
      if (one.opcode === SCREEN_CALL && depth < 4) walk(one.targets[0], depth + 1);
      else if (one.opcode === SCREEN_DRAW_IMAGE) images.push(bitmapReference(one) as number);
    }
  };
  walk(address, 0);

  return images;

}

const plainBuild = once(() => buildOf(REFERENCE));
const ownBuild = once(() => buildOf(withMuziek((activity) => {
  activity.icon = 'gamepad-variant';
})));

test('an activity\'s own icon that is its type\'s builds the Harmony One\'s configuration byte for byte as stating none', () => {
  const same = buildOf(withMuziek((activity) => {
    activity.icon = 'music';
  }));

  assert.deepEqual(same, plainBuild());
});

test('an activity\'s own icon is drawn in the place and at the size of its type\'s: the build is the one where the activity is of the type that icon belongs to', () => {
  const typed = buildOf(withMuziek((activity) => {
    activity.type = 'PlayGame';
  }));

  assert.deepEqual(ownBuild(), typed);
  // The control: the icon changes the build, so the equality is not the plain build's twice.
  assert.notDeepEqual(ownBuild(), plainBuild());
});

test('read back by the picture reader, the start up screen of the activity draws its own icon and the activity menu the row\'s', () => {
  const plain = parse(plainBuild());
  const own = parse(ownBuild());
  const plainKeys = new Set(picturesByContent(plain).keys());
  const ownPictures = picturesByContent(own);
  const added = [...ownPictures.keys()].filter((key) => !plainKeys.has(key));
  const gone = [...plainKeys].filter((key) => !ownPictures.has(key));

  // Two pictures new, the row's icon and the start up screen's, and the type's two gone, no other activity wearing it.
  assert.equal(added.length, 2);
  assert.equal(gone.length, 2);

  const keyAt = new Map<number, string>();
  for (const [key, addresses] of ownPictures) for (const address of addresses) keyAt.set(address, key);
  const records = modeRecords(own) ?? [];

  // The start up screen's last picture, after the signal, is the activity's icon.
  const muziek = activities(own).find((one) => one.name === 'Muziek')!;
  const startup = drawnBy(own, records[muziek.modes[0] as number]?.pages[0]?.program).map((at) => keyAt.get(at));
  const icon = startup.at(-1);
  assert.ok(icon !== undefined && added.includes(icon), 'the start up screen draws a new picture as its icon');

  // The activity menu draws the other.
  const menu = records[oneActivityMenu(own)!]!;
  const onMenu = new Set(menu.pages.flatMap((page) => drawnBy(own, page.program).map((at) => keyAt.get(at))));
  const row = added.find((key) => key !== icon);
  assert.ok(row !== undefined && onMenu.has(row), 'the activity menu draws the row\'s new icon');
});
