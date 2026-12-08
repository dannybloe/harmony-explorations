/**
 * **The version block a firmware journal recorded, put back together**, so a test can put what a unit reported through
 * `firmwareState`, the function an application asks.
 *
 * `installFirmware`, `repairRemote` and `resetRemote` print one line of the version block they read off the remote
 * before anything else, `remote: firmware 0.2, safe mode, architecture 14, skin 71`, built from `readVersion` of the
 * remote's own bytes. That line carries the four fields `firmwareState` reads: the version, the software type by
 * Logitech's name, the architecture and the skin. So the block is rebuilt from them, field 0 as the version's two
 * nibbles, field 4 as the architecture over the software type and field 5 as the skin, and read again with
 * `readVersion`; the fields the line does not carry (the hardware version, the flash part, the platform) are zero and
 * nothing here reads them.
 *
 * A line in any other shape is refused rather than guessed at, and so is a software type name `SOFTWARE_TYPE_NAMES`
 * does not hold, since a name nobody has seen is printed as `software type N` and would not round trip.
 */
import { readVersion, type VersionReading } from '@freeharmony-sdk/usb';
import { SOFTWARE_TYPE_NAMES } from '@freeharmony-sdk/usb/protocol';

const VERSION_LINE = /^(?:firmware: )?remote: firmware (\d+)\.(\d+), ([a-z ]+), architecture (\d+), skin (\d+)$/;

/** The version reading behind a journal's `remote: firmware ...` line, with or without the reset's `firmware: ` prefix. */
export function versionOfJournalLine(line: string): VersionReading {

  const match = VERSION_LINE.exec(line);
  if (match === null) throw new Error(`not a journal's version line: ${line}`);

  const [, major, minor, mode, architecture, skin] = match;
  const type = Object.entries(SOFTWARE_TYPE_NAMES).find((entry) => entry[1] === mode);
  if (type === undefined) throw new Error(`a software type nobody has named: ${mode}`);

  const fields = new Uint8Array([
    (Number(major) << 4) | Number(minor),
    0,
    0,
    0,
    (Number(architecture) << 4) | Number(type[0]),
    Number(skin),
    0,
  ]);

  return readVersion(fields);

}
