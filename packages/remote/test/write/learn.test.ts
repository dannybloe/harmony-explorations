/**
 * **Learning a code through the one call an application makes**, `learnCode` on `@freeharmony-sdk/remote/write`.
 *
 * **What is claimed**, through the public entry, each with its control:
 *
 * * **A pretend remote learns with nothing attached and no switch**, on every model a unit of the library's learn is,
 *   the Harmony One, 600, 650, 665, 700, 300, 350 and Touch: two presses heard, compared and agreeing, the events in the
 *   order the library's learn tells them, the outcome last, and a capture `recipe.codeOfCapture` makes a code of. What
 *   it hears is `PretendOptions.heard` where given, and its own code otherwise. A dry run ends after the judgement with
 *   no capture; a stop asked before the first press ends it `stopped`; a pretend remote of a model no unit is, the
 *   Harmony 885, is refused with `LearnRunRefused`, the outcome told first; and one put together by hand is a
 *   `TypeError`.
 * * **A remote on the cable goes through the library's learn and its rail, unchanged**: in a process of its own with no
 *   switch set, the call is refused by the learn rail naming the build flag first; with writes enabled and the learn
 *   door shut, by the door; with both set, another unit is refused by the unit's identity block and the recorded unit
 *   learns a code from two presses that agree, over the test kit's fake learner behind the transport's guard. So the
 *   switches the rail reads are the ones that open it, and nothing in the call goes around them.
 * * **A person's own Harmony 600, 650, 665 or 700 learns through its adoption record** as the bench unit does: with
 *   both switches set the record's unit learns and another is refused by its identity block, and a record of a model
 *   the door does not name is refused before the open is called.
 * * **The open is chosen by the unit's model before anything is opened**: a unit the library does not name is refused
 *   before the open is called, and a remote of the file based family offered for a unit of the command protocol is
 *   refused there too, in this process, with no switch.
 *
 * **What is not claimed.** Anything about a remote: the fake learner is this repository's, and a learn on a bench unit
 * is the bench's to show. The child processes refuse `node-hid`, so none of them can reach the cable.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { recipe } from '@freeharmony-sdk/config';
import type { FoundRemote } from '@freeharmony-sdk/usb';
import { LearnRunRefused, type AgreedLearnEvent } from '@freeharmony-sdk/usb/write';

import { learnCode, pretendRemote, type PretendRemote } from '../../src/write.ts';
import { standInEnvironment } from './no-hardware.ts';

/** An event as short words: a press's and a comparison's message, a session's phase and outcome, and the outcome. */
function wordsOf(event: AgreedLearnEvent): string {

  if (event.kind === 'press' || event.kind === 'compared') return event.message;
  if (event.kind === 'outcome') return `outcome: ${event.outcome.result}`;

  const inner = event.event;

  if (inner.kind === 'phase') return `${event.session}: ${inner.phase}`;
  if (inner.kind === 'outcome') return `${event.session}: ${inner.outcome.result}`;
  if (inner.kind === 'attention') return `${event.session}: ${inner.attention}`;

  return `${event.session}: report`;

}

/** A learn on a pretend remote, with its events as words and its journal. */
async function learnedBy(
  remote: PretendRemote,
  options: { readonly commit?: boolean; readonly stop?: AbortSignal } = {},
) {

  const words: string[] = [];
  const lines: string[] = [];
  const learned = await learnCode({
    remote,
    commit: options.commit ?? true,
    journal: (line) => lines.push(line),
    onEvent: (event) => words.push(wordsOf(event)),
    ...(options.stop === undefined ? {} : { stop: options.stop }),
  });

  return { learned, words, lines };

}

/** One session as the library's learn tells it, numbered. */
const SESSION = (n: number): string[] => [
  `${n}: start-learn`,
  `${n}: waiting`,
  `${n}: wait`,
  `${n}: press-now`,
  `${n}: report`,
  `${n}: listening`,
  `${n}: stopping`,
  `${n}: stop-learn`,
  `${n}: captured`,
];

const LEARNING_MODELS = [
  'Harmony One',
  'Harmony 600',
  'Harmony 650',
  'Harmony 665',
  'Harmony 700',
  'Harmony 300',
  'Harmony 350',
  'Harmony Touch',
] as const;

test('a pretend remote of every model the learn runs on learns a code from two agreeing presses, which recipe.codeOfCapture makes a code of', async () => {

  for (const name of LEARNING_MODELS) {

    const { learned, words } = await learnedBy(pretendRemote({ model: { name } }));
    assert.equal(learned.model, name);
    assert.equal(learned.outcome.result, 'agreed', `${name}: ${learned.outcome.message}`);
    assert.deepEqual([learned.outcome.agreed, learned.outcome.presses, learned.outcome.sessions], [[1, 2], 2, 2]);
    assert.deepEqual(words, [
      '1: identify',
      'Press 1 of 2.',
      ...SESSION(1),
      'Press 1 heard.',
      'Press 2 of 2.',
      ...SESSION(2),
      'Press 2 agrees with press 1.',
      'outcome: agreed',
    ], name);

    // The capture is what the codec takes, and the code it makes is a learned one.
    const code = recipe.codeOfCapture(learned.capture!);
    assert.equal(code.source, 'learned', name);
    assert.deepEqual(code.learned.slice(0, learned.capture!.durations.length), learned.capture!.durations, name);
  }

});

test('a pretend remote hears what it is told to, and a dry run, a stop and a model no unit is end the learn without a code', async () => {

  const heard = { carrierHz: 40000, durations: [2400, 600, 1200, 600, 600] };
  const told = await learnedBy(pretendRemote({ model: { name: 'Harmony 650' }, heard }));
  assert.deepEqual([told.learned.capture?.carrierHz, told.learned.capture?.durations], [40000, heard.durations]);

  // The control for what it hears: without being told, its own code, which is another.
  const own = await learnedBy(pretendRemote({ model: { name: 'Harmony 650' } }));
  assert.notDeepEqual(own.learned.capture?.durations, heard.durations);

  const dry = await learnedBy(pretendRemote({ model: { name: 'Harmony One' } }), { commit: false });
  assert.equal(dry.learned.outcome.result, 'dry-run');
  assert.equal(dry.learned.capture, undefined);
  assert.deepEqual(dry.words, ['1: identify', 'outcome: dry-run']);

  const stop = new AbortController();
  stop.abort();
  const stopped = await learnedBy(pretendRemote({ model: { name: 'Harmony One' } }), { stop: stop.signal });
  assert.equal(stopped.learned.outcome.result, 'stopped');
  assert.equal(stopped.learned.capture, undefined);

  // A Harmony 885 is no unit's model: refused, the outcome told first.
  const words: string[] = [];
  await assert.rejects(
    learnCode({
      remote: pretendRemote({ model: { name: 'Harmony 885' } }),
      commit: true,
      journal: () => undefined,
      onEvent: (event) => words.push(wordsOf(event)),
    }),
    LearnRunRefused,
  );
  assert.deepEqual(words, ['1: identify', 'outcome: refused']);

  // A pretend remote put together by hand reaches nothing.
  const forged = { kind: 'pretend', model: { name: 'Harmony One' }, holds: () => undefined } as PretendRemote;
  await assert.rejects(learnCode({ remote: forged, commit: true, journal: () => undefined }), {
    name: 'TypeError',
    message: /put together by hand/,
  });

});

/** A remote found on the cable, as the enumeration gives one, by its product id. */
const found = (productId: number): FoundRemote => ({
  vendorId: 0x046d,
  productId,
  path: undefined,
  product: 'Harmony Remote',
  manufacturer: 'Logitech',
  release: 0x1072,
});

test('a unit the library does not name, and a remote of the other protocol than its unit\'s model, are refused before the remote is opened', async () => {

  let opened = 0;
  const open = async (): Promise<never> => {
    opened += 1;
    throw new Error('opened');
  };

  // Neither is told past its refusal, and neither opens anything.
  await assert.rejects(
    learnCode({
      remote: { kind: 'attached', found: found(0xc122), unit: 'everyday_one', permittedUnit: new Uint8Array(64), open },
      commit: true,
      journal: () => undefined,
    }),
    LearnRunRefused,
  );

  // A Harmony 350 enumerates as one of the file based family; the h650 unit is learned on the command protocol.
  await assert.rejects(
    learnCode({
      remote: { kind: 'attached', found: found(0xc124), unit: 'h650', permittedUnit: new Uint8Array(64), open },
      commit: true,
      journal: () => undefined,
    }),
    (error) => error instanceof LearnRunRefused && /file based family/.test(error.message),
  );
  assert.equal(opened, 0);

  // The control: the same unit on a remote of its own protocol is opened, and the stand in's refusal is what ends it.
  await assert.rejects(
    learnCode({
      remote: { kind: 'attached', found: found(0xc122), unit: 'h650', permittedUnit: new Uint8Array(64), open },
      commit: true,
      journal: () => undefined,
    }),
    /opened/,
  );
  assert.equal(opened, 1);

});

// ---------------------------------------------------------------------------------------------------
// The rail, in processes of their own
// ---------------------------------------------------------------------------------------------------

const LEARN = fileURLToPath(new URL('../../src/learn.ts', import.meta.url)).replaceAll('\\', '/');
const NO_HARDWARE = fileURLToPath(new URL('no-hardware.ts', import.meta.url)).replaceAll('\\', '/');
const FAKE = fileURLToPath(import.meta.resolve('@freeharmony-sdk/testkit/fake-learner')).replaceAll('\\', '/');
const INTERNAL = fileURLToPath(import.meta.resolve('@freeharmony-sdk/usb/internal')).replaceAll('\\', '/');

/**
 * A learn on the h650 unit through `learnCode`, or on a person's own Harmony 650 through its adoption record where
 * `door` asks, in a process of its own whose environment holds no `HARMONY_*` key but
 * `flags`, the cable refused: the test kit's fake learner behind the transport's guard, hearing the same NEC frame on
 * each press, its unit `unit` (the recorded one unless another is asked), and what it came to as JSON.
 */
function learnInAChild(
  flags: Readonly<Record<string, string>>,
  unit: 'recorded' | 'other' = 'recorded',
  door: 'unit' | 'adopted' = 'unit',
): {
  readonly result?: string;
  readonly capture?: number;
  readonly refused?: string;
  readonly journal: readonly string[];
  readonly log: readonly string[];
} {

  const script = `
    import { failIfTheCableWasAsked, refuseTheCable } from '${NO_HARDWARE}';
    const asked = refuseTheCable();
    const { learnCode } = await import('${LEARN}');
    const fake = await import('${FAKE}');
    const internal = await import('${INTERNAL}');
    const code = () => fake.reportsOf(fake.streamOf(14, 343, [...fake.necFrame(0x04, 0x08)], 0));
    const learner = fake.learner({
      heardEach: [code(), code()],
      ${unit === 'other' ? 'unit: fake.OTHER_UNIT,' : ''}
    });
    const found = { vendorId: 0x046d, productId: 0xc122, path: undefined, product: 'Harmony Remote', manufacturer: 'Logitech', release: 0x1072 };
    let answer;
    const journal = [];
    try {
      const learned = await learnCode({
        remote: {
          kind: 'attached',
          found,
          ${door === 'adopted'
    ? "adopted: { model: 'Harmony 650', identity: fake.UNIT, firmware: '0.2' },"
    : "unit: 'h650', permittedUnit: fake.UNIT,"}
          open: async () => internal.guardMutations(learner.transport),
        },
        commit: true,
        journal: (line) => journal.push(line),
      });
      answer = { result: learned.outcome.result, capture: learned.capture?.durations.length };
    } catch (error) {
      answer = { refused: error.constructor.name + ': ' + error.message };
    }
    failIfTheCableWasAsked(asked);
    console.log(JSON.stringify({ ...answer, journal, log: learner.log.filter((line) => line !== 'read') }));
  `;

  const output = execFileSync(
    process.execPath,
    ['--input-type=module', '--eval', script],
    { env: standInEnvironment(flags), encoding: 'utf8' },
  );

  return JSON.parse(output.trim()) as ReturnType<typeof learnInAChild>;

}

test('with no switch set, a learn on a remote on the cable is refused by the learn rail, the build flag named first, and no session starts', () => {

  const run = learnInAChild({});

  // The rail's refusal ends the session before it starts, and the learn with it, its words in the journal.
  assert.equal(run.result, 'refused', JSON.stringify(run));
  assert.ok(run.journal.some((line) => /HARMONY_ENABLE_WRITES=1/.test(line)), JSON.stringify(run.journal));
  assert.equal(run.log.includes('start'), false, 'no session was started');

});

test('with writes enabled and the learn door shut, a learn is still refused, by the door', () => {

  const run = learnInAChild({ HARMONY_ENABLE_WRITES: '1' });

  assert.equal(run.result, 'refused', JSON.stringify(run));
  assert.ok(run.journal.some((line) => /a learn session needs HARMONY_LEARN=1/.test(line)), JSON.stringify(run.journal));
  assert.equal(run.log.includes('start'), false);

});

test('with both switches set, another unit is refused by its identity block, and the recorded unit learns a code from two presses that agree', () => {

  const both = { HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' };

  const other = learnInAChild(both, 'other');
  assert.match(other.refused ?? '', /^LearnRunRefused: /);
  assert.equal(other.log.includes('start'), false);

  // The control: the rail passes the recorded unit, and the call gives the library's learn's code.
  const recorded = learnInAChild(both);
  assert.equal(recorded.result, 'agreed', JSON.stringify(recorded));
  assert.ok((recorded.capture ?? 0) > 0);
  assert.deepEqual(recorded.log.filter((line) => line === 'start'), ['start', 'start']);

});

test('with both switches set, a person\'s own Harmony 650 learns through its adoption record, and another unit is refused', () => {

  const both = { HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' };

  const other = learnInAChild(both, 'other', 'adopted');
  assert.match(other.refused ?? '', /^LearnRunRefused: /);
  assert.equal(other.log.includes('start'), false);

  const recorded = learnInAChild(both, 'recorded', 'adopted');
  assert.equal(recorded.result, 'agreed', JSON.stringify(recorded));
  assert.ok(recorded.journal.includes('the unit on the cable is the adopted Harmony 650, by its identity block'));
  assert.deepEqual(recorded.log.filter((line) => line === 'start'), ['start', 'start']);

});

test('an adoption record of a model the door does not name is refused before the remote is opened', async () => {

  let opened = 0;
  const open = async (): Promise<never> => {
    opened += 1;
    throw new Error('opened');
  };

  for (const model of ['Harmony One', 'Harmony 885']) {
    await assert.rejects(
      learnCode({
        remote: {
          kind: 'attached',
          found: found(0xc122),
          adopted: { model, identity: new Uint8Array(64).fill(1), firmware: '3.4' },
          open,
        },
        commit: true,
        journal: () => undefined,
      }),
      (error) => error instanceof LearnRunRefused && /is not a model a person's own remote learns on/.test(error.message),
    );
  }

  assert.equal(opened, 0);

});
