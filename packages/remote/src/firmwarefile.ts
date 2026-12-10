/**
 * **A firmware file**: a remote's firmware as a person keeps, shares and hands back, one ZIP archive holding the
 * image, `<name>.bin`, and a description of it, `<name>.json`.
 *
 * **The name carries the image's fingerprint**: the model, the version the image states and the first eight hex
 * digits of its SHA-256, `harmony-600-0.2-8cf8422a`. Two files of the same firmware therefore have the same name
 * whoever made them and from whichever remote, so a folder of them holds each firmware once.
 *
 * **The description describes the firmware and nothing else**: the model, skin and platform it is for, the version
 * its header states and the version the remote reported, its size, SHA-256 and stored checksum, where it came from
 * and the day it was taken. It carries no identity of the remote it was read off, so a file can be handed to anyone,
 * and nothing of the application that wrote it, so it reads the same to any tool.
 *
 * **Only the image is trusted.** Reading a file computes the version, size, fingerprint and checksum from the
 * image itself, refuses an image that does not verify by its own checksum, and reports every field of the
 * description that disagrees with what the image says. The description is for people: a file somebody made or
 * edited cannot use it to make the image pass for another.
 *
 * **Why an image that does not verify is refused**: the checksum in the image's header is the remote's own test of
 * an application, and a remote installs nothing that fails it. A file kept as firmware that the remote would not
 * run is worse than no file.
 *
 * @privateRemarks
 * A plain ZIP rather than a format of our own, so any tool opens it; the JSON free of any application,
 * so a file put in a public archive needs nobody's software to be understood; the bin the one thing a reader trusts. The ZIP is the codec's own, `support/zip.ts`, which writes
 * every member with a fixed time, so the same image and description always give the same archive.
 */
import { createHash } from 'node:crypto';
import { readZip, writeZip, ZipError } from '@freeharmony-sdk/config/internal';
import { checkFirmwareImage } from '@freeharmony-sdk/usb/internal';

/** A firmware file that cannot be written or read. */
export class FirmwareFileError extends Error {}

/**
 * Where an image came from: read off a remote that runs it, the copy a remote keeps of the firmware it installs, or
 * cut from Logitech's own firmware package.
 */
export type FirmwareSource =
  | 'remote'
  | 'stored copy'
  | 'package';

/** The description a firmware file carries beside its image, the `.json`. */
export interface FirmwareDescription {
  /** The version of this description's layout. */
  readonly format: 1;
  /** The model's name, `Harmony 600`. */
  readonly model: string;
  /** The skin the remote reported, or the package named, where one is known. */
  readonly skin?: number;
  /** The platform number the remote reported, or the package named. */
  readonly architecture: number;
  /** The version the image's own header states. */
  readonly version: string;
  /** The version the remote reported when the image was read off it, where it was. */
  readonly reportedVersion?: string;
  /** The image's length in bytes. */
  readonly size: number;
  /** The SHA-256 of the image, in lowercase hex. */
  readonly sha256: string;
  /** The checksum the image's header stores, which the image verified against. */
  readonly checksum: number;
  /** Where the image came from. */
  readonly source: FirmwareSource;
  /** The day the image was taken, `YYYY-MM-DD`. */
  readonly date: string;
}

/** What the image cannot say about itself, given by whoever packs it. */
export interface FirmwareOrigin {
  /** The model's name, `Harmony 600`. */
  readonly model: string;
  readonly skin?: number;
  readonly architecture: number;
  readonly reportedVersion?: string;
  readonly source: FirmwareSource;
  /** When the image was taken. */
  readonly date: Date;
}

/** A firmware file: its name without an extension, its description, and the archive's bytes. */
export interface FirmwareFile {
  readonly name: string;
  readonly description: FirmwareDescription;
  readonly bytes: Uint8Array;
}

/** What the image says of itself, computed from its bytes alone. */
export interface FirmwareFacts {
  readonly version: string;
  readonly size: number;
  readonly sha256: string;
  readonly checksum: number;
}

/** A firmware file read back: the image, what it says of itself, and the description as the file states it. */
export interface UnpackedFirmware {
  /** The member's name less `.bin`. */
  readonly name: string;
  /** The image, verified by its own checksum. */
  readonly image: Uint8Array;
  /** The version, size, fingerprint and checksum, computed from the image. */
  readonly facts: FirmwareFacts;
  /** The description as the file states it, parsed and not checked, or undefined where there is none to parse. */
  readonly stated?: Partial<FirmwareDescription>;
  /** Each way the description disagrees with the image or the name, in words; empty where nothing does. */
  readonly differences: readonly string[];
}

/**
 * Whether a member is what an operating system adds on its own when a person zips a file again: macOS's
 * `__MACOSX/` folder with its `._` copies, which carry the same extension as the file they shadow, and a Finder
 * `.DS_Store`. A file repacked by hand would otherwise hold two images.
 */
function addedByTheSystem(name: string): boolean {

  const parts = name.split('/');
  const base = parts[parts.length - 1] ?? '';

  return parts.includes('__MACOSX') || base.startsWith('._') || base === '.DS_Store';

}

/** The one firmware version the libraries fully support on a model, known by its image's fingerprint. */
export interface SupportedFirmware {
  /** The model's name, as `remoteModel` gives it, `Harmony 650`. */
  readonly model: string;
  /** The version the image's own header states. */
  readonly version: string;
  /** The SHA-256 of the image, in lowercase hex. */
  readonly sha256: string;
}

/**
 * **The firmware the libraries support**, one version per model: the version they were built against and are tested
 * on, every function of the model with it. A remote running anything else is read, backed up and its firmware saved,
 * and offered this version before anything is written to it.
 *
 * The fingerprint decides, never the version string: two builds can state the same version, as the Harmony 600's and
 * 650's 0.2 do and differ, so a file is the supported firmware only when its image's SHA-256 is the one here.
 *
 * @privateRemarks
 * Only Logitech's own unmodified firmware goes on a remote. Each fingerprint is held to the lab's firmware file of
 * that image by `test/read/firmwarefile.test.ts`. The 650's is 0.4, Logitech's newest for it, while the bench 650
 * still runs 0.2: moving it is part of testing 0.4 on a unit. The other version held for each of the 650 and the
 * 700, 0.2 and 2.5, is left out on purpose.
 */
export const SUPPORTED_FIRMWARE: readonly SupportedFirmware[] = [
  {
    model: 'Harmony One',
    version: '3.4',
    sha256: '812350eacfd9ff244fa9ec0a9e96fc1bcb6d3cfa7e274158a0f754b96c35c0f6',
  },
  {
    model: 'Harmony 300',
    version: '1.4',
    sha256: 'd18c0f37001fef18a1e8fbd4f4110956b9210cc4ce1a8f73a85a3f6cad44560d',
  },
  {
    model: 'Harmony 350',
    version: '1.4',
    sha256: '7762d37273b8a22fcb58e733ddb064d77ec91c358a65d5e6062d325f0649c300',
  },
  {
    model: 'Harmony 600',
    version: '0.2',
    sha256: '8cf8422a3ec3ce6d8a313af72c4fb2eb3215884352fdedbb7ff060ed8f897841',
  },
  {
    model: 'Harmony 650',
    version: '0.4',
    sha256: '591df4b1da4407deb59dbec7c6484a778366ba2ffcef60d5fda00703953b3a8f',
  },
  {
    model: 'Harmony 665',
    version: '0.5',
    sha256: '35c1687e3ac026087362354f953b7c70bd281d4d213ffeebf5cd29f43cbaada3',
  },
  {
    model: 'Harmony 700',
    version: '2.8',
    sha256: 'ae341df2d4255743de46466dcfca9081bc01d93f10a8ba1072a1c1be341d1cc3',
  },
];

/** The firmware the libraries support on a model, or undefined for a model with none. */
export function supportedFirmwareOf(model: string): SupportedFirmware | undefined {
  return SUPPORTED_FIRMWARE.find((entry) => entry.model === model);
}

/** Whether an image is the firmware the libraries support on that model, judged by its fingerprint alone. */
export function isSupportedFirmware(model: string, facts: FirmwareFacts): boolean {
  return supportedFirmwareOf(model)?.sha256 === facts.sha256;
}

/** The image's own facts, refused unless the image is exactly the length its header states and verifies. */
function factsOf(image: Uint8Array): FirmwareFacts {

  let check;

  try {
    check = checkFirmwareImage(image);
  } catch (err) {
    throw new FirmwareFileError(`not a firmware image: ${err instanceof Error ? err.message : String(err)}`);
  }

  if (!check.verifies) {
    throw new FirmwareFileError(
      `the image does not verify: its header stores checksum ${check.storedChecksum} and the image comes to `
        + `${check.computedChecksum}`,
    );
  }

  if (check.size !== image.length) {
    throw new FirmwareFileError(`the image is ${image.length} bytes and its header states ${check.size}`);
  }

  return {
    version: check.version,
    size: check.size,
    sha256: createHash('sha256').update(image).digest('hex'),
    checksum: check.storedChecksum,
  };

}

/** A model's name as it stands in a file name: lowercase, every run of other characters one hyphen. */
function slugOf(model: string): string {
  return model
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** The file's name without an extension: the model, the version and the first eight hex digits of the SHA-256. */
export function firmwareFileName(model: string, facts: Pick<FirmwareFacts, 'version' | 'sha256'>): string {
  return `${slugOf(model)}-${facts.version}-${facts.sha256.slice(0, 8)}`;
}

/**
 * A firmware file of an image: refused unless the image is exactly the length its header states and verifies by
 * its checksum.
 */
export function packFirmware(image: Uint8Array, origin: FirmwareOrigin): FirmwareFile {

  const facts = factsOf(image);
  const { model } = origin;
  const name = firmwareFileName(model, facts);

  // The fields in a fixed order, the optional ones left out where not known, so the same image and origin always
  // give the same text.
  const description: FirmwareDescription = {
    format: 1,
    model,
    ...(origin.skin === undefined ? {} : { skin: origin.skin }),
    architecture: origin.architecture,
    version: facts.version,
    ...(origin.reportedVersion === undefined ? {} : { reportedVersion: origin.reportedVersion }),
    size: facts.size,
    sha256: facts.sha256,
    checksum: facts.checksum,
    source: origin.source,
    date: origin.date.toISOString().slice(0, 10),
  };

  const bytes = writeZip([
    { name: `${name}.bin`, bytes: image },
    { name: `${name}.json`, bytes: new TextEncoder().encode(`${JSON.stringify(description, null, 2)}\n`) },
  ]);

  return { name, description, bytes };

}

/**
 * A firmware file read back. Refused unless the archive holds exactly one `.bin` and that image verifies; the
 * description is parsed where there is one and every disagreement with the image is reported, never acted on.
 * What an operating system adds when a person zips the file again, macOS's `__MACOSX/` copies and `.DS_Store`, and
 * folder entries are left out first.
 */
export function unpackFirmware(archive: Uint8Array): UnpackedFirmware {

  let members;

  try {
    members = readZip(archive);
  } catch (err) {
    if (err instanceof ZipError) throw new FirmwareFileError(`not a firmware file: ${err.message}`);
    throw err;
  }

  const kept = members.filter((member) => !addedByTheSystem(member.name) && !member.name.endsWith('/'));
  const images = kept.filter((member) => member.name.toLowerCase().endsWith('.bin'));

  if (images.length !== 1) {
    throw new FirmwareFileError(`a firmware file holds one .bin, and this one holds ${images.length}`);
  }

  const image = images[0]!;
  const name = image.name.slice(image.name.lastIndexOf('/') + 1, -'.bin'.length);
  const facts = factsOf(image.bytes);
  const differences: string[] = [];
  const descriptions = kept.filter((member) => member.name.toLowerCase().endsWith('.json'));
  let stated: Partial<FirmwareDescription> | undefined;

  if (descriptions.length !== 1) {
    differences.push(`the file holds ${descriptions.length} .json descriptions where one is expected`);
  } else {

    try {
      const parsed: unknown = JSON.parse(new TextDecoder().decode(descriptions[0]!.bytes));

      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        stated = parsed as Partial<FirmwareDescription>;
      } else {
        differences.push('the description is not a JSON object');
      }
    } catch {
      differences.push('the description is not JSON');
    }

  }

  if (stated !== undefined) {

    const compared: [keyof FirmwareFacts, string | number][] = [
      ['version', facts.version],
      ['size', facts.size],
      ['sha256', facts.sha256],
      ['checksum', facts.checksum],
    ];

    for (const [field, actual] of compared) {
      if (stated[field] !== actual) {
        differences.push(`the description states ${field} ${String(stated[field])} and the image ${actual}`);
      }
    }

  }

  // The name is the fingerprint too: a file renamed to look like another firmware says so here.
  const fingerprint = `-${facts.version}-${facts.sha256.slice(0, 8)}`;

  if (!name.endsWith(fingerprint)) {
    differences.push(`the name ${name} does not end in the image's version and fingerprint, ${fingerprint.slice(1)}`);
  }

  return {
    name,
    image: image.bytes,
    facts,
    ...(stated === undefined ? {} : { stated }),
    differences,
  };

}
