/**
 * A command held for two seconds by a device's power off, the favourites' list where they are reordered and removed,
 * a favourite stated as `07` tapped, and the remote's own favourites put back, on the Harmony Touch, as they ran: two
 * documents synced to the bench Touch and three runs on the infrared monitor.
 *
 * **What a held press is here.** A command's `sending` may state `holdMs`, how long one press keeps sending it. On the
 * Touch the document's build writes it into the action that sends the command, its `Duration`, and the remote repeats
 * the code's frame for that long. The Blu-ray's codes are Sony 20 bit, whose press is three frames 45 ms apart, so a
 * press of two seconds is some forty frames where a plain press is three.
 *
 * **What was run.** First the lab's `work/chapter7-bench/touch-chapter7.json`: the document the unit held before,
 * `work/learned-touch/touch-learned-held.json`, with two changes. The Blu-ray's PowerOff held for 2000 ms, its own
 * screen stated as the one the build derives without PowerOff, so the power off of an activity is the one place that
 * sends it; and the LG TV's favourite channels stated again as `7` named News, `123` and `07`, as the features run had
 * them. Synced through the unit's adoption record with `syncDocument`, the set its build delivered kept beside it as
 * `.built-set.json`, and committed by the remote. The bench tests `irtests/done/touch-command-hold.json`: Watch a
 * Blu-ray, Off, and a look at the Blu-ray's own page; and `touch-favourites-names-and-07.json`: Off, a look at the list
 * where favourites are reordered and removed, the favourite `07`, Off. Then `work/chapter7-bench/touch-favourites-back.json`,
 * the document before with its favourites left out, synced the same way with the favourites the adoption record holds
 * put back, and `touch-own-favourites-back.json`, a look at the favourites.
 *
 * **What a run holds and what the log adds**: a run keeps a press as its first frame and counts the frames after it as
 * `repeats`, and the person at the bench may type a note on a step, kept as the step's `problem`; the monitor's log of
 * the session keeps every frame, one log for every run of the session, `reads/20261204T1218Z-ir-monitor.jsonl`.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The documents.** The first differs from the one before in the Blu-ray alone, its PowerOff's `holdMs` and its
 *    screen of thirteen entries without PowerOff, and in the favourites; the second differs from the one before in
 *    leaving the favourites out.
 * 2. **The sets.** The first differs from the set before in the device list, the key maps and the two favourites
 *    documents: the Blu-ray's power off action lasts 2000 ms where the set before's states none, its page lists thirteen
 *    entries where the set before's fourteen held PowerOff, and no key map of the set presses its PowerOff; its two
 *    favourites documents are the features run's, equal as JSON. The second set is the set before with three
 *    favourites documents of the remote's own, five channels in each list.
 * 3. **The syncs**, read from their journals and the answerer's records: each read the power source as `usb`, finished
 *    and was written; each handed nothing up, read eight request lists and answered the six documents with the device
 *    list and the key maps 200 and the rest 304. The first answered the user's and the device's favourites 200 and the
 *    service's 304, the put back all three 200.
 * 4. **The held press**: Off sent the Blu-ray's PowerOff as forty four frames, one frame repeated, the receiver's last
 *    start 1908.8 ms after the first at one Off and 1909.9 at the other, 44.4 ms apart on average; by the host's clock
 *    1934 and 1944 ms. The Blu-ray's PowerOn, untuned, sent three. Each step is what the codec's model of the remote's
 *    engine predicts for the set, code for code and in order, and it predicts the PowerOff with its hold of 2000 ms.
 * 5. **The favourite `07`**, tapped from Off, started Watch TV and sent 0, 0 and 7 to the LG TV, as the engine predicts.
 *
 * **What the person at the bench typed, held by the runs as notes and by nothing else**: on the Blu-ray's page "geen
 * poweroff"; in the list where favourites are reordered and removed "7 123 07", the first row typed as its number where
 * the prediction written for the run said it would show the name News; on the favourite's step a note that stops after
 * its first words, kept as typed; on the last Off that Off had been sent in the step before; after the put back "back to
 * normal met plaatjes".
 *
 * **Kept as found.** The hold run's first step holds the Off of an activity that had all three devices on before the
 * start of Watch a Blu-ray: the LG TV's, the Denon's and the Blu-ray's PowerOff, held, then the start. The run records no
 * press of Off and not what the remote ran before it, so the step is held to the engine's Off of Watch a Blu-ray and then
 * its start from off. The favourites run's step for `07` ends with the LG TV's and the Denon's PowerOff, the engine's Off
 * of Watch TV, and its last step holds seven short frames of 5 to 29 durations that no code of the set names.
 *
 * **The controls**: the set before, whose power off action states no duration and whose page holds PowerOff; the
 * Blu-ray's untuned PowerOn heard in the same run as three frames.
 *
 * **What would have falsified it**: the PowerOff heard as three frames, or held well short of or past the two seconds;
 * a step another than the engine's; a sync answering another document 200.
 *
 * **What this does not show**: how the Blu-ray player answers a power off held two seconds, since no player was at the
 * bench; the favourites' tiles after the first sync, not looked at in these runs; which channels the remote's own
 * favourites are, which the set holds and this file does not name. **Which architectures**: the Harmony Touch on
 * firmware 4.15.330, one unit; its firmware reports 17 and Logitech's templates file it under 18.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-touch.md`; `touch-features-runs.test.ts`
 * and `touch-always-send-runs.test.ts`, whose ways of reading a set and naming a press this follows; the codec's model of
 * the engine, `families/harmony-touch/engine.ts`. Logitech's client was not consulted: the remote runs its own engine and
 * the documents are ours.
 *
 * The sets, the journals and the answerer's records hold tags and the account's numbers: this file asserts equalities,
 * counts and names and prints none of them.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

// The Node entry, for what the core asks its loader for.
import { recipe } from '@freeharmony-sdk/config/node';
import { harmonyTouch } from '@freeharmony-sdk/config/build';
import * as lab from '@freeharmony-sdk/lab';
import {
  answersOfRule,
  list,
  ruleOfRun,
  written,
} from '@freeharmony-sdk/testkit/touch-recording';
import { prepareSet } from '@freeharmony-sdk/remote/write';
import { answerOf } from '@freeharmony-sdk/remote/internal';

import { CodeBook, sameFrame } from '../../src/irmonitor.ts';
import { BenchTouchEngine, TIMING } from '../../src/touchbench.ts';
import {
  framesInSteps,
  framesOfPress,
  framesOfStep,
  hostMs,
  loggedFrames,
  ms,
  pace,
  runOf,
  startsOf,
  text,
} from '../harmony-600-650-700/runs650.ts';

const DOCUMENT = 'touch_hold_document';
const SET = 'touch_hold_set';
const BEFORE = 'touch_learned_held_document';
const BEFORE_SET = 'touch_learned_held_set';
const FEATURES_SET = 'touch_features_set';
const BACK = 'touch_favourites_back_document';
const BACK_SET = 'touch_favourites_back_set';
const HOLD_RUN = 'touch_hold_run';
const NAMES_RUN = 'touch_favourites_names_run';
const BACK_RUN = 'touch_favourites_back_run';
const LOG = 'tuned_and_help_monitor_log';

/** The two syncs, by the prefix of their names in the lab. */
const SYNCS = ['touch_hold', 'touch_favourites_back'] as const;
/** The set each of the two syncs delivered, which the answerer's rule answers its lists with. */
const SET_OF_SYNC: Readonly<Record<typeof SYNCS[number], string>> = {
  touch_hold: SET,
  touch_favourites_back: BACK_SET,
};

const BLU_RAY = 'Blu-ray';

/** The Blu-ray's PowerOff and PowerOn, as the run decodes their first frames. */
const POWER_OFF = 'f4b47';
const POWER_ON = '74b47';

type Json = Record<string, any>;

const json = (name: string): Json => JSON.parse(text(name)) as Json;

/** An answer of a set as the lab keeps it: the codec's answer and the tag it went with. */
type SetAnswer = harmonyTouch.SyncAnswer & { readonly etag: string };

const answersOf = (name: string): SetAnswer[] => json(name)['answers'] as SetAnswer[];

/** A set's documents, read. */
const configurationOf = (answers: readonly harmonyTouch.SyncAnswer[]): harmonyTouch.Configuration =>
  harmonyTouch.readConfiguration(harmonyTouch.documentsOfAnswers(answers as harmonyTouch.SyncAnswer[]));

/**
 * An address told by what it is and not by whose: a document by the last part of its path, a favourites document by
 * its kind, a picture as a picture. The addresses carry the account's numbers, which an assertion's message would print.
 */
function placeOf(uri: string): string {

  if (uri.startsWith('content://')) return `favourites ${uri.split(/[/;]/)[3]}`;
  if (uri.startsWith('harmony://')) return uri.split('?')[0]!.split('/').at(-1)!;

  return 'picture';

}

/** The places whose resource differs between two sets, each set read as a map from address to resource. */
function differing(one: readonly SetAnswer[], other: readonly SetAnswer[]): string[] {

  const there = new Map(other.map((answer) => [answer.uri, answer.resource]));

  return one
    .filter((answer) => !there.has(answer.uri) || !isDeepStrictEqual(answer.resource, there.get(answer.uri)))
    .map((answer) => placeOf(answer.uri));

}

/** The answer at an address of a set, by what the address ends in. */
function answerAt(answers: readonly SetAnswer[], ending: string): SetAnswer {

  const found = answers.filter((one) => one.uri.endsWith(ending));
  assert.equal(found.length, 1, `one answer ends in ${ending}`);

  return found[0]!;

}

/** A device's power actions in a set's device list, by the device's name. */
function powerOf(answers: readonly SetAnswer[], device: string): Json {

  const devices = answerAt(answers, '/DeviceList').resource as Json;
  const found = (devices['DevicesWithFeatures'] as Json[]).find((one) => one['Device']['Name'] === device)!;

  return (found['DeviceFeatures'] as Json[]).find((one) => one['__type'] === 'PowerFeature')!;

}

/** The labels of a device's own page in a set, and how many key maps of the set press its PowerOff. */
function pageOf(answers: readonly SetAnswer[], device: string): { labels: string[]; pressingPowerOff: number } {

  const configuration = configurationOf(answers);
  const id = configuration.devices.find((one) => one.name === device)!.id;
  const page = configuration.maps.find((map) => map.owner?.kind === 'device' && map.owner.id === id)!;
  const presses = (binding: { press?: unknown; longPress?: unknown }): boolean => [binding.press, binding.longPress]
    .some((one) => (one as { deviceId?: string; commandName?: string } | undefined)?.deviceId === id
      && (one as { commandName?: string }).commandName === 'PowerOff');
  const pressingPowerOff = configuration.maps
    .filter((map) => [...map.buttons, ...map.entries.values()].some(presses))
    .length;

  // An entry with no label would read as '' here; every entry of these pages has one.
  return { labels: [...page.entries.values()].map((entry) => entry.label ?? ''), pressingPowerOff };

}

/** The list a favourites document nests under one key on each of `levels` levels, as `touch-features-runs` reads it. */
function onlyBelow(
  document: Json,
  field: string,
  levels: number,
  name: string,
): Json[] {

  let at = document[field] as Json;

  for (let k = 0; k < levels; k += 1) {
    const keys = Object.keys(at);
    assert.equal(keys.length, 1, 'one key on each level');
    at = at[keys[0]!] as Json;
  }

  return at[name] as Json[];

}

/** A run's steps, each press named by a set: the first name its opening frame has there, '' where none. */
function named(set: string, run: string): string[][] {

  const book = new CodeBook((one) => (one === set ? lab.require_(set) : undefined), [], undefined, [set]);

  return runOf(run).steps.map((step) => step.presses.map((press) => book
    .match(press.frame.pulses)
    .filter((one) => one.opening)
    .map((one) => `${one.device} ${one.command}`)[0] ?? ''));

}

/** What the engine sends, `device command`, through a row of starts, Off as `undefined`, and favourites tapped. */
function predicted(
  configuration: harmonyTouch.Configuration,
  actions: readonly ({ readonly start: string | undefined } | { readonly favourite: string })[],
): string[][] {

  const engine = new BenchTouchEngine(configuration, TIMING.low);

  return actions.map((action) => {
    const sent = 'favourite' in action ? engine.favourite('Watch TV', action.favourite) : engine.start(action.start);
    engine.idle();
    return sent.map((one) => `${one.device} ${one.command}`);
  });

}

test('the first document is the one before with the Blu-ray\'s PowerOff held two seconds, its page without it, and the favourites; the second the one before without favourites',
  lab.skipUnless(DOCUMENT, BEFORE, BACK), () => {

    const document = json(DOCUMENT);
    const before = json(BEFORE);
    const back = json(BACK);
    const changed = (one: Json, other: Json): string[] => Object
      .keys({ ...one, ...other })
      .filter((key) => !isDeepStrictEqual(one[key], other[key]));

    assert.deepEqual(changed(document, before), ['about', 'devices', 'favourites']);
    assert.deepEqual(changed(back, before), ['about', 'favourites']);

    // The Blu-ray alone of the devices, in its commands and its screen.
    const devices = document['devices'] as Json[];
    const devicesBefore = before['devices'] as Json[];
    const bluRay = devices.find((one) => one['name'] === BLU_RAY)!;
    const bluRayBefore = devicesBefore.find((one) => one['name'] === BLU_RAY)!;

    assert.deepEqual(devices.filter((one, at) => !isDeepStrictEqual(one, devicesBefore[at])).map((one) => one['name']), [BLU_RAY]);
    assert.deepEqual(changed(bluRay, bluRayBefore), ['screen', 'commands']);
    assert.deepEqual(bluRay['commands'], { PowerOff: { sending: { holdMs: 2000 } } });
    assert.deepEqual([(bluRay['screen'] as Json[]).length, (bluRay['screen'] as Json[]).some((one) => one['command'] === 'PowerOff')], [13, false]);

    // The favourites: the LG TV's three again in the first; none stated before; left out of the second.
    assert.deepEqual(document['favourites'], [{ device: 'LG TV', channels: [{ channel: '7', name: 'News' }, '123', '07'] }]);
    assert.deepEqual(before['favourites'], [{ device: 'LG TV', channels: [] }]);
    assert.equal('favourites' in back, false);

    // The same hold and favourites as the setup's reader opens the documents, the reader every build starts from.
    const opened = recipe.open(document);
    const held = opened.devices.find((one) => one.name === BLU_RAY)?.commands?.['PowerOff']?.sending?.holdMs;

    assert.deepEqual(
      [held, opened.favourites, recipe.open(before).favourites, recipe.open(back).favourites],
      [2000, document['favourites'], before['favourites'], undefined],
    );

  });

test('the first set holds the Blu-ray\'s power off held 2000 ms, its page without PowerOff and the features run\'s favourites; the second is the set before with the remote\'s own favourites',
  lab.skipUnless(SET, BEFORE_SET, FEATURES_SET, BACK_SET), () => {

    const set = answersOf(SET);
    const before = answersOf(BEFORE_SET);
    const back = answersOf(BACK_SET);

    assert.deepEqual(differing(set, before), ['DeviceList', 'MapList', 'favourites user', 'favourites device']);

    // The power off action lasts two seconds; before, it stated no duration. The power on is untouched.
    const actions = (answers: readonly SetAnswer[], field: string): Json[] => powerOf(answers, BLU_RAY)[field] as Json[];

    assert.deepEqual(actions(set, 'PowerOffActions').map((one) => [one['IRCommandName'], one['Duration']]), [['PowerOff', 2000]]);
    assert.deepEqual(actions(before, 'PowerOffActions').map((one) => [one['IRCommandName'], one['Duration']]), [['PowerOff', null]]);
    assert.deepEqual(actions(set, 'PowerOnActions'), actions(before, 'PowerOnActions'));

    // The page: thirteen entries without PowerOff, where the set before's fourteen held it; no key map presses it.
    const page = pageOf(set, BLU_RAY);
    const pageBefore = pageOf(before, BLU_RAY);

    assert.deepEqual([page.labels.length, page.labels.includes('PowerOff'), page.pressingPowerOff], [13, false, 0]);
    assert.deepEqual([pageBefore.labels.length, pageBefore.labels.includes('PowerOff')], [14, true]);
    assert.deepEqual(pageBefore.labels.filter((one) => one !== 'PowerOff'), page.labels);

    // The favourites documents are the features run's: three stations, the first named News, each added by hand.
    const content = (answers: readonly SetAnswer[]): SetAnswer[] => answers.filter((one) => one.uri.startsWith('content://'));

    assert.deepEqual(content(set), content(answersOf(FEATURES_SET)));

    // The put back: the set before, but for the three favourites documents of the remote's own.
    assert.deepEqual(differing(back, before), ['favourites device', 'favourites service', 'favourites user']);
    assert.deepEqual(differing(before, back), ['favourites user', 'favourites device']);

    const user = content(back).find((one) => one.uri.startsWith('content://1.0/user'))!.resource as Json;
    const stations = onlyBelow(user, 'preferences', 2, 'stations');
    const device = content(back).find((one) => one.uri.startsWith('content://1.0/device'))!.resource as Json;
    const dials = onlyBelow(device, 'services', 1, 'dialPositions');

    assert.deepEqual([stations.length, dials.length], [5, 5]);
    assert.deepEqual(dials.map((one) => one['station']), stations.map((one) => one['id']));

  });

test('each sync read the power source as usb, handed nothing up, answered the device list and the key maps 200 and the rest 304, finished and was written; the favourites 200, 200, 304 and then 200 three times',
  lab.skipUnless(...SYNCS.flatMap((prefix) => [
    SET_OF_SYNC[prefix],
    `${prefix}_journal`,
    `${prefix}_sync_outcome`,
    `${prefix}_sync_list_1`,
    `${prefix}_sync_answers_1`,
    `${prefix}_sync_favourites_user`,
    `${prefix}_sync_favourites_device`,
    `${prefix}_sync_favourites_service`,
  ])), () => {

    const documents = ['ActivityList', 'DeviceList', 'MapList', 'Context', 'Settings', 'ProtocolList'];

    for (const prefix of SYNCS) {

      const journal = text(`${prefix}_journal`).split('\n');

      assert.ok(journal[0]!.endsWith(' --commit'), `${prefix}: the committed sync's journal`);
      assert.deepEqual(['sync: power source, usb', 'sync: finished', 'sync: written, the remote new-configuration']
        .map((line) => journal.includes(line)), [true, true, true], prefix);

      const outcome = json(`${prefix}_sync_outcome`);

      assert.deepEqual(
        [outcome['ending'], outcome['acted'], outcome['lists'], (outcome['handedUp'] as unknown[]).length, (outcome['favouritesAsked'] as unknown[]).length],
        ['finished', true, 8, 0, 3],
        prefix,
      );

      // The six documents asked for with the tags the remote holds, and answered.
      const asked = list(`${prefix}_sync_list_1`);
      const answered = written(`${prefix}_sync_answers_1`);

      // Each answer the one the answerer's own rule, `answerOf`, gives its request with the sync's set through the
      // gate; the statuses below are the second end, in this file's words.
      assert.deepEqual(answered, answersOfRule(asked, ruleOfRun(SET_OF_SYNC[prefix], prepareSet, answerOf), prefix), prefix);

      assert.deepEqual(asked.map((one) => [one.verb, placeOf(one.uri), 'etag' in one]), documents.map((one) => ['get', one, true]), prefix);
      assert.deepEqual(answered.map((one) => [placeOf(one.uri), one.statusCode]), [
        ['ActivityList', '304'],
        ['DeviceList', '200'],
        ['MapList', '200'],
        ['Context', '304'],
        ['Settings', '304'],
        ['ProtocolList', '304'],
      ], prefix);

    }

    // Answered in all: seventeen at the first, twenty two at the put back.
    assert.deepEqual(SYNCS.map((prefix) => json(`${prefix}_sync_outcome`)['answered']), [17, 22]);

    const favourites = (prefix: string): string[][] => ['user', 'device', 'service']
      .map((kind) => written(`${prefix}_sync_favourites_${kind}`).map((one) => `${placeOf(one.uri)} ${one.statusCode}`));

    assert.deepEqual(favourites('touch_hold'), [['favourites user 200'], ['favourites device 200'], ['favourites service 304']]);
    assert.deepEqual(favourites('touch_favourites_back'), [['favourites user 200'], ['favourites device 200'], ['favourites service 200']]);

  });

test('Off sent the Blu-ray\'s PowerOff as forty four frames over about 1.9 seconds, where its PowerOn sent three, each step as the engine predicts with the hold of 2000 ms',
  lab.skipUnless(SET, HOLD_RUN, LOG), () => {

    const run = runOf(HOLD_RUN);
    const log = loggedFrames(LOG);

    assert.deepEqual(run.steps.map((step) => [step.instruction, step.problem]), [
      ['Off the cable, point at the Flirc', undefined],
      ['Watch a Blu-ray, wait until the remote is done', undefined],
      ['Off, wait until the remote is done', undefined],
      ['Devices → Blu-ray, look for PowerOff on its page', 'geen poweroff'],
    ]);
    assert.ok(run.steps.every((step) => step.reached), 'every step reached');

    // The engine: the Off of Watch a Blu-ray, the start from off, its Off again; the run records no state before it.
    const engine = new BenchTouchEngine(configurationOf(answersOf(SET)), TIMING.low);

    engine.start('Watch a Blu-ray');
    engine.idle();

    const off = engine.start(undefined);
    engine.idle();

    const start = engine.start('Watch a Blu-ray');
    engine.idle();

    const name = (one: { device: string; command: string }): string => `${one.device} ${one.command}`;

    assert.deepEqual(off.map((one) => [name(one), one.holdMs]), [
      ['LG TV PowerOff', undefined],
      ['Denon AV Receiver PowerOff', undefined],
      ['Blu-ray PowerOff', 2000],
    ]);
    assert.deepEqual(named(SET, HOLD_RUN), [[], [...off, ...start].map(name), off.map(name), []]);

    // Each PowerOff: one press of forty three repeats, forty four frames of one shape in the log.
    for (const at of [1, 2]) {

      const press = run.steps[at]!.presses.find((one) => one.frame.number === POWER_OFF)!;
      const frames = framesOfPress(log, press);
      const starts = startsOf(frames);

      assert.deepEqual([press.repeats, frames.length], [43, 44], run.steps[at]!.instruction);
      assert.ok(frames.every((one) => sameFrame(frames[0]!.pulses, one.pulses)), 'one frame repeated');
      assert.equal(ms(pace(starts, 0)), 44.4);

    }

    const spans = [1, 2].map((at) => framesOfPress(log, run.steps[at]!.presses.find((one) => one.frame.number === POWER_OFF)!));

    assert.deepEqual(spans.map((frames) => ms(startsOf(frames).at(-1)!)), [1908.8, 1909.9]);
    assert.deepEqual(spans.map((frames) => hostMs(frames.at(-1)!) - hostMs(frames[0]!)), [1934, 1944]);

    // The control: the Blu-ray's PowerOn, untuned, three frames.
    const powerOn = run.steps[1]!.presses.find((one) => one.frame.number === POWER_ON)!;

    assert.deepEqual([powerOn.repeats, framesOfPress(log, powerOn).length], [2, 3]);

    // Nothing else in the log inside the run's steps; the look at the page sent nothing.
    assert.deepEqual(framesInSteps(log, run), [0, 74, 52, 0]);

  });

test('the favourites\' list showed 7, 123 and 07 by the note typed, and the favourite 07 from Off started Watch TV and sent 0, 0 and 7, as the engine predicts',
  lab.skipUnless(SET, NAMES_RUN, LOG), () => {

    const run = runOf(NAMES_RUN);
    const log = loggedFrames(LOG);

    assert.deepEqual(run.steps.map((step) => [step.instruction, step.problem]), [
      ['Off the cable, point at the Flirc', undefined],
      ['Off', undefined],
      ['Open the list where favourites are reordered and removed, read each row', '7 123 07'],
      ['Favourites → 07, wait until the remote is done', 'De nederlandse tekst was niet echt goed:'],
      ['Off, wait until the remote is done', 'Off was al bij 4. verstuurd.'],
    ]);
    assert.ok(run.steps.every((step) => step.reached), 'every step reached');

    // The step for 07 holds the favourite and then the Off of Watch TV; the last step holds frames no code names.
    const expected = predicted(configurationOf(answersOf(SET)), [{ start: undefined }, { favourite: '07' }, { start: undefined }]);

    assert.deepEqual(expected, [
      [],
      ['LG TV PowerOn', 'Denon AV Receiver PowerOn', 'Denon AV Receiver InputTVAudio', 'LG TV InputHdmi1', 'LG TV 0', 'LG TV 0', 'LG TV 7'],
      ['LG TV PowerOff', 'Denon AV Receiver PowerOff'],
    ]);
    assert.deepEqual(named(SET, NAMES_RUN), [[], [], [], [...expected[1]!, ...expected[2]!], Array(7).fill('')]);

    // The last step's seven frames: short, one a press, decoded as no number.
    const last = run.steps[4]!.presses;

    assert.deepEqual(last.map((press) => [press.repeats, press.frame.number]), Array(7).fill([0, undefined]));
    assert.deepEqual(framesOfStep(log, run, 4).map((one) => one.pulses.length), [11, 29, 13, 7, 5, 11, 7]);
    assert.deepEqual(framesInSteps(log, run), [0, 0, 0, 27, 7]);

  });

test('the put back\'s run is a look at the favourites, noted as back to normal with pictures, and sent nothing',
  lab.skipUnless(BACK_RUN, LOG), () => {

    const run = runOf(BACK_RUN);

    assert.deepEqual(run.steps.map((step) => [step.instruction, step.problem, step.presses.length]), [
      ['Off the cable', undefined, 0],
      ['Favourites, look at the tiles', 'back to normal met plaatjes', 0],
    ]);
    assert.deepEqual(framesInSteps(loggedFrames(LOG), run), [0, 0]);

  });
