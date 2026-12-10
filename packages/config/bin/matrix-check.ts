/**
 * **The work list held to the code**: per "setup" line of `matrix/matrix.json` and per release model, what the SDK
 * does when an application states that line; per "editing" line, whether the SDK offers the change and a test
 * exercises it; and every cell where the matrix says otherwise.
 *
 *   node packages/config/bin/matrix-check.ts [--list setup|editing] [--model <key>] [--line <id>] [--matrix <file>]
 *                                            [--jobs <n>] [--write]
 *
 * **`--list`** runs one list alone; without it both run, the editing list first. **The editing list is fast**: it asks
 * the code whether each function a line names is on the SDK's entry, is built, and is called by a test, and builds
 * nothing, so `--list editing` takes a second or two. Its box is ticked by the code alone, so its write sets the tick
 * as well as the state.
 *
 * Each line's probe, `matrixprobes.ts`, states the line on the model's test setup through the document toolkit; the
 * judge, `matrixjudge.ts`, checks and builds the result and compares it with the build of the setup as it was. So a
 * line is built, refused (with the code and sentence of the refusal), ignored (taken, and built to the same bytes, a
 * defect: a person would set it and nothing would happen) or has no probe, with the reason.
 *
 * **`--write`** sets the state of the open boxes the code settles, `built` or `not built`, and nothing else, in the
 * file's own form; without it nothing is written and the changes it would make are printed. `--matrix` names another
 * file, a copy to try the write on. `--model` and `--line` narrow the run to one model's key, `harmony-650`, or one
 * line's id, and a write then touches only the cells judged.
 *
 * **`--settle`**, with `--write`, also gives the boxes nobody had settled the code's answer: built, not built, or a
 * dash with the code's sentence where the model has no such thing.
 *
 * Nothing here opens a remote. Every build is made in memory, without our record and, but for the lines about Help,
 * without Help. **A model with a screen still takes about fifty real builds**, one per probe its toolkit takes, at
 * seconds each, so the models run side by side, each in a process of its own: `--jobs`, four by default, says how
 * many at once, and four keep the memory they take bounded, about a gigabyte each. A child is this script run on one
 * model with `--results`, which prints that model's outcomes as JSON and nothing else.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { commandLine, fail } from '@freeharmony-sdk/lab/cli';
import {
  askTheCode,
  disagreements,
  editingDisagreements,
  editingRewrite,
  editingWords,
  judge,
  judgeEditing,
  MATRIX_FILE,
  MATRIX_MODELS,
  outcomeWords,
  readMatrix,
  realBuilder,
  rewrite,
  serialise,
  touchAccount,
  type EditingVerdict,
  type Matrix,
  type Outcome,
} from './matrixjudge.ts';
import { NO_PROBE, PROBES } from './matrixprobes.ts';

const cli = commandLine({
  usage: [
    'usage: node packages/config/bin/matrix-check.ts [--list setup|editing] [--model <key>] [--line <id>] [--matrix <file>] [--jobs <n>] [--write] [--settle]',
    '       --results    judge one model and print its outcomes as JSON, which is how the script runs each model',
  ].join('\n'),
  flags: ['write', 'results', 'settle'],
  values: ['model', 'line', 'matrix', 'jobs', 'list'],
});

const path = cli.value('matrix') ?? MATRIX_FILE;
const matrix = readMatrix(path);
const onlyModel = cli.value('model');
const onlyLine = cli.value('line');
const onlyList = cli.value('list');
const models = MATRIX_MODELS.filter((model) => onlyModel === undefined || model.key === onlyModel);
const lines = matrix.lines.filter((line) => line.list === 'setup' && (onlyLine === undefined || line.id === onlyLine));
const editing = matrix.lines.filter((line) => line.list === 'editing' && (onlyLine === undefined || line.id === onlyLine));
const names = new Map(matrix.remotes.map((remote) => [remote.key, remote.name]));

// A list runs where it was asked for, or, asked for neither, where it holds a line the run covers: `--line` naming an
// editing line then runs no model.
const runsSetup = onlyList === 'setup' || (onlyList === undefined && lines.length > 0);
const runsEditing = onlyList === 'editing' || (onlyList === undefined && editing.length > 0);

const jobs = Number(cli.value('jobs') ?? '4');

if (onlyList !== undefined && onlyList !== 'setup' && onlyList !== 'editing') fail(`--list takes setup or editing, not ${onlyList}`);
if (onlyList === 'editing' && onlyModel !== undefined) fail('--model narrows the setup list; the editing list is asked of the code alone');
if (!Number.isInteger(jobs) || jobs < 1) fail(`--jobs takes a whole number from 1, not ${cli.value('jobs')}`);
if (models.length === 0) fail(`no release model has the key ${onlyModel}; the keys are ${MATRIX_MODELS.map((one) => one.key).join(', ')}`);
if (runsSetup && lines.length === 0) fail(`no setup line has the id ${onlyLine}`);
if (runsEditing && editing.length === 0) fail(`no editing line has the id ${onlyLine}`);
if (!runsSetup && !runsEditing) fail(`no line has the id ${onlyLine}`);

/** One model's outcomes, line by line, judged here. */
function judgedHere(key: string): [string, Outcome][] {

  const model = MATRIX_MODELS.find((one) => one.key === key)!;
  // One builder per model, so what it keeps of the builds it made goes with the model.
  const build = realBuilder(touchAccount());
  const base = model.base();

  return lines.map((line) => [line.id, judge(line.id, base, { build })]);

}

// A child: one model, its outcomes on standard output and nothing else, for the parent to read.
if (cli.flag('results')) {
  if (models.length !== 1) fail('--results judges one model, named with --model');
  const json = JSON.stringify(judgedHere(models[0]!.key));
  // A pipe is written asynchronously on macOS, so the exit waits for the write rather than cutting the JSON short.
  await new Promise<void>((resolve) => process.stdout.write(json, () => resolve()));
  process.exit(0);
}

/**
 * One model's outcomes, judged by this script run as a child on that model alone, so models run side by side. What
 * the child says on its error stream comes through, and a child that fails fails the run.
 */
function judgedApart(key: string): Promise<[string, Outcome][]> {

  const args = [
    fileURLToPath(import.meta.url),
    '--model',
    key,
    '--matrix',
    path,
    '--results',
    ...(onlyLine === undefined ? [] : ['--line', onlyLine]),
  ];

  return new Promise((resolve, reject) => {

    const child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'inherit'] });
    const out: Buffer[] = [];

    child.stdout.on('data', (chunk: Buffer) => out.push(chunk));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve(JSON.parse(Buffer.concat(out).toString('utf8')) as [string, Outcome][]);
      else reject(new Error(`the child judging ${key} ended with ${code}`));
    });

  });

}

/**
 * The editing list, judged and printed: per line what the code says, every line whose box says otherwise, and the
 * matrix with those boxes set, which the write starts from.
 */
function checkEditing(given: Matrix): { matrix: Matrix; changes: number } {

  const ask = askTheCode();
  const verdicts = new Map<string, EditingVerdict>(editing.map((line) => [line.id, judgeEditing(line, ask)]));
  const counts = new Map<string, number>();

  for (const verdict of verdicts.values()) counts.set(verdict.kind, (counts.get(verdict.kind) ?? 0) + 1);

  const said = [...counts].map((pair) => `${pair[1]} ${pair[0]}`);
  console.log(`Checked ${editing.length} editing lines against the code: ${said.join(', ')}.`);

  const absent = editing.filter((line) => ['missing', 'unnamed'].includes(verdicts.get(line.id)!.kind));
  console.log(`\nEditing lines naming a function the SDK does not have, or none (${absent.length}):`);
  for (const line of absent) console.log(`  ${line.line}: the SDK ${editingWords(verdicts.get(line.id)!)}`);

  const found = editingDisagreements(given, verdicts);
  console.log(`\nWhere the editing list and the code disagree (${found.length}):`);
  for (const one of found) console.log(`  ${one.line}: the matrix says ${one.matrix}; the SDK ${one.code}`);

  const written = editingRewrite(given, verdicts);
  console.log(`\n${cli.flag('write') ? 'Written' : 'What --write would change'} on the editing list (${written.changes.length}):`);
  for (const change of written.changes) console.log(`  ${change.line}: ${change.from} to ${change.to}`);

  return { matrix: written.matrix, changes: written.changes.length };

}

const edited = runsEditing ? checkEditing(matrix) : { matrix, changes: 0 };

// The editing list alone builds nothing, so it ends here.
if (!runsSetup) {
  if (cli.flag('write') && edited.changes > 0) writeFileSync(path, serialise(edited.matrix));
  process.exit(0);
}

if (runsEditing) console.log('');

// A probe for a line the matrix no longer has, or a setup line with neither a probe nor a reason, is said first: the
// two lists have drifted apart, and the test holds them together.
const ids = new Set(matrix.lines.map((line) => line.id));
for (const id of Object.keys(PROBES)) if (!ids.has(id)) console.log(`a probe names no line of the matrix: ${id}`);
for (const line of matrix.lines.filter((one) => one.list === 'setup')) {
  if (PROBES[line.id] === undefined && NO_PROBE[line.id] === undefined) console.log(`a setup line has no probe and no reason: ${line.id}`);
}

const results = new Map<string, Map<string, Outcome>>();
const started = performance.now();
const waiting = models.map((model) => model.key);

/** Takes the next model off the queue until none is left: `jobs` of these run at once. */
async function worker(): Promise<void> {

  for (let key = waiting.shift(); key !== undefined; key = waiting.shift()) {

    const from = performance.now();
    // One model alone is judged here, which needs no second process.
    const outcomes = models.length === 1 ? judgedHere(key) : await judgedApart(key);

    for (const pair of outcomes) {
      const per = results.get(pair[0]) ?? new Map<string, Outcome>();
      per.set(key, pair[1]);
      results.set(pair[0], per);
    }

    console.error(`${names.get(key) ?? key}: ${lines.length} lines in ${((performance.now() - from) / 1000).toFixed(1)} s`);

  }

}

await Promise.all(Array.from({ length: Math.min(jobs, models.length) }, () => worker()));

console.log(`Checked ${lines.length} setup lines on ${models.length} models in ${((performance.now() - started) / 1000).toFixed(1)} s.`);

// Per model, how many lines came out each way.
console.log('\nPer model:');
for (const model of models) {
  const counts = new Map<string, number>();
  for (const line of lines) {
    const kind = results.get(line.id)?.get(model.key)?.kind ?? 'none';
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  const said = ['built', 'refused', 'ignored', 'unchanged', 'unstated', 'failed', 'no probe']
    .filter((kind) => counts.has(kind))
    .map((kind) => `${counts.get(kind)} ${kind}`);
  console.log(`  ${names.get(model.key) ?? model.key}: ${said.join(', ')}`);
}

const found = disagreements(matrix, results);
console.log(`\nWhere the matrix and the code disagree (${found.length}):`);
for (const one of found) console.log(`  ${one.line} | ${one.remote}: the matrix says ${one.matrix}; the code ${one.code}`);

/** Every cell whose outcome is of one of `kinds`, as a line each. */
function listed(kinds: readonly string[]): string[] {

  const out: string[] = [];

  for (const line of lines) {
    for (const model of models) {
      const outcome = results.get(line.id)?.get(model.key);
      if (outcome === undefined || !kinds.includes(outcome.kind)) continue;
      const cell = line.remotes?.[model.key];
      const matrixSays = cell === undefined ? '' : `; the matrix: ${cell.can !== true ? 'a dash' : cell.shown === true ? 'shown' : cell.state ?? 'open'}`;
      out.push(`  ${line.line} | ${names.get(model.key) ?? model.key}: ${outcomeWords(outcome)}${matrixSays}`);
    }
  }

  return out;

}

const ignored = listed(['ignored']);
console.log(`\nTaken and built to the same bytes, a person would set it and nothing would happen (${ignored.length}):`);
for (const one of ignored) console.log(one);

// Built, but the first device or activity the probe picked built the same bytes: not a defect of the line, and the
// first may still be one, an input delay on a device whose inputs are states of its own.
const firstSame: string[] = [];
for (const line of lines) {
  for (const model of models) {
    const outcome = results.get(line.id)?.get(model.key);
    if (outcome?.kind === 'built' && outcome.elsewhere === true) firstSame.push(`  ${line.line} | ${names.get(model.key) ?? model.key}`);
  }
}
console.log(`\nBuilt, though the first device or activity the probe picked built the same bytes (${firstSame.length}):`);
for (const one of firstSame) console.log(one);

const gaps = listed(['unchanged', 'unstated', 'failed']);
console.log(`\nNot judged, a gap of the probe or of the base (${gaps.length}):`);
for (const one of gaps) console.log(one);

const without = lines.filter((line) => PROBES[line.id] === undefined);
console.log(`\nLines with no probe (${without.length}):`);
for (const line of without) console.log(`  ${line.line}: ${NO_PROBE[line.id] ?? 'no reason given'}`);

// Set on the matrix the editing list's check left, so one write carries both lists' changes.
const written = rewrite(edited.matrix, results, cli.flag('settle'));
console.log(`\n${cli.flag('write') ? 'Written' : 'What --write would change'} (${written.changes.length}):`);
for (const change of written.changes) console.log(`  ${change.line} | ${change.remote}: ${change.from ?? 'no state'} to ${change.to}`);

if (cli.flag('write') && written.changes.length + edited.changes > 0) writeFileSync(path, serialise(written.matrix));
