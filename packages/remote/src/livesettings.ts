/**
 * **What a running Harmony One holds of its own settings**, read off it through the read of its data memory,
 * `READ_MISC` selector 7, which answers on this model while the remote runs its configuration: whether its screen's
 * sounds are on, the touch panel's level, whether the Remote Assistant greets it at its next start, and its clock. Read
 * only: the reader this takes has no write method, and every address it reads is one byte of data memory.
 *
 * **Why these are read off the remote and not off its configuration.** A person changes them on the remote's own
 * Options screen, and the firmware keeps them in its data memory until the next start and nothing of them in flash,
 * `reference/remotes/harmony-one/features.md`, "Settings, and where each lives". The configuration says what a start
 * sets; only the remote says what a person set since.
 *
 * **Where each is, per firmware build**, `ONE_LIVE_ADDRESSES`: one table, keyed by the build the addresses were read
 * in, the Harmony One's 3.4, `reference/architectures/harmony-one/firmware.md`, "The `0x3F` band `0xF0`", and the
 * data memory table of `memory.md` beside it. **A remote on another build is refused** before anything but its version
 * is read, since an address read in one build says nothing of another's, and so is a remote that is not a Harmony One.
 * The Assistant's switch is a variable of the configuration's own, whose number the configuration states by the shape
 * of its start, so the configuration the remote holds is handed in, and that variable is read where every state
 * variable sits; every variable of a One configuration's own is one byte.
 *
 * **What the touch panel's level is.** The firmware keeps the word the panel's device answers at start, low byte
 * first, and each level sent goes into bits 8 to 11 of it, the rest kept; the last value sent is kept apart as well, but
 * nothing clears that copy at start, so the word is what says the level. Bits 8 to 11 at 0 are Medium's value, which is
 * also what the word holds where the device did not answer at start, `0x0081`.
 *
 * **The pretend remote's data memory**, `oneDataMemoryAtStart`: what a Harmony One holds right after it started on a
 * configuration, by the same table, so the read is tried on a pretend remote with nothing attached.
 *
 * **Which architectures**: arch 12, the Harmony One, build 3.4 alone. The Harmony 600, 650 and 700 keep their settings
 * in a store of their own, read by the sync, and no other model's data memory is read for its settings.
 */
import {
  ONE_SENSITIVITY_LEVELS,
  oneConfigurationSettings,
  oneSensitivityOperand,
  oneStartupVariables,
} from '@freeharmony-sdk/config/build';
import { timestampOf } from '@freeharmony-sdk/config';
import {
  CLOCK_FIRST_YEAR,
  clockLastDayIndex,
  stateRecords,
  type Container,
} from '@freeharmony-sdk/config/internal';
import { architectureFromVersion, readVersion } from '@freeharmony-sdk/usb/protocol';

/** What a read of a running remote's settings needs of it, and nothing more: no write method is on it. */
export interface LiveSettingsReader {
  /** The version block, as `HarmonyRemote.getVersion` gives it. */
  getVersion(): Promise<Uint8Array>;
  /** One byte of the remote's data memory, as `HarmonyRemote.readRam` gives it. */
  readRam(dataAddress: number): Promise<number>;
}

/** Where a Harmony One build keeps each setting in its data memory, each one byte. */
export interface OneLiveAddresses {
  /** The sound gate every tone tests: 0 silent. */
  readonly soundGate: number;
  /** The last level sent to the touch panel, kept beside the word and not cleared at start. */
  readonly levelSent: number;
  /** The word the touch panel's device holds as the firmware keeps it: its low byte, then its high byte. */
  readonly panelWord: readonly [number, number];
  /** State variable 0, each other at the next address up. */
  readonly stateVariables: number;
}

/**
 * **The addresses, by the firmware build they were read in**: the Harmony One's 3.4 image, the band handler at
 * `0x24EE2` storing the gate at `0xE12` and the level at `0x21B`, the send at `0x25FD0` putting the level into bits 8
 * to 11 of the word at `0x209` and `0x20A`, and the state variables from `0x108`, the reference's firmware and memory
 * pages for the One.
 */
export const ONE_LIVE_ADDRESSES: Readonly<Record<string, OneLiveAddresses>> = {
  '3.4': {
    soundGate: 0xe12,
    levelSent: 0x21b,
    panelWord: [0x209, 0x20a],
    stateVariables: 0x108,
  },
};

/** The architecture a Harmony One reports, the one model whose data memory is read for its settings. */
export const ONE_ARCHITECTURE = 12;

/** The Assistant's variable at the value hiding it, at which the start goes on as usual. */
const ASSISTANT_HIDDEN = 3;

/** How many state variables the clock is, from variable 0. */
const CLOCK_VARIABLES = 7;

/** The word the firmware keeps where the panel's device does not answer at start, and the bits a level goes into. */
const NO_ANSWER_WORD = 0x0081;
const LEVEL_SHIFT = 8;
const LEVEL_MASK = 0x0f;

/** A running Harmony One's settings, as its data memory holds them. */
export interface OneLiveSettings {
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

/**
 * **The seven clock bytes as a time**, `YYYY-MM-DDTHH:MM:SS`, the second, minute, hour, day from 0, weekday, month from 0
 * and year less 2000 that state variables 0 to 6 hold, or undefined where they are no time: a field past its range, a
 * day past the last the firmware holds for its month, `clockLastDayIndex`, or a date the calendar does not have.
 *
 * **The weekday is not checked against the date**, where the configuration's clock record is: the firmware's step of the
 * date at midnight advances the day, the month and the year, `reference/config-format/state.md`, "Variables 0 to 6 are
 * the clock", and nothing read says it moves the weekday, so a running clock's weekday may lag its date and still be the
 * clock the remote shows.
 */
export function oneClockTime(clock: readonly number[]): string | undefined {

  if (clock.length !== CLOCK_VARIABLES) return undefined;

  const [second, minute, hour, day, , month, year] = clock as [number, number, number, number, number, number, number];

  if (second > 59 || minute > 59 || hour > 23 || month > 11) return undefined;
  if (day > clockLastDayIndex(month, year)) return undefined;

  // A date the calendar does not have, 29 February of a year the firmware calls leap and the calendar does not.
  const date = new Date(Date.UTC(CLOCK_FIRST_YEAR + year, month, day + 1));
  if (date.getUTCMonth() !== month) return undefined;

  return timestampOf(CLOCK_FIRST_YEAR + year, month + 1, day + 1, hour, minute, second);

}

/** A read refused before it sends anything but the version request: another model, or a build nobody read. */
export class LiveSettingsRefusal extends Error {}

/**
 * The level 1 to 5 a value sent to the panel stands for, or undefined for a value no level of Options' picker sends.
 */
function levelOf(value: number): number | undefined {

  const index = ONE_SENSITIVITY_LEVELS.findIndex((one) => (one[1] & 0xff) === value);

  return index < 0 ? undefined : index + 1;

}

/**
 * **Read a running Harmony One's settings off it**, `OneLiveSettings`: its version first, then one byte of data memory
 * per value, at the addresses of its build, `ONE_LIVE_ADDRESSES`. `configuration` is the configuration the remote
 * holds, which states the Assistant's variable. Refused with `LiveSettingsRefusal` after the version alone: a remote
 * that is not a Harmony One, and a build whose addresses nobody read.
 */
export async function readOneLiveSettings(
  reader: LiveSettingsReader,
  configuration: Container,
): Promise<OneLiveSettings> {

  const version = await reader.getVersion();
  const architecture = architectureFromVersion(version);
  if (architecture !== ONE_ARCHITECTURE) {
    throw new LiveSettingsRefusal(
      `the remote reports architecture ${String(architecture)}, and only a Harmony One's settings are read off it`,
    );
  }

  const { firmware } = readVersion(version);
  const at = ONE_LIVE_ADDRESSES[firmware];
  if (at === undefined) {
    const read = Object.keys(ONE_LIVE_ADDRESSES).join(' and ');
    throw new LiveSettingsRefusal(`the remote runs firmware ${firmware}, and where it keeps its settings is read in ${read} only`);
  }

  const gate = await reader.readRam(at.soundGate);
  const sent = await reader.readRam(at.levelSent);
  const low = await reader.readRam(at.panelWord[0]);
  const high = await reader.readRam(at.panelWord[1]);

  const clock: number[] = [];
  for (let variable = 0; variable < CLOCK_VARIABLES; variable += 1) {
    clock.push(await reader.readRam(at.stateVariables + variable));
  }

  // The Assistant's switch is the configuration's own variable, where it holds one.
  const assistant = oneStartupVariables(configuration).assistant;
  const assistantValue = assistant === undefined ? undefined : await reader.readRam(at.stateVariables + assistant);

  const time = oneClockTime(clock);

  return {
    firmware,
    screenSounds: gate !== 0,
    // Bits 8 to 11 of the word are the low nibble of its high byte.
    screenSensitivity: levelOf(high & LEVEL_MASK),
    panelWord: (high << 8) | low,
    levelSent: sent,
    ...(assistantValue === undefined ? {} : { startupAssistant: assistantValue < ASSISTANT_HIDDEN }),
    clock,
    ...(time === undefined ? {} : { time }),
  };

}

/** What a person changed on a pretend Harmony One's Options since it started, `PretendOptions.changedOnRemote`. */
export interface OneSettingsChanged {
  readonly screenSounds?: boolean;
  /** The level 1 to 5 picked, as the document's `screenSensitivity` counts them. */
  readonly screenSensitivity?: number;
  /** The Assistant switched on or off, where the configuration has an Assistant; ignored where it has none. */
  readonly startupAssistant?: boolean;
}

/**
 * **A Harmony One's data memory right after it started on `configuration`**, by `ONE_LIVE_ADDRESSES` of its build,
 * for the pretend remote: the sound gate as the start's last list sets it, the level that list sends both in its copy
 * and in bits 8 to 11 of the word of a panel that did not answer, `0x0081`, and each state variable at the value its
 * record starts it at. Every other address answers 0. Undefined for a build the table does not hold.
 *
 * **`changed`, what a person set on Options since**, in the bytes Options' rows leave: the gate open or shut, the level
 * picked both in the copy kept of the last level sent and in bits 8 to 11 of the word, and the Assistant's variable at
 * 0, greeting, or at the value hiding it.
 */
export function oneDataMemoryAtStart(
  configuration: Container,
  firmware: string,
  changed: OneSettingsChanged = {},
): ((dataAddress: number) => number) | undefined {

  const at = ONE_LIVE_ADDRESSES[firmware];
  if (at === undefined) return undefined;

  const settings = oneConfigurationSettings(configuration);
  const level = settings['screenSensitivity'];
  const sent = typeof level === 'number' ? oneSensitivityOperand(level) : undefined;
  const word = sent === undefined ? NO_ANSWER_WORD : (NO_ANSWER_WORD & ~(LEVEL_MASK << LEVEL_SHIFT)) | (sent << LEVEL_SHIFT);

  const memory = new Map<number, number>([
    [at.soundGate, settings['screenSounds'] === false ? 0 : 1],
    [at.levelSent, sent ?? 0],
    [at.panelWord[0], word & 0xff],
    [at.panelWord[1], word >> 8],
  ]);
  (stateRecords(configuration) ?? []).forEach((record, variable) => {
    memory.set(at.stateVariables + variable, record.first & 0xff);
  });

  if (changed.screenSounds !== undefined) memory.set(at.soundGate, changed.screenSounds ? 1 : 0);

  const picked = changed.screenSensitivity === undefined ? undefined : oneSensitivityOperand(changed.screenSensitivity);
  if (picked !== undefined) {
    memory.set(at.levelSent, picked);
    memory.set(at.panelWord[1], ((memory.get(at.panelWord[1]) ?? 0) & ~LEVEL_MASK) | picked);
  }

  const assistant = oneStartupVariables(configuration).assistant;
  if (changed.startupAssistant !== undefined && assistant !== undefined) {
    memory.set(at.stateVariables + assistant, changed.startupAssistant ? 0 : ASSISTANT_HIDDEN);
  }

  return (dataAddress) => memory.get(dataAddress) ?? 0;

}
