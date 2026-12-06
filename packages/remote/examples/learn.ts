// A code learned off a device's own remote and given to a command of a device
// in a document: the learn on a pretend Harmony One, the capture made into a
// code, and a check that comes back clean.
import assert from 'node:assert/strict';
import { appendFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { recipe } from '@freeharmony-sdk/config/node';
import {
  learnCode,
  pretendRemote,
} from '@freeharmony-sdk/remote/write';
import type { AgreedLearnEvent } from '@freeharmony-sdk/usb/write';

import { livingRoom } from './library.ts';

const harmonyOne = {
  name: 'Harmony One',
};

let document = livingRoom(harmonyOne);

const [television] = recipe.devices(document);

// A pretend remote hears what it is told it hears, here one press of an
// original remote's key: a lamp blinking at 38 kHz, its durations the
// microseconds of light and dark in turn, ending on light. Told nothing, it
// hears a code of its own. A remote on the cable is handed to `learnCode` the
// same way, as `{ kind: 'attached', found, unit, permittedUnit }`.
const remote = pretendRemote({
  model: harmonyOne,
  heard: {
    carrierHz: 38000,
    durations: [9000, 4500, 560, 560, 560, 1690, 560, 1690, 560],
  },
});

// What the person is told to do, and told after each press. A learn asks for
// the key twice and keeps the code once two presses agree.
const said: string[] = [];

function tell(event: AgreedLearnEvent): void {
  if (event.kind === 'press' || event.kind === 'compared') {
    said.push(event.message);
  }
}

// The journal is required, as for a sync: every line of the learn, kept where
// it outlives the process.
const folder = mkdtempSync(join(tmpdir(), 'learn-journal-'));
const journal = join(folder, 'learn.log');

const learned = await learnCode({
  remote,
  commit: true,
  journal: (line) => appendFileSync(journal, `${line}\n`),
  onEvent: tell,
});

assert.equal(learned.outcome.result, 'agreed');

assert.deepEqual(said, [
  'Press 1 of 2.',
  'Press 1 heard.',
  'Press 2 of 2.',
  'Press 2 agrees with press 1.',
]);

// The capture becomes a code a document holds, and the code goes to a command
// of a device: here the television's power toggle, whose code from the
// catalogue the television did not answer to. A name the device has no
// command of adds a command to it.
const code = recipe.codeOfCapture(learned.capture!);

const change = recipe.setDeviceCommand(
  document,
  television!.id,
  'PowerToggle',
  { code },
);

document = change.document;

const toggle = recipe
  .commands(document, television!.id)
  .find((command) => command.name === 'PowerToggle');

assert.equal(toggle?.learned, true);

// Nothing to put right before a build: the check comes back empty.
assert.deepEqual(recipe.check(document), []);
