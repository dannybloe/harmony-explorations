/**
 * **What a change answers at once and what the check lists, and how an application tells "not built yet" from "this
 * model cannot do it"**: the rule stated at the head of the toolkit, `src/recipe/toolkit.ts`, held on documents of the
 * Harmony One, the Harmony 350 and the Harmony Touch, one of each kind of remote a document is made for.
 *
 * **Why this file exists.** Somebody who built on the toolkit from its guide alone could not tell the two answers
 * apart: the check coded both `not-on-this-model`, and the only way to see that a thing was merely not built was to
 * read the word "yet" in a sentence. They met values of one command's tuning that exclude each other taken by the
 * change and refused later in the words of a file format, a lead in of a million seconds taken the same way, an
 * activity of a type nobody knows passing the check and then refused by one model's build, and no way to ask
 * beforehand which values a model takes.
 *
 * **What is claimed**, each with the case beside it that is taken:
 *
 * * **Not built is a code of its own and carries its requirement.** Every problem the check codes `not-built` has a
 *   requirement number, no problem of another code has one, and the number is one `capabilitiesOf` lists for the
 *   model, with its sentence, so an application looks it up and writes none down. What a model cannot do is coded
 *   `not-on-this-model`.
 * * **No sentence names a requirement number**, of a problem or of a refusal: the number is a field.
 * * **An activity's type is held to Logitech's list**, by `addActivity`, by `setActivity`, by the reader and by the
 *   check of a document that came through none of them; every type of the list is taken, and the list an
 *   application offers a choice from is on the main entry, beside the screens an activity may open on.
 * * **A hold excludes a held key's wait and its pace**, refused at the change, at the command, on every model; every
 *   other pair of the five values is taken.
 * * **A value outside the range the model takes is refused at the change with the range in the sentence**, for every
 *   value the model's build takes; a value its build does not take is written, and the check lists it as not built at
 *   the command.
 * * **Which values a model takes can be asked beforehand**, `capabilitiesOf(model).properties.commandTuning`, and
 *   that answer and what a change and the check do are one statement: asked of all three models and all five values.
 * * **A problem about one command is at the command**, and its sentence holds no catalogue notation and none of the
 *   file format's words.
 * * **A type the Harmony Touch's build does not make yet is listed**, not built, where until then the check passed it
 *   and the build refused it.
 *
 * **The controls**, each run once by reversing a string in the source and seeing the named test fail, are listed in
 * the test's own comment where it has one. Nothing here builds a configuration or reaches a remote, an archive or the
 * lab: the devices' definitions are carried by the reference documents.
 *
 * **Which models**: the Harmony One, a compiled family whose build takes all five values; the Harmony 350, a compiled
 * family whose build takes three; the Harmony Touch, a document family whose build takes the hold alone. The Harmony
 * 600, 650, 665 and 700 state the same ranges as the Harmony One, through the same composer, and are asked only for
 * what their capabilities answer.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  ACTIVITY_START_SCREENS,
  ACTIVITY_TYPES,
  capabilitiesOf,
  NotBuiltError,
  readRecipe,
  recipe,
  RecipeError,
} from '../../src/index.ts';
import type {
  BenchModelKey,
  Recipe,
  RecipeSending,
  RecipeSendingValue,
} from '../../src/index.ts';

type Json = any;

const REFERENCES = new URL('../references/', import.meta.url);

/** A reference document, opened, so every device and activity has its id and every device its definition. */
function reference(name: string): Recipe {

  const text = readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8');

  return recipe.open(JSON.parse(text));

}

/** A copy a test may put anything into, as a document written by something other than the toolkit. */
const copy = (document: Recipe): Json => JSON.parse(JSON.stringify(document));

/** The three documents every claim is asked of, with the key `capabilitiesOf` knows each model by. */
const MODELS: readonly { readonly key: BenchModelKey; readonly name: string; readonly document: () => Recipe }[] = [
  {
    key: 'harmony-one',
    name: 'Harmony One',
    document: () => reference('one-test'),
  },
  {
    key: 'harmony-350',
    name: 'Harmony 350',
    document: () => reference('h350-test'),
  },
  {
    key: 'harmony-touch',
    name: 'Harmony Touch',
    document: () => reference('touch-test'),
  },
];

/** The five values of how one command is sent, each with a value inside every model's range. */
const INSIDE: Readonly<Record<RecipeSendingValue, number>> = {
  copies: 2,
  holdMs: 500,
  heldDelayMs: 400,
  heldPaceMs: 150,
  leadInMs: 40,
};

const VALUES = Object.keys(INSIDE) as RecipeSendingValue[];

/** What a change threw, as an application reads it: its class, and its reason and place or its requirement. */
function answered(call: () => unknown): Json {

  try {
    call();
  } catch (error) {
    if (error instanceof recipe.ChangeRefused) {
      return {
        refused: error.reason,
        place: error.place,
        message: error.message,
      };
    }

    if (error instanceof NotBuiltError) {
      return {
        notBuilt: error.requirement,
        message: error.message,
      };
    }

    throw error;
  }

  return 'taken';

}

/** A sentence a person is shown names no requirement number, script flag, file or catalogue notation. */
const NOT_FOR_A_PERSON = /\bR[0-9]+\b|(^|\s)--[a-z]|\.ts\b|\.md\b|packages\/|\(0x[0-9A-Fa-f]+\)|\bheld block\b|\bfirst block\b/;

// ---------------------------------------------------------------------------------------------------
// Not built, told from not on this model
// ---------------------------------------------------------------------------------------------------

test('the check codes what a build does not do yet as not-built with the requirement that waits, and what a model lacks as not-on-this-model with none', () => {

  // A Harmony One: its build does not write a device's delay between devices yet, and its keys have no held press at
  // all. The first is put in by the toolkit's own change, which writes it; the second no change takes, so it is put
  // into a copy, as a document written elsewhere would hold it.
  const one = reference('one-test');
  const [television] = recipe.devices(one);
  const [activity] = recipe.activities(one);
  const timed = recipe.setDevice(one, television!.id, {
    timing: {
      interDeviceDelay: 300,
    },
  }).document;

  const written = copy(timed);
  written.activities[0].keys = [{
    key: 'Info',
    press: 'held',
    action: { nothing: true },
  }];

  const before = new Set(recipe.check(one).map((problem) => JSON.stringify(problem)));
  const found = recipe
    .check(written as Recipe)
    .filter((problem) => !before.has(JSON.stringify(problem)));

  const told = found.map((problem) => [problem.code, problem.requirement, problem.place.kind]);

  assert.deepEqual(told, [
    ['not-on-this-model', undefined, 'key'],
    ['not-built', 16, 'device'],
  ]);

  // The number is one the model's capabilities list, with its sentence and where it stands: all an application needs to
  // say "not yet" for it, and nothing it has to know beforehand.
  const listed = capabilitiesOf('harmony-one')!.requirements.find((one_) => one_.requirement.number === 16);

  assert.ok(listed !== undefined);
  assert.ok(listed.requirement.text.length > 0);
  assert.notEqual(listed.state.status, 'met');

  // The control: the document before states neither, and lists neither.
  assert.equal(activity!.id, 'a1');
  assert.deepEqual(recipe.check(one).filter((problem) => problem.code === 'not-built'), []);

});

test('every problem coded not-built carries a requirement the model\'s capabilities list, no other code carries one, and no sentence names a number', () => {

  // Each model's reference with everything a document of version 2 can state about one command put into a copy, so
  // the check meets the fields a model's build does not read whichever model it is.
  const notBuilt: Record<string, number> = {};

  for (const model of MODELS) {

    notBuilt[model.name] = 0;

    const written = copy(model.document());
    const name = written.devices[0].definition.commands[0].name;
    written.devices[0].commands = {
      [name]: {
        sending: {
          copies: 2,
          heldDelayMs: 400,
          heldPaceMs: 150,
          leadInMs: 40,
        },
      },
    };
    written.devices[0].power = { alwaysOn: true };
    written.activities[0].favourites = true;

    const numbers = new Set(capabilitiesOf(model.key)!.requirements.map((one) => one.requirement.number));

    for (const problem of recipe.check(written as Recipe)) {

      assert.doesNotMatch(problem.message, NOT_FOR_A_PERSON, `${model.name}: ${problem.message}`);

      if (problem.code !== 'not-built') {
        assert.equal(problem.requirement, undefined, `${model.name}: ${problem.message}`);
        continue;
      }

      notBuilt[model.name]! += 1;
      assert.equal(problem.severity, 'error', problem.message);
      assert.ok(numbers.has(problem.requirement!), `${model.name}: ${problem.message} carries ${problem.requirement}`);

    }

  }

  // The population is not empty, and counted per model so that a check which listed nothing as not built would fail
  // here and not pass on no evidence. The Harmony One's build takes every value of the tuning, and lacks the power
  // stated and the mark on the favourites; the Harmony 350's lacks those two and the lead in; the Harmony Touch's
  // takes the power and the mark, and lacks the four values that are not a hold.
  assert.deepEqual(notBuilt, {
    'Harmony One': 2,
    'Harmony 350': 3,
    'Harmony Touch': 4,
  });

});

test('a change that answers not built carries the requirement as a number, and its sentence names none', () => {

  // Favourite channels on a Harmony One: its remotes have them and its build writes none yet.
  const one = reference('one-test');
  const [television] = recipe.devices(one);
  const said = answered(() => recipe.setFavourites(one, television!.id, [{ channel: '1' }]));

  assert.deepEqual(said, {
    notBuilt: 45,
    message: 'recipe.setFavourites for the Harmony One is not built yet',
  });
  assert.doesNotMatch(said.message, NOT_FOR_A_PERSON);

  // The control: the same change on a Harmony Touch, whose build writes them, is taken.
  const touch = reference('touch-test');
  const [first] = recipe.devices(touch);

  assert.equal(answered(() => recipe.setFavourites(touch, first!.id, [{ channel: '1' }])), 'taken');

});

// ---------------------------------------------------------------------------------------------------
// An activity's type
// ---------------------------------------------------------------------------------------------------

test('an activity of a type no activity has is refused by addActivity and setActivity as invalid, with the list in the sentence, on every model', () => {

  for (const model of MODELS) {

    const document = model.document();
    const [activity] = recipe.activities(document);

    const added = answered(() => recipe.addActivity(document, {
      name: 'Elsewhere',
      type: 'Bogus',
      devices: [],
    }));

    assert.equal(added.refused, 'invalid', model.name);
    assert.deepEqual(added.place, { kind: 'document' }, model.name);
    assert.match(added.message, /^activity Elsewhere is of the type Bogus, which is no type an activity has: the types are NotSpecified, WatchTV, /, model.name);

    const changed = answered(() => recipe.setActivity(document, activity!.id, {
      type: 'Bogus',
    }));

    assert.equal(changed.refused, 'invalid', model.name);
    assert.deepEqual(changed.place, { kind: 'activity', activity: activity!.id }, model.name);

    // The control: a type of the list, on an activity with no device so no model's count of activities is met.
    const taken = recipe.addActivity(document, {
      name: 'Elsewhere',
      type: 'Custom',
      devices: [],
    }).document;

    assert.equal(recipe.activities(taken).at(-1)!.type, 'Custom', model.name);

  }

});

test('every type of the list is taken, the reader refuses any other, and the check lists one in a document that came through neither', () => {

  const one = reference('one-test');
  const [activity] = recipe.activities(one);

  // The list is Logitech's seventeen, each once, and each is a type a change takes.
  assert.equal(ACTIVITY_TYPES.length, 17);
  assert.equal(new Set(ACTIVITY_TYPES).size, 17);

  for (const type of ACTIVITY_TYPES) {
    const changed = recipe.setActivity(one, activity!.id, { type }).document;
    assert.equal(recipe.activities(changed)[0]!.type, type);
  }

  // A file stating another is refused by the reader, so it never opens.
  const written = copy(one);
  written.activities[0].type = 'Bogus';

  assert.throws(() => readRecipe(written), (error: unknown) => {
    return error instanceof RecipeError && /is of the type Bogus, which is no type an activity has/.test(error.message);
  });
  assert.throws(() => recipe.open(written), RecipeError);

  // Handed to the check as an object, which no reader saw, it is listed at the activity, invalid.
  const listed = recipe
    .check(written as Recipe)
    .filter((problem) => /of the type Bogus/.test(problem.message))
    .map((problem) => [problem.severity, problem.code, problem.place]);

  assert.deepEqual(listed, [['error', 'invalid', { kind: 'activity', activity: activity!.id }]]);

  // The control: the document as it was lists nothing about a type.
  assert.deepEqual(recipe.check(one).filter((problem) => /of the type/.test(problem.message)), []);

});

test('the screens an activity may open on are on the main entry, and are the ones a Harmony Touch\'s activity takes', () => {

  assert.deepEqual([...ACTIVITY_START_SCREENS], ['Commands', 'Favorites', 'Gesturepad']);

  const touch = reference('touch-test');
  const [activity] = recipe.activities(touch);

  // `Commands` asks nothing of the activity, so every activity takes it; the other two are held to what the activity
  // has by the check, which is not this test's.
  const opened = recipe.setActivity(touch, activity!.id, { opensOn: 'Commands' }).document;

  assert.equal(opened.activities[0]!.opensOn, 'Commands');

  // The control: a word outside the list is not on this model.
  const said = answered(() => recipe.setActivity(touch, activity!.id, { opensOn: 'Elsewhere' }));

  assert.equal(said.refused, 'not-on-this-model');

});

test('an activity of a type the Harmony Touch\'s build does not make yet is listed as not built, with its requirement, and one it makes is not', () => {

  const touch = reference('touch-test');
  const [activity] = recipe.activities(touch);
  const before = recipe.check(touch).length;

  // The change takes it: a type is the document's own, the same on every model, and whether the model's build makes
  // an activity of it is the check's to list.
  const surfing = recipe.setActivity(touch, activity!.id, { type: 'SurfWeb' }).document;
  const listed = recipe
    .check(surfing)
    .filter((problem) => /of the type SurfWeb/.test(problem.message));

  assert.deepEqual(listed.map((problem) => [problem.severity, problem.code, problem.requirement, problem.place]), [
    ['error', 'not-built', 21, { kind: 'activity', activity: activity!.id }],
  ]);
  assert.match(listed[0]!.message, /is not built for a Harmony Touch yet: the types built are Custom, WatchTV, WatchDvd, ListenToMusic, PlayGame$/);

  // The control: a type it makes adds nothing to what the document already listed, and a Harmony One, whose build
  // takes every type, lists nothing for the type the Touch's does not make.
  const watching = recipe.setActivity(touch, activity!.id, { type: 'WatchDvd' }).document;

  assert.equal(recipe.check(watching).length, before);

  const one = reference('one-test');
  const onOne = recipe.setActivity(one, recipe.activities(one)[0]!.id, { type: 'SurfWeb' }).document;

  assert.deepEqual(recipe.check(onOne).filter((problem) => /of the type/.test(problem.message)), []);

});

// ---------------------------------------------------------------------------------------------------
// How one command is sent
// ---------------------------------------------------------------------------------------------------

/** The first device of a document and a command its definition has, which every tuning here is put on. */
function tunable(document: Recipe): { readonly device: string; readonly command: string } {

  const [first] = recipe.devices(document);
  const [command] = recipe.commands(document, first!.id);

  return {
    device: first!.id,
    command: command!.name,
  };

}

test('a hold beside a held key\'s wait or pace is refused at the change, at the command, on every model, and every other pair is taken', () => {

  for (const model of MODELS) {

    const document = model.document();
    const at = tunable(document);
    const place = {
      kind: 'command',
      device: at.device,
      command: at.command,
    };

    const pairs = VALUES.flatMap((first, k) => VALUES.slice(k + 1).map((second) => [first, second] as const));
    const refusedPairs: string[] = [];

    for (const [first, second] of pairs) {

      const sending: RecipeSending = {
        [first]: INSIDE[first],
        [second]: INSIDE[second],
      };
      const said = answered(() => recipe.setDeviceCommand(document, at.device, at.command, { sending }));

      if (said === 'taken') continue;

      refusedPairs.push(`${first} ${second}`);
      assert.equal(said.refused, 'invalid', `${model.name} ${first} ${second}`);
      assert.deepEqual(said.place, place, `${model.name} ${first} ${second}`);
      assert.match(said.message, /states a hold beside .*: a command held for a time is sent once/, model.name);
      assert.doesNotMatch(said.message, NOT_FOR_A_PERSON);

    }

    // Ten pairs, and exactly the two with a hold and a held key's timing are refused.
    assert.equal(pairs.length, 10);
    assert.deepEqual(refusedPairs, ['holdMs heldDelayMs', 'holdMs heldPaceMs'], model.name);

    // A hold added to a command that already states a pace is refused too, and the document is as it was.
    const paced = recipe.setDeviceCommand(document, at.device, at.command, {
      sending: {
        heldPaceMs: INSIDE.heldPaceMs,
      },
    }).document;
    const added = answered(() => recipe.setDeviceCommand(paced, at.device, at.command, {
      sending: {
        holdMs: INSIDE.holdMs,
      },
    }));

    assert.equal(added.refused, 'invalid', model.name);
    assert.deepEqual(paced.devices[0]!.commands![at.command]!.sending, { heldPaceMs: INSIDE.heldPaceMs }, model.name);

  }

});

test('which values a model takes is answered beforehand with their ranges, and the change and the check act by the same answer for every model and value', () => {

  // What the capabilities answer, exactly: the compiled families' ranges are the most the record of one code stores,
  // and the Harmony Touch states no ceiling for its hold.
  const most = {
    least: 0,
    most: 134180,
  };
  const count = {
    least: 1,
    most: 2047,
  };
  const everyValue = {
    copies: count,
    holdMs: most,
    heldDelayMs: most,
    heldPaceMs: most,
    leadInMs: most,
  };

  assert.deepEqual(capabilitiesOf('harmony-one')!.properties.commandTuning, everyValue);
  assert.deepEqual(capabilitiesOf('harmony-650')!.properties.commandTuning, everyValue);
  assert.deepEqual(capabilitiesOf('harmony-350')!.properties.commandTuning, {
    copies: count,
    heldDelayMs: most,
    heldPaceMs: most,
  });
  assert.deepEqual(capabilitiesOf('harmony-touch')!.properties.commandTuning, {
    holdMs: {
      least: 0,
    },
  });

  let taken = 0;
  let waiting = 0;

  for (const model of MODELS) {

    const answer = capabilitiesOf(model.key)!.properties.commandTuning!;
    const document = model.document();
    const at = tunable(document);
    const before = new Set(recipe.check(document).map((problem) => JSON.stringify(problem)));

    for (const value of VALUES) {

      // Every value inside is written, whatever the model: how a command is sent is the document's own.
      const changed = recipe.setDeviceCommand(document, at.device, at.command, {
        sending: {
          [value]: INSIDE[value],
        },
      }).document;
      const unbuilt = recipe
        .check(changed)
        .filter((problem) => !before.has(JSON.stringify(problem)) && problem.code === 'not-built');

      if (Object.hasOwn(answer, value)) {
        // A value the model takes is listed as not built by nothing.
        taken += 1;
        assert.deepEqual(unbuilt, [], `${model.name} ${value}`);
        continue;
      }

      // A value it does not take is listed once, not built, at the command, with the requirement of a command's
      // tuning.
      waiting += 1;
      assert.deepEqual(unbuilt.map((problem) => [problem.requirement, problem.place]), [[89, {
        kind: 'command',
        device: at.device,
        command: at.command,
      }]], `${model.name} ${value}`);

    }

  }

  // Fifteen questions, and both answers were met: five and three and one taken, the other six waiting.
  assert.deepEqual([taken, waiting], [9, 6]);

});

test('a value outside the range the model takes is refused at the change with the range in the sentence, and a value its build does not take is written', () => {

  const one = reference('one-test');
  const at = tunable(one);
  const place = {
    kind: 'command',
    device: at.device,
    command: at.command,
  };
  const tune = (document: Recipe, sending: RecipeSending) => answered(() => {
    return recipe.setDeviceCommand(document, at.device, at.command, { sending });
  });

  // A lead in of a million seconds on a Harmony One, and each of the other four past its ceiling.
  const long = tune(one, { leadInMs: 1e9 });

  assert.equal(long.refused, 'invalid');
  assert.deepEqual(long.place, place);
  assert.match(long.message, /: a Harmony One takes a lead in from 0 to 134180 ms, and 1000000000 ms is given$/);
  assert.doesNotMatch(long.message, NOT_FOR_A_PERSON);

  const others: readonly [RecipeSending, RegExp][] = [
    [{ copies: 2048 }, /takes a count from 1 to 2047, and 2048 is given$/],
    [{ holdMs: 134181 }, /takes a hold from 0 to 134180 ms, and 134181 ms is given$/],
    [{ heldDelayMs: 134181 }, /takes a wait before a held key repeats from 0 to 134180 ms, and 134181 ms is given$/],
    [{ heldPaceMs: 134181 }, /takes a pace for a held key from 0 to 134180 ms, and 134181 ms is given$/],
  ];

  for (const [sending, words] of others) {
    const said = tune(one, sending);
    assert.equal(said.refused, 'invalid', JSON.stringify(sending));
    assert.match(said.message, words);
  }

  // The control: each at its ceiling is taken by the change. Whether the code's own frames leave room for it is the
  // check's, which has the device's definition.
  for (const sending of [{ leadInMs: 134180 }, { copies: 2047 }, { holdMs: 134180 }, { heldDelayMs: 134180 }, { heldPaceMs: 134180 }]) {
    assert.equal(tune(one, sending), 'taken', JSON.stringify(sending));
  }

  // A Harmony 350's build takes no lead in, so there is no range of its to hold one to: the same million seconds is
  // written, and the check lists the lead in as not built. Its count has a range, and is refused past it.
  const h350 = reference('h350-test');
  const on350 = tunable(h350);

  assert.equal(answered(() => recipe.setDeviceCommand(h350, on350.device, on350.command, { sending: { leadInMs: 1e9 } })), 'taken');

  const counted = answered(() => recipe.setDeviceCommand(h350, on350.device, on350.command, { sending: { copies: 5000 } }));

  assert.equal(counted.refused, 'invalid');
  assert.match(counted.message, /a Harmony 350 takes a count from 1 to 2047, and 5000 is given$/);

});

test('a problem about one command is at the command, in a sentence with no catalogue notation and none of the file format\'s words', () => {

  // A wait of one millisecond before a held key repeats: inside the range, so the change takes it, and shorter than
  // the frames one press of the code sends, which only the code can say, so the check lists it.
  const one = reference('one-test');
  const [television] = recipe.devices(one);
  const waited = recipe.setDeviceCommand(one, television!.id, 'VolumeUp', {
    sending: {
      heldDelayMs: 1,
    },
  }).document;

  const before = new Set(recipe.check(one).map((problem) => JSON.stringify(problem)));
  const found = recipe
    .check(waited)
    .filter((problem) => !before.has(JSON.stringify(problem)));

  assert.equal(found.length, 1);

  const [problem] = found;

  assert.deepEqual([problem!.severity, problem!.code, problem!.place], ['error', 'invalid', {
    kind: 'command',
    device: television!.id,
    command: 'VolumeUp',
  }]);
  assert.match(problem!.message, /^the device LG TV's command VolumeUp cannot be sent as stated: its code cannot wait 1 ms before a held key repeats: what one press of it sends takes [0-9.]+ ms from its first frame, so the wait has to be longer$/);
  assert.doesNotMatch(problem!.message, NOT_FOR_A_PERSON);

  // A wait and a count that together are longer than the record of one code stores: each inside its range, so the
  // change takes both, and the check says what is too long without a word about blocks.
  const long = recipe.setDeviceCommand(one, television!.id, 'VolumeUp', {
    sending: {
      leadInMs: 134000,
      copies: 30,
    },
  }).document;
  const [tooLong] = recipe
    .check(long)
    .filter((one_) => !before.has(JSON.stringify(one_)));

  assert.equal(tooLong!.place.kind, 'command');
  assert.match(tooLong!.message, /what one press of its code sends would take [0-9]+ bytes to store, and 8192 is the most this library stores for it and reads back: a shorter time or a lower count fits$/);
  assert.doesNotMatch(tooLong!.message, NOT_FOR_A_PERSON);

  // The control: a wait longer than the frames lists nothing.
  const fine = recipe.setDeviceCommand(one, television!.id, 'VolumeUp', {
    sending: {
      heldDelayMs: 400,
    },
  }).document;

  assert.deepEqual(recipe.check(fine).filter((one_) => !before.has(JSON.stringify(one_))), []);

});

// ---------------------------------------------------------------------------------------------------
// Two smaller answers
// ---------------------------------------------------------------------------------------------------

test('the screen of a model with no screen is not on this model, at the owner, and a model with one answers', () => {

  // A Harmony 350 has no screen to show: asking for one is answered as a change of it is, and not as a question
  // nobody has built, which its keys still are.
  const h350 = reference('h350-test');
  const [device] = recipe.devices(h350);
  const [activity] = recipe.activities(h350);

  assert.deepEqual(answered(() => recipe.screen(h350, { device: device!.id })), {
    refused: 'not-on-this-model',
    place: {
      kind: 'device',
      device: device!.id,
    },
    message: 'a Harmony 350 has no screen',
  });
  assert.equal(answered(() => recipe.screen(h350, { activity: activity!.id })).refused, 'not-on-this-model');

  // The control: a Harmony One has one, and answers with its entries.
  const one = reference('one-test');
  const shown = recipe.screen(one, { device: recipe.devices(one)[0]!.id });

  assert.ok(shown.items.length > 0);

});

test('a favourite given as a bare text is refused saying what a favourite is, apart from a channel that is no number', () => {

  const touch = reference('touch-test');
  const [first] = recipe.devices(touch);
  const place = {
    kind: 'favourite',
    device: first!.id,
    favourite: 0,
  };

  // A bare text reads like a favourite, and is how the document itself keeps a channel without a name; a caller
  // writes `{ channel }`.
  const bare = answered(() => recipe.setFavourites(touch, first!.id, ['7'] as never));

  assert.deepEqual(bare, {
    refused: 'invalid',
    place,
    message: 'favourite 1 is not written as a favourite: one is { channel: \'07\' }, its number as text, with a name where it has one',
  });

  // A favourite whose channel is no number written as text keeps its own sentence.
  const lettered = answered(() => recipe.setFavourites(touch, first!.id, [{ channel: '7a' }]));

  assert.equal(lettered.message, 'favourite 1 is not a channel number written as text');

  // The control: the same channel written as a favourite is taken.
  assert.equal(answered(() => recipe.setFavourites(touch, first!.id, [{ channel: '7' }])), 'taken');

});

test('the control: the pattern for what is no sentence for a person finds each thing it is there to find', () => {

  const samples = [
    'recipe.setLook is in the contract and not built yet, requirement R42',
    'run it again with --when-differs write',
    'see packages/config/src/recipe/toolkit.ts',
    'read docs/decisions.md',
    'G:Toshiba 32 Bit:(0x20DF40BF)(Repeat)():3 has nothing to repeat',
    'the code has no held block here',
    'the first block would be 61037636 bytes',
  ];

  for (const sample of samples) {
    assert.match(sample, NOT_FOR_A_PERSON, sample);
  }

  // And a plain sentence, with a model's number and a time in it, is left alone.
  assert.doesNotMatch('a Harmony 350 takes a count from 1 to 2047, and 5000 is given', NOT_FOR_A_PERSON);

});
