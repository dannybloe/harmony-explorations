/**
 * One step of a staged try of the bench Harmony Touch's file transfer, by hand, for the stored pictures no other
 * route hands back.
 *
 *   node packages/remote/bin/touch-file-transfer.ts --step state|on|off|index|file [--file <name>]
 *   HARMONY_ENABLE_WRITES=1 HARMONY_TOUCH_REQUESTS=1 HARMONY_TOUCH_FILE_TRANSFER=1 \
 *     node packages/remote/bin/touch-file-transfer.ts --step on|off|index|file [--file <name>] --commit
 *   node packages/remote/bin/touch-file-transfer.ts --step state --commit
 *
 * **The staged order, one step per run, each answer read before the next, and nothing chained**:
 *
 * 1. `--step state`: reads the test switch through the read only route; expects 0. Needs no flag, only `--commit`.
 * 2. `--step on`: writes `1` to the switch and reads it back; fails unless it says 1.
 * 3. `--step index`: the resources folder's index, `index.json`, a text file: shows the route, how an answer is
 *    encoded and which files there are.
 * 4. `--step file --file <name>`: one small picture of the index, run twice, to see the two answers agree.
 * 5. `--step off`: writes `0` and reads it back; **fails loudly unless it says 0**.
 *
 * **The switch lasts across a restart.** A run that stops with it on, an answer that does not come, a failed step,
 * a wrong read back, is ended by `--step off`, which needs the same three flags `--step on` does and is the same
 * handler: the way back is as reliable as the way in. `--step file` and `--step index` read the switch first and
 * refuse unless it says on.
 *
 * **Without `--commit` it opens nothing** and prints the step, the request line's shape, which flags are set and
 * whether the lab holds the unit record. **With `--commit` it opens the Touch** through `openFileBasedRemote`, a
 * session over the unit `units/touch.txt` names, and runs the step through `runTouchFileTransferStep`. Every
 * exchange is kept as it happens in a new folder of the lab's `reads/`: the request line, the answer's bytes exactly
 * as they arrived, and the `result` text the answer decodes to, as text and as one byte per character where that
 * is possible. **The terminal gets lengths, the status, and for a picture whether it starts with the PNG or JPEG
 * signature and its stated width and height**, and nothing of a file's content. **Run a commit in the background
 * and watch its output**, as every write on the bench is run.
 *
 * How the bytes of a file come back is not read, so nothing here says whether a picture survives: the try measures
 * it.
 *
 * @privateRemarks
 * Decision 57.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { LAB, newReadFolder, unitIdentity, unitIdentityPath } from '@freeharmony-sdk/lab';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';
import { openFileBasedRemote, unitIdentityFromText } from '@freeharmony-sdk/usb';
import {
  TOUCH_FILE_TRANSFER_DOOR,
  TOUCH_FILE_TRANSFER_FOLDER,
  TOUCH_PRODUCT_ID,
  TOUCH_REQUEST_DOOR,
  WRITES_ENABLED,
  touchFileTransferLine,
} from '@freeharmony-sdk/usb/rails';
import { switchOpenForWritingReport } from '@freeharmony-sdk/usb/touchsession';

import { TOUCH_SYNC_UNITS } from '../src/touchsync.ts';
import {
  TOUCH_INDEX_FILE,
  TouchFileTransferFailure,
  runTouchFileTransferStep,
  type TouchFileTransferExchange,
  type TouchFileTransferFile,
  type TouchFileTransferStep,
} from '../src/touchfiletransfer.ts';

const cli = commandLine({
  usage: [
    'usage: node packages/remote/bin/touch-file-transfer.ts --step state|on|off|index|file [--file <name>]',
    '       HARMONY_ENABLE_WRITES=1 HARMONY_TOUCH_REQUESTS=1 HARMONY_TOUCH_FILE_TRANSFER=1 \\',
    '         node packages/remote/bin/touch-file-transfer.ts --step on|off|index|file [--file <name>] --commit',
    '       node packages/remote/bin/touch-file-transfer.ts --step state --commit',
  ].join('\n'),
  values: ['step', 'file'],
  flags: ['commit'],
});

/** The library's one Touch, whose unit record the bench keeps. */
const UNIT = TOUCH_SYNC_UNITS[0];

const STEPS: readonly TouchFileTransferStep[] = ['state', 'on', 'index', 'file', 'off'];

/** What each step does, for the dry run. */
const DOES: Readonly<Record<TouchFileTransferStep, string>> = {
  state: 'reads the test switch through the read only route and sends nothing that acts; expect 0',
  on: 'writes 1 to the test switch and reads it back; fails unless it reads 1. The switch lasts across a restart',
  index: 'reads the resources folder\'s index, index.json, a text file; needs the switch on',
  file: 'reads one file of the resources folder; needs the switch on',
  off: 'writes 0 to the test switch and reads it back; fails loudly unless it reads 0',
};

/** What a picture's first bytes say, for the terminal. */
function describeLook(file: TouchFileTransferFile): string {
  if (file.look === undefined) return 'the decoded text holds characters above 255, so it is not read as bytes';
  if (file.look.kind === 'neither') return 'the decoded bytes start with neither the PNG nor the JPEG signature';
  const size = file.look.width === undefined ? 'no size reached' : `${file.look.width} by ${file.look.height}`;
  return `the decoded bytes start with the ${file.look.kind.toUpperCase()} signature, stated size ${size}`;
}

async function main(): Promise<void> {

  const step = cli.value('step');

  if (step === undefined || !(STEPS as readonly string[]).includes(step)) {
    fail(`--step takes ${STEPS.join(', ')}, one per run, in that order`);
  }

  const which = step as TouchFileTransferStep;
  const file = which === 'index' ? TOUCH_INDEX_FILE : cli.value('file');
  const commit = cli.flag('commit');

  if (which === 'file' && file === undefined) fail('--step file needs --file <name of a file of the resources folder>');

  // The rail judges the name here too, before anything opens, so a dry run refuses what a commit would.
  if (file !== undefined) touchFileTransferLine(file);

  const record = unitIdentity(UNIT);

  console.log(`step: ${which}`);
  console.log(`what it does: ${DOES[which]}`);
  if (file !== undefined) {
    console.log(`request: the long spelling of the get, path ${TOUCH_FILE_TRANSFER_FOLDER}, a file name of ${file.length} characters`);
  }
  console.log(`unit record: ${record === undefined ? `none at ${unitIdentityPath(UNIT)}` : 'present'}`);
  console.log(
    `flags: HARMONY_ENABLE_WRITES ${WRITES_ENABLED ? 'set' : 'unset'}, `
      + `HARMONY_TOUCH_REQUESTS ${TOUCH_REQUEST_DOOR ? 'set' : 'unset'}, `
      + `HARMONY_TOUCH_FILE_TRANSFER ${TOUCH_FILE_TRANSFER_DOOR ? 'set' : 'unset'}`,
  );
  console.log('order: state, on, index, file (twice), off; one per run. A run that stops with the switch on is ended by off');

  if (!commit) {
    if (which === 'on' || which === 'off') {
      const open = switchOpenForWritingReport();
      console.log(`\nthe switch's open for writing, size 1: ${Buffer.from(open.subarray(0, 24)).toString('hex')}`);
    }
    console.log(
      which === 'state'
        ? '\ndry run: nothing was opened. --commit needs the unit record.'
        : '\ndry run: nothing was opened. --commit needs the unit record and all three flags.',
    );
    return;
  }

  if (record === undefined) {
    fail(`no unit record at ${unitIdentityPath(UNIT)}: read one with read-file-identity.ts --product 0xc12b --record ${UNIT}`);
  }
  if (LAB === undefined) fail('no lab directory, so there is nowhere to keep the answers');

  const folder = newReadFolder(LAB, `touch-file-transfer-${which}`);
  console.log(`each exchange is kept in ${folder}`);

  const keep = (exchange: TouchFileTransferExchange): void => {
    const name = `${String(exchange.n).padStart(3, '0')}-${exchange.what}`;
    writeFileSync(join(folder, `${name}-request.txt`), exchange.line);
    writeFileSync(join(folder, `${name}-answer.bin`), exchange.bytes);
  };

  try {
    const result = await runTouchFileTransferStep({
      step: which,
      ...(file === undefined ? {} : { file }),
      label: UNIT,
      permittedUnit: unitIdentityFromText(record),
      open: () => openFileBasedRemote({ productId: TOUCH_PRODUCT_ID }),
      log: (text) => console.log(text),
      keep,
    });

    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, 'result.txt'), `${which}: the switch reads ${result.switch}\n`);
    console.log(`\n${which}: the switch reads ${result.switch}`);

    if (result.file !== undefined) {
      const answer = result.file;
      // The decoded text beside the raw answer: as text, and as one byte per character where every character allows it.
      if (answer.decoded !== undefined) writeFileSync(join(folder, '001-' + which + '-decoded.txt'), answer.decoded);
      if (answer.decodedBytes !== undefined) writeFileSync(join(folder, '001-' + which + '-decoded-bytes.bin'), answer.decodedBytes);
      console.log(`status: ${answer.status ?? 'none stated'}`);
      console.log(`raw answer: ${answer.raw.length} bytes, ${answer.parsed ? 'JSON after Response,' : 'not Response, and JSON'}`);
      console.log(`decoded result text: ${answer.decoded === undefined ? 'none' : `${answer.decoded.length} characters`}`);
      if (which === 'file') {
        console.log(describeLook(answer));
        console.log(
          `signatures in the raw answer: PNG ${answer.signatureInRaw.png < 0 ? 'none' : `at ${answer.signatureInRaw.png}`}, `
            + `JPEG ${answer.signatureInRaw.jpeg < 0 ? 'none' : `at ${answer.signatureInRaw.jpeg}`}`,
        );
      }
      console.log('the switch is still on: end the try with --step off');
    }
  } catch (error: unknown) {
    if (error instanceof TouchFileTransferFailure) console.error('\nFAILED READ BACK OF THE SWITCH');
    throw error;
  }

}

main().catch((error: unknown) => {
  console.error(String(error));
  process.exit(1);
});
