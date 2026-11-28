/**
 * **A subscreen on the Harmony 600, 650, 665 and 700 is built as Logitech's favourites page is compiled**: a mode of its
 * own, entered straight from the corner that opens it and left straight from its first corner, with the key map of the
 * screen it hangs under, `reference/architectures/harmony-600-650-700/compiler.md`, "A page that opens another". Entered
 * plainly both ways, nothing is kept on the remote, so a subscreen opened from a subscreen is as safe as one opened from
 * the screen, `reference/config-format/modes-and-keys.md`, "Entering a mode".
 *
 * **What is claimed, on each model's test setup from the references, with nothing attached and no archive**: the Denon
 * receiver's screen organised as a person would, Mute and two entries opening Inputs and Sound, Inputs opening Tuner from
 * within, and an activity's working screen with an entry opening Extra. Read back off the built file through the
 * family's screen readers alone, `fourSlotScreenItems` for the corners running a command and `fourSlotOpenedScreens` for
 * the corners entering a mode:
 *
 * * the Denon's screen draws Mute and opens Inputs and Sound, each a mode after the Denon's own, in the order a person
 *   meets them, Tuner between the two since Inputs opens it;
 * * each subscreen's first corner goes back to the screen that opened it and is drawn with that screen's name, "Denon" to
 *   the Denon's own screen and "Inputs" to Inputs, on its first page alone, and its other corners draw its commands in
 *   order, paged on from there;
 * * each subscreen is titled with its own name on every page, "Inputs", "Tuner", "Sound" and "Extra", where the Denon's
 *   own pages keep "Denon" and the working screen the activity's name; a subscreen's name too wide for the title is cut
 *   short with `..` and reported among the names the build cut, as the device's own title is;
 * * every subscreen keeps the key map of its owner's screen, the Denon's device mode or the activity's working screen, as
 *   the favourites page keeps its working screen's;
 * * the device lists still lead to the Denon's own screen and to no subscreen, and the inventory reads that screen as
 *   the Denon's device mode, `deviceModeMaps`, though Inputs holds more of the Denon's commands than the screen itself.
 *
 * **The calibration**: Logitech's compile of a Harmony 650 with a favourites page, read by the same readers, has the same
 * shape: an entry entering the favourites page's mode, a corner going back, and the working screen's key map. Its way
 * back reads "Commands" and its title the activity's name, where ours name the screen above and the subscreen itself.
 * **The control**: the same document stating no subscreen opens no mode from any corner of the Denon's or the activity's
 * screen. That a document stating none builds byte for byte as before is the references' fingerprints,
 * `test/recipe/references.test.ts`.
 *
 * Scope: the Harmony 650, skin 72, in the fast tier; the Harmony 600, skin 73, the 665, skin 75, and the 700, skin 66,
 * whose builds take the same composers, in the slow tier. No remote has shown a subscreen yet.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { require_, skipUnless, slow } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import {
  buildFromRecipe, type Container, deviceListRows, deviceModeMaps, devices, parse, payloadOf,
} from '../../../src/node.ts';
import { modeRecords } from '../../../src/internal.ts';
import {
  fourSlotDrawsName, fourSlotOpenedScreens, fourSlotPageTitles, fourSlotScreenItems,
} from '../../../src/families/harmony-600-650-700/screenitems.ts';
import { ENTER_MODE } from '../../../src/inventory/inventory.ts';
import { taggedList } from '../../../src/container/sections.ts';

type Json = any;
const REFERENCES = new URL('../../references/', import.meta.url);
const BUILT_AT = '2026-11-09T12:00:00';

/** A reference's test setup, the Denon its third device and the first activity the one given a subscreen. */
function organised(reference: string, subscreens: boolean): Json {

  const json = JSON.parse(readFileSync(new URL(`${reference}.json`, REFERENCES), 'utf8'));
  const denon = json.devices[2];
  const activity = json.activities[0];
  const of = (command: string): Json => ({ device: 'Denon', command });

  assert.equal(denon.name, 'Denon', reference);
  if (!subscreens) {
    denon.screen = [of('Mute'), of('InputCbl/Sat'), of('ModeMovie')];
    return json;
  }

  denon.screen = [of('Mute'), { subscreen: 'Inputs' }, { subscreen: 'Sound' }];
  denon.subscreens = [
    {
      name: 'Inputs',
      screen: [of('InputCbl/Sat'), of('InputGame1'), of('InputMediaPlayer'), of('InputBluetooth'), { subscreen: 'Tuner' }],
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
  assert.equal(result.kind, 'configuration');

  return { c: parse((result as { bytes: Uint8Array }).bytes), cut: result.cutNames };

}

/** The configuration built from a document, our record left out. */
function built(json: Json): Container {
  return builtWithCuts(json).c;
}

/** Whether every page of `mode` is titled `title`. */
function titled(c: Container, mode: number, title: string, reference: string): void {

  const titles = fourSlotPageTitles(c, mode);

  assert.ok(titles.length > 0, `${reference}: mode ${mode} has pages`);
  assert.deepEqual(titles, titles.map(() => title), `${reference}: mode ${mode}'s title`);

}

/** The one mode of `c` with corners entering other modes under every label given. */
function modeOpening(c: Container, ...labels: string[]): number {

  const found = (modeRecords(c) ?? []).flatMap((_, mode) => {

    const opened = fourSlotOpenedScreens(c, mode).map((one) => one.label);

    return labels.every((label) => opened.includes(label)) ? [mode] : [];

  });
  assert.equal(found.length, 1, `modes opening ${labels.join(' and ')}`);

  return found[0] as number;

}

/** Whether each corner running a command on `mode` draws the names given, in order. */
function draws(c: Container, mode: number, names: readonly string[]): void {

  const items = fourSlotScreenItems(c, mode);

  assert.equal(items.length, names.length, `mode ${mode}'s commands`);
  names.forEach((name, k) => assert.ok(fourSlotDrawsName(c, items[k]!, name), `mode ${mode}'s corner ${k}, ${items[k]!.label}, draws ${name}`));

}

/** Whether a page of `mode` other than its first has a corner entering `to`. */
function entersPastFirstPage(c: Container, mode: number, to: number): boolean {
  return (modeRecords(c)?.[mode]?.pages ?? []).slice(1)
    .some((page) => (taggedList(c, page.list)?.entries ?? []).some((one) => one.opcode === ENTER_MODE && one.operand === to));
}

/** The whole claim on one model's build. */
function holds(reference: string): void {

  const c = built(organised(reference, true));
  const records = modeRecords(c) ?? [];
  const denon = modeOpening(c, 'Inputs', 'Sound');
  const [inputs, tuner, sound] = [denon + 1, denon + 2, denon + 3];

  // The Denon's own screen: Mute, and the two subscreens in the order a person meets them, Tuner between them.
  draws(c, denon, ['Mute']);
  assert.deepEqual(fourSlotOpenedScreens(c, denon), [{ label: 'Inputs', mode: inputs }, { label: 'Sound', mode: sound }], reference);

  // Each subscreen: its way back first, to the screen that opened it and under its name, then its commands, paged on.
  assert.deepEqual(fourSlotOpenedScreens(c, inputs), [{ label: 'Denon', mode: denon }, { label: 'Tuner', mode: tuner }], reference);
  draws(c, inputs, ['InputCbl/Sat', 'InputGame1', 'InputMediaPlayer', 'InputBluetooth']);
  assert.equal(records[inputs]?.pages.length, 2, `${reference}: Inputs, its way back and five entries, is two pages`);
  assert.equal(entersPastFirstPage(c, inputs, denon), false, `${reference}: the way back is on the first page alone`);
  assert.deepEqual(fourSlotOpenedScreens(c, tuner), [{ label: 'Inputs', mode: inputs }], reference);
  draws(c, tuner, ['InputTuner']);
  assert.deepEqual(fourSlotOpenedScreens(c, sound), [{ label: 'Denon', mode: denon }], reference);
  draws(c, sound, ['ModeMovie', 'ModeMusic', 'ModeStereo']);

  // Each screen titled with its own name: the Denon's pages with the device's, each subscreen's with the subscreen's.
  titled(c, denon, 'Denon', reference);
  titled(c, inputs, 'Inputs', reference);
  titled(c, tuner, 'Tuner', reference);
  titled(c, sound, 'Sound', reference);

  // Every subscreen keeps the Denon's key map, and the device lists lead to the Denon's own screen alone.
  for (const one of [inputs, tuner, sound]) assert.deepEqual(records[one]?.entries, records[denon]?.entries, `${reference}: mode ${one}'s key map`);
  const listed = new Set(deviceListRows(c).map((row) => row.mode));
  assert.ok(listed.has(denon), reference);
  assert.deepEqual([inputs, tuner, sound].filter((one) => listed.has(one)), [], reference);

  // The inventory reads the Denon's own screen as its device mode, though Inputs holds more of its commands.
  const group = devices(c).find((one) => one.name === 'Denon')?.group;
  assert.equal(deviceModeMaps(c).find((one) => one.group === group)?.mode, denon, `${reference}: the Denon's device mode`);

  // The activity's working screen opens Extra, whose way back names the activity, with the working screen's key map.
  const name = organised(reference, true).activities[0].name as string;
  const working = modeOpening(c, 'Extra');
  const extra = fourSlotOpenedScreens(c, working).find((one) => one.label === 'Extra')!.mode;
  assert.deepEqual(fourSlotOpenedScreens(c, extra), [{ label: name, mode: working }], reference);
  draws(c, extra, ['ModeMovie']);
  titled(c, working, name, reference);
  titled(c, extra, 'Extra', reference);
  assert.deepEqual(records[extra]?.entries, records[working]?.entries, `${reference}: Extra's key map`);

  // The control: stating no subscreen, no corner of any screen enters a mode but Logitech's own screens'.
  const plain = built(organised(reference, false));
  const opening = (modeRecords(plain) ?? []).flatMap((_, mode) => fourSlotOpenedScreens(plain, mode).map((one) => one.label));
  assert.deepEqual(opening.filter((label) => ['Inputs', 'Sound', 'Tuner', 'Extra'].includes(label)), [], reference);

}

test('a Harmony 650\'s subscreens are modes of their own, entered from their entries and left from their first corners, with the key map of the screen they hang under', () => {
  holds('h650-test');
});

test('a Harmony 600\'s, 665\'s and 700\'s subscreens are built alike', slow(), () => {
  for (const reference of ['h600-five', 'h665-test', 'h700-test-bright']) holds(reference);
});

test('a subscreen\'s name too wide for its title is cut short with two dots and reported, and its way back cut to its corner', () => {

  const long = 'Inputs of the receiver downstairs';
  const json = organised('h650-test', true);
  const denon = json.devices[2];

  denon.screen[1] = { subscreen: long };
  denon.subscreens[0].name = long;
  const { c, cut } = builtWithCuts(json);
  const owner = modeOpening(c, 'Sound');
  const inputs = owner + 1;
  const tuner = owner + 2;
  const title = fourSlotPageTitles(c, inputs)[0]!;

  assert.ok(title.endsWith('..') && long.startsWith(title.slice(0, -2)) && title.length < long.length, `Inputs' title ${title}`);
  assert.deepEqual(fourSlotPageTitles(c, inputs), [title, title]);
  assert.deepEqual(cut.filter((one) => one.place === 'subscreen-title'), [
    { owner: 'device', ...(denon.id === undefined ? {} : { id: denon.id }), name: 'Denon', place: 'subscreen-title', drawn: [title], subscreen: long },
  ]);

  // Tuner's way back names the subscreen it goes back to, cut short as a corner's label is.
  const back = fourSlotOpenedScreens(c, tuner)[0]!;
  assert.equal(back.mode, inputs);
  assert.ok(back.label.endsWith('..') && back.label.length < long.length, `Tuner's way back ${back.label}`);

});

test('the calibration: Logitech\'s favourites page on a Harmony 650 reads as the same shape', skipUnless('h650_favourites_config'), () => {

  const c = parse(payloadOf(require_('h650_favourites_config')));
  const records = modeRecords(c) ?? [];
  const working = modeOpening(c, 'Favorite Channels');
  const page = fourSlotOpenedScreens(c, working).find((one) => one.label === 'Favorite Channels')!.mode;

  assert.deepEqual(fourSlotOpenedScreens(c, page)[0], { label: 'Commands', mode: working });
  assert.equal(entersPastFirstPage(c, page, working), false);
  assert.deepEqual(records[page]?.entries, records[working]?.entries);

});
