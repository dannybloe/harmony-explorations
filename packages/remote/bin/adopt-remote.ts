/**
 * Adopt the one remote attached and keep its adoption record in the lab. **Read only.**
 *
 *   node packages/remote/bin/adopt-remote.ts --unit one_spare
 *
 * The bench's way to try the door an application writes a user's own remote through: `adoptRemote` on
 * `@freeharmony-sdk/remote/adopt` reads which unit the remote is and its whole configuration region twice, and the
 * record it returns is written to the lab's `adopted/<unit>.json`, which `write-config.ts --adopted` then syncs
 * through.
 *
 * **It refuses a remote that is not the bench unit named**, by the identity the adoption read against the lab's
 * `units/<unit>.txt`. The libraries adopt any remote of a model they serve, which is the point of the door; the
 * bench tries it on its own units only, and never on the everyday Harmony One, which has no unit record for that
 * reason. So a slip of the cable, the everyday remote attached where the spare was meant, ends here with nothing
 * kept, before any write is offered.
 *
 * **The record holds the unit's identity**, so it lives in the lab beside the unit records and never in this
 * repository, and this prints only the first eight characters of it, as `read-identity.ts` does. An existing record
 * is not overwritten without `--force`, since a sync compares the remote against it and a record replaced by mistake
 * is a backup lost.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { LAB, unitIdentity, unitIdentityPath } from '@freeharmony-sdk/lab';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';
import { HarmonyRemote, listHarmony, openHarmony, skinId } from '@freeharmony-sdk/usb';
import { profileFor } from '../src/index.ts';
import { adoptRemote } from '../src/adopt.ts';
import { adoptionAnswer } from '../src/write.ts';

const cli = commandLine({
  usage: 'usage: node packages/remote/bin/adopt-remote.ts --unit <bench unit label> [--force]',
  values: ['unit'],
  flags: ['force'],
});

async function main(): Promise<void> {

  const unit = cli.value('unit') ?? fail('--unit names the bench unit this remote must be, as in the lab\'s units/');

  if (LAB === undefined) fail('no lab directory found; set HARMONY_LAB');

  const recorded = unitIdentity(unit);

  if (recorded === undefined) {
    fail(`no unit record ${unitIdentityPath(unit)}; the bench adopts only its own units`);
  }

  const folder = join(LAB, 'adopted');
  const path = join(folder, `${unit}.json`);

  if (existsSync(path) && !cli.flag('force')) {
    fail(`${path} exists; a sync compares the remote against it, so it is replaced only with --force`);
  }

  const attached = await listHarmony();

  if (attached.length !== 1) fail(`${attached.length} remotes are attached; attach the one to adopt alone`);

  const found = attached[0]!;
  const skin = found.release === undefined ? undefined : skinId(found.release);
  const answer = adoptionAnswer({ skin });

  // Asked before the remote is opened, so a model the libraries do not adopt is told why and nothing is read.
  if (!answer.adopt) fail(answer.message ?? 'this remote is not adopted');

  const profile = profileFor(found.productId);
  const transport = await openHarmony({ productId: profile.productId });
  const remote = new HarmonyRemote(transport, { architecture: profile.architecture });

  let record;

  try {
    record = await adoptRemote(remote, profile);
  } finally {
    await remote.close();
  }

  // The bench's own rail: the unit adopted is the unit named, compared as the text both are kept in.
  if (record.unit.toLowerCase() !== recorded.trim().toLowerCase()) {
    fail(`the remote on the cable is not ${unit}: its identity differs from ${unitIdentityPath(unit)}; nothing kept`);
  }

  mkdirSync(folder, { recursive: true });
  writeFileSync(path, `${JSON.stringify(record, null, 2)}\n`);

  process.stdout.write(`${record.model}, firmware ${record.firmware}, unit ${record.unit.slice(0, 8)}...\n`);
  process.stdout.write(`backup of ${record.backup.kind} kept in ${path}\n`);

  if (!answer.write) process.stdout.write(`not written through this record: ${answer.message ?? ''}\n`);

}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
