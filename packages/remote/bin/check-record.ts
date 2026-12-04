/**
 * Ask the remote on the cable whether it still holds what its adoption record in the lab says, reading only.
 *
 *   node packages/remote/bin/check-record.ts --adopted <unit>
 *   HARMONY_ENABLE_WRITES=1 HARMONY_TOUCH_REQUESTS=1 node packages/remote/bin/check-record.ts --adopted touch
 *
 * A thin script over `holdsWhatItsRecordSays`, the call an application makes before a sync to decide whether a new
 * backup is worth offering, decision 47 as amended on 4 December 2026. The record is the lab's `adopted/<unit>.json`,
 * the one a bench sync through `--adopted` goes through. It prints each line of what the check read and found, then
 * the answer and the sentence a screen would show, which the journal's last line carries.
 *
 * **It sends nothing that changes a remote.** A remote with its configuration in flash, and a Harmony 300 or 350, are
 * read through the read routes alone. A Harmony Touch is asked the two requests of its read tier, `getconfighash` and
 * the provisioning read, over the request rail, which needs the two switches a Touch's sync needs; without them the
 * check is refused before anything is opened. Exactly one remote may be attached, so the unit read is the one meant.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { LAB } from '@freeharmony-sdk/lab';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';
import { listFileBasedRemotes, listHarmony } from '@freeharmony-sdk/usb';

import { holdsWhatItsRecordSays, readAdoptionRecord } from '../src/adopt.ts';

const cli = commandLine({
  usage: [
    'usage: node packages/remote/bin/check-record.ts --adopted <unit>',
    '       HARMONY_ENABLE_WRITES=1 HARMONY_TOUCH_REQUESTS=1 node packages/remote/bin/check-record.ts --adopted touch',
  ].join('\n'),
  values: ['adopted'],
  flags: [],
});

const unit = cli.value('adopted')
  ?? fail('--adopted <unit> names the lab\'s adoption record to check the remote against');
if (!/^[a-z0-9_]+$/.test(unit)) fail(`--adopted names ${unit}, which is not a unit label`);

const lab = LAB ?? fail('no lab found beside this repository, and HARMONY_LAB names none');
const recordPath = join(lab, 'adopted', `${unit}.json`);
if (!existsSync(recordPath)) fail(`the lab holds no adoption record ${recordPath}`);

// Read back through the checks a sync makes itself, so a damaged record is refused before anything opens.
const record = readAdoptionRecord(JSON.parse(readFileSync(recordPath, 'utf8')));

// Both families enumerated, which opens nothing; one remote and no more, so the answer is about the unit meant.
const attached = [...await listHarmony(), ...await listFileBasedRemotes()];
if (attached.length === 0) fail('no remote is attached');
if (attached.length > 1) fail(`${attached.length} remotes are attached; attach only the one the record is of`);

const found = attached[0]!;
// The journal's last line is the answer and its sentence, so nothing is printed after it.
await holdsWhatItsRecordSays({ kind: 'attached', found }, record, {
  journal: (line) => console.log(line),
});
