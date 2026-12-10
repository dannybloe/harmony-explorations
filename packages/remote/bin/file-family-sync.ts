/**
 * Sync a document to the one Harmony 300 or Harmony 350 attached, through `syncDocument`, the function an application
 * calls, as a unit of the bench list or through the remote's adoption record.
 *
 *   node packages/remote/bin/file-family-sync.ts --unit h350 --backup <lab file> --document <lab file>
 *   node packages/remote/bin/file-family-sync.ts --adopted <unit> --document <lab file> [--when-differs <stop|write>]
 *   HARMONY_ENABLE_WRITES=1 HARMONY_FILE_WRITE=1 node packages/remote/bin/file-family-sync.ts ... --commit
 *
 * **What `write-config.ts --document` is for the Harmony One, 600, 650 and 700, and `touch-sync.ts --document` for
 * the Harmony Touch.** The document is a recipe as the toolkit keeps one; it is checked, built into the one container
 * a Harmony 300 or 350 runs, and put on the remote by `writeFileFamilyConfiguration`, the same function
 * `packages/usb/bin/write-file-config.ts` calls with a container in hand. That script stays where it is: it sits in the
 * USB package, which may not reach this one, so the sync that starts from a document is a script of its own here.
 *
 * **Two ways to say which unit and what it holds**, one of them required:
 *
 * * `--unit h350` or `--unit h300` with `--backup`: a unit of the library's own list, `FILE_FAMILY_UNITS`, its
 *   identity the lab's `units/<unit>.txt`, and the lab's copy of the configuration file it holds now. The write
 *   refuses a remote whose `/sys/guid` is not that unit, and a remote holding a configuration that is neither the
 *   backup nor the one being written, since the open for writing erases the whole file.
 * * `--adopted <unit>`: the unit's adoption record, the lab's `adopted/<unit>.json`, as `adopt-remote.ts --unit` kept
 *   it or a sync last returned it. The record replaces the unit list and the backup: the remote is compared with what
 *   the record says it holds. After a sync that ended written, the record returned is kept in its place and the old one
 *   beside it with the moment as `.before`, as an application stores `outcome.record`. A remote holding something else
 *   stops the sync, unless `--when-differs write` asks to write it all the same, `SyncRequest.whenTheRemoteDiffers`,
 *   with no backup taken.
 *
 * **Without `--commit` it is a dry run**: the build, then the remote opened through the file protocol's read only door
 * and every read and judgement a commit makes, the identity file, `/sys/guid` and the configuration file, with nothing
 * sent that changes it. **With `--commit`** the library asks both switches before it keeps anything or opens the
 * remote, then writes the whole file, reads it back and restarts the remote.
 *
 * **The document has to be inside the lab**, since what is kept beside it is a configuration built by this codec for a
 * bench unit: the journal of the run, `<document>.sync-<moment>.log`, and the configuration about to be written,
 * `<document>.built.bin`, kept before the remote is opened. **No rerun rule applies**, unlike the Harmony One's: the
 * file is always written whole from its start, so a run that stopped part way is followed by an ordinary run, built at
 * its own moment, and the remote holding no configuration meanwhile is one of the states the write accepts.
 *
 * **Ctrl-C asks the sync to stop**, which the library honours up to the open for writing and not after it, because that
 * open has already erased the file; a second Ctrl-C ends the process at once and says what the remote then holds.
 *
 * Nothing in this script has been run against a remote.
 */
import { appendFileSync, copyFileSync, existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

import { archiveAt, localTimestamp, recipe } from '@freeharmony-sdk/config/node';
import { LAB, unitIdentity, unitIdentityPath } from '@freeharmony-sdk/lab';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';
import { listFileBasedRemotes, unitIdentityFromText } from '@freeharmony-sdk/usb';
import { FILE_FAMILY_UNITS } from '@freeharmony-sdk/usb/write';
import { readAdoptionRecord } from '../src/adopt.ts';
import { SWITCHED_OFF } from '../src/sync.ts';
import { SYNC_STATES, syncDocument, type RemoteKeeper } from '../src/write.ts';

const cli = commandLine({
  usage: [
    'usage: node packages/remote/bin/file-family-sync.ts --unit <h350|h300> --backup <lab file> --document <lab file> [--archive <checkout>]',
    '       node packages/remote/bin/file-family-sync.ts --adopted <unit> --document <lab file> [--archive <checkout>] [--when-differs <stop|write>]',
    '       HARMONY_ENABLE_WRITES=1 HARMONY_FILE_WRITE=1 ... --commit',
  ].join('\n'),
  values: ['unit', 'backup', 'adopted', 'document', 'archive', 'when-differs'],
  flags: ['commit'],
});

/** The one product id the Harmony 300 and the Harmony 350 both report; the Harmony Touch, on the same list, is not it. */
const FILE_FAMILY_PRODUCT_ID = 0xc124;

let journalPath: string | undefined;

/** Print a line and append it to the journal. */
function say(line: string): void {

  process.stdout.write(`${line}\n`);

  if (journalPath !== undefined) appendFileSync(journalPath, `${line}\n`);

}

/** A path inside the lab, resolved through its links, or a refusal; the rule `touch-sync.ts` keeps. */
function insideTheLab(path: string, what: string): string {

  if (LAB === undefined) fail('there is no lab directory; set HARMONY_LAB');

  const real = existsSync(resolve(path)) ? realpathSync(resolve(path)) : fail(`${what} ${resolve(path)} does not exist`);
  const lab = realpathSync(LAB);

  if (!real.startsWith(lab + sep)) fail(`${what} ${real} is not inside the lab, ${lab}`);

  return real;

}

async function main(): Promise<void> {

  const documentPath = insideTheLab(cli.value('document') ?? fail('--document names the recipe to sync'), 'the document');
  const label = cli.value('unit');
  const adoptedUnit = cli.value('adopted');
  const backupPath = cli.value('backup');
  const archivePath = cli.value('archive');
  const commit = cli.flag('commit');

  if ((label === undefined) === (adoptedUnit === undefined)) {
    fail('give --unit with --backup for a unit of the library\'s list, or --adopted for a unit\'s adoption record');
  }

  if (adoptedUnit !== undefined && backupPath !== undefined) {
    fail('--backup and --adopted are two ways to say what the remote holds now; give one');
  }

  // A unit's label, as the lab's units/ names it, so the record's path stays inside the lab's adopted/.
  if (adoptedUnit !== undefined && !/^[a-z0-9_]+$/.test(adoptedUnit)) {
    fail(`--adopted ${adoptedUnit} is not a unit label, which is lower case letters, digits and underscores`);
  }

  // Everything that needs no remote is read and refused here, before the journal is opened and anything enumerated.
  const document = recipe.open(JSON.parse(readFileSync(documentPath, 'utf8')));
  const keep = (bytes: Uint8Array): void => writeFileSync(`${documentPath}.built.bin`, bytes);
  const recordPath = adoptedUnit === undefined ? undefined : join(LAB ?? '<no lab>', 'adopted', `${adoptedUnit}.json`);

  if (recordPath !== undefined && !existsSync(recordPath)) {
    fail(`no adoption record ${recordPath}; adopt the unit first with adopt-remote.ts --unit ${adoptedUnit}`);
  }

  // **What a remote that differs from its record gets**, `SyncRequest.whenTheRemoteDiffers`: the sync stops there
  // unless asked to write it all the same. A unit of the list has no record to differ from.
  const whenDiffers = cli.value('when-differs');
  if (whenDiffers !== undefined && whenDiffers !== 'stop' && whenDiffers !== 'write') {
    fail(`--when-differs takes stop or write, not ${whenDiffers}`);
  }
  if (whenDiffers !== undefined && adoptedUnit === undefined) {
    fail('--when-differs is what a sync through an adoption record does with a remote that differs from it, so it goes with --adopted');
  }

  let keeper: RemoteKeeper;

  if (recordPath !== undefined) {
    keeper = {
      kind: 'adopted-file',
      // Read back through the checks a sync makes itself, so a damaged record is refused before anything opens.
      record: readAdoptionRecord(JSON.parse(readFileSync(recordPath, 'utf8'))),
      keep,
    };
  } else {

    const unit = label as string;
    const recorded = unitIdentity(unit);

    // A label outside the library's list is the library's to refuse, before it opens anything; a unit of the list with
    // no record in the lab is this bench's gap, named with the command that records it.
    if (Object.hasOwn(FILE_FAMILY_UNITS, unit) && recorded === undefined) {
      fail(`no unit record at ${unitIdentityPath(unit)}: record it first with `
        + `node packages/usb/bin/read-file-identity.ts --product 0xc124 --record ${unit}`);
    }

    const backup = insideTheLab(backupPath ?? fail("--backup is the lab's copy of the configuration file the unit holds now"), 'the backup');

    keeper = {
      kind: 'file',
      unit: {
        label: unit,
        record: unitIdentityPath(unit),
      },
      permittedUnit: recorded === undefined ? new Uint8Array(0) : unitIdentityFromText(recorded),
      backup: new Uint8Array(readFileSync(backup)),
      keep,
    };

  }

  // The journal before the remote is looked for, so even a refusal is on record.
  journalPath = `${documentPath}.sync-${new Date().toISOString().replace(/[:.]/g, '')}.log`;
  appendFileSync(journalPath, `# ${cli.argv.slice(1).join(' ')}\n`);

  // Enumerates and opens nothing. The file based family's list holds the Harmony Touch too, which is left out by its
  // product id.
  const attached = (await listFileBasedRemotes()).filter((found) => found.productId === FILE_FAMILY_PRODUCT_ID);

  if (attached.length === 0) fail('no Harmony 300 or 350 is attached');
  if (attached.length > 1) fail(`${attached.length} remotes of the family are attached; this writes, so it refuses to guess`);

  // The first Ctrl-C asks the sync to stop, honoured up to the open for writing; the second ends the process.
  const stop = new AbortController();

  process.on('SIGINT', () => {

    if (!stop.signal.aborted) {
      say('interrupted: the sync stops before the open for writing if it has not been sent; Ctrl-C again to end at once');
      stop.abort();
      return;
    }

    say('interrupted again: if the open for writing was sent, the remote holds no configuration until a sync writes one');
    process.exit(130);

  });

  const outcome = await syncDocument({
    document,
    remote: {
      kind: 'attached',
      found: attached[0]!,
      keeper,
    },
    sources: {
      builtAt: localTimestamp(new Date()),
      ...(archivePath === undefined ? {} : { archive: archiveAt(archivePath) }),
    },
    commit,
    ...(whenDiffers === undefined ? {} : { whenTheRemoteDiffers: whenDiffers }),
    stop: stop.signal,
    // What a screen would show, printed beside the account and marked, and kept out of the journal, which is the
    // account's alone.
    onEvent: (event) => {
      if (event.kind === 'phase') process.stdout.write(`  [event] phase ${event.phase}\n`);
      else if (event.kind === 'progress') process.stdout.write(`  [event] ${event.phase} ${event.done} of ${event.total}\n`);
      else if (event.kind === 'attention') process.stdout.write(`  [event] ${event.attention}: ${event.message}\n`);
      else process.stdout.write(`  [event] ended ${event.outcome.result}, the remote ${event.outcome.remote}\n`);
    },
    journal: say,
  });

  // The record to keep from now on replaces the old one, which is kept beside it, whatever the result: a write that
  // ended failed with its restart owed has already moved the record on, and the next sync compares the remote with
  // the new one. A record the run returned unchanged, as a dry run and a refusal do, is not kept again.
  const recordNow = recordPath === undefined ? undefined : readFileSync(recordPath, 'utf8');
  const recordAfter = outcome.record === undefined ? undefined : `${JSON.stringify(outcome.record, null, 2)}\n`;
  const moved = recordAfter !== undefined && recordNow !== undefined
    && JSON.stringify(JSON.parse(recordNow)) !== JSON.stringify(outcome.record);
  if (recordPath !== undefined && moved && outcome.result !== 'dry-run') {
    copyFileSync(recordPath, `${recordPath}.${new Date().toISOString().replace(/[:.]/g, '')}.before`);
    writeFileSync(recordPath, recordAfter);
    say(`the adoption record after this run is kept in ${recordPath}`);
  }

  say(`journal: ${journalPath}`);

  if (outcome.result === 'written' || outcome.result === 'dry-run') return;

  process.stderr.write(`${outcome.result}${outcome.phase === undefined ? '' : ` in ${outcome.phase}`}: ${outcome.message ?? ''}\n`);

  // The library names the state the remote was left in and no command; the bench's way back is worded here from it.
  if (outcome.state !== undefined) {
    process.stderr.write(`the remote is left ${outcome.state}: ${SYNC_STATES[outcome.state].holds}; ${SYNC_STATES[outcome.state].next}\n`);
  } else if (outcome.message === SWITCHED_OFF) {
    process.stderr.write('--commit needs HARMONY_ENABLE_WRITES=1 and HARMONY_FILE_WRITE=1\n');
  }

  process.exit(1);

}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  if (journalPath !== undefined) appendFileSync(journalPath, `FAILED: ${message}\n`);
  process.stderr.write(`${message}\n`);
  process.exit(1);
});
