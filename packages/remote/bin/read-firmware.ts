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
import { HarmonyRemote, listFileBasedRemotes, listHarmony, openFileBasedRemote, openHarmony } from '@freeharmony-sdk/usb';
import { HARMONY_300_350_PRODUCT_ID } from '@freeharmony-sdk/usb/internal';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';

import { profileFor } from '../src/index.ts';
import { readFileFamilyFirmware, readFirmware, type SavedFirmware } from '../src/firmware.ts';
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

// A Harmony 300 or 350 is read over the file protocol, `readFileFamilyFirmware`, and the rest of this script then
// files what it read the same way; one of them attached alone takes that route.
const fileFamily = (await listFileBasedRemotes()).filter((one) => one.productId === HARMONY_300_350_PRODUCT_ID);
if (fileFamily.length > 0 && (wanted === undefined || Number.parseInt(wanted, 16) === HARMONY_300_350_PRODUCT_ID)) {
  if (fileFamily.length > 1) fail(`${fileFamily.length} Harmony 300 or 350 remotes attached; attach one`);
  await readFileFamily();
  process.exit(0);
}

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

  keep(saved, versionBlock, profile.productId, profile.model, durationMs);

} finally {
  await remote.close();
}

/**
 * Files what was read in the lab, keeps its firmware file in `firmware/files/` once, and compares it with `--compare`
 * when one is named: the same for every model, whichever route read it.
 */
function keep(
  saved: SavedFirmware,
  versionBlock: Uint8Array,
  productId: number,
  fallbackModel: string,
  durationMs: number,
): void {

  if (LAB === undefined) fail('no lab directory found; set HARMONY_LAB');

  // `label` was checked at the top, where `fail` ends the run; the narrowing does not reach into a function.
  const filed = fileFirmware(LAB, {
    bytes: saved.bytes,
    architecture: saved.architecture,
    reported: saved.reported,
    version: saved.version,
    versionBlock,
    productId,
    model: remoteModel(saved.skin)?.name ?? fallbackModel,
    durationMs,
  }, label as string, new Date());

  process.stdout.write(`  ${saved.bytes.length} bytes, version ${saved.version} by its header, `
    + `${saved.reported} by the remote, checksum verified, in ${(durationMs / 1000).toFixed(1)}s\n`
    + `  filed as ${filed.config}\n  in ${filed.directory}\n`);

  // The firmware file of the image, kept once in the lab's folder of every distinct firmware: a file of that name is
  // that image, so one already there is left as it is.
  const model = remoteModel(saved.skin)?.name ?? fallbackModel;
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


}

/**
 * The Harmony 300 or 350 attached, read over the file protocol: the identity file stands where a version block does in
 * the sidecar, since this family has none.
 */
async function readFileFamily(): Promise<void> {

  process.stdout.write('Harmony 300 or 350, architecture 16, over the file protocol\n');
  const transport = await openFileBasedRemote({ productId: HARMONY_300_350_PRODUCT_ID });

  try {

    const started = performance.now();
    let lastPercent = -1;

    const saved = await readFileFamilyFirmware(transport, {
      onProgress: (read, total) => {
        const percent = Math.floor((read / total) * 100);
        if (percent === lastPercent) return;
        lastPercent = percent;
        process.stdout.write(`\r  reading ${read} of ${total} bytes (${percent}%)`);
      },
    });

    const durationMs = performance.now() - started;
    process.stdout.write('\n');

    // The sidecar's version block: the identity file's architecture, skin and versions, never its guid.
    const identity = new TextEncoder().encode(`arch 0x10 skin 0x${saved.skin.toString(16)} fw_ver ${saved.reported}`);
    keep(saved, identity, HARMONY_300_350_PRODUCT_ID, 'Harmony 300 or 350', durationMs);

  } finally {
    await transport.close();
  }

}
