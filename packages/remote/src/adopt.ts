/**
 * `@freeharmony-sdk/remote/adopt`: adopting a user's own remote, its identity and its whole configuration region read
 * twice into a record the application keeps, a stored record read back, and whether a remote still holds what its
 * record says; and the step before all of it, what is attached and the model each remote is, `listAttached` and
 * `remoteModel`, which open nothing.
 *
 * **Reads only**, so it is not a write subpath; a sync through the record is on `./write`, and so is the adoption of
 * a Harmony Touch, `adoptTouch`, whose documents cannot be read and which is adopted by a sync. **Off the main entry**,
 * because adopting reads the transport's identity and file commands and hashes what it reads, and the main entry is
 * the read an application can load without them.
 *
 * **Explicit names**, held by `test/package/surface.test.ts`, as the main entry's are: the module behind them,
 * `adoption.ts`, also holds what the sync shares with it, which is no application's business.
 */

// What is attached and the model each remote is, asked before anything is opened: every remote on the cable with its
// model, skin, firmware and opener, enumerating only; and the model of a skin or a document, the one `recipe.create`
// takes among it, with whether it is adopted and written through a record.
export { listAttached, remoteModel } from './attached.ts';
export type { ListedRemote, RemoteModel, RemoteOpener } from './attached.ts';

// Adopting a remote: one whose configuration is read out of flash, or one of the file based family.
export { ADOPTABLE_MODELS, adoptFileBasedRemote, adoptRemote } from './adoption.ts';
export type { AdoptionReader } from './adoption.ts';

// What the backup an adoption takes of a model does not hold, asked before adopting, with no remote opened.
export { leftOutOfBackup } from './adoption.ts';
export type { LeftOutOfBackup } from './adoption.ts';

// The record an application keeps, and reading a stored one back.
export { ADOPTION_RECORD_KIND, ADOPTION_RECORD_VERSION, readAdoptionRecord } from './adoption.ts';
export type { AdoptedContent, AdoptedDocument, AdoptedPicture, AdoptionRecord } from './adoption.ts';

// Why a remote is not adopted, as data.
export { AdoptionError } from './adoption.ts';
export type { AdoptionReason } from './adoption.ts';

// Whether the remote on the cable is still the record's unit and holds what the record says, read only: what tells an
// application whether a new backup, an adoption again, is worth making before a sync, which takes none of its own
// unless asked to force one.
export { holdsWhatItsRecordSays } from './recordheld.ts';
export type {
  AttachedToCheck,
  CheckableRemote,
  RecordCheckOptions,
  RecordHeld,
  RecordHeldAnswer,
} from './recordheld.ts';
