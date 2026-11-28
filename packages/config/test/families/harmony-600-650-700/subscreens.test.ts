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
 * * each subscreen's first corner goes back to the screen that opened it, "Commands" to the Denon's own screen and
 *   "Inputs" to Inputs, on its first page alone, and its other corners draw its commands in order, paged on from there;
 * * every subscreen keeps the key map of its owner's screen, the Denon's device mode or the activity's working screen, as
 *   the favourites page keeps its working screen's;
 * * the device lists still lead to the Denon's own screen and to no subscreen.
 *
 * **The calibration**: Logitech's compile of a Harmony 650 with a favourites page, read by the same readers, has the same
 * shape: an entry entering the favourites page's mode, its "Commands" going back, and the working screen's key map.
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
import { buildFromRecipe, type Container, deviceListRows, parse, payloadOf } from '../../../src/node.ts';
import { modeRecords } from '../../../src/internal.ts';
import {
  fourSlotDrawsName, fourSlotOpenedScreens, fourSlotScreenItems,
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

/** The configuration built from a document, our record left out. */
function built(json: Json): Container {

  const result = buildFromRecipe(json, { builtAt: BUILT_AT, record: false });
  assert.equal(result.kind, 'configuration');

  return parse((result as { bytes: Uint8Array }).bytes);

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

  // Each subscreen: its way back first, to the screen that opened it, then its commands, paged on.
  assert.deepEqual(fourSlotOpenedScreens(c, inputs), [{ label: 'Commands', mode: denon }, { label: 'Tuner', mode: tuner }], reference);
  draws(c, inputs, ['InputCbl/Sat', 'InputGame1', 'InputMediaPlayer', 'InputBluetooth']);
  assert.equal(records[inputs]?.pages.length, 2, `${reference}: Inputs, its way back and five entries, is two pages`);
  assert.equal(entersPastFirstPage(c, inputs, denon), false, `${reference}: the way back is on the first page alone`);
  assert.deepEqual(fourSlotOpenedScreens(c, tuner), [{ label: 'Inputs', mode: inputs }], reference);
  draws(c, tuner, ['InputTuner']);
  assert.deepEqual(fourSlotOpenedScreens(c, sound), [{ label: 'Commands', mode: denon }], reference);
  draws(c, sound, ['ModeMovie', 'ModeMusic', 'ModeStereo']);

  // Every subscreen keeps the Denon's key map, and the device lists lead to the Denon's own screen alone.
  for (const one of [inputs, tuner, sound]) assert.deepEqual(records[one]?.entries, records[denon]?.entries, `${reference}: mode ${one}'s key map`);
  const listed = new Set(deviceListRows(c).map((row) => row.mode));
  assert.ok(listed.has(denon), reference);
  assert.deepEqual([inputs, tuner, sound].filter((one) => listed.has(one)), [], reference);

  // The activity's working screen opens Extra, whose way back is Commands, with the working screen's key map.
  const working = modeOpening(c, 'Extra');
  const extra = fourSlotOpenedScreens(c, working).find((one) => one.label === 'Extra')!.mode;
  assert.deepEqual(fourSlotOpenedScreens(c, extra), [{ label: 'Commands', mode: working }], reference);
  draws(c, extra, ['ModeMovie']);
  assert.deepEqual(records[extra]?.entries, records[working]?.entries, `${reference}: Extra's key map`);

  // The control: stating no subscreen, no corner of any screen enters a mode but Logitech's own screens'.
  const plain = built(organised(reference, false));
  const opening = (modeRecords(plain) ?? []).flatMap((_, mode) => fourSlotOpenedScreens(plain, mode).map((one) => one.label));
  assert.deepEqual(opening.filter((label) => ['Inputs', 'Sound', 'Tuner', 'Extra', 'Commands'].includes(label)), [], reference);

}

test('a Harmony 650\'s subscreens are modes of their own, entered from their entries and left from their first corners, with the key map of the screen they hang under', () => {
  holds('h650-test');
});

test('a Harmony 600\'s, 665\'s and 700\'s subscreens are built alike', slow(), () => {
  for (const reference of ['h600-five', 'h665-test', 'h700-test-bright']) holds(reference);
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
