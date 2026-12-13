/**
 * Make one file anonymous before it joins the repository, and refuse it when a value that must not survive did.
 *
 *   node packages/config/bin/anonymise.ts --in <file> --out <file or folder> --known <file>
 *
 * The route every configuration, region read, Harmony Touch file and service reply takes into this repository, ours
 * and every file somebody sends. What it blanks and what it keeps is `anonymise` in the codec,
 * `src/container/anonymise.ts`; this script reads the files, writes the result and makes the last check, which is the
 * one that matters: **it reads the written file back and looks for every value of `--known` in it**, in every form
 * `knownValuesLeft` lists, and where one is left it deletes what it wrote and says which line of the list matched.
 *
 * **`--known` is a list kept outside the repository**, one value a line: the sender's serials, e-mail addresses,
 * names and account numbers, the values that must not survive whatever field they turn up in. A list inside the
 * repository is refused, since it would publish exactly what it protects.
 *
 * **It never prints a value.** What it says is the kind of file, which fields held something and how many, and the
 * line numbers of the list it matched; so its output can be pasted anywhere.
 */
import { existsSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { anonymise, AnonymiseError, KnownValuesError, knownValuesLeft, readKnownValues } from '../src/internal.ts';
import type { Anonymised, KnownValue } from '../src/internal.ts';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';

const cli = commandLine({
  usage: [
    'usage: node packages/config/bin/anonymise.ts --in <file> --out <file or folder> --known <file>',
    '',
    'Writes <file> made anonymous to --out, or into --out under its own name when --out is a folder.',
    'Blanked: a remote\'s serial and its identity block, a person\'s names, e-mail addresses, account numbers and',
    'ids, user ids, cookies and login or auth tokens. Kept: device names, activity names and everything else.',
    'The kind of file is recognised by its content; a file of no known kind is refused, not passed through.',
    '',
    '--known names a list outside the repository, one value a line (# starts a comment): serials, addresses,',
    'names and account numbers that must not survive. The written file is searched for each, as bytes, UTF-8,',
    'UTF-16LE, hex, base64 and with and without separators; if any is left the output is deleted and the line',
    'numbers of the list that matched are printed. No value is ever printed.',
    '',
  ].join('\n'),
  values: ['in', 'out', 'known'],
});

// Given nothing, it says how it is used, as `--help` does.
if (cli.words.length === 0) cli.help();

const input = resolve(cli.value('in') ?? fail('--in is the file to make anonymous'));
const outArgument = resolve(cli.value('out') ?? fail('--out is where the result goes, a file or a folder'));
const knownPath = resolve(cli.value('known') ?? fail('--known is the list of values that must not survive'));

/** The repository this script is in, three folders up from `packages/config/bin`. */
const REPOSITORY = fileURLToPath(new URL('../../../', import.meta.url));

/** Whether a path, followed through its links, is inside the repository. */
function insideRepository(path: string): boolean {

  const real = realpathSync(path);
  const root = realpathSync(REPOSITORY);

  return real === root || real.startsWith(root.endsWith(sep) ? root : root + sep);

}

if (!existsSync(knownPath)) fail('--known names no file');

// The list names what must not be published, so a list inside the repository is the leak it exists to prevent.
if (insideRepository(knownPath)) fail('--known is inside the repository; keep the list of known values outside it');

const output = existsSync(outArgument) && statSync(outArgument).isDirectory()
  ? join(outArgument, basename(input))
  : outArgument;

if (resolve(output) === input) fail('--out would overwrite --in; write the result somewhere else');

/** The list of known values, or the reason it cannot be used, naming a line and never a value. */
function knownValues(): KnownValue[] {
  try {
    return readKnownValues(readFileSync(knownPath, 'utf8'));
  } catch (error) {
    if (error instanceof KnownValuesError) fail(error.message);
    throw error;
  }
}

/** The input made anonymous, or the reason it is refused. */
function anonymised(bytes: Uint8Array): Anonymised {
  try {
    return anonymise(bytes, basename(input));
  } catch (error) {
    if (error instanceof AnonymiseError) fail(`refused: ${error.message}`);
    throw error;
  }
}

const known = knownValues();
const bytes = new Uint8Array(readFileSync(input));
// Which values the file held before is worth saying: a value the list names that the input never held is a value the
// check below cannot have caught being blanked, and a person reading the report should know which.
const before = knownValuesLeft(bytes, known);
const result = anonymised(bytes);

writeFileSync(output, result.bytes);

// The check reads what is on disk, not what was meant to be written.
const left = knownValuesLeft(new Uint8Array(readFileSync(output)), known);

if (left.length > 0) {
  rmSync(output);
  console.error(`refused: ${basename(input)} still holds the values on line ${left.join(', ')} of ${basename(knownPath)}.`);
  console.error('The output was deleted. Nothing of the values is printed; look in the file itself.');
  process.exit(1);
}

console.log(`${basename(input)}: ${result.kind}, written to ${output}`);

if (result.blanked.size === 0) {
  console.log('  nothing blanked: no field the decision names held a value');
}

for (const [field, count] of result.blanked) {
  console.log(`  ${field}: ${count} ${count === 1 ? 'value' : 'values'} blanked`);
}

console.log(before.length === 0
  ? `  the input held none of the ${known.length} known values`
  : `  the input held the values on line ${before.join(', ')} of the known list; the output holds none`);
