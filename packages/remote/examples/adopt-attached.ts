// Adopting the remote on the cable: asked first whether it can be adopted and
// written, then read whole twice into a record the application keeps as JSON,
// and that record handed to a sync. A module and not a program, since running
// it would claim a remote: the examples' test calls `adoptAttached` with a
// pretend remote in place of `openToAdopt`.
import {
  profileFor,
  type RemoteProfile,
} from '@freeharmony-sdk/remote';
import {
  adoptRemote,
  readAdoptionRecord,
  type AdoptionReader,
  type AdoptionRecord,
} from '@freeharmony-sdk/remote/adopt';
import {
  adoptionAnswer,
  type AttachedRemote,
} from '@freeharmony-sdk/remote/write';
import {
  HarmonyRemote,
  listHarmony,
  openHarmony,
  skinId,
  type FoundRemote,
} from '@freeharmony-sdk/usb';

/**
 * What an adoption needs of a remote: something to read through that also
 * reads the remote's identity block, the profile of its model, and a way to
 * let go.
 */
export interface OpenedToAdopt {
  readonly reader: AdoptionReader;
  readonly profile: RemoteProfile;
  readonly close: () => Promise<void>;
}

/**
 * The one Harmony on the cable, asked about before it is opened. The skin it
 * enumerates with names its model, and `adoptionAnswer` says whether the
 * libraries adopt and write that model, and if not, why, in a sentence for
 * the person whose remote it is.
 */
export async function findToAdopt(): Promise<FoundRemote> {

  const attached = await listHarmony();

  if (attached.length !== 1) {

    const message = `${attached.length} remotes are attached; attach one, `
      + 'or open the one wanted by its path';

    throw new Error(message);
  }

  const found = attached[0]!;

  // A remote whose enumeration states no release names no skin, and the
  // answer for no skin is that its model is not one the libraries adopt.
  const skin = found.release === undefined ? undefined : skinId(found.release);
  const answer = adoptionAnswer({ skin });

  if (!answer.adopt || !answer.write) {
    throw new Error(answer.message);
  }

  // A Harmony Touch is adopted and written too, and by a sync rather than by
  // the reads this example makes: `examples/adopt-touch.ts`.
  if (answer.model === 'Harmony Touch') {
    throw new Error('a Harmony Touch is adopted by a sync, adoptTouch');
  }

  return found;

}

/**
 * The remote found, opened to read. `HarmonyRemote` reads its configuration
 * and its identity block through a transport that passes reads alone.
 */
export async function openToAdopt(): Promise<OpenedToAdopt> {

  const found = await findToAdopt();
  const profile = profileFor(found.productId);

  const transport = await openHarmony({
    productId: profile.productId,
  });

  const remote = new HarmonyRemote(transport, {
    architecture: profile.architecture,
  });

  return {
    reader: remote,
    profile,
    close: () => remote.close(),
  };

}

/**
 * Adopt a remote: its model, which unit it is, and everything its
 * configuration region holds, read twice and refused unless the two reads are
 * identical. The record is plain data, its bytes as base64 with a SHA-256
 * each, so `JSON.stringify` stores it and `readAdoptionRecord` reads it back.
 */
export async function adoptAttached(
  open: () => Promise<OpenedToAdopt> = openToAdopt,
): Promise<string> {

  const {
    reader,
    profile,
    close,
  } = await open();

  try {
    const record = await adoptRemote(reader, profile);
    return JSON.stringify(record);
  } finally {
    await close();
  }

}

/**
 * The remote to hand a sync: the one found, with the record the application
 * kept for it. A sync through it ends with the record to keep from then on,
 * `outcome.record`, which the application stores in place of this one.
 */
export function adoptedRemote(
  found: FoundRemote,
  stored: string,
  keepConfiguration: (configuration: Uint8Array) => void,
): AttachedRemote {

  // Read back through the checks a sync makes itself, so a stored record that
  // was damaged is found here, before a sync is offered.
  const record: AdoptionRecord = readAdoptionRecord(JSON.parse(stored));

  return {
    kind: 'attached',
    found,
    keeper: {
      kind: 'adopted',
      record,
      keep: keepConfiguration,
    },
  };

}
