/**
 * **A subscreen on the Harmony 600, 650, 665 and 700 is drawn in a colour of its own**: with nothing stated a shade of the
 * screen it opens from, a step in brightness alone, and where its document states one, `RecipeSubscreen.colour`, that
 * colour. The screen's look is the one every state of ours is drawn in, a flat background, a corner patch in the same
 * colour and a corner program drawing the patch or the sending mark, `statelook.ts`; a subscreen is given one more of
 * them, which the remote draws as it draws the three it has, `reference/architectures/harmony-600-650-700/compiler.md`,
 * "The corner program".
 *
 * **What is claimed, on the Harmony 650's test setup from the references, with nothing attached and no archive**: the
 * Denon receiver's screen opens Inputs and Sound, Inputs opens Tuner, and the first activity's working screen opens Extra,
 * as in `subscreens.test.ts`. Read back off the built file through the family's own reader of a page's colour,
 * `fourSlotScreenColours`, and the corner programs by the patch they draw, `stateLookOf`:
 *
 * * **the owner's screens keep their state's colour**: the Denon's pages the device's, rgb(181 32 57), and the working
 *   screen the activity's, rgb(16 36 198), as before;
 * * **a subscreen stating nothing is a shade of the screen it opens from**, on every page: Inputs rgb(107 20 33), Tuner,
 *   opened from Inputs, darker still at rgb(66 12 16), and Extra rgb(8 20 115); each a step of at least 1.3 to 1 in
 *   contrast from the screen above, and white text still at 4.5 to 1 or more on it;
 * * **a subscreen stating a colour is drawn in it**, Sound in a green stated as `#2e7d32`, rgb(49 125 49) once stored in
 *   the remote's sixteen bits;
 * * **each subscreen's pages queue, and its key map runs, the corner program drawing the patch of its own colour**, so the
 *   corner the sending mark leaves is painted in the subscreen's colour and not its owner's;
 * * **with the state colours chosen otherwise the shades follow them**, Inputs a shade of the chosen device colour and
 *   Extra of the chosen activity colour, while a colour stated stays as stated, even one stated as the device's default
 *   colour, which the build moves off that colour by the least step of blue so choosing the device colour cannot carry it
 *   along;
 * * **refused**: a stated colour too light for white text, by the check and the build in the same words, and one that is
 *   no `#rrggbb`, by the reader.
 *
 * **The independent end** is the colours written here as numbers, worked out by hand from the rule, each channel times
 * 0.6, against what the file's pictures hold. **The control**: the same document stating no subscreen draws no colour
 * but the three states', and that a document stating none builds byte for byte as before is the references'
 * fingerprints, `test/recipe/references.test.ts`.
 *
 * Scope: the Harmony 650, skin 72, in the fast tier; the Harmony 600, skin 73, whose one grey goes lighter rather than
 * darker, the 665, skin 75, and the 700, skin 66, in the slow tier. No remote has shown a subscreen's own colour yet.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import { buildFromRecipe, type Container, parse, readRecipe, recipe } from '../../../src/node.ts';
import { modeRecords } from '../../../src/internal.ts';
import { fourSlotOpenedScreens, fourSlotScreenColours } from '../../../src/families/harmony-600-650-700/screenitems.ts';
import { stateLookOf, subscreenShade } from '../../../src/families/harmony-600-650-700/statelook.ts';
import { rgb565, rgbTo565 } from '../../../src/screens/png.ts';
import { screenProgram, SCREEN_QUEUE_INSTRUCTION } from '../../../src/screens/screen.ts';
import { colourChannels, contrastOf, contrastWithWhite } from '../../../src/support/colour.ts';
import { referenceBuilt, sharedBuilt, sharedDocument } from '../../references/shared.ts';
import { RecipeError } from '../../../src/recipe/recipe.ts';

type Json = any;
const REFERENCES = new URL('../../references/', import.meta.url);
const BUILT_AT = '2026-11-28T12:00:00';

/** The tag a mode runs the corner program its pages queue under, the sending mark's. */
const CORNER_PROGRAM_TAG = 0x2d;

/** A reference's test setup, the Denon its third device and the first activity the one given a subscreen. */
function organised(reference: string, subscreens: boolean, sound?: string): Json {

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
    {
      name: 'Sound',
      screen: [of('ModeMovie'), of('ModeMusic'), of('ModeStereo')],
      ...(sound === undefined ? {} : { colour: sound }),
    },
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

/** The modes of the run: the Denon's own screen, its three subscreens, the working screen and its Extra. */
function modesOf(c: Container): Record<'denon' | 'inputs' | 'tuner' | 'sound' | 'working' | 'extra', number> {

  const modes = (modeRecords(c) ?? []).map((_, mode) => mode);
  const opening = (...labels: string[]): number => {
    const found = modes.filter((mode) => labels.every((label) => fourSlotOpenedScreens(c, mode).some((one) => one.label === label)));
    assert.equal(found.length, 1, `modes opening ${labels.join(' and ')}`);
    return found[0]!;
  };
  const opened = (mode: number, label: string): number => fourSlotOpenedScreens(c, mode).find((one) => one.label === label)!.mode;
  // The Denon's own screen is the one that opens Sound, and Inputs the other screen it opens, whatever a document
  // names it.
  const denon = opening('Sound');
  const working = opening('Extra');
  const inputs = fourSlotOpenedScreens(c, denon).find((one) => one.label !== 'Sound')!.mode;

  return {
    denon,
    inputs,
    tuner: opened(inputs, 'Tuner'),
    sound: opened(denon, 'Sound'),
    working,
    extra: opened(working, 'Extra'),
  };

}

/** The one colour every page of `mode` is drawn in, refused where its pages differ or draw none. */
function colourOf(c: Container, mode: number): string {

  const colours = new Set(fourSlotScreenColours(c, mode));

  assert.equal(colours.size, 1, `mode ${mode}'s pages are drawn in one colour`);
  const [colour] = colours;
  assert.notEqual(colour, undefined, `mode ${mode} draws a colour of our look`);

  return colour!;

}

/** A colour as a remote stores it, sixteen bits, and back to `#rrggbb`. */
function stored(colour: string): string {
  return hexOf(rgbTo565(...colourChannels(colour)!));
}

function hexOf(colour: number): string {
  return `#${rgb565(colour).map((one) => one.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Whether every page of `mode` queues, and its key map runs, the corner program drawing the patch in the mode's own
 * colour, found by that patch, `stateLookOf`.
 */
function cornerIn(c: Container, mode: number, colour: string): number {

  const look = stateLookOf(c, rgbTo565(...colourChannels(colour)!));
  assert.notEqual(look, undefined, `a look in ${colour}`);
  const corner = look!.corner;
  const record = modeRecords(c)![mode]!;

  assert.equal(record.entries.find((one) => one.tag === CORNER_PROGRAM_TAG)?.operand, corner, `mode ${mode}'s key map runs the corner of ${colour}`);
  for (const page of record.pages) {
    const queue = (screenProgram(c, page.program) ?? []).find((one) => one.opcode === SCREEN_QUEUE_INSTRUCTION);
    assert.equal(queue === undefined ? undefined : queue.operands[0]! | (queue.operands[1]! << 8), corner, `mode ${mode}'s page queues the corner of ${colour}`);
  }

  return corner;

}

/** The whole claim of a subscreen stating nothing on one model's build, against the owner's colours given. */
function shaded(c: Container, reference: string, device: string, activity: string): ReturnType<typeof modesOf> {

  const modes = modesOf(c);
  const step = (sub: string, above: string): void => {
    assert.equal(sub, hexOf(subscreenShade(rgbTo565(...colourChannels(above)!))), `${reference}: ${sub} is the shade of ${above}`);
    assert.ok(contrastOf(sub, above)! >= 1.3, `${reference}: ${sub} a step from ${above}`);
    assert.ok(contrastWithWhite(sub)! >= 4.5, `${reference}: white text reads on ${sub}`);
  };

  assert.equal(colourOf(c, modes.denon), device, `${reference}: the Denon's own screen`);
  assert.equal(colourOf(c, modes.working), activity, `${reference}: the working screen`);
  step(colourOf(c, modes.inputs), device);
  step(colourOf(c, modes.tuner), colourOf(c, modes.inputs));
  step(colourOf(c, modes.extra), activity);
  // Each screen runs the corner of its own colour, one corner program per colour: on the Harmony 600, drawn in one look,
  // the Denon's screen and the working screen share theirs, and Inputs and Extra theirs.
  const screens = [modes.denon, modes.inputs, modes.tuner, modes.working, modes.extra];
  const corners = screens.map((mode) => cornerIn(c, mode, colourOf(c, mode)));
  assert.equal(new Set(corners).size, new Set(screens.map((mode) => colourOf(c, mode))).size, `${reference}: a corner program per colour`);

  return modes;

}

test('a Harmony 650\'s subscreen stating nothing is drawn a darker shade of the screen it opens from, one stating a colour in that colour, each with its own corner', () => {

  // Read off the Harmony 650's shared document of arranged screens, `shared/h650-arranged.json`, whose Denon holds
  // the three subscreens, Sound in a green of its own, and whose TV kijken holds Extra.
  const stated = (sharedDocument('h650-arranged') as Json).devices[2].subscreens as Json[];
  assert.deepEqual(stated.map((one) => [one.name, one.colour]), [['Inputs', undefined], ['Tuner', undefined], ['Sound', '#2e7d32']]);
  const c = parse(sharedBuilt('h650-arranged').bytes);
  const modes = shaded(c, 'h650-arranged', '#b52039', '#1024c6');

  // The colours as numbers, each channel of the screen above times 0.6, rounded and stored in sixteen bits.
  assert.deepEqual([modes.inputs, modes.tuner, modes.extra].map((mode) => colourOf(c, mode)), ['#6b1421', '#420c10', '#081473']);
  // Sound states its own colour, a green, drawn as stated, with a corner of its own.
  assert.equal(colourOf(c, modes.sound), '#317d31');
  assert.equal(colourOf(c, modes.sound), stored('#2e7d32'));
  cornerIn(c, modes.sound, '#317d31');

  // The control: stating no subscreen, the setup draws no flat colour but the three states' and the dark fill the
  // firmware's own screens draw, which has no corner patch and so no look.
  // The control: the test setup as its reference builds it, which states no subscreen.
  const plain = parse(referenceBuilt('h650-test').bytes);
  const drawn = new Set((modeRecords(plain) ?? []).flatMap((_, mode) => fourSlotScreenColours(plain, mode)).filter((one) => one !== undefined));
  assert.deepEqual([...drawn].sort(), ['#008a31', '#1024c6', '#292829', '#b52039']);
  // And the same document with its subscreens adds exactly their four colours.
  const all = new Set((modeRecords(c) ?? []).flatMap((_, mode) => fourSlotScreenColours(c, mode)).filter((one) => one !== undefined));
  assert.deepEqual([...all].filter((one) => !drawn.has(one!)).sort(), ['#081473', '#317d31', '#420c10', '#6b1421']);

});

test('with the state colours chosen otherwise a subscreen\'s shade follows its owner\'s colour, and a colour stated stays, even the device\'s default', () => {

  // Read off the shared document that arranges the second way, `shared/h650-arranged-otherwise.json`: the three
  // state colours chosen otherwise, and Sound in a red that is nearly the device's default.
  const json = sharedDocument('h650-arranged-otherwise') as Json;
  assert.deepEqual(json.choices.stateColours, { device: rgbTo565(255, 0, 0), activity: rgbTo565(0, 97, 255), idle: rgbTo565(0, 125, 0) });
  assert.equal(json.devices[2].subscreens[2].colour, '#b82037');
  const c = parse(sharedBuilt('h650-arranged-otherwise').bytes);
  const modes = shaded(c, 'h650-arranged-otherwise', '#ff0000', '#0061ff');

  assert.deepEqual([modes.inputs, modes.tuner, modes.extra].map((mode) => colourOf(c, mode)), ['#9c0000', '#5a0000', '#00389c']);
  // Sound was stated as the device's default colour, rgb(184 32 55): kept apart from the device's by one step of blue,
  // and so not carried to the chosen red.
  const sound = colourOf(c, modes.sound);
  assert.notEqual(sound, '#ff0000');
  assert.notEqual(sound, stored('#b82037'));
  assert.deepEqual(colourChannels(sound)!.slice(0, 2), colourChannels(stored('#b82037'))!.slice(0, 2));
  assert.ok(Math.abs(colourChannels(sound)![2] - colourChannels(stored('#b82037'))![2]) <= 8, `${sound} is a step of blue from the stated colour`);

});

test('a colour too light for white text is refused by the check and the build in the same words, and one that is no #rrggbb by the reader', () => {

  const light = organised('h650-test', true, '#f0f0f0');
  const listed = recipe.check(recipe.open(light)).filter((one) => one.message.includes('too light'));

  assert.equal(listed.length, 1);
  assert.match(listed[0]!.message, /subscreen Sound: #f0f0f0 is too light for the white text/);
  assert.throws(() => buildFromRecipe(light, { builtAt: BUILT_AT, record: false }), (error: Error) => error.message === listed[0]!.message);

  // The control: a dark colour is listed by neither.
  const dark = organised('h650-test', true, '#203040');
  assert.deepEqual(recipe.check(recipe.open(dark)).filter((one) => one.message.includes('too light')), []);

  // Not a colour at all, refused by the reader before any family is asked.
  assert.throws(() => readRecipe(organised('h650-test', true, 'green')), RecipeError);

});

test('a Harmony 600\'s, 665\'s and 700\'s subscreens are drawn in their own colours alike, the 600\'s one grey going lighter', slow(), () => {

  // The Harmony 600 draws every state in one grey, rgb(33 32 33), so darker would hardly show and Inputs is lighter.
  const h600 = built(organised('h600-five', true));
  const grey = shaded(h600, 'h600-five', '#212021', '#212021');
  assert.equal(colourOf(h600, grey.inputs), '#636163');
  assert.ok(contrastWithWhite(colourOf(h600, grey.inputs))! < contrastWithWhite('#212021')!, 'lighter than the grey');

  shaded(built(organised('h665-test', true)), 'h665-test', '#b52039', '#1024c6');
  // The 700's test setup is in the bench test colours, which the shades follow.
  const bright = JSON.parse(readFileSync(new URL('h700-test-bright.json', REFERENCES), 'utf8'));
  const [device, activity] = [bright.choices.stateColours.device, bright.choices.stateColours.activity] as [number, number];
  shaded(built(organised('h700-test-bright', true)), 'h700-test-bright', hexOf(device), hexOf(activity));

});
