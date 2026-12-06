/**
 * **Whether a remote still holds what its adoption record says**, decision 47 as amended on 4 December 2026: a call of
 * its own, which reads only, so an application can tell before a sync whether a new backup is worth making. The
 * backup is the adoption's, `adoptRemote`, `adoptFileBasedRemote` or `adoptTouch`, and the sync takes none of its own;
 * what an application does with this answer, a backup first or the sync asked to write it all the same,
 * `SyncRequest.whenTheRemoteDiffers`, is its own choice.
 *
 * **It answers from what that model's sync already reads**, so it and the sync cannot disagree about what was read:
 *
 * * **A configuration in flash**, the Harmony One, 600, 650, 665 and 700: the remote's version block and its identity
 *   block, the unit held to the record's; then the few bytes the fast sync compares, `identityOf`, the configuration's
 *   header with its length and its pointers, its stamp, its trailer checksum and our record where it carries one, read
 *   off the remote and compared with the record's copy. A copy that says too little to be compared that way is compared
 *   over the whole configuration, as the sync compares it. The same limit as the fast sync, said plainly: a change
 *   inside the configuration that leaves those bytes as they were is not seen, and no writer known makes one.
 * * **A Harmony 300 or 350**: its identity file and `/sys/guid`, the unit held to the record's, and its configuration
 *   file whole, compared with the record's copy, as the sync's judgement of what the remote holds compares it. The file
 *   is small, so it is read whole.
 * * **A Harmony Touch**: its identity file, the unit held to the record's by its serial; its power source, refused on
 *   anything but `usb` as a sync refuses it; then over the request rail the two requests of its read tier, nothing else:
 *   `getconfighash`, whose tags of the activity, device and protocol lists and the context have to be the record's,
 *   joined in their order as the read back compares them, and the provisioning read, whose account and remote have to
 *   be the ones the record's addresses name. **That rail needs the two switches a Touch's sync needs**,
 *   `HARMONY_ENABLE_WRITES` and `HARMONY_TOUCH_REQUESTS`, which an application turns on; without them the check is
 *   refused before anything is opened. **What the Touch does not report is not compared**: the map list's and the
 *   settings' tags, which no read gives, and a change made on its own screens that waits to be handed up, which only a
 *   sync's hand over sees; a sync through the record still stops on either.
 *
 * **A pretend remote answers as a remote on the cable would, by the same reads**: a configuration in flash through
 * `pretendReader`, a Harmony 300 or 350 through `pretendFileReader`, each compared with the record's copy as above; a
 * Harmony Touch by its unit and by the tags of the six documents it holds against the record's, as a sync through that
 * record compares them. A pretend remote remembers what a committed sync wrote to it, so after a sync of another
 * document through no record, or through another, it answers `differs`, and after a sync through this record, which
 * returns the record to keep, `holds` against that one. `PretendOptions.differs` makes it answer `differs` where it
 * would answer `holds`.
 *
 * **Reads only.** Nothing here sends a command that changes a remote: flash and files are read through the read
 * routes, and a Touch is asked the read tier's two requests through the session's own rail. A read that fails, a
 * record that is damaged and a refusal of a switch are thrown, as a read's are; the four answers are data.
 *
 * @privateRemarks
 * Decision 47 as amended on 4 December 2026.
 */
import { parse } from '@freeharmony-sdk/config/node';
import { bytes as byteUtil } from '@freeharmony-sdk/config/internal';
import {
  HarmonyRemote,
  isFileBasedRemote,
  openFileBasedRemote,
  openHarmony,
  parseSysInfo,
  readFile,
  readTouchPowerSource,
  readVersion,
  unitIdentityFromText,
  unitIdentityText,
  type FoundRemote,
  type Transport,
} from '@freeharmony-sdk/usb';
import {
  ERASE_BLOCK_SIZE,
  RailError,
  assertFileFamilyContainer,
  touchUnitIdentity,
} from '@freeharmony-sdk/usb/rails';
import { openTouchRequestSession } from '@freeharmony-sdk/usb/touchsession';

import {
  CONFIGURATION_FILE,
  FILE_END_MARKER,
  bytesOfContent,
  documentsOf,
  heldBy,
  modelNameOfSkin,
  readAdoptionRecord,
  readFileModel,
  readSpan,
  type AdoptionReader,
  type AdoptionRecord,
} from './adoption.ts';
import { ReadError } from './read.ts';
import {
  pretendFileReader,
  pretendReader,
  pretendRecordFacts,
  pretendTouchDiffersFrom,
  type PretendRemote,
} from './sync.ts';
import { wayOfName, type SyncWay } from './syncway.ts';
import { CONFIG_HASH, HASHED, hashOf, numbersOf } from './touchreadback.ts';
import { PROVISIONING, assertTouchSyncAllowed, resultOf, statusOf, touchPowerRefusal } from './touchsync.ts';
import { identityOf } from './writeconfig.ts';

/**
 * What `holdsWhatItsRecordSays` answers, each with a sentence a screen can show:
 *
 * * `holds`: the remote on the cable is the record's unit and holds what the record says, the backup or what the last
 *   sync through it wrote. A sync through the record writes it.
 * * `differs`: it is the record's unit and holds something else, changed since by another program or a hand on its own
 *   keys. A sync through the record stops there unless asked to write it all the same; a backup first is the
 *   adoption, which makes a new record.
 * * `not-the-unit`: the remote on the cable is another unit, or another model, than the record was taken of. A sync
 *   through the record refuses it whatever it is asked.
 * * `unfinished`: something begun through the record did not end whole, and what it left is what the record expects:
 *   on a configuration in flash a sync that stopped part way, which the same document synced again finishes; on a
 *   Harmony 300 or 350 a file that is not a whole configuration, as a write that stopped part way leaves it, which a
 *   sync writes whole; on a Harmony Touch a read back its adoption left queued, which the adoption takes up first.
 */
export type RecordHeldAnswer =
  | 'holds'
  | 'differs'
  | 'not-the-unit'
  | 'unfinished';

/** The answer of `holdsWhatItsRecordSays`: one of `RecordHeldAnswer`, and a sentence for a person. */
export interface RecordHeld {
  readonly answer: RecordHeldAnswer;
  readonly message: string;
}

/**
 * A remote found on the cable, to be checked against its record. Which way it is read is taken from the record's
 * model, and the remote found has to be of that way: a configuration in flash, or a remote of the file based family.
 */
export interface AttachedToCheck {
  readonly kind: 'attached';
  readonly found: FoundRemote;
  /**
   * Open a remote whose configuration is in flash; absent, the one found is opened through `openHarmony`. A test hands
   * in a stand in. The remote is closed when the check ends, however it ends.
   */
  readonly openFlash?: () => Promise<AdoptionReader & { close(): Promise<void> }>;
  /**
   * Open a Harmony 300, 350 or Touch; absent, the one found is opened through the file protocol's guard. Closed when
   * the check ends.
   */
  readonly openFile?: () => Promise<Transport>;
}

/** The remote a check is asked of: one found on the cable or a pretend one. */
export type CheckableRemote = AttachedToCheck | PretendRemote;

/** What `holdsWhatItsRecordSays` takes beside the remote and the record. */
export interface RecordCheckOptions {
  /** Each line of what the check read and found, as it happens. */
  readonly journal?: (line: string) => void;
}

/** The sentences an answer gives, one per answer and way, so every model's words stay in one place. */
const WORDS = {
  holds: 'the remote holds what its record says',
  differs: 'the remote holds something other than its record says, changed since it was last synced',
  notTheUnit: 'the remote on the cable is not the one this record was taken of',
  unfinishedFlash: 'a sync through this record began writing the remote and did not finish; the same document synced '
    + 'again finishes it',
  unfinishedFile: 'the remote holds no whole configuration, as a write that stopped part way leaves it; a sync writes '
    + 'it whole',
} as const;

/** An answer, said in the journal as it is given. */
function answered(
  answer: RecordHeldAnswer,
  message: string,
  say: (line: string) => void,
): RecordHeld {

  say(`${answer}: ${message}`);

  return { answer, message };

}

/**
 * **A configuration in flash, against its record**: the version block and the identity block, the unit held to the
 * record's, then the fast sync's few bytes, or the whole configuration where the record's copy says too little.
 */
async function checkFlash(
  reader: AdoptionReader,
  record: AdoptionRecord,
  say: (line: string) => void,
): Promise<RecordHeld> {

  const version = readVersion(await reader.getVersion());
  say(`the remote reports architecture ${version.architecture}, skin ${version.skin}, firmware ${version.firmware}`);

  if (version.architecture !== record.architecture || version.skin !== record.skin) {
    return answered('not-the-unit', `${WORDS.notTheUnit}: it is a remote of skin ${version.skin}, and the record is of a `
      + `${record.model} of skin ${record.skin}`, say);
  }

  const unit = unitIdentityText(await reader.readUnitIdentity());

  if (unit !== record.unit) return answered('not-the-unit', WORDS.notTheUnit, say);

  say('the unit is the record\'s');

  if (record.builtAt !== undefined) return answered('unfinished', WORDS.unfinishedFlash, say);

  const held = heldBy(record);

  if (held.kind !== 'region') throw new ReadError(`the adoption record of a ${record.model} holds no region`);

  const copy = bytesOfContent(held);
  const known = identityOf(copy);

  // What is read and compared: the few bytes, or, where the copy says too little, every block of its configuration, or
  // the whole copy where even its length cannot be read, so a doubt costs a read and never skips one.
  let ranges: readonly { readonly what: string; readonly start: number; readonly end: number }[];

  if ('none' in known) {

    const blockSize = ERASE_BLOCK_SIZE[record.architecture]!;
    let extent = copy.length;

    try {
      extent = Math.min(copy.length, Math.ceil(parse(copy).length / blockSize) * blockSize);
    } catch {
      // Compared whole, as said above.
    }

    say(`the record's copy is not compared by its identity, since ${known.none}: ${extent} bytes are compared`);
    ranges = [{ what: 'configuration', start: 0, end: extent }];
  } else {
    ranges = known.ranges;
  }

  for (const range of ranges) {

    const live = await readSpan(
      reader,
      held.address + range.start,
      range.end - range.start,
      {},
    );

    const differs = !byteUtil.sameBytes(live, copy.subarray(range.start, range.end));

    if (differs) return answered('differs', `${WORDS.differs}: its ${range.what} is not the record's`, say);
  }

  say(`its ${ranges.map((range) => range.what).join(', ')} are the record's`);

  return answered('holds', WORDS.holds, say);

}

/**
 * **A Harmony 300 or 350, against its record**: its model and its unit by its identity file and `/sys/guid`, then its
 * configuration file whole against the record's copy, as the sync judges it.
 */
async function checkFile(
  read: (path: string) => Promise<Uint8Array>,
  record: AdoptionRecord,
  say: (line: string) => void,
): Promise<RecordHeld> {

  const stated = await readFileModel(read);

  if (stated.model !== record.model) {
    return answered('not-the-unit', `${WORDS.notTheUnit}: it is a ${stated.model}, and the record is of a `
      + `${record.model}`, say);
  }

  if (unitIdentityText(await read('/sys/guid')) !== record.unit) return answered('not-the-unit', WORDS.notTheUnit, say);

  say('the unit is the record\'s');

  const asRead = await read(CONFIGURATION_FILE);
  const whole = byteUtil.concatBytes([asRead, FILE_END_MARKER]);
  const copy = bytesOfContent(heldBy(record));

  if (byteUtil.sameBytes(whole, copy)) return answered('holds', WORDS.holds, say);

  // A file that is not a whole configuration is what a write that stopped part way leaves, which the sync writes over.
  try {
    assertFileFamilyContainer(whole);
  } catch (error) {
    if (!(error instanceof RailError)) throw error;
    return answered('unfinished', WORDS.unfinishedFile, say);
  }

  return answered('differs', `${WORDS.differs}: its configuration file is not the record's`, say);

}

/**
 * **A Harmony Touch, against its record**: its unit by its identity file, its power source, then `getconfighash` and
 * the provisioning read over the request rail, each compared with the record.
 */
async function checkTouch(
  transport: Transport,
  record: AdoptionRecord,
  say: (line: string) => void,
): Promise<RecordHeld> {

  const sysinfo = parseSysInfo(new TextDecoder('ascii').decode(await readFile(transport, '/sys/sysinfo')));
  const identity = touchUnitIdentity(sysinfo);

  if (unitIdentityText(identity) !== record.unit) return answered('not-the-unit', WORDS.notTheUnit, say);

  say('the unit is the record\'s');

  // Read through the read only route and closed again before the session opens, as a sync reads it first.
  const source = await readTouchPowerSource(transport);
  const unpowered = touchPowerRefusal(source);

  if (unpowered !== undefined) throw new ReadError(unpowered);

  const session = await openTouchRequestSession(transport, {
    permittedUnit: unitIdentityFromText(record.unit),
    log: say,
  });

  // The tags of the four documents the remote reports, against the record's, joined in their order.
  const hashed = (await session.request(CONFIG_HASH)).text;
  const status = statusOf(hashed);

  if (status === '202') {
    throw new ReadError('a sync or a hand over is running on the remote, so what it holds cannot be told now');
  }

  const hash = status === '200' ? hashOf(hashed) : undefined;

  if (hash === undefined) throw new ReadError(`the remote answered getconfighash with status ${status ?? 'none'} and no tags`);

  const documents = documentsOf(heldBy(record));
  const tags = HASHED.map((key) => documents.find((one) => one.key === key)?.etag);
  const untagged = HASHED.filter((_, k) => tags[k] === undefined);

  if (untagged.length > 0) {
    throw new ReadError(`the adoption record holds no tag of ${untagged.join(', ')}, so the tags the remote reports `
      + 'cannot be compared with it');
  }

  // The remote joins its tags with their quotes taken out, `reference/architectures/harmony-touch/api/proxy.md`, so the
  // record's are joined the same way: a tag of ours carries none, and one a remote gave may.
  if (tags.map((tag) => tag!.replace(/"/g, '')).join('') !== hash) {
    return answered('differs', `${WORDS.differs}: the tags it reports for its activities, devices, protocols and `
      + 'context are not the record\'s', say);
  }

  say('the tags it reports for its activities, devices, protocols and context are the record\'s');

  // The account and the remote it is provisioned on, against the ones the record's addresses name.
  const provisioning = (await session.request(PROVISIONING)).text;

  if (statusOf(provisioning) !== '200') {
    throw new ReadError(`the remote answered the provisioning read with status ${statusOf(provisioning) ?? 'none'}`);
  }

  const info = resultOf(provisioning);

  for (const one of documents) {

    const numbers = numbersOf(one.uri);
    const otherAccount = numbers.account !== undefined && numbers.account !== String(info?.['accountId']);
    const otherRemote = numbers.remote !== undefined && numbers.remote !== String(info?.['activeRemoteId']);

    if (otherAccount || otherRemote) {
      return answered('differs', `${WORDS.differs}: it is provisioned on another ${otherAccount ? 'account' : 'remote'} `
        + 'than its record names', say);
    }
  }

  return answered('holds', WORDS.holds, say);

}

/**
 * A pretend remote, read the way a remote of its model on the cable is read: its model first, from the skin it reports,
 * so a pretend of another way is never handed to a reader that refuses it; then the same check as on the cable, over
 * the pretend's own readers; and `PretendOptions.differs` turning a `holds` into `differs`, as a sync to it stops.
 */
async function checkPretend(
  remote: PretendRemote,
  record: AdoptionRecord,
  say: (line: string) => void,
): Promise<RecordHeld> {

  const facts = pretendRecordFacts(remote);
  const way = wayOfName(record.model);

  if (modelNameOfSkin(facts.skin) !== record.model) {
    return answered('not-the-unit', `${WORDS.notTheUnit}: it is a ${remote.model.name}, and the record is of a `
      + `${record.model}`, say);
  }

  const answer = await checkPretendBy(way, remote, record, facts.identity, say);

  if (answer.answer === 'holds' && facts.differs) return answered('differs', WORDS.differs, say);

  return answer;

}

/** The check of a pretend remote of the record's model, by the way that model is written, `wayOfName`. */
async function checkPretendBy(
  way: SyncWay | undefined,
  remote: PretendRemote,
  record: AdoptionRecord,
  identity: Uint8Array,
  say: (line: string) => void,
): Promise<RecordHeld> {

  if (way === 'flash') return checkFlash(pretendReader(remote).reader, record, say);

  if (way === 'file') return checkFile(pretendFileReader(remote), record, say);

  // A Touch: its unit, then a read back its adoption left queued, then the tags of what it holds.
  if (unitIdentityText(identity) !== record.unit) return answered('not-the-unit', WORDS.notTheUnit, say);

  say('the unit is the record\'s');

  if (record.readBackQueued !== undefined) return answered('unfinished', touchQueued(record.readBackQueued.key), say);

  if (pretendTouchDiffersFrom(remote, record)) {
    return answered('differs', `${WORDS.differs}: the tags of the documents it holds are not the record's`, say);
  }

  say('the tags of the documents it holds are the record\'s');

  return answered('holds', WORDS.holds, say);

}

/** What a Touch's record with a read back still queued answers, `AdoptionRecord.readBackQueued`. */
const touchQueued = (key: string): string => `the read back of ${key} its adoption began is still queued on the `
  + 'remote; the adoption is taken up first';

/**
 * **Whether the remote holds what its adoption record says**, read only: the remote on the cable opened, read and
 * closed, or a pretend one asked, and the answer, `RecordHeld`, with a sentence a screen can show. The header says what
 * is read per model. The record is read back first, `readAdoptionRecord`.
 *
 * Throws, as a read throws: `AdoptionError` for a damaged record; `ReadError` for a read that fails, a remote found
 * that is not of the way the record's model is read, a Harmony Touch on a power source but `usb`, or one that is
 * running a sync; and `RailError` for a Harmony Touch where the switches its request rail needs are not set.
 *
 * @privateRemarks
 * Decision 47 as amended on 4 December 2026.
 */
export async function holdsWhatItsRecordSays(
  remote: CheckableRemote,
  given: AdoptionRecord,
  options: RecordCheckOptions = {},
): Promise<RecordHeld> {

  const say = options.journal ?? ((): void => undefined);
  const record = readAdoptionRecord(given);
  const way = wayOfName(record.model);

  if (remote.kind === 'pretend') return await checkPretend(remote, record, say);

  const { found } = remote;
  const selector = { productId: found.productId, ...(found.path === undefined ? {} : { path: found.path }) };
  const fileBased = isFileBasedRemote(found.vendorId, found.productId);

  if (fileBased !== (way !== 'flash')) {
    throw new ReadError(`the adoption record is of a ${record.model}, and the remote found is ${fileBased ? '' : 'not '}`
      + 'one of the file based family');
  }

  if (way === 'flash') {

    const reader = await (remote.openFlash ?? (async () => new HarmonyRemote(await openHarmony(selector))))();

    try {
      return await checkFlash(reader, record, say);
    } finally {
      await reader.close();
    }
  }

  // The Touch's request rail needs its two switches, asked before anything is opened, as its sync asks them; and a read
  // back its adoption left queued is the adoption's to take up, said without opening anything.
  if (way === 'documents') {

    assertTouchSyncAllowed();

    if (record.readBackQueued !== undefined) return answered('unfinished', touchQueued(record.readBackQueued.key), say);
  }

  const transport = await (remote.openFile ?? (() => openFileBasedRemote(selector)))();

  try {
    if (way === 'documents') return await checkTouch(transport, record, say);
    return await checkFile((path) => readFile(transport, path), record, say);
  } finally {
    await transport.close();
  }

}
