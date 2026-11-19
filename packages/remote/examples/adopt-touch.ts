// Adopting a Harmony Touch: its documents cannot be read off it, so it is
// adopted by a sync that changes nothing, and the record that sync gives is
// what a later sync goes through. A module and not a program, since running it
// would act on a remote: the examples' test calls both functions without the
// switches and with no remote, and the adoption is refused before it opens one.
import {
  readAdoptionRecord,
  type AdoptionRecord,
} from '@freeharmony-sdk/remote/adopt';
import {
  adoptTouch,
  type AttachedRemote,
  type TouchSet,
} from '@freeharmony-sdk/remote/write';
import {
  openFileBasedRemote,
  type FoundRemote,
  type Transport,
} from '@freeharmony-sdk/usb';

/** The Touch's product id, which the file protocol opens it by. */
const TOUCH = 0xc12b;

/** The Touch on the cable, opened through the file protocol's guard. */
function openTheTouch(): Promise<Transport> {
  return openFileBasedRemote({ productId: TOUCH });
}

/**
 * Adopt the Touch on the cable. **This is a write**: the remote hands up what
 * was changed on its own screens and is given it back unchanged, and every
 * other document is answered as unchanged, so it needs the Touch's switches,
 * `HARMONY_ENABLE_WRITES=1` and `HARMONY_TOUCH_REQUESTS=1`, and refuses
 * without them before anything is opened. `folder` is new or empty: the sync
 * keeps every request and answer in it.
 */
export async function adoptTheTouch(
  folder: string,
  open: () => Promise<Transport> = openTheTouch,
): Promise<string> {

  const adopted = await adoptTouch({ open, folder });

  if (adopted.record === undefined) {

    const ending = `the adoption sync ended ${adopted.outcome.ending}, `
      + (adopted.outcome.reason ?? 'no reason given');

    throw new Error(adopted.reason ?? ending);
  }

  const record = adopted.record;

  // Plain data, as any record: the documents by address and tag, and the
  // body of each the remote handed up, with a SHA-256 over them.
  return JSON.stringify(record);

}

/**
 * The Touch to hand a sync: the one found, with the record the application
 * kept for it. The sync refuses another Touch, by its serial, and a Touch that
 * no longer holds what the record says, by the tags it reports and by
 * anything it hands up, with nothing delivered.
 */
export function adoptedTouch(
  found: FoundRemote,
  stored: string,
  folder: () => string,
  keepSet: (set: TouchSet) => void,
): AttachedRemote {

  // Read back through the checks a sync makes itself, so a stored record that
  // was damaged is found here, before a sync is offered.
  const record: AdoptionRecord = readAdoptionRecord(JSON.parse(stored));

  return {
    kind: 'attached',
    found,
    keeper: {
      kind: 'adopted-document',
      record,
      folder,
      keep: keepSet,
    },
  };

}
