/**
 * Fill the lab's folder of firmware files, `firmware/files/`, with every distinct firmware the lab holds for the
 * models the FHSDK supports, each as the firmware file `packFirmware` writes: one ZIP of the image and its
 * description, named by its fingerprint. **Opens no remote.**
 *
 *   node packages/remote/bin/pack-lab-firmware.ts          says what it would write
 *   node packages/remote/bin/pack-lab-firmware.ts --write  writes what is not there yet
 *
 * The list below is where each image came from, read off the lab's own records: a dump off a unit, the copy a
 * remote keeps of the firmware it installs, read out of its staging region and cut by the image's header, or the
 * application cut out of a package of Logitech's. Where two entries hold the same image, the first in the list is
 * the one kept, so a dump off a remote is listed before the package the same firmware also came in, a package before
 * the stored copy that was staged from it, and the second is reported as the same firmware. A file already in the folder is never written again; one whose bytes differ
 * from what would be written is reported, since the same image and description always give the same archive.
 *
 * An image that does not verify by its own checksum is refused by `packFirmware`, which is why the Harmony 300's
 * application is taken from its whole copy and not from the read that stops eight bytes short of it.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { LAB } from '@freeharmony-sdk/lab';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';
import { checkFirmwareImage } from '@freeharmony-sdk/usb/internal';

import { packFirmware, type FirmwareOrigin } from '../src/firmwarefile.ts';

const cli = commandLine({
  usage: 'usage: node packages/remote/bin/pack-lab-firmware.ts [--write]',
  values: [],
  flags: ['write'],
});

if (LAB === undefined) fail('no lab directory found; set HARMONY_LAB');

/** One image in the lab: its path under the lab, and what the image cannot say about itself. */
interface LabFirmware {
  readonly path: string;
  readonly origin: Omit<FirmwareOrigin, 'date'> & { readonly date: string };
}

const LIST: readonly LabFirmware[] = [
  {
    path: 'reads/20261205T1440Z-one-spare-firmware.bin',
    origin: { model: 'Harmony One', skin: 54, architecture: 12, reportedVersion: '3.4', source: 'remote', date: '2026-12-05' },
  },
  {
    path: 'firmware/derived/one-3.4-code-base0x20000.bin',
    origin: { model: 'Harmony One', skin: 54, architecture: 12, source: 'package', date: '2026-08-05' },
  },
  {
    path: 'reads/20261205T1307Z-h600-firmware.bin',
    origin: { model: 'Harmony 600', skin: 71, architecture: 14, reportedVersion: '0.2', source: 'remote', date: '2026-12-05' },
  },
  {
    path: 'firmware/derived/650-0.2-code-base0x9000-bench.bin',
    origin: { model: 'Harmony 650', skin: 72, architecture: 14, reportedVersion: '0.2', source: 'remote', date: '2026-09-27' },
  },
  {
    path: 'firmware/derived/650-0.4-Region_2-code-base0x9000.bin',
    origin: { model: 'Harmony 650', skin: 72, architecture: 14, source: 'package', date: '2026-08-06' },
  },
  {
    path: 'firmware/derived/665-0.5-code-base0x9000.bin',
    origin: { model: 'Harmony 665', skin: 75, architecture: 14, reportedVersion: '0.5', source: 'remote', date: '2026-11-25' },
  },
  {
    path: 'reads/20260929T1323Z-h700-staging-region.bin',
    origin: { model: 'Harmony 700', skin: 66, architecture: 14, source: 'stored copy', date: '2026-09-29' },
  },
  {
    path: 'firmware/derived/700-2.8-Region_2-code-base0x9000.bin',
    origin: { model: 'Harmony 700', skin: 66, architecture: 14, source: 'package', date: '2026-08-05' },
  },
  {
    path: 'reads/20260929T1541Z-h700-28-staging-region.bin',
    origin: { model: 'Harmony 700', skin: 66, architecture: 14, source: 'stored copy', date: '2026-09-29' },
  },
  {
    path: 'reads/20261031T-h300-fw/fw_normalmode-whole.bin',
    origin: { model: 'Harmony 300', skin: 79, architecture: 16, source: 'remote', date: '2026-10-31' },
  },
  {
    path: 'firmware/derived/350-1.4-Region_2-code-base0x9000.bin',
    origin: { model: 'Harmony 350', skin: 104, architecture: 16, source: 'package', date: '2026-08-28' },
  },
];

const folder = join(LAB, 'firmware', 'files');
const kept = new Map<string, string>();
const write = cli.flag('write');

if (write) mkdirSync(folder, { recursive: true });

for (const entry of LIST) {

  const source = join(LAB, entry.path);

  if (!existsSync(source)) {
    process.stdout.write(`missing   ${entry.path}\n`);
    continue;
  }

  // A staging region holds the image at its start and erased flash after it, so it is cut by the image's header.
  let image = new Uint8Array(readFileSync(source));
  if (entry.origin.source === 'stored copy') image = image.subarray(0, checkFirmwareImage(image).size);

  const file = packFirmware(image, { ...entry.origin, date: new Date(`${entry.origin.date}T00:00:00Z`) });
  const earlier = kept.get(file.description.sha256);

  if (earlier !== undefined) {
    process.stdout.write(`same      ${entry.path} is ${earlier}\n`);
    continue;
  }

  kept.set(file.description.sha256, file.name);
  const target = join(folder, `${file.name}.zip`);

  if (existsSync(target)) {
    const same = Buffer.compare(readFileSync(target), file.bytes) === 0;
    process.stdout.write(`${same ? 'there    ' : 'DIFFERS  '} ${file.name}.zip\n`);
    continue;
  }

  if (write) writeFileSync(target, file.bytes, { flag: 'wx' });
  process.stdout.write(`${write ? 'wrote    ' : 'would    '} ${file.name}.zip  from ${entry.path}\n`);
}
