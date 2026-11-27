# More types of `@freeharmony-sdk/usb`

<!-- introduction -->
Types that names of the USB package use and that it does not export by name. An application meets them inside
what it is given and never has to import them.
<!-- /introduction -->

<!-- Generated from the source comments by `make api-reference-write`: change the source, not this page, apart from the introduction above. -->

### `FileFamilyUnit`

```ts
interface FileFamilyUnit {
  /** The name of its record; refused unless it is a key of `FILE_FAMILY_UNITS`, which gives its model and skin. */
  readonly label: string;
  /** Where the record is kept, for the account's line that the unit matched it. */
  readonly record: string;
}
```

The unit a file write is meant for, as the caller records it.

### `TouchAnswer`

```ts
interface TouchAnswer {
  /** The request's name, as the rail decoded it. */
  readonly name: string;
  readonly tier: TouchRequestTier;
  /** The answer as the remote served it, `Response,` and JSON, or empty when it served nothing. */
  readonly text: string;
  /**
   * The answer's bytes exactly as they arrived, before any decoding. `text` is these bytes read as UTF-8, which
   * replaces a byte that is not valid there, so a file's contents are kept from here and not from `text`.
   */
  readonly bytes: Uint8Array;
  /** For a write of answers, what the remote answered its announcement. */
  readonly announcement?: string;
}
```

What a request answered.

Uses [`TouchRequestTier`](#touchrequesttier).

### `TouchRequestSession`

```ts
interface TouchRequestSession {
  request(line: string): Promise<TouchAnswer>;
  /**
   * Write the test switch, `/tde/enable`: `1` turns the remote's test mode on and `0` off, no other value. Judged
   * by `assertTouchSwitchWriteAllowed` before anything is sent, so it needs all three flags and the unit the
   * session is for, and the write of `0` needs exactly what the write of `1` does.
   */
  writeSwitch(value: string): Promise<void>;
}
```

A session on one Touch. **`request` is its whole surface**, which a test enumerates: the transport, the
identity file and the unit record stay in the closure, so nothing reachable from the object can send a
report around the rail.

Uses [`TouchAnswer`](#touchanswer).

### `TouchRequestTier`

```ts
type TouchRequestTier =
  | 'read'
  | 'sync'
  | 'read back'
  | 'recovery'
  | 'file transfer'
  | 'announcement';
```

Which list a request line's name is on.

### `WindowRetry`

```ts
interface WindowRetry {
  /** The absolute flash address the window starts at, as it was sent. */
  readonly at: number;
  /** 1 for the first retry, up to `MAX_WINDOW_RETRIES`. */
  readonly attempt: number;
  /** What the failed attempt threw, passed on untouched so a caller can print the real reason. */
  readonly error: unknown;
}
```

One window that had to be asked for again: where it starts, which retry this is, and why.
