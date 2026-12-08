/**
 * Read the firmware a remote runs off it and file it in the lab. **Read only.**
 *
 *   node packages/remote/bin/read-firmware.ts --label one-spare
 *   node packages/remote/bin/read-firmware.ts --label h600 --compare <lab file of the same image>
 *
 * A thin script over `readFirmware`: the remote's version says where its application sits, the image's
 * header says how long it is, and the image is read at that length and refused unless its checksum
 * verifies. Where that is per model, and why the image is cut there, is each architecture's
 * `firmware.md` under "Saving the firmware as a file".
 *
 * The image is also kept as a firmware file, `packFirmware`'s ZIP of the image and its description, in the lab's
 * `firmware/files/`, unless a file of that name, which is that same image, is there already.
 *
 * `--compare` names a lab file holding the same image cut from an earlier read of the same unit, and
 * says whether the two are byte for byte the same; a file that is longer, such as a whole page or a
 * whole flash, is compared over the image's length from where `--at` says the image starts in it.
 *
 * ## Rails
 *
 * None beyond the transport's: every command this sends is a read, and `openHarmony` returns a guarded
 * transport whose allow list holds only reads. The internal reads are even and stay within a page, which
 * `readFirmware` keeps and `readInternalMemory` refuses otherwise.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LAB } from '@freeharmony-sdk/lab';
import { HarmonyRemote, listHarmony, openHarmony } from '@freeharmony-sdk/usb';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';

import { profileFor } from '../src/index.ts';
import { readFirmware } from '../src/firmware.ts';
import { fileFirmware } from '../src/file.ts';
import { remoteModel } from '../src/attached.ts';
import { isSupportedFirmware, packFirmware } from '../src/firmwarefile.ts';

const cli = commandLine({
  usage: 'usage: node packages/remote/bin/read-firmware.ts --label <name> [--compare <lab file> [--at 0x9000]] [--product <id>]',
  values: ['label', 'compare', 'at', 'product'],
  flags: [],
});

const label = cli.value('label');
if (label === undefined) fail('a --label names the read, such as one-spare or h600');
if (LAB === undefined) fail('no lab directory found; set HARMONY_LAB');

const at = cli.value('at') === undefined ? 0 : Number(cli.value('at'));
if (!Number.isInteger(at) || at < 0) fail(`--at is not an offset: ${cli.value('at')}`);

const wanted = cli.value('product');
const attached = await listHarmony();
const candidates = wanted === undefined
  ? attached
  : attached.filter((one) => one.productId === Number.parseInt(wanted, 16));
if (candidates.length === 0) fail('no matching Harmony remote attached');
if (candidates.length > 1) fail(`${candidates.length} remotes match; pass --product to say which`);

const found = candidates[0] as { productId: number };
const profile = profileFor(found.productId);
process.stdout.write(`${profile.model}, architecture ${profile.architecture}\n`);

const remote = new HarmonyRemote(await openHarmony({ productId: found.productId }), {
  architecture: profile.architecture,
  timeoutMs: 2000,
});

try {

  const versionBlock = await remote.getVersion();
  const started = performance.now();
  let lastPercent = -1;

  const saved = await readFirmware(remote, {
    onRetry: (retry) => process.stdout.write(`\n  retrying 0x${retry.at.toString(16)} (attempt ${retry.attempt})\n`),
    onProgress: (read, total) => {
      const percent = Math.floor((read / total) * 100);
      if (percent === lastPercent) return;
      lastPercent = percent;
      process.stdout.write(`\r  reading ${read} of ${total} bytes (${percent}%)`);
    },
  });

  const durationMs = performance.now() - started;
  process.stdout.write('\n');

  const filed = fileFirmware(LAB, {
    bytes: saved.bytes,
    architecture: saved.architecture,
    reported: saved.reported,
    version: saved.version,
    versionBlock,
    productId: profile.productId,
    model: profile.model,
    durationMs,
  }, label, new Date());

  process.stdout.write(`  ${saved.bytes.length} bytes, version ${saved.version} by its header, `
    + `${saved.reported} by the remote, checksum verified, in ${(durationMs / 1000).toFixed(1)}s\n`
    + `  filed as ${filed.config}\n  in ${filed.directory}\n`);

  // The firmware file of the image, kept once in the lab's folder of every distinct firmware: a file of that name is
  // that image, so one already there is left as it is.
  const model = remoteModel(saved.skin)?.name ?? profile.model;
  const file = packFirmware(saved.bytes, {
    model,
    skin: saved.skin,
    architecture: saved.architecture,
    reportedVersion: saved.reported,
    source: 'remote',
    date: new Date(),
  });

  const folder = join(LAB, 'firmware', 'files');
  const target = join(folder, `${file.name}.zip`);
  const known = existsSync(target);

  if (!known) {
    mkdirSync(folder, { recursive: true });
    writeFileSync(target, file.bytes, { flag: 'wx' });
  }

  process.stdout.write(`  firmware file ${file.name}.zip ${known ? 'already in' : 'added to'} ${folder}; `
    + `${isSupportedFirmware(model, file.description) ? 'the supported firmware' : 'not the supported firmware'} `
    + `of the ${model}\n`);

  const compare = cli.value('compare');
  if (compare !== undefined) {

    const earlier = new Uint8Array(readFileSync(compare));
    const slice = earlier.subarray(at, at + saved.bytes.length);
    const same = slice.length === saved.bytes.length && slice.every((byte, i) => byte === saved.bytes[i]);
    const first = same ? -1 : saved.bytes.findIndex((byte, i) => byte !== slice[i]);

    process.stdout.write(same
      ? `  the same, byte for byte, as ${compare} from 0x${at.toString(16)}\n`
      : `  differs from ${compare} from 0x${at.toString(16)}: first at byte 0x${first.toString(16)}`
        + `${slice.length < saved.bytes.length ? `, and that file holds only ${slice.length} bytes there` : ''}\n`);

  }

} finally {
  await remote.close();
}
