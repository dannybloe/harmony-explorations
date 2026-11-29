// What a running Harmony One holds of the settings a person changes on the
// remote itself, read off its data memory, beside what its configuration
// starts it with.
import assert from 'node:assert/strict';

import { parse, recipe } from '@freeharmony-sdk/config';
import { readConfig, readOneLiveSettings } from '@freeharmony-sdk/remote';
import { pretendReader, pretendRemote } from '@freeharmony-sdk/remote/write';

import { livingRoom } from './library.ts';

// A Harmony One whose document starts it with its screen's sounds off and its
// touch panel at Very Low, the first of Options' five levels.
const harmonyOne = {
  name: 'Harmony One',
};

let document = livingRoom(harmonyOne);
document = recipe.setSetting(document, 'screenSounds', false).document;
document = recipe.setSetting(document, 'screenSensitivity', 1).document;

// The pretend remote answers a read of its data memory as a Harmony One
// holds it right after it started on what it holds.
const remote = pretendRemote({
  model: harmonyOne,
  holds: document,
});
const { reader, profile } = pretendReader(remote);

// The read of the settings takes the configuration the remote holds, which
// says where the Remote Assistant's switch is kept.
const read = await readConfig(reader, profile);
const live = await readOneLiveSettings(reader, parse(read.bytes));

assert.equal(live.firmware, '3.4');
assert.equal(live.screenSounds, false);
assert.equal(live.screenSensitivity, 1);

// A build of a document holds no Remote Assistant, so there is no switch to
// read.
assert.equal(live.startupAssistant, undefined);

// The clock, as the seven numbers the remote keeps: the second, the minute,
// the hour, the day from 0, the weekday, the month from 0 and the year less
// 2000.
assert.equal(live.clock.length, 7);
