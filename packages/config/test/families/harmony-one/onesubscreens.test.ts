/**
 * **A subscreen on the Harmony One is built as Logitech's favourites page on the One is compiled**: a mode of its own,
 * entered from a touch of the pad that opens it, the click and an `0x7E` with nothing in between, and left from the left
 * key below the screen, which clicks and enters the screen above, `reference/architectures/harmony-one/compiler.md`, "A
 * touch button that opens another screen". Entered plainly both ways, nothing is kept on the remote, and every entry
 * opens the first page, so a subscreen opened from a subscreen is as safe as one opened from the screen,
 * `reference/config-format/modes-and-keys.md`, "Entering a mode".
 *
 * **What is claimed, on the Harmony One's test setup from the references, with nothing attached and no archive**: the
 * Denon receiver's screen organised as a person would, Mute and two entries opening Inputs and Sound, Inputs holding
 * six inputs and an entry opening Tuner, so two pages, and an activity's working screen with an entry opening Extra.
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
 * **The control**: the same document stating no subscreen opens no screen from any pad of a device page or working
 * screen. That a document stating none builds byte for byte as before is the references' fingerprints,
 * `test/recipe/references.test.ts`.
 *
 * Scope: the Harmony One, skin 54, the test setup's. No remote has shown a subscreen yet.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { require_, skipUnless } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import {
  activityScreens, buildFromRecipe, type Container, deviceListRows, deviceModeMaps, devices, parse, payloadOf,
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

type Json = any;
const REFERENCES = new URL('../../references/', import.meta.url);
const BUILT_AT = '2026-11-09T12:00:00';

/** The Harmony One's test setup, the Denon its third device and the first activity the one given a subscreen. */
function organised(subscreens: boolean): Json {

  const json = JSON.parse(readFileSync(new URL('one-test.json', REFERENCES), 'utf8'));
  const denon = json.devices[2];
  const activity = json.activities[0];
  const of = (command: string): Json => ({ device: 'Denon', command });

  assert.equal(denon.name, 'Denon');
  if (!subscreens) {
    denon.screen = [of('Mute'), of('InputCbl/Sat'), of('ModeMovie')];
    return json;
  }

  denon.screen = [of('Mute'), { subscreen: 'Inputs' }, { subscreen: 'Sound' }];
  denon.subscreens = [
    {
      name: 'Inputs',
      screen: [
        of('InputCbl/Sat'), of('InputGame1'), of('InputMediaPlayer'), of('InputBluetooth'), of('InputBlu-ray'), of('InputAux1'),
        { subscreen: 'Tuner' },
      ],
    },
    { name: 'Tuner', screen: [of('InputTuner')] },
    { name: 'Sound', screen: [of('ModeMovie'), of('ModeMusic'), of('ModeStereo')] },
  ];
  activity.screen = [...(activity.screen ?? []), { subscreen: 'Extra' }];
  activity.subscreens = [{ name: 'Extra', screen: [of('ModeMovie')] }];

  return json;

}

/** The configuration built from a document, our record left out, and the names the build cut. */
function builtWithCuts(json: Json): { readonly c: Container; readonly cut: readonly Json[] } {

  const result = buildFromRecipe(json, { builtAt: BUILT_AT, record: false });
  assert.equal(result.kind, 'configuration', JSON.stringify(result).slice(0, 2000));

  return { c: parse((result as { bytes: Uint8Array }).bytes), cut: result.cutNames };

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

  const json = organised(true);
  const { c, cut } = builtWithCuts(json);
  const records = modeRecords(c) ?? [];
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
  assert.deepEqual(cut, []);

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


  // The control: stating no subscreen, no pad of a device page or a working screen opens a screen.
  const plain = builtWithCuts(organised(false)).c;
  const screens = [...devices(plain).flatMap((one) => (one.mode === undefined ? [] : [one.mode])), ...(activityScreens(plain)?.screens.values() ?? [])];
  assert.deepEqual(screens.flatMap((mode) => oneOpenedScreens(plain, mode)), []);

});

test('the composed path rebuilds a Harmony One\'s subscreens byte for byte with the device pages and the activity screens they belong to', () => {

  // The setup as the build composes it, before it is placed: measured on the finished file with no memory of the path,
  // each part described, rebuilt and held to the file byte for byte, `oneBuiltBytes`.
  const recipe = readRecipe(organised(true));
  const empty = buildEmptyOneConfiguration({ skin: 54, builtAt: BUILT_AT, blend: false });
  const out = composeSetup(asLaidOut(recipe, 54), { donor: empty.bytes, builtAt: BUILT_AT, archive: carriedCatalogue(recipe, undefined) as CatalogueSource });
  const c = out.container;
  const owners = oneBuiltBytes(c, out.blended).owners;
  const records = modeRecords(c) ?? [];
  const denon = deviceMode(c, 'Denon');
  const extra = oneOpenedScreens(c, activityScreens(c)?.screens.get(1) as number).find((one) => one.label === 'Extra')?.mode as number;
  const ownerOf = (address: number): string | undefined => ONE_BUILT[(owners[c.blobOffsetOf(address) as number] as number) - 1];

  // Every page of each subscreen, its program and its list, is the device pages' or the activity screens' own.
  for (const mode of [denon + 1, denon + 2, denon + 3]) {
    for (const page of records[mode]?.pages ?? []) assert.deepEqual([ownerOf(page.program), ownerOf(page.list)], ['device pages', 'device pages'], `mode ${mode}`);
  }
  for (const page of records[extra]?.pages ?? []) assert.deepEqual([ownerOf(page.program), ownerOf(page.list)], ['activity screens', 'activity screens']);

});

test('a Harmony One subscreen\'s name too wide for its title is cut short with two dots and reported, and its way back cut to the key below the screen', () => {

  const long = 'Inputs of the receiver downstairs';
  const json = organised(true);
  const denonJson = json.devices[2];

  denonJson.screen[1] = { subscreen: long };
  denonJson.subscreens[0].name = long;
  const { c, cut } = builtWithCuts(json);
  const denon = deviceMode(c, 'Denon');
  const inputs = denon + 1;
  const tuner = denon + 2;
  const title = onePageTitles(c, inputs)[0]!;

  assert.ok(title.endsWith('..') && long.startsWith(title.slice(0, -2)) && title.length < long.length, `Inputs' title ${title}`);
  assert.deepEqual(onePageTitles(c, inputs), [title, title]);
  assert.deepEqual(cut.filter((one) => one.place === 'subscreen-title'), [
    { owner: 'device', ...(denonJson.id === undefined ? {} : { id: denonJson.id }), name: 'Denon', place: 'subscreen-title', drawn: [title], subscreen: long },
  ]);

  // Tuner's way back names the subscreen it goes back to after the mark, cut short to the key below the screen.
  const back = oneWaysBack(c, tuner)[0]!;
  assert.equal(back.mode, inputs);
  assert.ok(back.label.startsWith('<') && back.label.endsWith('..'), `Tuner's way back ${back.label}`);
  assert.ok(long.startsWith(back.label.slice(1, -2)) && back.label.length - 1 < title.length, `Tuner's way back ${back.label}`);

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
