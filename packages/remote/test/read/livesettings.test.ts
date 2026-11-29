/**
 * **A running Harmony One's settings read off its data memory**, R47: `readOneLiveSettings`, tried on the pretend
 * remote, whose Harmony One answers a read of its data memory as the remote holds it right after it started on the
 * configuration it holds. No remote is opened here.
 *
 * **What is claimed.**
 *
 * * **The read asks the version first and then one byte at each address of the build's table and nothing else**: the
 *   sound gate, the last level sent, the two bytes of the touch panel's word and the seven clock variables, and the
 *   Assistant's variable only where the configuration holds an Assistant.
 * * **What a document states at start is what the read gives back**: a document stating nothing reads the sounds on
 *   and the panel at Medium, the word of a panel that did not answer at start; one stating the sounds off and Very Low
 *   reads both, the level in bits 8 to 11 of the word.
 * * **The Assistant's switch is read where the configuration holds one**, Logitech's compile, and left out of the answer
 *   where it holds none, every build of ours.
 * * **Refused after the version alone**: a Harmony 650, and a Harmony One on a build whose addresses nobody read.
 *
 * **The control**: a value of the word's level bits that no level sends answers no level, so the read cannot name a
 * level for any byte it meets.
 *
 * **Which models**: the Harmony One, build 3.4, the one build `ONE_LIVE_ADDRESSES` holds.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { load, skipUnless } from '@freeharmony-sdk/lab';
import { parse, payloadOf, recipe, type Container, type Recipe } from '@freeharmony-sdk/config/node';
import { encodeVersionBlock } from '@freeharmony-sdk/usb/protocol';

import {
  LiveSettingsRefusal,
  ONE_LIVE_ADDRESSES,
  readConfig,
  readOneLiveSettings,
  type LiveSettingsReader,
} from '../../src/index.ts';
import { oneDataMemoryAtStart } from '../../src/livesettings.ts';
import { pretendReader, pretendRemote } from '../../src/write.ts';

const ONE = { name: 'Harmony One', skin: 54 };

/** A reference's document, opened by the toolkit. */
function opened(name: string): Recipe {

  const file = new URL(`../../../config/test/references/${name}.json`, import.meta.url);

  return recipe.open(JSON.parse(readFileSync(file, 'utf8')) as Recipe);

}

/** A reader that records every data memory address it is asked for, over another. */
function recorded(inner: LiveSettingsReader): { reader: LiveSettingsReader; asked: number[] } {

  const asked: number[] = [];
  const reader: LiveSettingsReader = {
    getVersion: () => inner.getVersion(),
    readRam: async (dataAddress) => {
      asked.push(dataAddress);
      return inner.readRam(dataAddress);
    },
  };

  return { reader, asked };

}

/** A pretend Harmony One holding `document`, its reader and the configuration it holds. */
async function pretendOne(document: Recipe): Promise<{ reader: LiveSettingsReader; held: Container }> {

  const remote = pretendRemote({
    model: ONE,
    holds: document,
  });
  const { reader, profile } = pretendReader(remote);
  // The configuration it holds, read off it as an application reads one before it reads the settings.
  const read = await readConfig(reader, profile);

  return { reader, held: parse(read.bytes) };

}

const AT = ONE_LIVE_ADDRESSES['3.4']!;

test('a document stating nothing reads the sounds on and the panel at Medium, the word of a panel that did not answer, through the version and eleven bytes at the table\'s addresses', async () => {

  const { reader: inner, held } = await pretendOne(opened('one-empty'));
  const { reader, asked } = recorded(inner);
  const live = await readOneLiveSettings(reader, held);

  assert.equal(live.firmware, '3.4');
  assert.equal(live.screenSounds, true);
  assert.equal(live.screenSensitivity, 3);
  assert.equal(live.panelWord, 0x0081);
  assert.equal(live.levelSent, 0);
  assert.equal('startupAssistant' in live, false);
  // The moment the pretend remote's configuration was built at, midnight on Thursday 1 January 2026: the second, the
  // minute, the hour, the day from 0, the weekday from Sunday, the month from 0 and the year less 2000.
  assert.deepEqual(live.clock, [0, 0, 0, 0, 4, 0, 26]);
  assert.deepEqual(asked, [0xe12, 0x21b, 0x209, 0x20a, 0x108, 0x109, 0x10a, 0x10b, 0x10c, 0x10d, 0x10e]);

});

test('a document stating the sounds off and Very Low reads both back, the level in bits 8 to 11 of the word', async () => {

  const quiet = recipe.setSetting(opened('one-empty'), 'screenSounds', false).document;
  const { reader, held } = await pretendOne(recipe.setSetting(quiet, 'screenSensitivity', 1).document);
  const live = await readOneLiveSettings(reader, held);

  assert.equal(live.screenSounds, false);
  assert.equal(live.screenSensitivity, 1);
  assert.equal(live.panelWord, 0x0881);
  assert.equal(live.levelSent, 0x08);

});

test('the Assistant\'s switch is read where the configuration holds one, Logitech\'s compile, at its variable among the state variables', skipUnless('harvest_one_two_devices'), async () => {

  const theirs = parse(payloadOf(load('harvest_one_two_devices')!));
  const memory = oneDataMemoryAtStart(theirs, '3.4')!;
  const { reader, asked } = recorded({
    getVersion: async () => encodeVersionBlock({ architecture: 12, skin: 54, firmware: 0x34 }),
    readRam: async (dataAddress) => memory(dataAddress),
  });
  const live = await readOneLiveSettings(reader, theirs);

  assert.equal(live.startupAssistant, true);
  assert.equal(asked.length, 12);
  assert.ok((asked.at(-1) as number) > AT.stateVariables + 17, 'the Assistant\'s is a variable of the configuration\'s own');

});

test('a Harmony 650 and a Harmony One on a build nobody read are refused after the version, with no byte of data memory asked', async () => {

  const h650 = pretendRemote({
    model: { name: 'Harmony 650' },
    holds: opened('h650-empty'),
  });
  const { reader: inner650 } = pretendReader(h650);
  const { held } = await pretendOne(opened('one-empty'));
  const first = recorded(inner650);
  await assert.rejects(readOneLiveSettings(first.reader, held), (error: Error) => error instanceof LiveSettingsRefusal && /architecture 14/.test(error.message));
  assert.deepEqual(first.asked, []);

  const { reader: innerOne } = await pretendOne(opened('one-empty'));
  const other = recorded({
    getVersion: async () => encodeVersionBlock({ architecture: 12, skin: 54, firmware: 0x33 }),
    readRam: (dataAddress) => innerOne.readRam(dataAddress),
  });
  await assert.rejects(readOneLiveSettings(other.reader, held), (error: Error) => error instanceof LiveSettingsRefusal && /firmware 3\.3.*3\.4 only/.test(error.message));
  assert.deepEqual(other.asked, []);

});

test('the control: a level no picker sends in the word\'s bits answers no level', async () => {

  const { reader: inner, held } = await pretendOne(opened('one-empty'));
  const reader: LiveSettingsReader = {
    getVersion: () => inner.getVersion(),
    readRam: async (dataAddress) => (dataAddress === AT.panelWord[1] ? 0x01 : inner.readRam(dataAddress)),
  };
  const live = await readOneLiveSettings(reader, held);

  assert.equal(live.screenSensitivity, undefined);
  assert.equal(live.panelWord, 0x0181);

});
