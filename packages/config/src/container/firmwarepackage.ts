/**
 * **Logitech's firmware package**, the `.hfw` a person may have for a Harmony 650 or 700, read into its regions so
 * an application can install the application image it carries (R70).
 *
 * A package is a ZIP archive. It holds `Data.xml`, the description of the download, and one file per region of
 * the remote, each an EZUp or an EZHex, `ezhex.ts`. On the Harmony 650's 0.4 and the Harmony 700's 2.8 the regions
 * are `Region_2.EZUpgrade`, one phase typed `Firmware_Main` holding the application image, and
 * `Region_3.EZHex`. An EZUp's header also names the remotes it is meant for and not meant for, `<INTENDED>` and
 * `<NOTINTENDED>`, each a list of `<VERSION>` entries of fields such as `ARCHITECTURE`, `SOFTWARETYPE`, `SKIN` and
 * `FLASH`. They are read here as the file states them, a field's name and its text, and not compared: what is
 * compared with a remote, and how, is the installer's to say.
 *
 * **`Data.xml` is never read.** The archived packages carry the account id, account GUIDs, a server id and a
 * session cookie of whoever downloaded them, `src/harmony/ezfile.py`, so this reader skips every member whose name
 * ends `.xml` without inflating it, and nothing of it reaches a caller.
 *
 * **The archive is read by the codec's one ZIP reader**, `support/zip.ts`, which refuses a member that does not
 * come to the size and CRC-32 its central directory states; its refusals come back as a `FirmwarePackageError`.
 *
 * @privateRemarks
 * R70. The metadata archive a configuration carries is a ZIP of one member, read by `metadata.ts` from its local
 * header alone, since there it is found by searching a container for one; this reads a whole archive.
 */
import { readZip, ZipError, type ZipMember } from '../support/zip.ts';
import { decodePayload, readPhases, type EzPhase } from './ezhex.ts';

/** A package that cannot be read: not a ZIP, a member that will not inflate, or no region at all. */
export class FirmwarePackageError extends Error {}

/**
 * One `<VERSION>` entry of an `<INTENDED>` or `<NOTINTENDED>` list, each field by its element name and the text it
 * holds, as the file states it: `{ ARCHITECTURE: '14', SOFTWARETYPE: '0', SKIN: '72', FLASH: '0x14:0x1C' }`.
 */
export type PackageVersion = Readonly<Record<string, string>>;

/** One region file of a package: its phases, and the remotes its header says it is and is not meant for. */
export interface PackageRegion {
  /** The member's name in the archive, `Region_2.EZUpgrade`. */
  readonly name: string;
  /**
   * The file's phases, each with its type, its name and its payload. A file with no phase, an EZHex, is one phase
   * of no type and no name holding its payload.
   */
  readonly phases: readonly EzPhase[];
  readonly intended: readonly PackageVersion[];
  readonly notIntended: readonly PackageVersion[];
}

/** A package's regions, in the order the archive lists them, `Data.xml` left out. */
export interface FirmwarePackage {
  readonly regions: readonly PackageRegion[];
}

const LIST_ELEMENT = (tag: string): RegExp => new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`);
const VERSION_ELEMENT = /<VERSION>([\s\S]*?)<\/VERSION>/g;
const FIELD_ELEMENT = /<([A-Z][A-Z0-9_]*)>([^<]*)<\/\1>/g;

/**
 * The `<VERSION>` entries of one list in a region's header, each as its fields. The header is the text before the
 * first `<PHASE>`, so nothing inside a payload is read as a field.
 */
function versionsOf(header: string, tag: string): PackageVersion[] {

  const list = LIST_ELEMENT(tag).exec(header)?.[1];

  if (list === undefined) return [];

  return [...list.matchAll(VERSION_ELEMENT)].map((version) => {

    const fields: Record<string, string> = {};

    for (const field of (version[1] as string).matchAll(FIELD_ELEMENT)) {
      fields[field[1] as string] = (field[2] as string).trim();
    }

    return fields;
  });

}

/** A region file read: its phases, or its one payload when it has none, and its two lists. */
function regionOf(name: string, file: Uint8Array): PackageRegion {

  // Latin-1, so a byte of the file is a character of the text; the header is all the lists are read from.
  let text = '';

  for (let i = 0; i < file.length; i += 0x8000) {
    text += String.fromCharCode(...file.subarray(i, Math.min(i + 0x8000, file.length)));
  }

  const phaseAt = text.indexOf('<PHASE>');
  const header = phaseAt < 0 ? text.slice(0, 0x4000) : text.slice(0, phaseAt);
  const phases = readPhases(file, name);

  return {
    name,
    phases: phases.length > 0
      ? phases
      : [{ kind: '', label: '', payload: decodePayload(file, name).payload }],
    intended: versionsOf(header, 'INTENDED'),
    notIntended: versionsOf(header, 'NOTINTENDED'),
  };

}

/**
 * Read a firmware package into its regions. Refused with a `FirmwarePackageError` when the bytes are not a ZIP, a
 * member does not inflate to its stated size, or the archive holds no region; `Data.xml` and every other `.xml`
 * member are skipped unread.
 */
export function readFirmwarePackage(archive: Uint8Array): FirmwarePackage {

  const isXml = (name: string): boolean => name.toLowerCase().endsWith('.xml');
  let members: ZipMember[];

  try {
    members = readZip(archive, { skip: isXml });
  } catch (err) {
    if (err instanceof ZipError) throw new FirmwarePackageError(err.message);
    throw err;
  }

  const regions = members
    .filter((member) => !isXml(member.name))
    .map((member) => regionOf(member.name, member.bytes));

  if (regions.length === 0) throw new FirmwarePackageError('the archive holds no region');

  return { regions };

}

/**
 * The application image a package carries: the one phase typed `Firmware_Main`, with the region it is in and that
 * region's two lists. Refused unless exactly one phase of the package has that type.
 */
export function applicationOfPackage(firmwarePackage: FirmwarePackage): {
  readonly region: PackageRegion;
  readonly phase: EzPhase;
} {

  const found = firmwarePackage.regions.flatMap((region) => region.phases
    .filter((phase) => phase.kind === 'Firmware_Main')
    .map((phase) => ({ region, phase })));

  if (found.length !== 1) {
    throw new FirmwarePackageError(
      `the package holds ${found.length} phases typed Firmware_Main, and one application is what an install takes`,
    );
  }

  return found[0]!;

}
