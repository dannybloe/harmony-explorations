# More types of `@freeharmony-sdk/usb`

<!-- introduction -->
Types that names of the USB package use and that it does not export by name. An application meets them inside
what it is given and never has to import them.
<!-- /introduction -->

<!-- Generated from the source comments by `make api-reference-write`: change the source, not this page, apart from the introduction above. -->

### `AgreedLearnEvent`

```ts
type AgreedLearnEvent =
  | {
    readonly kind: 'press';
    readonly press: number;
    readonly of: number;
    readonly again?: LearnAgain;
    readonly message: string;
  }
  | { readonly kind: 'session'; readonly session: number; readonly event: LearnEvent }
  | {
    readonly kind: 'compared';
    readonly press: number;
    readonly agreesWith: readonly number[];
    readonly message: string;
  }
  | { readonly kind: 'outcome'; readonly outcome: AgreedLearnOutcome };
```

One thing a learn of two agreeing presses reports, in the shape [`LearnEvent`](#learnevent) has.

* `press`: a session is about to start, to take press `press` of `of`: 1 of 2, 2 of 2, and once more past two,
  with why the key is asked for again where it is. The message is the line a screen shows a person.
* `session`: an event of session `session`, as `learnOneCode` tells it, its outcome included. The remote is opened
  and judged once, before the first session, and that phase is told as the first session's.
* `compared`: a press heard as a code, compared with every one before it, and the presses it agrees with.
* `outcome`: how the learn ended, always last.

Uses [`LearnAgain`](#learnagain), [`LearnEvent`](#learnevent), [`AgreedLearnOutcome`](#agreedlearnoutcome).

### `AgreedLearnOutcome`

```ts
interface AgreedLearnOutcome {
  readonly result: AgreedLearnResult;
  /** Why, in a sentence, for every result. */
  readonly message: string;
  /** The code kept, on `agreed`. The codec's `recipe.codeOfCapture` makes it the code a device's command holds. */
  readonly capture?: LearnCapture;
  /** The two presses that agree, the earlier first, on `agreed`. */
  readonly agreed?: readonly [number, number];
  /** Which of the two presses was kept, `keptOf`, on `agreed`. */
  readonly kept?: number;
  /** How many presses were heard as codes. */
  readonly presses: number;
  /** How many sessions ran. */
  readonly sessions: number;
  /** Where and when the connection failed, on `disconnected`. */
  readonly disconnect?: LearnDisconnect;
  /** As `LearnOutcome.stopLearn`, for the last session. */
  readonly stopLearn?: 'unanswered' | 'refused';
}
```

How a learn of two agreeing presses ended, for a person and for an application, as [`LearnOutcome`](#learnoutcome) is.

Uses [`AgreedLearnResult`](#agreedlearnresult), [`LearnCapture`](#learncapture), [`LearnDisconnect`](#learndisconnect).

### `AgreedLearnResult`

```ts
type AgreedLearnResult =
  | 'agreed'
  | 'no-agreement'
  | 'learn-screen-left'
  | 'stopped'
  | 'stop-unanswered'
  | 'start-unanswered'
  | 'disconnected'
  | 'dry-run'
  | 'refused'
  | 'failed';
```

How a learn of two agreeing presses ended.

* `agreed`: two presses agree, [`AgreedLearnOutcome.agreed`](#agreedlearnoutcome), and the capture of one of them is kept,
  [`AgreedLearnOutcome.capture`](#agreedlearnoutcome).
* `no-agreement`: `LEARN_MOST_PRESSES` presses were heard as codes and no two agree, or `LEARN_MOST_SESSIONS`
  sessions ran without two that agree; no code is kept.
* `learn-screen-left`: a session's stop learn went unanswered or was refused, so no further session was started. On
  the Harmony 300 and 350, which have no screen, stop learn is the close of the capture file, and its message says
  to take the remote off the cable, which ends what the close did not.
* The rest as [`LearnResult`](#learnresult) says, for the session that ended the learn: `stopped`, also for a stop between two
  sessions; `stop-unanswered`, `start-unanswered`, `disconnected`, `dry-run`, `refused` and `failed`.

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

### `LearnAgain`

```ts
type LearnAgain =
  | 'nothing-heard'
  | 'not-a-code'
  | 'not-captured'
  | 'differ';
```

Why a press is asked for again: nothing was heard, what was heard was not a code or not heard whole, or the presses
heard as codes so far differ.

### `LearnAttention`

```ts
type LearnAttention =
  | 'wait'
  | 'press-now';
```

What a person must do while a learn runs.

### `LearnCapture`

```ts
interface LearnCapture {
  /** The carrier in hertz, rounded to a whole number. */
  readonly carrierHz: number;
  /** One carrier cycle in microseconds, as measured over the first flash, before rounding. */
  readonly periodUs: number;
  /** How many edges the first flash carried after its first, the count the period was measured over. */
  readonly edges: number;
  /** Flash, pause, flash and so on, starting and ending with a flash. */
  readonly durations: readonly number[];
  /**
   * How long the lamp stayed dark after the last flash before the session was stopped: at least this, since the
   * remote never sends the part of a pause it is still counting.
   */
  readonly quietAfterUs: number;
  /** True when the session was stopped while a flash was under way, whose length was then never sent. */
  readonly cutInAFlash: boolean;
}
```

What a learn session heard, as times: the carrier and the flashes and pauses in turn.

**Every number is microseconds as the remote counted them**, whole numbers from a timer that runs at a quarter of
the instruction clock, which at the 4 MIPS read on the Harmony 700 is one microsecond. A flash is measured from
its first edge to its last, so it reads short of the lamp's on time by part of one carrier cycle; nothing here
adds that back, since the firmware's own measure is what a comparison against another remote can check.

### `LearnDisconnect`

```ts
interface LearnDisconnect {
  readonly during: LearnPhase;
  /** Whether it was a write or a read that threw. */
  readonly operation: 'write' | 'read';
  /** Milliseconds from the start of the session, the moment before the start was written, to the failure. */
  readonly atMs: number;
  /** Milliseconds from the last report read to the failure; absent when no report was read. */
  readonly sinceLastReportMs?: number;
  /** The last report written whole; absent when the start itself failed. */
  readonly lastSent?: Uint8Array;
  /** The last report read; absent when none was. */
  readonly lastRead?: Uint8Array;
  /** What the channel threw, in its own words. */
  readonly message: string;
}
```

A session that ended because its channel failed: a write or a read that threw, which where it was seen was the remote
gone from the bus. **The session cannot tell why**, so the error's own words are kept, with when it came and what
had passed just before, so a later run can put a press, a report and the failure in order.

Uses [`LearnPhase`](#learnphase).

### `LearnEvent`

```ts
type LearnEvent =
  | { readonly kind: 'phase'; readonly phase: LearnRunPhase }
  | { readonly kind: 'attention'; readonly attention: LearnAttention; readonly message: string }
  | { readonly kind: 'report'; readonly atMs: number; readonly heard: boolean }
  | { readonly kind: 'outcome'; readonly outcome: LearnOutcome };
```

One thing a learn reports, in the shape a sync reports in: a screen needs no more than the latest of each kind, and
the outcome is always the last event of a run that got as far as asking whether the unit is one it may learn on.

Uses [`LearnRunPhase`](#learnrunphase), [`LearnAttention`](#learnattention), [`LearnOutcome`](#learnoutcome).

### `LearnOutcome`

```ts
interface LearnOutcome {
  readonly result: LearnResult;
  /** Why, in a sentence, for every result but `captured`. */
  readonly message?: string;
  /** What was heard, on `captured`. The codec's `recipe.codeOfCapture` makes it the code a device's command holds. */
  readonly capture?: LearnCapture;
  /** Where and when the connection failed, on `disconnected`. */
  readonly disconnect?: LearnDisconnect;
  /**
   * Present when the remote was asked to leave the learn screen and did not, unanswered or refused: it may still show
   * "Ready to learn" until it is taken off the cable. The result and the capture stand either way.
   */
  readonly stopLearn?: 'unanswered' | 'refused';
}
```

How a learn ended, for a person and for an application. **Words for a person, data for an application**, as a
sync's outcome: `message` names no command, script, path or switch; what an application acts on is `result`, the
capture and the disconnect.

Uses [`LearnResult`](#learnresult), [`LearnCapture`](#learncapture), [`LearnDisconnect`](#learndisconnect).

### `LearnPhase`

```ts
type LearnPhase =
  | 'start learn'
  | 'start'
  | 'waiting'
  | 'listening'
  | 'stopping'
  | 'stop learn';
```

Where a session stood when its channel failed: start learn being sent or its answer read, the start being sent, the
wait for a first report, the listening after one, the stop being sent or its answer read, or stop learn being sent
or its answer read.

### `LearnResult`

```ts
type LearnResult =
  | 'captured'
  | 'not-captured'
  | 'not-a-code'
  | 'nothing-heard'
  | 'stopped'
  | 'stop-unanswered'
  | 'start-unanswered'
  | 'disconnected'
  | 'dry-run'
  | 'refused'
  | 'failed';
```

How a learn ended.

* `captured`: a key was heard and the reports made a capture that holds a code, [`LearnOutcome.capture`](#learnoutcome).
* `not-captured`: something was heard, and the reports did not make a capture; the message says why, and what to
  do where something can be done.
* `not-a-code`: the reports made a capture, and it holds no code, `notACode`: a lone flash, or a repeat frame
  alone. The key is to be pressed again.
* `nothing-heard`: the session waited its whole time and nothing was heard.
* `stopped`: the caller stopped the session before anything was heard.
* `stop-unanswered`: the remote did not answer the stop, which by the reading means the session had already ended.
* `start-unanswered`: the remote did not answer the request to show "Ready to learn", so the session was not opened
  and nothing more was sent to it.
* `disconnected`: the connection to the remote failed inside the session, [`LearnOutcome.disconnect`](#learnoutcome) says where and
  when; nothing more was sent to it.
* `dry-run`: the remote was read and judged, and nothing that is not a read was sent.
* `refused`: the remote was not asked to learn: a unit the library does not name, a remote that is not that unit or
  model, or the rail at the start. Nothing but reads reached it.
* `failed`: an error the run does not know ended it, and is thrown on to the caller after this outcome. A session
  that was open had been stopped first, `runLearnSession`.

### `LearnRunPhase`

```ts
type LearnRunPhase =
  | 'identify'
  | 'start-learn'
  | 'waiting'
  | 'listening'
  | 'stopping'
  | 'stop-learn';
```

What a learn is doing, in the order it does it: the remote read and judged, the remote asked to show "Ready to
learn", the session open and waiting for a key, listening a moment longer once something was heard, the session
being stopped, and the remote sent back from the learn screen. A learn that ends early leaves out the phases after.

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

### `WritePermission`

```ts
interface WritePermission {
  /** The architecture of the connected remote, as the remote itself reports it. */
  readonly architecture: number;
  /** Length in bytes of the config being written, which bounds the region. */
  readonly configLength: number;
  /** A verified backup of this exact unit's original flash exists, kept by the caller. */
  readonly originalDumpVerified: boolean;
  /**
   * What the config's wrapper states about the remote it was built for, exactly as it states it.
   *
   * The six fields are protocol, skin, flash, board, `SOFTWARETYPE` and `ARCHITECTURE`, section 87,
   * and `compareIntendedVersion` is what compares them. An absent or empty field matches anything,
   * per the format's own rule, so `{}` is legal and means the config claimed nothing: a container
   * read off a remote has no wrapper and therefore no claim. A field this library cannot compare is
   * a refusal rather than something skipped.
   *
   * **This was a boolean until 30 August 2026** and the note attached to it was about the six
   * fields being four in an earlier reading. That was the right worry about the wrong thing: the
   * risk was never that a caller would compare the wrong number of fields, it was that no caller
   * compared any of them. Section 225.
   */
  readonly intendedVersion: StatedVersion;
  /**
   * The remote's own `GET_VERSION` reply, as it came off the wire.
   *
   * Both halves of the compatibility check come from here: the fields the config is compared
   * against, and the architecture, which is cross checked against `architecture` above rather than
   * taken on the caller's word. A caller that read a version block from one remote and an
   * architecture from somewhere else is refused.
   */
  readonly versionBlock: Uint8Array;
  /**
   * The identity block read off the connected remote, as `readUnitIdentity` returned it.
   *
   * **This was `targetIsTheSpareRemote`, a boolean, until 30 August 2026**, section 226. Two Harmony
   * Ones enumerate identically, so section 188 recorded the question as one the library could not
   * answer, and every caller answered it `true`. It can be answered: the unit's own program memory
   * holds a 64 byte identity block whose two GUIDs are what Logitech's own service takes as a
   * serial. The decision was to identify a unit the way the vendor does rather than to invent a
   * fingerprint, which was this project's own earlier proposal.
   */
  readonly identityBlock: Uint8Array;
  /**
   * The identity of the unit that **may** be written to, from wherever the caller keeps it.
   *
   * Not a table in this library, deliberately: a unit identifier is that unit's hardware identity, so this
   * project's scripts keep it with their records of its own remotes and an application with its user's data, in
   * the adoption record it took of a user's own remote, decision 47. Either the whole block or the 32 byte
   * discriminator, since a stored copy is the shorter one.
   */
  readonly permittedUnit: Uint8Array;
}
```

Everything that has to be true before a write is even considered.

Deliberately not defaulted. A caller that has not thought about whether there is a verified
backup of this exact unit's flash cannot construct one of these by accident, and the booleans that remain
are facts about the world that no code here can check for itself.

**One of them stopped being a boolean on 30 August 2026**, section 225. `intendedVersionMatches`
asked the caller whether the config's `INTENDEDVERSION` matches the connected remote, over six
fields, and the answer every caller gave was `true`. So the rail whose whole job is refusing a
config built for a different remote was a comment. It takes the two **inputs** now, what the
config states and what the remote reported, and performs the comparison itself, which is the only
shape a caller cannot get wrong by being optimistic.

Uses [`StatedVersion`](usb.md#statedversion).
