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
 * **The archive is read through its central directory**, which states every member's name, method, sizes and
 * where its local header is, so a member written with a data descriptor reads the same as one without. Two
 * methods are read, stored and deflated, the second by the codec's own inflate; anything else is refused, as is a
 * member that does not inflate to the size the directory states.
 *
 * @privateRemarks
 * R70. The metadata archive a configuration carries is a ZIP of one member, read by `metadata.ts` from its local
 * header alone, since there it is found by searching a container for one; this reads a whole archive.
 */
import { u16, u32 } from '../support/bytes.ts';
import { inflateRaw } from '../support/deflate.ts';
import { decodePayload, readPhases, type EzPhase } from './ezhex.ts';

/** A package that cannot be read: not a ZIP, a member that will not inflate, or no region at all. */
export class FirmwarePackageError extends Error {}

const LOCAL_HEADER = 0x04034b50;
const CENTRAL_HEADER = 0x02014b50;
const END_OF_DIRECTORY = 0x06054b50;
const STORED = 0;
const DEFLATED = 8;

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

/** One member of the archive as its central directory states it. */
interface Member {
  readonly name: string;
  readonly method: number;
  readonly compressed: number;
  readonly size: number;
  readonly localHeader: number;
}

/** The archive's members, read off its central directory, which the end of directory record locates. */
function membersOf(archive: Uint8Array): Member[] {

  // The end record is 22 bytes and may be followed by a comment of up to 65535, so it is searched for backwards.
  let end = -1;

  for (let at = archive.length - 22; at >= 0 && at >= archive.length - 22 - 0xffff; at -= 1) {
    if (u32(archive, at) === END_OF_DIRECTORY) {
      end = at;
      break;
    }
  }

  if (end < 0) throw new FirmwarePackageError('not a ZIP archive: no end of central directory');

  const count = u16(archive, end + 10);
  const members: Member[] = [];
  let at = u32(archive, end + 16);

  for (let i = 0; i < count; i += 1) {

    if (at + 46 > archive.length || u32(archive, at) !== CENTRAL_HEADER) {
      throw new FirmwarePackageError(`the central directory's entry ${i} is not where the directory says`);
    }

    const nameLength = u16(archive, at + 28);
    const extraLength = u16(archive, at + 30);
    const commentLength = u16(archive, at + 32);

    members.push({
      name: new TextDecoder().decode(archive.subarray(at + 46, at + 46 + nameLength)),
      method: u16(archive, at + 10),
      compressed: u32(archive, at + 20),
      size: u32(archive, at + 24),
      localHeader: u32(archive, at + 42),
    });

    at += 46 + nameLength + extraLength + commentLength;
  }

  return members;

}

/** A member's bytes, inflated where it is deflated, and refused unless they come to the size the directory states. */
function contentOf(archive: Uint8Array, member: Member): Uint8Array {

  const at = member.localHeader;

  if (at + 30 > archive.length || u32(archive, at) !== LOCAL_HEADER) {
    throw new FirmwarePackageError(`${member.name}: no local header where the directory says`);
  }

  const start = at + 30 + u16(archive, at + 26) + u16(archive, at + 28);
  const stream = archive.subarray(start, start + member.compressed);

  if (stream.length !== member.compressed) {
    throw new FirmwarePackageError(`${member.name}: the archive ends inside the member`);
  }

  let content: Uint8Array;

  if (member.method === STORED) {
    content = stream;
  } else if (member.method === DEFLATED) {
    content = inflateRaw(stream, member.size);
  } else {
    throw new FirmwarePackageError(`${member.name}: compression method ${member.method} is not read`);
  }

  if (content.length !== member.size) {
    throw new FirmwarePackageError(
      `${member.name}: ${content.length} bytes where the directory states ${member.size}`,
    );
  }

  return content;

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

  const regions = membersOf(archive)
    .filter((member) => !member.name.toLowerCase().endsWith('.xml'))
    .map((member) => regionOf(member.name, contentOf(archive, member)));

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
