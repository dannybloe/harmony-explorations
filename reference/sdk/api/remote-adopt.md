# `@freeharmony-sdk/remote/adopt`

<!-- introduction -->
Adopting a user's own remote: its identity and its whole configuration read twice into a record the application keeps,
a stored record read back, and whether a remote still holds what its record says; and the step before them, what is
attached and the model each remote is, which opens nothing. It reads only; a sync through the record is on
[`@freeharmony-sdk/remote/write`](remote-write.md).
<!-- /introduction -->

<!-- Generated from the source comments by `make api-reference-write`: change the source, not this page, apart from the introduction above. -->

What is attached and the model each remote is, asked before anything is opened: every remote on the cable with its model, skin, firmware and opener, enumerating only; and the model of a skin or a document, the one `recipe.create` takes among it, with whether it is adopted and written through a record.

### `listAttached`

```ts
async function listAttached(): Promise<ListedRemote[]>
```

**Every Harmony on the cable, without opening any**: per remote its model, its skin, its firmware where its product
string states it, which opener opens it, and whether the SDK adopts and writes it. Over the three lists of the USB
package that name a Harmony, the command protocol's, the file protocol's and the tunnelled family's, in that order;
a remote waiting in its processor's bootloader is not listed, since that enumeration does not say it is a Harmony.

Enumeration only: each list asks the operating system what is attached, and nothing here sends a remote a byte.
Opening one is the caller's next step, with the opener named and the remote's path.

Uses [`ListedRemote`](#listedremote).

### `ListedRemote`

```ts
interface ListedRemote {
  /** What enumeration reports of it, unchanged: the product id and path an opener is given among it. */
  readonly found: FoundRemote;
  /**
   * The opener that opens it, given `{ path: found.path }`: `openHarmony` for the Harmony One, 600, 650, 665, 700 and
   * the older remotes of the command protocol, `openFileBasedRemote` for the Harmony 300, 350 and Touch; undefined for
   * a remote this library does not open, `message` saying why.
   */
  readonly opener: RemoteOpener | undefined;
  /** The skin its descriptor states, `skinId` of its release, or undefined where it states none that reads. */
  readonly skin: number | undefined;
  /**
   * The firmware its product string states, `firmwareStateOfProduct`: the mode it is in, and its version against the
   * newest Logitech names. Undefined where the string states none. A version block read once the remote is open is the
   * reading to prefer for a remote `openHarmony` opens.
   */
  readonly firmware: FirmwareState | undefined;
  /** The model's own name, "Harmony One", where the skin names one; for a Harmony 300 before it is read too. */
  readonly name: string | undefined;
  /**
   * The model, `remoteModel` of its skin, the model a document for it is made for among it, `recipeModel`; undefined
   * where the skin names none the SDK states abilities for, or names the model and not its printing, `message`
   * saying which.
   */
  readonly model: RemoteModel | undefined;
  /**
   * Whether the SDK adopts it and writes it through a record, by the skin it enumerates with, `adoptionAnswer`: there
   * also where `model` is not, for a Harmony 300 adopted before its printing is known.
   */
  readonly adoption: AdoptionAnswer;
  /** Why `opener` or `model` is missing, in a sentence for the person whose remote it is. */
  readonly message?: string;
}
```

One remote on the cable, as [`listAttached`](#listattached) finds it.

Uses [`FoundRemote`](usb.md#foundremote), [`RemoteOpener`](#remoteopener), [`FirmwareState`](usb.md#firmwarestate-type), [`RemoteModel`](#remotemodel-type), [`AdoptionAnswer`](remote-write.md#adoptionanswer-type).

### `RemoteModel` (type)

```ts
interface RemoteModel extends ModelCapabilities {
  readonly adoption: AdoptionAnswer;
}
```

A model as [`remoteModel`](#remotemodel) answers it: what the codec states of it, [`capabilitiesOf`](config.md#capabilitiesof), among it `recipeModel`, the model
`recipe.create` takes, and `silhouette`, the drawing of its face; and `adoption`, whether the SDK adopts it and
writes it through a record, and if not why, asked by the skin of `recipeModel`.

Uses [`ModelCapabilities`](config.md#modelcapabilities), [`AdoptionAnswer`](remote-write.md#adoptionanswer-type).

### `remoteModel`

```ts
function remoteModel(asked: ModelAsked): RemoteModel | undefined
```

**The model a remote is**, by the skin it reported, by a document, by a model's name with or without its skin, or by
its key: the codec's answer, [`capabilitiesOf`](config.md#capabilitiesof), with whether the SDK adopts and writes it through a record. Undefined
where the codec answers nothing, a skin or a name of no model the SDK states abilities for; a name and a skin of two
different models are refused, [`ModelMismatchError`](config.md#modelmismatcherror).

**A skin is taken as the printing it names.** Skin 78 is the Harmony 300's US printing, which nothing builds for,
and is answered undefined; it is also the skin every Harmony 300 enumerates with, whatever its printing, which
[`listAttached`](#listattached) knows and says, since there the skin came off the cable.

Uses [`ModelAsked`](config.md#modelasked), [`RemoteModel`](#remotemodel-type).

### `RemoteOpener`

```ts
type RemoteOpener =
  | 'openHarmony'
  | 'openFileBasedRemote';
```

Which function of `@freeharmony-sdk/usb` opens a remote: the command protocol's or the file protocol's.

## Adopting a remote

One whose configuration is read out of flash, or one of the file based family.

What the backup an adoption takes of a model does not hold, asked before adopting, with no remote opened.

The record an application keeps, and reading a stored one back.

### `ADOPTABLE_MODELS`

```ts
const ADOPTABLE_MODELS = {
  'Harmony One': { read: 'region', architecture: 12, leavesOut: [] },
  'Harmony 600': { read: 'region', architecture: 14, leavesOut: [] },
  'Harmony 650': { read: 'region', architecture: 14, leavesOut: [] },
  'Harmony 665': { read: 'region', architecture: 14, leavesOut: [] },
  'Harmony 700': { read: 'region', architecture: 14, leavesOut: [] },
  'Harmony 300': { read: 'file', architecture: 16, leavesOut: [] },
  'Harmony 350': { read: 'file', architecture: 16, leavesOut: [] },
  'Harmony Touch': { read: 'documents', architecture: 17, leavesOut: ['pictures'] },
} as const satisfies Readonly<Record<string, Adoptable>>
```

**The models a remote can be adopted of**, by the libraries' name, with how its configuration is read and the
architecture every remote of it states. `region` is a configuration read out of flash, [`adoptRemote`](#adoptremote); `file` is
the Harmony 300 and 350's configuration file, [`adoptFileBasedRemote`](#adoptfilebasedremote); `documents` is the Harmony Touch's, whose
documents no read hands back, so it is adopted by a sync that changes nothing and a read back of each document,
[`adoptTouch`](remote-write.md#adopttouch) on `@freeharmony-sdk/remote/write`, since both are writes, and the architecture is the one its firmware
reports.
Which of them a sync writes through the record is the write's own list, [`ADOPTED_WRITE_MODELS`](remote-write.md#adopted_write_models) there, and
[`adoptionAnswer`](remote-write.md#adoptionanswer) there says it of a found remote. `leavesOut` is what the backup an adoption takes does not hold,
by kind, which [`leftOutOfBackup`](#leftoutofbackup) gives with its words.

### `AdoptedContent`

```ts
type AdoptedContent =
  | {
    readonly kind: 'region';
    readonly address: number;
    readonly base64: string;
    readonly sha256: string;
  }
  | {
    readonly kind: 'file';
    readonly path: string;
    readonly base64: string;
    readonly sha256: string;
  }
  | {
    readonly kind: 'documents';
    readonly base64: string;
    readonly sha256: string;
  };
```

Bytes a record holds: where on the remote they are, the bytes as base64, and the SHA-256 of the bytes as hex,
which [`readAdoptionRecord`](#readadoptionrecord) checks so a record damaged in storage is refused before anything compares it with a
remote.

* `region`: the configuration region read out of flash, from `address`, the configuration's base, to the
  writable ceiling.
* `file`: a configuration file, `path`, whole, its end marker included.
* `documents`: a Harmony Touch's configuration documents, [`AdoptedDocument`](#adopteddocument), as JSON: each document's address and
  the tag the remote holds it under, and its body. An adoption gives each of the six a body: what the remote
  handed up in its sync, and every other read back off it after that sync, [`adoptTouch`](remote-write.md#adopttouch). A document whose read back
  did not finish has none, and the tags are then what says what the remote holds of it; a put back of a document
  without a body is not possible.

### `AdoptedDocument`

```ts
interface AdoptedDocument {
  readonly key: string;
  readonly uri: string;
  readonly etag?: string;
  readonly resource?: unknown;
}
```

A Harmony Touch's configuration document as a sync saw it, which a record of kind `documents` holds: its key, one
of the six, its address, the tag the remote holds it under, absent where the remote asked for it with none, and
its body where the sync had it in hand. A favourites document, [`AdoptionRecord.favourites`](#adoptionrecord), is held in the same
shape, its key the kind the read back's rail names it by.

### `AdoptedPicture`

```ts
interface AdoptedPicture {
  readonly uri: string;
  readonly etag?: string;
}
```

**A picture a Harmony Touch's adoption sync asked for**, which a record lists and holds no bytes of: its address,
and the tag the remote asked with, absent where it asked with none. The tag is what the remote holds the picture
under, so it tells an application which picture of an address the remote had when it was adopted.

### `adoptFileBasedRemote`

```ts
async function adoptFileBasedRemote(
  transport: Transport | ((path: string) => Promise<Uint8Array>),
): Promise<AdoptionRecord>
```

**Adopt a remote of the file based family**: a Harmony 300 or 350, through the transport [`openFileBasedRemote`](usb.md#openfilebasedremote)
gives. Reads the identity file, `/sys/guid`, which holds the same identity block the other remotes keep in memory,
and the configuration file twice; returns the record, its backup the file whole with its end marker put back.
**Reads only**, every path on the file protocol's list of paths that may be opened.

Refuses with [`AdoptionError`](#adoptionerror): a remote that states another architecture or a skin of neither model
(`model-not-built`), the Harmony Touch among them, which no read adopts, [`adoptTouch`](remote-write.md#adopttouch); an identity of
filler (`identity-not-readable`); two reads that differ (`reads-differ`). A configuration file that is empty or is
not a whole configuration once its end marker is put back is a [`ReadError`](remote.md#readerror).

**In place of the transport it takes the read a pretend Harmony 300 or 350 gives**, [`pretendFileReader`](remote-write.md#pretendfilereader), so an
application's adoption runs with nothing attached and its record is the one a sync through the pretend remote takes,
[`AdoptedPretendRemote`](remote-write.md#adoptedpretendremote). The read is a function and a transport is not, which is how the two are told apart; either
way the same three files are read by the same steps, so nothing about a remote on the cable changes.

Uses [`Transport`](usb.md#transport), [`AdoptionRecord`](#adoptionrecord).

### `ADOPTION_RECORD_KIND`

```ts
const ADOPTION_RECORD_KIND = 'harmony adoption record'
```

What a stored record says it is, so a file of some other kind is refused by name rather than by a missing field.

### `ADOPTION_RECORD_VERSION`

```ts
const ADOPTION_RECORD_VERSION = 1
```

The version of the record's shape, [`AdoptionRecord.version`](#adoptionrecord). A record of another version is refused.

### `AdoptionReader`

```ts
interface AdoptionReader extends ConfigReader {
  readUnitIdentity(): Promise<Uint8Array>;
}
```

What adoption needs of a remote whose configuration is read out of flash: what a read takes, and the identity
block. [`HarmonyRemote`](usb.md#harmonyremote) is one, and so is the reader a pretend remote gives, [`pretendReader`](remote-write.md#pretendreader).

Uses [`ConfigReader`](remote.md#configreader).

### `AdoptionRecord`

```ts
interface AdoptionRecord {
  /** `ADOPTION_RECORD_KIND`, so a stored file says what it is. */
  readonly kind: typeof ADOPTION_RECORD_KIND;
  /** `ADOPTION_RECORD_VERSION`. */
  readonly version: typeof ADOPTION_RECORD_VERSION;
  /** The model by the libraries' name, one of `ADOPTABLE_MODELS`: "Harmony One". */
  readonly model: string;
  /** The skin the remote reported, which says which printing of the model it is and is held to the model. */
  readonly skin: number;
  /** The architecture the remote reported, the model's. */
  readonly architecture: number;
  /** The firmware build the remote reported when it was adopted, as it reports it: "3.4". */
  readonly firmware: string;
  /**
   * Which unit it is: the part of its identity that tells units apart, as 64 hex characters, the form
   * `unitIdentityText` gives and `unitIdentityFromText` reads. The identity block's two GUIDs on every model adopted.
   */
  readonly unit: string;
  /**
   * What the remote held when it was adopted, read twice and identical. A backup is the adoption's alone, taken again by
   * adopting the remote again, and `holdsWhatItsRecordSays` tells whether that is worth doing; the one sync that
   * replaces it is one into flash asked to force a remote that differs, `SyncRequest.force`, which reads it as an
   * adoption does.
   */
  readonly backup: AdoptedContent;
  /**
   * What the last sync through this record left on the remote, where a sync has written one and it differs from the
   * backup; absent, the remote holds the backup. A sync stops at a remote that holds anything else, unless asked to
   * write it all the same, `SyncRequest.whenTheRemoteDiffers`.
   */
  readonly written?: AdoptedContent;
  /**
   * **The moment the build of a write that has begun and is not whole was made at**, as `BuildSources.builtAt` takes
   * one: stated by a sync just before a committed write into flash opens anything, and gone once a write through the
   * record is whole. While it is here, a sync through the record builds at this moment in place of the one it is
   * given, so the same document builds to the bytes the stopped write was sending and the blocks it left part written
   * are recognised as its own. So a write that stopped is run again from the document and the record alone.
   * Stated for a configuration written into flash only: a Harmony 300 or 350's file is written whole again whatever
   * it holds, and a Harmony Touch's documents take nothing from the moment.
   */
  readonly builtAt?: string;
  /**
   * **A Harmony Touch's read back that stopped after its put**, still queued on the remote: the document, by its key
   * and address. The put stays queued, across a restart too, until a request list hands it over and an answer clears
   * it, and a sync's hand over would hand it up as a change made on the remote; so a sync through the record refuses
   * while this is here, and the adoption is taken up instead, `adoptTouch` with `takeUp`, which reads that document
   * back with the put already queued and every other the record holds no body of, and returns the record without it.
   */
  readonly readBackQueued?: { readonly key: string; readonly uri: string };
  /**
   * **A Harmony Touch's favourites documents, as its adoption read them back**: the user's, each device's and each
   * line up the adoption's own sync asked for, content of kind `documents` holding an `AdoptedDocument` each: the
   * kind the read back's rail names it by (`user favourites`, `device favourites`, `line up`), the address the remote
   * asked by, the tag the read back gave its index entry and the body handed over. Empty where the remote asked for
   * none, which a set with no favourites activity makes it do. A document whose read back did not finish has no body,
   * as for the six.
   *
   * **Beside the backup rather than in it**, so the six stay what a sync through the record compares and returns, and
   * every reader of the backup reads what it did. Never changed by a sync: a sync through the record
   * answers each favourites document 304 and the remote keeps its own, unless its caller asks for these to be put back,
   * `AdoptedDocumentKeeper.restoreFavourites`. Only a Touch's record states it.
   */
  readonly favourites?: AdoptedContent;
  /**
   * **A Harmony Touch's stored pictures, listed and not held**: each picture the adoption's own sync asked for, its
   * background, an activity's picture or a channel logo, by address and the tag it asked with, `AdoptedPicture`, in the
   * order asked and each once; empty where it asked for none. **No bytes**: no route hands a picture back, so the backup
   * leaves the pictures out, `leftOutOfBackup`, and this list is what says which the remote held, for an application to
   * show what is not kept. Absent, the record does not say. Never changed by a sync. Only a Touch's
   * record states it.
   */
  readonly pictures?: readonly AdoptedPicture[];
}
```

**A user's own remote, adopted**: plain data an application keeps with its user's data, as JSON, and hands to a
sync in place of a label of the libraries' list. Made by [`adoptRemote`](#adoptremote) or [`adoptFileBasedRemote`](#adoptfilebasedremote), read back from
storage by [`readAdoptionRecord`](#readadoptionrecord), and returned updated by every sync through it, [`SyncOutcome.record`](remote-write.md#syncoutcome), which is the
one the application keeps from then on.

Uses [`ADOPTION_RECORD_KIND`](#adoption_record_kind), [`ADOPTION_RECORD_VERSION`](#adoption_record_version), [`AdoptedContent`](#adoptedcontent), [`AdoptedPicture`](#adoptedpicture).

### `adoptRemote`

```ts
async function adoptRemote(
  reader: AdoptionReader,
  profile: RemoteProfile,
  options: ReadOptions = {},
): Promise<AdoptionRecord>
```

**Adopt a remote whose configuration is read out of flash**: the Harmony One, 600, 650 or 700. Takes what a read
takes, the reader and the profile of its model, plus the identity block, [`AdoptionReader`](#adoptionreader), and returns the record.

In order: the configuration read whole and checked, [`readConfig`](remote.md#readconfig), and the rest of the region a write may reach
read after it; the remote's model and architecture judged by the version block that read began with; the identity
block read and refused unless it tells the unit apart; then the configuration and the rest read a second time, the
identity read again, and refused unless both reads, both version blocks and both identities are identical. The
options are a read's, told for each read in turn. **Reads only.** A remote that holds no configuration, or one
whose read fails its own checks, is the read's [`ReadError`](remote.md#readerror), as it is for a read.

Refuses with [`AdoptionError`](#adoptionerror): a profile or a skin of a model not in [`ADOPTABLE_MODELS`](#adoptable_models) (`model-not-built`, from
the profile before anything is read); a skin whose model's architecture differs from what the remote states
(`not-the-model`); an identity of filler (`identity-not-readable`); and two reads or two identities that differ
(`reads-differ`).

**Not refused here: a firmware build whose write end was not read.** A backup of such a remote is as good as any,
and the record says which build it ran; the sync refuses to write it, and [`adoptionAnswer`](remote-write.md#adoptionanswer) says so up front.

Uses [`AdoptionReader`](#adoptionreader), [`RemoteProfile`](remote.md#remoteprofile), [`ReadOptions`](remote.md#readoptions), [`AdoptionRecord`](#adoptionrecord).

### `LeftOutOfBackup` (type)

```ts
interface LeftOutOfBackup {
  readonly kind: 'pictures';
  readonly message: string;
}
```

**Something a remote stores that the backup its adoption takes does not hold**, [`leftOutOfBackup`](#leftoutofbackup): a short kind an
application tells apart by, and words naming it for the person whose remote it is, a phrase the application puts in
its own sentence. The one kind there is:

* `pictures`: a Harmony Touch's stored pictures, its background, its activity pictures and its channel logos. Its
  six configuration documents and its favourites documents are read back into the record; a picture is handed back
  by no route, the store handing over its path rather than its bytes, so the record lists each picture the
  adoption's sync asked for by address and tag, [`AdoptionRecord.pictures`](#adoptionrecord), and holds none of them.

### `leftOutOfBackup`

```ts
function leftOutOfBackup(model: string | undefined): readonly LeftOutOfBackup[] | undefined
```

**What the backup an adoption takes of a model does not hold**, by the libraries' name for the model, answered with
no remote opened, so an application can tell the person before it adopts: an empty list where the backup holds
everything the remote stores, which is every adoptable model but the Harmony Touch; for the Touch its pictures,
[`LeftOutOfBackup`](#leftoutofbackup-type). Undefined for a model no record is taken of, [`ADOPTABLE_MODELS`](#adoptable_models), since no backup of it is taken.

Uses [`LeftOutOfBackup`](#leftoutofbackup-type).

### `readAdoptionRecord`

```ts
function readAdoptionRecord(value: unknown): AdoptionRecord
```

**A stored record, read back**: the value `JSON.parse` gave, checked field by field and returned as a record, or
[`AdoptionError`](#adoptionerror) with `record-damaged` naming what is wrong. Every byte it holds is checked against its digest and
the identity against [`identifiesAUnit`](usb.md#identifiesaunit), so a record that would compare a remote with damaged bytes, or match
every unit of its model, is refused before a sync opens anything. A sync through a record asks this itself.

Uses [`AdoptionRecord`](#adoptionrecord).

## Why a remote is not adopted, as data

Whether the remote on the cable is still the record's unit and holds what the record says, read only: what tells an application whether a new backup, an adoption again, is worth making before a sync, which takes none of its own unless asked to force one.

### `AdoptionError`

```ts
class AdoptionError extends Error {
  readonly reason: AdoptionReason;
  constructor(reason: AdoptionReason, message: string);
}
```

A refusal to adopt a remote or to read a stored record, with its reason as data.

Uses [`AdoptionReason`](#adoptionreason).

### `AdoptionReason`

```ts
type AdoptionReason =
  | 'model-not-built'
  | 'sync-not-built'
  | 'build-not-read'
  | 'identity-not-readable'
  | 'reads-differ'
  | 'not-the-model'
  | 'adopted-by-a-sync'
  | 'record-damaged';
```

Why a remote is not adopted, or not written through its record; the same words for a refusal and for
[`adoptionAnswer`](remote-write.md#adoptionanswer)'s answer, so an application tells its user one reason whichever way it asked.

* `model-not-built`: the libraries take no record of this model yet, [`ADOPTABLE_MODELS`](#adoptable_models).
* `sync-not-built`: a record is taken of it, and no sync writes it through the record yet.
* `build-not-read`: the remote runs a firmware build whose write end nobody has read, so it is adopted and not
  written.
* `identity-not-readable`: its identity carries no per unit value, so nothing can tell it from another of its
  model.
* `reads-differ`: the two reads of its configuration, or of its identity, were not identical, so neither is a
  backup.
* `not-the-model`: the remote states an architecture or a skin that is not the model's.
* `adopted-by-a-sync`: a Harmony Touch, which a read does not adopt, since no read hands its documents back;
  [`adoptTouch`](remote-write.md#adopttouch) adopts it by a sync that changes nothing and a read back of each document.
* `record-damaged`: a stored record is not one this reads: another kind or version, a missing field, or bytes
  that do not match their digest.

### `AttachedToCheck`

```ts
interface AttachedToCheck {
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
```

A remote found on the cable, to be checked against its record. Which way it is read is taken from the record's
model, and the remote found has to be of that way: a configuration in flash, or a remote of the file based family.

Uses [`FoundRemote`](usb.md#foundremote), [`AdoptionReader`](#adoptionreader), [`Transport`](usb.md#transport).

### `CheckableRemote`

```ts
type CheckableRemote = AttachedToCheck | PretendRemote;
```

The remote a check is asked of: one found on the cable or a pretend one.

Uses [`AttachedToCheck`](#attachedtocheck), [`PretendRemote`](remote-write.md#pretendremote-type).

### `holdsWhatItsRecordSays`

```ts
async function holdsWhatItsRecordSays(
  remote: CheckableRemote,
  given: AdoptionRecord,
  options: RecordCheckOptions = {},
): Promise<RecordHeld>
```

**Whether the remote holds what its adoption record says**, read only: the remote on the cable opened, read and
closed, or a pretend one asked, and the answer, [`RecordHeld`](#recordheld), with a sentence a screen can show. The header says what
is read per model. The record is read back first, [`readAdoptionRecord`](#readadoptionrecord).

Throws, as a read throws: [`AdoptionError`](#adoptionerror) for a damaged record; [`ReadError`](remote.md#readerror) for a read that fails, a remote found
that is not of the way the record's model is read, a Harmony Touch on a power source but `usb`, or one that is
running a sync; and [`RailError`](usb.md#railerror) for a Harmony Touch where the switches its request rail needs are not set.

Uses [`CheckableRemote`](#checkableremote), [`AdoptionRecord`](#adoptionrecord), [`RecordCheckOptions`](#recordcheckoptions), [`RecordHeld`](#recordheld).

### `RecordCheckOptions`

```ts
interface RecordCheckOptions {
  /** Each line of what the check read and found, as it happens. */
  readonly journal?: (line: string) => void;
}
```

What [`holdsWhatItsRecordSays`](#holdswhatitsrecordsays) takes beside the remote and the record.

### `RecordHeld`

```ts
interface RecordHeld {
  readonly answer: RecordHeldAnswer;
  readonly message: string;
}
```

The answer of [`holdsWhatItsRecordSays`](#holdswhatitsrecordsays): one of [`RecordHeldAnswer`](#recordheldanswer), and a sentence for a person.

Uses [`RecordHeldAnswer`](#recordheldanswer).

### `RecordHeldAnswer`

```ts
type RecordHeldAnswer =
  | 'holds'
  | 'differs'
  | 'not-the-unit'
  | 'unfinished';
```

What [`holdsWhatItsRecordSays`](#holdswhatitsrecordsays) answers, each with a sentence a screen can show:

* `holds`: the remote on the cable is the record's unit and holds what the record says, the backup or what the last
  sync through it wrote. A sync through the record writes it.
* `differs`: it is the record's unit and holds something else, changed since by another program or a hand on its own
  keys. A sync through the record stops there unless asked to write it all the same; a backup first is the
  adoption, which makes a new record.
* `not-the-unit`: the remote on the cable is another unit, or another model, than the record was taken of. A sync
  through the record refuses it whatever it is asked.
* `unfinished`: something begun through the record did not end whole, and what it left is what the record expects:
  on a configuration in flash a sync that stopped part way, which the same document synced again finishes; on a
  Harmony 300 or 350 a file that is not a whole configuration, as a write that stopped part way leaves it, which a
  sync writes whole; on a Harmony Touch a read back its adoption left queued, which the adoption takes up first.
