/**
 * **Adopting a user's own Harmony Touch, by a sync that changes nothing**, decision 47. A Touch's documents cannot
 * be read off it over the cable, so the adoption runs the sync the bench Touch was put back by: every document the
 * remote hands up is written back to it unchanged under a tag of ours, every document it asks for is answered 304
 * against its own tag, and the record is what that sync saw. **It is a write**: the hand over commits what the remote
 * hands up, so it sits behind the Touch's request rail and its switches, and it is on `@freeharmony-sdk/remote/write`
 * beside the other functions that change a remote, never on the read side's `./adopt`.
 *
 * **What the record holds for a Touch**, `AdoptedContent` of kind `documents`: each of the configuration documents the
 * sync asked for, its address, the tag the remote holds it under, and its body where the sync had it in hand. **Only
 * a document the remote handed up has a body**: the others are answered 304 and never cross the cable, so the record
 * of a Touch whose screens changed nothing holds tags and addresses and no document. The tags are what a later sync
 * compares, `TouchSyncOptions.holding`; a put back of a document the record holds no body of is not possible.
 *
 * **Which unit**: the identity file's serial, read through the read only route before anything acts, the digest
 * `touchUnitIdentity` gives, and read again by the session, which refuses any other unit. The two reads stand in for
 * the two reads of a configuration the other models take: one sync is run, since a second would answer the same
 * requests against the tags the first left.
 *
 * @privateRemarks
 * Decision 47, requirement R6.
 */
import { harmonyTouch } from '@freeharmony-sdk/config/build';
import {
  parseSysInfo,
  readFile,
  readTouchPowerSource,
  unitIdentityText,
  type Transport,
} from '@freeharmony-sdk/usb';
import { RailError, TOUCH_REQUEST_READ_ON, touchUnitIdentity } from '@freeharmony-sdk/usb/rails';
import { openTouchRequestSession } from '@freeharmony-sdk/usb/touchsession';

import {
  ADOPTION_RECORD_KIND,
  ADOPTION_RECORD_VERSION,
  ADOPTABLE_MODELS,
  AdoptionError,
  adoptableModelOf,
  documentsContent,
  notAdoptedBecause,
  type AdoptionRecord,
} from './adoption.ts';
import {
  assertTouchSyncAllowed,
  syncTouch,
  type TouchSyncOptions,
  type TouchSyncOutcome,
} from './touchsync.ts';

/** What `adoptTouch` takes: how to open the Touch, the folder its sync is kept in, and the sync's own settings. */
export interface TouchAdoption extends Pick<
  TouchSyncOptions,
  'folder' | 'report' | 'pollMs' | 'maxEmptyLists' | 'maxHandOuts'
> {
  /** Open the Touch, `openFileBasedRemote` for one on the cable; called once the switches have passed. */
  open(): Promise<Transport>;
  /** The session's own lines, one per request and the identity read, which do not start with `sync:`. */
  readonly log?: (line: string) => void;
}

/**
 * How an adoption of a Touch ended: the sync's outcome, and the record where the sync finished and asked for every
 * configuration document. A sync that did not finish leaves no record, and its outcome says what it left the remote
 * in, as an answered sync's does; one that finished without asking for all six leaves none either, `reason` saying so,
 * since a record without an address of each says nothing of where a later sync answers it.
 */
export interface TouchAdoptionResult {
  readonly outcome: TouchSyncOutcome;
  readonly record?: AdoptionRecord;
  /** Why a sync that finished left no record. */
  readonly reason?: string;
}

/**
 * **Adopt a user's own Harmony Touch**: the switches asked first, `assertTouchSyncAllowed`; the Touch opened and its
 * identity file read, through the read only route, before anything acts; the model held to the Touch by its skin
 * and architecture, its firmware build to one whose request names are read, and its serial to one that tells it
 * apart; its power source read; a session over the unit just read, which reads the identity file again and refuses
 * any other; and the sync that changes nothing, `syncTouch` with `unchanged`. Resolves with the sync's outcome and,
 * where it finished, the record. The transport is closed whatever happens.
 *
 * Throws before anything that acts was sent: `RailError` for the switches, the session's checks or a power read
 * refused; `AdoptionError` with `model-not-built` for a remote that is not a Harmony Touch, `build-not-read` for a
 * build whose request names nobody has read, and `identity-not-readable` for a serial that tells no unit apart.
 */
export async function adoptTouch(run: TouchAdoption): Promise<TouchAdoptionResult> {

  assertTouchSyncAllowed();

  const { open, log, ...options } = run;
  const transport = await open();

  try {

    // The identity file, read through the read only route: which model, which build and which unit, before anything
    // that acts is sent.
    const sysinfo = parseSysInfo(Buffer.from(await readFile(transport, '/sys/sysinfo')).toString('ascii'));
    const field = (name: string): number => Number.parseInt(sysinfo.get(name) ?? '', 16);
    const stated = field('skin');
    const skin = Number.isNaN(stated) ? undefined : stated;
    const architecture = field('arch');
    const model = skin === undefined ? undefined : adoptableModelOf(skin);

    if (model === undefined || ADOPTABLE_MODELS[model].read !== 'documents'
      || architecture !== ADOPTABLE_MODELS[model].architecture) {
      throw new AdoptionError('model-not-built', notAdoptedBecause(skin));
    }

    const firmware = sysinfo.get('fw_ver') ?? '';

    if (!TOUCH_REQUEST_READ_ON.includes(firmware)) {

      const message = `this ${model} runs firmware ${firmware === '' ? 'it does not state' : firmware}, and a `
        + `${model} is adopted and written on build ${TOUCH_REQUEST_READ_ON.join(' and ')} only, where what each `
        + 'request does was read; adopting it is a sync, so it is not adopted';

      throw new AdoptionError('build-not-read', message);
    }

    let identity: Uint8Array;

    try {
      identity = touchUnitIdentity(sysinfo);
    } catch (error) {
      if (!(error instanceof RailError)) throw error;
      throw new AdoptionError('identity-not-readable', `${error.message}, and it is not adopted`);
    }

    // The power source, a read, and then the session over the unit just read: it reads the identity file again and
    // refuses any other unit, so a remote swapped between the two reads is refused before anything acts.
    const powerSource = await readTouchPowerSource(transport);

    const session = await openTouchRequestSession(transport, {
      permittedUnit: identity,
      ...(log === undefined ? {} : { log }),
    });

    const outcome = await syncTouch({
      ...options,
      session,
      powerSource,
      mode: { kind: 'unchanged' },
    });

    if (outcome.ending !== 'finished' || outcome.held === undefined) return { outcome };

    // Every one of the six, each with its address: the reference's order has a sync down ask for all six first. A
    // document handed up counts too, asked for or not, since its address, its body and the tag of ours it was
    // committed under are all known from the hand over.
    const asked = new Set(outcome.held.map((d) => d.key));
    const missing = harmonyTouch.CONFIGURATION_DOCUMENTS.filter((d) => !asked.has(d));

    if (missing.length > 0) {
      return {
        outcome,
        reason: `the sync finished without the remote asking for ${missing.join(', ')}, so no record was made`,
      };
    }

    const record: AdoptionRecord = {
      kind: ADOPTION_RECORD_KIND,
      version: ADOPTION_RECORD_VERSION,
      model,
      // Narrowed by the refusal above, which a `skin` of undefined cannot pass.
      skin: skin!,
      architecture,
      firmware,
      unit: unitIdentityText(identity),
      backup: documentsContent(outcome.held),
    };

    return { outcome, record };

  } finally {
    await transport.close();
  }

}
