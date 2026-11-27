/**
 * **Every set of a Harmony Touch's documents the lab keeps, taken over and scored by behaviour**, decision 51: the set
 * the bench unit holds, built by this project, and every set a sync delivered to it, the remote's own documents as
 * Logitech's service built them among them. Each is taken over through `beginTakeover` and `finishTakeover`, the
 * document passes the check, the Touch's build makes six documents of it with the account the set's own Context and
 * favourites state, and the two sets are run step by step through the engine's model of the remote,
 * `touch-behaviour.ts`. Every difference is listed here, and so is everything the takeover says it left.
 *
 * **Twice**: every device kept on the codes the documents hold, and every device the archive's sample holds chosen by
 * the maker and model the documents name, decision 50, the others kept.
 *
 * **What the counts say.**
 *
 * * **The bench unit's own set** takes over whole: 788 steps and 34 gestures the same, and nothing left but the
 *   favourites and the pictures, which are not configuration documents.
 * * **The sets with Logitech's own devices**, 6.8 and every set after it that holds the four lists, send the same on
 *   every step but two: an entry labelled `-` on the LG TV's screen and one labelled `B` on the Xbox's, which the
 *   engine finds no entry of in the documents and which a build gives a place of its own, so the rebuilt remote
 *   reaches both. What the takeover says it left is the same thirteen in each: the control port of five devices, 7 in
 *   the documents, which a document has no field for and a build writes as 0; the screens' entries a build places or
 *   labels otherwise, the LG TV's `-` and the Xbox's `#` at another place, and the Xbox's entry labelled `.`, which a
 *   build labels `NumberPlus` and which is said under each label; the Play a Game activity's Exit, whose group a document does not
 *   state; the LG TV's inputs, which the archive's record cannot hold as the documents state them; the favourites; and
 *   the pictures. The set built from nothing, 9.1, whose devices were written from the archive, leaves the inputs out
 *   of that list.
 * * **The set with an activity of ours added**, 8.2, differs on two steps more, its end and its switch to Listen to
 *   Music: the documents switch the LG TV off before the Blu-ray, a build of the document the Blu-ray first, in the
 *   order the roles give, and the takeover says so as the power off order not stated.
 * * **The set with an activity and a device removed**, 8.5, scores 571 steps and 16 gestures with the same two entries.
 * * **The empty set**, 9.2, holds nothing to score and leaves only the pictures.
 *
 * **The control**: the taken over document of 6.8 with the Play a Game activity taken out differs on each of the 73 steps that
 * name that activity and on no other but the two entries, so a score of the same is not a score that cannot fail.
 *
 * **Which architectures**: the Harmony Touch alone, whose firmware reports 17 and Logitech's templates file under 18.
 * Nothing here opens a remote; the sets and the archive's sample are read out of the lab, and no value of an account
 * is printed or asserted.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import * as lab from '@freeharmony-sdk/lab';

import { beginTakeover, finishTakeover, type TakenOver, type TakeoverDeviceChoice } from '../../../src/index.ts';
import { carriedCatalogue } from '../../../src/catalogue/carried.ts';
import { carriedDeviceAt } from '../../../src/catalogue/carried.node.ts';
import { documentsOfAnswers, type SyncAnswer, type SyncDocuments } from '../../../src/families/harmony-touch/documents.ts';
import { buildTouchDocuments, touchAccountOf } from '../../../src/families/harmony-touch/fromnothing.ts';
import type { Recipe } from '../../../src/recipe/recipe.ts';
import { check } from '../../../src/recipe/toolkit.ts';
import { scoreBehaviour, stepNames, type BehaviourScore } from './touch-behaviour.ts';
import '../../../src/support/resources.node.ts';

const TOUCH = { name: 'Harmony Touch' } as const;

/** What a set scores: steps and gestures the same, the steps that differ, and what the takeover left, as `leftOf`. */
interface Expected {
  readonly same: number;
  readonly differ: readonly string[];
  readonly gestures: number;
  readonly left: readonly string[];
}

/** The two entries a build gives a place of their own, which the documents stack. */
const STACKED = ['device LG TV entry -', 'device Xbox entry B'];

/** What a takeover of the test setup's devices as Logitech's documents state them leaves, in order. */
const LOGITECH_LEFT = [
  'field-not-stated device 0 button -',
  'inputs-not-stated device 0',
  'field-not-stated device 2 ControlPort',
  'field-not-stated device 3 ControlPort',
  'field-not-stated device 4 ControlPort',
  'field-not-stated device 5 ControlPort',
  'field-not-stated device 5 button .',
  'field-not-stated device 5 button #',
  'field-not-stated device 5 button NumberPlus',
  'field-not-stated device 6 ControlPort',
  'field-not-stated activity 4 button Exit',
  'favourites-left-out device 0',
  'pictures-left-out',
];

/** The four lists as Logitech's service built them, or as a sync put them back. */
const LOGITECH: Expected = {
  same: 786,
  differ: STACKED,
  gestures: 34,
  left: LOGITECH_LEFT,
};

/** Every set by its lab name, with what it scores. */
const SETS: Readonly<Record<string, Expected>> = {
  touch_read_back_set: {
    same: 788,
    differ: [],
    gestures: 34,
    left: ['favourites-left-out device 0', 'pictures-left-out'],
  },
  touch_own_set: LOGITECH,
  touch_changed_set_delay: LOGITECH,
  touch_changed_set_delay_back: LOGITECH,
  touch_changed_set_label: LOGITECH,
  touch_changed_set_label_back: LOGITECH,
  touch_device_set: { ...LOGITECH, same: 817 },
  touch_device_set_back: LOGITECH,
  touch_activity_set: {
    same: 826,
    differ: ['end Test Cinema', 'switch Test Cinema to Listen to Music', ...STACKED],
    gestures: 34,
    left: [...LOGITECH_LEFT.slice(0, -2), 'field-not-stated activity 5 PowerOffOrder', ...LOGITECH_LEFT.slice(-2)],
  },
  touch_activity_set_back: LOGITECH,
  touch_favourites_set: LOGITECH,
  touch_favourites_set_back: LOGITECH,
  touch_settings_set: LOGITECH,
  touch_settings_set_back: LOGITECH,
  touch_removal_set: {
    same: 571,
    differ: STACKED,
    gestures: 16,
    left: [
      'field-not-stated device 0 button -',
      'inputs-not-stated device 0',
      'field-not-stated device 1 ControlPort',
      'field-not-stated device 2 ControlPort',
      'field-not-stated device 3 ControlPort',
      'field-not-stated device 4 ControlPort',
      'field-not-stated device 4 button .',
      'field-not-stated device 4 button #',
      'field-not-stated device 4 button NumberPlus',
      'field-not-stated device 5 ControlPort',
      'field-not-stated activity 3 button Exit',
      'favourites-left-out device 0',
      'pictures-left-out',
    ],
  },
  touch_removal_set_back: LOGITECH,
  touch_setup_set: LOGITECH,
  touch_setup_set_back: LOGITECH,
  touch_nothing_set: { ...LOGITECH, left: LOGITECH_LEFT.filter((one) => !one.startsWith('inputs-not-stated')) },
  touch_nothing_set_back: LOGITECH,
  touch_empty_set: {
    same: 0,
    differ: [],
    gestures: 0,
    left: ['pictures-left-out'],
  },
  touch_empty_set_back: LOGITECH,
};

/** The set's configuration documents: the favourites documents are the account's and not taken over. */
function documentsOf(name: string): SyncDocuments {

  const set = JSON.parse(new TextDecoder().decode(lab.require_(name))) as { answers: SyncAnswer[] };
  const documents: Record<string, unknown> = { ...documentsOfAnswers(set.answers) };

  for (const key of Object.keys(documents)) {
    if (key.startsWith('content://')) delete documents[key];
  }

  return documents as SyncDocuments;

}

/** What a takeover left, each as its kind, the device or activity it names and the field, in order. */
function leftOf(done: TakenOver): string[] {

  return done.left.map((one) => {

    const parts: string[] = [one.left];

    if ('device' in one && one.device !== undefined) parts.push(`device ${one.device}`);
    if ('activity' in one && one.activity !== undefined) parts.push(`activity ${one.activity}`);
    if ('field' in one) parts.push(one.field);

    return parts.join(' ');

  });

}

/** The six documents a build of `document` gives with the account the set states. */
function rebuilt(document: Recipe, documents: SyncDocuments): SyncDocuments {
  return buildTouchDocuments(document, { archive: carriedCatalogue(document)!, account: touchAccountOf(documents) });
}

/** Every device of the takeover the archive's sample holds, chosen by the maker and model the documents name. */
function chosenFromTheSample(documents: SyncDocuments): TakeoverDeviceChoice[] {

  const sample = lab.IR_ARCHIVE_SAMPLE!;
  const takeover = beginTakeover({ kind: 'documents', model: TOUCH.name, documents });

  return takeover.devices.flatMap((device) => {

    if (device.named === undefined) return [];

    // The archive names a model's file with its spaces as underscores.
    const entry = `${device.named.manufacturer}/${device.named.model.replace(/ /g, '_')}`;

    if (!existsSync(join(sample, 'devices', `${entry}.json`))) return [];

    const carried = carriedDeviceAt(sample, entry);
    const chosen = {
      source: 'archive' as const,
      entry,
      definition: { record: carried.record, commands: carried.commands },
      protocols: [...carried.protocols.values()] as Readonly<Record<string, unknown>>[],
    };

    return [{ device: device.index, chosen }];

  });

}

/** A set taken over with `devices` chosen, checked, built and scored. */
function scored(documents: SyncDocuments, devices: readonly TakeoverDeviceChoice[]): { done: TakenOver; score: BehaviourScore } {

  const done = finishTakeover(beginTakeover({ kind: 'documents', model: TOUCH.name, documents }), { model: TOUCH, devices });

  assert.deepEqual(check(done.document, { archive: carriedCatalogue(done.document)! }), []);

  return { done, score: scoreBehaviour(documents, rebuilt(done.document, documents)) };

}

/** A set's score held to what it is expected to be. */
function held(name: string, done: TakenOver, score: BehaviourScore): void {

  const expected = SETS[name]!;

  assert.deepEqual(leftOf(done), expected.left, name);
  assert.equal(score.same, expected.same, name);
  assert.deepEqual(score.differ.map((one) => one.step), expected.differ, name);
  assert.equal(score.gesturesSame, expected.gestures, name);
  assert.deepEqual(score.gesturesDiffer, [], name);

}

const names = Object.keys(SETS);

/** The steps of 6.8 that name Play a Game: its start, end, keys, entries, and the switches to and from it. */
const NAMING_PLAY_A_GAME = 73;

test('every set the lab keeps, taken over with every device kept on its codes, builds to the behaviour listed, every difference named', lab.skipUnless(...names), () => {

  for (const name of names) {

    const documents = documentsOf(name);
    const { done, score } = scored(documents, []);

    held(name, done, score);
    assert.ok(done.devices.every((one) => one.notKept === 0 && one.fromChosen === 'none-chosen'), name);

  }

});

test('every set the lab keeps, taken over with every device the archive\'s sample holds chosen by the documents\' maker and model, builds to the same behaviour', lab.needing(lab.skipUnless(...names), lab.skipWithoutIrArchiveSample()), () => {

  let chosen = 0;

  for (const name of names) {

    const documents = documentsOf(name);
    const devices = chosenFromTheSample(documents);
    const { done, score } = scored(documents, devices);

    held(name, done, score);
    chosen += devices.length;

  }

  // Every device of the test setup in every set is in the sample: seven in twenty sets and six in the set with one
  // removed, the empty set holding none. The device of ours that 8.1 adds is not, and is kept.
  assert.equal(chosen, 7 * 20 + 6);

});

test('the control: 6.8 taken over with the Play a Game activity taken out differs on every step naming it and on no other but the two entries', lab.skipUnless('touch_own_set'), () => {

  const documents = documentsOf('touch_own_set');
  const done = finishTakeover(beginTakeover({ kind: 'documents', model: TOUCH.name, documents }), { model: TOUCH, devices: [] });
  const without: Recipe = { ...done.document, activities: done.document.activities.filter((one) => one.name !== 'Play a Game') };
  const score = scoreBehaviour(documents, rebuilt(without, documents));
  const naming = stepNames(documents).filter((step) => step.includes('Play a Game'));

  assert.deepEqual(score.differ.map((one) => one.step).sort(), [...naming, ...STACKED].sort());
  assert.equal(naming.length, NAMING_PLAY_A_GAME);

});
