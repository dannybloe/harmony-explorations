/**
 * A device's input sent on every start, on a Harmony 650, as it ran both ways: the test setup with
 * `alwaysSendInput` stated on the Plasma and the same setup without it, each synced to the bench unit and run on the
 * infrared monitor.
 *
 * **What was run.** Two documents in the lab's `work/always-send-650/`, the test setup's seven devices and five
 * activities, differing in one field: `h650-always-send.json` states `alwaysSendInput` on the Plasma and `h650-plain.json`
 * does not. Each was synced through the unit's adoption record, the first and then the second, each build kept beside
 * its document as `.built.bin` and each sync's journal beside it. On each the same five steps were run, the bench tests
 * `irtests/done/650-always-send-input.json` and `650-always-send-input-control.json`: the preamble, All Off, Watch a
 * Movie, Watch a Movie again while it runs, All Off. Watch a Movie starts Film kijken, which puts the Plasma on HDMI 2
 * and the Denon on Media Player. The Plasma's inputs set a state its catalogue entry sends only when the value changes,
 * and the Denon's inputs each send a code of their own.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The documents differ in that one field alone**, read as JSON.
 * 2. **The builds differ, in what a start reads, in the Plasma's input alone.** Of the 57 records of the state variable
 *    table, one differs in its moves: nine moves, each from any value in the build with the setting and from a changed
 *    value in the other, the same values and the same lists. Two more differ in their starting value and nothing else:
 *    the second and the minute of the moment the build was stamped, which each sync's journal states, a field the
 *    journal writes and a byte the build holds.
 * 3. **Every press of both runs is a code the run's own build stores, in the order the build's walk predicts**, the
 *    takeover's model of the remote, `takeovermodel.ts`, which reads the configuration's moves and keeps which devices
 *    are on: the first start's five codes, the second press's codes, All Off's three, and nothing in the preamble or the
 *    first All Off, where everything was off. Each press is matched again here from its pulses against the build alone,
 *    so the monitor's names take no part, and named again by the document's own definitions through the codec's
 *    reading of a catalogue command, `documentcodes.ts`.
 * 4. **The second press of Watch a Movie**: with the setting, the Plasma's HDMI 2 and then the Denon's Media Player;
 *    without, the Denon's Media Player alone. That is the setting, heard both ways on one unit.
 *
 * **The control** walks each run's steps on the other build: it predicts the same codes at every step but the second
 * press, where it predicts the other run's.
 *
 * **The stored verdict of the first run's second press says one expectation failed, and it is not the remote's.** The
 * bench test listed the Denon's Media Player before the Plasma's HDMI 2; the remote sent the Plasma's first, which is
 * the order the walk predicts, and the test file was corrected after the run. This file reads no stored verdict.
 *
 * **What would have falsified it**: the Plasma's HDMI 2 missing from the second press with the setting, or heard there
 * without it; a press no code of the run's build matches, or in another order than the walk's; a difference between the
 * builds' state machines beyond the Plasma's input and the moment stamped.
 *
 * **What this does not show**: a device whose input is stepped or reached by a held key, which the check refuses; any
 * model but the 650; and where the firmware fires a move from any value on the 650's application 0.4, which is read on
 * the 0.2 builds and the Harmony One's alone. The run shows that such a move is sent again on this unit.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-650.md`; the codec's test of the build,
 * `packages/config/test/compose/alwayssend.test.ts`; `reference/config-format/state.md` for which moves a write fires;
 * `takeover650.test.ts`, whose walk this uses. Logitech's client was not consulted: the question is what a configuration
 * of ours does on a remote. **Which architectures**: the Harmony 650 on application 0.2, one unit, one run each way.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import { parse, type Container } from '@freeharmony-sdk/config/node';
import { stateRecords } from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';

import { CodeBook } from '../../src/irmonitor.ts';
import type { Run, RunPress } from '../../src/irsession.ts';
import { documentCodes, namesOf, type DefinedDocument } from '../irmonitor/documentcodes.ts';
import { groupOf, walk, type Step } from '../takeover/takeoverbench.ts';

/** The two runs, each with its document by lab name and the folder its build and journals sit in. */
const RUNS = {
  on: { document: 'h650_always_send_document', run: 'h650_always_send_run' },
  off: { document: 'h650_always_send_plain_document', run: 'h650_always_send_plain_run' },
} as const;
type Way = keyof typeof RUNS;

/** The steps of both bench tests after the preamble; Watch a Movie starts Film kijken. */
const STEPS: readonly Step[] = [
  { keys: ['All Off'], presses: [{ allOff: true }] },
  { keys: ['Watch a Movie'], presses: [{ start: 'Film kijken' }] },
  { keys: ['Watch a Movie'], presses: [{ start: 'Film kijken' }] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
];

/** The second press of Watch a Movie, by its place in `STEPS`. */
const SECOND_PRESS = 2;

/** The Harmony 600, 650 and 700's start and All Off wait each device's delay between devices before its codes. */
const OPTIONS = { waitsBetweenDevices: true };

const text = (name: string): string => new TextDecoder().decode(lab.require_(name));
const documentOf = (way: Way): DefinedDocument & Record<string, unknown> => JSON.parse(text(RUNS[way].document));
const runOf = (way: Way): Run => JSON.parse(text(RUNS[way].run)) as Run;

/** A file beside a document in the lab, found by the document's path; it fails rather than skips once the lab is there. */
function beside(way: Way, suffix: string): string {

  const path = `${lab.imagePath(RUNS[way].document)!}${suffix}`;
  assert.ok(existsSync(path), `${lab.IMAGES[RUNS[way].document]!}${suffix} is in the lab`);

  return path;

}

/** The build the sync wrote, kept beside the document. */
const builtOf = (way: Way): Uint8Array => new Uint8Array(readFileSync(beside(way, '.built.bin')));

/** The moment the committed sync stamped the build with, as its journal states it: the journal that wrote blocks. */
function stampOf(way: Way): string {

  const document = lab.imagePath(RUNS[way].document)!;
  const folder = dirname(document);
  const name = basename(document);
  const journals = readdirSync(folder)
    .filter((one) => one.startsWith(`${name}.sync-`))
    .map((one) => readFileSync(join(folder, one), 'utf8'))
    // The command line heads each journal, and only the committed sync's ends in the flag.
    .filter((one) => one.split('\n')[0]!.endsWith(' --commit'));

  assert.equal(journals.length, 1, `one committed sync of ${name}`);

  const stamp = /stamped (\S+)/.exec(journals[0]!)?.[1];
  assert.ok(stamp !== undefined, 'the journal states the moment stamped');

  return stamp;

}

/** The codes of the run's build a press's opening frame is, `group.code`, several where two are stored alike. */
function storedCodes(book: CodeBook, press: RunPress): string[] {
  return [...new Set(book
    .match(press.frame.pulses)
    .filter((one) => one.opening)
    .map((one) => `${one.group}.${one.code}`))];
}

/** Each step's presses, after the preamble, as the codes of `c` they are. */
function heardCodes(c: Uint8Array, run: Run): string[][][] {

  const book = new CodeBook((name) => (name === 'built' ? c : undefined), ['built']);

  return run.steps.slice(1).map((step) => step.presses.map((press) => storedCodes(book, press)));

}

/** What the walk of a build says each step sends, in the order heard, as `group.code`. */
function predicted(c: Container): string[][] {

  const walked = walk(c, STEPS, OPTIONS);

  return walked.steps.map((step) => step.heard.map((one) => `${groupOf(c, walked.remote, one)}.${one.code}`));

}

/** Whether each step's presses are the predicted codes, one for one, in order. */
const agrees = (heard: string[][][], expected: string[][]): boolean[] => expected
  .map((codes, at) => heard[at]!.length === codes.length && codes.every((one, k) => heard[at]![k]!.includes(one)));

/** Each step's presses, after the preamble, named by the document, two names of one code joined. */
function named(way: Way): string[][] {

  const codes = documentCodes(documentOf(way));

  return runOf(way).steps.slice(1).map((step) => step.presses.map((press) => namesOf(codes, press.frame.pulses).join(' or ')));

}

test('the two documents differ in the Plasma\'s alwaysSendInput alone, stated true in one', lab.skipUnless(RUNS.on.document, RUNS.off.document), () => {

  const on = documentOf('on');
  const off = documentOf('off');
  const plasma = (one: typeof on) => one.devices.find((device) => device.name === 'Plasma') as Record<string, unknown>;

  assert.equal(plasma(on)['alwaysSendInput'], true);
  assert.equal('alwaysSendInput' in plasma(off), false);

  // With the field taken out of the one, the two are the same document.
  const without = {
    ...on,
    devices: on.devices.map((device) => {
      const { alwaysSendInput: _stated, ...rest } = device as Record<string, unknown>;
      return rest;
    }),
  };

  assert.deepEqual(without, off);

});

test('the builds differ in their state machines in the Plasma\'s input moves alone, and in the second and minute stamped',
  lab.skipUnless(RUNS.on.document, RUNS.off.document), () => {

    const on = stateRecords(parse(builtOf('on')))!;
    const off = stateRecords(parse(builtOf('off')))!;

    assert.deepEqual([on.length, off.length], [57, 57]);

    const differing = on
      .map((one, at) => at)
      .filter((at) => JSON.stringify(on[at]) !== JSON.stringify(off[at]));

    assert.deepEqual(differing, [0, 1, 31]);

    // The moves: from any value, -2, with the setting, from a changed value, -3, without; everything else of them equal.
    assert.deepEqual(on[31]!.values.map((one) => one.from), Array(9).fill(-2));
    assert.deepEqual(off[31]!.values.map((one) => one.from), Array(9).fill(-3));
    assert.deepEqual(
      on[31]!.values.map((one) => ({ ...one, from: -3 })),
      off[31]!.values,
    );

    // The first two differ in their starting value alone, which is the second and the minute the journal stamped.
    for (const [records, way] of [[on, 'on'], [off, 'off']] as const) {

      const stamp = stampOf(way);
      const [minute, second] = stamp.slice(14, 19).split(':').map(Number);

      assert.deepEqual([records[0]!.first, records[1]!.first], [second, minute], `${way}: ${stamp}`);

    }

    for (const at of [0, 1]) {
      assert.deepEqual({ ...on[at]!, first: 0 }, { ...off[at]!, first: 0 });
    }

  });

for (const way of ['on', 'off'] as const) {

  test(`with the setting ${way}, every press is a code the run's build stores, in the order its walk predicts`,
    lab.skipUnless(RUNS[way].document, RUNS[way].run), () => {

      const bytes = builtOf(way);
      const run = runOf(way);

      assert.deepEqual(run.steps.map((step) => step.instruction), [
        'Off the cable, point at the Flirc',
        'All Off',
        'Watch a Movie',
        'Watch a Movie',
        'All Off',
      ]);
      assert.deepEqual(run.steps[0]!.presses, []);

      const heard = heardCodes(bytes, run);
      const expected = predicted(parse(bytes));

      // No press is outside the build, and every step is the walk's, press for press.
      assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
      assert.deepEqual(agrees(heard, expected), STEPS.map(() => true));
      assert.deepEqual(heard.map((step) => step.length), [0, 5, way === 'on' ? 2 : 1, 3]);

    });

}

test('the first start and All Off are the same both ways, by the documents\' names', lab.skipUnless(RUNS.on.document, RUNS.on.run, RUNS.off.document, RUNS.off.run), () => {

  for (const way of ['on', 'off'] as const) {

    const steps = named(way);

    assert.deepEqual(steps[0], []);
    assert.deepEqual(steps[1], [
      'Plasma PowerOn',
      'Kodi PowerToggle',
      'Denon PowerOn or Denon PowerOn-MainZone',
      'Denon InputMediaPlayer',
      'Plasma InputHdmi2',
    ], way);
    assert.deepEqual(steps[3], [
      'Plasma PowerOff',
      'Denon PowerOff or Denon PowerOff-MainZone',
      'Kodi PowerToggle',
    ], way);

  }

});

test('on the second press of Watch a Movie the Plasma\'s HDMI 2 is heard with the setting on and not with it off, the Denon\'s Media Player both ways',
  lab.skipUnless(RUNS.on.document, RUNS.on.run, RUNS.off.document, RUNS.off.run), () => {

    assert.deepEqual(named('on')[SECOND_PRESS], ['Plasma InputHdmi2', 'Denon InputMediaPlayer']);
    assert.deepEqual(named('off')[SECOND_PRESS], ['Denon InputMediaPlayer']);

    proves(95, ['harmony-650'], ['docs/test-notes/harmony-650.md#a-devices-input-sent-on-every-start-heard-both-ways-28-november-2026']);

  });

test('the control: each run walked on the other build holds at every step but the second press of Watch a Movie',
  lab.skipUnless(RUNS.on.document, RUNS.on.run, RUNS.off.document, RUNS.off.run), () => {

    const builds = { on: builtOf('on'), off: builtOf('off') };
    const other = { on: 'off', off: 'on' } as const;

    for (const way of ['on', 'off'] as const) {

      // The run's presses read as the other build's codes, and predicted by its walk.
      const heard = heardCodes(builds[other[way]], runOf(way));
      const expected = predicted(parse(builds[other[way]]));

      assert.deepEqual(agrees(heard, expected), STEPS.map((_, at) => at !== SECOND_PRESS), way);

    }

  });
