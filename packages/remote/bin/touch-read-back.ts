/**
 * Read one stored document back off the bench Harmony Touch, or clear a read back that stopped after its put.
 *
 *   node packages/remote/bin/touch-read-back.ts --document <name or address>
 *   HARMONY_ENABLE_WRITES=1 HARMONY_TOUCH_REQUESTS=1 node packages/remote/bin/touch-read-back.ts \
 *     --document <name or address> --commit
 *   HARMONY_ENABLE_WRITES=1 HARMONY_TOUCH_REQUESTS=1 node packages/remote/bin/touch-read-back.ts \
 *     --clear --document <name or address> --commit
 *
 * **The document is one the lab's adoption record holds**, `adopted/touch.json`: one of the six by its name
 * (`ActivityList`, `DeviceList`, `MapList`, `Context`, `Settings`, `ProtocolList`) or by its address as the record
 * states it, or one of the favourites documents the adoption read back beside them by its address, or by its kind
 * (`user favourites`, `device favourites`, `line up`) where the record holds one of that kind. The tag sent is the one
 * the record holds for it, for a favourites document the one its adoption's read back made, and the record's tags of
 * all six go with it, so the session pins the four `getconfighash` reports to the record's,
 * `TouchReadBackOptions.held`. **A favourites document no record holds** is named by `--asked <lab file>` instead, a
 * kept request list answer of a sync in which the remote asked for it: the one `content://1.0/` address that list names
 * is read back, under a tag made for the run, since the remote holds a favourites document under no tag a host knows
 * and asks for it untagged whatever its index says. The adoption reads every favourites document its own sync asked
 * for back the same way, `adoptTouch`, so this is for one document, or for clearing or taking up one put.
 *
 * **Without `--commit` it opens nothing.** It reads the record and the unit record and prints what a commit would do:
 * the document, the length of the line the rail took, the steps in their order and which flags a commit needs. The
 * line itself is not printed, since it carries the account's numbers and the tag, and neither is anything else of the
 * record's.
 *
 * **With `--commit` and both flags it opens the Touch** through `openFileBasedRemote` and runs
 * `readBackTouchDocument`: the power source, a session over the unit `units/touch.txt` names, then the read back as
 * `packages/remote/src/touchreadback.ts` gives it. **Every exchange is kept as it happens** in a new folder of the
 * lab's `reads/`, the line and the answer each in a file, and the document as handed over and decoded beside them;
 * the terminal gets the steps, the document's top level field names and sizes, and nothing of its values. **Run it in
 * the background and watch its output**, as every write on the bench is run.
 *
 * **`--clear` sends the clearing answer alone** for the document's address, which is the recovery a read back that
 * stopped after its put names: an answer of 200 for the address, which takes a queued put of it off the remote's
 * queue and touches no stored document.
 *
 * It has read each of the six back off the bench Touch, `packages/remote/test/touch/touch-read-back-runs.test.ts`, and
 * by `--asked` the user's, the tuning device's and the line up's favourites,
 * `packages/remote/test/touch/touch-favourites-read-back-runs.test.ts`.
 */
import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { harmonyTouch } from '@freeharmony-sdk/config/build';
import { LAB, newReadFolder, unitIdentity, unitIdentityPath } from '@freeharmony-sdk/lab';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';
import { openFileBasedRemote, unitIdentityFromText } from '@freeharmony-sdk/usb';
import {
  TOUCH_PRODUCT_ID,
  TOUCH_REQUEST_DOOR,
  WRITES_ENABLED,
  touchReadBackDocumentOf,
  touchReadBackLine,
} from '@freeharmony-sdk/usb/rails';

import { documentsOf, favouritesOf, heldBy, readAdoptionRecord } from '../src/adoption.ts';
import {
  TOUCH_SYNC_UNITS,
  TouchReadBackStopped,
  clearTouchReadBack,
  readBackTouchDocument,
  type TouchReadBackExchange,
} from '../src/write.ts';

const cli = commandLine({
  usage: [
    'usage: node packages/remote/bin/touch-read-back.ts --document <name or address>',
    '       HARMONY_ENABLE_WRITES=1 HARMONY_TOUCH_REQUESTS=1 node packages/remote/bin/touch-read-back.ts \\',
    '         --document <name or address> --commit',
    '       HARMONY_ENABLE_WRITES=1 HARMONY_TOUCH_REQUESTS=1 node packages/remote/bin/touch-read-back.ts \\',
    '         --clear --document <name or address> --commit',
    '       HARMONY_ENABLE_WRITES=1 HARMONY_TOUCH_REQUESTS=1 node packages/remote/bin/touch-read-back.ts \\',
    '         --resume --document <name or address> --commit',
    '       node packages/remote/bin/touch-read-back.ts --asked <lab file> [--clear|--resume] [--commit]',
  ].join('\n'),
  values: ['document', 'asked'],
  flags: ['commit', 'clear', 'resume'],
});

/** The library's one Touch, whose unit record and adoption record the bench keeps. */
const UNIT = TOUCH_SYNC_UNITS[0];

/** The steps a commit runs, in order, as `touchreadback.ts` gives them. */
const STEPS = [
  'the power source, read through the read only route; refused unless usb',
  'getconfighash: 200 and the four tags the record holds, or refused with nothing put',
  'the provisioning read: mode 0 or 1, and the account and remote numbers of the address',
  'one request list: empty, or refused with nothing put',
  'the put: the address and the record\'s tag, no document; 204',
  'the next request list: the put handed over with the document as stored',
  'the clearing answer: 200 for the address',
  'getconfighash again: the same tags',
];

/** The shape of a JSON value for the terminal: field names and sizes, never a value. */
function outline(value: unknown): string {
  if (Array.isArray(value)) return `an array of ${value.length}`;
  if (value === null || typeof value !== 'object') return typeof value;
  return Object.entries(value)
    .map(([k, v]) => `${k}: ${Array.isArray(v) ? `${v.length} entries` : typeof v}`)
    .join(', ');
}

/** The adoption record's six documents, and the favourites documents it holds beside them, from the lab. */
function recordDocuments(): ReturnType<typeof documentsOf> {
  if (LAB === undefined) fail('there is no lab directory, and the adoption record is kept in it');
  const path = join(LAB, 'adopted', `${UNIT}.json`);
  let record: ReturnType<typeof readAdoptionRecord>;
  try {
    record = readAdoptionRecord(JSON.parse(readFileSync(path, 'utf8')));
  } catch (error: unknown) {
    fail(`no adoption record of the bench Touch to read at ${path}: ${error instanceof Error ? error.message : String(error)}`);
  }
  // What the record says the remote holds now: what the last sync through it wrote, or what it was adopted with; and the
  // favourites as the adoption read them back, which no sync through the record changes.
  return [...documentsOf(heldBy(record)), ...(favouritesOf(record) ?? [])];
}

/**
 * The one favourites document a kept request list answer names, with a tag made for this run. The list is the
 * remote's own, so the address is in the form its screens ask by; it has to be inside the lab, since it carries the
 * account's addresses.
 */
function favouritesAsked(path: string): { key: string; uri: string; etag: string } {
  // The list is JSON inside JSON, so a slash arrives escaped once or twice; no address holds a backslash.
  const text = decodeURIComponent(readFileSync(path, 'utf8')).replaceAll('\\', '');
  const found = [...new Set([...text.matchAll(/content:\/\/1\.0\/[^"\s]+/g)].map((m) => m[0]))];
  if (found.length !== 1) fail(`${path} names ${found.length} favourites addresses, and one is read back a run`);
  const uri = found[0] as string;
  const key = touchReadBackDocumentOf(uri);
  if (key === undefined) fail('the address the list names is none of the forms a read back may name');
  return { key, uri, etag: randomUUID() };
}

async function main(): Promise<void> {

  const which = cli.value('document');
  const asked = cli.value('asked');

  if ((which === undefined) === (asked === undefined)) {
    fail('give --document, a document the adoption record holds by name or address, or --asked, a kept request list answer naming a favourites document');
  }

  const commit = cli.flag('commit');
  const clear = cli.flag('clear');
  // A read back that stopped after its put, taken up: nothing is put, and the request list hands the put over.
  const resume = cli.flag('resume');

  if (clear && resume) fail('--clear and --resume are two ways on from a stop: give one');
  const documents = recordDocuments();
  const document = asked === undefined
    ? documents.find((d) => d.key === which || d.uri === which)
    : favouritesAsked(asked);

  if (document === undefined) {
    fail(`the adoption record holds no document by that name or address; it holds ${documents.map((d) => d.key).join(', ')}`);
  }
  if (document.etag === undefined && !clear) {
    fail(`the adoption record holds no tag for ${document.key}, and a read back sends the tag the remote holds`);
  }

  // The six's tags alone: `getconfighash` reports four of them, and a favourites document's tag is reported by nothing.
  const six: readonly string[] = harmonyTouch.CONFIGURATION_DOCUMENTS;
  const held = Object.fromEntries(documents.filter((d) => six.includes(d.key)).map((d) => [d.key, d.etag]));
  const record = unitIdentity(UNIT);
  // The rail judges the line here as well, before anything opens, so a dry run says what a commit would refuse.
  const line = touchReadBackLine(document.uri, document.etag ?? '0');

  console.log(`${clear ? 'clearing a read back of' : 'reading back'} ${document.key}`);
  console.log(`the rail took a read back line of ${line.length} characters for it`);
  console.log(`unit record: ${record === undefined ? `none at ${unitIdentityPath(UNIT)}` : 'present'}`);
  console.log(`flags: HARMONY_ENABLE_WRITES ${WRITES_ENABLED ? 'set' : 'unset'}, HARMONY_TOUCH_REQUESTS ${TOUCH_REQUEST_DOOR ? 'set' : 'unset'}`);

  if (!commit) {
    console.log(clear ? '\na commit sends the clearing answer for the address and nothing else' : '\na commit runs, in order:');
    if (!clear) STEPS.forEach((step, i) => console.log(`  ${i + 1}. ${step}${resume && (i === 3 || i === 4) ? ' (left out by --resume)' : ''}`));
    console.log('\ndry run: nothing was opened. --commit needs the unit record and both flags.');
    return;
  }

  if (record === undefined) {
    fail(`no unit record at ${unitIdentityPath(UNIT)}: read one with read-file-identity.ts --product 0xc12b --record ${UNIT}`);
  }
  if (LAB === undefined) fail('no lab directory, so there is nowhere to keep the answers');

  const folder = newReadFolder(LAB, `touch-read-back-${clear ? 'clear-' : ''}${document.key.replaceAll(' ', '-')}`);
  const keep = (exchange: TouchReadBackExchange): void => {
    const name = `${String(exchange.n).padStart(3, '0')}-${exchange.what}`;
    writeFileSync(join(folder, `${name}-request.txt`), exchange.line);
    writeFileSync(join(folder, `${name}-answer.txt`), exchange.answer);
    if (exchange.announcement !== undefined) writeFileSync(join(folder, `${name}-announcement-answer.txt`), exchange.announcement);
  };
  const run = {
    label: UNIT,
    permittedUnit: unitIdentityFromText(record),
    address: document.uri,
    open: () => openFileBasedRemote({ productId: TOUCH_PRODUCT_ID }),
    log: (text: string) => console.log(text),
    keep,
  };

  console.log(`each exchange is kept in ${folder}`);

  if (clear) {
    await clearTouchReadBack(run);
    console.log('the clearing answer was taken: no put of the address is queued');
    return;
  }

  try {
    const result = await readBackTouchDocument({
      ...run,
      tag: document.etag as string,
      held,
      resume,
      report: (text) => console.log(text),
    });
    writeFileSync(join(folder, 'handed-over.txt'), result.handedOver);
    writeFileSync(join(folder, 'document.json'), `${JSON.stringify(result.resource, null, 2)}\n`);
    console.log(`\n${result.document} read back: ${outline(result.resource)}`);
    console.log('kept as document.json and handed-over.txt beside the exchanges');
  } catch (error: unknown) {
    if (error instanceof TouchReadBackStopped) console.error('\nSTOPPED AFTER THE PUT');
    throw error;
  }

}

main().catch((error: unknown) => {
  console.error(String(error));
  process.exit(1);
});
