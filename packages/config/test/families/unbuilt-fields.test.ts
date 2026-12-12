/**
 * **A field of the recipe's version 2 that a build does not read stops that build, never silently left out**, decision
 * 43, and **which build reads which field is one table**, `VERSION_TWO` in `recipe/recipe.ts`. A build that went ahead
 * without a field would give a configuration the remote accepts and that does something else than the document says,
 * and every check downstream would pass it. So every build refuses on the first field its kind of family does not read,
 * as a function not built does, before it builds anything or asks for any source.
 *
 * **The two kinds of family read differently.** The Harmony Touch's documents are made from most of these fields, so its
 * build reads them, and a field it reads does not stop it; the compiled families' builds read none of these yet, so the
 * same field still stops a Harmony One's. **The remote's settings are read by family and not by kind**: by the build of
 * a model whose family states its settings, the Harmony Touch's, the Harmony One's and the Harmony 600, 650 and 700's,
 * and by none of a model whose family states none, the Harmony 350's, whose build they stop. **So are an activity's own
 * sequences and a screen entry naming one**: by the Harmony Touch's build and by the build of a model whose compiled
 * family builds them, the Harmony One's and the Harmony 650's, and by none of the Harmony 350's, whose build they stop.
 * **And so are an activity's extra commands and pauses at its start and end**: by the Harmony Touch's build and by the
 * build of a model whose compiled family builds them, the Harmony One's and the Harmony 650's, and by none of the 350's,
 * whose build they stop; a step tuning a channel by the Touch's alone, and one running a sequence by the One's and the
 * 650's alone, whose families build sequences too.
 * **And so is a device's own screen**: by the Harmony Touch's build and by the build of a model whose compiled family
 * builds it, the Harmony One's and the Harmony 650's, and by none of the 350's, whose build it stops; an entry of it
 * sending another device's command by the Touch's alone.
 * **And so is an activity screen entry's label of its own**: by the Harmony Touch's build and by the build of a model
 * whose compiled family draws it, the Harmony One's and the Harmony 650's, and by none of the 350's, whose build it stops.
 * **And so is how a command is sent, value by value**: all five by the Harmony One's and the 650's build, the count,
 * the hold, the lead in, how long a held key waits and how fast it repeats, the count, the wait and the pace by the
 * 350's, and the hold alone by the Touch's, each family stating what it builds, `Family.buildsSending` and
 * `DocumentFamily.buildsSending`.
 * **And so is a device's timing, member by member**: the members its documents carry by the Touch's build, and by the
 * build of a model whose compiled family keeps a place for a member, the power on delay, the delay between commands,
 * the input delay, the repeat count and the delay between devices on the Harmony One's and the 650's, and the
 * power on delay, the delay between commands and the repeat count on the 350's, each family stating what it writes,
 * `Family.buildsTiming`.
 * A field the Touch's build does not read, a timing member no composer writes, a power member beside always on, a command's own code, a
 * person's inputs and a device key pressed twice, stops both. A command of the definition taken away is read by the
 * build of a model whose family leaves it out, the Harmony One's and the 650's, and stops the 350's and the Touch's. A person's states are read by the Touch's build, which
 * writes them into the device's record.
 *
 * **Two fields every build reads**, an activity switched off and its attention mark: the one build and every
 * route leave a switched off activity out before any family builds, and a mark changes no build, so neither stops a
 * build of either kind, and the check lists neither.
 *
 * Held here one stated field per kind on the Harmony One, of a compiled family, and on the Harmony Touch, the document
 * family, each with whether the Touch reads it; the control, a document of version 2 stating only
 * what no build has to read, the highest ids given and where a device's definition came from, goes past the refusal
 * on both. **And every other route to a build refuses the same**, each
 * family's own `fromRecipe`, the Harmony Touch's builder, and the composers of a setup, since this repository's scripts
 * and an application reach those without the one build. And the toolkit says the same: its check lists each field the
 * build of the document's model does not read as an error, and its changes, which follow none of these fields through
 * a rename or a removal yet, refuse a document that states one.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { sameBytes } from '@freeharmony-sdk/base/bytes';
import { slow } from '@freeharmony-sdk/lab';

// The control builds as far as the first refusal of the family, which may draw our letters.
import '../../src/support/resources.node.ts';
import { buildFromRecipe } from '../../src/families/fromrecipe.ts';
import { assembleSetup } from '../../src/families/harmony-600-650-700/assemble.ts';
import { buildNoScreenSetup, composeNoScreenSetup } from '../../src/families/harmony-300-350/setup.ts';
import { buildTouchDocuments } from '../../src/families/harmony-touch/fromnothing.ts';
import { touchSetupOfDocument } from '../../src/families/harmony-touch/recipemaps.ts';
import {
  buildEarlierTouchDocuments, readEarlierTouchSetupFile, settingsOfEarlierSetupFile, setupOfEarlierSetupFile, type EarlierTouchSetupFile,
} from '../../src/families/harmony-touch/earlierform.ts';
import { ComposeRefusal } from '../../src/families/harmony-touch/compose.ts';
import { chooseByModel } from '../../src/families/registry.ts';
import type { Container } from '../../src/container/gspm.ts';
import type { CatalogueSource } from '../../src/catalogue/catalogue.ts';
import type { TouchCatalogue } from '../../src/families/harmony-touch/setup.ts';
import { readRecipe, unbuiltFields, VERSION_TWO, versionTwoFields, type Recipe } from '../../src/recipe/recipe.ts';
import { composeSetup, composeSetupParts } from '../../src/shared/setup.ts';
import { NotBuiltError } from '../../src/support/contract.ts';
import * as recipe from '../../src/recipe/toolkit.ts';
import { referenceCutTo } from '../references/shared.ts';

type Json = Record<string, unknown>;

const BUILT_AT = '2026-11-15T12:00:00';

/** A document of version 2 for a model, two devices and an activity using both, with the fields given placed. */
function document(model: Json, on: { readonly top?: Json; readonly device?: Json; readonly activity?: Json }): Json {
  return {
    version: 2, model,
    devices: [{ name: 'Television', device: 'Sony/KDL-32W705B', ...on.device }, { name: 'Receiver', device: 'Denon/AVR-1912' }],
    activities: [{
      name: 'Watch TV', type: 'WatchTV',
      devices: [{ device: 'Television', roles: ['Display'] }, { device: 'Receiver', roles: ['Volume'] }],
      ...on.activity,
    }],
    ...on.top,
  };
}

const ONE = { name: 'Harmony One', skin: 54 } as const;
const TOUCH = { name: 'Harmony Touch' } as const;

/**
 * One stated field of each kind, the words that say where it is, and **whether the
 * Harmony Touch's build reads it**, stated here as the expectation rather than read off the table, so the table moving
 * shows as a failure. No compiled family's build reads any of them.
 */
const KINDS: readonly (readonly [string, Parameters<typeof document>[1], string, boolean])[] = [
  // A device's delays and its repeat count have no rows here but the two no build reads: the Harmony One's build writes
  // most of them, so they do not stop the One's build, and who reads each member is told by the model's family, held
  // apart below, `TIMING`.
  ['hold delay', { device: { timing: { holdInterDeviceDelay: 300 } } }, 'the device Television\'s holdInterDeviceDelay', false],
  ['second repeat count', { device: { timing: { minRepeats: 2 } } }, 'the device Television\'s minRepeats', false],
  // A device always on has no row here: the Harmony One's build keeps it on, so it does not stop the One's build, and
  // who reads it is told by the model's family, held apart below, `ALWAYS_ON`.
  // A device's power type and steps, its inputs and its states have no row here: the Harmony One's build composes them
  // over the catalogue's, so none stops the One's build, and who reads them is told by the model's family, held apart
  // below, `STATED_DRIVING`.
  // A device's channel tuning has no row here: the Harmony One's build reads it, into the number sender a channel is sent
  // through, so it does not stop the One's build, and who reads it is told by the model's family, held apart below,
  // `CHANNEL_TUNING`.
  // A device's own screen has no row here: the Harmony One's build reads it, so it does not stop the One's build, and
  // who reads it is told by the model's family, held apart below, `DEVICE_SCREEN`.
  ['command code', { device: { commands: { Netflix: { code: { keycode: 'NEC1:4:0:12' } } } } }, 'the device Television\'s command Netflix\'s code', false],
  // How a command is sent has no row here: the Harmony One's build reads every value of it, so none stops the One's
  // build, and who reads each value is told by the model's family, held apart below, `SENDING`, where the Harmony 350's
  // build is the one each value but the count stops.
  // A command of the definition taken away has no row here: the Harmony One's build leaves it out, so it does not stop
  // the One's build, and who reads it is told by the model's family, held apart below, `TAKEN_AWAY`.
  ['device double press', { device: { keys: [{ key: 'Play', press: 'double', action: { nothing: true } }] } }, 'the device Television\'s Play key, pressed twice', false],
  // Favorites, a screen the Harmony One has and its build opens no activity on yet: the screens it does open one on are
  // read by its build, `harmony-one/oneopeningscreen.test.ts`.
  ['opening screen', { activity: { opensOn: 'Favorites' } }, 'the activity Watch TV\'s opening screen', true],
  // An activity's own icon has no row here: the Harmony One's build draws it, so it does not stop the One's build, and
  // who reads it is told by the model's family, held apart below, `ACTIVITY_ICON`.
  // An activity key stops the Harmony One's build, which has none, and the Touch's: it is read by the build of a model
  // whose family puts an activity on a stated key, the Harmony 600, 650 and 700's, `statedactivitykeys.test.ts`.
  ['activity key', { activity: { activityKey: 0 } }, 'the activity Watch TV\'s activity key', false],
  // A language other than English is read by the Touch's build, which writes it into the Context, and by a compiled
  // family's where it has the language's words, the Harmony One's English and Dutch, `onedutch.test.ts`: French, which
  // no compiled family has words in yet, `touch-language.test.ts`.
  ['language', { top: { language: 'fr' } }, 'the remote\'s language', true],
  ['favourites', { activity: { favourites: true } }, 'the activity Watch TV\'s hold on the favourites', true],
  // An activity's power order has no row here: the Harmony One's build switches the devices on in it, so it does not
  // stop the One's build, and who reads it is told by the model's family, held apart below, `POWER_ORDER`.
  // An activity's commands, pauses and sequences run at its start and end have no row here: the Harmony One's build
  // reads them, so none stops the One's build, and who reads each is told by the model's family, held apart below,
  // `STEPS` and `SEQUENCE_STEP`, and so has a step tuning a channel, `CHANNEL_STEP`.
  // An activity screen entry's label of its own has no row here: the Harmony One's build draws it, so it does not stop
  // the One's build, and who reads it is told by the model's family, held apart below, `SCREEN_LABEL`.
  ['activity double press', { activity: { keys: [{ key: 'Play', press: 'double', action: { nothing: true } }] } }, 'the activity Watch TV\'s Play key, pressed twice', true],
];

/**
 * An activity screen entry's label of its own, held apart from `KINDS` as the settings are, since who reads it is told
 * by the model's family, `Family.buildsActivityScreenLabels`.
 */
const SCREEN_LABEL: Parameters<typeof document>[1] = { activity: { screen: [{ device: 'Television', command: 'Netflix', label: 'Films' }] } };
const SCREEN_LABEL_PART = 'the activity Watch TV\'s screen item 1\'s label';

/**
 * An activity's own icon, held apart from `KINDS` as an entry's label is, since who reads it is told by the model's
 * family, `buildsActivityIcons`.
 */
const ACTIVITY_ICON: Parameters<typeof document>[1] = { activity: { icon: 'television-play' } };
const ACTIVITY_ICON_PART = 'the activity Watch TV\'s icon';

/**
 * The remote's settings, held apart from `KINDS` since who reads them is told by the model's family: a name each
 * family's own judgement says it does not have, which is what reaches the family once the guard is passed.
 */
const SETTINGS: Parameters<typeof document>[1] = { top: { settings: { Brightness: 20 } } };

/**
 * A device's power type, its inputs and its states, each part read by the build of a model whose family
 * composes it, the states with the inputs.
 */
const STATED_DRIVING: Parameters<typeof document>[1] = {
  device: {
    power: { type: 'toggle' },
    inputs: { list: [] },
    states: { Picture: { values: [{ name: 'Aerial' }] } },
  },
};
const STATED_DRIVING_PARTS = [
  'the device Television\'s power type',
  'the device Television\'s inputs',
  'the device Television\'s states',
] as const;

/**
 * An activity's own sequence and a screen entry naming it, held apart from `KINDS` as the settings are, since who reads
 * them is told by the model's family, `Family.buildsSequences`.
 */
const SEQUENCES: Parameters<typeof document>[1] = {
  activity: {
    sequences: [{ name: 'Films', steps: [{ device: 'Television', command: 'Netflix' }] }],
    screen: [{ sequence: 'Films' }],
  },
};
const SEQUENCE_PARTS = ['the activity Watch TV\'s sequences', 'the activity Watch TV\'s screen item 1, the sequence Films'];

/**
 * An activity's extra steps that send a command or pause, at its start and its end, held apart from `KINDS` as the
 * sequences are, since who reads them is told by the model's family, `ActivityStart.steps`: one part each.
 */
const STEPS: Parameters<typeof document>[1] = {
  activity: { start: [{ device: 'Television', command: 'Netflix' }, { pause: 30 }], end: [{ device: 'Receiver', command: 'Mute' }] },
};
const STEP_PARTS = ['the activity Watch TV\'s steps at its start', 'the activity Watch TV\'s steps at its end'];

/**
 * A step running one of the activity's sequences, at its start, held apart as `STEPS` is: a part of its own, which the
 * build of a model whose compiled family builds both steps and sequences reads, and a Touch's, which lays it out as the
 * sequence's commands and pauses.
 */
const SEQUENCE_STEP: Parameters<typeof document>[1] = {
  activity: { sequences: [{ name: 'Films', steps: [{ device: 'Television', command: 'Netflix' }] }], start: [{ sequence: 'Films' }] },
};
const SEQUENCE_STEP_PART = 'the activity Watch TV\'s step 1 at its start, running the sequence Films';

/**
 * A device's channel tuning and a step tuning a channel, held apart as `STEPS` is, since who reads them is told by the
 * model's family, `buildsChannelTuning` and `buildsChannelSteps`: a part each.
 */
const CHANNEL_TUNING: Parameters<typeof document>[1] = { device: { channelTuning: { fixedDigits: 2 } } };
const CHANNEL_TUNING_PART = 'the device Television\'s channel tuning';
const CHANNEL_STEP: Parameters<typeof document>[1] = { activity: { start: [{ device: 'Television', channel: '07' }] } };
const CHANNEL_STEP_PART = 'the activity Watch TV\'s step 1 at its start, tuning the channel 07 through Television';

/**
 * Every value of how one command is sent, `RecipeSending`, held apart from `KINDS` as the settings are, since who reads
 * each value is told by the model's family, `Family.buildsSending`: one part per value, each named. **On two commands**,
 * the hold on Mute and the other four on VolumeUp, since a hold excludes a held key's wait and pace and the reader
 * refuses a command stating both, `tunedApart`.
 */
const tunedApart = (values: Readonly<Record<string, number>>): Parameters<typeof document>[1] => {
  const { holdMs, ...rest } = values;
  return {
    device: {
      commands: {
        ...(Object.keys(rest).length === 0 ? {} : { VolumeUp: { sending: rest } }),
        ...(holdMs === undefined ? {} : { Mute: { sending: { holdMs } } }),
      },
    },
  };
};
const SENDING = tunedApart({ copies: 2, holdMs: 400, heldDelayMs: 300, heldPaceMs: 110, leadInMs: 40 });
const SENDING_PARTS = [
  ...['copies', 'heldDelayMs', 'heldPaceMs', 'leadInMs'].map((value) => `the device Television's command VolumeUp's ${value}`),
  'the device Television\'s command Mute\'s holdMs',
];
const H650 = { name: 'Harmony 650', skin: 72 } as const;
const H350 = { name: 'Harmony 350', skin: 104 } as const;
const H300 = { name: 'Harmony 300', skin: 79 } as const;
const H600 = { name: 'Harmony 600 EMEA', skin: 73 } as const;
const H665 = { name: 'Harmony 665', skin: 75 } as const;
const H700 = { name: 'Harmony 700', skin: 66 } as const;
const H885 = { name: 'Harmony 885', skin: 17 } as const;

/**
 * A device's input sent every time, held apart from `KINDS` as the settings are, since who reads it is told by the
 * model's family, `buildsAlwaysSentInput`.
 */
const ALWAYS_SEND: Parameters<typeof document>[1] = { device: { alwaysSendInput: true } };
const ALWAYS_SEND_PART = 'the device Television\'s input sent every time';

/**
 * A command of the device's definition taken away, held apart from `KINDS` as the settings are, since who reads it is
 * told by the model's family, `buildsRemovedCommands`.
 */
const TAKEN_AWAY: Parameters<typeof document>[1] = { device: { commands: { Netflix: { removed: true } } } };
const TAKEN_AWAY_PART = 'the device Television\'s command Netflix, taken away';

/**
 * A device always on, held apart from `KINDS` as the settings are, since who reads it is told by the model's family,
 * `buildsAlwaysOn`, beside the Touch's, which reads it as a document family's.
 */
const ALWAYS_ON: Parameters<typeof document>[1] = { device: { power: { alwaysOn: true } } };
const ALWAYS_ON_PART = 'the device Television\'s power';

/**
 * An activity's power order, held apart from `KINDS` as the settings are, since who reads it is told by the model's
 * family, `buildsPowerOrder`, beside the Touch's, which reads it as a document family's.
 */
const POWER_ORDER: Parameters<typeof document>[1] = { activity: { powerOrder: ['Receiver', 'Television'] } };
const POWER_ORDER_PART = 'the activity Watch TV\'s power order';

/**
 * Every member of a device's timing, held apart from `KINDS` as the settings are, since who reads each member is told by
 * the model's family, `Family.buildsTiming`, and by the five a Touch's documents carry.
 */
const TIMING: Parameters<typeof document>[1] = {
  device: {
    timing: {
      interKeyDelay: 300,
      interDeviceDelay: 500,
      holdInterDeviceDelay: 300,
      powerOnDelay: 2000,
      inputDelay: 1000,
      connectedAppPowerOnDelay: 100,
      pressMinRepeats: 2,
      minRepeats: 2,
      isInterKeyDelayOptimized: false,
    },
  },
};

/**
 * A device's own screen, held apart from `KINDS` as the settings are, since who reads it is told by the model's family,
 * `Family.buildsDeviceScreens`: the screen as a whole, and an entry sending another device's command, a part of its
 * own, which only the Touch's build reads.
 */
const DEVICE_SCREEN: Parameters<typeof document>[1] = {
  device: { screen: [{ device: 'Television', command: 'Netflix' }, { device: 'Receiver', command: 'Mute' }] },
};
const DEVICE_SCREEN_PART = 'the device Television\'s screen';
const OTHER_DEVICE_PART = 'the device Television\'s screen item 2, Receiver\'s Mute';

/**
 * A subscreen of a device's, held apart from `KINDS` as the device's screen is, since who reads it is told by the model's
 * family, `Family.buildsSubscreens`: the subscreens as a whole, and the entry opening one, a part of its own.
 */
const SUBSCREENS: Parameters<typeof document>[1] = {
  device: {
    screen: [{ device: 'Television', command: 'Netflix' }, { subscreen: 'Apps' }],
    subscreens: [{ name: 'Apps', screen: [{ device: 'Television', command: 'YouTube' }] }],
  },
};
const SUBSCREEN_OPENER_PART = 'the device Television\'s screen item 2, opening the subscreen Apps';
const SUBSCREENS_PART = 'the device Television\'s subscreens';

/**
 * A part that waits on nothing, where a device's definition came from: it changes no byte a remote receives, so no
 * build reads it and none refuses it, as with the highest ids given.
 */
const DEFINITION_WITH_A_SOURCE = {
  device: {
    definition: {
      record: { codeset: 'Sony/KDL' },
      commands: [],
      source: 'archive',
    },
  },
} as const;

/**
 * The two fields every build reads, each with the words that say where it is: the
 * builds take a switched off activity out before any family sees the document, and a mark changes nothing built.
 */
const EVERY_BUILD_READS: readonly (readonly [string, Parameters<typeof document>[1], string])[] = [
  ['switched off', { activity: { enabled: false } }, 'the activity Watch TV\'s switch'],
  ['attention mark', { activity: { attention: [{ happened: 'marked', message: 'the receiver is new' }] } }, 'the activity Watch TV\'s attention mark'],
];

/** That a call stops as not built, with the contract given. */
function stopsAsNotBuilt(call: () => unknown, contract: string, label: string): void {
  assert.throws(call, (error: unknown) => {
    assert.ok(error instanceof NotBuiltError, `${label}: ${String(error)}`);
    assert.equal(error.contract, contract, label);
    return true;
  }, label);
}

/** That a call goes past the guard: it builds, or it stops on something that is not a function not built. */
function passesTheGuard(call: () => unknown, label: string): void {
  try {
    call();
  } catch (error) {
    assert.ok(!(error instanceof NotBuiltError), `${label}: ${String(error)}`);
  }
}

test('the table says per part which kind of family reads it: the Harmony Touch\'s build reads what its documents are made from, a compiled family\'s none', () => {
  for (const [kind, on, where, touchReads] of KINDS) {
    const stated = versionTwoFields(readRecipe(document(TOUCH, on)));
    // The sample with a sequence states the activity's sequences too, read by the Touch; the part named is the step.
    const part = stated.find((one) => one.where === where);
    assert.ok(part !== undefined, `${kind}: ${JSON.stringify(stated)}`);
    assert.deepEqual(part.readBy, touchReads ? ['document'] : [], kind);
    // `unbuiltFields` by kind, and by the document's own model.
    assert.equal(unbuiltFields(readRecipe(document(TOUCH, on)), 'document').some((one) => one.where === where), !touchReads, `${kind} on the Touch`);
    assert.equal(unbuiltFields(readRecipe(document(TOUCH, on))).some((one) => one.where === where), !touchReads, `${kind} on the Touch, by its model`);
    assert.equal(unbuiltFields(readRecipe(document(ONE, on)), 'compiled').some((one) => one.where === where), true, `${kind} on the One`);
    assert.equal(unbuiltFields(readRecipe(document(ONE, on))).some((one) => one.where === where), true, `${kind} on the One, by its model`);
  }
  // The two every build reads: both kinds named, and listed by neither as unbuilt.
  for (const [kind, on, where] of EVERY_BUILD_READS) {
    for (const model of [ONE, TOUCH]) {
      const read = readRecipe(document(model, on));
      assert.deepEqual(versionTwoFields(read).map((one) => [one.where, one.readBy]), [[where, ['compiled', 'document']]], `${kind} on the ${model.name}`);
      assert.deepEqual(unbuiltFields(read), [], `${kind} on the ${model.name}`);
    }
  }
  // Every field of the table reaches one sample here, so a field added to the table without a sample fails. The rows
  // waiting on nothing, the highest ids given and a definition's source, are held by the control below instead; the
  // document's id waits on nothing too, a case of `touch-read-fields.test.ts`; and so do a definition's release and the
  // library entry a device was copied from, which no build reads, `library.test.ts`. A favourite channel's name is read
  // by the build of a model whose family builds favourite channels, `touch-document-favourites.test.ts`.
  const samples = [
    ...KINDS,
    ...EVERY_BUILD_READS,
    ['settings', SETTINGS] as const,
    ['sequences', SEQUENCES] as const,
    ['sending', SENDING] as const,
    ['timing', TIMING] as const,
    ['steps', STEPS] as const,
    ['channel tuning', CHANNEL_TUNING] as const,
    ['device screen', DEVICE_SCREEN] as const,
    ['subscreens', SUBSCREENS] as const,
    ['screen label', SCREEN_LABEL] as const,
    ['activity icon', ACTIVITY_ICON] as const,
    // A button in a colour of its own, an activity's row: read by the Harmony One's build, `onebuttoncolours.test.ts`.
    ['button colour', { activity: { colour: '#7a2e8a' } }] as const,
    ['favourite channel name', { top: { favourites: [{ device: 'Television', channels: [{ channel: '7', name: 'News' }] }] } }] as const,
    ['power type, inputs and states', STATED_DRIVING] as const,
    ['input sent every time', ALWAYS_SEND] as const,
    ['command taken away', TAKEN_AWAY] as const,
    ['power order', POWER_ORDER] as const,
    ['always on', ALWAYS_ON] as const,
  ];
  const sampled = new Set(samples.flatMap(([, on]) => versionTwoFields(readRecipe(document(TOUCH, on))).map((one) => one.field)));
  const waitingOnNothing = (row: typeof VERSION_TWO[number]): boolean =>
    row.inert === true;
  const waiting = VERSION_TWO.filter((one) => !waitingOnNothing(one));
  const onNothing = VERSION_TWO
    .filter(waitingOnNothing)
    .map((one) => one.member);
  assert.deepEqual([...new Set(waiting.map((one) => one.member))].sort(), [...sampled].sort());
  assert.deepEqual(onNothing, [
    'highestIds',
    'id',
    'definition',
    'definition',
    'copiedFrom',
  ]);
  for (const model of [ONE, TOUCH]) {
    const read = readRecipe(document(model, DEFINITION_WITH_A_SOURCE));
    const parts = versionTwoFields(read).map((one) => [one.where, one.readBy]);
    const source = 'the device Television\'s definition\'s source';

    assert.deepEqual(parts, [[source, []]], model.name);
    assert.deepEqual(unbuiltFields(read), [], model.name);
  }
  // No other part of the table names a compiled family as its reader: none of their builds reads any other field of
  // version 2 yet, the settings, the sequences and the sending values a family builds being held below. Each sample's
  // own part, since the sample of a start step running a sequence states the sequence too.
  const all = KINDS.flatMap(([, on, where]) => versionTwoFields(readRecipe(document(ONE, on))).filter((one) => one.where === where));
  assert.equal(all.length, KINDS.length);
  assert.deepEqual(all.filter((one) => one.readBy.includes('compiled')), []);
});

test('an activity screen entry\'s label of its own is read by the Touch\'s build and by the build of a model whose family draws it, and stops the build of one whose family builds none', () => {
  for (const [model, readBy] of [[ONE, ['compiled', 'document']], [H650, ['compiled', 'document']], [TOUCH, ['document']]] as const) {
    const read = readRecipe(document(model, SCREEN_LABEL));
    const part = versionTwoFields(read).filter((one) => one.where === SCREEN_LABEL_PART);
    assert.deepEqual(part.map((one) => one.readBy), [readBy], model.name);
    assert.deepEqual(unbuiltFields(read), [], model.name);
    passesTheGuard(() => buildFromRecipe(document(model, SCREEN_LABEL), { builtAt: BUILT_AT }), `a screen label on the ${model.name}`);
    const listed = recipe.check(recipe.open(document(model, SCREEN_LABEL))).filter((one) => one.message.includes(SCREEN_LABEL_PART));
    assert.deepEqual(listed, [], model.name);
  }
  // The control: the Harmony 350's family draws no screen, so its build is stopped on the label and its check lists it.
  const read = readRecipe(document(H350, SCREEN_LABEL));
  assert.deepEqual(unbuiltFields(read).map((one) => [one.where, one.readBy]), [[SCREEN_LABEL_PART, ['document']]]);
  stopsAsNotBuilt(() => buildFromRecipe(document(H350, SCREEN_LABEL), { builtAt: BUILT_AT }), `buildFromRecipe for ${SCREEN_LABEL_PART}`, 'a screen label on the 350');
  const listed = recipe.check(recipe.open(document(H350, SCREEN_LABEL)))
    .filter((one) => one.message === `the document states ${SCREEN_LABEL_PART}, which the Harmony 350's build does not read yet`);
  assert.deepEqual(listed.map((one) => one.severity), ['error']);
});

test('an activity\'s own icon is read by the build of a model whose family draws it, the Harmony One\'s and the Touch\'s, read as nothing by that of a model with no place for one, the 650\'s, 300\'s and 350\'s, and stops the build of one whose screen no page answers for, the 600\'s', () => {
  for (const [model, readBy] of [[ONE, ['compiled']], [TOUCH, ['document']]] as const) {
    const read = readRecipe(document(model, ACTIVITY_ICON));
    const part = versionTwoFields(read).filter((one) => one.where === ACTIVITY_ICON_PART);
    assert.deepEqual(part.map((one) => one.readBy), [readBy], model.name);
    assert.deepEqual(unbuiltFields(read), [], model.name);
    passesTheGuard(() => buildFromRecipe(document(model, ACTIVITY_ICON), { builtAt: BUILT_AT }), `an activity's icon on the ${model.name}`);
    const listed = recipe.check(recipe.open(document(model, ACTIVITY_ICON))).filter((one) => one.message.includes(ACTIVITY_ICON_PART));
    assert.deepEqual(listed, [], model.name);
  }
  // The Harmony 650 draws no activity icon and the 300 and 350 have no screen, by the reference: their builds read the
  // field by drawing nothing, so a document stays valid across models, and the check says so once, as a note.
  for (const model of [H650, H300, H350]) {
    const read = readRecipe(document(model, ACTIVITY_ICON));
    const part = versionTwoFields(read).filter((one) => one.where === ACTIVITY_ICON_PART);
    assert.deepEqual(part.map((one) => one.readBy), [['compiled']], model.name);
    assert.deepEqual(unbuiltFields(read), [], model.name);
    passesTheGuard(() => buildFromRecipe(document(model, ACTIVITY_ICON), { builtAt: BUILT_AT }), `an activity's icon on the ${model.name}`);
    const notes = recipe.check(recipe.open(document(model, ACTIVITY_ICON))).filter((one) => one.message.includes('activity icon'));
    assert.deepEqual(notes.map((one) => [one.severity, one.code, one.place.kind, one.message]), [
      ['note', 'not-on-this-model', 'activity', `a ${model.name} shows no activity icon, so its build leaves out the icon the document states`],
    ], model.name);
  }
  // The control: the Harmony 600's screen is not answered for by any page, so its build stops on the icon as not built
  // and its check lists it, with no note.
  const read = readRecipe(document(H600, ACTIVITY_ICON));
  assert.deepEqual(unbuiltFields(read).map((one) => [one.where, one.readBy]), [[ACTIVITY_ICON_PART, []]]);
  stopsAsNotBuilt(() => buildFromRecipe(document(H600, ACTIVITY_ICON), { builtAt: BUILT_AT }), `buildFromRecipe for ${ACTIVITY_ICON_PART}`, 'an activity\'s icon on the 600');
  const listed = recipe.check(recipe.open(document(H600, ACTIVITY_ICON)));
  assert.deepEqual(
    listed.filter((one) => one.message.includes('icon')).map((one) => [one.severity, one.message]),
    [['error', `the document states ${ACTIVITY_ICON_PART}, which the Harmony 600 EMEA's build does not read yet`]],
  );
});

/**
 * Our record left out of both builds, since the record holds the document and so differs whenever the document does:
 * what is compared is everything the remote is given for the setup.
 */
test('a Harmony 650\'s and a Harmony 350\'s test setup with an activity\'s own icon stated build byte for byte as without it, our record left out', slow(), () => {
  const references = new URL('../references/', import.meta.url);
  const recorded = JSON.parse(readFileSync(new URL('references.json', references), 'utf8')) as { name: string; builtAt: string }[];
  for (const name of ['h650-test', 'h350-test']) {
    // The Harmony 650's setup is cut to its first activity, the one given the icon, and the devices that uses: a field
    // the build does not read moves nothing whatever else the document holds.
    const whole = JSON.parse(readFileSync(new URL(`${name}.json`, references), 'utf8')) as Recipe;
    const cut = name === 'h650-test' ? referenceCutTo(whole, [whole.activities[0]!.name]) : whole;
    const raw: Json = { ...cut as unknown as Json, version: 2 };
    const activities = raw['activities'] as Json[];
    const withIcon = { ...raw, activities: activities.map((one, k) => (k === 0 ? { ...one, icon: 'television-play' } : one)) };
    const builtAt = recorded.find((one) => one.name === name)!.builtAt;
    const bytes = (json: Json) => {
      const built = buildFromRecipe(recipe.open(json as unknown as Recipe), { builtAt, record: false });
      assert.equal(built.kind, 'configuration', name);
      return (built as { bytes: Uint8Array }).bytes;
    };
    // Compared as a whole and never printed: a configuration is tens of kilobytes.
    assert.ok(sameBytes(bytes(withIcon), bytes(raw)), `${name}: the build with the icon differs from the one without`);
  }
});

test('a device\'s power type, its inputs and its states are read by the build of a model whose family composes them over the catalogue\'s, the states by the Touch\'s too, and the rest stop the Touch\'s build and the build of one whose family composes none', () => {
  const parts = (model: { readonly name: string; readonly skin?: number }) => versionTwoFields(readRecipe(document(model, STATED_DRIVING)))
    .map((one) => [one.where, one.readBy]);
  for (const model of [ONE, H650]) {
    assert.deepEqual(parts(model), STATED_DRIVING_PARTS.map((where) => [where, ['compiled']]), model.name);
    assert.deepEqual(unbuiltFields(readRecipe(document(model, STATED_DRIVING))), [], model.name);
    passesTheGuard(() => buildFromRecipe(document(model, STATED_DRIVING), { builtAt: BUILT_AT }), `power and inputs on the ${model.name}`);
    const listed = recipe.check(recipe.open(document(model, STATED_DRIVING))).filter((one) => one.code === 'not-built');
    assert.deepEqual(listed, [], model.name);
  }
  // The control: the Harmony 350's family composes none, so its build is stopped on the first, the power type, and its
  // check lists all three. The Touch's build writes a stated state into the device's record, and takes
  // its power and inputs from the catalogue, so it is stopped on the power type and its check lists the two.
  const readByTouch = new Set<string>([STATED_DRIVING_PARTS[2]]);
  for (const [model, reads] of [[H350, new Set<string>()], [TOUCH, readByTouch]] as const) {
    assert.deepEqual(parts(model), STATED_DRIVING_PARTS.map((where) => [where, reads.has(where) ? ['document'] : []]), model.name);
    stopsAsNotBuilt(() => buildFromRecipe(document(model, STATED_DRIVING), { builtAt: BUILT_AT }), `buildFromRecipe for ${STATED_DRIVING_PARTS[0]}`, `power and inputs on the ${model.name}`);
    const listed = recipe.check(recipe.open(document(model, STATED_DRIVING))).filter((one) => one.code === 'not-built');
    const unread = STATED_DRIVING_PARTS.filter((where) => !reads.has(where));
    assert.deepEqual(listed.map((one) => one.message), unread.map((where) => `the document states ${where}, which the ${model.name}'s build does not read yet`), model.name);
  }
});

test('a command of the definition taken away is read by the build of a model whose family leaves it out, the Harmony One\'s and 650\'s, and stops the 350\'s and the Touch\'s', () => {
  for (const [model, readBy] of [[ONE, ['compiled']], [H650, ['compiled']]] as const) {
    const read = readRecipe(document(model, TAKEN_AWAY));
    const part = versionTwoFields(read).filter((one) => one.where === TAKEN_AWAY_PART);
    assert.deepEqual(part.map((one) => one.readBy), [readBy], model.name);
    assert.deepEqual(unbuiltFields(read), [], model.name);
    passesTheGuard(() => buildFromRecipe(document(model, TAKEN_AWAY), { builtAt: BUILT_AT }), `a command taken away on the ${model.name}`);
    const listed = recipe.check(recipe.open(document(model, TAKEN_AWAY))).filter((one) => one.code === 'not-built');
    assert.deepEqual(listed, [], model.name);
  }
  // The Harmony 350's family composes its devices its own way and the Touch's build writes every command of the
  // definition, so both stop, and their checks list the part.
  for (const model of [H350, TOUCH]) {
    const read = readRecipe(document(model, TAKEN_AWAY));
    assert.deepEqual(unbuiltFields(read).map((one) => [one.where, one.readBy]), [[TAKEN_AWAY_PART, []]], model.name);
    stopsAsNotBuilt(
      () => buildFromRecipe(document(model, TAKEN_AWAY), { builtAt: BUILT_AT }),
      `buildFromRecipe for ${TAKEN_AWAY_PART}`,
      model.name,
    );
    const listed = recipe.check(recipe.open(document(model, TAKEN_AWAY)))
      .filter((one) => one.message === `the document states ${TAKEN_AWAY_PART}, which the ${model.name}'s build does not read yet`);
    assert.deepEqual(listed.map((one) => one.severity), ['error'], model.name);
  }
});

test('an activity\'s power order is read by the Touch\'s build and by the build of a model whose family switches the devices on in it, the Harmony One\'s and 650\'s, and stops the 350\'s', () => {
  for (const [model, readBy] of [[ONE, ['compiled', 'document']], [H650, ['compiled', 'document']], [TOUCH, ['document']]] as const) {
    const read = readRecipe(document(model, POWER_ORDER));
    const part = versionTwoFields(read).filter((one) => one.where === POWER_ORDER_PART);
    assert.deepEqual(part.map((one) => one.readBy), [readBy], model.name);
    assert.deepEqual(unbuiltFields(read), [], model.name);
    passesTheGuard(() => buildFromRecipe(document(model, POWER_ORDER), { builtAt: BUILT_AT }), `a power order on the ${model.name}`);
    const listed = recipe.check(recipe.open(document(model, POWER_ORDER))).filter((one) => one.code === 'not-built');
    assert.deepEqual(listed, [], model.name);
  }
  // The Harmony 350's family switches an activity's devices in the order the document lists its devices, and reads no
  // order of the activity's own, so its build stops and its check lists the part.
  const read = readRecipe(document(H350, POWER_ORDER));
  assert.deepEqual(unbuiltFields(read).map((one) => [one.where, one.readBy]), [[POWER_ORDER_PART, ['document']]]);
  stopsAsNotBuilt(() => buildFromRecipe(document(H350, POWER_ORDER), { builtAt: BUILT_AT }), `buildFromRecipe for ${POWER_ORDER_PART}`, H350.name);
  const listed = recipe.check(recipe.open(document(H350, POWER_ORDER)))
    .filter((one) => one.message === `the document states ${POWER_ORDER_PART}, which the Harmony 350's build does not read yet`);
  assert.deepEqual(listed.map((one) => one.severity), ['error']);
});

test('a device always on is read by the Touch\'s build and by the build of a model whose family keeps it on, the Harmony One\'s and 650\'s, and stops the 350\'s', () => {
  for (const [model, readBy] of [[ONE, ['compiled', 'document']], [H650, ['compiled', 'document']], [TOUCH, ['document']]] as const) {
    const read = readRecipe(document(model, ALWAYS_ON));
    const part = versionTwoFields(read).filter((one) => one.where === ALWAYS_ON_PART);
    assert.deepEqual(part.map((one) => one.readBy), [readBy], model.name);
    assert.deepEqual(unbuiltFields(read), [], model.name);
    passesTheGuard(() => buildFromRecipe(document(model, ALWAYS_ON), { builtAt: BUILT_AT }), `a device always on on the ${model.name}`);
    const listed = recipe.check(recipe.open(document(model, ALWAYS_ON))).filter((one) => one.code === 'not-built');
    assert.deepEqual(listed, [], model.name);
  }
  // The Harmony 350's family keeps no device on, so its build stops and its check lists the part.
  const read = readRecipe(document(H350, ALWAYS_ON));
  assert.deepEqual(unbuiltFields(read).map((one) => [one.where, one.readBy]), [[ALWAYS_ON_PART, ['document']]]);
  stopsAsNotBuilt(() => buildFromRecipe(document(H350, ALWAYS_ON), { builtAt: BUILT_AT }), `buildFromRecipe for ${ALWAYS_ON_PART}`, H350.name);
  const listed = recipe.check(recipe.open(document(H350, ALWAYS_ON)))
    .filter((one) => one.message === `the document states ${ALWAYS_ON_PART}, which the Harmony 350's build does not read yet`);
  assert.deepEqual(listed.map((one) => one.severity), ['error']);
});

test('a device\'s input sent every time is read by the build of a model whose family builds it, the Harmony One\'s, 650\'s, 350\'s and Touch\'s, and stops the build of one whose family builds nothing from a document', () => {
  for (const [model, readBy] of [[ONE, ['compiled']], [H650, ['compiled']], [H350, ['compiled']], [TOUCH, ['document']]] as const) {
    const read = readRecipe(document(model, ALWAYS_SEND));
    const part = versionTwoFields(read).filter((one) => one.where === ALWAYS_SEND_PART);
    assert.deepEqual(part.map((one) => one.readBy), [readBy], model.name);
    assert.deepEqual(unbuiltFields(read), [], model.name);
    passesTheGuard(() => buildFromRecipe(document(model, ALWAYS_SEND), { builtAt: BUILT_AT }), `an input sent every time on the ${model.name}`);
    const listed = recipe.check(recipe.open(document(model, ALWAYS_SEND))).filter((one) => one.message.includes(ALWAYS_SEND_PART));
    assert.deepEqual(listed, [], model.name);
  }
  // Stated false it is what every build does already, so no build has anything to read in it.
  assert.deepEqual(versionTwoFields(readRecipe(document(ONE, { device: { alwaysSendInput: false } }))), []);
  // The control: the Harmony 885's family builds nothing from a document yet, so its check lists the field.
  const read = readRecipe(document(H885, ALWAYS_SEND));
  assert.deepEqual(unbuiltFields(read).map((one) => [one.where, one.readBy]), [[ALWAYS_SEND_PART, []]]);
  const listed = recipe.check(recipe.open(document(H885, ALWAYS_SEND)))
    .filter((one) => one.message === `the document states ${ALWAYS_SEND_PART}, which the Harmony 885's build does not read yet`);
  assert.deepEqual(listed.map((one) => one.severity), ['error']);
});

test('the remote\'s settings are read by the build of a model whose family states them, and stop the build of one whose family states none', () => {
  const where = 'the remote\'s settings';
  for (const [model, kind] of [[ONE, 'compiled'], [H650, 'compiled'], [TOUCH, 'document']] as const) {
    const read = readRecipe(document(model, SETTINGS));
    assert.deepEqual(versionTwoFields(read).map((one) => [one.where, one.readBy]), [[where, [kind]]], model.name);
    assert.deepEqual(unbuiltFields(read), [], model.name);
    passesTheGuard(() => buildFromRecipe(document(model, SETTINGS), { builtAt: BUILT_AT }), `settings on the ${model.name}`);
    const listed = recipe.check(recipe.open(document(model, SETTINGS))).filter((one) => one.message.includes(where));
    assert.deepEqual(listed, [], model.name);
  }
  // The control: the Harmony 350's family states none, so its build is stopped and its check lists the field.
  const read = readRecipe(document(H350, SETTINGS));
  assert.deepEqual(versionTwoFields(read).map((one) => [one.where, one.readBy]), [[where, []]]);
  assert.deepEqual(unbuiltFields(read).map((one) => one.where), [where]);
  stopsAsNotBuilt(() => buildFromRecipe(document(H350, SETTINGS), { builtAt: BUILT_AT }), `buildFromRecipe for ${where}`, 'settings on the 350');
  const listed = recipe.check(recipe.open(document(H350, SETTINGS)))
    .filter((one) => one.message === `the document states ${where}, which the Harmony 350's build does not read yet`);
  assert.deepEqual(listed.map((one) => one.severity), ['error']);
});

test('an activity\'s own sequences and a screen entry naming one are read by the Touch\'s build and by the build of a model whose family builds them, and stop the build of one whose family builds none', () => {
  for (const [model, readBy] of [[ONE, ['compiled', 'document']], [H650, ['compiled', 'document']], [TOUCH, ['document']]] as const) {
    const read = readRecipe(document(model, SEQUENCES));
    assert.deepEqual(versionTwoFields(read).map((one) => [one.where, one.readBy]), SEQUENCE_PARTS.map((where) => [where, readBy]), model.name);
    assert.deepEqual(unbuiltFields(read), [], model.name);
    // Past the guard each family meets its own refusals: here no device carries a definition and no archive is given.
    passesTheGuard(() => buildFromRecipe(document(model, SEQUENCES), { builtAt: BUILT_AT }), `sequences on the ${model.name}`);
    const listed = recipe.check(recipe.open(document(model, SEQUENCES))).filter((one) => SEQUENCE_PARTS.some((where) => one.message.includes(where)));
    assert.deepEqual(listed, [], model.name);
  }
  // The control: the Harmony 350's family builds none, so its build is stopped on the first and its check lists both.
  const read = readRecipe(document(H350, SEQUENCES));
  assert.deepEqual(versionTwoFields(read).map((one) => [one.where, one.readBy]), SEQUENCE_PARTS.map((where) => [where, ['document']]));
  assert.deepEqual(unbuiltFields(read).map((one) => one.where), SEQUENCE_PARTS);
  stopsAsNotBuilt(() => buildFromRecipe(document(H350, SEQUENCES), { builtAt: BUILT_AT }), `buildFromRecipe for ${SEQUENCE_PARTS[0]}`, 'sequences on the 350');
  const listed = recipe.check(recipe.open(document(H350, SEQUENCES)))
    .filter((one) => SEQUENCE_PARTS.some((where) => one.message === `the document states ${where}, which the Harmony 350's build does not read yet`));
  assert.deepEqual(listed.map((one) => one.severity), ['error', 'error']);
});

test('an activity\'s extra commands and pauses at its start and end are read by the Touch\'s build and by the build of a model whose family builds them, and stop the build of one whose family builds none', () => {
  for (const [model, readBy] of [[ONE, ['compiled', 'document']], [H650, ['compiled', 'document']], [TOUCH, ['document']]] as const) {
    const read = readRecipe(document(model, STEPS));
    assert.deepEqual(versionTwoFields(read).map((one) => [one.where, one.readBy]), STEP_PARTS.map((where) => [where, readBy]), model.name);
    assert.deepEqual(unbuiltFields(read), [], model.name);
    // Past the guard each family meets its own refusals: here no device carries a definition and no archive is given.
    passesTheGuard(() => buildFromRecipe(document(model, STEPS), { builtAt: BUILT_AT }), `steps on the ${model.name}`);
    const listed = recipe.check(recipe.open(document(model, STEPS))).filter((one) => STEP_PARTS.some((where) => one.message.includes(where)));
    assert.deepEqual(listed, [], model.name);
  }
  // The control: the Harmony 350's family builds none, so its build is stopped on the first and its check lists both.
  for (const model of [H350]) {
    const read = readRecipe(document(model, STEPS));
    assert.deepEqual(versionTwoFields(read).map((one) => [one.where, one.readBy]), STEP_PARTS.map((where) => [where, ['document']]), model.name);
    assert.deepEqual(unbuiltFields(read).map((one) => one.where), STEP_PARTS, model.name);
    stopsAsNotBuilt(() => buildFromRecipe(document(model, STEPS), { builtAt: BUILT_AT }), `buildFromRecipe for ${STEP_PARTS[0]}`, `steps on the ${model.name}`);
    const listed = recipe.check(recipe.open(document(model, STEPS)))
      .filter((one) => STEP_PARTS.some((where) => one.message === `the document states ${where}, which the ${model.name}'s build does not read yet`));
    assert.deepEqual(listed.map((one) => one.severity), ['error', 'error'], model.name);
  }
});

test('a device\'s channel tuning and an activity\'s step tuning a channel are read by the Touch\'s build and by the build of a model whose family sends a channel through a number sender, and stop the 350\'s', () => {
  for (const [on, where] of [[CHANNEL_TUNING, CHANNEL_TUNING_PART], [CHANNEL_STEP, CHANNEL_STEP_PART]] as const) {
    for (const model of [ONE, H600, H650, H665, H700, TOUCH]) {
      const read = readRecipe(document(model, on));
      // A Touch's are read by the document families' build, the only kind that builds for it.
      const readBy = model === TOUCH ? ['document'] : ['compiled', 'document'];
      assert.deepEqual(versionTwoFields(read).filter((one) => one.where === where).map((one) => one.readBy), [readBy], model.name);
      assert.deepEqual(unbuiltFields(read), [], model.name);
      passesTheGuard(() => buildFromRecipe(document(model, on), { builtAt: BUILT_AT }), `${where} on the ${model.name}`);
      const listed = recipe.check(recipe.open(document(model, on))).filter((one) => one.code === 'not-built');
      assert.deepEqual(listed, [], model.name);
    }
    // The control: the Harmony 350's family tunes a channel through its favourite keys alone, so its build stops on the
    // part and its check lists it.
    const read = readRecipe(document(H350, on));
    assert.deepEqual(unbuiltFields(read).map((one) => [one.where, one.readBy]), [[where, ['document']]], where);
    stopsAsNotBuilt(() => buildFromRecipe(document(H350, on), { builtAt: BUILT_AT }), `buildFromRecipe for ${where}`, H350.name);
    const listed = recipe.check(recipe.open(document(H350, on)))
      .filter((one) => one.message === `the document states ${where}, which the Harmony 350's build does not read yet`);
    assert.deepEqual(listed.map((one) => one.severity), ['error'], where);
  }
});

test('an activity\'s extra step running one of its sequences is read by the build of a model whose compiled family builds steps and sequences and by the Touch\'s, and stops the 350\'s', () => {
  const SEQUENCE_PART = 'the activity Watch TV\'s sequences';
  for (const model of [ONE, H600, H650, H665, H700, TOUCH]) {
    const read = readRecipe(document(model, SEQUENCE_STEP));
    // A Touch's sequences and its steps are read by the document families' build, the only kind that builds for it.
    const readBy = model === TOUCH ? ['document'] : ['compiled', 'document'];
    assert.deepEqual(versionTwoFields(read).map((one) => [one.where, one.readBy]), [
      [SEQUENCE_STEP_PART, readBy],
      [SEQUENCE_PART, readBy],
    ], model.name);
    assert.deepEqual(unbuiltFields(read), [], model.name);
    passesTheGuard(() => buildFromRecipe(document(model, SEQUENCE_STEP), { builtAt: BUILT_AT }), `a sequence step on the ${model.name}`);
    const listed = recipe.check(recipe.open(document(model, SEQUENCE_STEP))).filter((one) => one.message.includes(SEQUENCE_STEP_PART));
    assert.deepEqual(listed, [], model.name);
  }
  // The control: the 350's family builds no step at all and no sequence, so its build stops on the step and its check
  // lists both.
  const read = readRecipe(document(H350, SEQUENCE_STEP));
  assert.deepEqual(versionTwoFields(read).map((one) => [one.where, one.readBy]), [
    [SEQUENCE_STEP_PART, ['document']],
    [SEQUENCE_PART, ['document']],
  ]);
  assert.deepEqual(unbuiltFields(read).map((one) => one.where), [SEQUENCE_STEP_PART, SEQUENCE_PART]);
  stopsAsNotBuilt(() => buildFromRecipe(document(H350, SEQUENCE_STEP), { builtAt: BUILT_AT }), `buildFromRecipe for ${SEQUENCE_STEP_PART}`, 'a sequence step on the Harmony 350');
  const listed = recipe.check(recipe.open(document(H350, SEQUENCE_STEP)))
    .filter((one) => one.message === `the document states ${SEQUENCE_STEP_PART}, which the Harmony 350's build does not read yet`);
  assert.deepEqual(listed.map((one) => one.severity), ['error']);
});

test('a device\'s own screen is read by the Touch\'s build and by the build of a model whose family builds it, an entry of another device\'s command by the Touch\'s alone, and the screen stops the build of one whose family builds none', () => {
  // The screen of the device's own commands alone: read by the One's and the 650's builds and by the Touch's.
  const own = { device: { screen: [{ device: 'Television', command: 'Netflix' }] } };
  for (const [model, readBy] of [[ONE, ['compiled', 'document']], [H650, ['compiled', 'document']], [TOUCH, ['document']]] as const) {
    const read = readRecipe(document(model, own));
    assert.deepEqual(versionTwoFields(read).map((one) => [one.where, one.readBy]), [[DEVICE_SCREEN_PART, readBy]], model.name);
    assert.deepEqual(unbuiltFields(read), [], model.name);
    passesTheGuard(() => buildFromRecipe(document(model, own), { builtAt: BUILT_AT }), `a device screen on the ${model.name}`);
  }
  // An entry sending another device's command: the compiled builds lay out a device's own commands alone, so the entry is
  // a part the Touch's build reads and theirs stop on, and their checks list.
  for (const [model, readBy] of [[ONE, ['compiled', 'document']], [H650, ['compiled', 'document']]] as const) {
    const read = readRecipe(document(model, DEVICE_SCREEN));
    assert.deepEqual(versionTwoFields(read).map((one) => [one.where, one.readBy]), [
      [DEVICE_SCREEN_PART, readBy],
      [OTHER_DEVICE_PART, ['document']],
    ], model.name);
    assert.deepEqual(unbuiltFields(read).map((one) => one.where), [OTHER_DEVICE_PART], model.name);
    stopsAsNotBuilt(() => buildFromRecipe(document(model, DEVICE_SCREEN), { builtAt: BUILT_AT }), `buildFromRecipe for ${OTHER_DEVICE_PART}`, `another device's entry on the ${model.name}`);
  }
  assert.deepEqual(unbuiltFields(readRecipe(document(TOUCH, DEVICE_SCREEN))), []);
  // The control: the Harmony 350's family builds no device screen, so its build is stopped on the screen and its check
  // lists it.
  const read = readRecipe(document(H350, own));
  assert.deepEqual(versionTwoFields(read).map((one) => [one.where, one.readBy]), [[DEVICE_SCREEN_PART, ['document']]]);
  assert.deepEqual(unbuiltFields(read).map((one) => one.where), [DEVICE_SCREEN_PART]);
  stopsAsNotBuilt(() => buildFromRecipe(document(H350, own), { builtAt: BUILT_AT }), `buildFromRecipe for ${DEVICE_SCREEN_PART}`, 'a device screen on the 350');
  const listed = recipe.check(recipe.open(document(H350, own)))
    .filter((one) => one.message === `the document states ${DEVICE_SCREEN_PART}, which the Harmony 350's build does not read yet`);
  assert.deepEqual(listed.map((one) => one.severity), ['error']);
});

test('a subscreen and the entry opening it are read by the build of a model whose family builds one, and stop every other build, its check listing them', () => {
  // Who builds a subscreen, per model: the Harmony One's and the Harmony 650's families among these.
  const readers: readonly (readonly [Json, readonly string[]])[] = [[ONE, ['compiled']], [H650, ['compiled']], [H350, []], [TOUCH, []]];
  for (const [model, readBy] of readers) {
    const read = readRecipe(document(model, SUBSCREENS));
    const parts = versionTwoFields(read).filter((one) => /subscreen/.test(one.where));
    assert.deepEqual(parts.map((one) => [one.where, one.readBy]), [[SUBSCREEN_OPENER_PART, readBy], [SUBSCREENS_PART, readBy]], String(model.name));
    const unread = recipe.check(recipe.open(document(model, SUBSCREENS)))
      .filter((one) => one.message === `the document states ${SUBSCREENS_PART}, which the ${String(model.name)}'s build does not read yet`);
    if (readBy.length > 0) {
      assert.deepEqual(unread, [], String(model.name));
      continue;
    }
    stopsAsNotBuilt(() => buildFromRecipe(document(model, SUBSCREENS), { builtAt: BUILT_AT }), `buildFromRecipe for ${model === H350 ? 'the device Television\'s screen' : SUBSCREEN_OPENER_PART}`, `a subscreen on the ${String(model.name)}`);
    assert.deepEqual(unread.map((one) => one.severity), ['error'], String(model.name));
  }
  // The control: the same device stating its screen alone stops no build on a subscreen.
  const plain = { device: { screen: [{ device: 'Television', command: 'Netflix' }] } };
  for (const [model] of readers) assert.deepEqual(versionTwoFields(readRecipe(document(model, plain))).filter((one) => /subscreen/.test(one.where)), [], String(model.name));
});

test('how a command is sent is read value by value by the build of a model whose family builds the value, and stops every other build on the first it does not', () => {
  // Per model, the values its family states it builds: all five on the Harmony One and the 650, the count and a held
  // key's wait and pace on the 350, and the hold alone on the Touch, which writes it on the steps of the device's own
  // lists, `families/harmony-touch/hold.ts`.
  const every = ['copies', 'holdMs', 'heldDelayMs', 'heldPaceMs', 'leadInMs'];
  const built: readonly (readonly [typeof ONE | typeof H650 | typeof H350 | typeof TOUCH, 'compiled' | 'document', readonly string[]])[] = [
    [ONE, 'compiled', every],
    [H650, 'compiled', every],
    [H350, 'compiled', ['copies', 'heldDelayMs', 'heldPaceMs']],
    [TOUCH, 'document', ['holdMs']],
  ];
  for (const [model, kind, values] of built) {
    const read = readRecipe(document(model, SENDING));
    const parts = versionTwoFields(read).map((one) => [one.where, one.readBy]);
    const expected = SENDING_PARTS.map((where) => [where, values.includes(where.split(' ').at(-1)!) ? [kind] : []]);
    assert.deepEqual(parts, expected, model.name);
    // What no build reads is listed, value by value, as the first the build stops on.
    const unread = SENDING_PARTS.filter((where) => !values.includes(where.split(' ').at(-1)!));
    assert.deepEqual(unbuiltFields(read).map((one) => one.where), unread, model.name);
    // A model whose family builds every value goes past the guard, to its own refusals of the stand ins here.
    if (unread.length === 0) passesTheGuard(() => buildFromRecipe(document(model, SENDING), { builtAt: BUILT_AT }), `sending on the ${model.name}`);
    else stopsAsNotBuilt(() => buildFromRecipe(document(model, SENDING), { builtAt: BUILT_AT }), `buildFromRecipe for ${unread[0]}`, `sending on the ${model.name}`);
    const listed = recipe.check(recipe.open(document(model, SENDING)))
      .filter((one) => SENDING_PARTS.some((where) => one.message === `the document states ${where}, which the ${model.name}'s build does not read yet`));
    assert.deepEqual(listed.length, unread.length, model.name);
  }
  // The control: the values a family builds, stated alone, go past the guard on its model and are not listed.
  for (const [model, , values] of built.filter((one) => one[2].length > 0)) {
    const alone = tunedApart(Object.fromEntries(values.map((value) => [value, value === 'copies' ? 2 : 40])));
    assert.deepEqual(unbuiltFields(readRecipe(document(model, alone))), [], model.name);
    passesTheGuard(() => buildFromRecipe(document(model, alone), { builtAt: BUILT_AT }), `the built values on the ${model.name}`);
  }
});

test('a device\'s timing is read member by member by the build of a model whose family keeps a place for the member, and stops every other build on the first it does not', () => {
  // Per model the members its build reads: the Touch's the five its documents carry, a compiled family's those it
  // states, `Family.buildsTiming`. The delays among them are one part, the repeat count another, and every other member
  // is named by itself, read by whichever build reads it.
  const where = (what: string) => `the device Television's ${what}`;
  const touchReads = ['interKeyDelay', 'interDeviceDelay', 'powerOnDelay', 'inputDelay', 'pressMinRepeats'];
  const built: readonly (readonly [typeof ONE | typeof H650 | typeof H350 | typeof TOUCH, readonly string[]])[] = [
    [ONE, ['interKeyDelay', 'interDeviceDelay', 'powerOnDelay', 'inputDelay', 'pressMinRepeats']],
    [H650, ['interKeyDelay', 'interDeviceDelay', 'powerOnDelay', 'inputDelay', 'pressMinRepeats']],
    [H350, ['interKeyDelay', 'powerOnDelay', 'pressMinRepeats']],
    [TOUCH, touchReads],
  ];
  const members = Object.keys((TIMING.device as { timing: object }).timing);
  const counts = ['pressMinRepeats', 'minRepeats'];
  for (const [model, reads] of built) {
    const kind = model === TOUCH ? 'document' : 'compiled';
    const readBy = (member: string) => [
      ...(touchReads.includes(member) ? ['document'] : []),
      ...(kind === 'compiled' && reads.includes(member) ? ['compiled'] : []),
    ].sort();
    const parts = versionTwoFields(readRecipe(document(model, TIMING)))
      .map((one) => [one.where, [...one.readBy].sort()]);
    const delays = reads.filter((one) => !counts.includes(one));
    const grouped = [
      [where('delays'), kind === 'document' ? ['document'] : ['compiled', 'document']],
      [where('repeat count'), kind === 'document' ? ['document'] : ['compiled', 'document']],
    ];
    const named = members
      .filter((one) => !reads.includes(one))
      .map((one) => [where(one), readBy(one)]);
    assert.deepEqual(parts, [...(delays.length > 0 ? grouped : grouped.slice(1)), ...named], model.name);
    // What the model's build does not read is listed, member by member, and stops the build.
    const unread = named.map((one) => one[0]);
    assert.deepEqual(unbuiltFields(readRecipe(document(model, TIMING))).map((one) => one.where), unread, model.name);
    stopsAsNotBuilt(
      () => buildFromRecipe(document(model, TIMING), { builtAt: BUILT_AT }),
      `buildFromRecipe for ${unread[0]}`,
      `timing on the ${model.name}`,
    );
  }
  // The control: the members a model's build reads, stated alone, go past the guard on its model and are not listed;
  // the delay between devices, which the 350's build has no place for, is listed there by its own name.
  for (const [model, reads] of built) {
    const alone = { device: { timing: Object.fromEntries(reads.map((one) => [one, one === 'pressMinRepeats' ? 2 : 1000])) } };
    assert.deepEqual(unbuiltFields(readRecipe(document(model, alone))), [], model.name);
    passesTheGuard(() => buildFromRecipe(document(model, alone), { builtAt: BUILT_AT }), `the read members on the ${model.name}`);
  }
  const between = recipe.check(recipe.open(document(H350, { device: { timing: { interDeviceDelay: 500 } } })))
    .filter((one) => one.message === `the document states ${where('interDeviceDelay')}, which the Harmony 350's build does not read yet`);
  assert.deepEqual(between.map((one) => one.severity), ['error']);
});

test('a field of version 2 stops the one build as not built on the Harmony One always and on the Harmony Touch where its build does not read it', () => {
  for (const [kind, on, where, touchReads] of KINDS) {
    stopsAsNotBuilt(() => buildFromRecipe(document(ONE, on), { builtAt: BUILT_AT }), `buildFromRecipe for ${where}`, `${kind} on the One`);
    if (touchReads) {
      // Past the guard the Touch meets its own refusals: here no device carries a definition and no archive is given.
      passesTheGuard(() => buildFromRecipe(document(TOUCH, on), { builtAt: BUILT_AT }), `${kind} on the Touch`);
    } else {
      stopsAsNotBuilt(() => buildFromRecipe(document(TOUCH, on), { builtAt: BUILT_AT }), `buildFromRecipe for ${where}`, `${kind} on the Touch`);
    }
  }
});

test('the control: a document of version 2 stating only what no build reads, or what every build reads, goes past that refusal, on both kinds', () => {
  // The highest ids given and a definition's source change no byte a remote receives, and a switch and a mark are
  // read by every build. Past the refusal each family meets its own: no archive and no account for the Touch, no
  // catalogue to compose the devices from for the One. Neither is the not built refusal.
  for (const model of [ONE, TOUCH]) {
    passesTheGuard(() => buildFromRecipe(document(model, { top: { highestIds: { device: 2 } } }), { builtAt: BUILT_AT }), model.name);
    passesTheGuard(
      () => buildFromRecipe(document(model, DEFINITION_WITH_A_SOURCE), { builtAt: BUILT_AT }),
      `a definition's source on the ${model.name}`,
    );
    for (const [kind, on] of EVERY_BUILD_READS) passesTheGuard(() => buildFromRecipe(document(model, on), { builtAt: BUILT_AT }), `${kind} on the ${model.name}`);
  }
});

test('the toolkit\'s check lists each field the build of the document\'s model does not read as an error, from the same table', () => {
  for (const [kind, on, where, touchReads] of KINDS) {
    // A double press is said by the key's own problem, the rest by where the field is.
    if (kind.endsWith('double press')) continue;
    for (const [model, listed] of [[ONE, true], [TOUCH, !touchReads]] as const) {
      const opened = recipe.open(document(model, on));
      // Not built, a code of its own.
      const problems = recipe.check(opened).filter((one) => one.code === 'not-built' && one.message === `the document states ${where}, which the ${model.name}'s build does not read yet`);
      assert.deepEqual(problems.map((one) => one.severity), listed ? ['error'] : [], `${kind} on the ${model.name}`);
    }
  }
  // The highest ids change no byte a remote receives, so the check lists nothing for them, nor for the two every build
  // reads; the control for the latter is the first loop, which lists the One's fields.
  const ids = recipe.open(document(ONE, { top: { highestIds: { device: 5 } } }));
  assert.deepEqual(recipe.check(ids).filter((one) => one.severity === 'error'), []);
  for (const model of [ONE, TOUCH]) {
    const opened = recipe.open(document(model, DEFINITION_WITH_A_SOURCE));
    // Only the guard's words for a field the build does not read: the same code also says that a Harmony One device
    // whose every command is on a key would have an empty screen of its own, which this document's one device is and
    // which is no claim about its definition's source.
    const unread = recipe
      .check(opened)
      .filter((one) => one.code === 'not-built' && one.message.endsWith('build does not read yet'));

    assert.deepEqual(unread, [], `a definition's source on the ${model.name}`);
  }
  for (const [kind, on] of EVERY_BUILD_READS) {
    for (const model of [ONE, TOUCH]) {
      assert.deepEqual(recipe.check(recipe.open(document(model, on))).filter((one) => one.code === 'not-built'), [], `${kind} on the ${model.name}`);
    }
  }
});

/**
 * **Every route to a build, each given one stated field**: each refuses first, before it looks at anything else it is
 * given, so the other arguments here are stand ins that would fail every other check. Two fields: a hold delay between
 * devices, which no build reads, so every route refuses it; and an activity opening on its favourites, which the
 * Touch's build reads, so the compiled routes refuse it and the Touch's go past. The control for each is the same call on the document
 * without the field, which fails on those stand ins, and so not as not built: what refused was the guard.
 */
test('every route to a build refuses a field its kind of family does not read before anything else: each family\'s fromRecipe, the composers and the Harmony Touch\'s builder', () => {
  const unreadByAll = { device: { timing: { holdInterDeviceDelay: 300 } } } as const;
  const readByTouch = { activity: { opensOn: 'Favorites' } } as const;
  type On = typeof unreadByAll | typeof readByTouch | Record<string, never>;
  const nothing = {} as never;
  const compiled = (name: string, skin?: number): (on: On) => unknown => {
    const model = { name, ...(skin === undefined ? {} : { skin }) };
    const { family, skin: chosen } = chooseByModel(model);
    assert.ok(family.kind === 'compiled' && family.fromRecipe !== undefined, name);
    return (on) => family.fromRecipe!(readRecipe(document(model, on)), chosen, { builtAt: BUILT_AT });
  };
  const one = (on: On): Recipe => readRecipe(document(ONE, on));
  const touch = (on: On): Recipe => readRecipe(document(TOUCH, on));
  const touchFamily = chooseByModel(TOUCH).family;
  assert.equal(touchFamily.kind, 'document');
  const routes: readonly (readonly [string, string, 'compiled' | 'document', (on: On) => unknown])[] = [
    ['the Harmony One\'s fromRecipe', 'the Harmony One\'s fromRecipe', 'compiled', compiled('Harmony One', 54)],
    ['the Harmony 650\'s fromRecipe', 'the Harmony 600, 650 and 700\'s fromRecipe', 'compiled', compiled('Harmony 650')],
    ['the Harmony 350\'s fromRecipe', 'the Harmony 300 and 350\'s fromRecipe', 'compiled', compiled('Harmony 350')],
    ['composeSetup', 'composeSetup', 'compiled', (on) => composeSetup(one(on), { donor: new Uint8Array(0), builtAt: BUILT_AT })],
    ['composeSetupParts', 'composeSetupParts', 'compiled', (on) => composeSetupParts(nothing as Container, one(on), nothing, nothing, nothing, () => undefined)],
    ['assembleSetup', 'assembleSetup', 'compiled', (on) => assembleSetup(one(on), { donor: new Uint8Array(0), builtAt: BUILT_AT })],
    ['composeNoScreenSetup', 'composeNoScreenSetup', 'compiled', (on) => composeNoScreenSetup(nothing as Container, nothing as CatalogueSource, { recipe: one(on), keys: {} })],
    ['buildNoScreenSetup', 'buildNoScreenSetup', 'compiled', (on) => buildNoScreenSetup(nothing as CatalogueSource, { recipe: one(on), keys: {}, builtAt: BUILT_AT })],
    ['the Harmony Touch\'s build', 'buildTouchDocuments', 'document', (on) => touchFamily.kind === 'document' && touchFamily.build(touch(on) as never, nothing)],
    ['buildTouchDocuments', 'buildTouchDocuments', 'document', (on) => buildTouchDocuments(touch(on), nothing)],
    ['touchSetupOfDocument', 'the Harmony Touch\'s documents', 'document', (on) => touchSetupOfDocument(touch(on), nothing as CatalogueSource)],
  ];
  for (const [route, contract, kind, call] of routes) {
    stopsAsNotBuilt(() => call(unreadByAll), `${contract} for the device Television's holdInterDeviceDelay`, route);
    if (kind === 'compiled') stopsAsNotBuilt(() => call(readByTouch), `${contract} for the activity Watch TV's opening screen`, route);
    else passesTheGuard(() => call(readByTouch), `${route}, a field the Touch reads`);
    // The control: without the field the same call goes past the guard and fails on its stand ins, or builds.
    passesTheGuard(() => call({}), `${route} without the field`);
  }
});

test('a setup file of the earlier form states no field of version 2: its reader and each of its routes refuse one, naming the route', () => {
  const earlier = (on: Parameters<typeof document>[1]): Json => ({ ...document(TOUCH, on), touch: {} });
  const file = (on: Parameters<typeof document>[1]): EarlierTouchSetupFile => ({ ...readRecipe(document(TOUCH, on)), touch: {} as never });
  const on = { device: { power: { alwaysOn: true } } };
  const routes: readonly (readonly [string, () => unknown])[] = [
    ['readEarlierTouchSetupFile', () => readEarlierTouchSetupFile(earlier(on))],
    ['setupOfEarlierSetupFile', () => setupOfEarlierSetupFile(file(on), {} as TouchCatalogue)],
    ['settingsOfEarlierSetupFile', () => settingsOfEarlierSetupFile(file(on))],
    ['buildEarlierTouchDocuments', () => buildEarlierTouchDocuments(file(on), {} as never)],
  ];
  for (const [route, call] of routes) {
    assert.throws(call, (error: unknown) => error instanceof ComposeRefusal
      && error.message.startsWith(`${route}: a setup file of the earlier form states no field of version 2, and this one states the device Television's power`), route);
  }
  // The control: the reader of the earlier form goes past that check on a file with none, to its own next refusal.
  assert.throws(() => readEarlierTouchSetupFile(earlier({})), (error: unknown) => error instanceof ComposeRefusal && !/field of version 2/.test(error.message));
});
