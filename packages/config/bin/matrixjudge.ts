/**
 * **The matrix check's judge**: what the code does with each probe of `matrixprobes.ts` on each release model, and
 * where that disagrees with the work list, `matrix/matrix.json`. `matrix-check.ts` is the thin script over it.
 *
 * **What a probe's outcome is**, in the order the judge asks:
 *
 * * `no probe`, the line is on `NO_PROBE`;
 * * `unstated`, the base holds nothing the probe can state the line with, a gap of the base and not an answer;
 * * `refused`, the toolkit's change refuses it, the check lists a problem it did not list for the base, or the build
 *   refuses it, with the refusal's code and sentence;
 * * `unchanged`, the probe returned the document it was given: a probe that states nothing, a defect of the probe,
 *   kept apart so that it is never reported as the code ignoring something;
 * * `ignored`, accepted with no problem and built byte for byte as the base: a person would set it and nothing would
 *   happen, the defect this check exists to find;
 * * `built`, accepted with no problem and built otherwise than the base;
 * * `failed`, anything else thrown, which is a fault in the code or the probe and is printed as such.
 *
 * **The builds compared are built alike**: at one fixed moment, without our record, which carries the document's
 * checksum and would make every change differ, and without Help unless the probe asks for it. So two builds differ only
 * where the document does.
 *
 * **How a matrix cell and an outcome disagree**, both ways: the matrix says built (its state, or a tick) and the code
 * refuses or ignores it; the matrix says not built and the code builds it; the matrix has a dash and the code builds
 * it; the matrix says not settled and the code answers, building or refusing.
 *
 * **What the write changes**, and nothing else: an open box's state, `built` where the code builds and `not built`
 * where it refuses as not built. A box waiting on a decision or not settled is left as it is, and so is everything
 * that is not a state: whether the remote can, whether it was shown, the releases and the sentences. The file is
 * written in the form `matrix/lib.mjs` writes it, `serialise`.
 *
 * Imported by `matrix-check.ts` and by `test/package/matrix-check.test.ts`, and never run itself.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  buildFromRecipe,
  builtDigest,
  ComposeError,
  copyIntoDocument,
  NotBuiltError,
  recipe,
  RecipeError,
  type Recipe,
  type TouchAccount,
} from '../src/node.ts';
import { NO_PROBE, PROBES, stops, Unstated, type Candidates, type Prepared, type Probe } from './matrixprobes.ts';

// ---------------------------------------------------------------------------------------------------
// The matrix's shape, as far as the check reads it
// ---------------------------------------------------------------------------------------------------

/** One remote's cell of a line: a dash where `can` is false, otherwise a box, ticked where `shown`. */
export interface MatrixCell {
  readonly can: boolean;
  readonly shown?: boolean;
  readonly state?: string;
  readonly [other: string]: unknown;
}

export interface MatrixLine {
  readonly id: string;
  readonly list: string;
  readonly line: string;
  readonly remotes: Readonly<Record<string, MatrixCell>>;
  readonly [other: string]: unknown;
}

export interface Matrix {
  readonly releases: readonly string[];
  readonly remotes: readonly { readonly key: string; readonly name: string }[];
  readonly lines: readonly MatrixLine[];
}

/** The matrix file, from the repository root. */
export const MATRIX_FILE = fileURLToPath(new URL('../../../matrix/matrix.json', import.meta.url));

/** The matrix read from `path`. */
export function readMatrix(path: string): Matrix {
  return JSON.parse(readFileSync(path, 'utf8')) as Matrix;
}

/**
 * The file's own form, as `matrix/lib.mjs` writes it: JSON indented by one space, the keys in the order they hold, a
 * newline at the end. Reproduced here rather than imported, since that module is plain JavaScript loaded by a page
 * and carries no types; `test/package/matrix-check.test.ts` holds the two to the same bytes for the real file.
 */
export function serialise(matrix: Matrix): string {
  return `${JSON.stringify(matrix, null, 1)}\n`;
}

// ---------------------------------------------------------------------------------------------------
// The release models and their bases
// ---------------------------------------------------------------------------------------------------

const REFERENCES = new URL('../test/references/', import.meta.url);

/** A reference recipe, opened through the toolkit as an application opens a document. */
function reference(name: string): Recipe {
  return recipe.open(JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8')));
}

/**
 * The invented account a Harmony Touch's documents are built with, given a household address of nobody's: without one
 * a Touch is asked for no favourite channels, so a build would refuse every favourite a probe states for want of an
 * address and not for anything the line is about.
 */
export function touchAccount(): TouchAccount {

  const account = JSON.parse(readFileSync(new URL('john-doe-account.json', REFERENCES), 'utf8')) as { context: Record<string, unknown> };

  return { ...account, context: { ...account.context, HouseholdUserProfileUri: 'household-of-nobody' } } as unknown as TouchAccount;

}

/**
 * The release models by the matrix's key, each with its base: its reference test setup. **The Harmony 300 has none**,
 * only an empty document, so its base is the Harmony 350's test setup imported into the empty Harmony 300 through
 * the toolkit, as a person moves a setup to another model; the import leaves out the fifth favourite channel, which a
 * Harmony 300 has no key for. **The Harmony 600's** is the five devices of the test setup it holds, its reference.
 */
export const MATRIX_MODELS: readonly { readonly key: string; readonly base: () => Recipe }[] = [
  { key: 'harmony-one', base: () => reference('one-test') },
  {
    key: 'harmony-300',
    base: () => {
      const source = reference('h350-test');
      return copyIntoDocument(source, reference('h300-empty'), {
        devices: source.devices.map((one) => one.id!),
        activities: source.activities.map((one) => one.id!),
      }).document;
    },
  },
  { key: 'harmony-350', base: () => reference('h350-test') },
  { key: 'harmony-600', base: () => reference('h600-five') },
  { key: 'harmony-650', base: () => reference('h650-test') },
  { key: 'harmony-665', base: () => reference('h665-test') },
  { key: 'harmony-700', base: () => reference('h700-test-bright') },
  { key: 'harmony-touch', base: () => reference('touch-test') },
];

// ---------------------------------------------------------------------------------------------------
// Outcomes
// ---------------------------------------------------------------------------------------------------

/** Where a refusal came from: the toolkit's change, the check, or the build. */
export type RefusedAt =
  | 'change'
  | 'check'
  | 'build';

/**
 * What the code did with one line on one model. `elsewhere` on a built line says the first device or activity the probe
 * picked built the same bytes, and another built differently: the line is built, and the first is worth a look.
 */
export type Outcome =
  | { readonly kind: 'built'; readonly elsewhere?: true }
  | { readonly kind: 'refused'; readonly at: RefusedAt; readonly code: string; readonly message: string }
  | { readonly kind: 'ignored' }
  | { readonly kind: 'unchanged' }
  | { readonly kind: 'unstated'; readonly reason: string }
  | { readonly kind: 'no probe'; readonly reason: string }
  | { readonly kind: 'failed'; readonly message: string };

/** What builds a document, as the digest of what it built: `builtDigest`, or a stand in a test hands over. */
export type Builder = (document: Recipe, help: boolean) => string;

/** What checks a document: `recipe.check`, or a stand in. */
export type Checker = (document: Recipe) => readonly recipe.Problem[];

/**
 * The moment every build is made at, so two builds of one document are the same bytes. Not any moment serves: a
 * Harmony One's build counts its stamp from a year of its own, and a moment before it does not fit the stamp's bytes,
 * so the Harmony One's build of the year 2000 throws a range error rather than refusing.
 */
const BUILT_AT = '2020-01-01T00:00:00';

/**
 * The builder the script uses: `buildFromRecipe` without our record and with Help as asked, each document built once,
 * since many probes share a base or a preparation.
 */
export function realBuilder(account: TouchAccount): Builder {

  const built = new Map<string, string>();

  return (document, help) => {

    const key = `${help}\n${JSON.stringify(document)}`;
    const known = built.get(key);

    if (known !== undefined) return known;

    const digest = builtDigest(buildFromRecipe(document, {
      builtAt: BUILT_AT,
      account,
      record: false,
      activityHelp: help,
    }));
    built.set(key, digest);

    return digest;

  };

}

/** The checker the script uses: the toolkit's check, judging the build without our record, as the builds compared. */
export const realChecker: Checker = (document) => recipe.check(document, { record: false });

/**
 * A value as JSON with every object's keys in one order, so two documents that state the same things compare equal
 * whatever order a change wrote their members in.
 */
export function canonical(value: unknown): string {

  return JSON.stringify(value, (_key, held: unknown) => {
    if (held === null || typeof held !== 'object' || Array.isArray(held)) return held;
    const entries = Object
      .entries(held as Record<string, unknown>)
      .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    return Object.fromEntries(entries);
  });

}

/** A problem as text, so two lists are compared by what they say. */
const problemText = (problem: recipe.Problem): string => JSON.stringify([problem.severity, problem.code, problem.place, problem.message]);

/** A refusal thrown by the toolkit or the build, as an outcome; anything else as `failed`. */
function refusal(error: unknown, at: RefusedAt): Outcome {

  if (error instanceof NotBuiltError) {
    return {
      kind: 'refused',
      at,
      code: 'not-built',
      message: error.message,
    };
  }

  if (error instanceof recipe.ChangeRefused) {
    return {
      kind: 'refused',
      at,
      code: error.reason,
      message: error.message,
    };
  }

  if (error instanceof ComposeError) {
    return {
      kind: 'refused',
      at,
      code: 'build-refuses',
      message: error.message,
    };
  }

  if (error instanceof RecipeError) {
    return {
      kind: 'refused',
      at,
      code: 'recipe',
      message: error.message,
    };
  }

  return { kind: 'failed', message: error instanceof Error ? `${error.name}: ${error.message}` : String(error) };

}

/** The options of one judgement: the builder and the checker, each the real one where not given. */
export interface JudgeOptions {
  readonly build: Builder;
  readonly check?: Checker;
}

/**
 * What the code does with one line on one model: the line's probe run on `base`, the result checked and built, and the
 * build compared with the base's, or with the preparation's where the probe made one.
 */
export function judge(
  id: string,
  base: Recipe,
  options: JudgeOptions,
  probes: Readonly<Record<string, Probe>> = PROBES,
  without: Readonly<Record<string, string>> = NO_PROBE,
): Outcome {

  const { build } = options;
  const check = options.check ?? realChecker;
  const probe = probes[id];

  if (probe === undefined) {
    const reason = without[id];
    return { kind: 'no probe', reason: reason ?? 'no probe is written for this line and it is not on the list of lines without one' };
  }

  let stated: Recipe | Prepared | Candidates;
  try {
    stated = probe.state(base);
  } catch (error) {
    if (error instanceof Unstated) return { kind: 'unstated', reason: error.message };
    return refusal(error, 'change');
  }

  const help = probe.help === true;
  const one = (made: Recipe | Prepared): Outcome => judgeStated(
    made,
    base,
    { build, check, help },
  );

  if (!('taken' in stated)) return one(stated);

  const first = one(stated.taken);

  if (first.kind !== 'ignored') return first;

  // Only a line every candidate ignores is ignored; the others are tried up to a bound, since each costs two builds.
  let tried = 0;
  for (const other of stated.others()) {
    if (tried === MORE_CANDIDATES) break;
    tried += 1;
    if (one(other).kind === 'built') return { kind: 'built', elsewhere: true };
  }

  return first;

}

/** How many candidates past the first a line the first ignores is tried on. */
const MORE_CANDIDATES = 3;

/** One stated document judged: the check, then the builds, before and after. */
function judgeStated(
  stated: Recipe | Prepared,
  base: Recipe,
  options: { build: Builder; check: Checker; help: boolean },
): Outcome {

  const { build, check, help } = options;
  const before = 'before' in stated ? stated.before : base;
  const after = 'before' in stated ? stated.after : stated;

  // A probe that hands back what it was given states nothing, and is said to, rather than its build being found the
  // same as the base's and called ignored.
  if (canonical(after) === canonical(before)) return { kind: 'unchanged' };

  // Held against the base and not the preparation, so a preparation the model refuses, a sequence on a remote that
  // runs none, refuses the line it was made for.
  try {
    const known = new Set(check(base).map(problemText));
    const raised = check(after).filter((problem) => !known.has(problemText(problem)) && stops(problem));
    const first = raised[0];
    if (first !== undefined) {
      return {
        kind: 'refused',
        at: 'check',
        code: first.code,
        message: first.message,
      };
    }
  } catch (error) {
    return refusal(error, 'check');
  }

  // A build that refuses the preparation refuses the line too; one that refuses only the probe's own change says so
  // the same way.
  let was: string;
  let now: string;
  try {
    was = build(before, help);
    now = build(after, help);
  } catch (error) {
    return refusal(error, 'build');
  }

  return now === was ? { kind: 'ignored' } : { kind: 'built' };

}

// ---------------------------------------------------------------------------------------------------
// Against the matrix
// ---------------------------------------------------------------------------------------------------

/** What the check found: per line id, per remote key, the outcome. */
export type Results = ReadonlyMap<string, ReadonlyMap<string, Outcome>>;

/** One cell where the matrix and the code disagree, in words. */
export interface Disagreement {
  readonly id: string;
  readonly line: string;
  readonly remote: string;
  readonly matrix: string;
  readonly code: string;
}

/** What a matrix cell says, in a few words. */
export function cellWords(cell: MatrixCell | undefined): string {

  if (cell === undefined) return 'nothing';
  if (cell.can !== true) return 'a dash, the remote cannot';
  if (cell.shown === true) return 'shown working';

  return cell.state === undefined ? 'an open box with no state' : `open, ${cell.state}`;

}

/** What the code did, in a few words. */
export function outcomeWords(outcome: Outcome): string {

  switch (outcome.kind) {
    case 'built': return outcome.elsewhere === true
      ? 'builds it, on another device or activity than the first the probe picked, which built the same bytes'
      : 'builds it';
    case 'ignored': return 'takes it and builds the same bytes as without it';
    case 'unchanged': return 'the probe changed nothing';
    case 'refused': return `refuses it at the ${outcome.at}, ${outcome.code}: ${outcome.message}`;
    case 'unstated': return `not stated: ${outcome.reason}`;
    case 'no probe': return `no probe: ${outcome.reason}`;
    case 'failed': return `failed: ${outcome.message}`;
  }

}

/** Whether a cell says the line is built on the remote: ticked, or open as built. */
const saysBuilt = (cell: MatrixCell): boolean => cell.can === true && (cell.shown === true || cell.state === 'built');

/** Whether a cell is an open box in `state`. */
const openAs = (cell: MatrixCell, state: string): boolean => cell.can === true && cell.shown !== true && cell.state === state;

/** Whether the code answered: it built the line or refused it. */
const answered = (outcome: Outcome): boolean => outcome.kind === 'built' || outcome.kind === 'refused';

/**
 * Whether a cell and an outcome disagree, by the four rules of the module's header. False where they agree, and where
 * the outcome is no answer at all, a probe that stated nothing or a line with no probe, which the script lists apart.
 */
export function disagreement(cell: MatrixCell, outcome: Outcome): boolean {

  if (saysBuilt(cell)) return outcome.kind === 'refused' || outcome.kind === 'ignored';
  if (cell.can !== true) return outcome.kind === 'built';
  if (openAs(cell, 'not built')) return outcome.kind === 'built';
  if (openAs(cell, 'not settled')) return answered(outcome);

  return false;

}

/** Every cell where the matrix and the code disagree, in the matrix's order of lines and remotes. */
export function disagreements(matrix: Matrix, results: Results): Disagreement[] {

  const found: Disagreement[] = [];

  for (const line of matrix.lines) {
    const outcomes = results.get(line.id);
    if (outcomes === undefined) continue;
    for (const remote of matrix.remotes) {
      const outcome = outcomes.get(remote.key);
      const cell = line.remotes[remote.key];
      if (outcome === undefined || cell === undefined || !disagreement(cell, outcome)) continue;
      found.push({
        id: line.id,
        line: line.line,
        remote: remote.name,
        matrix: cellWords(cell),
        code: outcomeWords(outcome),
      });
    }
  }

  return found;

}

/** One state the write changes. */
export interface StateChange {
  readonly id: string;
  readonly line: string;
  readonly remote: string;
  readonly from: string | undefined;
  readonly to: string;
}

/**
 * The state an open box takes from an outcome, or undefined where the write leaves it: `built` where the code builds,
 * `not built` where it refuses as not built; never for a box waiting on a decision or not settled.
 */
export function stateFrom(cell: MatrixCell, outcome: Outcome): string | undefined {

  if (cell.can !== true || cell.shown === true) return undefined;
  if (cell.state === 'decision' || cell.state === 'not settled') return undefined;
  if (outcome.kind === 'built') return 'built';
  if (outcome.kind === 'refused' && outcome.code === 'not-built') return 'not built';

  return undefined;

}

/** A cell with its state set, every other key in its place; a state it did not have goes after `shown`. */
function withState(cell: MatrixCell, state: string): MatrixCell {

  if (Object.hasOwn(cell, 'state')) return { ...cell, state };

  const entries = Object.entries(cell);
  const at = entries.findIndex((entry) => entry[0] === 'shown');
  entries.splice(at < 0 ? entries.length : at + 1, 0, ['state', state]);

  return Object.fromEntries(entries) as MatrixCell;

}

/**
 * The matrix with every open box's state the code settles set, and the list of what changed; the matrix given is left
 * as it was. Only cells the results judge are touched.
 */
export function rewrite(
  matrix: Matrix,
  results: Results,
): { readonly matrix: Matrix; readonly changes: readonly StateChange[] } {

  const changes: StateChange[] = [];
  const names = new Map(matrix.remotes.map((remote) => [remote.key, remote.name]));

  const lines = matrix.lines.map((line) => {

    const outcomes = results.get(line.id);

    if (outcomes === undefined) return line;

    let remotes = line.remotes;
    for (const [key, outcome] of outcomes) {
      const cell = remotes[key];
      if (cell === undefined) continue;
      const state = stateFrom(cell, outcome);
      if (state === undefined || state === cell.state) continue;
      changes.push({
        id: line.id,
        line: line.line,
        remote: names.get(key) ?? key,
        from: cell.state,
        to: state,
      });
      remotes = { ...remotes, [key]: withState(cell, state) };
    }

    return remotes === line.remotes ? line : { ...line, remotes };

  });

  return { matrix: { ...matrix, lines }, changes };

}
