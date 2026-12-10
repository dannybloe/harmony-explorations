/**
 * **The matrix check holds the work list to the code**, `bin/matrix-check.ts` over `bin/matrixprobes.ts` and
 * `bin/matrixjudge.ts`: what is held here is that the check itself can be trusted.
 *
 * 1. **The probes and the matrix name the same lines**: every probe's id is a line of `matrix/matrix.json`, every
 *    "setup" line has a probe or is on the list of lines without one with its reason, and no line is on both.
 * 2. **Each outcome is reached by a real case**, a probe of the table run on the Harmony 350's test setup through the
 *    toolkit, its check and its build, whose builds take a fraction of a second: built, refused at the change,
 *    refused at the check, ignored, and no probe. **And the controls**: a probe that hands its document back, or the
 *    same document with its members written in another order, is a probe that changed nothing, never one the code
 *    ignored; the same probe judged with a builder that tells every document apart is built and with one that tells
 *    none apart is ignored, so ignored rests on the build comparison and nothing else; a probe whose base lacks what
 *    it needs is unstated. A probe that could state the line on several devices is ignored only where every one it
 *    tries builds the same, and built, said to be so elsewhere, where a later one builds differently.
 * 3. **The comparison finds a planted disagreement in each direction**, and not where the two agree.
 * 4. **The write** sets only the open boxes' states the code settles, keeps every key in its place, and writes the file
 *    in the form `matrix/lib.mjs` writes it: the real file comes back byte for byte through both.
 * 5. **The direct rule**: a probe whose line the toolkit has only a stub for, the letters and the colours past
 *    `setLook`, states the member in the look directly, the way the test setups hold it, and only that member; and is
 *    unstated on a model whose setup holds no look.
 * 6. **The editing list is held to the code**: each verdict, tested, untested, a stub, missing and unnamed, from a
 *    stand in that answers for the functions; a planted wrong tick found in each direction and not where the two agree;
 *    a line naming a function that does not exist reported; the write setting the tick and the state in their place;
 *    and the real asker on real functions of the SDK, with every function the real matrix's editing lines name on the
 *    SDK's entry.
 *
 * Nothing here needs the lab: the matrix and the references are in the repository. A checkout without the matrix skips
 * what reads it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import { recipe, type Recipe } from '../../src/node.ts';
import {
  askTheCode,
  callsIn,
  canonical,
  disagreements,
  editingDisagreements,
  editingRewrite,
  judge,
  judgeEditing,
  MATRIX_FILE,
  MATRIX_MODELS,
  readMatrix,
  realBuilder,
  rewrite,
  serialise,
  touchAccount,
  type EditingVerdict,
  type FunctionAnswer,
  type Matrix,
  type MatrixCell,
  type MatrixLine,
  type Outcome,
  type Results,
} from '../../bin/matrixjudge.ts';
import { NO_PROBE, PROBES, Unstated, type Probe } from '../../bin/matrixprobes.ts';

const NO_MATRIX = existsSync(MATRIX_FILE) ? false : 'the matrix file is not in this checkout';

/** The Harmony 350's base, the reference test setup, and a builder for it. */
function h350(): { base: Recipe; build: ReturnType<typeof realBuilder> } {

  const base = MATRIX_MODELS.find((one) => one.key === 'harmony-350')!.base();

  return { base, build: realBuilder(touchAccount()) };

}

test('every probe names a line of the matrix, every setup line has a probe or a reason, and none has both', { skip: NO_MATRIX }, () => {

  const matrix = readMatrix(MATRIX_FILE);
  const ids = new Set(matrix.lines.map((line) => line.id));
  const setup = matrix.lines.filter((line) => line.list === 'setup').map((line) => line.id);

  assert.deepEqual(Object.keys(PROBES).filter((id) => !ids.has(id)), [], 'probes naming no line');
  assert.deepEqual(Object.keys(NO_PROBE).filter((id) => !ids.has(id)), [], 'reasons naming no line');
  assert.deepEqual(setup.filter((id) => PROBES[id] === undefined && NO_PROBE[id] === undefined), [], 'setup lines with neither');
  assert.deepEqual(Object.keys(PROBES).filter((id) => NO_PROBE[id] !== undefined), [], 'lines with both');
  // A reason is a sentence, several words, and never a blank or a single word standing in for one.
  for (const [id, reason] of Object.entries(NO_PROBE)) assert.match(reason, /\S+\s+\S+\s+\S+/, `${id} has a reason`);

  // The control: the scan found the lines, so the three lists above are not empty for want of any.
  assert.notEqual(setup.length, 0);
  assert.equal(Object.keys(PROBES).length + Object.keys(NO_PROBE).length, setup.length);

});

test('each outcome is reached by a real probe on the Harmony 350: built, refused at the change and at the check, ignored, and no probe', () => {

  const { base, build } = h350();
  const outcome = (id: string): Outcome => judge(id, base, { build });

  // A device's gap between its own commands is sent by the 350's build.
  assert.deepEqual(outcome('delays-between-commands-work'), { kind: 'built' });

  // A second command on a held press of an activity's button: the 350's activity has no map of its own, so the
  // toolkit's change refuses it as not built.
  const held = outcome('a-held-button-sends-its-second-command');
  assert.equal(held.kind, 'refused');
  assert.deepEqual(held.kind === 'refused' ? [held.at, held.code] : [], ['change', 'not-built']);

  // A sequence is written to the document and listed by the check, since the 350's build runs none.
  const sequence = outcome('a-sequence-run-at-an-activity-s-start-or-end-works');
  assert.equal(sequence.kind, 'refused');
  assert.deepEqual(sequence.kind === 'refused' ? [sequence.at, sequence.code] : [], ['check', 'not-built']);

  // A favourite channel's name, which a remote with no screen keeps in the document alone: taken, and nothing built
  // differs.
  assert.deepEqual(outcome('a-favourite-channel-shows-its-name'), { kind: 'ignored' });

  const help = outcome('help-with-nothing-running-works');
  assert.equal(help.kind, 'no probe');

});

/** A value with every object's keys in the opposite order, at every depth: the same document written otherwise. */
function reversed(value: unknown): unknown {

  if (Array.isArray(value)) return value.map(reversed);

  if (value === null || typeof value !== 'object') return value;

  const entries = Object
    .entries(value)
    .reverse()
    .map((entry) => [entry[0], reversed(entry[1])]);

  return Object.fromEntries(entries);

}

test('a probe that changes nothing is said to, a builder decides built and ignored, and a base without what a probe needs is unstated', () => {

  const { base } = h350();
  const changed = PROBES['delays-between-commands-work']!;
  const controls: Record<string, Probe> = {
    'hands back': { state: (document) => document },
    'reorders': { state: (document) => reversed(document) as Recipe },
    'needs more': {
      state: () => {
        throw new Unstated('the base holds nothing to try it on');
      },
    },
    'changes': changed,
  };
  // A builder that tells every document apart, and one that tells none apart.
  const apart = (document: Recipe): string => canonical(document);
  const alike = (): string => 'the same';
  const run = (id: string, build: (document: Recipe) => string): Outcome => judge(id, base, { build }, controls, {});

  // Handed back, or the same members in another order, is unchanged under either builder: the build is never asked.
  for (const build of [apart, alike]) {
    assert.deepEqual(run('hands back', build), { kind: 'unchanged' });
    assert.deepEqual(run('reorders', build), { kind: 'unchanged' });
  }
  assert.notEqual(JSON.stringify(controls['reorders']!.state(base)), JSON.stringify(base), 'the reorder control reorders');

  // The probe that changes the document: built where the builds differ, ignored where they do not.
  assert.deepEqual(run('changes', apart), { kind: 'built' });
  assert.deepEqual(run('changes', alike), { kind: 'ignored' });

  assert.deepEqual(run('needs more', apart), { kind: 'unstated', reason: 'the base holds nothing to try it on' });

  // A line on neither list is said to be one, rather than passed over.
  assert.equal(run('no such line', apart).kind, 'no probe');

  // A builder that refuses refuses the line at the build.
  const refusing = (): string => {
    throw new recipe.ChangeRefused('invalid', { kind: 'document' }, 'refused for the control');
  };
  const refused = run('changes', refusing);
  assert.deepEqual(refused.kind === 'refused' ? [refused.at, refused.code] : refused, ['build', 'invalid']);

});

test('a line the first candidate ignores is built where another builds differently, and ignored only where all do', () => {

  const { base } = h350();
  const first: Recipe = {
    ...base,
    about: 'the first candidate',
  };
  const second: Recipe = {
    ...base,
    about: 'the second candidate',
  };
  const probes: Record<string, Probe> = {
    'two ways': {
      state: () => ({
        taken: first,
        others: () => [second],
      }),
    },
  };
  // A builder that tells the second candidate apart from the rest, and one that tells nothing apart.
  const secondOnly = (document: Recipe): string => (document.about === 'the second candidate' ? 'other' : 'same');
  const alike = (): string => 'same';
  let built = 0;
  const counting = (): string => {
    built += 1;
    return alike();
  };

  assert.deepEqual(judge('two ways', base, { build: secondOnly }, probes, {}), { kind: 'built', elsewhere: true });
  assert.deepEqual(judge('two ways', base, { build: counting }, probes, {}), { kind: 'ignored' });
  // Both candidates were built, each against the base: the second was tried, not skipped.
  assert.equal(built, 4);

});

/** A matrix of one line and the remotes given, each with its cell. */
function planted(cells: Readonly<Record<string, MatrixCell>>): Matrix {

  return {
    releases: ['0.1'],
    remotes: Object.keys(cells).map((key) => ({ key, name: `Remote ${key}` })),
    lines: [{
      id: 'a-line',
      list: 'setup',
      line: 'A line',
      remotes: cells,
    }],
  };

}

/** The results of one line, by remote. */
function results(outcomes: Readonly<Record<string, Outcome>>): Results {
  return new Map([['a-line', new Map(Object.entries(outcomes))]]);
}

const BUILT: Outcome = { kind: 'built' };
const IGNORED: Outcome = { kind: 'ignored' };
const NOT_BUILT: Outcome = {
  kind: 'refused',
  at: 'change',
  code: 'not-built',
  message: 'not built yet',
};
const NOT_ON_MODEL: Outcome = {
  kind: 'refused',
  at: 'change',
  code: 'not-on-this-model',
  message: 'no such thing',
};

test('the comparison finds a planted disagreement in each direction, and none where the two agree', () => {

  const matrix = planted({
    'shown-refused': { can: true, shown: true },
    'built-ignored': { can: true, shown: false, state: 'built' },
    'notbuilt-built': { can: true, shown: false, state: 'not built' },
    'dash-built': { can: false },
    'unsettled-refused': { can: true, shown: false, state: 'not settled' },
    // The controls, each agreeing.
    'shown-built': { can: true, shown: true },
    'notbuilt-refused': { can: true, shown: false, state: 'not built' },
    'dash-refused': { can: false },
    'decision-built': { can: true, shown: false, state: 'decision' },
    'unsettled-unstated': { can: true, shown: false, state: 'not settled' },
  });
  const found = disagreements(matrix, results({
    'shown-refused': NOT_BUILT,
    'built-ignored': IGNORED,
    'notbuilt-built': BUILT,
    'dash-built': BUILT,
    'unsettled-refused': NOT_ON_MODEL,
    'shown-built': BUILT,
    'notbuilt-refused': NOT_BUILT,
    'dash-refused': NOT_ON_MODEL,
    'decision-built': BUILT,
    'unsettled-unstated': { kind: 'unstated', reason: 'nothing to try it on' },
  }));

  assert.deepEqual(found.map((one) => one.remote), [
    'Remote shown-refused',
    'Remote built-ignored',
    'Remote notbuilt-built',
    'Remote dash-built',
    'Remote unsettled-refused',
  ]);
  assert.match(found[0]!.matrix, /shown/);
  assert.match(found[0]!.code, /refuses it at the change, not-built/);

});

test('the write sets the open boxes the code settles and nothing else, every key in its place', () => {

  const matrix = planted({
    'to-built': { can: true, shown: false, state: 'not built', release: '0.1' },
    'to-not-built': { can: true, shown: false, state: 'built' },
    'no-state': { can: true, shown: false },
    'decision': { can: true, shown: false, state: 'decision' },
    'unsettled': { can: true, shown: false, state: 'not settled' },
    'shown': { can: true, shown: true, state: 'not built' },
    'dash': { can: false },
    'not-on-model': { can: true, shown: false, state: 'built' },
    'same': { can: true, shown: false, state: 'built' },
  });
  const before = serialise(matrix);
  const written = rewrite(matrix, results({
    'to-built': BUILT,
    'to-not-built': NOT_BUILT,
    'no-state': BUILT,
    'decision': BUILT,
    'unsettled': NOT_BUILT,
    'shown': BUILT,
    'dash': BUILT,
    'not-on-model': NOT_ON_MODEL,
    'same': BUILT,
  }));

  assert.deepEqual(written.changes.map((one) => [one.remote, one.from, one.to]), [
    ['Remote to-built', 'not built', 'built'],
    ['Remote to-not-built', 'built', 'not built'],
    ['Remote no-state', undefined, 'built'],
  ]);

  const cells = written.matrix.lines[0]!.remotes!;
  // The state replaced where it stood, and a new one placed after `shown`.
  assert.deepEqual(Object.keys(cells['to-built']!), ['can', 'shown', 'state', 'release']);
  assert.deepEqual(Object.keys(cells['no-state']!), ['can', 'shown', 'state']);
  // The matrix handed over is left as it was.
  assert.equal(serialise(matrix), before);

});

test('the real matrix comes back byte for byte through the file\'s own form, and matrix/lib.mjs writes the same', { skip: NO_MATRIX }, async () => {

  const text = readFileSync(MATRIX_FILE, 'utf8');
  const matrix = readMatrix(MATRIX_FILE);

  assert.equal(serialise(matrix), text);
  assert.equal(serialise(rewrite(matrix, new Map()).matrix), text, 'a write that changes nothing');

  // The page's own module, loaded by its path since it is plain JavaScript outside every package.
  const lib = await import(new URL('../../../../matrix/lib.mjs', import.meta.url).href) as { serialise: (value: unknown) => string };
  assert.equal(lib.serialise(matrix), serialise(matrix));

});

/** Every key of a document whose value differs from the base's, at the top and inside its look. */
function changedMembers(base: Recipe, stated: Recipe): string[] {

  const top = Object
    .keys({ ...base, ...stated })
    .filter((key) => key !== 'choices' && canonical(base[key as keyof Recipe]) !== canonical(stated[key as keyof Recipe]));
  const look = { ...base.choices, ...stated.choices };
  const inLook = Object
    .keys(look)
    .filter((key) => canonical(base.choices?.[key]) !== canonical(stated.choices?.[key]))
    .map((key) => `choices.${key}`);

  return [...top, ...inLook];

}

test('the letters and the colours are stated in the look directly, past the stub, the way the test setups hold them', () => {

  const h650 = MATRIX_MODELS.find((one) => one.key === 'harmony-650')!.base();
  const one = MATRIX_MODELS.find((model) => model.key === 'harmony-one')!.base();
  const state = (id: string, base: Recipe): Recipe => PROBES[id]!.state(base) as Recipe;
  const letters = 'the-chosen-letters-show-on-the-screen';
  const colours = 'the-chosen-colours-show-on-the-screen';

  // The control: the toolkit's change of the look is a stub, refusing as not built whatever it is given.
  assert.throws(() => recipe.setLook(h650, { labelWeight: 'Bold' }), (error: unknown) => error instanceof Error && error.name === 'NotBuiltError');

  // On the Harmony 650 the member its setup states, and nothing else of the document.
  assert.deepEqual(changedMembers(h650, state(letters, h650)), ['choices.faceWeights']);
  assert.deepEqual(changedMembers(h650, state(colours, h650)), ['choices.stateColours']);
  // On the Harmony One its own members.
  assert.deepEqual(changedMembers(one, state(letters, one)), ['choices.labelWeight']);
  assert.deepEqual(changedMembers(one, state(colours, one)), ['choices.activityBox']);

  // On a model whose setup holds no look the line is unstated, naming what was looked for, and never refused.
  const { base } = h350();
  assert.throws(() => state(letters, base), (error: unknown) => error instanceof Unstated && /faceWeights, labelWeight/.test(error.message));
  assert.throws(() => state(colours, base), (error: unknown) => error instanceof Unstated && /stateColours, activityBox/.test(error.message));

});

/** A stand in for the code: per function name, what it answers; a name it does not hold does not exist. */
function standIn(answers: Readonly<Record<string, Partial<FunctionAnswer>>>): (name: string) => FunctionAnswer {

  return (name) => {

    const answer = answers[name];

    if (answer === undefined) return { exists: false, stub: false, tests: [] };

    return {
      exists: true,
      stub: answer.stub ?? false,
      tests: answer.tests ?? [],
    };

  };

}

const ASK = standIn({
  'recipe.tested': { tests: ['recipe/b.test.ts', 'recipe/a.test.ts'] },
  'recipe.alsoTested': { tests: ['recipe/a.test.ts'] },
  'recipe.untested': {},
  'recipe.stub': { stub: true },
});

/** One line of the editing list naming `named`, with the SDK's box given. */
function editingLine(
  id: string,
  named: string | readonly string[] | undefined,
  sdk: MatrixCell,
): MatrixLine {

  return {
    id,
    list: 'editing',
    line: `Line ${id}`,
    sdk,
    ...(named === undefined ? {} : { function: named }),
  };

}

const OPEN: MatrixCell = { can: true, shown: false };

test('each verdict of the editing list comes from what the code answers for the functions a line names', () => {

  const verdict = (named: string | readonly string[] | undefined): EditingVerdict => judgeEditing(editingLine('x', named, OPEN), ASK);

  assert.deepEqual(verdict('recipe.tested'), { kind: 'tested', tests: ['recipe/a.test.ts', 'recipe/b.test.ts'] });
  assert.deepEqual(verdict(['recipe.tested', 'recipe.alsoTested']), { kind: 'tested', tests: ['recipe/a.test.ts', 'recipe/b.test.ts'] });
  assert.deepEqual(verdict('recipe.untested'), { kind: 'untested', names: ['recipe.untested'] });
  // One function of two without a test holds the line back.
  assert.deepEqual(verdict(['recipe.tested', 'recipe.untested']), { kind: 'untested', names: ['recipe.untested'] });
  assert.deepEqual(verdict('recipe.stub'), { kind: 'stub', names: ['recipe.stub'] });
  assert.deepEqual(verdict(['recipe.tested', 'recipe.noSuch']), { kind: 'missing', names: ['recipe.noSuch'] });
  assert.deepEqual(verdict(undefined), { kind: 'unnamed' });
  assert.deepEqual(verdict([]), { kind: 'unnamed' });

});

test('the editing comparison finds a planted wrong tick in each direction, a missing function, and nothing where the two agree', () => {

  const matrix: Matrix = {
    releases: ['0.1'],
    remotes: [],
    lines: [
      // Wrong: ticked where no test calls the function, ticked over a stub, open where the code says ticked.
      editingLine('ticked-untested', 'recipe.untested', { can: true, shown: true }),
      editingLine('ticked-stub', 'recipe.stub', { can: true, shown: true }),
      editingLine('open-tested', 'recipe.tested', { can: true, shown: false, state: 'not built' }),
      editingLine('wrong-state', 'recipe.untested', { can: true, shown: false, state: 'not built' }),
      // A function the SDK does not have, with a box that says built.
      editingLine('missing', 'recipe.noSuchChange', { can: true, shown: false, state: 'built' }),
      // The controls, each agreeing.
      editingLine('agrees-tested', 'recipe.tested', { can: true, shown: true }),
      editingLine('agrees-untested', 'recipe.untested', { can: true, shown: false, state: 'built' }),
      editingLine('agrees-stub', 'recipe.stub', { can: true, shown: false, state: 'not built' }),
    ],
  };
  const verdicts = new Map(matrix.lines.map((line) => [line.id, judgeEditing(line, ASK)]));
  const found = editingDisagreements(matrix, verdicts);

  assert.deepEqual(found.map((one) => one.id), ['ticked-untested', 'ticked-stub', 'open-tested', 'wrong-state', 'missing']);
  assert.match(found[0]!.code, /no test calls recipe\.untested/);
  assert.match(found[1]!.code, /only as a stub/);
  assert.match(found[2]!.matrix, /open, not built/);
  assert.match(found[4]!.code, /has no recipe\.noSuchChange/);

});

test('the editing write sets the tick and the state in their place and nothing else, and leaves the matrix given', () => {

  const matrix: Matrix = {
    releases: ['0.1'],
    remotes: [],
    lines: [
      editingLine('to-ticked', 'recipe.tested', { can: true, shown: false, state: 'built', note: 'kept' }),
      editingLine('to-built', 'recipe.untested', { can: true, shown: true }),
      editingLine('to-not-built', 'recipe.stub', OPEN),
      editingLine('same', 'recipe.tested', { can: true, shown: true }),
    ],
  };
  const before = serialise(matrix);
  const verdicts = new Map(matrix.lines.map((line) => [line.id, judgeEditing(line, ASK)]));
  const written = editingRewrite(matrix, verdicts);

  assert.deepEqual(written.changes.map((one) => [one.id, one.from, one.to]), [
    ['to-ticked', 'open, built', 'ticked'],
    ['to-built', 'ticked', 'open, built'],
    ['to-not-built', 'open with no state', 'open, not built'],
  ]);

  const cells = written.matrix.lines.map((line) => line.sdk);
  // The state goes with the tick, and any other key stays after the three.
  assert.deepEqual(cells[0], { can: true, shown: true, note: 'kept' });
  assert.deepEqual(Object.keys(cells[1]!), ['can', 'shown', 'state']);
  assert.deepEqual(cells[2], { can: true, shown: false, state: 'not built' });
  assert.equal(written.matrix.lines[3], matrix.lines[3], 'a line that agrees is the same line');
  assert.equal(serialise(matrix), before);
  assert.deepEqual(editingDisagreements(written.matrix, verdicts), [], 'what it wrote agrees with the code');

});

test('the real asker: a stub, a built function a test calls, functions outside the toolkit, and members that are no function there', () => {

  const ask = askTheCode();

  const look = ask('recipe.setLook');
  assert.equal(look.exists, true);
  assert.equal(look.stub, true, 'the change of the look refuses as not built before reading its arguments');

  const device = ask('recipe.setDevice');
  assert.equal(device.stub, false);
  assert.ok(device.tests.includes('recipe/toolkit.test.ts'), 'the toolkit test calls it');
  assert.ok(!device.tests.includes('package/matrix-check.test.ts'), 'this test is never searched');

  // Outside the toolkit's namespace, by its path on the entry.
  assert.equal(ask('library.copyOnto').exists, true);
  assert.equal(ask('copyIntoDocument').exists, true);

  assert.deepEqual(ask('recipe.noSuchChange'), { exists: false, stub: false, tests: [] });
  assert.equal(ask('recipe.PROBLEM_CODES').exists, false, 'a member that is no function is not a change');

});

test('a call is a call through the namespace or by an imported name, and never a name in a list or a type', () => {

  assert.equal(callsIn('recipe.setDevice(document, id, {});', 'recipe.setDevice'), true);
  assert.equal(callsIn("import { check, setDevice } from '../src/recipe/toolkit.ts';\nsetDevice(document, id, {});", 'recipe.setDevice'), true);
  assert.equal(callsIn("import type { setDevice } from '../src/recipe/toolkit.ts';\nsetDevice(document);", 'recipe.setDevice'), false);
  assert.equal(callsIn("const BUILT = ['setDevice', 'setKey'];", 'recipe.setDevice'), false);
  assert.equal(callsIn('other.setDevice(document);', 'recipe.setDevice'), false);
  assert.equal(callsIn("import { copyIntoDocument } from '../src/index.ts';\ncopyIntoDocument(a, b, c);", 'copyIntoDocument'), true);

});

test('every line of the real editing list has the SDK\'s box and no remote\'s, and names functions the SDK has', { skip: NO_MATRIX }, () => {

  const matrix = readMatrix(MATRIX_FILE);
  const editing = matrix.lines.filter((line) => line.list === 'editing');
  const ask = askTheCode();

  // The control: the list is there, so the checks below are not empty for want of lines.
  assert.notEqual(editing.length, 0);

  for (const line of editing) {
    assert.equal(line.remotes, undefined, `${line.id} has no remote's cell`);
    assert.equal(line.sdk?.can, true, `${line.id} has the SDK's box`);
    const named = [line.function ?? []].flat();
    assert.notEqual(named.length, 0, `${line.id} names a function`);
    for (const name of named) assert.equal(ask(name).exists, true, `${line.id} names ${name}, which the SDK has`);
  }

});


test('with settle, a box nobody settled takes the code\'s answer: built, not built, or a dash with the code\'s sentence; without it, and for a box somebody judged, nothing', () => {

  const matrix = planted({
    'builds': { can: true, shown: false, state: 'not settled' },
    'not-built': { can: true, shown: false, state: 'not settled' },
    'not-on-model': { can: true, shown: false, state: 'not settled' },
    'no-answer': { can: true, shown: false, state: 'not settled' },
    'judged': { can: true, shown: false, state: 'decision' },
  });
  const answers = results({
    'builds': BUILT,
    'not-built': NOT_BUILT,
    'not-on-model': NOT_ON_MODEL,
    'no-answer': IGNORED,
    'judged': NOT_ON_MODEL,
  });

  // The planted matrix is one line with a remote per cell, so a cell is found by its remote.
  const cellOf = (written: ReturnType<typeof rewrite>, id: string) => written.matrix.lines[0]!.remotes![id];

  const settled = rewrite(matrix, answers, true);

  assert.deepEqual(cellOf(settled, 'builds'), { can: true, shown: false, state: 'built' });
  assert.deepEqual(cellOf(settled, 'not-built'), { can: true, shown: false, state: 'not built' });
  assert.deepEqual(cellOf(settled, 'not-on-model'), { can: false, why: (NOT_ON_MODEL as { message: string }).message });
  assert.deepEqual(cellOf(settled, 'no-answer'), { can: true, shown: false, state: 'not settled' });
  assert.deepEqual(cellOf(settled, 'judged'), { can: true, shown: false, state: 'decision' });
  assert.deepEqual(settled.changes.map((change) => change.to).sort(), ['built', 'cannot', 'not built']);

  // The control: without settle the same answers leave every one of these boxes as it was.
  assert.equal(serialise(rewrite(matrix, answers).matrix), serialise(matrix));

});
