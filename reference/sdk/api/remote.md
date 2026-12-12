# `@freeharmony-sdk/remote`

<!-- introduction -->
The remote package's main entry: reading a remote's configuration over the cable, whole and checked, with what
each model's read needs. The sync of a document and the pretend remote are on [its write subpath](remote-write.md).
<!-- /introduction -->

<!-- Generated from the source comments by `make api-reference-write`: change the source, not this page, apart from the introduction above. -->

## A firmware file

The image and a description of it in one ZIP, named by its fingerprint, the image alone trusted.

The supported firmware fetched from archive.org on the application's say, its cache looked in first, every file held to its fingerprint.

### `FetchedFirmware`

```ts
interface FetchedFirmware {
  /** The firmware file's name, less `.zip`. */
  readonly name: string;
  /** The firmware file as found, the bytes an install is given. */
  readonly file: Uint8Array;
  /** The file read, its image checked. */
  readonly firmware: UnpackedFirmware;
  /** Where it came from. */
  readonly from: 'cache' | 'archive.org';
}
```

A supported firmware found, and where.

Uses [`UnpackedFirmware`](#unpackedfirmware).

### `fetchSupportedFirmware`

```ts
async function fetchSupportedFirmware(
  model: string,
  options: FirmwareFetchOptions = {},
): Promise<FetchedFirmware | undefined>
```

**The firmware the libraries support on `model`**, from the cache or, with `download`, from archive.org. Undefined
when the cache does not hold it and `download` is not given. Refused with [`FirmwareFetchError`](#firmwarefetcherror) for a model with no
supported firmware, and for a download that fails, answers anything but the file, or gives a file that is not the one
the list names, on each of its two tries. A cached file that is not is passed over, and with `download` fetched
again and replaced.

Uses [`FirmwareFetchOptions`](#firmwarefetchoptions), [`FetchedFirmware`](#fetchedfirmware).

### `firmwareAddress`

```ts
function firmwareAddress(name: string): string
```

The address of a firmware file on archive.org, by its name less `.zip`.

### `FirmwareCache`

```ts
interface FirmwareCache {
  /** The file of that name, or undefined when the cache holds none. */
  read(name: string): Promise<Uint8Array | undefined>;
  /** Keep the file under that name, replacing one the cache holds. */
  write(name: string, file: Uint8Array): Promise<void>;
}
```

Where the application keeps firmware files, by their names less `.zip`.

### `FirmwareDescription`

```ts
interface FirmwareDescription {
  /** The version of this description's layout. */
  readonly format: 1;
  /** The model's name, `Harmony 600`. */
  readonly model: string;
  /** The skin the remote reported, or the package named, where one is known. */
  readonly skin?: number;
  /** The platform number the remote reported, or the package named. */
  readonly architecture: number;
  /** The version the image's own header states. */
  readonly version: string;
  /** The version the remote reported when the image was read off it, where it was. */
  readonly reportedVersion?: string;
  /** The image's length in bytes. */
  readonly size: number;
  /** The SHA-256 of the image, in lowercase hex. */
  readonly sha256: string;
  /** The checksum the image's header stores, which the image verified against. */
  readonly checksum: number;
  /** Where the image came from. */
  readonly source: FirmwareSource;
  /** The day the image was taken, `YYYY-MM-DD`. */
  readonly date: string;
}
```

The description a firmware file carries beside its image, the `.json`.

Uses [`FirmwareSource`](#firmwaresource).

### `FirmwareFacts`

```ts
interface FirmwareFacts {
  readonly version: string;
  readonly size: number;
  readonly sha256: string;
  readonly checksum: number;
}
```

What the image says of itself, computed from its bytes alone.

### `FirmwareFetchError`

```ts
class FirmwareFetchError extends Error {}
```

A supported firmware that could not be had, with the reason in its message.

### `FirmwareFetchOptions`

```ts
interface FirmwareFetchOptions {
  /** The application's cache, looked in first and written to after a download. */
  readonly cache?: FirmwareCache;
  /** Fetch from archive.org when the cache does not hold the file. False when absent, so nothing goes out. */
  readonly download?: boolean;
  /** The way a request goes out, the platform's `fetch` unless the application gives its own. */
  readonly fetch?: typeof fetch;
}
```

How a supported firmware is to be found.

Uses [`FirmwareCache`](#firmwarecache).

### `FirmwareFile`

```ts
interface FirmwareFile {
  readonly name: string;
  readonly description: FirmwareDescription;
  readonly bytes: Uint8Array;
}
```

A firmware file: its name without an extension, its description, and the archive's bytes.

Uses [`FirmwareDescription`](#firmwaredescription).

### `FirmwareFileError`

```ts
class FirmwareFileError extends Error {}
```

A firmware file that cannot be written or read.

### `firmwareFileName`

```ts
function firmwareFileName(model: string, facts: Pick<FirmwareFacts, 'version' | 'sha256'>): string
```

The file's name without an extension: the model, the version and the first eight hex digits of the SHA-256.

Uses [`FirmwareFacts`](#firmwarefacts).

### `FirmwareOrigin`

```ts
interface FirmwareOrigin {
  /** The model's name, `Harmony 600`. */
  readonly model: string;
  readonly skin?: number;
  readonly architecture: number;
  readonly reportedVersion?: string;
  readonly source: FirmwareSource;
  /** When the image was taken. */
  readonly date: Date;
}
```

What the image cannot say about itself, given by whoever packs it.

Uses [`FirmwareSource`](#firmwaresource).

### `FirmwareSource`

```ts
type FirmwareSource =
  | 'remote'
  | 'stored copy'
  | 'package';
```

Where an image came from: read off a remote that runs it, the copy a remote keeps of the firmware it installs, or
cut from Logitech's own firmware package.

### `isSupportedFirmware`

```ts
function isSupportedFirmware(model: string, facts: FirmwareFacts): boolean
```

Whether an image is the firmware the libraries support on that model, judged by its fingerprint alone.

Uses [`FirmwareFacts`](#firmwarefacts).

### `packFirmware`

```ts
function packFirmware(image: Uint8Array, origin: FirmwareOrigin): FirmwareFile
```

A firmware file of an image: refused unless the image is exactly the length its header states and verifies by
its checksum.

Uses [`FirmwareOrigin`](#firmwareorigin), [`FirmwareFile`](#firmwarefile).

### `SUPPORTED_FIRMWARE`

```ts
const SUPPORTED_FIRMWARE: readonly SupportedFirmware[]
```

**The firmware the libraries support**, one version per model: the version they were built against and are tested
on, every function of the model with it. A remote running anything else is read, backed up and its firmware saved,
and offered this version before anything is written to it.

The fingerprint decides, never the version string: two builds can state the same version, as the Harmony 600's and
650's 0.2 do and differ, so a file is the supported firmware only when its image's SHA-256 is the one here.

Uses [`SupportedFirmware`](#supportedfirmware).

### `SupportedFirmware`

```ts
interface SupportedFirmware {
  /** The model's name, as `remoteModel` gives it, `Harmony 650`. */
  readonly model: string;
  /** The version the image's own header states. */
  readonly version: string;
  /** The SHA-256 of the image, in lowercase hex. */
  readonly sha256: string;
}
```

The one firmware version the libraries fully support on a model, known by its image's fingerprint.

### `supportedFirmwareOf`

```ts
function supportedFirmwareOf(model: string): SupportedFirmware | undefined
```

The firmware the libraries support on a model, or undefined for a model with none.

Uses [`SupportedFirmware`](#supportedfirmware).

### `UnpackedFirmware`

```ts
interface UnpackedFirmware {
  /** The member's name less `.bin`. */
  readonly name: string;
  /** The image, verified by its own checksum. */
  readonly image: Uint8Array;
  /** The version, size, fingerprint and checksum, computed from the image. */
  readonly facts: FirmwareFacts;
  /** The description as the file states it, parsed and not checked, or undefined where there is none to parse. */
  readonly stated?: Partial<FirmwareDescription>;
  /** Each way the description disagrees with the image or the name, in words; empty where nothing does. */
  readonly differences: readonly string[];
}
```

A firmware file read back: the image, what it says of itself, and the description as the file states it.

Uses [`FirmwareFacts`](#firmwarefacts), [`FirmwareDescription`](#firmwaredescription).

### `unpackFirmware`

```ts
function unpackFirmware(archive: Uint8Array): UnpackedFirmware
```

A firmware file read back. Refused unless the archive holds exactly one `.bin` and that image verifies; the
description is parsed where there is one and every disagreement with the image is reported, never acted on.
What an operating system adds when a person zips the file again, macOS's `__MACOSX/` copies and `.DS_Store`, and
folder entries are left out first.

Uses [`UnpackedFirmware`](#unpackedfirmware).

## Reading a configuration off a remote

The read, and what each model's read needs.

What a running Harmony One holds of the settings a person changes on it, read off its data memory, its clock as a time among them; and what of it a person changed since it started, held against a document and taken into it.

A remote's battery read and judged before a write, by its configuration's curve and its firmware's cut off.

A remote's firmware saved as a file of its own, cut by its header's length and checked whole by its checksum.

### `BATTERY_CURVE_GROUP`

```ts
const BATTERY_CURVE_GROUP = 5
```

The parameter block's group holding the curve the firmware walks off its charger, on both architectures.

### `BATTERY_CUT_OFFS`

```ts
const BATTERY_CUT_OFFS: readonly BatteryCutOff[]
```

**The cut off per build**, read in each image: the battery routine compares its own millivolts with the literal
after converting them, only where the remote's scale word is not erased, and on the Harmony 600, 650, 665 and 700
only where `PORTB` bit 1 reads clear. The Harmony 600's and 650's 0.2 at `0x112A4` set a flag at the first reading
below 1900; the 650's 0.4 and the 665's 0.5 at `0x131D6` and the 700's 2.8 at `0x0FD06` measure up to five times,
1900 and 2200, and arm the sleep only when all five fall below; the One's 3.4 at `0x2385C` sets its flag at the first
reading below 3400, only where `PORTB` bit 1 reads set, its charger absent. The sleep that follows turns both lights
off, sleeps and restarts the remote: `0x1940E` on 0.2, `0x1A824` on 0.4, `0x1A9D4` on 0.5 and `0x1AB56` on 2.8. On
the One it is `0x2C9A4`, which waits for its charger before it restarts.

Uses [`BatteryCutOff`](#batterycutoff).

### `batteryCurveOf`

```ts
function batteryCurveOf(configuration: Container): readonly number[] | undefined
```

The curve a configuration's firmware walks off its charger, base slot 15 group 5, or undefined where the group is not
the length the architecture's firmware demands: a build then keeps the level it has rather than walk it.

Uses [`Container`](config.md#container).

### `BatteryCutOff`

```ts
interface BatteryCutOff {
  /** The architecture the build runs on. */
  readonly architecture: number;
  /** The build, as the version block states it. */
  readonly firmware: string;
  /** The reading below which the remote arms its low battery sleep. */
  readonly millivolts: number;
  /** How many readings in a row, a short wait apart, must fall below it in one measurement. */
  readonly readings: number;
}
```

A firmware build's own low battery cut off, a literal in its battery routine.

### `batteryCutOffOf`

```ts
function batteryCutOffOf(architecture: number, firmware: string): BatteryCutOff | undefined
```

The build's cut off from [`BATTERY_CUT_OFFS`](#battery_cut_offs), or undefined for a build not named there.

Uses [`BatteryCutOff`](#batterycutoff).

### `BatteryJudgement`

```ts
interface BatteryJudgement {
  /** The reading, in millivolts. */
  readonly millivolts: number;
  /** The level the remote would take from it, by its configuration's curve; undefined without a usable curve. */
  readonly level: number | undefined;
  /** The reading at or below which the level falls to 2, where the remote starts warning; undefined without a curve. */
  readonly lowAt: number | undefined;
  /** The build's own cut off; undefined where the build is not named in `BATTERY_CUT_OFFS`. */
  readonly cutOff: BatteryCutOff | undefined;
  /**
   * `below cut off` under the build's cut off, `low` at or under `lowAt`, `fine` above it, and `unknown` where the
   * curve is missing and the reading is above the cut off or the cut off is not known.
   */
  readonly state: BatteryState;
}
```

A battery reading and what the remote itself would make of it.

Uses [`BatteryCutOff`](#batterycutoff), [`BatteryState`](#batterystate).

### `batteryLevel`

```ts
function batteryLevel(
  curve: readonly number[],
  millivolts: number,
  current: number = START_LEVEL,
): number
```

**The level the firmware takes from a reading**, walking `curve` a pair at a time from level 0: at or below a pair's
first value the walk stops at the level it has reached; between the pair's two values it takes the next level up
where the remote's level `current` is above it and stays otherwise, which is the hysteresis; above the second it
goes on. Past the last pair it is the number of pairs. The 600's 0.2 at `0x112C6`, the 650's 0.4 and the 665's 0.5 at
`0x13218`, the 700's 2.8 at `0x0FD48` and the One's 3.4 at `0x23882` walk it so.

On the Harmony One this is the walk's answer and not yet the level: its 3.4 then keeps the level from falling while
the charger is present and from rising while it is absent (`0x2391A` to `0x23936`), and with the charger absent and
a flag at `0x119` set it keeps the level without measuring at all. So for a One, a `current` below the answer means
the level stays `current` off the charger, and one above it means it stays `current` on the charger. A judgement
walks from 7, the level of a One off its charger coming down from full, which the clamp leaves as the walk gives it.

### `BatteryOptions`

```ts
interface BatteryOptions {
  /** The configuration the remote holds, whose curve the remote walks. */
  configuration?: Container | undefined;
  /** The architecture the remote reports; taken from the configuration where absent. */
  architecture?: number | undefined;
  /** The firmware build the remote reports, which picks the cut off. */
  firmware?: string | undefined;
}
```

What a judgement may know besides the reading.

Uses [`Container`](config.md#container).

### `BatteryReader`

```ts
interface BatteryReader {
  /** The version block, as `HarmonyRemote.getVersion` gives it, which also tells the remote its architecture. */
  getVersion(): Promise<Uint8Array>;
  /** The hardware feature read, as `HarmonyRemote.readHardwareFeature` gives it: two bytes, high byte first. */
  readHardwareFeature(detail: number): Promise<Uint8Array>;
}
```

What a battery read needs of a remote, and nothing more: no write method is on it.

### `BatteryReadRefusal`

```ts
class BatteryReadRefusal extends Error {}
```

A battery read refused before the battery is asked for: an architecture or a build whose read nobody read.

### `BatteryState`

```ts
type BatteryState =
  | 'fine'
  | 'low'
  | 'below cut off'
  | 'unknown';
```

How the reading stands against the remote's two tests.

### `ConfigRead`

```ts
interface ConfigRead {
  readonly profile: RemoteProfile;
  readonly header: ConfigHeader;
  readonly versionBlock: Uint8Array;
  readonly bytes: Uint8Array;
  readonly durationMs: number;
  /**
   * How many windows had to be asked for again.
   *
   * Reported rather than swallowed: a read that needed retries is still a good read, since every
   * window is verified by the sequence check and the whole file by the end marker and the trailer
   * checksum, but a link that needs them constantly is a fault somebody should see. Zero is the
   * normal value and the one worth noticing when it changes.
   */
  readonly retries: number;
  /**
   * **Our record, as the configuration read carries it**: the document a configuration of ours was built from, by its
   * id and its checksum, its devices' and activities' names with the catalogue devices and types it states, and the
   * FHSDK's version that built it, so an application that reads its own build back finds the document it keeps,
   * `matchRecord`, or takes the remote over with the record's choices offered, `beginTakeover`. A record of a version
   * this build does not read is said to be one, `OurRecordOfAnotherVersion`. Undefined where the configuration carries
   * none, as Logitech's do, and where the codec cannot read the container at all.
   *
   * It says who built the configuration and from what, and never which remote holds it: the same file can sit on two
   * remotes.
   */
  readonly record: OurRecord | OurRecordOfAnotherVersion | undefined;
  /**
   * Why a record marked as ours could not be read, damaged; undefined where it read, where it is of another version
   * and where there is none. Said beside the read rather than thrown, since the configuration itself passed both
   * closures and is still a good read, and never folded into `record` being undefined, since an application that took
   * "no record" for a configuration of somebody else's would not look for the document it keeps.
   */
  readonly recordUnreadable: string | undefined;
}
```

A configuration read off a remote, checked: the profile it was read with, its header, the remote's version
block, and the bytes.

Uses [`RemoteProfile`](#remoteprofile), [`ConfigHeader`](remote-read.md#configheader), [`OurRecord`](config.md#ourrecord-type), [`OurRecordOfAnotherVersion`](config.md#ourrecordofanotherversion).

### `ConfigReader`

```ts
interface ConfigReader {
  getVersion(): Promise<Uint8Array>;
  readFlash(address: number, count: number): Promise<Uint8Array>;
}
```

What a config read needs from a remote, and deliberately nothing more.

Narrower than [`HarmonyRemote`](usb.md#harmonyremote) on purpose. It makes the pipeline testable against a plain object
that serves bytes from a file, and it means this module cannot reach a write path even by
mistake, because no write method exists on the type it holds.

### `FIRMWARE_PLACES`

```ts
const FIRMWARE_PLACES: Readonly<Record<number, FirmwarePlace>>
```

**Where each architecture keeps its application**, by the architecture its version block reports: 12 the Harmony
One, 14 the Harmony 600, 650, 665 and 700. The reference's firmware pages hold the reads behind each.

Uses [`FirmwarePlace`](#firmwareplace).

### `FirmwareCheckError`

```ts
class FirmwareCheckError extends Error {}
```

An image read whole that is no firmware the remote would run: its header's checksum does not verify.

### `FirmwarePlace`

```ts
interface FirmwarePlace {
  /** Which memory: external flash, read by its address, or the processor's own, read by page and offset. */
  readonly memory: 'external' | 'internal';
  /** Where the application's header is: a flash address, or a program address in the processor's own flash. */
  readonly start: number;
  /** Where the place ends, in the same space; an image stating a length past it is refused. */
  readonly end: number;
}
```

Where an architecture keeps the application it runs.

### `FirmwareReader`

```ts
interface FirmwareReader {
  /** The version block, as `HarmonyRemote.getVersion` gives it. */
  getVersion(): Promise<Uint8Array>;
  /** Bytes of flash, as `HarmonyRemote.readFlash` gives them. */
  readFlash(address: number, count: number): Promise<Uint8Array>;
  /** Bytes of the processor's own flash, page `0xFE` or `0xFF`, as `HarmonyRemote.readInternalMemory` gives them. */
  readInternalMemory(subSelector: 0xfe | 0xff, offset: number, count: number): Promise<Uint8Array>;
}
```

What a firmware read needs of a remote, and nothing more: no write method is on it.

### `FirmwareReadOptions`

```ts
interface FirmwareReadOptions {
  /** How many bytes one read asks for; even, and at most what a page holds past an offset. Default 16384. */
  chunkBytes?: number;
  /** Told each time a read is asked again after it went unanswered. */
  onRetry?: (retry: WindowRetry) => void;
  /** Told after each read, with the bytes read so far and the image's length. */
  onProgress?: (read: number, total: number) => void;
}
```

What a firmware read may be told.

Uses [`WindowRetry`](usb-types.md#windowretry).

### `FirmwareReadRefusal`

```ts
class FirmwareReadRefusal extends Error {}
```

A read refused before the image is read: a model whose firmware this does not read, or a header past its place.

### `judgeBattery`

```ts
function judgeBattery(millivolts: number, options: BatteryOptions = {}): BatteryJudgement
```

**Judge a battery reading** against the remote's two tests, [`BatteryJudgement`](#batteryjudgement): the level by the curve of the
configuration it holds, where one is given, and the cut off of the build it runs, where that is given and named.
Refuses nothing.

Uses [`BatteryOptions`](#batteryoptions), [`BatteryJudgement`](#batteryjudgement).

### `LiveSettingFound`

```ts
interface LiveSettingFound {
  readonly setting: LiveSettingName;
  /** What the remote holds now: the sounds on or off, the level 1 to 5, the Assistant greeting it or not. */
  readonly onRemote: boolean | number;
  /** What the configuration the remote holds started it at. */
  readonly started: boolean | number;
  /** What the document states, or its family's default where it states none. */
  readonly inDocument: boolean | number;
  /**
   * What the remote has once the document is written: `document`, the document's value, set by the configuration's
   * start; `not known`, the Assistant's switch where the configuration written has an Assistant, kept or seeded
   * depending on whether the restart that ends the write is warm or cold.
   */
  readonly afterWrite: 'document' | 'not known';
  /** Whether the document takes the remote's value, `recipe.setSetting`; false for a value no build writes yet. */
  readonly keepable: boolean;
}
```

One setting a person changed on the remote that the document states otherwise.

Uses [`LiveSettingName`](#livesettingname).

### `LiveSettingName`

```ts
type LiveSettingName =
  | 'screenSounds'
  | 'screenSensitivity'
  | 'startupAssistant';
```

The settings a person changes on a Harmony One's Options that a document states as well, by the document's names.

### `liveSettingsAgainst`

```ts
function liveSettingsAgainst(
  live: OneLiveSettings,
  held: Container,
  document: Recipe,
  built: Container,
): LiveSettingFound[]
```

**Every setting a person changed on the running remote that the document states otherwise**, in the order
[`LiveSettingName`](#livesettingname) lists them: `live`, read off the remote by [`readOneLiveSettings`](#readonelivesettings); `held`, the configuration the
remote holds, which says what each started at; `document`, the document about to be written; `built`, the
configuration built from it, which says whether an Assistant is written. Empty where nothing differs.

Uses [`OneLiveSettings`](#onelivesettings), [`Container`](config.md#container), [`Recipe`](config.md#recipe), [`LiveSettingFound`](#livesettingfound).

### `LiveSettingsReader`

```ts
interface LiveSettingsReader {
  /** The version block, as `HarmonyRemote.getVersion` gives it. */
  getVersion(): Promise<Uint8Array>;
  /** One byte of the remote's data memory, as `HarmonyRemote.readRam` gives it. */
  readRam(dataAddress: number): Promise<number>;
}
```

What a read of a running remote's settings needs of it, and nothing more: no write method is on it.

### `LiveSettingsRefusal`

```ts
class LiveSettingsRefusal extends Error {}
```

A read refused before it sends anything but the version request: another model, or a build nobody read.

### `LOW_BATTERY_LEVEL`

```ts
const LOW_BATTERY_LEVEL: ReadonlyMap<number, number>
```

**The level at or below which a judgement calls the battery low**, per architecture: 2 on both, the level at which
each remote's own configuration starts warning, with the battery lower still below it. What the configuration shows
there differs. On the Harmony 600, 650, 665 and 700 Logitech's compiles test the level for equality as it falls: Low
Battery where it is 2, a second battery screen where it is 1, the 700's both only off its charger, and nothing where
it is 0. On the Harmony One they enter Low Battery wherever it is 2 or below.
[`reference/architectures/harmony-600-650-700/compiler.md`](../../architectures/harmony-600-650-700/compiler.md) and the One's firmware page.

### `ONE_LIVE_ADDRESSES`

```ts
const ONE_LIVE_ADDRESSES: Readonly<Record<string, OneLiveAddresses>>
```

**The addresses, by the firmware build they were read in**: the Harmony One's 3.4 image, the band handler at
`0x24EE2` storing the gate at `0xE12` and the level at `0x21B`, the send at `0x25FD0` putting the level into bits 8
to 11 of the word at `0x209` and `0x20A`, and the state variables from `0x108`, the reference's firmware and memory
pages for the One.

Uses [`OneLiveAddresses`](#oneliveaddresses).

### `oneClockTime`

```ts
function oneClockTime(clock: readonly number[]): string | undefined
```

**The seven clock bytes as a time**, `YYYY-MM-DDTHH:MM:SS`, the second, minute, hour, day from 0, weekday, month from 0
and year less 2000 that state variables 0 to 6 hold, or undefined where they are no time: a field past its range, a
day past the last the firmware holds for its month, `clockLastDayIndex`, or a date the calendar does not have.

**The weekday is not checked against the date**, where the configuration's clock record is: the firmware's step of the
date at midnight advances the day, the month and the year, [`reference/config-format/state.md`](../../config-format/state.md), "Variables 0 to 6 are
the clock", and nothing read says it moves the weekday, so a running clock's weekday may lag its date and still be the
clock the remote shows.

### `OneLiveAddresses`

```ts
interface OneLiveAddresses {
  /** The sound gate every tone tests: 0 silent. */
  readonly soundGate: number;
  /** The last level sent to the touch panel, kept beside the word and not cleared at start. */
  readonly levelSent: number;
  /** The word the touch panel's device holds as the firmware keeps it: its low byte, then its high byte. */
  readonly panelWord: readonly [number, number];
  /** State variable 0, each other at the next address up. */
  readonly stateVariables: number;
}
```

Where a Harmony One build keeps each setting in its data memory, each one byte.

### `OneLiveSettings`

```ts
interface OneLiveSettings {
  /** The firmware build the addresses were taken for. */
  readonly firmware: string;
  /** Whether its screen's sounds are on: the sound gate open. */
  readonly screenSounds: boolean;
  /**
   * The touch panel's level, 1 to 5 for Options' Very Low to Very High as the document's `screenSensitivity` counts
   * them, read off bits 8 to 11 of the panel's word; undefined for a value no level sends. Medium, 3, is also what a
   * panel that did not answer at start holds.
   */
  readonly screenSensitivity: number | undefined;
  /** The touch panel's word as the firmware keeps it, the level in bits 8 to 11. */
  readonly panelWord: number;
  /** The last value sent to the panel, which nothing clears at start, so it says nothing where none was sent since. */
  readonly levelSent: number;
  /**
   * Whether the Remote Assistant greets the remote at its next start: its variable below the value hiding it. Absent
   * where the configuration holds no Assistant, as every build of ours from a document.
   */
  readonly startupAssistant?: boolean;
  /**
   * The clock, the first seven state variables as the remote holds them: the second, the minute, the hour, the day of
   * the month counted from 0, the weekday, the month counted from 0 and the year, `reference/config-format/state.md`.
   */
  readonly clock: readonly number[];
  /**
   * The clock as a time, `YYYY-MM-DDTHH:MM:SS` in whatever wall clock set it, `oneClockTime`; absent where the seven
   * bytes are no time.
   */
  readonly time?: string;
}
```

A running Harmony One's settings, as its data memory holds them.

### `profileFor`

```ts
function profileFor(productId: number): RemoteProfile
```

The profile for an attached remote, or a refusal that says why.

Refusing beats guessing a base address. Reading the wrong address returns bytes that are not a
container, which is a confusing failure, and not every Harmony is read here, so an unknown product
id is a remote the read does not know yet rather than a fault.

Uses [`RemoteProfile`](#remoteprofile).

### `PROFILES`

```ts
const PROFILES: readonly RemoteProfile[]
```

What the read knows of each model it reads, by the product id it reports on USB: where its configuration starts
and the highest address one may end at. A remote whose product id is not here is refused by [`profileFor`](#profilefor).

Uses [`RemoteProfile`](#remoteprofile).

### `readBattery`

```ts
async function readBattery(
  reader: BatteryReader,
  configuration?: Container,
): Promise<BatteryJudgement>
```

**Read a remote's battery and judge it**, [`BatteryJudgement`](#batteryjudgement): its version, then the hardware feature read's
battery detail, two bytes high first, judged with `configuration`, the configuration the remote holds, where it is
given. Refused with [`BatteryReadRefusal`](#batteryreadrefusal) after the version alone on an architecture or build not named in
[`BATTERY_CUT_OFFS`](#battery_cut_offs), whose answer to the detail nobody has read.

Uses [`BatteryReader`](#batteryreader), [`Container`](config.md#container), [`BatteryJudgement`](#batteryjudgement).

### `readConfig`

```ts
async function readConfig(
  reader: ConfigReader,
  profile: RemoteProfile,
  options: ReadOptions = {},
): Promise<ConfigRead>
```

Read the whole config, header first.

The version block is read before anything else because it is the cheapest thing that identifies
the unit, and a read filed without knowing which remote it came from is a file nobody can use.

Uses [`ConfigReader`](#configreader), [`RemoteProfile`](#remoteprofile), [`ReadOptions`](#readoptions), [`ConfigRead`](#configread).

### `ReadError`

```ts
class ReadError extends Error {}
```

A read that cannot go on: a remote the read does not know, a configuration whose header, length, end marker or
checksum is wrong, or fewer bytes than were asked for. Nothing is handed back when it is thrown.

### `readFileFamilyFirmware`

```ts
async function readFileFamilyFirmware(
  transport: Transport,
  options: FirmwareReadOptions = {},
): Promise<SavedFirmware>
```

**Read a Harmony 300's or 350's firmware off it**, [`SavedFirmware`](#savedfirmware), over the file protocol: the identity file first,
then the application as the file `/fw/normalmode`, `FILE_FAMILY_FIRMWARE_PATH`, completed with the eight bytes the
remote does not serve as `0xFF` and refused unless its header's checksum then verifies. Logitech's package holds those
eight as `0xFF`, and a Harmony 300's and a 350's applications read off them verify that way, so a checksum that verifies is the image whole;
one that does not is refused with [`FirmwareCheckError`](#firmwarecheckerror), never handed back with a guess at its end.

Refused with [`FirmwareReadRefusal`](#firmwarereadrefusal), before the firmware file is opened, for a remote whose identity file states
another architecture, and for one in safe mode, `fw_type` 4: safe mode is a program of its own on the same product
id, and its open of the file is not read. Read only: the transport is the file protocol's guarded one, which opens
the name for reading on the Harmony 300 and 350's product id alone, `INERT_PATHS_OF_PRODUCT`.

`reported` is the version the identity file states, `fw_ver`, and `skin` its skin, which on a Harmony 300 names the
family's base skin and not a unit's regional one.

Uses [`Transport`](usb.md#transport), [`FirmwareReadOptions`](#firmwarereadoptions), [`SavedFirmware`](#savedfirmware).

### `readFirmware`

```ts
async function readFirmware(
  reader: FirmwareReader,
  options: FirmwareReadOptions = {},
): Promise<SavedFirmware>
```

**Read a remote's firmware off it**, [`SavedFirmware`](#savedfirmware): its version first, which says where the application is,
[`FIRMWARE_PLACES`](#firmware_places); then the image's header; then the image, at the length the header states. Refused with
[`FirmwareReadRefusal`](#firmwarereadrefusal) after the version where the model's place is not known, and after the header where it has no
header or states a length past the place; [`FirmwareCheckError`](#firmwarecheckerror) where the image read whole does not verify.

Uses [`FirmwareReader`](#firmwarereader), [`FirmwareReadOptions`](#firmwarereadoptions), [`SavedFirmware`](#savedfirmware).

### `readOneLiveSettings`

```ts
async function readOneLiveSettings(
  reader: LiveSettingsReader,
  configuration: Container,
): Promise<OneLiveSettings>
```

**Read a running Harmony One's settings off it**, [`OneLiveSettings`](#onelivesettings): its version first, then one byte of data memory
per value, at the addresses of its build, [`ONE_LIVE_ADDRESSES`](#one_live_addresses). `configuration` is the configuration the remote
holds, which states the Assistant's variable. Refused with [`LiveSettingsRefusal`](#livesettingsrefusal) after the version alone: a remote
that is not a Harmony One, and a build whose addresses nobody read.

Uses [`LiveSettingsReader`](#livesettingsreader), [`Container`](config.md#container), [`OneLiveSettings`](#onelivesettings).

### `ReadOptions`

```ts
interface ReadOptions {
  /** Bytes per `READ_FLASH`. 16 KiB is what the hardware tests use for the firmware read. */
  readonly chunkBytes?: number;
  readonly onProgress?: (progress: ReadProgress) => void;
  /** Told about every window that had to be asked for again, so a caller can say so out loud. */
  readonly onRetry?: (retry: WindowRetry) => void;
  /** Injectable so a test does not depend on a clock. */
  readonly now?: () => number;
}
```

How a read is run: the size of each request, and whom it tells of its progress and its retries.

Uses [`ReadProgress`](#readprogress), [`WindowRetry`](usb-types.md#windowretry).

### `ReadProgress`

```ts
interface ReadProgress {
  /** Bytes in hand, including the header probe. */
  readonly done: number;
  readonly total: number;
}
```

How far a read is, in bytes, as [`ReadOptions.onProgress`](#readoptions) is told after every chunk.

### `readStoredFirmware`

```ts
async function readStoredFirmware(
  reader: FirmwareReader,
  options: FirmwareReadOptions = {},
): Promise<SavedFirmware | undefined>
```

**Read the copy of firmware a remote keeps for its repair mode**, [`SavedFirmware`](#savedfirmware), or undefined where it keeps none:
so an application knows, before it offers a repair, which version the repair would put back, and can choose a reset
instead. Read only, the same reads as [`readFirmware`](#readfirmware) at the place [`STORED_FIRMWARE_PLACES`](#stored_firmware_places) gives. Undefined where no
firmware header stands there; refused with [`FirmwareReadRefusal`](#firmwarereadrefusal) for a model whose stored copy is not read and for a
header stating a length past the place, and with [`FirmwareCheckError`](#firmwarecheckerror) for a copy that does not verify. A Harmony
600, 650, 665 or 700 would not install such a copy either; a Harmony One's safe mode copies it without a check and
would be left with an application that does not start, so a repair is offered on a copy that verifies alone.

Uses [`FirmwareReader`](#firmwarereader), [`FirmwareReadOptions`](#firmwarereadoptions), [`SavedFirmware`](#savedfirmware).

### `RemoteProfile`

```ts
interface RemoteProfile {
  readonly productId: number;
  readonly model: string;
  readonly architecture: number;
  /** The address a `READ_FLASH` command must name to reach the start of the config. */
  readonly configBase: number;
  /** Where the config region ends, in the same space as `configBase`. */
  readonly configEnd: number;
  /** The base the container's **own** pointers count from, when that is not `configBase`. */
  readonly containerBase?: number;
  /**
   * Set when no remote of this model has ever been connected here, so the entry rests on a
   * published report rather than on a measurement. The read still checks itself, because
   * `parseHeader` refuses anything that is not a container, so a wrong base fails loudly.
   */
  readonly unverified?: true;
}
```

Everything that differs between the kinds of remote a configuration is read off, one profile per product id.

### `SavedFirmware`

```ts
interface SavedFirmware {
  /** The architecture the remote reported, which chose the place. */
  readonly architecture: number;
  /** The firmware version the remote's version block reports, which in safe mode is safe mode's own. */
  readonly reported: string;
  /** The skin the remote's version block reports, which names the model a firmware file is for. */
  readonly skin: number;
  /** The version the image's own header states. */
  readonly version: string;
  /** The image, exactly the length its header states, its checksum verifying. */
  readonly bytes: Uint8Array;
}
```

A remote's firmware, read and verified.

### `STORED_FIRMWARE_PLACES`

```ts
const STORED_FIRMWARE_PLACES: Readonly<Record<number, FirmwarePlace>>
```

**Where each architecture keeps a stored copy of firmware**, the copy its repair mode can put back on its own, by the
architecture its version block reports:

* 12, the Harmony One: external flash from `0x3D0000`, the 128 KiB its safe mode copies to `0x020000` on an install,
  and where Logitech's client writes a new application, [`reference/architectures/harmony-one/firmware.md`](../../architectures/harmony-one/firmware.md),
  "Installing an application";
* 14, the Harmony 600, 650, 665 and 700: the staging region in external flash, which the remote installs from and
  which keeps the image after the install. What it holds differs per remote: the Harmony 600 comes with its own 0.2
  there, the Harmony 650 and 665 with nothing, and a remote firmware was installed on keeps that firmware,
  [`reference/architectures/harmony-600-650-700/firmware.md`](../../architectures/harmony-600-650-700/firmware.md), "Installing firmware".

The Harmony 300 and 350 can hold a staged copy too, which no read over USB reaches.

Uses [`FirmwarePlace`](#firmwareplace).

### `takeLiveSettings`

```ts
function takeLiveSettings(document: Recipe, keep: readonly LiveSettingFound[]): Recipe
```

**The document with the remote's value of each setting in `keep`**, through `recipe.setSetting`, so a value the
document cannot take is refused by the toolkit, [`NotBuiltError`](config.md#notbuilterror) for the Assistant switched on. A setting not in
`keep` is left as the document states it, and the write then puts the document's value on the remote.

Uses [`Recipe`](config.md#recipe), [`LiveSettingFound`](#livesettingfound).
