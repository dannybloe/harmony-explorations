/**
 * Make present what a whole run needs from outside, before `make all` and `make full` start a test: an input its
 * variable names is used as it is, one not given is fetched as the SDK fetches it, and only a fetch that fails stops
 * the run, with a plain error naming the variable as the way around it. `packages/lab/src/inputs.ts` lists the inputs.
 *
 *   node packages/lab/bin/ensure-inputs.ts
 *
 * Exits 1, before any test runs, when an input could not be made present. `make test-nolab` and `make test-partial`
 * never run this, since a fresh clone with nothing fetched is what they measure.
 */
import { commandLine } from '@freeharmony-sdk/lab/cli';
import { downloadFromGitHub } from '../src/devicecatalog.ts';
import { downloadFromArchive } from '../src/firmwarearchive.ts';
import { ensureInputs, INPUT_VARIABLES } from '../src/inputs.ts';

commandLine({
  usage: [
    'usage: node packages/lab/bin/ensure-inputs.ts',
    '',
    'Makes present what a whole run needs from outside, fetching what was not given, and fails',
    `before any test runs when it cannot. Reads ${INPUT_VARIABLES.join(', ')}.`,
  ].join('\n'),
});

const reasons = await ensureInputs({
  fetcher: downloadFromArchive,
  catalogueFetcher: downloadFromGitHub,
  line: (text) => process.stdout.write(`${text}\n`),
});

if (reasons.length > 0) {
  process.stderr.write(`${reasons.join('\n\n')}\n`);
  process.exit(1);
}
