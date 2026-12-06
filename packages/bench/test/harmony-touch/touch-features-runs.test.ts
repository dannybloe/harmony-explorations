/**
 * Favourite channels stated in a document, an activity's own icon and a step running a sequence at an activity's start,
 * on the Harmony Touch, as they ran: one document of the test setup synced to the bench Touch and run on the infrared
 * monitor, and then the same document with the favourites stated as none.
 *
 * **What was run.** The lab's `work/features-touch/touch-features.json`, the test setup with three changes: the LG TV's
 * favourite channels stated as `7` named News, `123` and `07`; Watch TV, the activity showing them, given its own icon,
 * `television-play`; and Watch a Blu-ray's start given a step running Test Sequence, the Blu-ray's Stop, a pause of one
 * second and its TopMenu. Synced through the unit's adoption record with `syncDocument`, a clean dry run first, the set
 * its build delivered kept beside it as `.built-set.json`, finished and committed by the remote. The bench test
 * `irtests/done/touch-features.json`: the preamble, Off, the first favourite from Off, the second while Watch TV runs,
 * Off, Watch a Blu-ray, Off. Then `touch-features-no-favourites.json`, the same document with the LG TV's favourites
 * stated as an empty list, synced the same way and committed.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The documents and the sets.** The two documents differ in the favourites alone. The first set's user document
 *    lists three stations and the LG TV's document three dial positions in the document's order, each added by hand with
 *    its number as text and no picture, the first with the name News; the second set's two favourites documents hold
 *    none. The two sets differ in those two documents alone.
 * 2. **The icon is the codec's drawing**: Watch TV alone names a picture of its own in the set's activity list, and the
 *    picture and its twin the set delivers at the two addresses are byte for byte `ourActivityPicture` of
 *    `television-play`, so what the person saw on the activity list and the start screen is the drawing the build makes.
 * 3. **Every press but one is named by the set**, matched here from its pulses, and each step is what the codec's model of
 *    the remote's engine predicts for that set, `families/harmony-touch/engine.ts`, code for code and in order: the first
 *    favourite from Off started Watch TV and then sent 0, 0 and 7 to the LG TV, the dial number padded to three digits by
 *    its channel tuning; the second, with Watch TV running, sent 1, 2, 3 and no start; Watch a Blu-ray's start ended with
 *    the Blu-ray's Stop and TopMenu, the step running the sequence, laid out as its commands and its pause.
 * 4. **The sequence's pause**: TopMenu began 1212 ms after Stop by the host's clock, past the second the pause states.
 * 5. **The LG TV tuned as the document states it**, `channelTuning` with three fixed digits and nothing after them, where the
 *    catalogue entry it carries sends the number and then OK: the run heard 0, 0, 7 and no OK, and the engine on the set
 *    with the entry's tuning put back predicts 7 and OK.
 *
 * **The press no code names**: the first press of the first favourite's step, 62.6 seconds before the start it belongs to,
 * is a short frame of six marks under 210 microseconds each that matches no code of the set. Nothing records what sent
 * it, so it is reported as heard and not explained.
 *
 * **Seen by the person at the bench and held by no file**: three tiles in the document's order, each showing its number
 * twice, large in the picture's place and small under it, the first "7" and not "News", which is the firmware's drawing of
 * a channel with no picture, `reference/architectures/harmony-touch/favourites-and-settings.md`; Watch TV's own icon on
 * the activity list and on its start screen; and after the second sync the favourites screen empty.
 *
 * **The control**: the engine on the set's favourites tapped as the other favourite predicts the other digits, and the
 * start of Watch a Blu-ray without its sequence step, the set's activity list with the step's three actions taken out,
 * predicts the start without Stop and TopMenu, which the run did not hear.
 *
 * **What would have falsified it**: a favourite sending other digits, or a start before the second; Stop and TopMenu
 * missing, out of order or not after the start's inputs; a picture other than the drawing; a press other than the first
 * no code of the set names.
 *
 * **What this does not show**: the name of a favourite anywhere on the remote, which the firmware draws only in the list
 * where favourites are reordered and removed, not looked at; the favourite `07`, not tapped; the remote's own favourites
 * put back, which was not done; any model but the Touch.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-touch.md`; the codec's tests of the build,
 * `packages/config/test/families/harmony-touch/touch-document-favourites.test.ts` and `touch-activity-picture.test.ts`;
 * `touch-always-send-runs.test.ts`, whose way of naming a press by a set this follows; the screens' `newChannelImage` in
 * the firmware's `juniper/style.lua` for what a tile draws. Logitech's client was not consulted: the remote runs its own
 * engine and the documents are ours. **Which architectures**: the Harmony Touch on firmware 4.15.330, one unit, one run;
 * its firmware reports 17 and Logitech's templates file it under 18.
 *
 * The sets hold tags and the account's numbers: this file asserts equalities, counts and names and prints none of them.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

// The Node entry, for what the core asks its loader for.
import { recipe } from '@freeharmony-sdk/config/node';
import { harmonyTouch } from '@freeharmony-sdk/config/build';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';

import { CodeBook } from '../../src/irmonitor.ts';
import type { Run } from '../../src/irsession.ts';
import { BenchTouchEngine, TIMING } from '../../src/touchbench.ts';

const DOCUMENT = 'touch_features_document';
const SET = 'touch_features_set';
const RUN = 'touch_features_run';
const EMPTY_DOCUMENT = 'touch_features_no_favourites_document';
const EMPTY_SET = 'touch_features_no_favourites_set';

const LG = 'LG TV';
const ICON = 'television-play';

/** What each step after the preamble does: Off, a favourite tapped, Off, an activity started, Off. */
type Action =
  | { readonly start: string | undefined }
  | { readonly favourite: string };

const ACTIONS: readonly Action[] = [
  { start: undefined },
  { favourite: '7' },
  { favourite: '123' },
  { start: undefined },
  { start: 'Watch a Blu-ray' },
  { start: undefined },
];

/** The first favourite's step and Watch a Blu-ray's, by their place in `ACTIONS`. */
const FIRST_FAVOURITE = 1;
const BLU_RAY = 4;

/** The activity that shows the favourites, the one a favourite tapped from Off starts. */
const FAVOURITES_ACTIVITY = 'Watch TV';

type Json = Record<string, any>;

const json = (name: string): Json => JSON.parse(new TextDecoder().decode(lab.require_(name))) as Json;

/** An answer of a set as the lab keeps it: the codec's answer and the tag it went with. */
type SetAnswer = harmonyTouch.SyncAnswer & { readonly etag: string };

const answersOf = (name: string): SetAnswer[] => json(name)['answers'] as SetAnswer[];

/** A set's documents, read. */
const configurationOf = (answers: readonly harmonyTouch.SyncAnswer[]): harmonyTouch.Configuration =>
  harmonyTouch.readConfiguration(harmonyTouch.documentsOfAnswers(answers as harmonyTouch.SyncAnswer[]));

/** The answer at an address of a set, by what the address ends in. */
function answerAt(answers: readonly SetAnswer[], ending: string): SetAnswer {

  const found = answers.filter((one) => one.uri.endsWith(ending));
  assert.equal(found.length, 1, `one answer ends in ${ending}`);

  return found[0]!;

}

/** The user's favourites document of a set and the device's, which the content addresses tell apart. */
function favouritesDocuments(answers: readonly SetAnswer[]): { user: Json; device: Json } {

  const content = answers.filter((one) => one.uri.startsWith('content://'));
  const user = content.filter((one) => one.uri.startsWith('content://1.0/user'));
  const device = content.filter((one) => one.uri.startsWith('content://1.0/device'));
  assert.deepEqual([content.length, user.length, device.length], [2, 1, 1]);

  return { user: user[0]!.resource as Json, device: device[0]!.resource as Json };

}

/**
 * The list `list` names under `field`, through one key on each of `levels` levels between them, as the favourites
 * documents nest theirs under a device key and a service.
 */
function onlyBelow(
  document: Json,
  field: string,
  levels: number,
  list: string,
): unknown[] {

  let at = document[field] as Json;

  for (let k = 0; k < levels; k += 1) {
    const keys = Object.keys(at);
    assert.equal(keys.length, 1, 'one key on each level');
    at = at[keys[0]!] as Json;
  }

  return at[list] as unknown[];

}

/** What the engine sends for each step after the preamble, `device command`, on a set's documents. */
function predicted(configuration: harmonyTouch.Configuration, actions: readonly Action[] = ACTIONS): string[][] {

  const engine = new BenchTouchEngine(configuration, TIMING.low);

  return actions.map((action) => {
    const sent = 'favourite' in action
      ? engine.favourite(FAVOURITES_ACTIVITY, action.favourite)
      : engine.start(action.start);
    engine.idle();
    return sent.map((one) => `${one.device} ${one.command}`);
  });

}

/** Each step's presses after the preamble, named by the set: every name the press's opening frame has there. */
function heard(): string[][][] {

  const book = new CodeBook((one) => (one === SET ? lab.require_(SET) : undefined), [], undefined, [SET]);

  return (json(RUN) as Run).steps.slice(1).map((step) => step.presses.map((press) => [...new Set(book
    .match(press.frame.pulses)
    .filter((one) => one.opening)
    .map((one) => `${one.device} ${one.command}`))]));

}

/** The presses named by the set, the one no code names left out, as the first name each has. */
const named = (presses: string[][][]): string[][] => presses
  .map((step) => step.filter((names) => names.length > 0).map((names) => names[0]!));

test('the two documents differ in the LG TV\'s favourites alone, three channels against none, and their sets in the two favourites documents alone',
  lab.skipUnless(DOCUMENT, EMPTY_DOCUMENT, SET, EMPTY_SET), () => {

    const document = json(DOCUMENT);
    const empty = json(EMPTY_DOCUMENT);

    assert.deepEqual(document['favourites'], [{ device: LG, channels: [{ channel: '7', name: 'News' }, '123', '07'] }]);
    assert.deepEqual(empty['favourites'], [{ device: LG, channels: [] }]);
    assert.deepEqual({ ...document, favourites: empty['favourites'] }, empty);

    // The same favourites as the setup's reader opens the two documents, the reader every build starts from.
    assert.deepEqual([recipe.open(document).favourites, recipe.open(empty).favourites], [document['favourites'], empty['favourites']]);

    const set = answersOf(SET);
    const none = answersOf(EMPTY_SET);
    const resource = (one: SetAnswer): string => one.uri.slice(0, one.uri.indexOf(':'));

    assert.deepEqual(none.map((one) => one.uri), set.map((one) => one.uri));
    assert.deepEqual(set
      .filter((one, at) => !isDeepStrictEqual(one.resource, none[at]!.resource))
      .map(resource), ['content', 'content']);

    // The first set: three stations in the document's order, each a dial position added by hand with no picture.
    const full = favouritesDocuments(set);
    const stations = onlyBelow(full.user, 'preferences', 2, 'stations') as Json[];
    const dials = onlyBelow(full.device, 'services', 1, 'dialPositions') as Json[];

    assert.equal(stations.length, 3);
    assert.deepEqual(dials.map((one) => one['station']), stations.map((one) => one['id']));
    assert.deepEqual(dials.map((one) => [one['number'], one['name'], one['added'], 'image' in one]), [
      ['7', 'News', true, false],
      ['123', undefined, true, false],
      ['07', undefined, true, false],
    ]);

    // The second: none in either.
    const emptied = favouritesDocuments(none);

    assert.deepEqual(onlyBelow(emptied.user, 'preferences', 2, 'stations'), []);
    assert.deepEqual(onlyBelow(emptied.device, 'services', 1, 'dialPositions'), []);

    // And as the codec's reader of a Touch's documents reads the two sets, the reader the bench engine predicts with.
    const read = [set, none].map((answers) => configurationOf(answers).favourites
      .map((one) => [one.device?.name, one.favourites.map((favourite) => [favourite.number, favourite.name, favourite.added])]));

    assert.deepEqual(read, [
      [[LG, [['7', 'News', true], ['123', undefined, true], ['07', undefined, true]]]],
      [[LG, []]],
    ]);

  });

test('Watch TV alone names a picture of its own, and the picture and its twin delivered are the codec\'s drawing of its icon',
  lab.skipUnless(DOCUMENT, SET), () => {

    const document = json(DOCUMENT);

    assert.deepEqual((document['activities'] as Json[])
      .filter((one) => one['icon'] !== undefined)
      .map((one) => [one['name'], one['icon']]), [[FAVOURITES_ACTIVITY, ICON]]);

    const set = answersOf(SET);
    const ours = harmonyTouch.ourActivityPicture(ICON);
    const list = answerAt(set, '/ActivityList').resource as Json;
    const keys = (list['Activities'] as Json[]).map((one) => [one['ImageKey'], one['BaseImageUri']]);

    // One activity of five names a picture, at our store; the others name none and are drawn with their type's.
    assert.deepEqual(keys.filter(([key]) => key !== null), [[ours.imageKey, ours.baseImageUri]]);
    assert.equal(keys.length, 5);

    const bytes = (address: string): Uint8Array => new Uint8Array(Buffer.from(answerAt(set, address).resource as string, 'base64'));

    assert.deepEqual(bytes(ours.addresses.picture), ours.picture);
    assert.deepEqual(bytes(ours.addresses.twin), ours.twin);

    proves(27, ['harmony-touch'], ['docs/test-notes/harmony-touch.md#favourites-an-activitys-own-icon-and-a-sequence-at-a-start-28-november-2026']);

  });

test('every press but the first favourite\'s first is named by the set, step by step as the engine predicts: the favourites\' digits and the sequence\'s two commands at the start',
  lab.skipUnless(SET, RUN), () => {

    const run = json(RUN) as Run;

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      'Off the cable, point at the Flirc',
      'Off',
      'Favourites → News',
      'Favourites → 123',
      'Off',
      'Watch a Blu-ray, wait until the remote is done',
      'Off',
    ]);
    assert.deepEqual(run.steps[0]!.presses, []);
    assert.ok(run.steps.every((step) => step.reached), 'every step reached');

    const presses = heard();

    // One press of the whole run no code of the set names: the first of the first favourite's step.
    assert.deepEqual(presses.flatMap((step, at) => step.flatMap((names, k) => (names.length === 0 ? [[at, k]] : []))), [[FIRST_FAVOURITE, 0]]);

    const expected = predicted(configurationOf(answersOf(SET)));

    assert.deepEqual(named(presses), expected);
    assert.deepEqual(expected, [
      [],
      ['LG TV PowerOn', 'Denon AV Receiver PowerOn', 'Denon AV Receiver InputTVAudio', 'LG TV InputHdmi1', 'LG TV 0', 'LG TV 0', 'LG TV 7'],
      ['LG TV 1', 'LG TV 2', 'LG TV 3'],
      ['LG TV PowerOff', 'Denon AV Receiver PowerOff'],
      [
        'LG TV PowerOn', 'Denon AV Receiver PowerOn', 'Blu-ray PowerOn', 'Denon AV Receiver InputBlu-ray', 'LG TV InputHdmi2',
        'Blu-ray Stop', 'Blu-ray TopMenu',
      ],
      ['LG TV PowerOff', 'Denon AV Receiver PowerOff', 'Blu-ray PowerOff'],
    ]);

  });

test('the LG TV tuned as the document states, three digits and no OK, where its catalogue entry sends the number and then OK',
  lab.skipUnless(DOCUMENT, SET, RUN), () => {

    const document = json(DOCUMENT);
    const lg = (document['devices'] as Json[]).find((one) => one['name'] === LG)!;

    assert.deepEqual(lg['channelTuning'], {
      fixedDigits: 3,
      start: [],
      finish: [],
      greaterTen: [],
      greaterHundred: [],
    });
    assert.deepEqual(lg['definition']['record']['channelTuning'], { finish: ['OK'] });

    const presses = named(heard());

    assert.deepEqual(presses[FIRST_FAVOURITE]!.slice(-3), ['LG TV 0', 'LG TV 0', 'LG TV 7']);
    assert.equal(presses.flat().filter((one) => one === 'LG TV OK').length, 0);

    // The control: the set with the LG TV tuned as its entry states predicts 7 and OK where the run heard 0, 0, 7.
    const asTheEntry = structuredClone(answersOf(SET));
    const list = answerAt(asTheEntry, '/DeviceList').resource as Json;
    const television = (list['DevicesWithFeatures'] as Json[]).find((one) => one['Device']['Model'] === 'OLED65G36LA')!;
    const tuning = (television['DeviceFeatures'] as Json[]).find((one) => one['__type'] === 'ChannelTuningFeature')!;

    assert.equal(tuning['FixedDigits'], 3);
    tuning['FixedDigits'] = null;
    tuning['FinishActions'] = [{
      __type: 'IRPressAction',
      Order: 0,
      Duration: null,
      IRCommandName: 'OK',
    }];

    assert.deepEqual(predicted(configurationOf(asTheEntry))[FIRST_FAVOURITE]!.slice(-2), ['LG TV 7', 'LG TV OK']);

    proves(18, ['harmony-touch'], ['docs/test-notes/harmony-touch.md#favourites-an-activitys-own-icon-and-a-sequence-at-a-start-28-november-2026']);

  });

test('the sequence at Watch a Blu-ray\'s start: Stop and TopMenu after the start\'s inputs, TopMenu 1212 ms after Stop, past the second its pause states',
  lab.skipUnless(DOCUMENT, SET, RUN), () => {

    const document = json(DOCUMENT);
    const bluRay = (document['activities'] as Json[]).find((one) => one['name'] === 'Watch a Blu-ray')!;
    const sequence = (bluRay['sequences'] as Json[]).find((one) => one['name'] === 'Test Sequence')!;

    // The start's one step runs the sequence by its name; the sequence's pause is in tenths of a second.
    assert.deepEqual(bluRay['start'], [{ sequence: sequence['name'] }]);
    assert.deepEqual(sequence['steps'], [{ device: 'Blu-ray', command: 'Stop' }, { pause: 10 }, { device: 'Blu-ray', command: 'TopMenu' }]);

    const step = (json(RUN) as Run).steps[1 + BLU_RAY]!;
    const presses = heard()[BLU_RAY]!;
    const at = (command: string): number => step.presses[presses.findIndex((names) => names.includes(`Blu-ray ${command}`))]!.atMs;

    assert.equal(at('TopMenu') - at('Stop'), 1212);

    proves(30, ['harmony-touch'], ['docs/test-notes/harmony-touch.md#favourites-an-activitys-own-icon-and-a-sequence-at-a-start-28-november-2026']);

  });

test('the press no code names is a short frame of six marks, 62.6 seconds before the start it sits in front of',
  lab.skipUnless(RUN), () => {

    // A record of what the monitor heard: the frame is named by no code of the set, so no function of ours gives it.
    const presses = (json(RUN) as Run).steps[1 + FIRST_FAVOURITE]!.presses;
    const marks = presses[0]!.frame.pulses.filter((one) => one.mark);

    assert.equal(marks.length, 6);
    assert.equal(Math.max(...marks.map((one) => one.us)), 203);
    assert.equal(presses[1]!.atMs - presses[0]!.atMs, 62582);

  });

test('the control: the other favourite predicts other digits, and the start without its sequence step predicts no Stop and TopMenu',
  lab.skipUnless(SET, RUN), () => {

    const presses = named(heard());
    const swapped: Action[] = ACTIONS.map((one) => ('favourite' in one ? { favourite: one.favourite === '7' ? '123' : '7' } : one));
    const other = predicted(configurationOf(answersOf(SET)), swapped);

    assert.notDeepEqual(other[FIRST_FAVOURITE], presses[FIRST_FAVOURITE]);
    assert.notDeepEqual(other[FIRST_FAVOURITE + 1], presses[FIRST_FAVOURITE + 1]);

    // The set as it was given, but for Watch a Blu-ray's start without the three actions its step was laid out as.
    const without = structuredClone(answersOf(SET));
    const list = answerAt(without, '/ActivityList').resource as Json;
    const bluRay = (list['Activities'] as Json[]).find((one) => one['Name'] === 'Watch a Blu-ray')!;

    assert.equal((bluRay['EnterActions'] as Json[]).length, 3);
    bluRay['EnterActions'] = [];

    const plain = predicted(configurationOf(without))[BLU_RAY]!;

    assert.deepEqual(plain, presses[BLU_RAY]!.slice(0, -2));
    assert.notDeepEqual(plain, presses[BLU_RAY]);

  });
