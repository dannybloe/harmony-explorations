/**
 * Read what a running Harmony 600, 650, 665 or 700 saved of its own settings off its settings store, over USB: every
 * saved delay per device key, whether it checks its configuration's checksum at start, every other setting the store
 * holds and how full it is. A thin script over `readSavedSettings` on `@freeharmony-sdk/usb`, the function an
 * application calls. Read only.
 *
 *   node packages/usb/bin/read-settings.ts --product 0xc122
 *   node packages/usb/bin/read-settings.ts --unit h650
 *   node packages/usb/bin/read-settings.ts --product 0xc122 --compare h600_internal_ff_region
 *
 * The store is read whole, one read of internal memory of its two blocks, and turned into the delay tables of the build
 * the remote runs, `delayTablesOf`; a build whose tables nobody read and a remote in safe mode are refused before the
 * store is read.
 *
 * `--unit` names a unit by its record in the lab, `units/<label>.txt`, and holds the read to it as an adoption record's
 * identity holds an application's: a remote whose identity block differs is refused before its store is read. The
 * record an adoption takes refuses a unit that does not match the same file, so this is the adopted unit's identity too.
 *
 * `--compare` names a lab dump of internal page `0xFF`, read by `read-region.ts`, and compares the latest value of every
 * setting either holds. The units of this platform enumerate alike, so a comparison against another unit's dump will
 * disagree, which is the signal to check which remote is on the cable. Nothing is written.
 */
import { require_, unitIdentity, unitIdentityPath } from '@freeharmony-sdk/lab';
import {
  HarmonyRemote,
  SavedSettingsRefusal,
  latestSettings,
  listHarmony,
  openHarmony,
  readSavedSettings,
  unitIdentityFromText,
} from '../src/index.ts';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';

const cli = commandLine({
  usage: 'usage: node packages/usb/bin/read-settings.ts [--product 0xc122] [--path <path>] [--unit <label>] '
    + '[--compare <lab image>]',
  values: ['product', 'path', 'unit', 'compare'],
});

const hex = (n: number, width = 2) => `0x${n.toString(16).padStart(width, '0')}`;

const wanted = cli.value('product');
const wantedPath = cli.value('path');
const unit = cli.value('unit');
const compare = cli.value('compare');

// Loaded before the remote is opened, so a wrong lab name costs nothing on the cable.
const dump = compare === undefined ? undefined : latestSettings(require_(compare));
const recorded = unit === undefined ? undefined : unitIdentity(unit);

if (unit !== undefined && recorded === undefined) fail(`the lab has no recorded identity at ${unitIdentityPath(unit)}`);

const attached = await listHarmony();
const candidates = attached.filter(
  (d) =>
    (wanted === undefined || d.productId === Number.parseInt(wanted, 16)) &&
    (wantedPath === undefined || d.path === wantedPath),
);
if (candidates.length === 0) fail('no matching Harmony remote attached');
if (candidates.length > 1) {
  const seen = candidates.map((d) => `0x${d.productId.toString(16)} at ${d.path}`).join(', ');
  fail(`${candidates.length} remotes match (${seen}); pass --product or --path to say which`);
}
const found = candidates[0] as { productId: number; path: string | undefined };
process.stdout.write(`product 0x${found.productId.toString(16)} at ${found.path}\n`);

const remote = new HarmonyRemote(
  await openHarmony(
    found.path === undefined ? { productId: found.productId } : { productId: found.productId, path: found.path },
  ),
  { timeoutMs: 2000 },
);

try {

  const saved = await readSavedSettings(
    remote,
    recorded === undefined ? {} : { identity: unitIdentityFromText(recorded) },
  );

  process.stdout.write(`firmware ${saved.firmware}, skin ${saved.skin}${unit === undefined ? '' : `, the recorded ${unit}`}\n`);

  if (saved.delays.length === 0) process.stdout.write('no saved delays\n');

  for (const delay of saved.delays) {
    process.stdout.write(`${delay.delay} slot ${delay.slot}: key ${hex(delay.key, 4)} (${delay.key}), `
      + `${delay.tenths} tenths\n`);
  }

  const gate = saved.checksumAtStart === undefined ? 'not read on this build' : saved.checksumAtStart ? 'yes' : 'no';
  process.stdout.write(`checksum checked at start: ${gate}\n`);

  for (const other of saved.others) process.stdout.write(`setting ${hex(other.setting)}: ${hex(other.value)}\n`);

  process.stdout.write(`store: ${saved.records} records, ${saved.freeRecords} free\n`);

  if (dump !== undefined) {

    const read = latestSettings(await remote.readSettingsStore());
    const settings = [...new Set([...read.keys(), ...dump.keys()])].sort((a, b) => a - b);
    const differing = settings.filter((s) => (read.get(s) ?? 0xff) !== (dump.get(s) ?? 0xff));

    process.stdout.write(`\nagainst ${compare}: ${settings.length - differing.length} of ${settings.length} agree\n`);

    for (const s of differing) {
      process.stdout.write(`  setting ${hex(s)}: remote ${hex(read.get(s) ?? 0xff)}, dump ${hex(dump.get(s) ?? 0xff)}\n`);
    }

    if (differing.length > 0) process.exitCode = 2;

  }

} catch (error) {

  if (!(error instanceof SavedSettingsRefusal)) throw error;

  process.stdout.write(`refused: ${error.message}\n`);
  process.exitCode = 1;

} finally {
  await remote.close();
}
