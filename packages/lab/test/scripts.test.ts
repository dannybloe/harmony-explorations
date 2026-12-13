/**
 * Every script under `packages/<name>/bin` reads its command line through `@freeharmony-sdk/lab/cli`, and before anything
 * else it does.
 *
 * Before this reader 68 scripts read `process.argv` by hand, each with its own copy of `argument` and `fail`, and only one
 * of them answered `--help`; the rest ran, which is how a `--help` given to `packages/config/bin/render.ts` wrote a
 * file into the lab. So three things are held here, over every script, by reading their text, since a script runs
 * when it is imported and some of them open a remote:
 *
 * * **No script reads `process.argv` itself**, beyond the two entry point checks listed below with their reason.
 * * **Every script that runs calls `commandLine`**, the three modules that are only imported listed with theirs.
 * * **The call is the first thing that runs**: at the top of the module, nothing but imports and comments above it,
 *   or the first statement of the block that runs the script. A call further down would still answer `--help`,
 *   after whatever came before it had run.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PACKAGES = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..');

/** Every script, as `<package>/bin/<file>`. */
function scripts(): string[] {
  const out: string[] = [];
  for (const name of readdirSync(PACKAGES).sort()) {
    const bin = join(PACKAGES, name, 'bin');
    if (!existsSync(bin)) continue;
    for (const file of readdirSync(bin).sort()) if (file.endsWith('.ts')) out.push(`${name}/bin/${file}`);
  }
  return out;
}

const text = (script: string): string => readFileSync(join(PACKAGES, script), 'utf8');

/**
 * The reads of `process.argv` left in a script, and why. Both ask whether the module is the one being run, so that a
 * test importing it does not run it; neither reads an option. `import.meta.main` asks the same and is what the other
 * scripts use, and switching these two to it was left out of a step that was to change no behaviour.
 */
const ENTRY_POINT_CHECKS: Readonly<Record<string, string>> = {
  'silhouettes/bin/extract.ts': 'if (process.argv[1] !== undefined && import.meta.filename === process.argv[1]) {',
  'silhouettes/bin/remotes.ts':
    'if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {',
};

/** Modules under `bin` that are imported and never run, so they read no command line. */
const NOT_RUN: Readonly<Record<string, string>> = {
  'config/bin/corpus.ts': 'the lists of containers the corpus tools and their tests share',
  'config/bin/drawings.ts': "the calibration drawings' keys, read by the codec's tests",
  'config/bin/matrixjudge.ts': "the matrix check's judge, comparison and write, read by bin/matrix-check.ts and its test",
  'config/bin/matrixprobes.ts': "the matrix check's probes, one per line of the matrix, read by its judge and its test",
  'config/bin/takeoverbehaviour.ts': 'what a configuration makes a remote do, read by the takeover census and its round trip tests',
  'keyreader/bin/drawings.ts': "the drawn models' words, read by bin/build.ts and the key reader's tests",
  'lab/bin/fontlicence.ts': 'which packed fonts have no licence beside them, read by the release check and its test',
};

test('the scan found the scripts, rather than nothing', () => {
  // Without this a wrong path would make every check below pass on no files. The count moves with every script
  // added or removed, so a script that appears or goes shows in this diff. 88 with `config/bin/takeovercensus.ts` and
  // the module it reads its comparison from, 89 with `remote/bin/touch-read-back.ts`, 90 with
  // `remote/bin/touch-file-transfer.ts`, 91 with `remote/bin/read-one-settings.ts`, 92 with `bench/bin/learn-code.ts`,
  // 93 with `usb/bin/read-version-repeat.ts`, 94 with `remote/bin/check-record.ts`, 95 with
  // `remote/bin/read-firmware.ts`, 96 with `remote/bin/install-firmware.ts`, 97 with `remote/bin/pack-lab-firmware.ts`,
  // 98 with `remote/bin/clear-saved-delays.ts`, 99 with `remote/bin/reset-remote.ts`, 100 with `lab/bin/fontlicence.ts`,
  // 99 without `config/bin/requirements.ts`, the generator of the requirement documents, gone with them, 102 with
  // `config/bin/matrix-check.ts` and the two modules it reads its probes and its judge from, 103 with
  // `remote/bin/set-clock.ts`, 104 with `lab/bin/fetch-firmware.ts`, 105 with `lab/bin/ensure-inputs.ts`, 106 with
  // `lab/bin/fetch-device-catalog.ts`, 107 with `config/bin/anonymise.ts`.
  const all = scripts();
  assert.equal(all.length, 107);
  for (const one of [...Object.keys(ENTRY_POINT_CHECKS), ...Object.keys(NOT_RUN)]) assert.ok(all.includes(one), one);
});

test('no script reads process.argv itself, beyond the entry point checks listed with their reason', () => {
  const offenders: string[] = [];
  for (const script of scripts()) {
    let source = text(script);
    const allowed = ENTRY_POINT_CHECKS[script];
    if (allowed !== undefined) {
      assert.equal(source.split(allowed).length, 2, `${script} still holds its entry point check, once`);
      source = source.replace(allowed, '');
    }
    if (source.includes('process.argv')) offenders.push(script);
  }
  assert.deepEqual(offenders, []);
});

test('every script that runs reads its command line through @freeharmony-sdk/lab/cli, once', () => {
  const missing: string[] = [];
  for (const script of scripts()) {
    if (NOT_RUN[script] !== undefined) continue;
    const source = text(script);
    const imported = /^import \{[^}]*\bcommandLine\b[^}]*\} from '@freeharmony-sdk\/lab\/cli';$/m.test(source);
    const calls = source.split('commandLine({').length - 1;
    if (!imported || calls !== 1) missing.push(`${script}: imported ${imported}, ${calls} calls`);
  }
  assert.deepEqual(missing, []);
  // And the modules that are only imported read none, so a test importing them never meets a `--help`.
  for (const script of Object.keys(NOT_RUN)) assert.ok(!text(script).includes('commandLine('), script);
});

test('the call is the first thing a script runs', () => {
  const late: string[] = [];
  for (const script of scripts()) {
    if (NOT_RUN[script] !== undefined) continue;
    const lines = text(script).split('\n');
    const at = lines.findIndex((line) => /^\s*(?:const cli = )?commandLine\(\{$/.test(line));
    if (at < 0) {
      late.push(`${script}: no call`);
      continue;
    }
    if (/^\s/.test(lines[at]!)) {
      // Inside the block that runs the script: the first statement of `main` or of the entry point check.
      const before = lines.slice(0, at).filter((line) => line.trim() !== '').at(-1) ?? '';
      if (!/^(?:async )?function main\(\): (?:Promise<)?void>? \{$|^if \(.*\) \{$/.test(before)) late.push(`${script}: after ${before}`);
      continue;
    }
    // At the top of the module: nothing above it but imports and comments.
    let inComment = false;
    let inImport = false;
    for (const line of lines.slice(0, at)) {
      const trimmed = line.trim();
      if (inComment) {
        inComment = !trimmed.includes('*/');
        continue;
      }
      if (inImport) {
        inImport = !trimmed.endsWith(';');
        continue;
      }
      if (trimmed === '' || trimmed.startsWith('//') || trimmed.startsWith('#!')) continue;
      if (trimmed.startsWith('/*')) {
        inComment = !trimmed.includes('*/');
        continue;
      }
      if (line.startsWith('import ')) {
        inImport = !trimmed.endsWith(';');
        continue;
      }
      late.push(`${script}: after ${trimmed}`);
      break;
    }
  }
  assert.deepEqual(late, []);
});
