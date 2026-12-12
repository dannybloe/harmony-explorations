# More types of `@freeharmony-sdk/remote`

<!-- introduction -->
Types that names of the remote package use and that it does not export by name. An application meets them inside
what it is given and never has to import them.
<!-- /introduction -->

<!-- Generated from the source comments by `make api-reference-write`: change the source, not this page, apart from the introduction above. -->

### `BatteryRead`

```ts
interface BatteryRead {
  /** The battery in millivolts, as the remote answered it. */
  readonly millivolts: number;
  /** The architecture the remote states. */
  readonly architecture: number;
  /** The firmware build the remote states. */
  readonly firmware: string;
}
```

What [`ConfigWrite.onBattery`](remote-write.md#configwrite) is handed: the reading, and the architecture and build it was read on.

### `BodyType`

```ts
type BodyType = 'application/json' | 'image/png';
```

The two kinds of body an answer carries, `answering-a-sync.md` "A document has to arrive as the object itself".

### `LiveSettingsRead`

```ts
type LiveSettingsRead =
  | { readonly live: OneLiveSettings; readonly held: Container }
  | { readonly notRead: string };
```

What [`ConfigWrite.onLiveSettings`](remote-write.md#configwrite) is handed: the settings read and the configuration the remote holds, which says
what each started at, or why none were read.

Uses [`OneLiveSettings`](remote.md#onelivesettings), [`Container`](config.md#container).

### `PreparedSet`

```ts
interface PreparedSet {
  readonly entries: ReadonlyMap<string, SetAnswer & { readonly etag: string }>;
  /** How many tags the set stated and how many are ours. */
  readonly tags: { readonly stated: number; readonly ours: number };
}
```

A set as the answerer uses it: each answer under its key, every one with a tag.

Uses [`SetAnswer`](remote-write.md#setanswer).

### `SavedDelaysRead`

```ts
type SavedDelaysRead =
  | { readonly slots: readonly DelaySlot[] }
  | { readonly notRead: string };
```

What [`ConfigWrite.onSavedDelays`](remote-write.md#configwrite) is handed: the slots that hold a key, or why none were read.

Uses [`DelaySlot`](usb.md#delayslot).

### `SavedDelaysReport`

```ts
type SavedDelaysReport =
  | { readonly found: readonly recipe.SavedDelayFound[]; readonly message?: string }
  | { readonly notRead: string };
```

**What a sync found saved on the remote**, [`SyncOutcome.savedDelays`](remote-write.md#syncoutcome): either the delays read, or why they were not.

* `found`, every saved delay that differs from what the configuration built from the document states for the same
  device, and every one under a key no device of the document is saved under, `recipe.SavedDelayFound`, with what
  becomes of it: `kept`, the new configuration reads it back at every start and it wins over the document's;
  `swept`, no device of the new configuration reads it back, so the remote erases it at its next start, a device kept
  from a takeover whose earlier identifier it was saved under among them, [`SyncRequest.formerIdentifiers`](remote-write.md#syncrequest); `left`, no
  device reads it back and the new configuration sweeps nothing, so it stays saved, as under the configuration built
  from a document with no device and no activity. Empty
  where nothing saved differs. **`recipe.takeSavedDelays` takes them into the document** in one call, after which the
  same sync finds nothing to report.
* `message`, the same in a sentence for a person, where anything was found.
* `notRead`, why nothing was read: a firmware build whose store's shape nobody has read.

**Clearing a saved value is not built.** It is a write to the remote's settings store, which has its own rail and is
permitted on the 0.2 builds for the first five slots of each table and on the Harmony 650's 0.4, the Harmony 665's 0.5
and the Harmony 700's 2.8 for all eight; a sync does not
widen it, and the remote's own sweep at its next start clears every value no device reads back, where the new
configuration has one.

Uses [`recipe.SavedDelayFound`](config-recipe.md#recipesaveddelayfound).

### `TouchSyncOptions`

```ts
interface TouchSyncOptions {
  /** A session opened on the Touch, `openTouchRequestSession`; its rail and its unit check are its own. */
  readonly session: TouchRequestSession;
  readonly mode: TouchSyncMode;
  /**
   * The text `/tde/powerstate` gave, read through the read only route before the session was opened,
   * `readTouchPowerSource`; `answerTouchSync` reads it itself. The run refuses before anything acts unless it is `usb`.
   */
  readonly powerSource: TouchPowerSource;
  /** The folder every request, answer and handed up document is kept in; new or empty. */
  readonly folder: string;
  /** Each line of `SYNC_LINES` as it happens. */
  readonly report?: (line: string) => void;
  /**
   * How far the sync down is, after the remote has said what it wants: `total` every document and picture its lists
   * asked for so far, the two endings not counted, and `done` those whose answers were written, told as a list's
   * answers begin to be written and again once the remote took them. The hand over reports none, since what the
   * remote hands up is its own and nothing states how much.
   */
  readonly onProgress?: (progress: { readonly done: number; readonly total: number }) => void;
  /** How long to wait after an empty request list before reading again, in milliseconds; 1000 when absent. */
  readonly pollMs?: number;
  /**
   * How long to wait before sending the sync request again after it answered 202, in milliseconds; 15000 when
   * absent, MyHarmony's wait, four times at most.
   */
  readonly busyWaitMs?: number;
  /** How many empty request lists in a row end the run as a refusal; 300 when absent. */
  readonly maxEmptyLists?: number;
  /** How often one address may be handed out in the run before it refuses; `MAX_HAND_OUTS` when absent. */
  readonly maxHandOuts?: number;
  /**
   * **What the remote is expected to hold**, for a sync through a user's adoption record: each
   * configuration document by its key, with the tag the record says the remote holds it under, or undefined where the
   * record saw it asked for with none. Absent, nothing is compared.
   *
   * Given, the run compares twice, and where either finds the remote changed it delivers nothing and ends `notHeld`:
   *
   * * **what the remote hands up**: a document handed up in the hand over is a change made on its own screens since
   *   the record, so the run stops after the hand over, the change committed under a tag of ours as in any sync and no
   *   sync started, as a clash with the set stops;
   * * **the tags it reports**: each list of the sync down is compared before any of it is answered, every document of
   *   the record against the tag its request carries. A difference before anything was delivered answers the rest of
   *   the sync as `unchanged` answers it, every document 304 against its own tag, so the sync is committed with what
   *   the remote held and nothing of the set; one after an answer of 200 was written is a refusal mid sync, which
   *   cannot be undone, and the reference's order makes it the unexpected case: the six documents come first.
   */
  readonly holding?: ReadonlyMap<string, string | undefined>;
  /**
   * **A change handed up that the set also holds is answered by the set**, where the caller was asked to write a
   * remote that differs from its record all the same: the change made on the remote's own screens is committed as it
   * is in the hand over, then replaced by the set's copy in the sync, which is what the application chose. Absent, such a clash stops the run after the hand over, so a set built from the
   * remote's documents before that change never reverts it unasked.
   */
  readonly overwriteHandedUp?: boolean;
}
```

Uses [`TouchRequestSession`](usb-types.md#touchrequestsession), [`TouchSyncMode`](remote-write.md#touchsyncmode), [`TouchPowerSource`](usb.md#touchpowersource).
