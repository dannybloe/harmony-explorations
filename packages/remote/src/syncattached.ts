/**
 * A sync to a remote on the cable, a part of the sync, `sync.ts`: one path per way the model is written, each handing
 * what was built to the model's write path and nothing else, `writeConfiguration`, `writeFileFamilyConfiguration` and
 * `answerTouchSync`, with the keeper's records of the unit, and turning what that path reports into events through the
 * shared stages, `syncstages.ts`. Every rail is the write path's and asserted where it always was.
 */
import {
  chooseByModel,
} from '@freeharmony-sdk/config/node';
import {
  HarmonyRemote,
  RailError,
  openFileBasedRemote,
  openHarmony,
  readTouchPowerSource,
  skinId,
  unitIdentityFromText,
  type Transport,
} from '@freeharmony-sdk/usb';
import {
  assertFileWriteSwitchedOn,
} from '@freeharmony-sdk/usb/rails';
import {
  FILE_FAMILY_UNITS,
  FileWriteStopped,
  RecordNotHeld,
  writeFileFamilyConfiguration,
  type FileWriteStep,
} from '@freeharmony-sdk/usb/write';
import {
  adoptFileBasedRemote,
  adoptRemote,
  bytesOfContent,
  documentsOf,
  heldBy,
  recordAfterDocuments,
  recordAfterWrite,
  recordOfUnrecordedWrite,
  recordWithFoundDocuments,
  type AdoptedDocument,
  type AdoptionRecord,
} from './adoption.ts';
import { profileFor } from './read.ts';
import {
  ConfigWriteRefusal,
  ConfigWriteStopped,
  differsFromItsRecord,
  writeConfiguration,
  type BatteryRead,
  type ConfigWriteStep,
  type UnrecordedRead,
  type LiveSettingsRead,
  type SavedDelaysRead,
} from './writeconfig.ts';
import {
  answerAdoptedTouchSync,
  answerTouchSync,
  assertTouchSyncAllowed,
  assertTouchSyncUnit,
  touchFolderRefusal,
  type TouchSet,
  type TouchSyncOutcome,
} from './touchsync.ts';

import type {
  AdoptedDocumentKeeper,
  AdoptedFileKeeper,
  AdoptedKeeper,
  AttachedRemote,
  CompiledKeeper,
  DocumentKeeper,
  FileKeeper,
  SyncOutcome,
  SyncRequest,
  UnrecordedKeeper,
} from './sync.ts';
import {
  batteryReport,
  checkAndBuild,
  deliverDocuments,
  fileWritten,
  intoFile,
  intoFlash,
  liveSettingsReport,
  reporterOf,
  said,
  savedDelaysReport,
  setOf,
  type TouchProgress,
} from './syncstages.ts';
import { writeModelName } from './syncway.ts';
import {
  addressesOfRecord,
  adoptedOrRefused,
  setThroughRecord,
  sourcedByRecord,
} from './syncrecord.ts';

/**
 * A sync to an attached remote whose configuration is written into flash: the document checked and built, and the
 * configuration written by `writeConfiguration`, whose steps become the events through `intoFlash`. The remote is a
 * unit of the libraries' list, by its keeper's label, or a user's own, by its adoption record, `AdoptedKeeper`; the
 * write is the same function and the record's checks are added to it, never put in place of any.
 */
export async function syncAttached(request: SyncRequest, remote: AttachedRemote): Promise<SyncOutcome> {
  const { document, journal } = request;
  const r = reporterOf(request, (line) => journal(`sync: ${line}`), journal);
  const reported = remote.found.release === undefined ? undefined : skinId(remote.found.release);

  // A user's own remote's record judged, the model on the cable identified by the skin it reports without being
  // opened, and a keeper of another way refused, `adoptedOrRefused`. Which unit it is, is read off the remote by the
  // write, after every check that needs no remote has passed.
  const judged = adoptedOrRefused(r, document, 'flash', {
    reported,
    keeper: remote.keeper,
  });
  if ('outcome' in judged) return judged.outcome;
  const { adoption } = judged;
  // The keeper has to hold what a flash write needs, and one of another way was refused just now; the cast carries
  // that out of `adoptedOrRefused`, which the compiler cannot.
  const keeper = remote.keeper as CompiledKeeper | AdoptedKeeper | UnrecordedKeeper;

  // The configuration states the number the remote reports, or its record's where the enumeration gave
  // none; the document's where neither is known.
  const stated = reported ?? adoption?.skin;
  // The moment it is built at: the record's where it states one, the moment of a write through it that began and is
  // not whole, so this build is the bytes that write was sending; the one given otherwise.
  const builtAt = adoption?.builtAt ?? request.sources.builtAt;
  if (builtAt !== request.sources.builtAt) {
    r.say(`a write through this record began and is not whole, so this is built at its moment, ${builtAt}, and not at ${request.sources.builtAt}`);
  }
  const atMoment: SyncRequest = { ...request, sources: { ...request.sources, builtAt } };
  const made = checkAndBuild(r, atMoment, stated === undefined ? {} : { skin: stated });
  if ('outcome' in made) return made.outcome;
  const { built } = made;
  if (built.kind !== 'configuration') return r.refused(`the ${document.model.name} is given documents, which this path does not write`);
  r.say(`built a configuration of ${built.bytes.length} bytes for skin ${built.skin}, stamped ${builtAt}`);
  // The record from the moment a committed write is about to begin: the one judged, stating this build's moment.
  const begun = adoption === undefined ? undefined : { ...adoption, builtAt };

  // What the remote is given is kept first, before a committed write opens anything, and after the last moment a stop
  // asked during the build is honoured, so a stopped sync keeps nothing. A keep that throws ends the sync `failed` in
  // `build`, whose result it was keeping, with the remote as it was and nothing opened, in the keeper's own words, as a
  // Harmony Touch's keeper that fails does, `deliverDocuments`.
  if (r.asked()) return r.stopped('the remote was opened');
  if (request.commit) {
    try {
      if (keeper.kind === 'adopted') keeper.keep(built.bytes, begun!);
      else keeper.keep(built.bytes);
    } catch (error) {
      return r.end({ result: 'failed', remote: 'as-before', phase: 'build', message: said(error) });
    }
  }

  const open = keeper.open ?? (async () => ({
    remote: new HarmonyRemote(await openHarmony({
      productId: remote.found.productId, ...(remote.found.path === undefined ? {} : { path: remote.found.path }),
    })),
    productId: remote.found.productId,
  }));
  const common = {
    config: { name: `the configuration built for ${document.model.name}`, bytes: built.bytes },
    // The build stamped it, `BuildSources.builtAt`, and the same document built again at the same moment is the
    // same bytes, so a run after a stop writes what this one was writing.
    stamp: { kind: 'as-is' },
    commit: request.commit,
    invalidate: true,
    restart: true,
    open,
    // Never called, since nothing is stamped here; what is written was kept above.
    saveStamped: (bytes: Uint8Array): void => {
      if (keeper.kind === 'adopted') keeper.keep(bytes, begun!);
      else keeper.keep(bytes);
    },
    say: journal,
    ...(request.stop === undefined ? {} : { stop: request.stop }),
    onSavedDelays: (read: SavedDelaysRead): void => {
      r.savedDelays(savedDelaysReport(read, built.bytes, document, request.formerIdentifiers));
    },
    onBattery: (read: BatteryRead): void => {
      r.battery(batteryReport(read, built.bytes));
    },
    onLiveSettings: (read: LiveSettingsRead): void => {
      r.liveSettings(liveSettingsReport(read, built.bytes, document));
    },
  } as const;

  if (keeper.kind === 'compiled') {
    return intoFlash(r, request, async (onStep) => writeConfiguration({
      ...common,
      region: keeper.region,
      units: keeper.units,
      records: keeper.records,
      onStep,
    }));
  }

  // **With no record**: a remote of the document's model, written after the write's check of its model and its
  // firmware, every block of the new configuration written as Logitech's software writes it, `UnrecordedConfigWrite`.
  // Where the keeper asks for a record, the whole region is read first, and once the new configuration is whole the outcome states what the remote holds.
  if (keeper.kind === 'unrecorded') {

    let read: UnrecordedRead | undefined;

    const recordAfter = (): void => {

      if (read === undefined || !read.whole) return;

      const after = Uint8Array.from(read.region);
      after.set(built.bytes, 0);

      r.record(recordOfUnrecordedWrite(read, after));

    };

    return intoFlash(r, request, async (onStep) => writeConfiguration({
      ...common,
      unrecorded: {
        model: writeModelName(document.model),
        ...(keeper.record === true ? { wholeRegion: true } : {}),
      },
      keepRead: (got) => {
        read = got;
      },
      onStep,
    }), recordAfter);

  }

  // Through the record: what it says the remote holds is what the write compares the remote with, and once the new
  // configuration is whole on the remote, the record returned states it, over what it held. The keeper is an adopted
  // one here, and a refusal of its record has returned above, so the record was judged.
  if (adoption === undefined) return r.refused('the adoption record was not judged, so nothing was opened');
  // The record the write goes through: the one judged, or, once a sync asked to force found the remote differing from
  // it, the record of what the remote held then, `freshBackup`.
  let record = adoption;
  // A region, since the judgement refused a record holding anything else for this path.
  const held = bytesOfContent(heldBy(record));
  // The record holds the whole region a write may reach, so a configuration longer than it is one no write takes; it
  // is refused here in words, before anything is opened, rather than failing on the copy below.
  if (built.bytes.length > held.length) {
    return r.refused(`the new configuration is ${built.bytes.length} bytes, and the region a ${record.model} is written `
      + `into holds ${held.length}, so no write takes it`);
  }

  // With no backup nothing is compared, so no remote is found to differ and there is nothing to force.
  const noBackup = request.noBackup === true;
  const force = request.force === true && !noBackup;
  // What the remote holds once the write is whole: the new configuration over what it held, the record's copy, or, where
  // the write read the blocks it lands in off the remote in place of the copy, that copy with those blocks as the remote
  // held them, `onDiffering`. The record keeps its backup unless a sync asked to force took a fresh one.
  let after = new Uint8Array(0);
  const onDiffering = (region: Uint8Array): void => {
    after = Uint8Array.from(region);
    after.set(built.bytes, 0);
  };

  /** One write through `through`, its copy of what the remote holds the compare base and what the write lands on. */
  const writeThrough = (through: AdoptionRecord, onStep: (step: ConfigWriteStep) => void) => {

    const copy = bytesOfContent(heldBy(through));

    after = Uint8Array.from(copy);
    after.set(built.bytes, 0);

    return writeConfiguration({
      ...common,
      region: { name: ADOPTED_REGION, bytes: copy },
      adopted: {
        model: through.model,
        identity: unitIdentityFromText(through.unit),
        firmware: through.firmware,
        ...(through.builtAt === undefined ? {} : { unfinished: true }),
      },
      checks: noBackup ? 'none' : request.checks ?? 'fast',
      // Asked to force, the write stops at a remote that differs, so a fresh backup can be read and the write tried
      // again through it; `write` would go on with no backup, which is not what was asked.
      whenTheRemoteDiffers: force ? 'stop' : request.whenTheRemoteDiffers ?? 'stop',
      onDiffering,
      onStep,
    });

  };

  return intoFlash(r, request, async (onStep) => {

    try {
      return await writeThrough(record, onStep);
    } catch (error) {
      // Only a remote that differs from its record is forced: another unit, another build or a rail refuses as ever.
      if (!force || !differsFromItsRecord(error)) throw error;
      r.say(`asked to force a remote that differs from its record: ${said(error)}`);
    }

    // Nothing was erased, so a stop asked meanwhile is still honoured before the backup is read.
    if (r.asked()) throw new ConfigWriteStopped('stopped before the fresh backup was read, with nothing written');

    record = await freshBackup(open, record, onStep, r.say);

    // A commit keeps the record with the fresh backup before anything is written, as it kept the one before, since
    // that backup is the only copy of what the remote held; a dry run keeps nothing and returns the record it was given.
    if (request.commit && keeper.kind === 'adopted') {
      keeper.keep(built.bytes, { ...record, builtAt });
      r.record(record);
    }

    return writeThrough(record, onStep);

  }, () => r.record(recordAfterWrite(record, after)), () => r.record({ ...record, builtAt }));
}

/**
 * **A fresh backup of a remote a sync was asked to force**, `SyncRequest.force`: what the remote holds now read as an
 * adoption reads it, `adoptRemote`, the whole region twice with the unit's identity before and after, refused unless
 * the two agree, and then held to the record it replaces, the same unit and the same model. Its progress is reported as
 * the compare's, since it stands where the compare stood and a person sees the same phase.
 */
async function freshBackup(
  open: () => Promise<{ readonly remote: HarmonyRemote; readonly productId: number }>,
  record: AdoptionRecord,
  onStep: (step: ConfigWriteStep) => void,
  say: (line: string) => void,
): Promise<AdoptionRecord> {

  say('what the remote holds now is read twice, as an adoption reads it, to be the record\'s backup in place of the one '
    + 'it held');

  const { remote, productId } = await open();

  // The two reads each report from nothing to their whole, so one count runs over both.
  let pass = 0;
  let last = 0;

  try {

    const fresh = await adoptRemote(remote, profileFor(productId), {
      onProgress: (progress) => {

        if (progress.done < last) pass += 1;
        last = progress.done;

        onStep({
          step: 'comparing',
          done: pass * progress.total + progress.done,
          total: 2 * progress.total,
        });

      },
      onRetry: (retry) => {
        say(`read of 0x${retry.at.toString(16)} asked for again (attempt ${retry.attempt}): ${said(retry.error)}`);
      },
    });

    // The write identified the unit before it found the remote differing, so these hold by then; asked again because
    // a backup of another unit, or of another model, under this record would be the one thing worse than none.
    if (fresh.unit !== record.unit || fresh.model !== record.model) {
      throw new ConfigWriteRefusal(`the remote read for a fresh backup is a ${fresh.model} that is not the record's unit, `
        + 'so its read is not taken, and nothing was written');
    }

    say(`the two reads are identical, on firmware ${fresh.firmware}: from here the record's backup is what the remote `
      + 'holds now');

    return fresh;

  } finally {

    try {
      await remote.close();
    } catch (error) {
      say(`(the remote did not close cleanly after the backup read: ${said(error)})`);
    }

  }

}

/**
 * A sync to an attached Harmony 300 or 350, a remote that keeps its configuration as a file: the document checked and
 * built, and the file put on the remote by `writeFileFamilyConfiguration`, whose steps become the events through
 * `intoFile`. The remote is a unit of the libraries' list, by its keeper's label, `FileKeeper`, or a user's own, by its
 * adoption record, `AdoptedFileKeeper`; the write is the same function and the record's checks are added to it, never
 * put in place of any.
 *
 * **The order**, each refusal before anything is opened ending `refused` with the remote as it was: the record judged,
 * where there is one; the model the remote enumerates as against the document's, `identify`; the keeper's kind; the
 * printing the document is for against the unit's, the library's list giving a unit's and the record a user's own;
 * the document's check and its build. A dry run then opens the remote and does every read and judgement a commit does,
 * sending nothing that changes it. **A commit asks the file write's two switches first**, `assertFileWriteSwitchedOn`,
 * before it keeps the configuration or opens the remote, as the Touch's sync asks its own; the write asks them again
 * where it always did. **A stop is honoured up to the open for writing and not after it**, which erases the whole file
 * before the remote answers it.
 */
export async function syncAttachedFile(request: SyncRequest, remote: AttachedRemote): Promise<SyncOutcome> {

  const { document, journal } = request;
  const r = reporterOf(request, (line) => journal(`sync: ${line}`), journal);
  const reported = remote.found.release === undefined ? undefined : skinId(remote.found.release);

  // A user's own remote's record judged, the model on the cable identified as far as its enumeration says, and a
  // keeper of another way refused, `adoptedOrRefused`; which unit and which printing it is, is read off the remote's
  // identity file by the write, after every check that needs no remote has passed.
  const judged = adoptedOrRefused(r, document, 'file', {
    reported,
    keeper: remote.keeper,
  });
  if ('outcome' in judged) return judged.outcome;
  const { adoption } = judged;
  // A keeper of another way was refused just now; the cast carries that out of `adoptedOrRefused`.
  const keeper = remote.keeper as FileKeeper | AdoptedFileKeeper;

  // The printing the document is for, against the unit's: the enumeration cannot tell a Harmony 300's two apart, and
  // the write compares the unit's with what the remote's identity file states, so the document is held to the unit
  // here. A label outside the library's list is the write's to refuse, before it opens anything.
  if (keeper.kind === 'file' && Object.hasOwn(FILE_FAMILY_UNITS, keeper.unit.label)) {
    const unit = FILE_FAMILY_UNITS[keeper.unit.label]!;
    const skin = chooseByModel(document.model).skin;
    if (skin !== unit.skin) {
      return r.refused(`the document is for a ${document.model.name}, skin ${skin}, and the unit ${keeper.unit.label} is a `
        + `${unit.model} of skin ${unit.skin}`);
    }
  }

  const made = checkAndBuild(r, request);
  if ('outcome' in made) return made.outcome;
  const { built } = made;
  if (built.kind !== 'configuration') return r.refused(`the ${document.model.name} is given documents, which this path does not write`);
  r.say(`built a configuration of ${built.bytes.length} bytes for skin ${built.skin}, stamped ${request.sources.builtAt}`);

  // The switches, then what the remote is given kept, both before a committed write opens anything and after the last
  // moment a stop asked during the build is honoured, so a stopped sync keeps nothing. A refusal of the switches is
  // the rail's own, which names them, so the outcome words it `SWITCHED_OFF`; a keep that throws ends the sync
  // `failed` in `build`, as the flash path's does.
  if (r.asked()) return r.stopped('the remote was opened');
  if (request.commit) {
    try {
      assertFileWriteSwitchedOn();
    } catch (error) {
      return r.refusedBy(error);
    }
    try {
      keeper.keep(built.bytes);
    } catch (error) {
      return r.end({ result: 'failed', remote: 'as-before', phase: 'build', message: said(error) });
    }
  }

  const open = keeper.open ?? (() => openFileBasedRemote({
    productId: remote.found.productId, ...(remote.found.path === undefined ? {} : { path: remote.found.path }),
  }));
  const common = {
    container: { name: `the configuration built for ${document.model.name}`, bytes: built.bytes },
    commit: request.commit,
    reboot: true,
    open,
    say: journal,
    ...(request.stop === undefined ? {} : { stop: request.stop }),
  } as const;

  if (adoption === undefined) {
    // Narrowed: a keeper of another kind returned above, and an adopted one set `adoption`.
    const listed = keeper as FileKeeper;
    return intoFile(r, async (onStep) => fileWritten(await writeFileFamilyConfiguration({
      ...common,
      unit: listed.unit,
      permittedUnit: listed.permittedUnit,
      backup: listed.backup,
      onStep,
    })));
  }

  // Through the record: what it says the remote holds is what the write compares the remote's file with, and once the
  // new configuration has read back whole, the record returned states it. Asked to force, a remote that differs is
  // read afresh and that read is the record from then on; with no backup its file is not read at all.
  let record = adoption;
  const noBackup = request.noBackup === true;
  const force = request.force === true && !noBackup;

  /** One write through `through`, its copy of the file what the remote's file is compared with. */
  const writeThrough = async (through: AdoptionRecord, onStep: (at: FileWriteStep) => void) => {
    return fileWritten(await writeFileFamilyConfiguration({
      ...common,
      adopted: {
        model: through.model,
        skin: through.skin,
        identity: unitIdentityFromText(through.unit),
        firmware: through.firmware,
      },
      backup: bytesOfContent(heldBy(through)),
      // Asked to force, the write stops at a remote that differs, so a fresh read can be taken and the write tried
      // again through it.
      whenTheRemoteDiffers: force ? 'stop' : request.whenTheRemoteDiffers ?? 'stop',
      ...(noBackup ? { noBackup } : {}),
      onStep,
    }));
  };

  return intoFile(r, async (onStep) => {

    try {
      return await writeThrough(record, onStep);
    } catch (error) {
      // Only a remote holding another whole configuration than the record's is forced; every other refusal stands.
      if (!force || !(error instanceof RecordNotHeld)) throw error;
      r.say(`asked to force a remote that differs from its record: ${said(error)}`);
    }

    // Nothing was opened for writing, so a stop asked meanwhile is still honoured before the file is read again.
    if (r.asked()) throw new FileWriteStopped('stopped before the fresh backup was read, with nothing written');

    record = await freshFileBackup(open, record, r.say);

    // A commit hands the keeper the record with the fresh backup before the open for writing erases the file, since
    // that backup is then the only copy of it; a dry run keeps nothing and returns the record it was given.
    if (request.commit && keeper.kind === 'adopted-file') {
      keeper.keep(built.bytes, record);
      r.record(record);
    }

    return writeThrough(record, onStep);

  }, () => r.record(recordAfterWrite(record, built.bytes)));

}

/**
 * **A fresh backup of a Harmony 300 or 350 a sync was asked to force**, `SyncRequest.force`: its configuration file read
 * as an adoption reads it, `adoptFileBasedRemote`, the identity file, `/sys/guid` and the file twice, refused unless the
 * two agree, and then held to the record it replaces, the same unit and the same model.
 */
async function freshFileBackup(
  open: () => Promise<Transport>,
  record: AdoptionRecord,
  say: (line: string) => void,
): Promise<AdoptionRecord> {

  say('its configuration file is read twice, as an adoption reads it, to be the record\'s backup in place of the one '
    + 'it held');

  const transport = await open();

  try {

    const fresh = await adoptFileBasedRemote(transport);

    // The write judged the unit before it found the file differing; asked again because a backup of another unit
    // under this record would be the one thing worse than none.
    if (fresh.unit !== record.unit || fresh.model !== record.model) {
      throw new RailError(`the remote read for a fresh backup is a ${fresh.model} that is not the record's unit, so its `
        + 'read is not taken, and nothing was written');
    }

    say(`the two reads are identical, on firmware ${fresh.firmware}: from here the record's backup is what the remote `
      + 'holds now');

    return fresh;

  } finally {

    try {
      await transport.close();
    } catch (error) {
      say(`(the remote did not close cleanly after the backup read: ${said(error)})`);
    }

  }

}

/** What a region an adoption record holds is called in a write's account and its refusals. */
const ADOPTED_REGION = 'the adoption record\'s copy of what the remote holds';

/**
 * A sync to an attached Harmony Touch: the document checked and built, the set its documents are delivered as made
 * and passed through the gate, and the set answered by `answerTouchSync`, whose account becomes the events through
 * `deliverDocuments`.
 *
 * **The order**, each refusal before anything is opened ending `refused` with the remote as it was: the model the
 * remote enumerates as, by its skin, against the document's, and the keeper's kind, its unit against the library's
 * list, `identify`; the document's check, `check`; the build, which needs the account, and the set made from it at
 * the keeper's addresses with the gate over it, `build`. **A dry run then reads the remote's power source and
 * ends**: it opens the remote, reads the identity file and `/tde/powerstate` through the read only route, closes it,
 * and refuses on any source but `usb` as a commit would; it sends nothing that acts and needs no flag, which is
 * `bin/touch-sync.ts --document` without `--commit`. A commit then checks the flags, makes the keeper's folder, keeps
 * the set, and hands it to `answerTouchSync`, which opens the remote, reads its power source, compares its serial with
 * the record, refuses on any source but `usb`, reads its provisioning, and only then acts: `hand-over` from its line
 * saying so, `write` from its line saying the sync started.
 *
 * **A stop is honoured up to the moment the remote is opened, and never after.** The first request that acts is the
 * hand over, and between the open and it there are only reads, the power source, the identity file, the gate run
 * again and the provisioning read, at which a stop could in principle still be honoured; but the answerer takes no
 * stop and is not changed here, so once it is called the sync runs to its end.
 */
export async function syncAttachedTouch(request: SyncRequest, remote: AttachedRemote): Promise<SyncOutcome> {
  const { document, journal } = request;
  const r = reporterOf(request, (line) => journal(`sync: ${line}`), journal);

  const reported = remote.found.release === undefined ? undefined : skinId(remote.found.release);

  // **A user's own Touch**: its record judged before anything else, `adoptedOrRefused`, and refused while a read back
  // its adoption began is queued: such a read back would be handed up by the sync's hand over as a change made on the
  // remote, so the adoption is taken up first, `TouchAdoption.takeUp`. Then the model as the remote enumerates it, by
  // the skin in its release word, which a Harmony Touch states as 99 and the Harmony Elite, on the same product id, as
  // 111, the unit being the session's to read once the remote is opened; and a keeper of another way refused.
  const judged = adoptedOrRefused(r, document, 'documents', {
    reported,
    keeper: remote.keeper,
    refusesRecord: (record) => {
      const queued = record.readBackQueued;
      if (queued === undefined) return undefined;
      return `the adoption record says the read back of ${queued.key} stopped after its put, which is still `
        + 'queued on the remote, and a sync would hand it up as a change made on the remote: the adoption is taken up '
        + 'first, adoptTouch with takeUp';
    },
  });
  if ('outcome' in judged) return judged.outcome;
  // A keeper of another way was refused just now; the cast carries that out of `adoptedOrRefused`.
  const keeper = remote.keeper as DocumentKeeper | AdoptedDocumentKeeper;
  // Its documents give the addresses the set is answered at and the tags the remote has to report: documents, since
  // the judgement refused a record holding anything else for this way, and read back already.
  const adopted: { readonly record: AdoptionRecord; readonly documents: readonly AdoptedDocument[] } | undefined =
    judged.adoption === undefined ? undefined : {
      record: judged.adoption,
      documents: documentsOf(heldBy(judged.adoption)),
    };
  // The library's list of units, asked now so a dry run is refused for a unit a commit would be; the same check and
  // words `answerTouchSync` asks again before it opens anything. A user's own Touch is not on it, and is the record's.
  if (keeper.kind === 'document') {
    try {
      assertTouchSyncUnit(keeper.label);
    } catch (error) {
      return r.refused(said(error));
    }
  }

  // Where each of the six configuration documents is answered: the keeper's account, or the record's own addresses,
  // the ones the remote asked by when the record was taken. A record missing one is refused here in its own words.
  let addresses: Readonly<Record<string, string>>;
  if (adopted === undefined) {
    // Narrowed: every other kind returned above or set `adopted`.
    addresses = (keeper as DocumentKeeper).addresses;
  } else {
    const fromRecord = addressesOfRecord(adopted.documents);
    if (typeof fromRecord === 'string') return r.refused(fromRecord);
    addresses = fromRecord;
  }

  // Through a record and with no account given, the build takes the one the record's documents state.
  let sourced = request;
  let lineUp: AdoptedDocument | undefined;
  if (adopted !== undefined) {
    const stated = sourcedByRecord(request, adopted);
    if (typeof stated === 'string') return r.refused(stated);
    sourced = stated.request;
    lineUp = stated.lineUp;
  }

  const made = checkAndBuild(r, sourced);
  if ('outcome' in made) return made.outcome;
  const { built } = made;
  if (built.kind !== 'documents') return r.refused(`the ${document.model.name} is given a configuration, which this path does not answer`);
  // The set the documents are delivered as, at the keeper's addresses, through the answerer's gate; and, where the
  // caller asks for it, the favourites documents the adoption read back put into it, so they are answered 200.
  const delivered = setOf(r, built, addresses);
  if (!('answers' in delivered)) return delivered;
  let set: TouchSet = delivered;
  if (adopted !== undefined) {
    const restore = keeper.kind === 'adopted-document' && keeper.restoreFavourites === true;
    const given = setThroughRecord(r, set, built, { record: adopted.record, lineUp, restore });
    if (!('answers' in given)) return given;
    set = given;
  }

  /** Open the Touch: the keeper's way, a test's stand in, or the one found, through the file protocol's guard. */
  const openTouch = keeper.open ?? (() => openFileBasedRemote({
    productId: remote.found.productId, ...(remote.found.path === undefined ? {} : { path: remote.found.path }),
  }));
  let folder = '';

  /** The answered sync: through the library's list for a unit of it, through the record for a user's own. */
  const answer = (report: (line: string) => void, progress: TouchProgress): Promise<TouchSyncOutcome> => {
    const common = {
      mode: { kind: 'set', set } as const,
      folder,
      open: openTouch,
      log: journal,
      report,
      onProgress: progress,
    };
    if (adopted === undefined) {
      const listed = keeper as DocumentKeeper;
      return answerTouchSync({ ...common, label: listed.label, permittedUnit: listed.permittedUnit });
    }
    // What the record says the remote holds is compared unless the request asked to write a remote that differs all
    // the same, `SyncRequest.whenTheRemoteDiffers`, or to force it, `SyncRequest.force`, when what it hands up is
    // answered by the set as well; with force what the remote held is taken as the record's backup once the run
    // finished, `recordWithFoundDocuments`. The unit is the record's either way. No backup is read here before the
    // remote is acted on, so `SyncRequest.noBackup` has nothing to skip.
    const compared = request.whenTheRemoteDiffers === 'write' || request.force === true
      ? { overwriteHandedUp: true }
      : { holding: new Map(adopted.documents.map((d) => [d.key, d.etag])) };
    return answerAdoptedTouchSync({
      ...common,
      permittedUnit: unitIdentityFromText(adopted.record.unit),
      ...compared,
    });
  };

  return deliverDocuments(r, request, { documents: Object.keys(built.documents).length, pictures: built.pictures.length }, {
    powerSource: async () => {
      const transport = await openTouch();
      try {
        return await readTouchPowerSource(transport);
      } finally {
        await transport.close();
      }
    },
    beforeCommit: () => {
      // The flags, before a folder is made or the set kept: `answerTouchSync` asks the same again before it opens
      // anything, so this moves no rail; asking here leaves nothing behind for a commit that cannot run, as
      // `bin/touch-sync.ts` asks first for the same reason. Its refusal is thrown on, since it names the switches,
      // which the outcome does not, `refusedBy`.
      assertTouchSyncAllowed();
      folder = keeper.folder();
      const taken = touchFolderRefusal(folder);
      if (taken !== undefined) return taken;
      // What the remote is given is kept first, before anything is opened.
      keeper.keep(set);
      return undefined;
    },
    answer,
    // Through a record, the record from now on states what the sync left the remote holding, the set's documents
    // under the tags it was answered with; the backup stays what it was. A document answered 304 crossed no cable in
    // this run, so its body is the one the record already held under that same tag, where it held one.
    ...(adopted === undefined ? {} : {
      finished: (outcome: TouchSyncOutcome) => {
        if (outcome.held === undefined) return;
        // Asked to force, the record from here on holds what the remote held when the sync down began as its backup,
        // where that differed from what it said.
        const base = request.force === true ? recordWithFoundDocuments(adopted.record, outcome.found ?? []) : adopted.record;
        if (base !== adopted.record) r.say('the remote differed from its record, and as asked to force it, what it held is the record\'s backup from here on');
        const before = new Map(documentsOf(heldBy(base)).map((d) => [d.key, d]));
        const documents = outcome.held.map((d) => {
          const was = before.get(d.key);
          const kept = d.resource === undefined && was?.resource !== undefined && was.etag === d.etag;
          return kept ? { ...d, resource: was.resource } : d;
        });
        r.record(recordAfterDocuments(base, documents));
      },
    }),
  });
}
