/**
 * **A subscreen on the Harmony One is built as Logitech's favourites page on the One is compiled**: a mode of its own,
 * entered from a touch of the pad that opens it, the click and an `0x7E` with nothing in between, and left from the left
 * key below the screen, which clicks and enters the screen above, `reference/architectures/harmony-one/compiler.md`, "A
 * touch button that opens another screen". Entered plainly both ways, nothing is kept on the remote, and every entry
 * opens the first page, so a subscreen opened from a subscreen is as safe as one opened from the screen,
 * `reference/config-format/modes-and-keys.md`, "Entering a mode".
 *
 * **What is claimed, on the Harmony One's shared document of keys, screens and activities arranged by hand**,
 * `test/references/shared/one-arranged.json`, built once for every test that reads it: the Denon receiver's screen
 * organised as a person would, Mute and two entries opening Inputs and Sound, Inputs holding six inputs and an entry
 * opening Tuner, so two pages; the plasma's screen with an entry opening a page named too wide for its title, which
 * opens a page Teletext; and TV kijken's working screen with an entry opening Extra.
 * Read back off the built file through the family's screen readers alone, `oneScreenItems` for the pads sending a
 * command, `oneOpenedScreens` for the pads opening a screen, `oneWaysBack` for the left key and `onePageTitles`:
 *
 * * the Denon's screen draws Mute and opens Inputs and Sound, each a mode after the Denon's own, in the order a person
 *   meets them, Tuner between the two since Inputs opens it;
 * * each subscreen's left key below the screen goes back to the screen that opened it and is drawn with `<` and that
 *   screen's name with no space between them, "<Denon" from Inputs and Sound and "<Inputs" from Tuner, on every page,
 *   and its pads draw its commands in order, paged on;
 * * each subscreen is titled with its own name on every page, where the Denon's pages keep "Denon"; a name too wide for
 *   the title is cut short with `..` and reported among the names the build cut, as a device's own title is, and a
 *   way back too wide for the left key is cut short there, the mark kept;
 * * every device subscreen keeps the Denon's keys, its own key map binding each key event as the Denon's does but the
 *   page arrows, which a screen of one page swallows, and the activity's Extra the working screen's, as the favourites
 *   page keeps its working screen's;
 * * the device lists lead to the Denon's own screen and to no subscreen, and the inventory reads that screen as the
 *   Denon's device mode;
 * * on the composed path, before the look, every page of each subscreen is rebuilt byte for byte with the device pages
 *   or the activity screens it belongs to, measured on the file with no memory of the path, `oneBuiltBytes`.
 *
 * **The calibration**: Logitech's compile of a Harmony One with favourite channels, read by the same readers, has the
 * same shape: the working screen's left key entering the favourites page and the page's left key going back, "Commands".
 * **The control**: the test setup the document is made from, as its reference builds it, states no subscreen and
 * opens no screen from any pad of a device page or working screen. That a document stating none builds byte for byte
 * as before is the references' fingerprints, `test/recipe/references.test.ts`.
 *
 * The composed path's own test composes the document itself, since it measures the file before the look is placed: cut
 * to TV kijken and its three devices, which hold the Denon's subscreens and the activity's.
 *
 * Scope: the Harmony One, skin 54, the test setup's. No remote has shown a subscreen yet.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { require_, skipUnless } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import {
  activityScreens, type Container, deviceListRows, deviceModeMaps, devices, parse, payloadOf, type Recipe,
} from '../../../src/node.ts';
import { modeRecords } from '../../../src/internal.ts';
import {
  oneOpenedScreens, onePageTitles, oneScreenItems, oneWaysBack,
} from '../../../src/families/harmony-one/screenitems.ts';
import { composeSetup } from '../../../src/build.ts';
import { readRecipe } from '../../../src/index.ts';
import { asLaidOut } from '../../../src/shared/printing.ts';
import { carriedCatalogue } from '../../../src/catalogue/carried.ts';
import type { CatalogueSource } from '../../../src/catalogue/catalogue.ts';
import { ONE_BUILT, oneBuiltBytes } from '../../../src/families/harmony-one/builders.ts';
import { buildEmptyOneConfiguration } from '../../../src/families/harmony-one/empty.ts';
import {
  referenceBuilt, referenceCutTo, sharedBuilt, sharedDocument,
} from '../../references/shared.ts';

type Json = any;
const BUILT_AT = '2026-11-09T12:00:00';

/** The plasma's page of a person's own whose name is too wide for its title, as the shared document names it. */
const LONG = 'Extras of the plasma upstairs';

/** The shared document, as its file states it. */
const arrangedDocument = (): Json => sharedDocument('one-arranged');

/** The shared document's build, parsed once for the tests of this file, and the names the build cut. */
let arrangedOnce: { readonly c: Container; readonly cut: readonly Json[] } | undefined;

function arranged(): { readonly c: Container; readonly cut: readonly Json[] } {

  if (arrangedOnce === undefined) {
    const built = sharedBuilt('one-arranged');
    arrangedOnce = { c: parse(built.bytes), cut: built.cutNames };
  }

  return arrangedOnce;

}

/** The mode the device lists enter for `name`. */
function deviceMode(c: Container, name: string): number {

  const mode = devices(c).find((one) => one.name === name)?.mode;
  assert.ok(mode !== undefined, `${name}'s device mode`);

  return mode;

}

/**
 * The key events a mode's own key map binds, each with what it runs: its keys, without its handlers, and without the
 * page arrows, scans 46 and 47, which a screen of one page swallows and one of several leaves to the firmware.
 */
function keysOf(c: Container, mode: number): string[] {
  return (modeRecords(c)?.[mode]?.entries ?? []).filter((one) => (one.tag & 0xc0) !== 0 && ![46, 47].includes(one.tag & 0x3f))
    .map((one) => `${one.tag}:${one.opcode}:${one.operand}`).sort();
}

/** Whether each pad sending a command on `mode` is labelled with the names given, in order. */
function sends(c: Container, mode: number, names: readonly string[]): void {
  assert.deepEqual(oneScreenItems(c, mode).map((one) => one.label.replace(/ /g, '')), names, `mode ${mode}'s commands`);
}

test('a Harmony One\'s subscreens are modes of their own, opened from a touch and left from the left key below the screen, with the keys of the screen they hang under', () => {

  const json = arrangedDocument();
  const { c, cut } = arranged();
  const records = modeRecords(c) ?? [];

  // The case is the shared document's: the Denon's screen and its three pages, and TV kijken's Extra.
  const stated = json.devices.find((one: Json) => one.name === 'Denon');
  assert.deepEqual(stated.screen, [{ device: 'Denon', command: 'Mute' }, { subscreen: 'Inputs' }, { subscreen: 'Sound' }]);
  assert.deepEqual(stated.subscreens.map((one: Json) => [one.name, one.screen.length]), [['Inputs', 7], ['Tuner', 1], ['Sound', 3]]);
  assert.deepEqual(json.activities[0].subscreens, [{ name: 'Extra', screen: [{ device: 'Denon', command: 'ModeMovie' }] }]);

  const denon = deviceMode(c, 'Denon');
  const [inputs, tuner, sound] = [denon + 1, denon + 2, denon + 3];

  // The Denon's own screen: Mute, and the two subscreens in the order a person meets them, Tuner between them.
  sends(c, denon, ['Mute']);
  assert.deepEqual(oneOpenedScreens(c, denon), [{ label: 'Inputs', mode: inputs }, { label: 'Sound', mode: sound }]);
  assert.deepEqual(oneWaysBack(c, denon), [undefined]);

  // Each subscreen: its way back on the left key, to the screen that opened it and under its name, on every page, and its
  // commands on its pads, paged on.
  assert.equal(records[inputs]?.pages.length, 2, 'Inputs, six inputs and an entry opening Tuner, is two pages');
  assert.deepEqual(oneWaysBack(c, inputs), [{ label: '<Denon', mode: denon }, { label: '<Denon', mode: denon }]);
  sends(c, inputs, ['InputCbl/Sat', 'InputGame1', 'InputMediaPlayer', 'InputBluetooth', 'InputBlu-ray', 'InputAux1']);
  assert.deepEqual(oneOpenedScreens(c, inputs), [{ label: 'Tuner', mode: tuner }]);
  assert.deepEqual(oneWaysBack(c, tuner), [{ label: '<Inputs', mode: inputs }]);
  sends(c, tuner, ['InputTuner']);
  assert.deepEqual(oneWaysBack(c, sound), [{ label: '<Denon', mode: denon }]);
  sends(c, sound, ['ModeMovie', 'ModeMusic', 'ModeStereo']);

  // Each screen titled with its own name: the Denon's pages with the device's, each subscreen's with the subscreen's.
  assert.deepEqual(onePageTitles(c, denon), ['Denon']);
  assert.deepEqual(onePageTitles(c, inputs), ['Inputs', 'Inputs']);
  assert.deepEqual(onePageTitles(c, tuner), ['Tuner']);
  assert.deepEqual(onePageTitles(c, sound), ['Sound']);
  // None of them is among the names the build cut: the one it cut is the plasma's page, which the test below reads.
  assert.deepEqual(cut.map((one) => [one.name, one.subscreen]), [['Plasma', LONG]]);

  // Every subscreen keeps the Denon's keys; the device lists lead to the Denon's own screen alone, which the inventory
  // reads as its device mode.
  for (const one of [inputs, tuner, sound]) assert.deepEqual(keysOf(c, one), keysOf(c, denon), `mode ${one}'s keys`);
  const listed = new Set(deviceListRows(c).map((row) => row.mode));
  assert.ok(listed.has(denon));
  assert.deepEqual([inputs, tuner, sound].filter((one) => listed.has(one)), []);
  const group = devices(c).find((one) => one.name === 'Denon')?.group;
  assert.equal(deviceModeMaps(c).find((one) => one.group === group)?.mode, denon);

  // The activity's working screen opens Extra, whose way back names the activity, with the working screen's keys.
  const name = json.activities[0].name as string;
  const working = activityScreens(c)?.screens.get(1) as number;
  const extra = oneOpenedScreens(c, working).find((one) => one.label === 'Extra')?.mode as number;
  assert.equal(extra, working + 1);
  assert.deepEqual(oneWaysBack(c, extra), [{ label: `<${name}`, mode: working }]);
  sends(c, extra, ['ModeMovie']);
  assert.deepEqual(onePageTitles(c, working), [name]);
  assert.deepEqual(onePageTitles(c, extra), ['Extra']);
  assert.deepEqual(keysOf(c, extra), keysOf(c, working));


  // The control: the test setup as its reference builds it states no subscreen, and no pad of a device page or a
  // working screen of it opens a screen.
  const plain = parse(referenceBuilt('one-test').bytes);
  const screens = [...devices(plain).flatMap((one) => (one.mode === undefined ? [] : [one.mode])), ...(activityScreens(plain)?.screens.values() ?? [])];
  assert.deepEqual(screens.flatMap((mode) => oneOpenedScreens(plain, mode)), []);

});

test('the composed path rebuilds a Harmony One\'s subscreens byte for byte with the device pages and the activity screens they belong to', () => {

  // The setup as the build composes it, before it is placed: measured on the finished file with no memory of the path,
  // each part described, rebuilt and held to the file byte for byte, `oneBuiltBytes`.
  // Cut to TV kijken, whose devices are the television, the box and the Denon: every subscreen read here.
  const recipe = readRecipe(referenceCutTo(arrangedDocument() as Recipe, ['TV kijken']));
  const empty = buildEmptyOneConfiguration({ skin: 54, builtAt: BUILT_AT, blend: false });
  const out = composeSetup(asLaidOut(recipe, 54), { donor: empty.bytes, builtAt: BUILT_AT, archive: carriedCatalogue(recipe, undefined) as CatalogueSource });
  const c = out.container;
  const owners = oneBuiltBytes(c, out.blended).owners;
  const records = modeRecords(c) ?? [];
  const denon = deviceMode(c, 'Denon');
  const extra = oneOpenedScreens(c, activityScreens(c)?.screens.get(1) as number).find((one) => one.label === 'Extra')?.mode as number;
  assert.deepEqual(oneOpenedScreens(c, denon).map((one) => one.label), ['Inputs', 'Sound']);
  assert.notEqual(extra, undefined);
  const ownerOf = (address: number): string | undefined => ONE_BUILT[(owners[c.blobOffsetOf(address) as number] as number) - 1];

  // Every page of each subscreen, its program and its list, is the device pages' or the activity screens' own.
  for (const mode of [denon + 1, denon + 2, denon + 3]) {
    for (const page of records[mode]?.pages ?? []) assert.deepEqual([ownerOf(page.program), ownerOf(page.list)], ['device pages', 'device pages'], `mode ${mode}`);
  }
  for (const page of records[extra]?.pages ?? []) assert.deepEqual([ownerOf(page.program), ownerOf(page.list)], ['activity screens', 'activity screens']);

});

test('a Harmony One subscreen\'s name too wide for its title is cut short with two dots and reported, and its way back cut to the key below the screen', () => {

  // The plasma's screen in the shared document: Aspect, 3D and an entry opening the page named too wide, which holds
  // three commands and an entry opening Teletext.
  const plasmaJson = arrangedDocument().devices.find((one: Json) => one.name === 'Plasma');
  assert.deepEqual(plasmaJson.screen.at(-1), { subscreen: LONG });
  assert.deepEqual(plasmaJson.subscreens.map((one: Json) => one.name), [LONG, 'Teletext']);
  assert.deepEqual(plasmaJson.subscreens[0].screen.at(-1), { subscreen: 'Teletext' });

  const { c, cut } = arranged();
  const plasma = deviceMode(c, 'Plasma');
  const extras = plasma + 1;
  const teletext = plasma + 2;
  const title = onePageTitles(c, extras)[0]!;

  // The pad that opens it draws the whole name, on its lines; the title, one line, the longest start that fits.
  assert.deepEqual(oneOpenedScreens(c, plasma), [{ label: LONG, mode: extras }]);
  assert.ok(title.endsWith('..') && LONG.startsWith(title.slice(0, -2)) && title.length < LONG.length, `the page's title ${title}`);
  assert.deepEqual(onePageTitles(c, extras), [title]);
  assert.deepEqual(cut, [
    { owner: 'device', ...(plasmaJson.id === undefined ? {} : { id: plasmaJson.id }), name: 'Plasma', place: 'subscreen-title', drawn: [title], subscreen: LONG },
  ]);
  assert.deepEqual(oneWaysBack(c, extras), [{ label: '<Plasma', mode: plasma }]);

  // Teletext's way back names the subscreen it goes back to after the mark, cut short to the key below the screen.
  assert.deepEqual(oneOpenedScreens(c, extras), [{ label: 'Teletext', mode: teletext }]);
  const back = oneWaysBack(c, teletext)[0]!;
  assert.equal(back.mode, extras);
  assert.ok(back.label.startsWith('<') && back.label.endsWith('..'), `Teletext's way back ${back.label}`);
  assert.ok(LONG.startsWith(back.label.slice(1, -2)) && back.label.length - 1 < title.length, `Teletext's way back ${back.label}`);

  // The control: a page whose name fits, the Denon's Inputs, is titled whole and its way back drawn whole.
  const denon = deviceMode(c, 'Denon');
  assert.deepEqual(onePageTitles(c, denon + 2), ['Tuner']);
  assert.deepEqual(oneWaysBack(c, denon + 2), [{ label: '<Inputs', mode: denon + 1 }]);

});

test('the calibration: Logitech\'s favourites page on a Harmony One reads as the same shape', skipUnless('calibration_favchannels'), () => {

  const c = parse(payloadOf(require_('calibration_favchannels')));
  const records = modeRecords(c) ?? [];
  const working = [...(activityScreens(c)?.screens.values() ?? [])].find((mode) => oneWaysBack(c, mode).some((one) => one?.label === 'Favorites'));
  assert.ok(working !== undefined, 'a working screen whose left key opens the favourites');
  const page = oneWaysBack(c, working)[0]!.mode;

  assert.deepEqual(oneWaysBack(c, working), records[working]!.pages.map(() => ({ label: 'Favorites', mode: page })));
  assert.deepEqual(oneWaysBack(c, page), [{ label: 'Commands', mode: working }]);
  assert.deepEqual(oneOpenedScreens(c, working), []);

});
