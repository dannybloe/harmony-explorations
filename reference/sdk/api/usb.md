# `@freeharmony-sdk/usb`

<!-- introduction -->
The USB package's main entry: finding a remote on the cable without opening it, opening it to read, and telling
which model it is. It runs in Node, through the native module `node-hid`. Its other subpaths hold the write machinery,
the checks every write passes and the protocol's parts, and are not for an application: see
[what is not here](README.md#what-is-not-here).
<!-- /introduction -->

<!-- Generated from the source comments by `make api-reference-write`: change the source, not this page, apart from the introduction above. -->

## Before a write

Whether a configuration was compiled for this remote, over the six fields a configuration states.

### `COMPARABLE_FIELDS`

```ts
const COMPARABLE_FIELDS: readonly string[]
```

The fields this module can compare, in table order.

### `compareIntendedVersion`

```ts
function compareIntendedVersion(
  stated: StatedVersion,
  reading: VersionReading,
): Compatibility
```

Compare what a config states against what a remote reports.

Throws on a field this module has no comparator for, and on a version block too short to be an
identity. Never returns a bare boolean: the caller of a refusal needs to know which field.

Uses [`StatedVersion`](#statedversion), [`VersionReading`](#versionreading), [`Compatibility`](#compatibility).

### `compareIntendedVersionAgainstBlock`

```ts
function compareIntendedVersionAgainstBlock(
  stated: StatedVersion,
  versionBlock: Uint8Array,
): Compatibility
```

The same, from the raw version block a remote sent, which is what a rail is handed.

Uses [`StatedVersion`](#statedversion), [`Compatibility`](#compatibility).

### `Compatibility`

```ts
interface Compatibility {
  readonly fields: readonly CompatibilityField[];
  /** How many fields carried an actual comparison. Zero means the config claimed nothing. */
  readonly compared: number;
  /** The names of the fields that disagree, in table order. */
  readonly mismatched: readonly string[];
  /** True when nothing disagrees. **Not** the same as having checked anything. */
  readonly compatible: boolean;
}
```

Whether a configuration file was built for the remote on the cable, field by field.

Uses [`CompatibilityField`](#compatibilityfield).

### `CompatibilityError`

```ts
class CompatibilityError extends Error {}
```

A comparison asked for a field it does not know, where a match would mean nothing.

### `CompatibilityField`

```ts
interface CompatibilityField {
  /** The wrapper's own name for the field. */
  readonly field: string;
  /** What the config said, or undefined where it said nothing. */
  readonly stated: string | undefined;
  /** What the remote says, in the config's notation, so the two can be shown side by side. */
  readonly reported: string;
  readonly verdict: FieldVerdict;
}
```

One field of the comparison, both sides of it and its verdict.

Uses [`FieldVerdict`](#fieldverdict).

### `FieldVerdict`

```ts
type FieldVerdict = 'match' | 'mismatch' | 'not-stated';
```

One field's answer: the configuration and the remote agree, they differ, or the configuration states nothing.

### `StatedVersion`

```ts
type StatedVersion = Readonly<Record<string, string>>;
```

What a config's wrapper states, field name to value, exactly as it states it.

## Finding a remote and opening it

Enumerating is not opening. The `list` functions only ask what is attached, and [`openHarmony`](#openharmony) claims a device, refusing the file based family, the tunnelled family and a remote in its bootloader, each of which a `list` and an `is` function names.

### `firmwareStateOfProduct`

```ts
function firmwareStateOfProduct(found: Pick<FoundRemote, 'product' | 'release'>): FirmwareState | undefined
```

**The firmware state a remote's product string states, read off the bus without opening the remote**: Logitech's
application string `Harmony Remote T-a.b.c` carries the software type before the dash, 0 running and 4 in safe
mode, and the version after it, `1.4.0` on a Harmony 350, set against the newest Logitech names for the skin
`bcdDevice` carries, [`firmwareAgainstNewest`](base.md#firmwareagainstnewest). Two strings name a recovery role with no version: `Harmony Safe Mode!`,
a Harmony 525 in safe mode, and `Harmony Bootloader`, a Harmony 885 whose bootloader is resident. Undefined for any
other string, or none.

**The string is the image's, not a measurement of the application**: the Harmony 555 carries the Harmony 525's
`0-3.0.0` under an application of its own, [`reference/remotes/harmony-555/usb.md`](../../remotes/harmony-555/usb.md). So for a remote this library opens,
[`firmwareState`](#firmwarestate) on its version block is the reading to prefer; this is for the Harmony 300 and 350, which
[`openHarmony`](#openharmony) does not open, and for a remote that enumerates as its bootloader.

Uses [`FoundRemote`](#foundremote), [`FirmwareState`](#firmwarestate-type).

### `FoundRemote`

```ts
interface FoundRemote {
  readonly vendorId: number;
  readonly productId: number;
  readonly path: string | undefined;
  readonly product: string | undefined;
  readonly manufacturer: string | undefined;
  /** `bcdDevice`, which carries the skin id in its low byte. See `skinId`. */
  readonly release: number | undefined;
}
```

A device on the USB bus as a `list` function reports it, without opening it.

### `isFileBasedRemote`

```ts
function isFileBasedRemote(vendorId: number, productId: number): boolean
```

Whether a device belongs to the file based family, from enumeration alone.

**Deliberately a second predicate rather than a hole in [`isHarmony`](#isharmony)'s range**, for the reason
[`isMicrochipBootloader`](#ismicrochipbootloader) gives above: the point is to tell "a remote this library cannot drive"
from "nothing plugged in", and a caller that only wants to know whether a Harmony is attached
should get a truthful yes. [`isHarmony`](#isharmony) excludes these because it gates [`openHarmony`](#openharmony), and opening
one would let this package send a device commands its family does not implement.

### `isHarmony`

```ts
function isHarmony(vendorId: number, productId: number): boolean
```

Whether a device is a Harmony this library's command protocol applies to: a Logitech Harmony product id, and not
one of the file based family (the Harmony 300, 350 and Touch) or the tunnelled family (the Harmony 890 and 895),
which speak other protocols.

### `isMicrochipBootloader`

```ts
function isMicrochipBootloader(vendorId: number, productId: number): boolean
```

Whether a device is in a Microchip bootloader, which is what a Harmony in recovery looks like.

A Harmony One or Harmony 600 held in its bootloader by a key at power on enumerates as
`04D8:000B` with no manufacturer, product or serial string at all, where a booted one is
`046D:C121` and calls itself `Harmony Remote 0-3.4.0`. Both bootloaders carry those descriptors
inside their own 4 KiB, so the identity comes from the recovery code rather than from the
application. That is the only signal a host gets, since the bootloader writes thirteen ports in
total and nothing in it drives the display.

### `isTunnelledRemote`

```ts
function isTunnelledRemote(vendorId: number, productId: number): boolean
```

Whether a device belongs to the tunnelled family, from enumeration alone.

### `listFileBasedRemotes`

```ts
async function listFileBasedRemotes(): Promise<FoundRemote[]>
```

The file based family, reported so it is not mistaken for an empty bus. Opens nothing.

Uses [`FoundRemote`](#foundremote).

### `listHarmony`

```ts
async function listHarmony(): Promise<FoundRemote[]>
```

Every attached Harmony, without opening any of them.

Enumeration only, and that distinction is the whole reason this is a separate function from
[`openHarmony`](#openharmony). Listing devices reads what the operating system already knows; opening one claims
it away from anything else and starts a conversation with an irreplaceable device. Code that only
needs to know whether a remote is plugged in should never reach for the second.

The import is dynamic so that merely importing this module does not load a native binding, which
matters for a test run and for an Electron main process that may never touch USB.

Uses [`FoundRemote`](#foundremote).

### `listMicrochipBootloaders`

```ts
async function listMicrochipBootloaders(): Promise<FoundRemote[]>
```

A Harmony waiting in its processor maker's bootloader, which no function here opens. Enumerates only.

Uses [`FoundRemote`](#foundremote).

### `listTunnelledRemotes`

```ts
async function listTunnelledRemotes(): Promise<FoundRemote[]>
```

The tunnelled family, reported for the same reason. Opens nothing.

These really are Harmonys and they really are inside the product range, so reporting them as
nothing at all would say the bus is empty while a Harmony 890 sits on it. What this library cannot
do is drive one. See [`isTunnelledRemote`](#istunnelledremote).

Uses [`FoundRemote`](#foundremote).

### `LOGITECH_VENDOR`

```ts
const LOGITECH_VENDOR = 0x046d
```

Logitech. The product range covers the Harmony models; [`tools/usbprobe.py`](../../../tools/usbprobe.py) uses the same.

### `openHarmony`

```ts
async function openHarmony(select: RemoteSelector = {}): Promise<Transport>
```

Open the one Harmony on the cable that `select` names, to read. Refuses when none matches, and when more than
one does, since two remotes of a model look alike on USB and the caller has to say which by its path. The
transport it gives lets only reads through.

Uses [`RemoteSelector`](#remoteselector), [`Transport`](#transport).

### `RemoteSelector`

```ts
interface RemoteSelector {
  readonly productId?: number;
  readonly path?: string;
}
```

Which remote to open, when more than one is attached.

### `skinId`

```ts
function skinId(bcdDevice: number): number | undefined
```

The skin id out of a device descriptor's `bcdDevice`, or undefined if it cannot be read.

A skin is Logitech's own index into its model list, so the number names the remote: 15 is an 880,
17 an 885, 19 an 890, 22 a 525, 54 a Harmony One, 66 a 700, 71 a 600, 72 a 650. Every config
states its own in the `<SKIN>` element of its EZHex header, which is what these cases are checked
against. It matters because the 600 and the 700 share product id 0xC122, so the product id does
not name which of the Harmony 600, 650 and 700 it is and this does, before a single config byte is
read.

**The low byte's encoding is per firmware generation and reading it wrong is silent**, so the
high byte decides: `0x08` and `0x09` carry the skin in plain binary, and there the high byte is
the protocol number; `0x10` carries it in BCD, on the Harmony One and the Harmony 600, 650 and 700
alike, so there it is a constant whose meaning is not established. Anything else is undefined rather than guessed,
because a guess names the wrong remote: an 885's 0x0811 read as BCD is 11, a Harmony 655.

### `Transport`

```ts
interface Transport {
  /** Send one report. The caller has already padded it to the report size. */
  write(report: Uint8Array): Promise<void>;
  /** The next report, or undefined if none arrived within `timeoutMs`. */
  read(timeoutMs: number): Promise<Uint8Array | undefined>;
  close(): Promise<void>;
}
```

A remote opened on USB, as reports in and out. [`openHarmony`](#openharmony) gives one, guarded so that only a read goes
through; [`HarmonyRemote`](#harmonyremote) speaks the protocol over it.

### `TransportError`

```ts
class TransportError extends Error {}
```

No remote found, more than one found where one was asked for, or a remote that could not be opened.

## Reading a remote

Its version block, its flash and its unit identity, through [`HarmonyRemote`](#harmonyremote).

### `architectureFromVersion`

```ts
function architectureFromVersion(fields: Uint8Array): number | undefined
```

The architecture a remote states in its own version block, or undefined if the block is too short.

### `FirmwareState` (type)

```ts
interface FirmwareState {
  /** Logitech's name for the software type, `SOFTWARE_TYPE_NAMES`, or `software type N` for one nobody has seen. */
  readonly mode: string;
  /** Whether the remote runs its application, software type 0, rather than safe mode or another recovery role. */
  readonly running: boolean;
  /** The version it runs against the newest Logitech names for its skin, `firmwareAgainstNewest`. */
  readonly againstNewest: FirmwareAgainstNewest;
}
```

What a remote's version block says of its firmware, [`firmwareState`](#firmwarestate).

Uses [`FirmwareAgainstNewest`](base.md#firmwareagainstnewest-type).

### `firmwareState`

```ts
function firmwareState(reading: VersionReading): FirmwareState
```

**The firmware state a version block states**: the mode the remote is in, by field 4's low nibble, the one field that
says which on every architecture read, and whether a newer firmware exists for its skin, by the version it reports
against the newest Logitech names, [`NEWEST_FIRMWARE_BY_SKIN`](base.md#newest_firmware_by_skin) in the base package.

In any mode but the application the comparison is unknown: a remote in safe mode reports the version of whatever is
answering, which on the Harmony 525 is the safe mode image's own generation, so it says nothing of the application.
A remote in its bootloader is not reached by this at all: the Harmony 880, 885 and 785 enumerate as another device
there, which [`listHarmony`](#listharmony) names and [`openHarmony`](#openharmony) refuses.

Uses [`VersionReading`](#versionreading), [`FirmwareState`](#firmwarestate-type).

### `firmwareStateOfIdentity`

```ts
function firmwareStateOfIdentity(sysinfo: ReadonlyMap<string, string>): FirmwareState | undefined
```

**The firmware state an identity file states**, `/sys/sysinfo` of the file protocol, for the remotes whose product
string states no version: the Harmony Touch's names none, [`reference/remotes/harmony-touch/usb.md`](../../remotes/harmony-touch/usb.md), and its version
is the identity file's alone. The same answer for a Harmony 300 or 350, whose identity file carries the same fields.

* `fw_type` is the software type, `SOFTWARE_TYPE_NAMES`: 0 the application, 4 safe mode, 3 the bootloader, the
  numbers Logitech's client reads it by; a Touch has no safe mode, so it states 0 whenever it answers.
* `fw_ver` is the version and `skin` the skin, set against the newest Logitech names for that skin while the
  remote runs its application, [`firmwareAgainstNewest`](base.md#firmwareagainstnewest).

Undefined for an identity file that states no `fw_type` or no `fw_ver`, which is no state rather than a guess.

Uses [`FirmwareState`](#firmwarestate-type).

### `HarmonyRemote`

```ts
class HarmonyRemote {
  constructor(transport: Transport, options: RemoteOptions = {});
  /**
   * Adopt the architecture the remote itself stated, once its version block has been read. It narrows rather than
   * overrides: an architecture already given in the options is kept.
   */
  useArchitecture(architecture: number): void;
  /** Close the handle. The remote is left as it was. */
  async close(): Promise<void>;
  /**
   * The version block as the remote sends it, twelve bytes on the Harmony One, 600, 650 and 700 and **seven on a
   * Harmony 525**: the length is the reply's, not a constant. `readVersion` names its fields, and `getVersion` also
   * tells this object which architecture's address rule applies. Throws `RemoteError` when the remote does not
   * answer or answers something else.
   */
  async getVersion(): Promise<Uint8Array>;
  /**
   * One byte of the data memory of a running remote, over `READ_MISC` selector `0x07`. Throws `RemoteError` before
   * anything is sent when the architecture is not known yet (call `getVersion()` first) and on a Harmony 525, whose
   * firmware has no way to read it and would answer zero for every address.
   */
  async readRam(dataAddress: number): Promise<number>;
  /**
   * The hardware feature read, `READ_MISC` selector `0x0C`: detail 0 is one byte of data memory, which Logitech's
   * client masks to a hardware flag, and detail 1 a sixteen bit value a routine computes, which the client calls the
   * battery level. Returns the two bytes after the selector as the firmware sends them, **high byte first**. Throws
   * `RemoteError` when the architecture is not known yet and on a Harmony 525, as `readRam` does.
   */
  async readHardwareFeature(detail: number): Promise<Uint8Array>;
  /**
   * Read `count` bytes of flash from `address`. The reply's sequence numbers are checked, so a dropped report is a
   * `RemoteError` rather than silent corruption. Throws `RemoteError` before sending for an address the model's rule
   * refuses and for an odd count of the processor's internal memory, which would never terminate on the remote.
   */
  async readFlash(address: number, count: number): Promise<Uint8Array>;
  /**
   * Read whatever a previous session left queued, before asking the remote anything. Reads only, bounded, and quiet
   * when there is nothing to take; a session that has to be right, a writer's, calls it first.
   */
  async drainLeftovers(): Promise<void>;
  /**
   * The unit's own 64 byte identity block, which is what says **which** remote this is: two remotes of one model
   * enumerate alike, and this tells them apart. One flash read, at an address that depends on the architecture.
   * It returns the bytes and nothing else; `identifiesAUnit`, `sameUnit` and `unitIdentityText` judge and print them,
   * and an application keeps the value it expects with its user's own data.
   */
  async readUnitIdentity(): Promise<Uint8Array>;
  /**
   * Read `count` bytes of the processor's internal program memory, page `0xFE` or `0xFF`, from `offset`. Throws
   * `RemoteError` before anything is sent for an odd count, which the remote's firmware never finishes, for an offset
   * above `0xFFC0`, and for a read that would run past the end of the 64 KiB page.
   */
  async readInternalMemory(subSelector: 0xfe | 0xff, offset: number, count: number): Promise<Uint8Array>;
  /**
   * One setting of the settings store of a Harmony 600, 650 or 700, `0x13 0xB2 0x00 setting`, which is a read.
   * A saved delay is four of these: `latestSettings` and `delaySlots` read the same out of `readSettingsStore`.
   * Throws `RemoteError` on any other model.
   */
  async readSetting(setting: number): Promise<number>;
  /** The settings store's two blocks, internal program memory `0x01EC00` to `0x01F400`, read. */
  async readSettingsStore(): Promise<Uint8Array>;
  /**
   * The firmware update status byte of a Harmony 600, 650, 665, 700 or One, `B2 06 00`, which is a read: 0 at rest, 2
   * while an image staged in the remote's external flash is waiting to be installed. Throws `RemoteError` on any other
   * model.
   */
  async readUpdateStatus(): Promise<number>;
}
```

A Harmony opened on USB, spoken to in its own commands: its version, its identity, its memory and its flash.
An application usually needs only [`readConfig`](remote.md#readconfig), which takes one of these.

The class also carries the members the write path uses, which are left off this page: they refuse unless the
process was started with the write switches, and an application writes through `@freeharmony-sdk/remote/write`,
never through them directly.

Uses [`Transport`](#transport), [`RemoteOptions`](#remoteoptions).

### `ProtocolError`

```ts
class ProtocolError extends Error {}
```

A reply that does not have the shape its command gives it, or a request that cannot be built: an argument that
does not fit its field, such as an address past 24 bits, a count past 16 bits, a payload too long, or a value that
is not a byte. A request refused that way is refused before anything is sent.

### `readVersion`

```ts
function readVersion(fields: Uint8Array): VersionReading
```

Read a version block. Throws on one too short to carry an identity.

The refusal is `VERSION_FIELD_COUNT_MIN`, seven, and it is not caution: five is what concordance
also accepts and a block that short carries neither the architecture nor the skin, so it would be
an identity missing the two fields worth having. [`HarmonyRemote.getVersion`](#harmonyremote) already refuses the
same length, so a caller of both sees one rule.

Uses [`VersionReading`](#versionreading).

### `RemoteError`

```ts
class RemoteError extends Error {}
```

A command the remote answered wrongly or not at all, or a request refused before it was sent: because the remote
would not survive it (an odd count of internal memory, an address outside the window), because the model has no
such command, or because the architecture is not known yet, where the message says to call `getVersion()` first.
Nothing was changed on the remote by a refusal of a read; reading again after the cause is fixed is safe.

### `RemoteOptions`

```ts
interface RemoteOptions {
  /** How long to wait for one report. The default is generous: a flash read is not instant. */
  readonly timeoutMs?: number;
  /** How many empty polls in a row end a transfer that has stopped producing data. */
  readonly idlePolls?: number;
  /**
   * Which architecture's address rule applies, since the remote's own check of an address is not the same on all of
   * them. The default is the rule of the Harmony One, 600, 650 and 700; a Harmony 525 needs `9`, or every address
   * that works is refused before it is sent. `getVersion` sets it from the remote's own answer when it is not given.
   */
  readonly architecture?: number;
}
```

How long [`HarmonyRemote`](#harmonyremote) waits for the remote, and which model's rule for addresses it applies.

### `VERSION_FIELD_NAMES`

```ts
const VERSION_FIELD_NAMES: readonly (string | undefined)[]
```

The names of the fields, for a caller showing the block as it came.

### `VersionReading`

```ts
interface VersionReading {
  /** Every byte the remote sent, so this reading never has to be the only record of it. */
  readonly fields: Uint8Array;
  /** Field 0 as two nibbles: `3.4` on a Harmony One, `0.2` on a Harmony 600. */
  readonly firmware: string;
  /** Field 1 the same way. `concordance -i` calls it the board version. */
  readonly hardware: string;
  /** Fields 3 and 2, manufacturer first, as `1F:C8`. One 16-bit SPI read with chip select low. */
  readonly flash: string;
  /** Field 4's high nibble. The remote's own statement of which architecture it is. */
  readonly architecture: number;
  /** Field 4's low nibble: 0 in normal operation, 4 in safe mode. Logitech's own values. */
  readonly softwareType: number;
  /** Logitech's own word for that value, or undefined for one nobody has seen. */
  readonly softwareTypeName: string | undefined;
  /** Field 5, which `bcdDevice` states independently, so the two are a check on each other. */
  readonly skin: number;
  /**
   * Field 6, which names a **platform** and not an architecture.
   *
   * `0x0C` on the Harmony One and the Harmony 600 and 700, which are one platform under it, `0x09` on
   * the Harmony 525 and `0x08` on the Harmony 880 and 885.
   */
  readonly platform: number;
}
```

The version block, with the fields that have a known meaning named, and every byte kept.

## Saved delays

The delays a remote saved in its settings store, which win over a configuration's at start, read in the tables of the firmware build the remote runs.

And everything a remote saved of its own settings in plain fields, read only, of any remote of the platform or of the one unit an adoption record names.

### `CHECKSUM_GATE_READ_ON`

```ts
const CHECKSUM_GATE_READ_ON: readonly string[]
```

**The builds whose configuration validator was read to gate the trailer checksum on setting `0x80`'s bit 0**: the
0.2 builds of the Harmony 600 and 650, through `0x744`, and the Harmony 700's 2.8, through `0x3A9`,
[`reference/architectures/harmony-600-650-700/firmware.md`](../../architectures/harmony-600-650-700/firmware.md). The validators of the 650's 0.4 and the 665's 0.5 are
not read, so what the bit does there is not said.

### `DelaySlot`

```ts
interface DelaySlot {
  readonly table: 'power on' | 'inter device';
  readonly slot: number;
  readonly key: number;
  readonly value: number;
}
```

One saved delay slot: its key and value, or undefined for an empty slot.

### `delaySlots`

```ts
function delaySlots(
  settings: ReadonlyMap<number, number>,
  tables: DelayTables,
): DelaySlot[]
```

The delay slots that hold a key, read out of any map from setting to value: the store's latest
values from a read of its page, or what the remote answered over USB. `tables` is the build's,
[`delayTablesOf`](#delaytablesof). An absent setting reads as erased.

Uses [`DelayTables`](#delaytables), [`DelaySlot`](#delayslot).

### `DelayTables`

```ts
interface DelayTables {
  /** The first setting of the power on delays' table. */
  readonly powerOn: number;
  /** The first setting of the inter device delays' table. */
  readonly interDevice: number;
  /** The slots in each table, four settings a slot. */
  readonly slots: number;
}
```

The saved delays' two tables in one firmware build: where each starts and how many slots it has.

### `delayTablesOf`

```ts
function delayTablesOf(
  architecture: number | undefined,
  firmware: string | undefined,
): DelayTables
```

The saved delays' tables of a remote running `firmware` on `architecture`, as its version block states
both. Throws a plain `Error` for an architecture with no settings store and for a build whose tables
nobody read, since reading another build's would report the wrong slots.

Uses [`DelayTables`](#delaytables).

### `latestSettings`

```ts
function latestSettings(page: Uint8Array): Map<number, number>
```

The latest value of every setting in a read of flash page `0xFF`, or of the store alone when `page` is
exactly the two blocks. The active block is the one whose header is not erased. Throws a plain `Error` when the
read is too short to hold the store, and when neither block or both blocks carry a header, since which one the
remote uses cannot then be told.

### `OtherSetting`

```ts
interface OtherSetting {
  readonly setting: number;
  readonly value: number;
}
```

One setting of the store whose meaning is not read, with the latest value it holds.

### `readSavedSettings`

```ts
async function readSavedSettings(
  reader: SavedSettingsReader,
  options: SavedSettingsOptions = {},
): Promise<SavedSettings>
```

**Read what a Harmony 600, 650, 665 or 700 saved of its own settings.** Its version first, which has to state this
platform, the application rather than safe mode, and a build whose delay tables were read; then, where an identity is
given, its identity block against it; then the store, read whole and turned into plain fields, [`SavedSettings`](#savedsettings).

Refused with [`SavedSettingsRefusal`](#savedsettingsrefusal) before the store is read: a remote of another platform, one in safe mode, a build
whose tables nobody read, an identity that tells no unit apart and a remote that is not the unit it names; and after
it, a store in which neither block or both carry a header, since which one the remote uses cannot then be told.

Uses [`SavedSettingsReader`](#savedsettingsreader), [`SavedSettingsOptions`](#savedsettingsoptions), [`SavedSettings`](#savedsettings).

### `SavedDelay`

```ts
interface SavedDelay {
  /** The key a device of the configuration saves its delays under, the number the store holds. */
  readonly key: number;
  /** `power on`, the wait after the device is switched on; `inter device`, the wait between its commands. */
  readonly delay: DelaySlot['table'];
  /** The value in tenths of a second. */
  readonly tenths: number;
  /** The slot of its table, from 0. */
  readonly slot: number;
}
```

**One delay the remote saved**: the device by the key its configuration gave it, which of the two delays, and the
value in tenths of a second, the shape the codec's [`StoredDelay`](config-types.md#storeddelay) takes, with the slot of the store it sits in.

Uses [`DelaySlot`](#delayslot).

### `SavedSettings`

```ts
interface SavedSettings {
  /** The firmware build the remote runs, whose tables the slots were read in. */
  readonly firmware: string;
  /** The skin its version block states, which names the model. */
  readonly skin: number;
  /** Every delay saved, a slot that holds a key, the power on delays' table first; empty where none is saved. */
  readonly delays: readonly SavedDelay[];
  /**
   * **Whether the remote checks its configuration's trailer checksum at start**, bit 0 of setting `0x80`, on the builds
   * whose validator was read to take it from there, `CHECKSUM_GATE_READ_ON`; undefined on the others. A store without
   * the setting asks for the check, since an absent setting reads as erased.
   */
  readonly checksumAtStart: boolean | undefined;
  /** Every other setting the store holds, by its number, with its latest value: neither a delay nor setting `0x80`. */
  readonly others: readonly OtherSetting[];
  /** How many records the store's block in use holds, every value ever saved counted, the superseded ones too. */
  readonly records: number;
  /**
   * How many more records fit before the block is full, at which the firmware copies the store to its other block
   * and erases; a clear of every saved delay appends four records a slot.
   */
  readonly freeRecords: number;
}
```

What a remote saved of its own settings.

Uses [`SavedDelay`](#saveddelay), [`OtherSetting`](#othersetting).

### `SavedSettingsOptions`

```ts
interface SavedSettingsOptions {
  /**
   * **The unit the read is for**, the identity an adoption record holds, `AdoptionRecord.unit` as bytes. Given, a
   * remote whose identity block does not match it is refused before its store is read; absent, whatever remote of the
   * platform is on the cable is read.
   */
  readonly identity?: Uint8Array;
}
```

How a read is held to a remote.

### `SavedSettingsReader`

```ts
interface SavedSettingsReader {
  /** The version block, as `HarmonyRemote.getVersion` gives it, which also tells the remote its architecture. */
  getVersion(): Promise<Uint8Array>;
  /** The identity block, as `HarmonyRemote.readUnitIdentity` gives it; asked only when an identity is given. */
  readUnitIdentity(): Promise<Uint8Array>;
  /** The settings store's two blocks, as `HarmonyRemote.readSettingsStore` gives them. */
  readSettingsStore(): Promise<Uint8Array>;
}
```

What reading the saved settings needs of a remote, and nothing more: no write method is on it.

### `SavedSettingsRefusal`

```ts
class SavedSettingsRefusal extends Error {}
```

A read refused before the store was read, with the reason in its message.

## The Harmony 300, 350 and Touch

The file based protocol, which [`openHarmony`](#openharmony) refuses, read paths only. A Harmony Touch's power source is read before a sync, since its screens take part only on USB power.

### `FileReadOptions`

```ts
interface FileReadOptions {
  readonly packetsPerRequest?: number;
  readonly onProgress?: (progress: { readonly done: number; readonly total: number }) => void;
}
```

How a file is read: how many data packets one request asks for, `FILE_READ_PACKETS` unless given, and whom it tells
how far the read is. **The total is the size the open stated**, the one count the protocol gives, so a read reports
the bytes in hand after each request that brought any, up to that size; nothing is told of a file of no bytes.

### `openFileBasedRemote`

```ts
async function openFileBasedRemote(
  select: { readonly productId?: number; readonly path?: string } = {},
): Promise<Transport>
```

Open a remote of the **file based** family, for reading.

**Deliberately a second function rather than widening [`openHarmony`](#openharmony).** That one gates the command
protocol and refuses this family by product id, and it keeps doing so: a caller that reaches for
it has flash addresses in mind and should still be refused. This is a different protocol with a
different allow list, so it gets its own door, which is the same shape as [`isFileBasedRemote`](#isfilebasedremote)
being a second predicate rather than a hole in [`isHarmony`](#isharmony).

Uses [`Transport`](#transport).

### `parseSysInfo`

```ts
function parseSysInfo(text: string): Map<string, string>
```

The identity file, parsed into its fields.

Text rather than a packed block, which is the surprise of this family: one field per line, name
then a space then a value, the architecture among them under the name `arch`. The firmware holds every one of those names as a string, so
the parse is checked against the image and not only against a reply.

### `readFile`

```ts
async function readFile(
  transport: Transport,
  path: string,
  options: FileReadOptions = {},
): Promise<Uint8Array>
```

Ping, open, read, close. Four commands, none of which changes a byte on the remote. `options.onProgress` is told the
bytes in hand after every piece, against the size the open stated, [`FileReadOptions`](#filereadoptions).

Uses [`Transport`](#transport), [`FileReadOptions`](#filereadoptions).

### `readSysInfo`

```ts
async function readSysInfo(transport: Transport): Promise<Map<string, string>>
```

Read a Harmony 300, 350 or Touch's system information, the remote's own file of names and values, and give each
value by its name.

Uses [`Transport`](#transport).

### `readTouchPowerSource`

```ts
async function readTouchPowerSource(transport: Transport): Promise<TouchPowerSource>
```

Read which power source a Harmony Touch is on, through the read only route: ping, open `/tde/powerstate` for
reading, read, close, as [`readFile`](#readfile) does, and the text trimmed of white space, since the file holds the
source's name and a line feed.

**Refuses before anything is sent** unless `transport` is a guarded transport opened on the Touch's product id,
[`openFileBasedRemote`](#openfilebasedremote) with that id, since the name is a Touch's and nothing is read about it on another model;
the guard refuses the open on any other product besides, `INERT_PATHS_OF_PRODUCT`, so this is the convenient half
of two rails, as `openFileForReading` is beside the mode check.

**And refuses on a firmware build the name's handlers are not read in**, `TOUCH_POWER_READ_ON`: the identity file,
which is on the family's inert list, is read first and its build compared, and the name is opened only on a build
that is listed.

Uses [`Transport`](#transport), [`TouchPowerSource`](#touchpowersource).

### `TOUCH_POWER_SOURCES`

```ts
const TOUCH_POWER_SOURCES = ['battery', 'cradle', 'wall_adapter', 'usb', 'usb_charge'] as const
```

The five power sources a Harmony Touch's power controller driver names, in the order it names them: the battery,
the cradle, a wall adapter, a computer's USB port, and a USB charger, as the firmware names them. The remote's screens take part in a sync on `usb` alone,
[`reference/architectures/harmony-touch/answering-a-sync.md`](../../architectures/harmony-touch/answering-a-sync.md).

### `TouchPowerSource`

```ts
type TouchPowerSource = (typeof TOUCH_POWER_SOURCES)[number] | (string & {});
```

What `/tde/powerstate` reported: one of the five names the driver knows, or whatever other text the remote sent,
carried as it came. Typed so that a comparison with a known name is checked and an unexpected text still fits.

Uses [`TOUCH_POWER_SOURCES`](#touch_power_sources).

## The refusal

What a refused write throws. The rails themselves are on `./rails`.

### `RailError`

```ts
class RailError extends Error {}
```

A change to a remote refused by one of the checks every write passes: a switch not set, a remote that is not
on the list of remotes that may be written nor the unit of the adoption record a write was given, or
an address, a length or a file outside what may be written. Each
check runs before the command it judges is sent, so that command did nothing; but a write is many commands, and
a refusal part way through (of a later block, or of the restart) leaves what was already written in place. Read
the remote back before doing anything else when one is thrown after a write began.

## Which unit is on the cable

Read off the unit and compared, never asserted by a caller. The values live with the application's data about its user's remotes, not in this library.

### `identifiesAUnit`

```ts
function identifiesAUnit(blockOrDiscriminator: Uint8Array): boolean
```

Whether this block says anything about **which** unit it came from. A block filled with one byte, or with a
uniform pair of GUIDs, identifies nothing, and [`sameUnit`](#sameunit) refuses it rather than report a match.

### `sameUnit`

```ts
function sameUnit(a: Uint8Array, b: Uint8Array): boolean
```

Whether two identity blocks came off the same unit. Byte exact over the part that tells units apart, and it
throws [`UnitIdentityError`](#unitidentityerror) rather than answering false when either block carries no identity, since that cannot be
told.

### `UnitIdentityError`

```ts
class UnitIdentityError extends Error {}
```

An identity block or a written identity that cannot be read as one.

### `unitIdentityFromSerial`

```ts
function unitIdentityFromSerial(serial: string): Uint8Array
```

The 32 byte discriminator for a unit identified by a serial rather than by an identity block, so that
[`unitIdentityText`](#unitidentitytext), [`sameUnit`](#sameunit) and a record a caller stored of a unit serve this unit unchanged. A Harmony Touch
has no identity block; its serial is the `serial_number` line of [`readSysInfo`](#readsysinfo). Throws [`UnitIdentityError`](#unitidentityerror) for an
empty serial and for one character repeated, which is what a remote states when its record is missing.

### `unitIdentityFromText`

```ts
function unitIdentityFromText(text: string): Uint8Array
```

The inverse, for reading a stored identity back. Refuses anything that is not the right length.

### `unitIdentityText`

```ts
function unitIdentityText(block: Uint8Array): string
```

The identity as text, for a caller that has to store it and read it back: hex of the part that tells units apart,
64 characters, lower case, no separators. [`unitIdentityFromText`](#unitidentityfromtext) reads it back.
