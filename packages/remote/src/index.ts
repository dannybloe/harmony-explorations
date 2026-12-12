/**
 * `@freeharmony-sdk/remote`, the main entry: reading a whole configuration off a remote, bounded by the configuration
 * rather than by the region, and checked against its own end marker and trailer before anything is kept; what a
 * running Harmony One holds of its own settings, read off its data memory; the remote's battery, read and judged
 * against the remote's own two tests before a write; and the remote's firmware, read as a file of its own and checked
 * whole.
 *
 * The first thing in this workspace that composes the libraries: `@freeharmony-sdk/usb` to talk to the remote and
 * `@freeharmony-sdk/config` to make sense of what came back. Read only: the reader interface this module works against
 * has no write method on it at all.
 *
 * **Explicit names**, held by `test/package/surface.test.ts`. The rest is under
 * named subpaths: `./read`, the reader module whole, which loads without the transport and which a window loads
 * on its own; `./adopt`, adopting a user's own remote, which reads the transport's identity and file commands and
 * hashes what it reads, so it stays off this entry; and `./file`, filing a read in the lab corpus, which is this
 * repository's bench and not an application's, so a release leaves it out.
 */

// Reading a configuration off a remote: the read, and what each model's read needs.
export { PROFILES, profileFor, readConfig, ReadError } from './read.ts';
export type { ConfigRead, ConfigReader, ReadOptions, ReadProgress, RemoteProfile } from './read.ts';

// What a running Harmony One holds of the settings a person changes on it, read off its data memory, its clock as a
// time among them; and what of it a person changed since it started, held against a document and taken into it.
export { LiveSettingsRefusal, ONE_LIVE_ADDRESSES, oneClockTime, readOneLiveSettings } from './livesettings.ts';
export type { LiveSettingsReader, OneLiveAddresses, OneLiveSettings } from './livesettings.ts';
export { liveSettingsAgainst, takeLiveSettings } from './livechanges.ts';
export type { LiveSettingFound, LiveSettingName } from './livechanges.ts';

// A remote's battery read and judged before a write, by its configuration's curve and its firmware's cut off.
export {
  BATTERY_CURVE_GROUP,
  BATTERY_CUT_OFFS,
  BatteryReadRefusal,
  LOW_BATTERY_LEVEL,
  batteryCurveOf,
  batteryCutOffOf,
  batteryLevel,
  judgeBattery,
  readBattery,
} from './battery.ts';
export type { BatteryCutOff, BatteryJudgement, BatteryOptions, BatteryReader, BatteryState } from './battery.ts';

// A remote's firmware saved as a file of its own, cut by its header's length and checked whole by its checksum.
export {
  FIRMWARE_PLACES,
  FirmwareCheckError,
  FirmwareReadRefusal,
  readFileFamilyFirmware,
  readFirmware,
  readStoredFirmware,
  STORED_FIRMWARE_PLACES,
} from './firmware.ts';
export type { FirmwarePlace, FirmwareReadOptions, FirmwareReader, SavedFirmware } from './firmware.ts';

// A firmware file: the image and a description of it in one ZIP, named by its fingerprint, the image alone trusted.
export {
  FirmwareFileError,
  SUPPORTED_FIRMWARE,
  firmwareFileName,
  isSupportedFirmware,
  packFirmware,
  supportedFirmwareOf,
  unpackFirmware,
} from './firmwarefile.ts';
export type {
  FirmwareDescription,
  FirmwareFacts,
  FirmwareFile,
  FirmwareOrigin,
  FirmwareSource,
  SupportedFirmware,
  UnpackedFirmware,
} from './firmwarefile.ts';

// The supported firmware fetched from archive.org on the application's say, its cache looked in first, every file held
// to its fingerprint.
export { FirmwareFetchError, fetchSupportedFirmware, firmwareAddress } from './firmwarefetch.ts';
export type { FetchedFirmware, FirmwareCache, FirmwareFetchOptions } from './firmwarefetch.ts';
