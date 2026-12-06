/**
 * A device state stated in a document, and a device's input sent on every start, on the Harmony Touch, as they ran
 * both ways: two documents of the test setup, each synced to the bench Touch and run on the infrared monitor.
 *
 * **What was run.** Two documents in the lab's `work/always-send-touch/`, the test setup's seven devices and five
 * activities with two changes made for the run: Watch a Blu-ray puts the LG TV on HDMI 1, as Watch TV does, and the
 * document states the LG TV's `Screen` state, the state its inputs set, with every value reached only on a change.
 * `touch-on-a-change.json` stops there and `touch-always-send.json` also states `alwaysSendInput` on the LG TV. Each
 * was synced through the unit's adoption record, the set its build delivered kept beside it as `.built-set.json`, and
 * each committed by the remote. On each the same five steps were run, the bench tests `irtests/done/touch-always-send-off.json`
 * and `touch-always-send-on.json`: the preamble, Off, Watch TV, Watch a Blu-ray while Watch TV runs, Off.
 *
 * **Why the first run is the proof that a stated state reaches the remote.** The LG TV's catalogue entry, which the
 * document carries as its definition, reaches every value of `Screen` on every write. With the entry's way, the
 * model of the remote's engine predicts HDMI 1 again on the switch to Watch a Blu-ray; with the document's, nothing
 * for it, since the television is on HDMI 1 already. The run without the setting heard nothing for it, so the remote
 * acted on the document's statement and not on the entry's.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The documents**: they differ in the setting alone; both state `Screen` with its ten values each reached only on
 *    a change, `setType` 2, where the entry they carry reaches the same ten on every write, `setType` 1.
 * 2. **The sets the remote was given**: they differ in the device list alone, content and tag. In both the LG TV's
 *    `Screen` reaches every value only on a change, `ActionSetType` 2, as the document states; HDMI 1's actions are
 *    one, the state set, without the setting, and two with it, the state forced to Antenna first and then set, the
 *    build of the setting the codec's test holds, `packages/config/test/compose/alwayssend.test.ts`.
 * 3. **Every press of both runs is named by the run's own set**, matched again here from its pulses, and each step is
 *    what the codec's model of the remote's engine predicts for that set, `families/harmony-touch/engine.ts`, code for
 *    code and in order: nothing on the first Off, the LG TV's and the Denon's power, the Denon's TV Audio and the LG
 *    TV's HDMI 1 on Watch TV, the three devices' power off on the last Off.
 * 4. **The switch to Watch a Blu-ray**: the Blu-ray's power on and the Denon's Blu-ray input both ways, and the LG
 *    TV's HDMI 1 between them with the setting on alone. Nothing of the forcing to Antenna was heard: no other code of
 *    the LG TV in that step.
 *
 * **The control** has two halves. The engine on the other run's set predicts that run's switch and not this one's.
 * And the set without the setting, with the LG TV's `Screen` put back to reach every value on every write, as the
 * entry states, predicts HDMI 1 on the switch, which the run did not hear.
 *
 * **What would have falsified it**: HDMI 1 heard on the switch without the setting, or missing with it; a code of the
 * forcing heard; a press no code of the run's set names; a step other than the engine's prediction.
 *
 * **What this does not show**: a stated state other than `Screen`, power or inputs stated in a document, which the
 * Touch's build takes from the catalogue alone, and any model but the Touch.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-touch.md`; the codec's test of the build,
 * `alwayssend.test.ts`; `touch-device-runs.test.ts`, whose way of naming a press by a set this follows. Logitech's client
 * was not consulted: the remote runs its own engine and the documents are ours. **Which architectures**: the Harmony
 * Touch on firmware 4.15.330, one unit, one run each way; its firmware reports 17 and Logitech's templates file it
 * under 18.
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

/** The two runs, each with its document, its set and its run file by lab name. */
const RUNS = {
  off: {
    document: 'touch_always_send_off_document',
    set: 'touch_always_send_off_set',
    run: 'touch_always_send_off_run',
  },
  on: {
    document: 'touch_always_send_on_document',
    set: 'touch_always_send_on_set',
    run: 'touch_always_send_on_run',
  },
} as const;
type Way = keyof typeof RUNS;

const ALL = Object.values(RUNS).flatMap((one) => [one.document, one.set, one.run]);

/** What each step after the preamble starts: Off, then two activities, then Off. */
const STARTS: readonly (string | undefined)[] = [undefined, 'Watch TV', 'Watch a Blu-ray', undefined];

/** The switch to Watch a Blu-ray, by its place in `STARTS`. */
const SWITCH = 2;

const LG = 'LG TV';

type Json = Record<string, any>;

const json = (name: string): Json => JSON.parse(new TextDecoder().decode(lab.require_(name))) as Json;
/** An answer of a set as the lab keeps it: the codec's answer and the tag it went with. */
type SetAnswer = harmonyTouch.SyncAnswer & { readonly etag: string };

const answersOf = (way: Way): SetAnswer[] => json(RUNS[way].set)['answers'] as SetAnswer[];
const runOf = (way: Way): Run => json(RUNS[way].run) as Run;

/** A set's documents, read. */
const configurationOf = (answers: readonly harmonyTouch.SyncAnswer[]): harmonyTouch.Configuration =>
  harmonyTouch.readConfiguration(harmonyTouch.documentsOfAnswers(answers as harmonyTouch.SyncAnswer[]));

/** The LG TV's record in a set's device list. */
function television(answers: readonly harmonyTouch.SyncAnswer[]): Json {

  const list = answers.find((one) => one.uri.endsWith('/DeviceList'))!.resource as Json;

  return (list['DevicesWithFeatures'] as Json[]).find((one) => one['Device']['Model'] === 'OLED65G36LA')!;

}

/** The LG TV's `Screen` state in a set: each value with how it is reached. */
function screenOf(answers: readonly harmonyTouch.SyncAnswer[]): Json {
  return (television(answers)['DeviceFeatures'] as Json[])
    .find((one) => one['__type'] === 'InternalStateFeature' && one['StateName'] === 'Screen')!;
}

/** HDMI 1's actions in a set, by order, kind, how the action sets, the state and the value. */
function hdmiOneActions(answers: readonly harmonyTouch.SyncAnswer[]): unknown[][] {

  const inputs = (television(answers)['DeviceFeatures'] as Json[]).find((one) => one['__type'] === 'InputFeature')!['Inputs'] as Json[];
  const actions = inputs.find((one) => one['InputName'] === 'HDMI 1')!['Actions'] as Json[];

  return actions.map((one) => [one['Order'], one['__type'], one['DevActionType'], one['StateName'], one['StateValue']]);

}

/** What the engine sends for each step after the preamble, `device command`. */
function predicted(answers: readonly harmonyTouch.SyncAnswer[]): string[][] {

  const engine = new BenchTouchEngine(configurationOf(answers), TIMING.low);

  return STARTS.map((name) => {
    const sent = engine.start(name).map((one) => `${one.device} ${one.command}`);
    engine.idle();
    return sent;
  });

}

/** Each step's presses after the preamble, named by a set: every name the press's opening frame has there. */
function heard(way: Way, set: Way = way): string[][][] {

  const name = RUNS[set].set;
  const book = new CodeBook((one) => (one === name ? lab.require_(name) : undefined), [], undefined, [name]);

  return runOf(way).steps.slice(1).map((step) => step.presses.map((press) => [...new Set(book
    .match(press.frame.pulses)
    .filter((one) => one.opening)
    .map((one) => `${one.device} ${one.command}`))]));

}

/** Whether each step's presses are the predicted sends, one for one and in order. */
const agrees = (presses: string[][][], expected: string[][]): boolean[] => expected
  .map((sends, at) => presses[at]!.length === sends.length && sends.every((one, k) => presses[at]![k]!.includes(one)));

test('the two documents differ in the LG TV\'s alwaysSendInput alone, and both state its Screen reached only on a change, where its entry reaches it on every write',
  lab.skipUnless(RUNS.off.document, RUNS.on.document), () => {

    const off = json(RUNS.off.document);
    const on = json(RUNS.on.document);
    const lgOf = (document: Json): Json => (document['devices'] as Json[]).find((one) => one['name'] === LG)!;

    assert.equal(lgOf(on)['alwaysSendInput'], true);
    assert.equal('alwaysSendInput' in lgOf(off), false);

    // The same setting as the setup's reader opens the two documents, the reader every build starts from.
    const opened = [on, off].map((document) => recipe.open(document).devices.find((one) => one.name === LG)?.alwaysSendInput);

    assert.deepEqual(opened, [true, undefined]);

    const without = {
      ...on,
      devices: (on['devices'] as Json[]).map((one) => {
        const { alwaysSendInput: _stated, ...rest } = one;
        return rest;
      }),
    };

    assert.deepEqual(without, off);

    // Stated: ten values, each reached one way, only on a change. The entry: the same ten, each on every write.
    const stated = lgOf(off)['states']['Screen']['values'] as Json[];
    const entry = lgOf(off)['definition']['record']['states']['Screen']['values'] as Json[];

    assert.deepEqual(stated.map((one) => one['name']), entry.map((one) => one['name']));
    assert.equal(stated.length, 10);
    assert.deepEqual(stated.map((one) => (one['select'] as Json[]).map((way) => way['setType'])), Array(10).fill([2]));
    assert.deepEqual(entry.map((one) => (one['select'] as Json[]).map((way) => way['setType'])), Array(10).fill([1]));

  });

test('the sets differ in the device list alone; both reach the LG TV\'s Screen only on a change, and HDMI 1 forces it elsewhere first with the setting alone',
  lab.skipUnless(RUNS.off.set, RUNS.on.set), () => {

    const off = answersOf('off');
    const on = answersOf('on');

    assert.deepEqual(on.map((one) => one.uri), off.map((one) => one.uri));

    const resource = (one: harmonyTouch.SyncAnswer): string => one.uri.slice(one.uri.lastIndexOf('/') + 1);
    const changed = on.filter((one, at) => !isDeepStrictEqual(one.resource, off[at]!.resource)).map(resource);
    const retagged = on.filter((one, at) => one.etag !== off[at]!.etag).map(resource);

    assert.deepEqual([changed, retagged], [['DeviceList'], ['DeviceList']]);

    for (const answers of [off, on]) {

      const values = screenOf(answers)['StateValues'] as Json[];

      assert.equal(values.length, 10);
      assert.deepEqual(values.map((one) => one['ActionSetType']), Array(10).fill(2));

    }

    assert.deepEqual(hdmiOneActions(off), [[0, 'IRDevAction', 2, 'Screen', 'HDMI1']]);
    assert.deepEqual(hdmiOneActions(on), [
      [0, 'IRDevAction', 1, 'Screen', 'Antenna'],
      [1, 'IRDevAction', 2, 'Screen', 'HDMI1'],
    ]);

  });

for (const way of ['off', 'on'] as const) {

  test(`with the setting ${way}, every press is named by the run's set, step by step as the engine predicts for it`,
    lab.skipUnless(RUNS[way].set, RUNS[way].run), () => {

      const run = runOf(way);

      assert.deepEqual(run.steps.map((step) => step.instruction), [
        'Off the cable, point at the Flirc',
        'Off, wait until the remote is done',
        'Watch TV, wait until the remote is done',
        'Watch a Blu-ray, wait until the remote is done',
        'Off, wait until the remote is done',
      ]);
      assert.deepEqual(run.steps[0]!.presses, []);

      const presses = heard(way);
      const expected = predicted(answersOf(way));

      assert.ok(presses.flat().every((names) => names.length > 0), 'every press a code of the set');
      assert.deepEqual(agrees(presses, expected), STARTS.map(() => true));

      // Two names of one code are the Denon's power and its main zone's, which its definition gives alike.
      assert.deepEqual(expected.filter((_, at) => at !== SWITCH), [
        [],
        ['LG TV PowerOn', 'Denon AV Receiver PowerOn', 'Denon AV Receiver InputTVAudio', 'LG TV InputHdmi1'],
        ['LG TV PowerOff', 'Denon AV Receiver PowerOff', 'Blu-ray PowerOff'],
      ]);

    });

}

test('on the switch to Watch a Blu-ray the LG TV\'s HDMI 1 is heard with the setting on and not with it off, the Blu-ray\'s power on and the Denon\'s Blu-ray input both ways',
  lab.skipUnless(...ALL), () => {

    const first = (presses: string[][]): string[] => presses.map((names) => names[0]!);

    assert.deepEqual(first(heard('off')[SWITCH]!), ['Blu-ray PowerOn', 'Denon AV Receiver InputBlu-ray']);
    assert.deepEqual(first(heard('on')[SWITCH]!), ['Blu-ray PowerOn', 'LG TV InputHdmi1', 'Denon AV Receiver InputBlu-ray']);

    // Nothing of the forcing to Antenna: the LG TV's one code in that step is HDMI 1.
    assert.deepEqual(heard('on')[SWITCH]!.flat().filter((one) => one.startsWith(`${LG} `)), ['LG TV InputHdmi1']);

    proves(95, ['harmony-touch'], ['docs/test-notes/harmony-touch.md#a-stated-device-state-and-a-devices-input-sent-on-every-start-heard-both-ways-28-november-2026']);

  });

test('the control: the other run\'s set predicts the other switch, and the set without the setting, its Screen reached on every write as the entry states, predicts HDMI 1 there',
  lab.skipUnless(RUNS.off.set, RUNS.on.set, RUNS.off.run, RUNS.on.run), () => {

    const other = { off: 'on', on: 'off' } as const;

    for (const way of ['off', 'on'] as const) {
      assert.deepEqual(agrees(heard(way, other[way]), predicted(answersOf(other[way]))), STARTS.map((_, at) => at !== SWITCH), way);
    }

    // The set the remote held without the setting, but for its Screen as the entry reaches it, on every write.
    const asTheEntry = structuredClone(answersOf('off'));

    for (const value of screenOf(asTheEntry)['StateValues'] as Json[]) value['ActionSetType'] = 1;

    assert.deepEqual(predicted(answersOf('off'))[SWITCH], ['Blu-ray PowerOn', 'Denon AV Receiver InputBlu-ray']);
    assert.deepEqual(predicted(asTheEntry)[SWITCH], ['Blu-ray PowerOn', 'LG TV InputHdmi1', 'Denon AV Receiver InputBlu-ray']);

  });
