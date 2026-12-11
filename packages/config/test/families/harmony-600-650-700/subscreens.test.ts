/**
 * **A subscreen on the Harmony 600, 650, 665 and 700 is built as Logitech's favourites page is compiled**: a mode of its
 * own, entered straight from the corner that opens it, with the key map of the screen it hangs under,
 * `reference/architectures/harmony-600-650-700/compiler.md`, "A page that opens another"; **and left straight from the
 * key under the screen**, which draws `<` and the name of the screen above on the bottom line, where Logitech's
 * favourites page goes back from its first corner, as Logitech's Help screens go back from that key under "Exit Help",
 * "An activity's Help". Entered plainly both ways, nothing is kept on the remote, so a subscreen opened from a subscreen
 * is as safe as one opened from the screen, `reference/config-format/modes-and-keys.md`, "Entering a mode".
 *
 * **What is claimed, on each model's test setup from the references, with nothing attached and no archive**: the Denon
 * receiver's screen organised as a person would, Mute and two entries opening Inputs and Sound, Inputs opening Tuner from
 * within, and an activity's working screen with an entry opening Extra. Read back off the built file through the
 * family's screen readers alone, `fourSlotScreenItems` for the corners running a command, `fourSlotOpenedScreens` for
 * the corners entering a mode, `fourSlotWayBack` for the key under the screen and `fourSlotBottomWords` for the word
 * drawn over it:
 *
 * * the Denon's screen draws Mute and opens Inputs and Sound, each a mode after the Denon's own, in the order a person
 *   meets them, Tuner between the two since Inputs opens it;
 * * each subscreen's corners draw its own entries in order, four to a page as on any page, so Inputs' first page holds
 *   four inputs and its second Tuner, and no corner of any page goes back;
 * * each subscreen's key under the screen goes back to the screen that opened it, on every page, drawn `< ` and that
 *   screen's name, "< Denon" to the Denon's own screen and "< Inputs" to Inputs, where the Denon's own pages keep "Back"
 *   and the working screen "Devices" over a key that goes to the devices;
 * * each subscreen is titled with its own name on every page, "Inputs", "Tuner", "Sound" and "Extra", where the Denon's
 *   own pages keep "Denon" and the working screen the activity's name; a subscreen's name too wide for the title is cut
 *   short with `..` and reported among the names the build cut, as the device's own title is;
 * * every subscreen keeps the key map of its owner's screen, the Denon's device mode or the activity's working screen, as
 *   the favourites page keeps its working screen's, but the key under the screen, entering the screen above straight, and
 *   the corner program, which paints the corner in the subscreen's own colour, `subscreencolours.test.ts`;
 * * a way back wider than the bottom bar's patch holds is drawn over the bar widened as far as it needs, up to two pixels a
 *   side short of the sending mark, and one wider than that is cut short with `..` and reported among the names the
 *   build cut;
 * * the device lists still lead to the Denon's own screen and to no subscreen, and the inventory reads that screen as
 *   the Denon's device mode, `deviceModeMaps`, though Inputs holds more of the Denon's commands than the screen itself.
 *
 * **The calibration**: Logitech's compile of a Harmony 650 with a favourites page, read by the same readers, has the same
 * shape: an entry entering the favourites page's mode, a corner going back, and the working screen's key map. Its way
 * back reads "Commands" in a corner and its title the activity's name, where ours name the screen above under the key
 * below the screen and the subscreen itself. And its Help screens read by `fourSlotWayBack` as the key under the screen
 * going straight back to the activity's working screen under "Exit Help", the form a subscreen's way back takes, as the
 * remote's own screens go back from that key under "Back" and "Exit".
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
  fourSlotBottomWords, fourSlotDrawsName, fourSlotOpenedScreens, fourSlotPageTitles, fourSlotScreenColours, fourSlotScreenItems,
  fourSlotWayBack,
} from '../../../src/families/harmony-600-650-700/screenitems.ts';
import { stateLookOf } from '../../../src/families/harmony-600-650-700/statelook.ts';
import { rgbTo565 } from '../../../src/screens/png.ts';
import { colourChannels } from '../../../src/support/colour.ts';
import { fourSlotWorkingScreens } from '../../../src/families/harmony-600-650-700/activityscreen.ts';
import { barBytes, ourBottomBarColour } from '../../../src/families/harmony-600-650-700/backgrounds.ts';
import { ENTER_MODE } from '../../../src/inventory/inventory.ts';
import { taggedList } from '../../../src/container/sections.ts';
import { bitmapAt, pictureReference, screenProgram } from '../../../src/screens/screen.ts';
import { contentKey } from '../../../src/screens/screencategories.ts';
import { referenceBuilt, sharedBuilt, sharedDocument } from '../../references/shared.ts';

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

/** The key under the screen's press, scan 25. */
const KEY_UNDER_THE_SCREEN = 0x99;

/**
 * Whether `mode` goes back to `to` from the key under the screen, drawn `word` on the bottom line of every page, with no
 * corner of any page going back and no page's own list taking the key from the mode's map.
 */
function goesBack(c: Container, mode: number, to: number, word: string, reference: string): void {

  const pages = modeRecords(c)?.[mode]?.pages ?? [];

  assert.deepEqual(fourSlotWayBack(c, mode), { label: word, mode: to }, `${reference}: mode ${mode}'s way back`);
  assert.deepEqual(fourSlotBottomWords(c, mode), pages.map(() => word), `${reference}: mode ${mode}'s bottom line`);
  assert.equal(fourSlotOpenedScreens(c, mode).some((one) => one.mode === to), false, `${reference}: no corner of mode ${mode} goes back`);
  for (const page of pages) {
    assert.equal((taggedList(c, page.list)?.entries ?? []).some((one) => one.tag === KEY_UNDER_THE_SCREEN), false,
                 `${reference}: no page of mode ${mode} binds the key under the screen`);
  }

}

/** The tag a mode runs the corner program its pages queue under, the sending mark's. */
const CORNER_PROGRAM_TAG = 0x2d;

/**
 * Whether `mode`'s own key map is `like`'s but for the key under the screen, which enters `to` straight, and the corner
 * program, which is the one drawing the corner in the subscreen's own colour, `subscreencolours.test.ts`.
 */
function keysOf(c: Container, mode: number, like: number, to: number, reference: string): void {

  const records = modeRecords(c) ?? [];
  const colour = colourChannels(fourSlotScreenColours(c, mode)[0]);
  const corner = colour === undefined ? undefined : stateLookOf(c, rgbTo565(...colour))?.corner;
  assert.notEqual(corner, undefined, `${reference}: mode ${mode} is drawn in a look`);
  const want = (records[like]?.entries ?? []).map((one) => {
    if (one.tag === KEY_UNDER_THE_SCREEN) return { ...one, operand: to, opcode: ENTER_MODE };
    if (one.tag === CORNER_PROGRAM_TAG) return { ...one, operand: corner as number };
    return one;
  });

  assert.ok(want.some((one) => one.tag === KEY_UNDER_THE_SCREEN), `${reference}: mode ${like} binds the key under the screen`);
  assert.deepEqual(records[mode]?.entries, want, `${reference}: mode ${mode}'s key map`);

}

/** The bottom bar the first page of `mode` draws, as the bytes of its picture. */
function bottomBarOf(c: Container, mode: number): Uint8Array {

  const page = modeRecords(c)?.[mode]?.pages[0];
  const program = page === undefined ? [] : screenProgram(c, page.program) ?? [];
  const address = pictureReference(program.at(-4)!)!;
  const at = c.blobOffsetOf(address)!;

  return c.blob.subarray(at, at + bitmapAt(c, address)!.length!);

}

/** The whole claim on one model's reference, built with the subscreens stated and without them. */
function holds(reference: string): void {
  holdsOn(
    built(organised(reference, true)),
    built(organised(reference, false)),
    organised(reference, true).activities[0].name as string,
    reference,
  );
}

/**
 * The whole claim read off a configuration `c` that holds the Denon's three subscreens and Extra on the activity
 * `name`, and off `plain`, the same setup stating no subscreen.
 */
function holdsOn(
  c: Container,
  plain: Container,
  name: string,
  reference: string,
): void {

  const records = modeRecords(c) ?? [];
  const denon = modeOpening(c, 'Inputs', 'Sound');
  const [inputs, tuner, sound] = [denon + 1, denon + 2, denon + 3];

  // The Denon's own screen: Mute, and the two subscreens in the order a person meets them, Tuner between them.
  draws(c, denon, ['Mute']);
  assert.deepEqual(fourSlotOpenedScreens(c, denon), [{ label: 'Inputs', mode: inputs }, { label: 'Sound', mode: sound }], reference);

  // Each subscreen: its own entries in its corners, four to a page, and its way back on the key under the screen.
  assert.deepEqual(fourSlotOpenedScreens(c, inputs), [{ label: 'Tuner', mode: tuner }], reference);
  draws(c, inputs, ['InputCbl/Sat', 'InputGame1', 'InputMediaPlayer', 'InputBluetooth']);
  assert.equal(records[inputs]?.pages.length, 2, `${reference}: Inputs, five entries, is two pages`);
  assert.equal(taggedList(c, records[inputs]!.pages[0]!.list)?.entries.length, 4, `${reference}: Inputs' first page holds four`);
  goesBack(c, inputs, denon, '< Denon', reference);
  assert.deepEqual(fourSlotOpenedScreens(c, tuner), [], reference);
  draws(c, tuner, ['InputTuner']);
  goesBack(c, tuner, inputs, '< Inputs', reference);
  assert.deepEqual(fourSlotOpenedScreens(c, sound), [], reference);
  draws(c, sound, ['ModeMovie', 'ModeMusic', 'ModeStereo']);
  goesBack(c, sound, denon, '< Denon', reference);

  // The Denon's own screen keeps "Back" over a key that goes to the devices, not straight to a mode.
  assert.equal(fourSlotWayBack(c, denon), undefined, reference);
  assert.deepEqual(fourSlotBottomWords(c, denon), (records[denon]?.pages ?? []).map(() => 'Back'), reference);

  // Each screen titled with its own name: the Denon's pages with the device's, each subscreen's with the subscreen's.
  titled(c, denon, 'Denon', reference);
  titled(c, inputs, 'Inputs', reference);
  titled(c, tuner, 'Tuner', reference);
  titled(c, sound, 'Sound', reference);

  // Every subscreen keeps the Denon's key map but the key under the screen, and the device lists lead to the Denon's own
  // screen alone.
  keysOf(c, inputs, denon, denon, reference);
  keysOf(c, tuner, denon, inputs, reference);
  keysOf(c, sound, denon, denon, reference);
  const listed = new Set(deviceListRows(c).map((row) => row.mode));
  assert.ok(listed.has(denon), reference);
  assert.deepEqual([inputs, tuner, sound].filter((one) => listed.has(one)), [], reference);

  // The inventory reads the Denon's own screen as its device mode, though Inputs holds more of its commands.
  const group = devices(c).find((one) => one.name === 'Denon')?.group;
  assert.equal(deviceModeMaps(c).find((one) => one.group === group)?.mode, denon, `${reference}: the Denon's device mode`);

  // The activity's working screen opens Extra, whose way back names the activity, with the working screen's key map but
  // the key under the screen; the working screen keeps "Devices" over a key that goes to the devices.
  const working = modeOpening(c, 'Extra');
  const extra = fourSlotOpenedScreens(c, working).find((one) => one.label === 'Extra')!.mode;
  assert.deepEqual(fourSlotOpenedScreens(c, extra), [], reference);
  goesBack(c, extra, working, `< ${name}`, reference);
  assert.equal(fourSlotWayBack(c, working), undefined, reference);
  assert.deepEqual(fourSlotBottomWords(c, working), (records[working]?.pages ?? []).map(() => 'Devices'), reference);
  draws(c, extra, ['ModeMovie']);
  titled(c, working, name, reference);
  titled(c, extra, 'Extra', reference);
  keysOf(c, extra, working, working, reference);

  // Each way back fits the bottom bar every page draws, so every subscreen draws that bar.
  for (const one of [inputs, tuner, sound]) assert.deepEqual(bottomBarOf(c, one), bottomBarOf(c, denon), `${reference}: mode ${one}'s bar`);
  assert.deepEqual(bottomBarOf(c, extra), bottomBarOf(c, working), `${reference}: Extra's bar`);

  // The control: stating no subscreen, no corner of any screen enters a mode but Logitech's own screens'.
  const opening = (modeRecords(plain) ?? []).flatMap((_, mode) => fourSlotOpenedScreens(plain, mode).map((one) => one.label));
  assert.deepEqual(opening.filter((label) => ['Inputs', 'Sound', 'Tuner', 'Extra'].includes(label)), [], reference);

}

test('a Harmony 650\'s subscreens are modes of their own, entered from their entries and left from the key under the screen, which draws < and the name of the screen above, with the key map of the screen they hang under', () => {
  // Read off the Harmony 650's shared document of arranged screens, `shared/h650-arranged.json`, which states the
  // Denon's three and TV kijken's Extra among what it arranges, against the test setup as its reference builds it.
  holdsOn(
    parse(sharedBuilt('h650-arranged').bytes),
    parse(referenceBuilt('h650-test').bytes),
    'TV kijken',
    'h650-arranged',
  );
});

test('a Harmony 600\'s, 665\'s and 700\'s subscreens are built alike', slow(), () => {
  for (const reference of ['h600-five', 'h665-test', 'h700-test-bright']) holds(reference);
});

test('a subscreen\'s name too wide for its title is cut short with two dots and reported, and the way back naming it cut to the bottom line and reported', () => {

  // Read off the shared document that arranges the second way, `shared/h650-arranged-otherwise.json`, whose Denon
  // names its page of inputs so.
  const long = 'Inputs of the receiver downstairs';
  const json = sharedDocument('h650-arranged-otherwise') as Json;
  const denon = json.devices[2];
  const shared = sharedBuilt('h650-arranged-otherwise');
  const [c, cut] = [parse(shared.bytes), shared.cutNames as readonly Json[]];

  assert.deepEqual([denon.name, denon.subscreens[0].name], ['Denon', long]);
  const owner = modeOpening(c, 'Sound');
  const inputs = owner + 1;
  const tuner = owner + 2;
  const title = fourSlotPageTitles(c, inputs)[0]!;

  assert.ok(title.endsWith('..') && long.startsWith(title.slice(0, -2)) && title.length < long.length, `Inputs' title ${title}`);
  assert.deepEqual(fourSlotPageTitles(c, inputs), [title, title]);
  assert.deepEqual(cut.filter((one) => one.place === 'subscreen-title'), [
    { owner: 'device', ...(denon.id === undefined ? {} : { id: denon.id }), name: 'Denon', place: 'subscreen-title', drawn: [title], subscreen: long },
  ]);

  // Tuner's way back names the subscreen it goes back to, cut short with `..` to the bottom line and reported.
  const back = fourSlotWayBack(c, tuner)!;
  assert.equal(back.mode, inputs);
  assert.ok(back.label !== undefined && back.label.endsWith('..') && `< ${long}`.startsWith(back.label.slice(0, -2))
    && back.label.length < long.length, `Tuner's way back ${back.label}`);
  assert.deepEqual(cut.filter((one) => one.place === 'subscreen-way-back'), [
    { owner: 'device', ...(denon.id === undefined ? {} : { id: denon.id }), name: 'Denon', place: 'subscreen-way-back', drawn: [back.label], subscreen: 'Tuner' },
  ]);

});

test('a way back wider than the bottom bar\'s patch is drawn over the bar widened as far as it needs, and the name not cut', () => {

  // "< Muziek luisteren" is 91 pixels in the bottom word's font, past the 88 the bar holds and inside the 92 it holds
  // widened by two pixels a side; "TV kijken" fits the bar as it is. Read off the shared document of names,
  // `shared/h650-names.json`, whose activity of that name opens a page of its own, Extra.
  const shared = sharedBuilt('h650-names');
  const [c, cut] = [parse(shared.bytes), shared.cutNames];
  const working = modeOpening(c, 'Extra');
  const extra = fourSlotOpenedScreens(c, working).find((one) => one.label === 'Extra')!.mode;
  const colour = ourBottomBarColour(bottomBarOf(c, working));

  goesBack(c, extra, working, '< Muziek luisteren', 'h650-test');
  assert.equal(colour, 0xffff, 'the working screen draws a bar of ours in white');
  assert.equal(contentKey(bottomBarOf(c, extra)), contentKey(barBytes('bottom bar', colour!, 2)), 'Extra\'s bar, widened by two');
  assert.deepEqual(cut.filter((one) => one.place === 'subscreen-way-back'), []);

});

test('the calibration: Logitech\'s favourites page on a Harmony 650 reads as the same shape', skipUnless('h650_favourites_config'), () => {

  const c = parse(payloadOf(require_('h650_favourites_config')));
  const records = modeRecords(c) ?? [];
  const working = modeOpening(c, 'Favorite Channels');
  const page = fourSlotOpenedScreens(c, working).find((one) => one.label === 'Favorite Channels')!.mode;

  assert.deepEqual(fourSlotOpenedScreens(c, page)[0], { label: 'Commands', mode: working });
  assert.equal(entersPastFirstPage(c, page, working), false);
  assert.deepEqual(records[page]?.entries, records[working]?.entries);
  assert.equal(fourSlotWayBack(c, page), undefined, 'the favourites page\'s key under the screen goes to the devices');

  // Its Help screens: the key under the screen goes straight back to a working screen under "Exit Help", every one of
  // them. The remote's own screens bind the key the same way under "Back" and "Exit".
  const workingScreens = new Set(fourSlotWorkingScreens(c).values());
  const backs = records.flatMap((_, mode) => {
    const back = fourSlotWayBack(c, mode);
    return back === undefined ? [] : [back];
  });
  const help = backs.filter((one) => one.label === 'Exit Help');
  assert.ok(help.length > 0, 'the compile has Help screens');
  assert.deepEqual(help.filter((one) => !workingScreens.has(one.mode)), [], 'Exit Help goes back to a working screen');
  assert.ok(backs.some((one) => one.label === 'Back') && backs.some((one) => one.label === 'Exit'), 'and Back and Exit go back');

});
