// A document checked before it is built: every problem as a list, each at the
// place it concerns.
import assert from 'node:assert/strict';

// On Node the config package's Node entry supplies the fonts a check judges
// names with; in a browser or a renderer, `supplyResources` hands them over.
import { capabilitiesOf, recipe } from '@freeharmony-sdk/config/node';

import { livingRoom } from './library.ts';

let document = livingRoom({
  name: 'Harmony One',
});

const [television] = recipe.devices(document);

// An activity with no device yet is not wrong, only unfinished: a note, which
// stops nothing. A build and a sync leave it out until it has a device.
const later = recipe.addActivity(document, {
  name: 'Later',
  type: 'Custom',
  devices: [],
});

document = later.document;

// What a change says about a device is written whether or not the model's
// build reads that field yet. A Harmony One's build does not read a device's
// delay between devices after a held command, so the check says so as an
// error, coded `not-built`,
// and a build refuses until it is given back.
const timed = recipe.setDevice(document, television!.id, {
  timing: {
    holdInterDeviceDelay: 300,
  },
});

document = timed.document;
const problems = recipe.check(document);

const found = problems.map((problem) => {
  return [problem.severity, problem.code, problem.place.kind];
});

assert.deepEqual(found, [
  ['note', 'unfinished', 'activity'],
  ['error', 'not-built', 'device'],
]);

// `message` is a sentence for a person; `code` and `place` are what an
// application acts on.
for (const problem of problems) {
  assert.ok(problem.message.length > 0);
}

// Not built yet is a code of its own, apart from `not-on-this-model`, which
// is what the remote cannot do at all, so an application says "not yet" and
// not "never". Whether the model builds at all is asked of the document
// itself, by the model it states.
const [, waiting] = problems;
const capabilities = capabilitiesOf(document)!;

assert.equal(waiting!.code, 'not-built');
assert.equal(capabilities.builds, true);

// Given back to the catalogue's value, the error is gone; the note stays
// until the activity has a device.
const untimed = recipe.setDevice(document, television!.id, {
  timing: 'default',
});

document = untimed.document;
const left = recipe.check(document).map((problem) => problem.severity);

assert.deepEqual(left, ['note']);
