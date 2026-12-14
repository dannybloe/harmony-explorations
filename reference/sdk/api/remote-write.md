# `@freeharmony-sdk/remote/write`

<!-- introduction -->
The remote package's write subpath: the sync of a document to a remote, the pretend remote a sync can be tried
against with nothing attached, and the write paths a sync runs on. Nothing here changes a remote unless the process
was started with the switches that allow it, [the guide's last section](../guide.md#writing-to-a-remote). An
application calls `syncDocument` to write a configuration, and `installFirmware`, `repairRemote`, `resetRemote` and
`clearSavedDelays` for the firmware, a repair, a reset and the delays a remote saved, [the guide's firmware
section](../guide.md#firmware-repair-and-reset); the write paths below those are offered for tools that drive one step
at a time.
<!-- /introduction -->

<!-- Generated from the source comments by `make api-reference-write`: change the source, not this page, apart from the introduction above. -->

## A repair through the adoption record

The copy the remote keeps put back, its configuration kept where the copy is the version its record states, the document written otherwise.

### `RemoteRepair`

```ts
interface RemoteRepair {
  /**
   * The configuration step, through the remote's adoption record: `syncDocument`'s request without the document,
   * `commit` and `journal`. Its keeper's record is what says which version the remote ran.
   */
  readonly sync: RemoteReset['sync'];
  /**
   * The firmware step: `installFirmware`'s request without a file, `commit`, `line`, `stop` and `onStep`, so the copy
   * kept is put back; the repair supplies the four. A bench unit's by its label, or a person's own remote's through its
   * adoption record, `AdoptedFirmwareInstall`, the record the configuration step goes through.
   */
  readonly firmware:
    | Omit<FirmwareInstall, 'firmwareFile' | 'commit' | 'line' | 'stop' | 'onStep'>
    | Omit<AdoptedFirmwareInstall, 'firmwareFile' | 'commit' | 'line' | 'stop' | 'onStep'>;
  /**
   * The document written where the copy is another version than the record's: the person's own, or the model's empty
   * one. Kept until the repair ends, for the reason `RemoteReset.document` gives.
   */
  readonly document: RemoteReset['document'];
  /** The saved delays step, taken only where the document is written: as `RemoteReset.savedDelays`. */
  readonly savedDelays?: RemoteReset['savedDelays'];
  /** The journal: every line of every step, in order, each with its step's name in front. */
  readonly line: (text: string) => void;
  /** Send what changes the remote. Absent or false, the repair reads and says what it would send. */
  readonly commit?: boolean;
  /** How a wait is made, for a test that runs without the clock; `setTimeout` when absent. */
  readonly wait?: (milliseconds: number) => Promise<void>;
  /**
   * Where the repair is, for a caller that shows it, `RemoteRepairStep`. **Never the account**, which is `line`'s and
   * is required, and **never able to stop a repair**: whatever this throws is dropped.
   */
  readonly onStep?: (step: RemoteRepairStep) => void;
  /**
   * Ask the repair to stop. Honoured on a commit **only before anything is sent**, ending the repair `stopped as
   * asked`:
   *
   * * where the configuration is kept: once the remote is held to its record, and inside the firmware step up to the
   *   status byte and the restart, `FirmwareInstall.stop`. After those the remote installs by itself, and the rest of
   *   the repair only reads, so there is nothing left a stop could spare;
   * * where the document is written: as the reset honours it with a firmware given, `RemoteReset.stop`, up to the
   *   copy's first command, `taken` on the reset's result empty. Never after the copy is put back, before the saved
   *   delays and the document written after it, since firmware is put on only with a configuration written after it.
   */
  readonly stop?: AbortSignal;
}
```

What a repair is asked to do, and with what.

Uses [`RemoteReset`](#remotereset), [`FirmwareInstall`](#firmwareinstall), [`AdoptedFirmwareInstall`](#adoptedfirmwareinstall), [`RemoteRepairStep`](#remoterepairstep).

### `RemoteRepairResult`

```ts
interface RemoteRepairResult {
  /**
   * `dry run`, nothing sent; `repaired`, the copy put back and the configuration kept or written; `stopped`, a step
   * ended otherwise, `message` saying which and what the remote was left as; `stopped as asked`, a stop asked through
   * `RemoteRepair.stop` was honoured, `message` saying what the remote was left as. **`stopped` is never a stop that
   * was asked for**, as on the reset.
   */
  readonly outcome: 'dry run' | 'repaired' | 'stopped' | 'stopped as asked';
  /** The version of the copy the remote keeps, which a repair puts back. */
  readonly copy: string;
  /** The version the record says the remote ran. */
  readonly recordFirmware: string;
  /** Whether the configuration is kept, the copy being the record's version; false where the document is written. */
  readonly configurationKept: boolean;
  /** The firmware step's result where the configuration is kept: the dry run's, or the put back's on a commit. */
  readonly firmware?: FirmwareInstallResult;
  /** The reset's result where the document is written. */
  readonly reset?: RemoteResetResult;
  /**
   * Where it stopped and what the remote was left as, in a sentence for a person, on `stopped` and `stopped as asked`;
   * and the reset's message where the document was written and the reset gave one, `RemoteResetResult.message`.
   */
  readonly message?: string;
}
```

What a repair did.

Uses [`FirmwareInstallResult`](#firmwareinstallresult), [`RemoteResetResult`](#remoteresetresult).

### `RemoteRepairStep`

```ts
type RemoteRepairStep =
  | { readonly step: 'checking' }
  | { readonly step: 'firmware'; readonly install: FirmwareInstallStep }
  | { readonly step: 'finding-again' }
  | { readonly step: 'checking-record' }
  | { readonly step: 'reset'; readonly reset: RemoteResetStep };
```

**Where a repair is**, for a caller that shows it, [`RemoteRepair.onStep`](#remoterepair):

* `checking`: the copy's version read by the firmware step's dry run, and where the configuration is kept the remote
  held to its record, all before anything is sent.
* `firmware`: a step of the copy put back, as [`installFirmware`](#installfirmware) reports it, where the configuration is kept.
* `finding-again`: the remote looked for on the cable after the restart, which moved it on the bus.
* `checking-record`: the remote held to its record again after the copy is back, which shows the configuration kept.
* `reset`: a step of the reset, as [`resetRemote`](#resetremote) reports it, where the copy is another version than the record's and
  the document is written after it.

Uses [`FirmwareInstallStep`](#firmwareinstallstep), [`RemoteResetStep`](#remoteresetstep).

### `repairRemote`

```ts
async function repairRemote(request: RemoteRepair): Promise<RemoteRepairResult>
```

**Repair a remote through its adoption record**: the copy it keeps put back, its configuration kept where the copy
is the version its record states and the document written otherwise. Refused with `RangeError` where the
configuration step does not go through an adoption record, and with the firmware step's [`FirmwareInstallRefusal`](#firmwareinstallrefusal)
where the remote runs its application or its copy does not verify, both before anything is sent.

Uses [`RemoteRepair`](#remoterepair), [`RemoteRepairResult`](#remoterepairresult).

## A reset

The configuration checked first, then the firmware where one is given, the saved delays cleared and the configuration written, in that order.

### `FirmwareStep`

```ts
type FirmwareStep =
  | Omit<FirmwareInstall, 'commit' | 'line' | 'stop' | 'onStep'>
  | Omit<AdoptedFirmwareInstall, 'commit' | 'line' | 'stop' | 'onStep'>;
```

The firmware step a reset or a repair is handed: either door of [`installFirmware`](#installfirmware), without what the reset supplies.

Uses [`FirmwareInstall`](#firmwareinstall), [`AdoptedFirmwareInstall`](#adoptedfirmwareinstall).

### `RemoteReset`

```ts
interface RemoteReset {
  /**
   * The document the remote is left with: the model's empty one, `recipe.create(model)`, or the person's own. **Keep
   * it until the reset ends**: a reset that stops part way through its write is run again with the same document,
   * since an empty one made again takes a new id, which is built into the configuration, and builds other bytes than
   * the write that stopped, whose blocks the rerun then cannot recognise.
   */
  readonly document: Recipe;
  /**
   * The configuration step: `syncDocument`'s request without the document, `commit`, `journal` and `stop`, which the
   * reset supplies; its `onEvent` is called with every event of the step, and the reset's `onStep` with the commit's.
   */
  readonly sync: Omit<SyncRequest, 'document' | 'commit' | 'journal' | 'stop'>;
  /**
   * The firmware step, where one is taken: `installFirmware`'s request without `commit`, `line`, `stop` and `onStep`,
   * which the reset supplies; a bench unit's by its label, or a person's own remote's through its adoption record.
   */
  readonly firmware?: FirmwareStep;
  /**
   * The saved delays step, on a model that saves them: `clearSavedDelays`'s request without `commit` and `line`, through
   * the same door as the firmware step where both are taken.
   */
  readonly savedDelays?: SavedDelaysStep;
  /** The journal: every line of every step, in order, each with its step's name in front. */
  readonly line: (text: string) => void;
  /** Send what changes the remote. Absent or false, every step runs as a dry run and says what it would send. */
  readonly commit?: boolean;
  /** How a wait is made, for a test that runs without the clock; `setTimeout` when absent. */
  readonly wait?: (milliseconds: number) => Promise<void>;
  /**
   * Where the reset is, for a caller that shows it, `RemoteResetStep`. **Never the account**, which is `line`'s and is
   * required, and **never able to stop a reset**: whatever this throws is dropped, as the firmware step and the
   * configuration step drop what their own callbacks throw.
   */
  readonly onStep?: (step: RemoteResetStep) => void;
  /**
   * Ask the reset to stop. Honoured on a commit, at these points and no other, each ending the reset `stopped as asked`
   * with `taken` saying which steps ran:
   *
   * * **before anything is sent**: once the checks before the commit are made, and inside the firmware step, its own
   *   stop, `FirmwareInstall.stop`, honoured up to its first command that changes the remote;
   * * **where no firmware is given, after the saved delays step and before the configuration**: between the two whole
   *   steps, and inside the configuration step, its own stop, `SyncRequest.stop`, honoured up to its first write. The
   *   remote then keeps the configuration it had, with its saved delays cleared, which is safe; running the reset again
   *   writes the new one.
   *
   * **Never once a firmware has begun to go on**: firmware is put on only with a configuration written after it, so
   * once the firmware step has sent anything the saved delays and the configuration steps run, and so does the rest of
   * the firmware step itself. Nor inside the saved delays step, which takes none.
   */
  readonly stop?: AbortSignal;
}
```

What a reset is asked to do, and with what.

Uses [`Recipe`](config.md#recipe), [`SyncRequest`](#syncrequest), [`FirmwareStep`](#firmwarestep), [`SavedDelaysStep`](#saveddelaysstep), [`RemoteResetStep`](#remoteresetstep).

### `RemoteResetResult`

```ts
interface RemoteResetResult {
  /**
   * `dry run`, every step a dry run and nothing sent; `reset`, every step given was taken; `stopped`, a step ended
   * otherwise and the steps after it were not taken, `message` saying which and what the remote was left as;
   * `stopped as asked`, a stop asked through `RemoteReset.stop` was honoured, `taken` saying which steps ran before it
   * and `message` what the remote was left as. **`stopped` is never a stop that was asked for**: it is a step that
   * ended otherwise than done, which a caller reads as a problem, where `stopped as asked` is the person's own choice.
   */
  readonly outcome: 'dry run' | 'reset' | 'stopped' | 'stopped as asked';
  /**
   * On `stopped as asked`, the steps that sent something before the stop was honoured, in order: none where nothing
   * was sent, or the saved delays where they were cleared, with no firmware before them. Absent on every other
   * outcome.
   */
  readonly taken?: readonly RemoteResetStepName[];
  /** The firmware step's result, where it was taken. */
  readonly firmware?: FirmwareInstallResult;
  /**
   * The configuration step's outcome: on a commit the write's, or the dry run's where the reset stopped before the
   * configuration was asked to commit. Its `record`, where there is one, is the one to keep.
   */
  readonly configuration?: SyncOutcome;
  /** The saved delays step's result, where it was taken. */
  readonly savedDelays?: SavedDelaysCleared;
  /**
   * What the remote was left as and what the person has to do, in a sentence for a person: on `stopped` and
   * `stopped as asked`, and on `reset` where the remote already held the configuration and delays were cleared, since
   * nothing then restarted it and it uses the delays it saved until it next starts.
   */
  readonly message?: string;
}
```

What a reset did.

Uses [`RemoteResetStepName`](#remoteresetstepname), [`FirmwareInstallResult`](#firmwareinstallresult), [`SyncOutcome`](#syncoutcome), [`SavedDelaysCleared`](#saveddelayscleared).

### `RemoteResetStep`

```ts
type RemoteResetStep =
  | { readonly step: 'checking' }
  | { readonly step: 'firmware'; readonly install: FirmwareInstallStep }
  | { readonly step: 'finding-again' }
  | { readonly step: 'saved-delays' }
  | { readonly step: 'configuration'; readonly event: SyncEvent };
```

**Where a reset is**, for a caller that shows it, [`RemoteReset.onStep`](#remotereset):

* `checking`: the checks before anything is sent, the firmware step's dry run where one is given and the
  configuration step's, which read only.
* `firmware`: a step of the firmware install on the commit, as [`installFirmware`](#installfirmware) reports it, [`FirmwareInstallStep`](#firmwareinstallstep).
* `finding-again`: the remote looked for on the cable after the install's restart, which moved it on the bus.
* `saved-delays`: the saved delays step begun, which reports no steps of its own.
* `configuration`: an event of the configuration step's commit, as [`syncDocument`](#syncdocument) reports it, [`SyncEvent`](#syncevent), the same
  event the step's own `onEvent` is called with.

Uses [`FirmwareInstallStep`](#firmwareinstallstep), [`SyncEvent`](#syncevent).

### `RemoteResetStepName`

```ts
type RemoteResetStepName =
  | 'firmware'
  | 'saved delays'
  | 'configuration';
```

A step of a reset that sends something, by name, as [`RemoteResetResult.taken`](#remoteresetresult) lists them.

### `resetRemote`

```ts
async function resetRemote(request: RemoteReset): Promise<RemoteResetResult>
```

**Reset a remote**: the configuration step's dry run first; then, on a commit, the firmware where one is given,
the saved delays cleared where asked, and the configuration written. A dry run runs each step given as its own dry
run and stops at the first that would not go through.

Refusals of the firmware and configuration steps come as their own errors, [`FirmwareInstallRefusal`](#firmwareinstallrefusal), a rail's
[`RailError`](usb.md#railerror), and [`syncDocument`](#syncdocument)'s two rejections, all before the step sends anything; a step that ends otherwise
than done is an outcome, `stopped`, with the steps after it not taken. **The saved delays step throws nothing**: its
refusal or failure is `stopped` too, so a firmware installed before it and the record a configuration step returns
reach the caller. With no firmware before it, the reset stops there and the configuration is not written; after a
firmware, the configuration is written all the same, since firmware is never left without one.

Uses [`RemoteReset`](#remotereset), [`RemoteResetResult`](#remoteresetresult).

### `SavedDelaysStep`

```ts
type SavedDelaysStep =
  | Omit<SavedDelaysClear, 'commit' | 'line'>
  | Omit<AdoptedSavedDelaysClear, 'commit' | 'line'>;
```

The saved delays step a reset is handed: either door of [`clearSavedDelays`](#clearsaveddelays), without what the reset supplies.

Uses [`SavedDelaysClear`](#saveddelaysclear), [`AdoptedSavedDelaysClear`](#adoptedsaveddelaysclear).

## Adopting a user's own Harmony Touch

A sync that changes nothing, whose account is the record. Here and not on `./adopt` beside the reads that adopt the other models, because that sync is a write.

### `adoptTouch`

```ts
async function adoptTouch(run: TouchAdoption | PretendRemote): Promise<TouchAdoptionResult>
```

**Adopt a user's own Harmony Touch**: the switches asked first, [`assertTouchSyncAllowed`](#asserttouchsyncallowed); the Touch opened and its
identity file read, through the read only route, before anything acts; the model held to the Touch by its skin
and architecture, its firmware build to one whose request names are read, and its serial to one that tells it
apart; its power source read; a session over the unit just read, which reads the identity file again and refuses
any other; the sync that changes nothing, `syncTouch` with `unchanged`; and, where it finished, each document it
did not have in hand read back. Resolves with the sync's outcome and, where it finished, the record. With `takeUp`,
the session is over the record's unit, no sync is run and the read back is taken up. The transport is closed
whatever happens.

Throws before anything that acts was sent: [`RailError`](usb.md#railerror) for the switches, the session's checks or a power read
refused; [`AdoptionError`](remote-adopt.md#adoptionerror) with `model-not-built` for a remote that is not a Harmony Touch, `build-not-read` for a
build whose request names nobody has read, and `identity-not-readable` for a serial that tells no unit apart.

**A pretend Harmony Touch is adopted by handing it here in place of `run`**, [`pretendRemote`](#pretendremote), so an application's
adoption runs with nothing attached: no switch is asked, since nothing is sent to any device, and the record is of
the shape a Touch on the cable gives, which a sync through it takes, [`AdoptedPretendRemote`](#adoptedpretendremote). A pretend remote of
another model is refused with [`AdoptionError`](remote-adopt.md#adoptionerror) as a remote on the cable is, and one put together by hand with a
`TypeError`. The pretend's route is decided before anything else and reaches no transport: a [`TouchAdoption`](#touchadoption) is never
one, since a pretend remote is told apart by its `kind` and then by having been made by [`pretendRemote`](#pretendremote).

Uses [`TouchAdoption`](#touchadoption), [`PretendRemote`](#pretendremote-type), [`TouchAdoptionResult`](#touchadoptionresult).

### `TouchAdoption`

```ts
interface TouchAdoption extends Pick<
  TouchSyncOptions,
  'folder' | 'report' | 'pollMs' | 'maxEmptyLists' | 'maxHandOuts'
> {
  /** Open the Touch, `openFileBasedRemote` for one on the cable; called once the switches have passed. */
  open(): Promise<Transport>;
  /** The session's own lines, one per request and the identity read, which do not start with `sync:`. */
  readonly log?: (line: string) => void;
  /**
   * **Take up an adoption whose read back did not finish**: the record it returned. No sync is run: the Touch has to
   * be the record's unit, and each document the record holds no body of is read back, the one whose put is still
   * queued first, `AdoptionRecord.readBackQueued`, taken up without a put of its own. Refused before anything acts
   * for a record that is not a Harmony Touch's, and for one a sync has written through since.
   */
  readonly takeUp?: AdoptionRecord;
}
```

What [`adoptTouch`](#adopttouch) takes: how to open the Touch, the folder its sync is kept in, and the sync's own settings.

Uses [`TouchSyncOptions`](remote-types.md#touchsyncoptions), [`Transport`](usb.md#transport), [`AdoptionRecord`](remote-adopt.md#adoptionrecord).

### `TouchAdoptionResult`

```ts
interface TouchAdoptionResult {
  /** The adoption's sync; absent for a take up, which runs none. */
  readonly outcome?: TouchSyncOutcome;
  readonly record?: AdoptionRecord;
  /** Why a sync that finished left no record, or why the record holds no body of the documents `unread` names. */
  readonly reason?: string;
  /**
   * The documents the record holds no body of, where a read back did not finish: the six by key, then the favourites
   * documents by the kind the rail names them; absent when none.
   */
  readonly unread?: readonly string[];
  /**
   * The pictures the record lists, `AdoptionRecord.pictures`: each one the adoption's sync asked for, by address and
   * the tag it asked with, none of whose bytes the record holds; empty where the remote asked for none. Given with the
   * record, so an application shows what the backup does not keep without reading the record's fields.
   */
  readonly pictures?: readonly AdoptedPicture[];
}
```

How an adoption of a Touch ended: the sync's outcome, and the record where the sync finished and asked for every
configuration document. A sync that did not finish leaves no record, and its outcome says what it left the remote
in, as an answered sync's does; one that finished without asking for all six leaves none either, `reason` saying so,
since a record without an address of each says nothing of where a later sync answers it. A record whose read back
did not finish names the documents it holds no body of, `unread`, and `reason` says why. With a record, the
pictures it lists and holds no bytes of, `pictures`.

Uses [`TouchSyncOutcome`](#touchsyncoutcome), [`AdoptionRecord`](remote-adopt.md#adoptionrecord), [`AdoptedPicture`](remote-adopt.md#adoptedpicture).

## Answering a Harmony Touch's sync

The whole run, the switches it checks first, and what a caller hands it.

### `answerTouchSync`

```ts
async function answerTouchSync(run: TouchSyncRun): Promise<TouchSyncOutcome>
```

Answer one sync of a Harmony Touch, from the flags to the closed transport: the library half of
[`bin/touch-sync.ts`](../../../packages/remote/bin/touch-sync.ts)'s `--commit`.

In order: [`assertTouchSyncAllowed`](#asserttouchsyncallowed) and the label against [`TOUCH_SYNC_UNITS`](#touch_sync_units), before anything is opened; `open`; the
power source read through the read only route, [`readTouchPowerSource`](usb.md#readtouchpowersource), which reads the identity file for the
build, refuses a build the name is not read in, and opens `/tde/powerstate` for reading
and closes it again; a session, which reads the identity file and refuses any unit but `permittedUnit`,
`openTouchRequestSession`; `syncTouch`, which runs the gate, refuses a power source but `usb` and answers the sync
as this file's header lists; and the transport closed, whatever happened. Resolves with the outcome, as `syncTouch`
does, a power source but `usb` among the refusals before anything acts; throws only when the flags or the label
refuse, the open, the power read or the session fails, or the folder cannot be used, each before anything that acts
on the remote is sent.

Uses [`TouchSyncRun`](#touchsyncrun), [`TouchSyncOutcome`](#touchsyncoutcome).

### `assertTouchSyncAllowed`

```ts
function assertTouchSyncAllowed(): void
```

Throws unless a sync may be driven: `HARMONY_ENABLE_WRITES=1` and `HARMONY_TOUCH_REQUESTS=1` set, and
`HARMONY_TOUCH_RECOVERY` not.

### `prepareSet`

```ts
function prepareSet(set: TouchSet): { readonly set: PreparedSet } | { readonly refusals: readonly string[] }
```

The gate: the set's envelope, `setRefusals`, then its documents through the codec's
reader and check, `refusalsBeforeASync`, which wants all six configuration documents, every list the
engine's reader walks, and no finding the check calls `refused`. Either a prepared set or the refusals,
each a sentence a person can act on.

Uses [`TouchSet`](#touchset), [`PreparedSet`](remote-types.md#preparedset).

### `RECOVERY`

```ts
const RECOVERY = 'first read getconfighash, node packages/usb/bin/touch-request.ts --request confighash --commit: '
  + '200 needs nothing; 202 needs node packages/usb/bin/touch-recover.ts --step abort, that read again, then --step reboot; '
  + 'no answer at all, stop and ask'
```

The order a person follows after any stop once a Harmony Touch has been acted on: a read of the remote first, since
its answer says whether anything is left to clear, and then one recovery step at a time, each answer read before the
next. The abort's cost at the point a
run stopped is a line of its own, [`TouchSyncOutcome.abortCost`](#touchsyncoutcome).

### `SetAnswer`

```ts
interface SetAnswer {
  readonly uri: string;
  readonly 'body-type': BodyType;
  readonly etag?: string;
  readonly resource: unknown;
}
```

One answer of a set: the address it answers, its body's type, its tag if the set states one, and the body,
a parsed JSON object for a document and base64 text for a picture. **The shape of the answers Logitech's
client wrote**, so a set can be taken from a recording as it stands.

`uri` is matched by the key [`keyOf`](silhouettes.md#keyof) gives it: one of the six configuration documents by its name, so a set
answers the remote whatever account number its addresses carry, and anything else by the whole address.

Uses [`BodyType`](remote-types.md#bodytype).

### `SYNC_LINES`

```ts
const SYNC_LINES: readonly RegExp[]
```

The lines a run reports, one per step, for a status band to read. Every line `syncTouch` reports matches
one.

### `TOUCH_SYNC_UNITS`

```ts
const TOUCH_SYNC_UNITS: readonly ['touch']
```

**The Harmony Touches that may be synced, and no others**, each by the label of its record. [`answerTouchSync`](#answertouchsync) refuses
any other label before it opens anything, so the list is the library's and not a caller's. A user's own Touch is
not on it: it is synced through its adoption record instead, [`adoptTouch`](#adopttouch) and `answerAdoptedTouchSync`.

### `TouchSet`

```ts
interface TouchSet {
  readonly answers: readonly SetAnswer[];
}
```

The documents a Harmony Touch is answered with in one sync, each at the address it asks for.

Uses [`SetAnswer`](#setanswer).

### `TouchSyncMode`

```ts
type TouchSyncMode =
  | { readonly kind: 'unchanged' }
  | { readonly kind: 'set'; readonly set: TouchSet };
```

What a Touch's sync answers with: nothing new, so the remote keeps what it holds, or a set of documents.

Uses [`TouchSet`](#touchset).

### `TouchSyncOutcome`

```ts
interface TouchSyncOutcome {
  readonly ending: 'finished' | 'aborted' | 'refused';
  /** Why, for a refusal. */
  readonly reason?: string;
  /** Whether anything that acts on the remote had been sent when the run ended. */
  readonly acted: boolean;
  /**
   * Where the run stood when it ended: before the hand over, in it, or past it, the sync request and the sync itself.
   * **Data a caller acts on**, where `recovery` and `abortCost` are the sentences a person at the remote reads: what an
   * abort would cost follows from it, and `syncDocument` names the state a refusal after the remote was acted on left
   * it in by it. Absent on an outcome made before it was reported.
   */
  readonly stage?: 'before' | 'hand over' | 'sync';
  /** The order of recovery steps, `RECOVERY`, for a refusal after the remote was acted on. */
  readonly recovery?: string;
  /** What an abort would cost at the point the run stopped, for the same refusals. */
  readonly abortCost?: string;
  /** How many request lists were read in the sync down, and how many answers written in it. */
  readonly lists: number;
  readonly answered: number;
  /** The keys of what the remote handed up, each kept in the run's folder before its answer. */
  readonly handedUp: readonly string[];
  /**
   * Every configuration document the sync down asked for, as the remote holds it once the run finished, by key:
   * `AdoptedDocument`. On an ending of `finished` only.
   */
  readonly held?: readonly AdoptedDocument[];
  /**
   * Every favourites document the sync down asked for, by address, in the order asked and each once,
   * `favouritesAskedIn`; on an ending of `finished` only, and empty where the remote asked for none, which a set with
   * no favourites activity makes it do.
   */
  readonly favouritesAsked?: readonly string[];
  /**
   * Every picture the sync down asked for, by address and the tag it asked with, in the order asked and each once,
   * `picturesAskedIn`; on an ending of `finished` only, and empty where the remote asked for none.
   */
  readonly picturesAsked?: readonly AdoptedPicture[];
  /**
   * **Every configuration document as the remote held it when the sync down began**, by key, on an ending of
   * `finished` only: its address and the tag its first request carried, with the body where the remote handed it up in
   * this run's hand over, the one body the run reads. What a sync asked to force a remote that differs from its record
   * takes as the record's backup, `SyncRequest.force`.
   */
  readonly found?: readonly AdoptedDocument[];
  /**
   * Set where `TouchSyncOptions.holding` found the remote changed: the run delivered nothing and the remote holds what
   * it held, its own changes committed under a tag of ours. The ending is `refused`, `reason` saying what differed,
   * and no recovery is owed, since no sync is left running.
   */
  readonly notHeld?: boolean;
}
```

How a Touch's sync ended, why where it was refused, and what was sent.

Uses [`AdoptedDocument`](remote-adopt.md#adopteddocument), [`AdoptedPicture`](remote-adopt.md#adoptedpicture).

### `TouchSyncRun`

```ts
interface TouchSyncRun extends Omit<TouchSyncOptions, 'session' | 'powerSource'> {
  /** The label of the unit's record; refused unless it is one of `TOUCH_SYNC_UNITS`. */
  readonly label: string;
  /** That record: the identity the session compares the Touch on the cable with. */
  readonly permittedUnit: Uint8Array;
  /** Open the Touch, `openFileBasedRemote` for the script; called once the flags have passed. */
  open(): Promise<Transport>;
  /** The session's own lines, one per request and the identity read, which do not start with `sync:`. */
  readonly log?: (line: string) => void;
}
```

What [`answerTouchSync`](#answertouchsync) needs: what `syncTouch` takes but the session and the power source, which it opens and reads itself.

Uses [`TouchSyncOptions`](remote-types.md#touchsyncoptions), [`Transport`](usb.md#transport).

## Learning a code, beside the sync

One call for a remote on the cable and for a pretend one, the remote opened as its model is learned on, a unit of the library's list or a person's own Harmony 600, 650, 665 or 700 through its adoption record, every session behind the learn rail of `@freeharmony-sdk/usb`, and the capture handed back in the shape `recipe.codeOfCapture` takes. A write on the cable, since a session writes the remote's data memory and a screen variable, so it is here and not on `./read`.

What a sync found changed on a Harmony One's Options, [`SyncOutcome.liveSettings`](#syncoutcome).

### `AdoptedAttachedLearner`

```ts
interface AdoptedAttachedLearner extends Omit<AttachedLearner, 'unit' | 'permittedUnit'> {
  readonly adopted: AdoptedUnit;
}
```

**A person's own remote on the cable to learn with, through its adoption record**: what a unit of the list is given
but the unit and its record, and the adoption record's unit in their place. The model has to be one of
`ADOPTED_LEARN_MODELS`, the build the record states one the learn session was read in, and the record's identity one
that tells a unit apart, each refused before anything is opened; on the cable the remote's skin has to be one of its
model's and its identity block the record's.

Uses [`AttachedLearner`](#attachedlearner), [`AdoptedUnit`](#adoptedunit).

### `AdoptedDocumentKeeper`

```ts
interface AdoptedDocumentKeeper {
  readonly kind: 'adopted-document';
  /** The record, as `adoptTouch` made it or a sync last returned it; read back through `readAdoptionRecord` first. */
  readonly record: AdoptionRecord;
  /** Make the folder the run is kept in, new or empty, as `DocumentKeeper.folder`; never called by a dry run. */
  readonly folder: () => string;
  /** Keep the set that is about to be delivered, before a committed sync opens anything, as `DocumentKeeper.keep`. */
  readonly keep: (set: TouchSet) => void;
  /** Open the Touch; absent, the one found is opened through the file protocol's guard. A test hands in a stand in. */
  readonly open?: () => Promise<Transport>;
  /**
   * **Put the favourites documents the adoption read back onto the remote**, `AdoptionRecord.favourites`: each is
   * answered 200 with the record's copy at the address the remote asked for it at, in place of the 304 that keeps the
   * remote's own. Off unless set, so a sync through the record leaves the remote its favourites as they are, changes
   * made on its screens included. For a remote whose favourites a set with no favourites activity took away, since the
   * commit of such a set keeps none, and that asks for them again once the activity is back.
   *
   * Refused before anything is opened, `touchSetWithFavourites`: a record that holds none, or no body of one, a set
   * that answers one already, and a favourites document at an address the set's own documents never make the remote
   * ask for, which would never be delivered. A remote that hands up a change of its favourites in the sync's hand over
   * stops the sync there, as any change made on it since the record does.
   */
  readonly restoreFavourites?: boolean;
}
```

**The keeper of a user's own Harmony Touch**: its adoption record, as [`adoptTouch`](#adopttouch) made it or a sync last returned
it, in place of a label of [`TOUCH_SYNC_UNITS`](#touch_sync_units) and the account's addresses, and the folder the run is kept in.

**What the record adds to every rail of an answered sync, none of which moves**: the model has to be a Harmony
Touch and the build the record states one whose request names were read, both refused before anything is opened;
every one of the six configuration documents has to have an address in the record, which is where the set is
answered; the session compares the remote's serial with the record's unit and refuses any other before anything
acts; and **the remote has to hold what the record says**, judged twice, [`TouchSyncOptions.holding`](remote-types.md#touchsyncoptions): by what it
hands up, since anything handed up is a change made on its own screens since, which stops the run before the sync
starts; and by the tag it reports for each document of the record as it asks for it, a difference answering the
rest of the sync unchanged so it commits nothing of the set. Either ends `differs` with the remote holding what it
held, and the record as it was. **Asked to write it all the same**, [`SyncRequest.whenTheRemoteDiffers`](#syncrequest), neither is
compared and the set is delivered, a change handed up answered by the set's copy where the set holds that document;
no backup is taken. **Asked to force it**, [`SyncRequest.force`](#syncrequest), the same, and the documents as the remote held them
when the sync down began become the record's backup once the sync finished.

**What the record holds after a sync is the outcome's**, [`SyncOutcome.record`](#syncoutcome), as for [`AdoptedKeeper`](#adoptedkeeper): after a sync
that ended `written` it states the documents delivered, with their bodies and our tags, and the backup is the same.

**The account a build takes is the record's**, where [`SyncRequest.sources`](#syncrequest) gives none: Context's seven fields and the
favourites address and key of the tuning device, read off the bodies the record holds of what the remote holds now,
`touchAccountOf`. A record without a body of Context, one made before an adoption read its documents back, is
refused before anything is opened, naming it.

Uses [`AdoptionRecord`](remote-adopt.md#adoptionrecord), [`TouchSet`](#touchset), [`Transport`](usb.md#transport).

### `AdoptedFileKeeper`

```ts
interface AdoptedFileKeeper {
  readonly kind: 'adopted-file';
  /** The record, as `adoptFileBasedRemote` made it or a sync last returned it; read back through `readAdoptionRecord` first. */
  readonly record: AdoptionRecord;
  /**
   * Keep the configuration that is about to be written, before a committed write opens anything, as `FileKeeper.keep`;
   * and, where a sync asked to force a remote that differs took a fresh backup, `SyncRequest.force`, once more before
   * the open for writing erases the file, with the record holding that backup, the one to keep from then on.
   */
  readonly keep: (configuration: Uint8Array, record?: AdoptionRecord) => void;
  /** Open the remote; absent, the one found is opened through the file protocol's guard. A test hands in a stand in. */
  readonly open?: () => Promise<Transport>;
}
```

**The keeper of a user's own Harmony 300 or 350**: its adoption record, as [`adoptFileBasedRemote`](remote-adopt.md#adoptfilebasedremote) made it or a sync
last returned it, in place of a label of `FILE_FAMILY_UNITS`, its identity and the copy of its file.

**What the record adds to every rail of the file write, none of which moves**, `AdoptedFileFamilyWrite`: the model
has to be a Harmony 300 or 350, the record's skin one whose builds were read and its build one of those, all refused
before anything is opened; on the cable the remote has to state the record's skin and a build that was read, and its
`/sys/guid` has to be the record's unit; and **the remote has to hold what the record says**, the backup or what the
last sync through it wrote, compared before the open for writing erases it, or else hold no whole configuration, as
a write that stopped part way leaves it. A remote holding anything else ends the sync `differs` before that open,
unless the request asks to write it all the same, [`SyncRequest.whenTheRemoteDiffers`](#syncrequest), when the file is written with
no backup taken, or to force it, [`SyncRequest.force`](#syncrequest), when the file is first read afresh as the record's backup. With
no backup, [`SyncRequest.noBackup`](#syncrequest), the file is neither read nor compared. A document for another printing than the
record's is refused before anything is opened.

**What the record holds after a sync is the outcome's**, [`SyncOutcome.record`](#syncoutcome), as for [`AdoptedKeeper`](#adoptedkeeper): once the new
configuration has read back whole, the record states it.

Uses [`AdoptionRecord`](remote-adopt.md#adoptionrecord), [`Transport`](usb.md#transport).

### `AdoptedKeeper`

```ts
interface AdoptedKeeper {
  readonly kind: 'adopted';
  /** The record, as `adoptRemote` made it or a sync last returned it; read back through `readAdoptionRecord` first. */
  readonly record: AdoptionRecord;
  /**
   * Keep the configuration that is about to be written, called once before a committed write with the bytes built,
   * so that whatever happens next the caller holds what the remote was being given, as `CompiledKeeper.keep`, and
   * with the record to keep from that moment on: the one given, stating the moment this build was made at,
   * `AdoptionRecord.builtAt`. An application stores it before it returns, since it is what finishes this write if the
   * application does not live to see the outcome.
   */
  readonly keep: (configuration: Uint8Array, record: AdoptionRecord) => void;
  /** Open the remote; absent, the one found is opened through the guarded transport. A test hands in a stand in. */
  readonly open?: () => Promise<{ readonly remote: HarmonyRemote; readonly productId: number }>;
}
```

**The keeper of a user's own remote**: its adoption record in place of a label of the libraries' list.
Every rail of a write stays as it is, and the record adds its own refusals on top of them, [`AdoptedConfigWrite`](#adoptedconfigwrite)
says which: the unit on the cable has to be the record's, by the same comparison the list's units take; its model
has to be one of [`ADOPTED_CONFIG_WRITE_MODELS`](#adopted_config_write_models) and its firmware build one whose write end was read, the build
refused before anything is opened. **It has to hold the configuration the record says it was left holding**, and
the blocks the write erases as the record has them; where it does not, the sync ends `differs` with nothing
written, unless the request asks to write it all the same, [`SyncRequest.whenTheRemoteDiffers`](#syncrequest), and the full
sequence, [`SyncRequest.checks`](#syncrequest), refuses it whatever that says. Asked to force, [`SyncRequest.force`](#syncrequest), either path
takes what the remote holds now as the record's backup, read as an adoption reads it, and writes through that. With
no backup, [`SyncRequest.noBackup`](#syncrequest), nothing is compared at all. No sync takes a backup of its own otherwise.

**What the record holds after a sync is the outcome's**, [`SyncOutcome.record`](#syncoutcome): every sync through a record ends with
the record to keep from then on, which states what the remote was left holding. The application replaces the one
it keeps with it, whatever the outcome. One whose write stopped part way is the same record, and **only the same
document built at the same moment, the same `sources.builtAt`, finishes it**: run again, that build is the bytes the
stopped write was sending, so the blocks it left part written are recognised as its own and written over. **The
record keeps that moment itself**, [`AdoptionRecord.builtAt`](remote-adopt.md#adoptionrecord): a committed sync states it in the record it hands
`keep` before anything is opened and in the record a write that began and did not end whole returns, and a sync
through a record that states one builds at it, whatever moment it is given, until a write is whole. So the same
document synced again through the record the application kept finishes a stopped write, with nothing kept beside
it. Another document built at that moment is other bytes, and once the stopped write had sent any of the bytes the
two differ in, the write finds a block that matches neither the record nor its build and is refused with the remote
as the stopped write left it.

**Not taken by a Harmony Touch**, whose record holds documents and whose sync is answered, [`AdoptedDocumentKeeper`](#adopteddocumentkeeper),
nor by a Harmony 300 or 350, whose record holds a file, [`AdoptedFileKeeper`](#adoptedfilekeeper).

Uses [`AdoptionRecord`](remote-adopt.md#adoptionrecord), [`HarmonyRemote`](usb.md#harmonyremote).

### `AdoptedWriteModelName`

```ts
type AdoptedWriteModelName = (typeof ADOPTED_WRITE_MODELS)[number];
```

A model a user's own remote is written on through its adoption record, one of [`ADOPTED_WRITE_MODELS`](#adopted_write_models).

Uses [`ADOPTED_WRITE_MODELS`](#adopted_write_models).

### `AdoptionAnswer` (type)

```ts
interface AdoptionAnswer {
  /** The model by the libraries' name, or undefined for a skin they give no name. */
  readonly model: string | undefined;
  /**
   * Whether a record of it can be taken: `adoptRemote` or `adoptFileBasedRemote` reads it, and for a Harmony Touch
   * `adoptTouch` takes it by a sync that changes nothing.
   */
  readonly adopt: boolean;
  /**
   * Whether a sync writes it through its record, as far as what was asked says: with no firmware build given, whether
   * its model is written on the builds `builds` lists; with one, whether it is one of them.
   */
  readonly write: boolean;
  /**
   * The firmware builds a remote of the model is written on through its record: for a write into flash the ones
   * whose write end was read, for a Harmony Touch the ones whose request names were read.
   */
  readonly builds: readonly string[];
  /**
   * **The firmware version the libraries support on the model**, `SUPPORTED_FIRMWARE`, which is the one an install puts
   * on; absent for a model with none. A remote reporting it runs the firmware on the list, as far as its version says;
   * that its image is that firmware byte for byte is the fingerprint's to say, which an install checks.
   */
  readonly supportedFirmware?: string;
  /**
   * **Whether the remote runs the supported firmware**, where a firmware build was given and the model has one: the two
   * compared by their numbers, since a remote may spell a version with a trailing part the list leaves out, a Harmony
   * 300 reporting "1.4.0" for the list's "1.4".
   */
  readonly runsSupportedFirmware?: boolean;
  /**
   * **Whether installing the supported firmware first would make the remote written**, on a `build-not-read` answer
   * alone: true where `supportedFirmware` is one of `builds`, so the way to a write is that firmware put on first;
   * false where it is not, or the model has none. An install on a user's own remote is not built, so this says what the
   * remote needs and not that the libraries can give it yet.
   */
  readonly installFirst?: boolean;
  /** Why not, where `adopt` or `write` is false: the first of the reasons that stops it. */
  readonly reason?: AdoptionReason;
  /** The same, in a sentence for the person whose remote it is. */
  readonly message?: string;
}
```

Whether a remote can be adopted and written through its record, and if not, why, [`adoptionAnswer`](#adoptionanswer)'s answer. Every
field is data an application acts on; `message` is a sentence for its user that names no command, path or switch.

Uses [`AdoptionReason`](remote-adopt.md#adoptionreason).

### `AttachedLearner`

```ts
interface AttachedLearner {
  readonly kind: 'attached';
  readonly found: FoundRemote;
  /** The name of the unit's record, a key of `LEARN_UNITS`; any other is refused before anything is opened. */
  readonly unit: string;
  /** The unit's identity block as its record holds it, which the rail compares the remote's with. */
  readonly permittedUnit: Uint8Array;
  /**
   * Open the remote; absent, the one found is opened as its model is learned on, `openHarmony` or
   * `openFileBasedRemote`. A test hands in a stand in. Called once, after the unit's name has passed.
   */
  readonly open?: () => Promise<Transport>;
}
```

**A remote on the cable to learn with**: the one [`listHarmony`](usb.md#listharmony) or [`listFileBasedRemotes`](usb.md#listfilebasedremotes) found, and the unit it is,
by the name of its record in `LEARN_UNITS` and the identity block that record holds. The model the unit is decides
how it is opened, and the remote found has to be of that kind, a remote of the file based family or not.

Uses [`FoundRemote`](usb.md#foundremote), [`Transport`](usb.md#transport).

### `AttachedRemote`

```ts
interface AttachedRemote {
  readonly kind: 'attached';
  readonly found: FoundRemote;
  readonly keeper: RemoteKeeper;
}
```

A remote found on the cable, [`listHarmony`](usb.md#listharmony), with what its keeper holds for it.

Uses [`FoundRemote`](usb.md#foundremote), [`RemoteKeeper`](#remotekeeper).

### `CompiledKeeper`

```ts
interface CompiledKeeper {
  readonly kind: 'compiled';
  /** The units this caller keeps records of, each with the names of its region reads. */
  readonly units: readonly ConfigWriteUnit[];
  /** Each unit's recorded identity, which the remote on the cable has to match by its own identity block. */
  readonly records: UnitRecords;
  /**
   * The read of the unit's configuration region as it is now, whole blocks from the region's base: its name, one of
   * the unit's `regions`, and its bytes. A write is refused where the remote does not hold exactly this.
   */
  readonly region: { readonly name: string; readonly bytes: Uint8Array };
  /**
   * Keep the configuration that is about to be written, called once before a committed write with the bytes built,
   * so that whatever happens next the caller holds what the remote was being given.
   */
  readonly keep: (configuration: Uint8Array) => void;
  /** Open the remote; absent, the one found is opened through the guarded transport. A test hands in a stand in. */
  readonly open?: () => Promise<{ readonly remote: HarmonyRemote; readonly productId: number }>;
}
```

The keeper of a remote whose configuration is written into flash: the records that say which unit it is, and the
read of what it held, which is both the backup and what every block is compared with before it is erased.

Uses [`ConfigWriteUnit`](#configwriteunit), [`UnitRecords`](#unitrecords), [`HarmonyRemote`](usb.md#harmonyremote).

### `DocumentKeeper`

```ts
interface DocumentKeeper {
  readonly kind: 'document';
  /** The label of the unit's record, refused unless it is one of the library's `TOUCH_SYNC_UNITS`. */
  readonly label: string;
  /** That unit's recorded identity, which the session compares the remote's serial with when it opens. */
  readonly permittedUnit: Uint8Array;
  /** The address each of the six configuration documents is asked at, by the document's name. */
  readonly addresses: Readonly<Record<string, string>>;
  /**
   * Make the folder the run is kept in, new or empty; called once, before a committed sync opens anything, and never
   * by a dry run, which keeps nothing. A function rather than a path, so that a dry run leaves no empty folder behind.
   */
  readonly folder: () => string;
  /**
   * Keep the set that is about to be delivered, called once before a committed sync opens anything, so that whatever
   * happens next the caller holds what the remote was being given. It holds the account's values, so it is kept
   * where the account's description is.
   */
  readonly keep: (set: TouchSet) => void;
  /** Open the Touch; absent, the one found is opened through the file protocol's guard. A test hands in a stand in. */
  readonly open?: () => Promise<Transport>;
}
```

The keeper of a remote that asks for documents and is answered, a Harmony Touch, the only model of a document family
there is: a second document family whose write path takes other things is a third arm, not a reason to widen this one.

**What it holds, and why each is the keeper's.** The unit's label and its recorded identity, because which unit may
be synced is the library's list and the identity is what the session compares the remote's serial with, as
[`answerTouchSync`](#answertouchsync) takes them. The account's addresses, because the documents a sync delivers are answered at the
addresses the remote asks by, and those name the account and the remote by number: they are read off a set the
remote held and kept with its other records, never in a document, and the codec's build neither needs nor holds
them, `touchSetOf`. And the folder, because the answerer keeps every request, every answer and every document the
remote hands up in it, before the next step: that is this path's journal of content, beside the journal of lines.

Uses [`TouchSet`](#touchset), [`Transport`](usb.md#transport).

### `FileKeeper`

```ts
interface FileKeeper {
  readonly kind: 'file';
  /** The unit's label, refused unless it is one of the library's `FILE_FAMILY_UNITS`, and where its record is kept. */
  readonly unit: FileFamilyUnit;
  /** That unit's recorded identity, which `/sys/guid` read off the remote has to match. */
  readonly permittedUnit: Uint8Array;
  /**
   * The copy of the configuration file the unit holds, as read or whole: a write is refused where the remote holds
   * a whole configuration that is neither this nor the one being written.
   */
  readonly backup: Uint8Array;
  /**
   * Keep the configuration that is about to be written, called once before a committed write opens anything, with the
   * bytes built, so that whatever happens next the caller holds what the remote was being given.
   */
  readonly keep: (configuration: Uint8Array) => void;
  /** Open the remote; absent, the one found is opened through the file protocol's guard. A test hands in a stand in. */
  readonly open?: () => Promise<Transport>;
}
```

The keeper of a remote that keeps its configuration as a file, a Harmony 300 or 350 of the libraries' list: the
unit's record, and the copy of the file the remote holds, which is both the backup and what the remote's file is
compared with before the open for writing erases it, `judgeCurrentContent`.

Uses [`FileFamilyUnit`](usb-types.md#filefamilyunit), [`Transport`](usb.md#transport).

### `learnCode`

```ts
async function learnCode(request: LearnRequest): Promise<LearnedCode>
```

**Learn a code from two presses that agree**, on a remote on the cable or a pretend one: the remote is told to listen,
the person presses the original remote's key, pointed at the Harmony's receiver, and again, until two presses agree.
Resolves with how it ended, [`LearnedCode`](#learnedcode), whatever that was; the capture is there on `agreed`. **A refusal by the
learn rail resolves too**, as the library's learn ends one: where the switches it needs are not set, or the unit or
build is not one it names, the outcome is `refused` with no session started, and the rail's own sentence is in the
journal.

Throws, the outcome told to `onEvent` first, as the library's learn throws: `LearnRunRefused` for a unit the library
does not name, a remote of the other protocol than its unit's model is learned on, a remote that is not that unit or
model, or a pretend remote of a model no unit of `LEARN_UNITS` is; any other error of the cable, after the session
was stopped. A pretend remote put together by hand is a `TypeError`.

Uses [`LearnRequest`](#learnrequest), [`LearnedCode`](#learnedcode).

### `LearnedCode`

```ts
interface LearnedCode {
  /** The model learned on, by the libraries' name for it: "Harmony 650". */
  readonly model: string;
  /** How it ended, for a person and for an application; the same as the last event. */
  readonly outcome: AgreedLearnOutcome;
  /**
   * The code kept, on `agreed`: what `recipe.codeOfCapture` takes, which makes it the code a device's command holds,
   * given with `recipe.setDeviceCommand`.
   */
  readonly capture?: LearnCapture;
}
```

What a learn came to.

Uses [`AgreedLearnOutcome`](usb-types.md#agreedlearnoutcome), [`LearnCapture`](usb-types.md#learncapture).

### `LearnRemote`

```ts
type LearnRemote =
  | AttachedLearner
  | AdoptedAttachedLearner
  | PretendRemote;
```

The remote a learn is asked of: one on the cable, a unit of the list or a person's own, or a pretend one.

Uses [`AttachedLearner`](#attachedlearner), [`AdoptedAttachedLearner`](#adoptedattachedlearner), [`PretendRemote`](#pretendremote-type).

### `LearnRequest`

```ts
interface LearnRequest {
  readonly remote: LearnRemote;
  /** False reads the remote and judges it, and sends nothing that is not a read: no session is started. */
  readonly commit: boolean;
  /** Every line of the learn's account, in order; required, as a sync's journal is. */
  readonly journal: (line: string) => void;
  /** Told each event as it happens, the outcome last. What it throws is dropped: a screen never stops a learn. */
  readonly onEvent?: (event: AgreedLearnEvent) => void;
  /** Stop the learn: inside a session through the session's own stop, between two by starting no further one. */
  readonly stop?: AbortSignal;
}
```

What a learn is given.

Uses [`LearnRemote`](#learnremote), [`AgreedLearnEvent`](usb-types.md#agreedlearnevent).

### `LiveSettingsReport`

```ts
type LiveSettingsReport =
  | { readonly found: readonly LiveSettingFound[]; readonly message?: string }
  | { readonly notRead: string };
```

**What a sync found changed on a Harmony One's Options**, [`SyncOutcome.liveSettings`](#syncoutcome): either the settings found, or
why none were read.

* `found`, every setting a person changed on the remote that the document states otherwise, [`LiveSettingFound`](remote.md#livesettingfound),
  with what the remote has once the document is written, never empty: where nothing differs the outcome carries no
  report. **[`takeLiveSettings`](remote.md#takelivesettings) takes the ones a person keeps into the document**, after which the same sync finds
  nothing to report for them.
* `message`, the same in a sentence for a person, where anything was found.
* `notRead`, why nothing was read: a build whose addresses nobody read, a backup that holds no configuration, or a
  read that failed.

Uses [`LiveSettingFound`](remote.md#livesettingfound).

### `PretendFailure`

```ts
type PretendFailure = SyncPhase | 'neighbour' | 'read';
```

What goes wrong in the next sync or the next read of a pretend remote, once. Each is a failure of the remote or the
cable, reported where the real path meets it, and the outcome says what the real path says a failure there leaves:

* `identify`: the remote does not answer when it is asked which unit it is. **This shows after `build`**, where both
  real paths open the remote, since the `identify` phase reads only what the remote says without being opened and
  cannot fail on the cable; it ends `failed` in `identify`, as [`SyncOutcome.phase`](#syncoutcome) says of that work, with the remote
  as it was.
* `check` and `build`: the document refused by its check or its build, `refused` and as it was. These two are the
  document's and not the remote's, and stand in for a document that fails them.
* `backup`: reading what the remote holds stops part way, `failed` in `backup` and as it was.
* `hand-over`, a Harmony Touch's: the remote stops answering while it hands its own changes up, `failed` in
  `hand-over` and `stopped-in-hand-over`.
* `write`: the remote stops answering part way through the write, `failed` in `write`: for flash `write-unfinished`,
  the block being written left erased, and the same sync run again finishes it, as on the real remote; for a Harmony
  Touch, once the sync has started, `stopped-after-hand-over`.
* `verify`: the last block written reads back erased, `failed` in `verify` and `read-back-failed`, and the same sync
  run again writes it.
* `restart`: the restart fails, `failed` in `restart` with the remote holding the new configuration,
  `restart-owed`, and a restart by hand asked.
* `neighbour`: the first erase of the write reaches the block beside it, `failed` in `write` and `neighbour-erased`,
  as `writeBlock` reports it on the real remote. For flash only; a Harmony Touch erases nothing, and a Harmony 300 or
  350 erases its whole file at once, so for those two it fails nothing.

**A Harmony 300 or 350** fails as its file write does: `write` with the file erased and written part way, `failed`
in `write` and `file-write-unfinished`; `verify` with every byte sent and the file read back otherwise, `failed` in
`verify` and `file-read-back-failed`; and `restart` as for flash. Any sync run again writes the file whole.
* `read`: the next read stops answering part way, after the windows the retries allow, as [`readConfig`](remote.md#readconfig) meets it.

The states are [`SYNC_STATES`](#sync_states)'; a restart withheld by a check, `restart-withheld`, has no stand in, since no model a
pretend remote is made of withholds one.

A phase a model's sync does not have is never entered, so failing in it fails nothing.

Uses [`SyncPhase`](#syncphase).

### `PretendOptions`

```ts
interface PretendOptions {
  readonly model: RecipeModel;
  /** What it holds to begin with; absent is a remote with no setup of ours, whose configuration region is erased. */
  readonly holds?: Recipe;
  /**
   * What the configuration it holds to begin with was built from, for a model whose configuration is written into
   * flash: the moment, which every stamp in it is taken from, and a catalogue for a device `holds` names and does not
   * carry. Absent, it is built at the first moment of 2026 with no catalogue, any moment before a sync's own being as good. A sync of the same document built at the same
   * moment then has nothing to write, and one built at another moment writes the blocks the stamps are in, as a remote
   * on the cable does.
   *
   * **For a Harmony Touch, the account its documents state**, `BuildSources.account`, which its adoption records and a
   * sync through that record builds with: absent, an account made up for pretend remotes, whose addresses are on
   * `example.invalid`. The documents it holds before any sync are built from `holds`, or from a document with no device
   * where `holds` is absent, when they are first asked for, by an adoption or a check of its record.
   */
  readonly heldSources?: BuildSources;
  /** Fail the next sync or read where this says, and that one only, `PretendFailure`. */
  readonly failIn?: PretendFailure;
  /**
   * **A remote changed since its adoption record was last written**, by another program or a hand on its own keys: a
   * sync to it ends `differs` with nothing written, as a sync through a record ends on a remote that differs, unless
   * the request asks to write it all the same, `SyncRequest.whenTheRemoteDiffers`, or, into flash, asks for the full
   * sequence, `SyncRequest.checks`, which refuses it; and `holdsWhatItsRecordSays` answers `differs` for it. Into flash
   * its stamp is what changed, so the fast compare reports its ranges up to the stamp, as the write path reports them.
   * It stays so until a committed sync writes it all the same. **A plain pretend remote is given no record**, so this is
   * how a screen of a remote that differs is built and tried with nothing attached; through a record,
   * `AdoptedPretendRemote`, a pretend remote also differs where a sync wrote something else to it since the record was
   * last written, without this.
   */
  readonly differs?: boolean;
  /**
   * A Harmony Touch's own abort: the next sync that reaches the write is aborted by the remote, which deletes what it
   * had gathered and keeps the set it held, `failed` with the remote as it was. Once, as `failIn` is.
   */
  readonly aborts?: boolean;
  /**
   * The power source a pretend Harmony Touch reports, `usb` when absent: on any other a sync is refused before the
   * remote is acted on, in a dry run and a commit alike, with the words the real check gives.
   */
  readonly powerSource?: TouchPowerSource;
  /**
   * How long it takes over each step, in milliseconds, so a screen can be watched moving; absent or 0 answers at once,
   * which is what a test wants. A number the caller picks: it is no measurement of any remote.
   */
  readonly stepMs?: number;
  /**
   * The identity block a read of it gives, `PretendRead.reader`, 64 bytes; absent, one made up for this pretend remote
   * alone, so two pretend remotes are two units.
   */
  readonly identity?: Uint8Array;
  /**
   * **The delays it has saved for itself**, as a Harmony 600, 650, 665 or 700 keeps them after Help held changed them:
   * each a key, which of the two delays and the value in tenths, as the remote's own store holds it. A sync reads them
   * before it writes and reports them, `SyncOutcome.savedDelays`; a sync that ends with the remote restarted on the new
   * configuration keeps only those a device of it reads back, as the remote's restore sweeps the rest at that start, and
   * keeps them all where the new configuration has no restore, as the empty one has none.
   * Ignored on a model that keeps no store.
   */
  readonly savedDelays?: readonly StoredDelay[];
  /**
   * **The battery it answers, in millivolts**, as the hardware feature read's battery detail answers on a remote on the
   * cable. A sync reads it before it writes and reports it judged, `SyncOutcome.battery`, on a Harmony One, 600, 650,
   * 665 or 700, and writes whatever it is, as a sync of a remote on the cable does. Absent, it answers none and a sync
   * reports none: a pretend remote has no cells, and a reading made up for it would be a number nobody measured.
   * Ignored on a Harmony 300, 350 or Touch.
   */
  readonly battery?: number;
  /**
   * **What it hears when it is asked to learn**, `learnCode`: the code a press of the original remote's key would give
   * its receiver, as a carrier in hertz and the flashes and pauses in microseconds, starting and ending with a flash,
   * the shape `recipe.codeOfCapture` takes. Every press is heard alike, so the first two agree. Absent, it hears a code
   * of its own: one frame of the NEC rhythm at 38 kHz, the same on every pretend remote, which stands for no device.
   */
  readonly heard?: PretendHeard;
  /**
   * **What a person changed on a pretend Harmony One's Options since it started**, which its data memory then holds in
   * place of what its configuration started it at: the screen's sounds, the touch panel's level 1 to 5, and the
   * Assistant's switch where the configuration it holds has an Assistant. Gone once a committed sync has written it,
   * since the restart that ends the write starts the new configuration. Ignored on every other model.
   */
  readonly changedOnRemote?: {
    readonly screenSounds?: boolean;
    readonly screenSensitivity?: number;
    readonly startupAssistant?: boolean;
  };
}
```

How a pretend remote behaves.

Uses [`RecipeModel`](config.md#recipemodel), [`Recipe`](config.md#recipe), [`BuildSources`](config.md#buildsources), [`PretendFailure`](#pretendfailure), [`TouchPowerSource`](usb.md#touchpowersource), [`StoredDelay`](config-types.md#storeddelay), [`PretendHeard`](#pretendheard).

### `PretendRead`

```ts
interface PretendRead {
  /**
   * What a read takes and what an adoption takes besides, the identity block: `adoptRemote(read.reader, read.profile)`
   * adopts a pretend remote as it adopts one on the cable. A pretend Harmony One also answers a read of its data memory,
   * as it holds it right after it started on what it holds, `readOneLiveSettings`; any other model throws there.
   */
  readonly reader: AdoptionReader & LiveSettingsReader;
  readonly profile: RemoteProfile;
}
```

A read of a pretend remote, as [`readConfig`](remote.md#readconfig) takes one: the reader its commands go to, and the profile of the
remote's model, which says where its configuration starts. `readConfig(read.reader, read.profile, options)` then
reads it as it reads a remote on the cable, with the same progress, the same checks and the same failures.

Uses [`AdoptionReader`](remote-adopt.md#adoptionreader), [`LiveSettingsReader`](remote.md#livesettingsreader), [`RemoteProfile`](remote.md#remoteprofile).

### `PretendRemote` (type)

```ts
interface PretendRemote {
  readonly kind: 'pretend';
  readonly model: RecipeModel;
  /**
   * The document whose configuration it holds whole: the one last synced to it, or the one it was made with; undefined
   * when it holds none of ours, and after a write that stopped part way, which leaves it holding a part of each.
   */
  readonly holds: () => Recipe | undefined;
}
```

A remote that is not there: an application syncs to it and reads it as it would a remote on the cable, and it
answers with the events, the outcomes and the words a remote on the cable gives, its failures included, so every
screen of a sync and a read can be built and tried with nothing attached. Made by [`pretendRemote`](#pretendremote) and by nothing
else: an object put together to look like one is refused.

**What it holds**, for as long as the object lives: for a model whose configuration is written into flash, the
bytes of the configuration last written to it, which a sync compares by erase block as the real write does and a
read reads back; for a Harmony 300 or 350, the file last put on it; for a Harmony Touch, the document last synced and
the documents that sync delivered, each under the tag it was answered with, which an adoption of it records and a
sync through that record compares, [`AdoptedPretendRemote`](#adoptedpretendremote). So [`holdsWhatItsRecordSays`](remote-adopt.md#holdswhatitsrecordsays) answers `differs` for a
pretend remote a sync wrote another document to since its record, as it does for one on the cable.

Uses [`RecipeModel`](config.md#recipemodel), [`Recipe`](config.md#recipe).

### `RemoteKeeper`

```ts
type RemoteKeeper =
  | CompiledKeeper
  | FileKeeper
  | DocumentKeeper
  | AdoptedKeeper
  | AdoptedFileKeeper
  | AdoptedDocumentKeeper
  | UnrecordedKeeper;
```

What a sync to an attached remote needs that only whoever keeps the remote holds: an application keeps them with
its user's own data. **None of it is a permission**: which units may be written
is the library's list, [`CONFIG_WRITE_UNITS`](#config_write_units), `FILE_FAMILY_UNITS` or [`TOUCH_SYNC_UNITS`](#touch_sync_units), and a label outside it is
refused; a user's own remote is written through its adoption record, whose refusals are the library's too, or with
no record at all, [`UnrecordedKeeper`](#unrecordedkeeper), whose checks of the model and the firmware are the library's as well.

**A union by the way the configuration reaches the remote**, because a flash write, a file put on the remote and an
answered sync need different things of a keeper: the flash write compares every block with a read of what the
remote held and identifies the unit among several records; the file write compares the remote's file with the copy
the keeper holds and identifies the one unit by its record; a Harmony Touch's answerer reads nothing back, compares
the one unit's serial, and keeps its whole run in a folder. A keeper of another way than the remote found is refused
by name before anything is opened. **A user's own remote has a kind of each way**, [`AdoptedKeeper`](#adoptedkeeper) for a write into
flash, [`AdoptedFileKeeper`](#adoptedfilekeeper) for a file and [`AdoptedDocumentKeeper`](#adopteddocumentkeeper) for a Touch's answered sync: its adoption record in
place of the list's labels, records and region read, label, unit and file, or label, unit and addresses. **A remote
of the model with no record**, [`UnrecordedKeeper`](#unrecordedkeeper), is a write into flash's alone so far.

Uses [`CompiledKeeper`](#compiledkeeper), [`FileKeeper`](#filekeeper), [`DocumentKeeper`](#documentkeeper), [`AdoptedKeeper`](#adoptedkeeper), [`AdoptedFileKeeper`](#adoptedfilekeeper), [`AdoptedDocumentKeeper`](#adopteddocumentkeeper), [`UnrecordedKeeper`](#unrecordedkeeper).

### `SyncAttention`

```ts
type SyncAttention =
  | 'do-not-unplug'
  | 'safe-to-unplug'
  | 'restarting'
  | 'restart-by-hand';
```

What a person must do or leave while a sync runs.

### `SyncEnding`

```ts
type SyncEnding = (typeof SYNC_ENDINGS)[keyof typeof SYNC_ENDINGS][number];
```

One ending of [`SYNC_ENDINGS`](#sync_endings), of either kind of remote.

Uses [`SYNC_ENDINGS`](#sync_endings).

### `SyncEvent`

```ts
type SyncEvent =
  | { readonly kind: 'phase'; readonly phase: SyncPhase }
  | { readonly kind: 'progress'; readonly phase: SyncPhase; readonly done: number; readonly total: number }
  | { readonly kind: 'attention'; readonly attention: SyncAttention; readonly message: string }
  | { readonly kind: 'outcome'; readonly outcome: SyncOutcome };
```

One thing a sync reports. A screen needs no more than the latest of each kind.

Uses [`SyncPhase`](#syncphase), [`SyncAttention`](#syncattention), [`SyncOutcome`](#syncoutcome).

### `SyncOutcome`

```ts
interface SyncOutcome {
  /** How it ended: one of `SYNC_ENDINGS`' results, each described there. */
  readonly result: SyncEnding['result'];
  /** The remote as the sync left it: untouched, holding the new configuration, or needing its recovery route. */
  readonly remote: SyncEnding['remote'];
  /** Why, in a sentence, for every result but `written`. */
  readonly message?: string;
  /**
   * **The phase a failure happened in**, on a `failed` outcome and on no other, and `message` is worded for that
   * phase: a write that stopped part way, a read back that did not come back as written, a restart that failed or was
   * withheld, a hand over that was refused, an answer that never came. It is the phase last entered, but for two pieces
   * of work done outside the phase they belong to: the remote is opened and asked which unit it is once the document is
   * built, on both kinds of remote, and a failure there is `identify`'s; and on a write into flash the check that can
   * withhold the restart runs after the read back and before the restart phase is entered, and a restart it withheld
   * is `restart`'s.
   */
  readonly phase?: SyncPhase;
  /**
   * **What the remote was left needing**, on a `failed` outcome that leaves it needing something done: one of
   * `SYNC_STATES`, which says what is true of the remote, whether it may be unplugged and what puts it right.
   */
  readonly state?: SyncState;
  /**
   * **The activities the build left out, and why**, in the document's order: each one the document switches
   * off, `reason: 'switched-off'`, and each one that uses no device, `reason: 'no-device'`. On every outcome reached
   * after the build, whatever it was, and absent where every activity takes part or the sync ended before the build.
   * Stated on the outcome, the one event a screen is sure to show, since what the remote holds afterwards cannot say it: an activity left out is simply not there. The build's own result says the same,
   * `Built.leftOut`, and the journal has a line of it.
   */
  readonly leftOut?: readonly LeftOutActivity[];
  /**
   * **The names the build cut short**, each device's or activity's name a place on the remote's screen draws as the
   * longest start of it that fits with `..` after it, by owner, id, the whole name, the place and the lines drawn. On
   * every outcome reached after the build, and absent where every name is drawn whole or the sync ended before the
   * build. Stated on the outcome for the reason `leftOut` is: the document keeps the whole name, so the person sees on
   * the remote what the document does not say. The build's own result says the same, `Built.cutNames`, and the journal
   * has a line of each.
   */
  readonly cutNames?: readonly CutName[];
  /**
   * **The adoption record to keep from now on**, on every outcome of a sync through a record, `AdoptedKeeper`,
   * `AdoptedFileKeeper` or `AdoptedDocumentKeeper`: the record the sync was given, with what the remote was left holding where the sync left it holding a
   * new configuration whole, `written` or a restart owed or withheld, and the record as it was otherwise. The
   * application replaces the record it keeps with this one, whatever the result. **And on a sync with no record whose
   * keeper asked for one**, `UnrecordedKeeper.record`, once the sync left the remote holding the new configuration
   * whole: a record of that remote whose backup is what it holds then, through which the next sync can go. On no other
   * outcome.
   */
  readonly record?: AdoptionRecord;
  /**
   * **The delays the remote had saved for itself**, read off it before anything was written, on the Harmony 600, 650,
   * 665 and 700, whose Help held changes a device's delays on the remote and keeps them in a store of its own that a
   * write does not touch. On every outcome reached after the remote was opened and identified, and absent before that
   * and on every other model. `SavedDelaysReport` says what each one is and what becomes of it.
   */
  readonly savedDelays?: SavedDelaysReport;
  /**
   * **The remote's battery, read off it before anything was written**, and judged against the remote's own two tests,
   * `BatteryJudgement`: the level the new configuration's curve gives the reading, with the reading at or below which
   * that level falls to 2, where the remote starts warning, and the cut off below which the build the remote runs takes
   * a sleep of its own, on the Harmony One with its charger absent and on the 600, 650, 665 and 700 off its cable by the
   * image. On the Harmony One on 3.4 and the Harmony 600, 650, 665 and 700 on 0.2, 0.4, 0.5 and 2.8, the builds
   * whose answer to the read is read, on every outcome reached after the remote was opened and identified, in a dry run
   * as in a commit; absent before that, on any other build or model, where the read failed, and on a Harmony 300, 350
   * or Touch.
   *
   * **Data, never a refusal**: a sync writes whatever the reading, `low` and `below cut off` included. No client of
   * Logitech's applies a threshold before a sync and nothing read says a write fails on a low battery, so what to tell
   * a person, and whether to go on, is the application's. A dry run's outcome carries it, which is where an application
   * that warns before writing finds it.
   */
  readonly battery?: BatteryJudgement;
  /**
   * **What a person changed on the remote's own Options**, read off it before anything was written, on the Harmony One,
   * which keeps what a person sets there in its data memory until its next start: every setting the remote holds
   * otherwise than its configuration started it at and the document states, `LiveSettingsReport`. On every outcome
   * reached after the remote was opened and identified, in a dry run as in a commit, where a change was found or the
   * settings could not be read; absent where nothing differs, before the remote was identified and on every other
   * model.
   */
  readonly liveSettings?: LiveSettingsReport;
}
```

How a sync ended, and what state it left the remote in, which is what a person needs to know first.

**For a Harmony Touch**: `written` when the remote finished, which it does only after it has committed what it was
answered, so it holds the new set (nothing is read back: the answerer has no read back, and the remote's own commit
is the check); `refused` with the remote `as-before` for every refusal before the first request that acts on it,
the gate, a power source but `usb` and the provisioning read among them; `failed` with the remote `needs-recovery` for a refusal after it,
with the state it was left in, `stopped-in-hand-over` or `stopped-after-hand-over`, which says what an abort would
cost there; and `failed` with the remote `as-before` when the remote itself aborted, since an abort deletes what it
had gathered and reloads the set it held. **`nothing-to-write` is never a Touch's outcome**: what the remote holds
can be told only by asking it, a request the answerer does not send, and a sync whose every answer turns out 304 has
still handed the remote's own changes up and committed, so it is `written`.

**Words for a person, data for an application.** `message` is a sentence to show and names no command, script, path
or switch, since an application's user has none of them; what an application acts
on is `result`, `remote`, `phase` and `state`.

Uses [`SyncEnding`](#syncending), [`SyncPhase`](#syncphase), [`SyncState`](#syncstate), [`LeftOutActivity`](config.md#leftoutactivity), [`CutName`](config.md#cutname), [`AdoptionRecord`](remote-adopt.md#adoptionrecord), [`SavedDelaysReport`](remote-types.md#saveddelaysreport), [`BatteryJudgement`](remote.md#batteryjudgement), [`LiveSettingsReport`](#livesettingsreport).

### `SyncPhase`

```ts
type SyncPhase =
  | 'identify'
  | 'check' | 'build'
  | 'backup'
  | 'hand-over'
  | 'write' | 'verify' | 'restart';
```

What a sync is doing, in the order it does it; a model's sync leaves out the phases it has no use for. A sync of a
configuration written into flash or put on a Harmony 300 or 350 as a file runs `identify`, `check`, `build`, `backup`,
`write`, `verify` and `restart`; a sync of a Harmony Touch runs `identify`, `check`, `build`, `hand-over` and `write`, and has no read back and no restart:
the remote commits what it gathered itself and goes on running, and the answerer reads nothing back.

### `SyncRemote`

```ts
type SyncRemote =
  | AttachedRemote
  | PretendRemote
  | AdoptedPretendRemote;
```

The remote a sync writes: one found on the cable, a pretend one, or a pretend one through a user's own adoption
record. Which unit an attached remote is, is read off the remote itself; a caller cannot state it.

Uses [`AttachedRemote`](#attachedremote), [`PretendRemote`](#pretendremote-type), [`AdoptedPretendRemote`](#adoptedpretendremote).

### `SyncRequest`

```ts
interface SyncRequest {
  readonly document: Recipe;
  readonly remote: SyncRemote;
  /**
   * What a build reads beyond the document: the catalogue for a device whose definition it does not carry, and the
   * moment it is built at, which every stamp in the configuration is taken from. **A sync run again after one
   * that failed part way is given the same moment**: the remote then holds a part of that build, and the write
   * recognises a block it left unfinished only against the same bytes.
   *
   * **A Harmony Touch's build also needs `account`**, the identifiers its documents carry, and refuses without it;
   * its documents take no stamp from the moment, so for a Touch the moment changes nothing. The addresses the
   * documents are answered at are the account's too, and are the keeper's, `DocumentKeeper.addresses`, since the
   * build neither needs nor holds them. **Through an adoption record the account is the record's by default**,
   * `AdoptedDocumentKeeper`: read off the Context and the device list the record holds the bodies of, so a sync of a
   * user's own Touch needs no account handed in; one given here is taken instead.
   */
  readonly sources: BuildSources;
  /** False runs everything up to the first write and sends nothing that changes the remote. */
  readonly commit: boolean;
  readonly onEvent: (event: SyncEvent) => void;
  /** Every line the write path prints, in order; required, as the write paths require it. */
  readonly journal: (line: string) => void;
  /**
   * Ask the sync to stop; honoured up to the first write, and a sync that has begun to write runs to its end. On a
   * Harmony Touch, honoured up to the moment the remote is opened and not after, `syncAttachedTouch` says why.
   */
  readonly stop?: AbortSignal;
  /**
   * **The identifiers the remote's earlier configuration gave the devices the document kept from it**, as a takeover
   * found them, `TakenOver.formerIdentifiers`: so a delay the remote saved under one is reported by the document's device,
   * `SyncOutcome.savedDelays`, rather than under its key alone. Read on the Harmony 600, 650, 665 and 700 only, and never
   * built into the configuration.
   */
  readonly formerIdentifiers?: readonly FormerIdentifier[];
  /**
   * **How a write into flash through an adoption record makes sure the remote holds what the record says** before it
   * erases anything, `AdoptedConfigWrite.checks` on `writeConfiguration`. `fast`, the default, reads the few bytes
   * that say which configuration the remote holds and compares them with the record, and where they differ does what
   * `whenTheRemoteDiffers` says; `full` compares every block of the configuration the record holds and refuses a remote
   * that differs. After the first erase, `fast` reads back each block it wrote and not the whole configuration again,
   * so the `verify` phase reads nothing. Read only through an adoption record into flash: a unit of the libraries'
   * list, a Harmony 300 or 350 and a Harmony Touch are written as they always are. Not read with `noBackup`.
   */
  readonly checks?: 'full' | 'fast';
  /**
   * **What a sync through an adoption record does with a remote that does not hold what its record says**: `stop`, the
   * default, ends the sync `differs` with nothing written, so the application can offer the person a backup first and
   * decide; `write` writes it all the same. **No sync takes a backup of its own**: the backup is the adoption's,
   * `adoptRemote`, `adoptFileBasedRemote` or `adoptTouch`, a call of its own, and whether the remote still holds what
   * its record says is asked beforehand of `holdsWhatItsRecordSays`, which reads only.
   *
   * * **Into flash**, on the fast path, `checks`: with `write`, the blocks the write lands in are read off the remote
   *   and the bytes past the new configuration in a block it erases are written back as they were, so nothing outside
   *   the configuration changes; the record returned states what the remote then holds. The full sequence refuses a
   *   remote that differs whatever this says.
   * * **A Harmony 300 or 350**: with `write`, a remote holding a whole configuration that is neither the record's nor
   *   the one being written is written over.
   * * **A Harmony Touch**: with `write`, the record's tags are not compared, and the remote's own changes it hands up
   *   are committed as on any sync, then the set is answered over them.
   *
   * Read only through an adoption record: a sync to a unit on the libraries' own lists of writable units is written as
   * it always is. The unit on the cable is held to the record's identity whatever this says. Into flash, `force` and
   * `noBackup` each take its place where given.
   */
  readonly whenTheRemoteDiffers?: 'stop' | 'write';
  /**
   * **Force a remote that differs from its record**: where a sync through an adoption record compares the remote with
   * its record and would stop because they differ, it takes a fresh read of the remote as the compare base and goes on.
   * Where the remote holds what its record says, it changes nothing, and `whenTheRemoteDiffers` is not read with it.
   *
   * * **Into flash**, on the fast path or the full sequence: the remote is read as an adoption reads it, `adoptRemote`,
   *   the whole region twice with the unit's identity, refused unless the two reads agree and the unit and model are
   *   the record's; that read is the record's backup in place of the one it held, and the sync goes on through it,
   *   comparing the remote with it as `checks` says.
   * * **A Harmony 300 or 350**: its configuration file is read as an adoption reads it, `adoptFileBasedRemote`, twice
   *   and held to the record's unit and model, becomes the record's backup, and the file is written through it.
   * * **A Harmony Touch**: its own changes handed up and the tags it reports are not held against the record, a change
   *   handed up that the set also holds is answered by the set, and once the sync finished the documents as the remote
   *   held them when the sync down began, by tag and with the bodies it handed up, are the record's backup where they
   *   differed, `recordWithFoundDocuments`, since no read hands a Touch's documents back.
   *
   * A committed sync into flash or onto a Harmony 300 or 350 hands the keeper the record with the fresh backup before
   * anything is written, `AdoptedKeeper.keep` or `AdoptedFileKeeper.keep`, and every outcome after it carries it,
   * `SyncOutcome.record`; a dry run reads and compares the same and returns the record it was given. For a remote a
   * person synced from Logitech's software since the record was written, which would otherwise have to be adopted
   * again before the sync. Not read with `noBackup`, which compares nothing.
   */
  readonly force?: boolean;
  /**
   * **No backup**: where a sync through an adoption record reads what the remote holds before it changes it, that read
   * and the comparison with the record are skipped, and every read back of what is written stays.
   *
   * * **Into flash**: neither the record's copy nor the remote's identity is compared, and no block is read to
   *   compare; every block the new configuration lands in is erased and written, the bytes past the configuration in
   *   its last block read first and written back as the remote held them, and each block read back as it is written,
   *   as on the fast path. `checks` and `whenTheRemoteDiffers` are not read.
   * * **A Harmony 300 or 350**: the configuration file is not read before the open for writing erases it, and so not
   *   judged against the record; the identity file and `/sys/guid` are read and judged as ever, and the file written
   *   is read back whole. `whenTheRemoteDiffers` is not read.
   * * **A Harmony Touch**: its answered sync reads no backup before it acts on the remote, so there is nothing to skip,
   *   and the sync runs as it does without the option.
   *
   * The record returned states what the remote then holds in what was written, over the backup it already had; past
   * the blocks written into flash it keeps the copy it had, since nothing read what the remote holds there. For a bench
   * unit, or a person who chooses it: the backup is what a write that stops part way is put back from, and here nothing
   * is. `force` is not read with it.
   */
  readonly noBackup?: boolean;
}
```

What a sync is given.

Uses [`Recipe`](config.md#recipe), [`SyncRemote`](#syncremote), [`BuildSources`](config.md#buildsources), [`SyncEvent`](#syncevent), [`FormerIdentifier`](config-types.md#formeridentifier).

### `SyncState`

```ts
type SyncState = keyof typeof SYNC_STATES;
```

One state of [`SYNC_STATES`](#sync_states).

Uses [`SYNC_STATES`](#sync_states).

### `UnrecordedKeeper`

```ts
interface UnrecordedKeeper {
  readonly kind: 'unrecorded';
  /**
   * Keep the configuration that is about to be written, called once before a committed write with the bytes built, as
   * `CompiledKeeper.keep`.
   */
  readonly keep: (configuration: Uint8Array) => void;
  /** Read the whole region before the first erase, so the outcome hands back a record of what the remote holds after. */
  readonly record?: boolean;
  /** Open the remote; absent, the one found is opened through the guarded transport. A test hands in a stand in. */
  readonly open?: () => Promise<{ readonly remote: HarmonyRemote; readonly productId: number }>;
}
```

**The keeper of a remote with no record of it**: a remote of the document's model that was never taken in, written
after a check of its model and its firmware alone. A document is built for a model and not for a unit, so any remote
of that model takes it; an adoption, [`adoptRemote`](remote-adopt.md#adoptremote), is a step of its own a person may choose, and never one this
needs. Taken by a sync of a model whose configuration is written into flash, the Harmony One, 600, 650, 665 and 700,
[`ADOPTED_CONFIG_WRITE_MODELS`](#adopted_config_write_models); a sync of any other model refuses it before anything is opened, as not built yet.

**What the write checks and reads in place of a record** is [`UnrecordedConfigWrite`](#unrecordedconfigwrite)'s: the remote has to state the
document's model by its skin and a firmware build whose write end was read, refused before anything is sent; and
with no copy of what the remote holds, the blocks the write lands in are read off it before the first erase, and only
those that differ are written, with the full sequence's reads around each erase and after the last. Which unit it is,
is not asked. The request's `checks`, `whenTheRemoteDiffers`, `force` and `noBackup` are a record's and not read here.

**What the sync hands back**: with `record`, the whole region a write may reach is read before the first erase, and
once the new configuration is whole on the remote the outcome carries an adoption record of what it holds,
[`SyncOutcome.record`](#syncoutcome), which the next sync can go through as [`AdoptedKeeper`](#adoptedkeeper). Without it nothing but the blocks the
write lands in is read, and no record is handed back.

Uses [`HarmonyRemote`](usb.md#harmonyremote).

## Reading one stored document back off a Harmony Touch

A resource put that names the document and carries none, the document taken from the next request list and the put cleared. A write on the cable, since the put gives the document's index entry the tag it carries and queues itself, so it is here and not on `./read`; and the clearing answer alone, for a read back that stopped after its put.

### `clearTouchReadBack`

```ts
async function clearTouchReadBack(
  run: Omit<TouchReadBackRun, 'tag' | 'keep' | 'report'> & Pick<TouchReadBackOptions, 'keep'>,
): Promise<string>
```

**The clearing answer alone**, for a read back that stopped after its put: 200 for the address through the answer
write, behind the same switches and unit. An answer finds a queued put by its address, handed over or not, and runs
nothing for one queued this way; for an address with nothing queued it finds nothing and does nothing. The address
is held to the read back's forms, so this clears nothing but a read back's put.

Uses [`TouchReadBackRun`](#touchreadbackrun), [`TouchReadBackOptions`](#touchreadbackoptions).

### `readBackTouchDocument`

```ts
async function readBackTouchDocument(run: TouchReadBackRun): Promise<TouchReadBack>
```

**Read one stored document back off a Harmony Touch, from the switches to the closed transport.** The switches and
the label first, [`assertTouchSyncAllowed`](#asserttouchsyncallowed) and [`TOUCH_SYNC_UNITS`](#touch_sync_units), so a read back needs exactly what a sync needs
and no flag of its own; the line judged before anything is opened; then the Touch opened, its power source read
through the read only route, a session over the unit, `readBackOnSession`, and the transport closed whatever
happened.

Uses [`TouchReadBackRun`](#touchreadbackrun), [`TouchReadBack`](#touchreadback).

### `TouchReadBack`

```ts
interface TouchReadBack {
  readonly address: string;
  /** Which document the address names, as the rail names it. */
  readonly document: string;
  readonly tag: string;
  /** The document as the request list handed it over, JSON and then URL encoded, as the remote's encoder wrote it. */
  readonly handedOver: string;
  /** The same, decoded and parsed. */
  readonly resource: unknown;
  /** `getconfighash`'s tags before and after, which are the same. */
  readonly configHash: string;
}
```

What a read back gives: the document as the remote stores it, and the tag it holds it under.

### `TouchReadBackExchange`

```ts
interface TouchReadBackExchange {
  readonly n: number;
  readonly what: string;
  readonly line: string;
  readonly answer: string;
  readonly announcement?: string;
}
```

One request of a read back and its answer, as `keep` is handed them.

### `TouchReadBackOptions`

```ts
interface TouchReadBackOptions {
  /** A session on the Touch, `openTouchRequestSession`, which has read the identity file and checked the unit. */
  readonly session: TouchRequestSession;
  /** The power source, read before the session opened, `readTouchPowerSource`. */
  readonly powerSource: TouchPowerSource;
  /** The stored document's address, in the form the remote asks for it. */
  readonly address: string;
  /** The tag the remote holds it under, which the put gives it again. */
  readonly tag: string;
  /**
   * The tags the remote is held to hold, by document, as an adoption record states them. **When it names the four
   * `getconfighash` reports, the answer has to be exactly theirs joined in its order**, which pins the tag of each:
   * without it the check is only that the tag is among the four, so another of the four documents' tags would pass
   * for this one. When it names this document, its tag has to be `tag`.
   */
  readonly held?: Readonly<Record<string, string | undefined>>;
  /**
   * Take up a read back that stopped after its put: nothing is put, the request list has to hand over the put
   * still queued for the address, and the rest is the same. The queue is not held to be empty first, since the
   * put is in it.
   */
  readonly resume?: boolean;
  /** One line per step, as it happens. */
  readonly report?: (line: string) => void;
  /**
   * Every exchange as it happens, before anything is made of it: its number, what it was, the line sent and the
   * answer. The script keeps each in the run's folder.
   */
  readonly keep?: (exchange: TouchReadBackExchange) => void;
}
```

What `readBackOnSession` takes.

Uses [`TouchRequestSession`](usb-types.md#touchrequestsession), [`TouchPowerSource`](usb.md#touchpowersource), [`TouchReadBackExchange`](#touchreadbackexchange).

### `TouchReadBackRefusal`

```ts
class TouchReadBackRefusal extends Error {}
```

A refusal before anything that acts was sent: the remote is as it was.

### `TouchReadBackRun`

```ts
interface TouchReadBackRun extends Omit<TouchReadBackOptions, 'session' | 'powerSource'> {
  /** The label of the unit's record; refused unless it is one of `TOUCH_SYNC_UNITS`. */
  readonly label: string;
  /** That record: the identity the session compares the Touch on the cable with. */
  readonly permittedUnit: Uint8Array;
  /** Open the Touch, `openFileBasedRemote` for the script; called once the switches have passed. */
  open(): Promise<Transport>;
  /** The session's own lines. */
  readonly log?: (line: string) => void;
}
```

What [`readBackTouchDocument`](#readbacktouchdocument) needs: what `readBackOnSession` takes but the session and the power source.

Uses [`TouchReadBackOptions`](#touchreadbackoptions), [`Transport`](usb.md#transport).

### `TouchReadBackStopped`

```ts
class TouchReadBackStopped extends Error {
  /** What clears the queued put. */
  readonly recovery: string;
  constructor(message: string, recovery: string);
}
```

A stop after the put was sent: the put may still be queued on the remote, which the message says, with the step
that clears it, `recovery`.

## Syncing a document

The one function an application writes a remote through, for every model, reporting as events, and a pretend remote to run it against, which a read of a configuration, [`readConfig`](remote.md#readconfig) on the main entry, reads through [`pretendReader`](#pretendreader). Built to a pretend remote and to an attached remote of the same models: a Harmony One, 600, 650 or 700, over [`writeConfiguration`](#writeconfiguration), a Harmony 300 or 350, over `writeFileFamilyConfiguration` on `@freeharmony-sdk/usb/write`, and a Harmony Touch, over [`answerTouchSync`](#answertouchsync); for a document of any other model it refuses by name, as not built yet. The keeper is one kind per way the configuration reaches the remote: [`CompiledKeeper`](#compiledkeeper) for a write into flash, [`FileKeeper`](#filekeeper) for a file put on the remote, [`DocumentKeeper`](#documentkeeper) for an answered sync. What a remote holds is read by one function whatever the model, [`readHeld`](#readheld), of a remote on the cable and of a pretend one; it reads only, and stands here beside the pretend remote it reads, whose own module the sync is. What a failed sync leaves a remote needing is a state of a closed list, [`SYNC_STATES`](#sync_states), with what is true of the remote, whether it may be unplugged and what puts it right, so an application acts on data rather than on a sentence. Whether that sync is there for a document's model is [`syncIsBuilt`](#syncisbuilt), asked before a sync is offered. A user's own remote is synced through its adoption record, [`AdoptedKeeper`](#adoptedkeeper), for a Harmony 300 or 350 [`AdoptedFileKeeper`](#adoptedfilekeeper), or for a Harmony Touch [`AdoptedDocumentKeeper`](#adopteddocumentkeeper), and every such sync ends with the record to keep; a remote of a model whose configuration is written into flash that was never taken in is synced with no record, [`UnrecordedKeeper`](#unrecordedkeeper), after a check of its model and its firmware; which models are written that way is [`ADOPTED_WRITE_MODELS`](#adopted_write_models), and whether a remote can be adopted and written, and why not, is [`adoptionAnswer`](#adoptionanswer), asked before trying.

A pretend remote standing behind an adoption record's keeper, so a sync through a record runs with nothing attached, and what a pretend remote hears when it is asked to learn.

### `ADOPTED_WRITE_MODELS`

```ts
const ADOPTED_WRITE_MODELS = [...ADOPTED_CONFIG_WRITE_MODELS, 'Harmony Touch', ...ADOPTED_FILE_WRITE_MODELS] as const
```

**The models a sync writes a user's own remote of through its adoption record**: those whose configuration is
written into flash, [`ADOPTED_CONFIG_WRITE_MODELS`](#adopted_config_write_models), the Harmony Touch, whose sync is answered, `TOUCH_SYNC_MODELS`,
and the Harmony 300 and 350, whose configuration is put on them as a file, `ADOPTED_FILE_WRITE_MODELS`. Every other
adoptable model is adopted and not written yet, [`adoptionAnswer`](#adoptionanswer) says which.

### `AdoptedPretendRemote`

```ts
interface AdoptedPretendRemote {
  readonly kind: 'adopted-pretend';
  readonly pretend: PretendRemote;
  readonly keeper:
    | AdoptedKeeper
    | AdoptedFileKeeper
    | AdoptedDocumentKeeper;
}
```

**A pretend remote with a user's own adoption record standing in front of it**, so a sync through a record runs end
to end with nothing attached: the same keeper an application hands a sync of the remote on the cable, [`AdoptedKeeper`](#adoptedkeeper)
for a configuration written into flash, [`AdoptedFileKeeper`](#adoptedfilekeeper) for a Harmony 300 or 350 and [`AdoptedDocumentKeeper`](#adopteddocumentkeeper) for
a Harmony Touch, with the pretend remote in place of the one found. The record is judged as a sync of a remote on
the cable judges it, by the same function: read back whole, of a model and a firmware build a sync writes through a
record, holding what the model's way takes, and of the skin the document is for and the pretend remote reports. Then
the pretend remote is held to the record's unit by its identity block, `assertUnitIsPermitted`, the comparison the
write paths make, and compared with what the record says it holds, its bytes against the record's copy or, for a
Harmony Touch, the tags of its documents against the record's. **Every such sync ends with the record to keep**,
[`SyncOutcome.record`](#syncoutcome), as one of the remote on the cable does: stating the build's moment once a committed write into
flash has begun, [`AdoptionRecord.builtAt`](remote-adopt.md#adoptionrecord), and what the pretend remote holds once its new configuration is whole.

**What the keeper is asked, and what it is not.** `keep` is called where a sync of the remote on the cable calls it,
once before a committed write, with what is about to be written. `open` is never called, whatever it holds: the
pretend remote is the remote, so nothing a keeper names is opened and no switch is needed, as for any pretend sync. A
Harmony Touch's `folder` is not asked either, since a pretend remote keeps no run of requests and answers to put in
one. Made by an application as an object literal, as [`AttachedRemote`](#attachedremote) is; the pretend remote inside it is still one
[`pretendRemote`](#pretendremote) made, and one put together by hand is refused with a `TypeError`.

Uses [`PretendRemote`](#pretendremote-type), [`AdoptedKeeper`](#adoptedkeeper), [`AdoptedFileKeeper`](#adoptedfilekeeper), [`AdoptedDocumentKeeper`](#adopteddocumentkeeper).

### `adoptionAnswer`

```ts
function adoptionAnswer(asked: {
  readonly skin: number | undefined;
  readonly firmware?: string;
  readonly identity?: Uint8Array;
}): AdoptionAnswer
```

**Whether a remote can be adopted and written, and if not, why**, asked before trying: of a remote
found on the cable by the skin it enumerates with, [`skinId`](usb.md#skinid) of its release, before anything is opened; of an
adopted one by its record's skin and firmware build, which is how a sync judges it.

* `model-not-built`: no record is taken of the model, [`ADOPTABLE_MODELS`](remote-adopt.md#adoptable_models); the Harmony 885 among them, which waits
  for a build from a document.
* `sync-not-built`: a record is taken of the model, and no sync writes one through it yet: the Harmony 300's US
  printing, skin 78, which nothing builds a configuration for, once the remote is read. Every Harmony 300
  enumerates with that skin whatever its printing, so before it is opened the number says only that it is a 300, and
  the answer is the model's; its record states the printing its identity file states, with its firmware build, and
  there a US one's answers not written and a European one's, 79, written.
* `build-not-read`: the firmware build given is not one of `builds`, and `write` is false. For a model read into its
  record `adopt` stays true, since a backup of such a remote is as good as any; for a Harmony Touch it is false
  too, since adopting one is itself a sync, which its session refuses on such a build. The words say which.
* `identity-not-readable`: the identity given tells no unit apart.

A remote this answers `write: true` for is still refused by the sync where the remote on the cable is not the
record's unit, no longer holds what the record says, or reports another build than the ones read: those are read
off the remote, and this asks nothing of it.

Uses [`AdoptionAnswer`](#adoptionanswer-type).

### `AttachedToRead`

```ts
interface AttachedToRead {
  readonly kind: 'attached';
  readonly found: FoundRemote;
  /**
   * Open a remote whose configuration is in flash; absent, the one found is opened through `openHarmony`. A test
   * hands in a stand in. The remote is closed when the read ends, however it ends.
   */
  readonly openFlash?: () => Promise<ConfigReader & { close(): Promise<void> }>;
  /** Open a remote of the file based family; absent, the one found is opened through the file protocol's guard. */
  readonly openFile?: () => Promise<Transport>;
}
```

A remote found on the cable, [`listHarmony`](usb.md#listharmony) or [`listFileBasedRemotes`](usb.md#listfilebasedremotes), to be read. Which way it is read is taken
from its product id, and which model it is from what the remote itself says once it is opened.

Uses [`FoundRemote`](usb.md#foundremote), [`ConfigReader`](remote.md#configreader), [`Transport`](usb.md#transport).

### `DocumentsNotReadError`

```ts
class DocumentsNotReadError extends ReadError {
  constructor(model: string, why?: string);
}
```

The refusal of a remote whose configuration is documents it does not give back, a Harmony Touch, where no record
that holds them was given: a [`ReadError`](remote.md#readerror), so a caller that handles a read that cannot go on handles this one, and a
class of its own, so a caller that offers the adoption in its place can tell it apart. The message says what is
missing and how to get it.

Uses [`ReadError`](remote.md#readerror).

### `Held`

```ts
type Held = HeldConfiguration | HeldDocuments;
```

What [`readHeld`](#readheld) gives: a configuration whole, or a remote's documents.

Uses [`HeldConfiguration`](#heldconfiguration), [`HeldDocuments`](#helddocuments).

### `HeldConfiguration`

```ts
interface HeldConfiguration {
  readonly kind: 'configuration';
  /**
   * The model by the libraries' name, from the skin the remote states; undefined for a skin of no model the
   * libraries name, whose configuration is read all the same.
   */
  readonly model: string | undefined;
  /** The skin the remote states for itself. */
  readonly skin: number;
  /** The architecture the remote states for itself. */
  readonly architecture: number;
  /** How the remote keeps it: in flash, or as a file. */
  readonly kept: 'flash' | 'file';
  /** The container whole, its end marker included. */
  readonly bytes: Uint8Array;
  /** Our record where the configuration carries one, as `ConfigRead.record`. */
  readonly record: OurRecord | OurRecordOfAnotherVersion | undefined;
  /** Why a record marked as ours could not be read, as `ConfigRead.recordUnreadable`. */
  readonly recordUnreadable: string | undefined;
}
```

A whole configuration a remote holds, as [`readHeld`](#readheld) gives it.

Uses [`OurRecord`](config.md#ourrecord-type), [`OurRecordOfAnotherVersion`](config.md#ourrecordofanotherversion).

### `HeldDocuments`

```ts
interface HeldDocuments {
  readonly kind: 'documents';
  /** The model by the libraries' name, the record's: "Harmony Touch". */
  readonly model: string;
  /** The skin the remote stated when it was adopted. */
  readonly skin: number;
  /** The architecture the remote stated when it was adopted. */
  readonly architecture: number;
  /** The six documents by their key, each as parsed JSON. */
  readonly documents: Readonly<Record<string, unknown>>;
  /**
   * **The favourites documents as the adoption read them back**, `AdoptionRecord.favourites`: each by the kind the read
   * back names it, the address the remote asked for it at, and its body, absent where its read back did not finish.
   * Empty where the remote asked for none when it was adopted; absent for a record that states none. They are what the
   * remote held when it was adopted, and it still holds them unless a sync since delivered a set that asks for none of
   * them, since its commit keeps only the favourites documents it asked for, or one holding favourites documents.
   */
  readonly favourites?: readonly AdoptedDocument[];
  /**
   * **The pictures the adoption's sync asked for, listed and not held**, `AdoptionRecord.pictures`: each by address and
   * the tag it was asked with, no bytes, since no route hands a picture back. Empty where the remote asked for none;
   * absent for a record that does not list them.
   */
  readonly pictures?: readonly AdoptedPicture[];
}
```

**The documents a remote holds**, a Harmony Touch's, as [`readHeld`](#readheld) gives them from its adoption record: each of the
six configuration documents by its key, `ActivityList`, `DeviceList`, `MapList`, `Context`, `Settings` and
`ProtocolList`, as parsed JSON, what the last sync through the record left on the remote or, before any, what the
adoption read back. The form the takeover is begun from, [`beginTakeover`](config.md#begintakeover), as a configuration's bytes are once parsed.
**And beside them, in a field of their own, the favourites documents** the adoption read back, `favourites`, so the
takeover's input is the six alone as before. **Not held**: the pictures, which no route hands back; listed in a field
of their own, `pictures`, by address and tag, so an application can show what is not kept.

Uses [`AdoptedDocument`](remote-adopt.md#adopteddocument), [`AdoptedPicture`](remote-adopt.md#adoptedpicture).

### `HeldReadOptions`

```ts
interface HeldReadOptions extends ReadOptions {
  readonly record?: AdoptionRecord;
}
```

A read's options, [`ReadOptions`](remote.md#readoptions), and the adoption record of a remote whose configuration is documents, a Harmony
Touch's, which [`readHeld`](#readheld) gives the documents from. A record is read only for such a remote: a configuration is read
off the remote whatever record is given.

Uses [`ReadOptions`](remote.md#readoptions), [`AdoptionRecord`](remote-adopt.md#adoptionrecord).

### `pretendFileReader`

```ts
function pretendFileReader(
  remote: PretendRemote,
): (path: string, options?: FileReadOptions) => Promise<Uint8Array>
```

**A read of a pretend Harmony 300 or 350**, as the adoption and the read of what a remote holds take one: a
function that gives a file by its path, serving the three a read asks for from what the pretend remote holds, and the
read [`adoptFileBasedRemote`](remote-adopt.md#adoptfilebasedremote) takes in place of a transport. The identity file states the model's architecture, the
skin and the newest firmware build whose reach of our record was read for that skin, `FILE_RECORD_READ_ON`, so a
record adopted from it names a build a sync through that record is allowed on, as a remote on the cable that runs
that build would; `/sys/guid` is the identity block the pretend remote was made with; and the configuration file is what it holds without its end marker, as a read of
the file leaves it off, and empty where it holds none, its progress told in the pieces a read of a remote on the
cable tells it, `pretendPieces`. Any other path is refused, as the file protocol's own list
refuses one. A read told to fail, [`PretendOptions.failIn`](#pretendoptions) of `read`, stops answering at the configuration file,
once. Refused with [`ReadError`](remote.md#readerror) for a pretend remote of any other model.

Uses [`PretendRemote`](#pretendremote-type), [`FileReadOptions`](usb.md#filereadoptions).

### `PretendHeard`

```ts
interface PretendHeard {
  readonly carrierHz: number;
  readonly durations: readonly number[];
}
```

What a pretend remote hears when it learns, [`PretendOptions.heard`](#pretendoptions).

### `pretendReader`

```ts
function pretendReader(remote: PretendRemote): PretendRead
```

A read of a pretend remote: what [`readConfig`](remote.md#readconfig) takes, a reader and the profile of the remote's model, served
from what the pretend remote holds. The read itself is [`readConfig`](remote.md#readconfig)'s, so its progress, its retries and its checks
are a real read's; a remote holding none of ours reads as erased and is refused by the same check as a remote that
holds no configuration. Refused, as [`profileFor`](remote.md#profilefor) refuses a product id, for a model the read of a configuration does
not serve: a Harmony Touch, whose documents no read gives back, and the Harmony 300 and 350, whose file is read
through [`pretendFileReader`](#pretendfilereader). That refusal is a thrown [`ReadError`](remote.md#readerror).

Uses [`PretendRemote`](#pretendremote-type), [`PretendRead`](#pretendread).

### `pretendRemote`

```ts
function pretendRemote(options: PretendOptions): PretendRemote
```

A pretend remote of a model, holding the configuration built from `options.holds` where one is given. Throws
`RangeError` for a model the library does not know, for a `holds` document of another model and for a negative
`stepMs`.

Uses [`PretendOptions`](#pretendoptions), [`PretendRemote`](#pretendremote-type).

### `ReadableRemote`

```ts
type ReadableRemote = AttachedToRead | PretendRemote;
```

The remote a read is asked of: one found on the cable or a pretend one.

Uses [`AttachedToRead`](#attachedtoread), [`PretendRemote`](#pretendremote-type).

### `readHeld`

```ts
async function readHeld(
  remote: ReadableRemote,
  options?: ReadOptions & { readonly record?: never },
): Promise<HeldConfiguration>

async function readHeld(remote: ReadableRemote, options: HeldReadOptions): Promise<Held>
```

**Read what a remote holds**: its configuration whole, checked, with the model it says it is, or a Harmony Touch's
documents from its adoption record, [`HeldDocuments`](#helddocuments). A remote on the cable is opened, read and closed; a pretend one
is read from what it holds. `options` are a read's, [`ReadOptions`](remote.md#readoptions): the progress and the retries of a read out of
flash, and for a file the bytes in hand of the size the remote stated, after each piece; and the adoption record of a remote whose
configuration is documents, [`HeldReadOptions.record`](#heldreadoptions). Given no record, the answer is a configuration, as before.

Throws [`ReadError`](remote.md#readerror) for a remote the read does not know, one that holds no configuration, a configuration whose own
checks fail, and a Touch that is not the record's unit; [`DocumentsNotReadError`](#documentsnotreaderror), a [`ReadError`](remote.md#readerror), for a Harmony Touch
given no record, or one that holds no body of each document; and [`AdoptionError`](remote-adopt.md#adoptionerror) with `model-not-built` for a
remote of the file based family that is neither a Harmony 300 nor a 350.

Uses [`ReadableRemote`](#readableremote), [`ReadOptions`](remote.md#readoptions), [`HeldConfiguration`](#heldconfiguration), [`HeldReadOptions`](#heldreadoptions), [`Held`](#held).

### `SYNC_ENDINGS`

```ts
const SYNC_ENDINGS = {
  compiled: [
    { result: 'written', remote: 'new-configuration' },
    { result: 'nothing-to-write', remote: 'as-before' },
    { result: 'dry-run', remote: 'as-before' },
    { result: 'stopped', remote: 'as-before' },
    { result: 'refused', remote: 'as-before' },
    { result: 'differs', remote: 'as-before' },
    { result: 'failed', remote: 'as-before' },
    { result: 'failed', remote: 'needs-recovery', state: 'write-unfinished' },
    { result: 'failed', remote: 'needs-recovery', state: 'neighbour-erased' },
    { result: 'failed', remote: 'needs-recovery', state: 'read-back-failed' },
    { result: 'failed', remote: 'new-configuration', state: 'restart-owed' },
    { result: 'failed', remote: 'new-configuration', state: 'restart-withheld' },
    { result: 'failed', remote: 'needs-recovery', state: 'file-write-unfinished' },
    { result: 'failed', remote: 'needs-recovery', state: 'file-read-back-failed' },
  ],
  document: [
    { result: 'written', remote: 'new-configuration' },
    { result: 'dry-run', remote: 'as-before' },
    { result: 'stopped', remote: 'as-before' },
    { result: 'refused', remote: 'as-before' },
    { result: 'differs', remote: 'as-before' },
    { result: 'failed', remote: 'as-before' },
    { result: 'failed', remote: 'needs-recovery', state: 'stopped-in-hand-over' },
    { result: 'failed', remote: 'needs-recovery', state: 'stopped-after-hand-over' },
  ],
} as const satisfies Readonly<Record<string, readonly { readonly result: string; readonly remote: string; readonly state?: SyncState }[]>>
```

**Every way a sync ends, per kind of remote**: each result with what it leaves the remote as, and the state it names
where it names one. The one place the outcomes are stated, so that [`SyncOutcome`](#syncoutcome)'s types are derived from it and a
screen, or a test that every ending is reached, can walk it; a result or a state added to the type is added here or
nowhere.

* `written`: the remote holds the document's configuration, read back and equal, or, on a Harmony Touch, committed
  by it.
* `nothing-to-write`: the remote already held it; a write into flash only, [`SyncOutcome`](#syncoutcome)'s header says why. A
  Harmony 300 or 350 is written again whatever it holds, as its write path does, so its sync never ends here.
* `dry-run`: everything up to the first write was done and nothing was sent, `commit` being false.
* `stopped`: a stop was asked and honoured, so the remote is as it was.
* `refused`: a check or a rail refused before anything was written.
* `differs`: a sync through an adoption record found the remote holding something other than its record says, and
  was asked to stop there, [`SyncRequest.whenTheRemoteDiffers`](#syncrequest), so nothing was written. Something else changed the
  remote since, another program or a hand on its own keys; the application decides what follows, a backup first,
  [`adoptRemote`](remote-adopt.md#adoptremote), the same sync asked to force it, [`SyncRequest.force`](#syncrequest), or asked to write it all the same. On a Harmony Touch the remote's own changes it
  handed up are committed as they are on every sync, so it holds what it held.
* `failed`: something went wrong on the cable, in the remote or in its keeper; `remote` says what that left, as it
  was before anything changed, needing its recovery part way, or, for flash and a file, the new configuration whole
  with only the restart owed, and `state` what is owed. A Harmony Touch swaps a set in only at its commit, so a
  failure never leaves it the new one.

The kinds are those of the family the model is chosen into: `compiled` for every model whose configuration is one
container, written into flash or put on the remote as a file, and `document` for a Harmony Touch.

### `SYNC_STATES`

```ts
const SYNC_STATES = {
  'write-unfinished': {
    holds: 'part of the configuration it held and part of the new one, the block being written when the write stopped '
      + 'erased or half written, and it has not been restarted',
    unplug: false,
    next: 'leave it on its cable with its batteries in and run the same sync again, built at the same moment, which '
      + 'finishes the blocks it left',
  },
  'neighbour-erased': {
    holds: 'part of the configuration it held and part of the new one, and a block beside the one being written erased '
      + 'as well, outside the block the write was told to erase; what that block held is in the backup the sync was '
      + 'given where the backup reaches it, which the message says, and it has not been restarted',
    unplug: false,
    next: 'send this remote nothing more and do not run the sync again: putting the erased block back is not built yet',
  },
  'read-back-failed': {
    holds: 'every block of the new configuration, each read back as it was written, and the whole configuration did not '
      + 'read back as written; it has not been restarted',
    unplug: false,
    next: 'leave it on its cable with its batteries in and run the same sync again, built at the same moment, which '
      + 'writes again every block that holds the new configuration or erased flash, and refuses a block that holds '
      + 'anything else',
  },
  'restart-owed': {
    holds: 'the new configuration, written and read back whole, and it has not restarted to take it up',
    unplug: true,
    next: 'restart it by hand, its batteries out and back in',
  },
  'restart-withheld': {
    holds: 'the new configuration, written and read back whole, and a check before the restart withheld it, so it has '
      + 'not taken it up; the message says what the check found',
    unplug: false,
    next: 'leave it as it is until what the check found is understood: no restart, by hand or over the cable, is '
      + 'offered for it',
  },
  'file-write-unfinished': {
    holds: 'no whole configuration: opening its configuration file for writing erased the one it held, and the new one '
      + 'was written part way or not at all; it has not been restarted',
    unplug: false,
    next: 'leave it on its cable with its batteries in and run the sync again, which writes the whole configuration '
      + 'from its start',
  },
  'file-read-back-failed': {
    holds: 'the whole of the new configuration was sent, and the file did not read back as written, or the remote\'s own '
      + 'check of it did not match; it has not been restarted',
    unplug: false,
    next: 'leave it on its cable with its batteries in and run the sync again, which writes the whole configuration '
      + 'from its start',
  },
  'stopped-in-hand-over': {
    holds: 'the set it held before, still committed; a sync may be left marked running on it, and a change made on its '
      + 'own screens may be waiting to be handed up',
    unplug: false,
    next: 'ask it first whether a sync is marked running: if none is, nothing is owed; if one is, it is aborted and the '
      + 'remote restarted, and an abort now can leave a change made on its own screens without the tag that hands it '
      + 'up, so the person is asked before it; if it gives no answer, stop there. The library offers none of these '
      + 'steps yet',
  },
  'stopped-after-hand-over': {
    holds: 'the set it held before with what it handed up committed; a sync may be left marked running on it',
    unplug: false,
    next: 'ask it first whether a sync is marked running: if none is, nothing is owed; if one is, it is aborted and the '
      + 'remote restarted, which costs nothing; if it gives no answer, stop there. The library offers none of these '
      + 'steps yet',
  },
} as const satisfies Readonly<Record<string, { readonly holds: string; readonly unplug: boolean; readonly next: string }>>
```

**The states a failed sync can leave a remote in that need something done**, a closed list: for each, what is true
of the remote (`holds`), whether it may be unplugged now (`unplug`), and what puts it right (`next`), each worded for
a person and naming no command, script or switch. An outcome names one in [`SyncOutcome.state`](#syncoutcome), and [`SYNC_ENDINGS`](#sync_endings)
pairs each with the result and the remote it comes with. A state is named only where something is owed: a failure
that leaves the remote as it was names none. An application acts on the state, offering the same sync again,
asking for the batteries or keeping the person from unplugging, which it cannot do by reading a sentence.

* `write-unfinished`, a configuration written into flash: the write stopped part way.
* `neighbour-erased`, the same: the write stopped because an erase reached the block beside the one it was told to
  erase. Running the same sync again is what must not happen here.
* `read-back-failed`, the same: every block was written, and the whole configuration did not read back as written.
* `restart-owed`, the same: the new configuration is whole and the restart failed.
* `restart-withheld`, the same: the new configuration is whole and a check before the restart withheld it. Only a
  Harmony 885's write withholds one, and no document builds for an 885 yet, so no sync reaches this state.
* `file-write-unfinished`, a configuration put on a Harmony 300 or 350 as a file: the open for writing erased the
  file and the write stopped part way. `restart-owed` is a file's too, where the reboot after it failed.
* `file-read-back-failed`, the same: every byte was sent, and the file did not read back as written.
* `stopped-in-hand-over`, a Harmony Touch: the sync stopped while the remote handed its own changes up.
* `stopped-after-hand-over`, the same: the hand over had ended, and the sync then stopped.

### `syncDocument`

```ts
async function syncDocument(request: SyncRequest): Promise<SyncOutcome>
```

Sync a document to a remote: checked, built, written by the model's own write path and, where that path reads back,
read back; reported as events. Resolves with the outcome, which is also the last event.

**When it resolves and when it rejects.** From the check on, every refusal and every failure is an outcome and not
an exception: a document the check or the build refuses, a remote on the cable that is not the document's model, a
refusal by the write path or its checks (the write switches among them), a stop, and a failure of the remote or the
cable, each with what it left the remote as. It rejects in two cases only, both before anything is opened or sent:
with [`NotBuiltError`](config.md#notbuilterror) for a document of a model whose sync is not built yet, and with a `TypeError` for a pretend
remote that [`pretendRemote`](#pretendremote) did not make. A Harmony 885's document gets as far as the build and ends `refused`, since
no document builds for an 885 yet.

Not built yet: a sync of every model but the Harmony One, 600, 650, 665, 700, 885, 300 and 350 and the Harmony Touch.

**What the two options of a sync through a record give up.** `force` gives up the record's earlier backup, which is
replaced by what the remote holds now, so whatever the remote held before that can no longer be put back from the
record. `noBackup` gives up knowing what the write destroys, so a write that stops part way leaves the remote with
nothing a copy can put back, and a remote changed since its record is written over without a word.

**Asking beforehand.** [`syncIsBuilt`](#syncisbuilt) with the document's model says whether this sync is there for it, both cases
above at once: a model this function rejects, and a model whose document it takes and nothing builds. An application
offers a sync only where that answer is true, rather than finding out from the error or the outcome.

Uses [`SyncRequest`](#syncrequest), [`SyncOutcome`](#syncoutcome).

### `syncIsBuilt`

```ts
function syncIsBuilt(model: RecipeModel): boolean
```

Whether [`syncDocument`](#syncdocument) syncs a document of this model: a write path takes the model, and a document of it builds.
False where [`syncDocument`](#syncdocument) would reject with [`NotBuiltError`](config.md#notbuilterror), and false too where it would take the document and
end `refused` in the build because nothing builds for the model yet, as for a Harmony 885. An application asks
this before it offers to sync, and passes the document's own `model`.

True does not promise that a sync ends `written`: the document is still checked and built, the remote on the cable
still has to be the document's model, and every check a write makes still applies. It says only that the sync of
this model is there.

**A name and a skin of two different models are refused**, "Harmony One" with skin 59, which is the Harmony One EMEA:
throws [`ModelMismatchError`](config.md#modelmismatcherror), as `recipe.create` and [`capabilitiesOf`](config.md#capabilitiesof) refuse the same pair, with a sentence naming both
models and the skin the name goes with. Thrown and not answered false, since such a model names no remote at all, so
whether a sync of it is built is no question with an answer; and a boolean has no room for the reason, which is what
a person has to be told to correct the document.

Uses [`RecipeModel`](config.md#recipemodel).

## Writing a configuration

To a remote of the compiled families, the Harmony One, 600, 650, 700 and 885, a unit of the libraries' list by its label, a user's own Harmony One, 600, 650, 665 or 700 by its adoption record, or any remote of those five models with no record of it, after a check of its model and its firmware.

Installing Logitech's own firmware on a Harmony One, 600, 650, 665 or 700 from a firmware file, or bringing one in safe mode back from the image it holds staged: a bench unit by its label or a person's own by its adoption record.

Clearing every delay a Harmony 600, 650, 665 or 700 saved for itself, the reset's step before its configuration: a bench unit of [`SAVED_DELAYS_CLEAR_UNITS`](#saved_delays_clear_units) by its label or a person's own by its adoption record.

Setting a running remote's clock to the computer's time and reading it back, through the write of one byte of its data memory: a Harmony One or a Harmony 600, 650, 665 or 700, a bench unit of [`CLOCK_UNITS`](#clock_units) by its label or a person's own by its adoption record, each write behind the rail that says which architectures it may reach.

### `ADOPTED_CONFIG_WRITE_MODELS`

```ts
const ADOPTED_CONFIG_WRITE_MODELS = [
  'Harmony One', 'Harmony 600', 'Harmony 650', 'Harmony 665', 'Harmony 700',
] as const satisfies readonly ConfigWriteModelName[]
```

**The models whose configuration this write puts into a user's own remote, through an adoption record**, the
second door beside [`CONFIG_WRITE_UNITS`](#config_write_units): [`AdoptedConfigWrite`](#adoptedconfigwrite). Each is a model whose whole write, from the cache
drop to the restart, was demonstrated on a unit of that model, and whose write end is read in the builds
[`CONFIG_WRITE_MODELS`](#config_write_models) lists. A Harmony Touch is written through its record too, by an answered sync rather than
into flash, so it is not here: every model a sync writes through a record is [`ADOPTED_WRITE_MODELS`](#adopted_write_models).

### `ADOPTED_FIRMWARE_MODELS`

```ts
const ADOPTED_FIRMWARE_MODELS = {
  'Harmony One': ['3.4'],
  'Harmony 600': ['0.2'],
  'Harmony 650': ['0.2', '0.4'],
  'Harmony 665': ['0.5'],
  'Harmony 700': ['2.5', '2.8'],
} as const satisfies Readonly<Record<string, readonly string[]>>
```

**The models and builds firmware is put on through a person's own adoption record**, the second door beside
[`FIRMWARE_INSTALL_UNITS`](#firmware_install_units): [`AdoptedFirmwareInstall`](#adoptedfirmwareinstall), and through it a repair and a reset. Each model with the builds
its record may state, the build the remote ran when it was adopted or last written, each one a bench unit's record
stated when a run of an install, a repair or a reset through this function passed on it. A record of any other model
or build is refused before anything is opened; on the cable the rails judge the build the remote reports, as they do
for a bench unit.

### `AdoptedClockSet`

```ts
interface AdoptedClockSet extends Omit<ClockSet, 'unit' | 'permittedUnit'> {
  readonly adopted: AdoptedUnit;
}
```

**What a clock set of a person's own remote is given**: what a bench unit's is given but the unit and its record, and
the adoption record's unit in their place. The model has to be one of [`CLOCK_MODELS`](#clock_models), the build the record states one
whose clock address was read, and the record's identity one that tells a unit apart, each refused before anything is
opened; on the cable the remote has to report the model's architecture and a build whose address was read, and its
identity block has to match the record's, the comparison a bench unit's takes.

Uses [`ClockSet`](#clockset), [`AdoptedUnit`](#adoptedunit).

### `AdoptedConfigWrite`

```ts
interface AdoptedConfigWrite extends Omit<ConfigWrite, 'units' | 'records'> {
  readonly adopted: AdoptedUnit;
  /**
   * **How the write establishes that the remote holds what the record says**, which is what makes an erase safe: what
   * it destroys is then known, and can be put back. Absent, `full`.
   *
   * * `full`: every block of the configuration the record holds, and every block the write erases, read and compared
   *   with the record, as the paragraph above says.
   * * `fast`: the few bytes that say which configuration a remote holds, read off it and compared with the record's
   *   copy: the container's header with its length and its pointers, its stamp, its trailer checksum and our record
   *   where it carries one, `identityOf`. Equal, no block of the configuration is read to compare; of each block the
   *   write erases, only the bytes past the configuration's end are, since no checksum covers those. **Different**,
   *   the remote holds another configuration than the record says, and what follows is `whenTheRemoteDiffers`: the
   *   write stops with `RemoteDiffers` before anything is erased, or goes on without a backup. A record whose copy
   *   states too little to compare that way, or that states a write through it not yet whole, `AdoptedUnit.unfinished`,
   *   takes the full compare, and a block that compare finds changed is a remote that differs as well.
   *
   * * `none`: nothing is compared, and no backup is read. Every block the new configuration lands in is erased and
   *   written, whatever the remote holds in it, and of its last block only the bytes past the configuration's end are
   *   read first, so they are written back as the remote holds them; that read is handed to `onDiffering`. Nothing to
   *   write is never the answer, since what the remote holds is not asked. `whenTheRemoteDiffers` is not read.
   *
   * Two more reads differ on the fast path and with `none`, both after the first erase. Each block written is read back
   * and compared as on the full path, and the whole configuration is not read back again after the last one. And on a
   * model and build and flash part whose erases were measured staying inside their block, `ConfigWriteModel.eraseShownOn`,
   * no block around an erase is read; on any other the neighbours are read as on the full path.
   */
  readonly checks?:
    | 'full'
    | 'fast'
    | 'none';
  /**
   * **What the fast path does with a remote that does not hold what the record says**, `checks`. Absent, `stop`.
   *
   * * `stop`: the write ends with `RemoteDiffers` before anything is erased, the remote as it was, so the application
   *   can offer the person a backup first, `adoptRemote`, and decide.
   * * `write`: the write goes on, and takes no backup. The blocks the write lands in, as far as the new configuration
   *   or the one the remote holds reaches by its own header, are read off the remote once and taken as what the write
   *   compares with and lands on, so the bytes past the new configuration in a block it erases are written back as the
   *   remote held them and nothing outside the configuration changes. What the write went on from is handed to
   *   `onDiffering` before anything is erased.
   *
   * The full sequence is not changed by it: a remote that differs there is refused, as it always was.
   */
  readonly whenTheRemoteDiffers?: 'stop' | 'write';
  /**
   * Where the write goes on from bytes it read off the remote in place of the record's copy, handed over before
   * anything is erased: on the fast path with a remote that differs, `whenTheRemoteDiffers` of `write`, the record's
   * copy with the blocks the write lands in as the remote holds them; with `checks` of `none`, the record's copy with
   * the bytes past the new configuration in its last block as the remote holds them. What the region holds once the
   * write is whole is this with the configuration over its front, which is what a caller states in the record it
   * keeps. A throw here stops the write with nothing written.
   */
  readonly onDiffering?: (region: Uint8Array) => void;
}
```

**What [`writeConfiguration`](#writeconfiguration) is given for a user's own remote**, the second door beside [`CONFIG_WRITE_UNITS`](#config_write_units): what a
write to a unit of the list is given but the units and their records, and the adopted unit in their place.

**What it adds to every rail of a write, none of which moves**: the model has to be one of [`ADOPTED_CONFIG_WRITE_MODELS`](#adopted_config_write_models),
and the build the record states one whose write end was read, both refused before anything is opened; on the cable
the remote has to state the model's architecture and run a build whose write end was read, refused in a dry run as
in a commit; its identity block has to match the record's; and **every block of the configuration `region` holds is
read and compared with the remote before anything is erased**, not only the blocks that will be written, as well as
every block the write erases, so a remote whose configuration was changed since, by Logitech's software for
instance, is refused rather than written. The blocks past that configuration that the write leaves alone are not
compared: the remote runs nothing from them, and the moment a write erases one it is compared like any other. The
controls a measurement takes are not offered through it: `only`, `invalidate: false` and `restart: false` are refused.
That compare is the full sequence's, `checks: 'full'`; the fast one establishes the same from a few bytes, below.

Uses [`ConfigWrite`](#configwrite), [`AdoptedUnit`](#adoptedunit).

### `AdoptedConfigWriteModelName`

```ts
type AdoptedConfigWriteModelName = (typeof ADOPTED_CONFIG_WRITE_MODELS)[number];
```

A model whose configuration is written into a user's own remote, one of [`ADOPTED_CONFIG_WRITE_MODELS`](#adopted_config_write_models).

Uses [`ADOPTED_CONFIG_WRITE_MODELS`](#adopted_config_write_models).

### `AdoptedFirmwareInstall`

```ts
interface AdoptedFirmwareInstall extends Omit<FirmwareInstall, 'unit' | 'permittedUnit'> {
  readonly adopted: AdoptedUnit;
}
```

**What an install on a person's own remote is given**: what a bench unit's is given but the unit and its record, and
the adoption record's unit in their place. The model and the build the record states have to be ones
[`ADOPTED_FIRMWARE_MODELS`](#adopted_firmware_models) names, and the record's identity one that tells a unit apart, each refused before anything
is opened; on the cable the remote's identity block has to match the record's, the comparison a bench unit's takes,
and every rail of the install holds as it does for a bench unit.

Uses [`FirmwareInstall`](#firmwareinstall), [`AdoptedUnit`](#adoptedunit).

### `AdoptedFirmwareModelName`

```ts
type AdoptedFirmwareModelName = keyof typeof ADOPTED_FIRMWARE_MODELS;
```

A model firmware is put on through its adoption record, by its name in [`ADOPTED_FIRMWARE_MODELS`](#adopted_firmware_models).

Uses [`ADOPTED_FIRMWARE_MODELS`](#adopted_firmware_models).

### `AdoptedSavedDelaysClear`

```ts
interface AdoptedSavedDelaysClear extends Omit<SavedDelaysClear, 'unit' | 'permittedUnit'> {
  readonly adopted: AdoptedUnit;
}
```

**What a clear of a person's own remote is given**: what a bench unit's is given but the unit and its record, and the
adoption record's unit in their place. The model has to be one of [`SAVED_DELAYS_CLEAR_MODELS`](#saved_delays_clear_models), the build the record
states one whose settings write is read, and the record's identity one that tells a unit apart, each refused before
anything is opened; on the cable the remote is judged as a bench unit is, its identity block against the record's.

Uses [`SavedDelaysClear`](#saveddelaysclear), [`AdoptedUnit`](#adoptedunit).

### `AdoptedUnit`

```ts
interface AdoptedUnit {
  /** The model, one of `ADOPTED_CONFIG_WRITE_MODELS`; any other is refused before anything is opened. */
  readonly model: string;
  /**
   * The unit's identity as the record holds it, the identity block's discriminator. The remote on the cable has to
   * match it by its own identity block, `assertUnitIsPermitted`, the comparison the list's units take.
   */
  readonly identity: Uint8Array;
  /** The firmware build the record says the remote runs, refused before anything is opened unless its write end was read. */
  readonly firmware: string;
  /**
   * **The record states a write through it that began and is not whole**, `AdoptionRecord.builtAt`. The fast path then
   * compares every block as the full sequence does, since only that compare recognises the blocks the stopped write
   * left part written as its own, `AdoptedConfigWrite.checks`.
   */
  readonly unfinished?: boolean;
}
```

**A user's own remote, as its adoption record states it**: the model, the unit's identity and the firmware build
the remote ran when the record was taken. What the remote holds is not here: it is the write's `region`, the
record's backup or what the last write through the record left, which every block is compared with.

### `clearSavedDelays`

```ts
async function clearSavedDelays(
  request: SavedDelaysClear | AdoptedSavedDelaysClear,
): Promise<SavedDelaysCleared>
```

**Empty every slot of the remote's saved delays.** Read first, the same in a dry run and a commit: the remote's
version, which has to be this platform's on a build whose settings write is read; its identity block, against the
record; the store, and in it every slot that holds a delay; and the whole plan against the store's room. Then, on a
commit: the store handed to `keepBackup`, the writes sent two slots at a time, each run's store read back and
compared with the prediction, and the store read again at the end, which must hold no delay.

A person's own remote goes through its adoption record, [`AdoptedSavedDelaysClear`](#adoptedsaveddelaysclear), judged on the cable as a bench
unit is. Refused with [`SavedDelaysClearRefusal`](#saveddelaysclearrefusal) before anything is sent; a rail's refusal comes as the [`RailError`](usb.md#railerror) it throws,
before its run is sent; a store read back otherwise than predicted stops the clear with [`SavedDelaysClearStopped`](#saveddelaysclearstopped).

Uses [`SavedDelaysClear`](#saveddelaysclear), [`AdoptedSavedDelaysClear`](#adoptedsaveddelaysclear), [`SavedDelaysCleared`](#saveddelayscleared).

### `CLOCK_MODELS`

```ts
const CLOCK_MODELS = {
  'Harmony One': { architecture: 12 },
  'Harmony 600': { architecture: 14 },
  'Harmony 650': { architecture: 14 },
  'Harmony 665': { architecture: 14 },
  'Harmony 700': { architecture: 14 },
} as const satisfies Readonly<Record<string, { readonly architecture: number }>>
```

**The models whose clock may be set**, with the architecture each reports: the Harmony One and the Harmony 600, 650,
665 and 700. Which build of each is the table of addresses' to say.

### `CLOCK_UNITS`

```ts
const CLOCK_UNITS: Readonly<Record<string, { readonly name: string; readonly model: ClockModelName }>>
```

**The bench units whose clock may be set**, by their records' names: the spare Harmony One and the bench Harmony 600,
650, 665 and 700, the units the configuration write may write. Never the everyday Harmony One, which has no record
here. A person's own remote is not added here: it comes through its adoption record, [`AdoptedClockSet`](#adoptedclockset).

### `clockFields`

```ts
function clockFields(when: Date): Uint8Array
```

**The seven clock bytes for `when`, in the order of the state variables**: second, minute, hour, the day of the month
from 0, the weekday from Sunday, the month from 0 and the year less 2000, in the computer's wall clock time, the time
every stamp of ours is written in, [`localTimestamp`](config.md#localtimestamp). The same encoder as the configuration's clock record, so the clock
set and the stamp cannot count a field differently, on any of the models. Throws [`ClockRefusal`](#clockrefusal) for a year the clock
cannot hold.

### `ClockModelName`

```ts
type ClockModelName = keyof typeof CLOCK_MODELS;
```

A model whose clock may be set, by its name in [`CLOCK_MODELS`](#clock_models).

Uses [`CLOCK_MODELS`](#clock_models).

### `ClockRefusal`

```ts
class ClockRefusal extends Error {}
```

A set that stops before sending anything, with the reason in its message.

### `ClockResult`

```ts
interface ClockResult {
  /** `dry run`, nothing sent; `set`, the clock written and read back within a few seconds of the time written. */
  readonly outcome: 'dry run' | 'set';
  /** The clock as it was read before anything was written, `YYYY-MM-DDTHH:MM:SS`, or undefined where it is no time. */
  readonly before: string | undefined;
  /** The seven bytes read before anything was written. */
  readonly beforeBytes: readonly number[];
  /** The time written, on a commit, in the computer's wall clock time as every stamp of ours is. */
  readonly written?: string;
  /** The clock read back after the writes, on a commit. */
  readonly readBack?: string;
}
```

What a clock set did.

### `ClockSet`

```ts
interface ClockSet {
  /** Which unit, by its record's name; any other is refused before anything is opened. */
  readonly unit: string;
  /** The unit's identity block as its record holds it, which the rail compares the remote's with. */
  readonly permittedUnit: Uint8Array;
  /** Opens the remote. */
  readonly open: () => Promise<ClockSetter>;
  /** The journal: every line the set reports, in order. Required, as every write's is. */
  readonly line: (text: string) => void;
  /** Send the writes. Absent or false, the set reads the clock, says what it would write and stops. */
  readonly commit?: boolean;
  /** The time to set, asked once just before the first write; the computer's own clock when absent. */
  readonly now?: () => Date;
}
```

What a clock set of a bench unit is asked to do, and with what.

Uses [`ClockSetter`](#clocksetter).

### `ClockSetter`

```ts
interface ClockSetter {
  /** The version block, as `HarmonyRemote.getVersion` gives it. */
  getVersion(): Promise<Uint8Array>;
  /** The identity block, as `HarmonyRemote.readUnitIdentity` gives it. */
  readUnitIdentity(): Promise<Uint8Array>;
  /** One byte of the remote's data memory, as `HarmonyRemote.readRam` gives it. */
  readRam(dataAddress: number): Promise<number>;
  /** `HarmonyRemote.writeRam`, behind `assertRamWriteAllowed`. */
  writeRam(
    p: {
      readonly architecture?: number | undefined;
      readonly identityBlock: Uint8Array;
      readonly permittedUnit: Uint8Array;
    },
    dataAddress: number,
    value: number,
  ): Promise<void>;
  close(): Promise<void>;
}
```

What setting the clock needs of a remote: the reads that judge it and the one byte write.

### `ClockStopped`

```ts
class ClockStopped extends Error {}
```

A set whose clock did not read back as written, with what was read in its message.

### `ClockUnitLabel`

```ts
type ClockUnitLabel = keyof typeof CLOCK_UNITS;
```

A label of [`CLOCK_UNITS`](#clock_units).

Uses [`CLOCK_UNITS`](#clock_units).

### `CONFIG_WRITE_MODELS`

```ts
const CONFIG_WRITE_MODELS = {
  'Harmony 885': {
    architecture: 8, sequenceReadOn: ['4.4'], dropRequired: ARCH8_DROP_REQUIRED, installStatusAt: ARCH8_INSTALL_STATUS,
    logArea: {
      capacity: 15360,
      start: 0x1e0000,
      limit: 0x1fe000,
    },
  },
  'Harmony One': {
    architecture: 12,
    sequenceReadOn: ['3.4'],
    eraseShownOn: [{ firmware: '3.4', flash: '1F:C8' }],
  },
  'Harmony 650': {
    architecture: 14,
    sequenceReadOn: ['0.2', '0.4'],
    eraseShownOn: [
      { firmware: '0.2', flash: '15:1C' },
      { firmware: '0.4', flash: '15:1C' },
    ],
  },
  'Harmony 600': {
    architecture: 14,
    sequenceReadOn: ['0.2'],
    eraseShownOn: [{ firmware: '0.2', flash: '15:1C' }],
  },
  'Harmony 700': {
    architecture: 14,
    sequenceReadOn: ['2.5', '2.8'],
    eraseShownOn: [{ firmware: '2.8', flash: '15:1C' }],
  },
  'Harmony 665': {
    architecture: 14,
    sequenceReadOn: ['0.5'],
    eraseShownOn: [{ firmware: '0.5', flash: '15:1C' }],
  },
} as const satisfies Readonly<Record<string, ConfigWriteModel>>
```

The models this may write, with what each one's write end needs. **A model here is not a permission**: the
unit has to be among the caller's `units`, match its record by its own identity block, and pass every rail
in `@freeharmony-sdk/usb`, which keeps its own lists per path.

### `CONFIG_WRITE_UNITS`

```ts
const CONFIG_WRITE_UNITS: Readonly<Record<string, { readonly name: string; readonly model: ConfigWriteModelName }>>
```

**The remotes that may be written, and no others**: the remotes the SDK's writes are proven on, each by the label of
its record, with what it is called and its model. [`writeConfiguration`](#writeconfiguration) refuses any other label before it opens
anything. A user's own remote is never added here: it is written through its adoption record, [`AdoptedConfigWrite`](#adoptedconfigwrite),
a second door beside this list that adds nothing to it.

### `ConfigWrite`

```ts
interface ConfigWrite {
  /** The configuration: the name it is known by in the account, a path for the script, and its bytes. */
  readonly config: { readonly name: string; readonly bytes: Uint8Array };
  /** The region read the unit's content is compared against: its name, one of a unit's `regions`, and its bytes. */
  readonly region: { readonly name: string; readonly bytes: Uint8Array };
  /** Every unit this caller may write. The one on the cable is chosen by what it reports, never by the caller. */
  readonly units: readonly ConfigWriteUnit[];
  readonly records: UnitRecords;
  readonly stamp: ConfigWriteStamp;
  /** Write. Without it the run reads only and says what a commit would do, the script's dry run. */
  readonly commit: boolean;
  /**
   * Send the cache drop before the first erase, as an ordinary write does; false leaves it out, and is refused on a
   * model whose drop is required.
   */
  readonly invalidate: boolean;
  /** Send the restart at the end, as an ordinary write does; false leaves it out. */
  readonly restart: boolean;
  /**
   * Send one command and write nothing, on a remote that already holds the configuration: the cache drop or the
   * restart.
   */
  readonly only?: 'drop' | 'restart';
  /** Open the one remote to write, after every check that needs no remote has passed. */
  open(): Promise<{ readonly remote: HarmonyRemote; readonly productId: number }>;
  /**
   * The stamped bytes, to keep before the first command that changes the remote, so a rerun finds them and
   * writes them unchanged, `stoppedAfterErase`. Required for the journal's reason.
   */
  saveStamped(bytes: Uint8Array): void;
  /**
   * Each line of the account, without its newline, as it happens. **Required**: a run's own account of itself is the
   * only record of what reached the flash when it is killed part way, so a write that keeps none is not one this
   * offers. Keep the lines somewhere that outlives the process, a file beside the configuration for instance.
   */
  readonly say: (line: string) => void;
  /** True the instant before the first erase goes out, false once its block is verified, as `writeBlock` sets it. */
  readonly onPastTheErase?: (value: boolean) => void;
  /**
   * Where the run is, for a caller that shows it. **Never the account**, which is `say`'s and is required, and
   * **never able to stop a write**: whatever this throws is dropped, since a screen that fails between an erase
   * and its write must not be what leaves a remote without a configuration.
   */
  readonly onStep?: (step: ConfigWriteStep) => void;
  /**
   * Ask the run to stop. Honoured at one point only: after every read and compare, before the first command that
   * changes the remote, where the run ends with `ConfigWriteStopped` and nothing written. Asked later it is not
   * honoured, because between an erase and its write a block is blank and between two blocks the remote holds a
   * part of each configuration.
   */
  readonly stop?: AbortSignal;
  /** A line that is not part of the account: a close that failed before any restart was sent. */
  readonly warn?: (line: string) => void;
  /**
   * **Read the delays the remote saved for itself, before anything is written**, and hand them over: on a remote that
   * keeps a settings store, the Harmony 600, 650, 665 and 700, once the unit is identified and before the first
   * comparison, in a dry run as in a commit, a read of each setting of the two tables in the shape of the build the
   * remote runs, `delayTablesOf`. On a build whose tables are not read it is handed the reason instead, and the write
   * goes on; a remote with no store is not asked and nothing is handed over. A read is all this sends.
   */
  readonly onSavedDelays?: (read: SavedDelaysRead) => void;
  /**
   * **Read the remote's battery, before anything is written**, and hand the reading over: once the unit is identified
   * and its saved delays are read, in a dry run as in a commit, the hardware feature read's battery detail, on a build
   * `BATTERY_CUT_OFFS` names, the builds whose answer to that detail is read. On any other build nothing is asked and
   * nothing is handed over. A read is all this sends, and **nothing here refuses a write**: the reading is data for the
   * caller, and a read that fails is said in the account and handed over as nothing, so the write goes on.
   */
  readonly onBattery?: (read: BatteryRead) => void;
  /**
   * **Read what a person changed on a running Harmony One, before anything is written**, and hand it over: once the
   * unit is identified and its battery read, in a dry run as in a commit, `readOneLiveSettings` over the configuration
   * `region` holds, on a Harmony One on a build whose addresses were read, `ONE_LIVE_ADDRESSES`. A read that fails or a
   * build nobody read is handed over as the reason, and the write goes on; a region that holds no configuration, a
   * remote running none of its own, and a remote of any other model are not asked and nothing is handed over. Reads of
   * data memory are all this sends.
   */
  readonly onLiveSettings?: (read: LiveSettingsRead) => void;
}
```

What [`writeConfiguration`](#writeconfiguration) is given: the configuration, the backup of the remote it is compared against, the
unit it may write, and whom it tells what it does.

Uses [`ConfigWriteUnit`](#configwriteunit), [`UnitRecords`](#unitrecords), [`ConfigWriteStamp`](#configwritestamp), [`HarmonyRemote`](usb.md#harmonyremote), [`ConfigWriteStep`](#configwritestep), [`SavedDelaysRead`](remote-types.md#saveddelaysread), [`BatteryRead`](remote-types.md#batteryread), [`LiveSettingsRead`](remote-types.md#livesettingsread).

### `ConfigWriteModel`

```ts
interface ConfigWriteModel {
  /** The architecture every unit of this model reports, which the remote's own version block is checked against. */
  readonly architecture: number;
  /**
   * The firmware builds, as the remote reports them, whose cache drop and restart commands are known. A remote
   * reporting any other build is refused a commit, because both commands are the firmware's and not the format's.
   * Empty for a model none of whose builds is known yet. **The version string is not a build**: the 600 and the 650
   * both report 0.2 and differ.
   */
  readonly sequenceReadOn: readonly string[];
  /** Why `invalidate: false` is refused on this model, or undefined where the control is offered. */
  readonly dropRequired?: string;
  /**
   * The data memory address of the staged install's status byte, where a restart over USB can install
   * firmware, or undefined where it cannot.
   */
  readonly installStatusAt?: number;
  /**
   * The log area every configuration of this model states in base slot 2: its capacity in records, its first byte
   * and one past its last. A configuration stating another is refused once the unit is known, in a dry run too.
   * Undefined where the writer does not hold the slot to a value.
   */
  readonly logArea?: {
    readonly capacity: number;
    readonly start: number;
    readonly limit: number;
  };
  /**
   * **The firmware builds and flash parts on which a write of this model has shown that an erase stays inside its
   * block**: the table of demonstrated pairs the fast path reads, `AdoptedConfigWrite.checks`. On a remote that reports a
   * build and a flash id listed together here, a fast write leaves out the reads that measure each erase and each write,
   * `BlockWrite.shownContained` on `writeBlock`; on any other build, on a listed build with a flash part not listed
   * beside it, and on every write of the full sequence, each erase is measured against both neighbours as it always
   * was. Empty or absent for a model none of whose builds has been written.
   */
  readonly eraseShownOn?: readonly {
    /** The build as the version block states it, `3.4`. */
    readonly firmware: string;
    /** The flash id as `readVersion` gives it, manufacturer first, `1F:C8`. */
    readonly flash: string;
  }[];
}
```

What a model's write end needs, which is the firmware's and not the caller's to say.

### `ConfigWriteModelName`

```ts
type ConfigWriteModelName = keyof typeof CONFIG_WRITE_MODELS;
```

A model the configuration write serves, by its name in [`CONFIG_WRITE_MODELS`](#config_write_models).

Uses [`CONFIG_WRITE_MODELS`](#config_write_models).

### `ConfigWriteRefusal`

```ts
class ConfigWriteRefusal extends Error {
  /** In the refusal of a commit on a firmware build whose cache drop and restart have not been read. */
  static readonly BUILD_NOT_READ: 'so a write to a remote on this build is not built yet';
  /** In the refusal of a backup that differs from what the remote holds, found before anything was erased. */
  static readonly BACKUP_NOT_CURRENT: 'the backup is not this unit\'s current content';
  /** In the refusal of a block to be written that the backup does not reach, found before anything was erased. */
  static readonly BACKUP_TOO_SHORT: 'runs past the end of the backup it was given';
}
```

A refusal of the write, before anything was sent or at any point after, as opposed to a fault. The words that
say which refusal it was are constants on the class, so a caller tells them apart without matching on prose.

### `ConfigWriteResult`

```ts
interface ConfigWriteResult {
  /** How the run ended: nothing differed, a dry run, one of the two controls, or a written configuration. */
  readonly outcome: 'nothing to write' | 'dry run' | 'dropped' | 'restarted' | 'written';
  readonly architecture: number;
  /** The unit it ran against, by its name in `CONFIG_WRITE_UNITS`. */
  readonly unit: string;
  readonly firmware: string;
  /** The stamp written, when this run stamped. */
  readonly stampedAt?: string;
  /** The blocks that differ from the region read, as flash addresses, written when `outcome` is `written`. */
  readonly blocks: readonly number[];
  readonly changedBytes: number;
  /** Whether the restart was sent. */
  readonly restarted: boolean;
}
```

How a configuration write ended, and what it wrote.

### `ConfigWriteStamp`

```ts
type ConfigWriteStamp =
  /** The moment of writing, the ordinary case. */
  | { readonly kind: 'now'; readonly at: Date }
  /** The file's own, for a compile put back unchanged; the script's `--as-is`, and implied by `only`. */
  | { readonly kind: 'as-is' }
  /**
   * The stamp a run that stopped past its erase saved over the file, which is what its blocks hold, so the
   * file is written as it is. `journal` names that run's journal; `stoppedAfterErase` in `stamp.ts` decides.
   */
  | { readonly kind: 'resume'; readonly journal: string };
```

Which stamp the configuration is written with.

### `ConfigWriteStep`

```ts
type ConfigWriteStep =
  | { readonly step: 'identified'; readonly unit: string }
  | { readonly step: 'comparing'; readonly done: number; readonly total: number }
  | { readonly step: 'writing'; readonly done: number; readonly total: number }
  | { readonly step: 'verifying' }
  | { readonly step: 'verified' }
  | { readonly step: 'restarting' };
```

Where a run is, for a caller that shows it, [`ConfigWrite.onStep`](#configwrite): the unit recognised, each block read and
compared before anything is erased, each block written and read back, the whole configuration read back, the
whole read back found equal, and the restart. `writing` with `done` 0 is the moment before the first command that
changes the remote.

**`verified` is its own step** because what a failure after it means differs from one before it: before it the
remote may hold a configuration that does not read back as written, and after it the configuration is whole and
only the restart is owed. Between `verified` and `restarting` sits the check that can withhold the restart, the
staged install status on a Harmony 885, so a caller told of both can say a restart was withheld rather than that a
read back failed.

### `ConfigWriteStopped`

```ts
class ConfigWriteStopped extends ConfigWriteRefusal {}
```

The refusal of a run that was asked to stop, [`ConfigWrite.stop`](#configwrite): thrown at the one point a stop is honoured,
after every read and before the first command that changes the remote, so it always means nothing was written.
A refusal like any other for a caller that does not ask which.

Uses [`ConfigWriteRefusal`](#configwriterefusal).

### `ConfigWriteUnit`

```ts
interface ConfigWriteUnit {
  /** The name of its record, which `UnitRecords` is asked for; refused unless it is a key of `CONFIG_WRITE_UNITS`. */
  readonly label: string;
  /**
   * The names of the region reads that are this unit's own content, each read whole blocks from the
   * configuration's base. The region read handed in has to be one of them, so that one unit is never compared
   * against another's content.
   */
  readonly regions: ReadonlySet<string>;
}
```

One unit a caller may write, as the caller records it: a label of [`CONFIG_WRITE_UNITS`](#config_write_units) and its region reads.

### `ConfigWriteUnitLabel`

```ts
type ConfigWriteUnitLabel = keyof typeof CONFIG_WRITE_UNITS;
```

A label of [`CONFIG_WRITE_UNITS`](#config_write_units), which a caller's table can be typed by so that the compiler holds it to the list.

Uses [`CONFIG_WRITE_UNITS`](#config_write_units).

### `DelaysClearer`

```ts
interface DelaysClearer {
  /** The version block, as `HarmonyRemote.getVersion` gives it. */
  getVersion(): Promise<Uint8Array>;
  /** The identity block, as `HarmonyRemote.readUnitIdentity` gives it. */
  readUnitIdentity(): Promise<Uint8Array>;
  /** The settings store's two blocks, as `HarmonyRemote.readSettingsStore` gives them. */
  readSettingsStore(): Promise<Uint8Array>;
  /** `HarmonyRemote.writeSettings`, behind `assertSettingsWriteAllowed`. */
  writeSettings(
    p: { readonly permittedUnit: Uint8Array },
    writes: readonly SettingWrite[],
  ): Promise<{
    readonly before: Uint8Array;
    readonly after: Uint8Array;
    readonly replies: readonly Uint8Array[];
    readonly error?: string;
  }>;
  close(): Promise<void>;
}
```

What a clear needs of a remote: the reads that judge it and the settings write.

Uses [`SettingWrite`](usb-types.md#settingwrite).

### `FIRMWARE_INSTALL_UNITS`

```ts
const FIRMWARE_INSTALL_UNITS: readonly ['h600', 'h650', 'h665', 'h700', 'one_spare']
```

**The units an install may be pointed at**, by their records' names, a Harmony 600, 650, 665 and 700 and a Harmony
One. The rails compare the remote's identity block with the record for the label, so this list is what keeps
a label for any other unit out. The Harmony 665 is on it as the platform's fourth model, its 0.5 build's status byte
read; it holds nothing staged to be brought back from, which the install reads off it and says.

### `FirmwareInstall`

```ts
interface FirmwareInstall {
  /** Which unit, by its record's name; any other is refused before anything is opened. */
  readonly unit: string;
  /** The unit's identity block as its record holds it, which the rails compare the remote's with. */
  readonly permittedUnit: Uint8Array;
  /**
   * A firmware file, the zip `packFirmware` writes, holding the firmware the libraries support on the remote's model.
   * Absent, the remote is brought back from the image it holds staged, which it has to be in safe mode for.
   */
  readonly firmwareFile?: Uint8Array;
  /** Opens the remote; called once before the install and again, until it answers, after its restart. */
  readonly open: () => Promise<FirmwareInstaller>;
  /**
   * Keeps the staging region as it was found, 128 KiB read twice and identical, and resolves once it is kept. Called
   * on a commit that stages, and awaited before the first erase; a rejection stops the install with nothing sent.
   */
  readonly keepBackup?: (region: Uint8Array) => Promise<void>;
  /** The journal: every line the install reports, in order. */
  readonly line: (text: string) => void;
  /** Send what changes the remote. Absent or false, the install reads the remote, says what it would send and stops. */
  readonly commit?: boolean;
  /** How long the remote has to come back after its restart, in milliseconds; two minutes when absent. */
  readonly returnWithin?: number;
  /** How a wait is made, for a test that runs without the clock; `setTimeout` when absent. */
  readonly wait?: (milliseconds: number) => Promise<void>;
  /**
   * Where the install is, for a caller that shows it, `FirmwareInstallStep`. **Never the account**, which is `line`'s
   * and is required, and **never able to stop an install**: whatever this throws is dropped, since a screen that fails
   * between the erase and the write must not be what leaves the staging region blank.
   */
  readonly onStep?: (step: FirmwareInstallStep) => void;
  /**
   * Ask the install to stop. **Honoured only before the first command that changes the remote**, on a commit: once
   * every read is made and judged, and again after the backup is kept, the last moment before the stage's first erase,
   * or for a recovery before the status byte is set and the restart sent. There the install ends with
   * `FirmwareInstallStopped` and nothing sent that changes the remote. **Asked later it is not honoured**, and the
   * install runs to its end: between the erase and the write the staging region is blank; between the stage and the
   * restart the region holds the new image while the remote runs the old, and on a Harmony One that region is the copy
   * a later repair puts back and judges against the adoption record's version, so a stop there would change what a
   * repair does; and after the restart the remote is installing and the rest of the run only reads.
   */
  readonly stop?: AbortSignal;
}
```

What an install is asked to do, and with what.

Uses [`FirmwareInstaller`](#firmwareinstaller), [`FirmwareInstallStep`](#firmwareinstallstep).

### `FirmwareInstaller`

```ts
interface FirmwareInstaller {
  /** The version block, as `HarmonyRemote.getVersion` gives it. */
  getVersion(): Promise<Uint8Array>;
  /** The identity block, as `HarmonyRemote.readUnitIdentity` gives it. */
  readUnitIdentity(): Promise<Uint8Array>;
  /** Bytes of external flash, as `HarmonyRemote.readFlash` gives them, at most 32 KiB at a time here. */
  readFlash(address: number, count: number): Promise<Uint8Array>;
  /** Bytes of the processor's own flash, page `0xFE` or `0xFF`, as `HarmonyRemote.readInternalMemory` gives them. */
  readInternalMemory(subSelector: 0xfe | 0xff, offset: number, count: number): Promise<Uint8Array>;
  /** The update status byte, as `HarmonyRemote.readUpdateStatus` gives it. */
  readUpdateStatus(): Promise<number>;
  /**
   * `HarmonyRemote.stageFirmware`, behind `assertStagingAllowed`; `onProgress` is told the erase, the write and the
   * read back as they go, and what it throws is dropped.
   */
  stageFirmware(
    p: { readonly permittedUnit: Uint8Array },
    image: Uint8Array,
    onProgress?: (progress: StagingProgress) => void,
  ): Promise<void>;
  /** `HarmonyRemote.requestFirmwareReinstall`, behind `assertReinstallAllowed`. */
  requestFirmwareReinstall(p: { readonly permittedUnit: Uint8Array }): Promise<void>;
  close(): Promise<void>;
}
```

What an install needs of a remote: the reads that judge it and the library's two halves of the install.

Uses [`StagingProgress`](usb-types.md#stagingprogress).

### `FirmwareInstallRefusal`

```ts
class FirmwareInstallRefusal extends Error {}
```

An install that stops before sending anything that changes the remote, with the reason in its message.

### `FirmwareInstallResult`

```ts
interface FirmwareInstallResult {
  /**
   * `dry run`, nothing sent that changes the remote; `installed`, the remote came back running its application, and
   * the firmware read back out of it is the image it was given or held staged, byte for byte; `not confirmed`, it came
   * back and that could not be shown, in safe mode, running something else, or not read; `not back`, it was told to
   * install and did not answer within `returnWithin`.
   */
  readonly outcome: 'dry run' | 'installed' | 'not confirmed' | 'not back';
  readonly before: InstalledVersion;
  readonly after?: InstalledVersion;
  /**
   * The firmware read back out of the remote after its restart, where it could be read: its version, its length, and
   * whether it is the image installed byte for byte. A version number alone cannot show an install happened, since a
   * remote given the version it ran reports the same number either way.
   */
  readonly running?: {
    readonly version: string;
    readonly size: number;
    readonly sameAsImage: boolean;
  };
  /** The application the remote was given, or for a recovery the one it held staged. */
  readonly image: {
    readonly version: string;
    readonly size: number;
  };
}
```

What an install did.

Uses [`InstalledVersion`](#installedversion).

### `FirmwareInstallStep`

```ts
type FirmwareInstallStep =
  | { readonly step: 'reading' }
  | { readonly step: 'reading-backup'; readonly done: number; readonly total: number }
  | { readonly step: 'keeping-backup' }
  | { readonly step: 'erasing'; readonly done: number; readonly total: number }
  | { readonly step: 'writing'; readonly done: number; readonly total: number }
  | { readonly step: 'reading-back'; readonly done: number; readonly total: number }
  | { readonly step: 'restarting' }
  | { readonly step: 'waiting' }
  | { readonly step: 'reading-result' };
```

**Where an install is**, for a caller that shows it, [`FirmwareInstall.onStep`](#firmwareinstall), in the order a commit that stages
passes through them; a recovery has no backup and no stage, and a dry run ends after `reading` and, with a file,
`reading-backup`.

* `reading`: the remote's version, its identity, the image it holds staged and its status byte, before anything is
  judged.
* `reading-backup`: the staging region read twice for the backup, `done` of `total` bytes over both reads.
* `keeping-backup`: the region handed to `keepBackup`, awaited before anything is erased.
* `erasing`, `writing` and `reading-back`: the stage itself, [`HarmonyRemote.stageFirmware`](usb.md#harmonyremote), as bytes `done` of
  `total`: the region's for the erase and the read back, the image's for the write. **From the first `erasing` on a
  stop is not honoured.**
* `restarting`: the status byte set to 2 and the restart sent, after which the remote installs by itself.
* `waiting`: the remote waited for, opened again until it answers after its restart.
* `reading-result`: the firmware read back out of the remote, to compare with the image.

### `FirmwareInstallStopped`

```ts
class FirmwareInstallStopped extends FirmwareInstallRefusal {}
```

The refusal of an install that was asked to stop, [`FirmwareInstall.stop`](#firmwareinstall): thrown only before the first command that
changes the remote, so it always means nothing was sent that changes it. A refusal like any other for a caller that
does not ask which.

Uses [`FirmwareInstallRefusal`](#firmwareinstallrefusal).

### `FirmwareInstallUnitLabel`

```ts
type FirmwareInstallUnitLabel = (typeof FIRMWARE_INSTALL_UNITS)[number];
```

Uses [`FIRMWARE_INSTALL_UNITS`](#firmware_install_units).

### `InstalledVersion`

```ts
interface InstalledVersion {
  readonly firmware: string;
  readonly softwareType: number;
  readonly skin: number;
}
```

A remote's version as the install reports it, before and after.

### `installFirmware`

```ts
async function installFirmware(
  request: FirmwareInstall | AdoptedFirmwareInstall,
): Promise<FirmwareInstallResult>
```

**Install the firmware a file carries, or bring a remote in safe mode back from what it holds staged.** Read
first, the same in a dry run and a commit: the remote's version, which has to be this platform's; its identity
block, against the record; the image staged; and with a file, its image against the firmware the libraries support
on the remote's model, and the staging region twice. Then, on a commit: the region handed to `keepBackup`, the image staged and read back by
`stageFirmware`, the install asked for and the remote restarted by `requestFirmwareReinstall`, and the remote opened
again once it answers and its version read.

A person's own remote goes through its adoption record, [`AdoptedFirmwareInstall`](#adoptedfirmwareinstall), judged on the cable as a bench
unit is. Refused with [`FirmwareInstallRefusal`](#firmwareinstallrefusal) before anything that changes the remote is sent; a rail's refusal comes as
the [`RailError`](usb.md#railerror) it throws, also before anything is sent; a stop honoured comes as [`FirmwareInstallStopped`](#firmwareinstallstopped), only
before anything is sent, [`FirmwareInstall.stop`](#firmwareinstall) says where. Where the install is goes to `onStep` as it goes.

Uses [`FirmwareInstall`](#firmwareinstall), [`AdoptedFirmwareInstall`](#adoptedfirmwareinstall), [`FirmwareInstallResult`](#firmwareinstallresult).

### `RemoteDiffers`

```ts
class RemoteDiffers extends ConfigWriteRefusal {}
```

**A remote that does not hold what its adoption record says**, found by the fast path before anything was erased,
[`AdoptedConfigWrite.whenTheRemoteDiffers`](#adoptedconfigwrite) of `stop`: nothing was written and the remote is as it was. A refusal, so
a caller that handles every refusal handles this one; a class of its own, so a caller that offers a backup and the
choice to write anyway can tell it apart.

Uses [`ConfigWriteRefusal`](#configwriterefusal).

### `SAVED_DELAYS_CLEAR_MODELS`

```ts
const SAVED_DELAYS_CLEAR_MODELS = ['Harmony 600', 'Harmony 650', 'Harmony 665', 'Harmony 700'] as const
```

**The models whose saved delays are cleared on a person's own remote, through its adoption record**, the second door
beside [`SAVED_DELAYS_CLEAR_UNITS`](#saved_delays_clear_units): [`AdoptedSavedDelaysClear`](#adoptedsaveddelaysclear). The four models a clear has run on a bench unit of, or
whose build's settings write is read as the same path; which builds is the rail's, `SETTINGS_WRITE_READ_ON`.

### `SAVED_DELAYS_CLEAR_UNITS`

```ts
const SAVED_DELAYS_CLEAR_UNITS: readonly ['h600', 'h650', 'h665', 'h700']
```

**The units a clear may be pointed at**, by their records' names, a Harmony 600, 650, 665 and 700, whose builds'
settings write is read. The rail compares the remote's identity block with the record for the label.

### `SavedDelaysClear`

```ts
interface SavedDelaysClear {
  /** Which unit, by its record's name; any other is refused before anything is opened. */
  readonly unit: string;
  /** The unit's identity block as its record holds it, which the rail compares the remote's with. */
  readonly permittedUnit: Uint8Array;
  /** Opens the remote. */
  readonly open: () => Promise<DelaysClearer>;
  /**
   * Keeps the store as it was found, and resolves once it is kept. Called on a commit with something to clear, and
   * awaited before the first write; a rejection stops the clear with nothing sent.
   */
  readonly keepBackup?: (store: Uint8Array) => Promise<void>;
  /** The journal: every line the clear reports, in order. */
  readonly line: (text: string) => void;
  /** Send the writes. Absent or false, the clear reads the remote, says what it would send and stops. */
  readonly commit?: boolean;
}
```

What a clear is asked to do, and with what.

Uses [`DelaysClearer`](#delaysclearer).

### `SavedDelaysCleared`

```ts
interface SavedDelaysCleared {
  /**
   * `nothing saved`, the store held no delay; `dry run`, nothing sent; `cleared`, every slot found is empty, on the
   * store's bytes as read back.
   */
  readonly outcome: 'nothing saved' | 'dry run' | 'cleared';
  /** The slots that held a delay when the store was read. */
  readonly found: readonly DelaySlot[];
}
```

What a clear did.

Uses [`DelaySlot`](usb.md#delayslot).

### `SavedDelaysClearModelName`

```ts
type SavedDelaysClearModelName = (typeof SAVED_DELAYS_CLEAR_MODELS)[number];
```

A model whose saved delays are cleared through its adoption record, one of [`SAVED_DELAYS_CLEAR_MODELS`](#saved_delays_clear_models).

Uses [`SAVED_DELAYS_CLEAR_MODELS`](#saved_delays_clear_models).

### `SavedDelaysClearRefusal`

```ts
class SavedDelaysClearRefusal extends Error {}
```

A clear that stops before sending anything, with the reason in its message.

### `SavedDelaysClearStopped`

```ts
class SavedDelaysClearStopped extends Error {}
```

A clear that stopped part way, the remote's store not what was predicted, with what landed in its message.

### `SavedDelaysClearUnitLabel`

```ts
type SavedDelaysClearUnitLabel = (typeof SAVED_DELAYS_CLEAR_UNITS)[number];
```

Uses [`SAVED_DELAYS_CLEAR_UNITS`](#saved_delays_clear_units).

### `setClock`

```ts
async function setClock(request: ClockSet | AdoptedClockSet): Promise<ClockResult>
```

**Set a running remote's clock to the computer's time, and read it back.** Every check that needs no remote first,
`targetOf`. Then read, the same in a dry run and a commit: the remote's version, which has to report the model's
architecture on a build whose clock address was read and not be in safe mode; its identity block, against the record;
the seven clock bytes. Then, on a commit: the second set to 0, the other six from the year down, the second last,
every write through the rail, and the seven bytes read again, which must give a time no earlier than the one written
and at most a few seconds after it.

Refused with [`ClockRefusal`](#clockrefusal) before anything is sent; a rail's refusal comes as the [`RailError`](usb.md#railerror) it throws, before
its write is sent; a clock that does not read back as written stops with [`ClockStopped`](#clockstopped).

Uses [`ClockSet`](#clockset), [`AdoptedClockSet`](#adoptedclockset), [`ClockResult`](#clockresult).

### `UnitRecords`

```ts
interface UnitRecords {
  text(label: string): string | undefined;
  where(label: string): string;
}
```

Where a caller keeps its units' records: the text of each, and where it is kept, for a refusal's wording.

### `UnrecordedConfigWrite`

```ts
interface UnrecordedConfigWrite extends Omit<ConfigWrite, 'units' | 'records' | 'region'> {
  readonly unrecorded: UnrecordedTarget;
  /**
   * **What was read off the remote before the first erase**, with what the remote said it is: called once, in a dry run
   * as in a commit, after the read and before anything that changes the remote is sent. **Required**, since it is the
   * one copy of what an erase destroys there is; a throw here stops the write with nothing written.
   */
  readonly keepRead: (read: UnrecordedRead) => void;
}
```

**A remote of a model, written with no record of it**: the third door beside [`CONFIG_WRITE_UNITS`](#config_write_units) and the adoption
record. A configuration is built for a model and not for a unit, so any remote of that model on a firmware build
whose write end was read takes it; taking the remote in first, [`adoptRemote`](remote-adopt.md#adoptremote), is a step of its own a person may
choose, and never one this door needs.

**What it checks in place of the unit**, before anything that changes the remote is sent, in a dry run as in a
commit: the model has to be one of [`ADOPTED_CONFIG_WRITE_MODELS`](#adopted_config_write_models), refused before anything is opened; on the cable the
remote has to state that model's architecture and a skin of that model, [`capabilitiesOf`](config.md#capabilitiesof), run a build whose write
end was read, [`ConfigWriteModel.sequenceReadOn`](#configwritemodel), not be in safe mode, and carry an identity block that tells a unit
apart. That block is what the rails then compare every command's permission with, so a remote swapped for another
after it was read is still refused; which unit it is, is not asked.

**What it reads in place of a record**: with no copy of what the remote holds, the write cannot know what an erase
destroys, so it reads that off the remote before the first erase, the full sequence's way of knowing it rather than
the fast path's. Every block from the configuration's base as far as the new configuration or the one the remote
holds reaches, by that one's own header, whichever is longer; or, with [`UnrecordedTarget.wholeRegion`](#unrecordedtarget), the whole
region a write may reach, as an adoption reads it. That read is handed to `keepRead` before anything is erased, it is
what every block is planned against, so only the blocks that differ are written and the bytes past the new
configuration in its last block go back as the remote held them, and a block past it is never erased. After that the
sequence is the full one: each erase measured against both neighbours, each block read back, and the whole
configuration read back before the restart.

The controls a measurement takes are not offered through it: `only`, `invalidate: false` and `restart: false` are
refused, as through an adoption record.

Uses [`ConfigWrite`](#configwrite), [`UnrecordedTarget`](#unrecordedtarget), [`UnrecordedRead`](#unrecordedread).

### `UnrecordedRead`

```ts
interface UnrecordedRead {
  readonly model: AdoptedConfigWriteModelName;
  readonly architecture: number;
  /** The skin the remote's version block states. */
  readonly skin: number;
  /** The firmware build the remote's version block states, as it states it: "0.2". */
  readonly firmware: string;
  /** The identity block read off the remote. */
  readonly identity: Uint8Array;
  /** What the remote held from its configuration's base, whole blocks, before anything was erased. */
  readonly region: Uint8Array;
  /** Whether `region` reaches the writable ceiling, `UnrecordedTarget.wholeRegion`. */
  readonly whole: boolean;
}
```

What [`UnrecordedConfigWrite.keepRead`](#unrecordedconfigwrite) is handed: the remote as it said it is, and what was read off it.

Uses [`AdoptedConfigWriteModelName`](#adoptedconfigwritemodelname).

### `UnrecordedTarget`

```ts
interface UnrecordedTarget {
  /** The model by the libraries' name, one of `ADOPTED_CONFIG_WRITE_MODELS`; any other is refused before anything is opened. */
  readonly model: string;
  /**
   * Read the whole region a write may reach before the first erase, from the configuration's base to the writable
   * ceiling, as an adoption reads it once, in place of the blocks the two configurations reach. Absent, false. What
   * a caller asks it for is an adoption record of what the remote holds once written, which needs the whole region.
   */
  readonly wholeRegion?: boolean;
}
```

The model a configuration is written to with no record, [`UnrecordedConfigWrite`](#unrecordedconfigwrite), and how much of it is read.

### `writeConfiguration`

```ts
async function writeConfiguration(
  request:
    | ConfigWrite
    | AdoptedConfigWrite
    | UnrecordedConfigWrite,
): Promise<ConfigWriteResult>
```

Write `request.config` to the unit on the cable, as the header lists: a unit of [`CONFIG_WRITE_UNITS`](#config_write_units) by its label,
a user's own remote by its adoption record, [`AdoptedConfigWrite`](#adoptedconfigwrite), or any remote of a model with no record of it,
[`UnrecordedConfigWrite`](#unrecordedconfigwrite), each of which says what its door adds. Resolves with what was done; throws a
[`ConfigWriteRefusal`](#configwriterefusal) for every refusal, and lets a fault of the remote or of a rail through as it is.

Uses [`ConfigWrite`](#configwrite), [`AdoptedConfigWrite`](#adoptedconfigwrite), [`UnrecordedConfigWrite`](#unrecordedconfigwrite), [`ConfigWriteResult`](#configwriteresult).
