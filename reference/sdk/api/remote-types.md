# More types of `@freeharmony-sdk/remote`

<!-- introduction -->
Types that names of the remote package use and that it does not export by name. An application meets them inside
what it is given and never has to import them.
<!-- /introduction -->

<!-- Generated from the source comments by `make api-reference-write`: change the source, not this page, apart from the introduction above. -->

### `BodyType`

```ts
type BodyType = 'application/json' | 'image/png';
```

The two kinds of body an answer carries, `answering-a-sync.md` "A document has to arrive as the object itself".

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
}
```

Uses [`TouchRequestSession`](usb-types.md#touchrequestsession), [`TouchSyncMode`](remote-write.md#touchsyncmode), [`TouchPowerSource`](usb.md#touchpowersource).
