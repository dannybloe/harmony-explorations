// A receiver's many commands organised by kind on a Harmony 650: a first
// screen with Mute and two entries, Inputs and Sound, each opening a screen of
// the person's own with a way back.
import assert from 'node:assert/strict';

import { recipe } from '@freeharmony-sdk/config';

import { livingRoom } from './library.ts';

let document = livingRoom({
  name: 'Harmony 650',
});

const [, receiver] = recipe.devices(document);

const owner = {
  device: receiver!.id,
};

const command = (name: string) => ({
  device: receiver!.id,
  command: name,
});

// A subscreen's entry goes on a screen the person stated, so the receiver's
// first screen is stated first: Mute alone.
document = recipe.setScreen(document, owner, [command('Mute')]).document;

// Each subscreen is added with its entries, and the entry opening it goes last
// on the screen: Inputs, then Sound.
document = recipe.addSubscreen(document, owner, {
  name: 'Inputs',
  screen: [command('InputCbl/Sat'), command('InputGame1'), command('InputTuner')],
}).document;

document = recipe.addSubscreen(document, owner, {
  name: 'Sound',
  screen: [command('ModeMovie'), command('ModeMusic'), command('ModeStereo')],
}).document;

const labels = recipe.screen(document, owner).items.map((item) => {
  if ('subscreen' in item) return `opens ${item.subscreen}`;

  return 'command' in item ? item.command : item.label;
});

assert.deepEqual(labels, ['Mute', 'opens Inputs', 'opens Sound']);

// A command moves from one subscreen to another by where it is and where it
// goes, counted from 0 on each list.
const tuner = {
  subscreen: 'Inputs',
  item: 2,
};

const firstOfSound = {
  subscreen: 'Sound',
  item: 0,
};

document = recipe.moveEntry(
  document,
  owner,
  tuner,
  firstOfSound,
).document;

// The Harmony 650's build makes each subscreen, so the check says nothing
// about them.
const subscreens = recipe.check(document).filter((problem) => {
  return problem.place.kind === 'subscreen' || problem.message.includes('subscreen');
});

assert.deepEqual(subscreens, []);

// A Harmony Touch's build makes none, and the check says so before anything
// is built.
const touch = livingRoom({
  name: 'Harmony Touch',
});

const [, touchReceiver] = recipe.devices(touch);

const touchOwner = {
  device: touchReceiver!.id,
};

let organised = recipe.setScreen(touch, touchOwner, [
  {
    device: touchReceiver!.id,
    command: 'Mute',
  },
]).document;

organised = recipe.addSubscreen(organised, touchOwner, {
  name: 'Inputs',
}).document;

const notBuilt = recipe.check(organised).filter((problem) => {
  return problem.message.includes('subscreen');
});

assert.ok(notBuilt.length > 0);
