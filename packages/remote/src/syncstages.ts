/**
 * What every sync shares, a part of the sync, `sync.ts`: the events and the journal through one reporter, the phases
 * before anything is opened, `identify` and `checkAndBuild`, and the three mappings from what a write path reports to
 * events and an outcome, `intoFlash` for a write into flash, `intoFile` for a file put on a Harmony 300 or 350 and
 * `deliverDocuments` for an answered sync. An attached sync hands these the model's real write path and a pretend sync
 * a stand in, so the two report alike, which is why they sit apart from both.
 */
import {
  buildFromRecipe,
  chooseByModel,
  parse,
  recipe,
  recipeTarget,
  type Built,
  type CutName,
  type LeftOutActivity,
  type LeftOutReason,
  type Recipe,
} from '@freeharmony-sdk/config/node';
import {
  savedDelaysAgainst,
  type FormerIdentifier,
  type StoredDelay,
} from '@freeharmony-sdk/config/build';
import {
  RailError,
  type TouchPowerSource,
} from '@freeharmony-sdk/usb';
import {
  BlockWriteError,
  FileWriteStopped,
  RecordNotHeld,
  type FileFamilyWriteResult,
  type FileWriteStep,
} from '@freeharmony-sdk/usb/write';
import {
  modelNameOfSkin,
  type AdoptionRecord,
} from './adoption.ts';
import {
  ConfigWriteRefusal,
  ConfigWriteStopped,
  RemoteDiffers,
  type ConfigWriteResult,
  type BatteryRead,
  type ConfigWriteStep,
  type LiveSettingsRead,
  type SavedDelaysRead,
} from './writeconfig.ts';
import {
  judgeBattery,
  type BatteryJudgement,
} from './battery.ts';
import {
  liveSettingsAgainst,
  liveSettingsWords,
} from './livechanges.ts';
import {
  RUN_STOPPED,
  SYNC_LINES,
  describePowerSource,
  touchPowerRefusal,
  touchSetOf,
  type TouchSet,
  type TouchSyncOutcome,
} from './touchsync.ts';

import type {
  LiveSettingsReport,
  SavedDelaysReport,
  SyncAttention,
  SyncEvent,
  SyncOutcome,
  SyncPhase,
  SyncRequest,
} from './sync.ts';
import type {
  SyncWay,
} from './syncway.ts';

/**
 * The words a person is told, once, for every path. Stated once here so that the pretend remote and an attached one
 * cannot drift apart in what they ask of a person.
 */
const ATTENTION = {
  'do-not-unplug': 'Leave the remote on its cable until the sync says it is done.',
  restarting: 'The remote restarts and is away from the cable for a moment.',
  'safe-to-unplug': 'The remote can be unplugged.',
  'restart-by-hand': 'Take the batteries out of the remote and put them back.',
} as const satisfies Readonly<Record<SyncAttention, string>>;

/** What a thrown value says, as a sentence. */
export const said = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/**
 * **A rail's refusal that names a switch**, the environment flags a person at the bench sets to open a write path:
 * every rail that refuses because one is not set, or because one is set that a path refuses, says which by its name,
 * `rails.ts` and `assertTouchSyncAllowed`. Those words are the bench's, and an application's user has no switch to
 * set, so `refusedWords` turns such a refusal into `SWITCHED_OFF` and keeps the rail's own words in the journal.
 */
const NAMES_A_SWITCH = /\bHARMONY_[A-Z_]+/;

/**
 * What an outcome says where a rail refused for a switch, `NAMES_A_SWITCH`. **Worded for both ways a switch refuses**:
 * one this sync needs that is not set, and one that is set where a sync does not take it, the Harmony Touch's recovery
 * switch. Which of the two it was is in the rail's words in the journal, and a person who can change the switches has
 * those.
 */
export const SWITCHED_OFF = 'the switches this process was started with do not let this sync change the remote, so nothing '
  + 'that changes it was sent';

/**
 * What a `differs` outcome says to a person, on every model: the remote was changed since its record was last written,
 * and nothing was written. What differed, in the write path's own words, is in the journal.
 */
export const REMOTE_DIFFERS = 'the remote holds something other than its record says, changed since it was last synced, '
  + 'so nothing was written';

/** The first of a list of problems and how many more there are, as one sentence. */
export const firstOf = (list: readonly string[], noun: 'problem' | 'reason', of: string): string => {
  const more = list.length - 1;
  return `${list[0]!}${more === 0 ? '' : `, and ${more} more ${more === 1 ? noun : `${noun}s`} ${of} lists`}`;
};

/**
 * How one sync reports, whichever path it takes: its events, its own lines in the journal, the phase it is in, and how
 * it ends. One of these per sync, so that every path emits, journals and ends the same way.
 */
export interface Reporter {
  /** A line of the sync's own, under the path's prefix: `sync: ` on the cable, the pretend remote's name otherwise. */
  readonly say: (line: string) => void;
  /** A line a write path reports itself, into the journal as it comes. */
  readonly log: (line: string) => void;
  readonly emit: (event: SyncEvent) => void;
  readonly enter: (phase: SyncPhase) => void;
  /** The phase last entered, undefined before the first. */
  readonly phase: () => SyncPhase | undefined;
  readonly end: (outcome: SyncOutcome) => SyncOutcome;
  readonly refused: (message: string) => SyncOutcome;
  /**
   * A refusal out of a thrown value, a rail's or a check's: refused with its words, but a rail's that names a switch,
   * which is refused with `SWITCHED_OFF` and keeps the rail's words in the journal, `NAMES_A_SWITCH` says why.
   */
  readonly refusedBy: (error: unknown) => SyncOutcome;
  /**
   * A remote that does not hold what its adoption record says, met where the request asked to stop there: `differs`
   * with the remote as it was, in `REMOTE_DIFFERS`' words, and the write path's own account of what differed in the
   * journal.
   */
  readonly differs: (detail: string) => SyncOutcome;
  readonly stopped: (before: string) => SyncOutcome;
  /** Whether a stop has been asked, read afresh each time since it can be asked at any moment. */
  readonly asked: () => boolean;
  /**
   * The activities the build left out, said once in the journal by the build and on every outcome after it, decision
   * 44: the one place every path, attached or pretend, says it, so the two say it alike.
   */
  readonly leftOut: (activities: readonly LeftOutActivity[]) => void;
  /**
   * The names the build cut short, said once in the journal by the build and on every outcome after it, in
   * the one place every path says it, as the activities left out are.
   */
  readonly cutNames: (names: readonly CutName[]) => void;
  /**
   * The adoption record every outcome after this carries, `SyncOutcome.record`: set once a sync through a record has
   * read it, and again once the remote holds a new configuration whole. The one place an outcome gains it, so no way
   * a sync through a record ends goes without it.
   */
  readonly record: (record: AdoptionRecord) => void;
  /** What the remote had saved, `SyncOutcome.savedDelays`, on every outcome after it was read, as the record is. */
  readonly savedDelays: (report: SavedDelaysReport) => void;
  /** The battery judged, `SyncOutcome.battery`, on every outcome after it was read, as the saved delays are. */
  readonly battery: (judgement: BatteryJudgement) => void;
  /** What a person changed on a Harmony One, `SyncOutcome.liveSettings`, on every outcome after it found something. */
  readonly liveSettings: (report: LiveSettingsReport) => void;
}

/**
 * **Why an activity was left out, in the journal's words**, one entry per reason a build gives, `LeftOutReason`: the
 * `Record` makes a reason added to the codec's list a type error here until it has its words, so no activity a build
 * leaves out goes unsaid in the journal.
 */
const LEFT_OUT_WORDS = Object.entries({
  'switched-off': 'switched off',
  'no-device': 'with no device',
} satisfies Record<LeftOutReason, string>) as [LeftOutReason, string][];

export function reporterOf(request: SyncRequest, say: (line: string) => void, log: (line: string) => void): Reporter {
  // An observer never stops a sync: a screen that throws between an erase and its write must not be what leaves a
  // remote without a configuration, nor, once a Touch's hand over has begun, a sync marked running on it, so what it
  // throws is dropped, as the write path drops its own observer's. The pretend remote drops it too, so a screen that
  // throws is met the same way with nothing attached.
  const emit = (event: SyncEvent): void => {
    try {
      request.onEvent(event);
    } catch {
      // Dropped on purpose.
    }
  };
  let current: SyncPhase | undefined;
  // The activities the build left out, attached to whatever outcome follows the build.
  let left: readonly LeftOutActivity[] = [];
  // The names the build cut short, attached the same way.
  let cut: readonly CutName[] = [];
  // The adoption record to keep, attached to whatever outcome follows the moment it was set.
  let kept: AdoptionRecord | undefined;
  // What the remote had saved, attached the same way.
  let saved: SavedDelaysReport | undefined;
  // The battery judged, attached the same way.
  let judged: BatteryJudgement | undefined;
  // What a person changed on a Harmony One, attached the same way.
  let changed: LiveSettingsReport | undefined;
  const end = (given: SyncOutcome): SyncOutcome => {
    const withLeft: SyncOutcome = left.length === 0 ? given : { ...given, leftOut: left.map((one) => ({ ...one })) };
    const withCut: SyncOutcome = cut.length === 0 ? withLeft : {
      ...withLeft,
      cutNames: cut.map((one) => ({ ...one, drawn: [...one.drawn] })),
    };
    const withRecord: SyncOutcome = kept === undefined ? withCut : { ...withCut, record: kept };
    const withSaved: SyncOutcome = saved === undefined ? withRecord : { ...withRecord, savedDelays: saved };
    const withJudged: SyncOutcome = judged === undefined ? withSaved : { ...withSaved, battery: judged };
    const outcome: SyncOutcome = changed === undefined ? withJudged : { ...withJudged, liveSettings: changed };
    say(`${outcome.result}${outcome.phase === undefined ? '' : ` in ${outcome.phase}`}, the remote ${outcome.remote}`
      + `${outcome.state === undefined ? '' : `, ${outcome.state}`}${outcome.message === undefined ? '' : `: ${outcome.message}`}`);
    emit({ kind: 'outcome', outcome });
    return outcome;
  };
  return {
    say,
    log,
    emit,
    enter: (next) => {
      current = next;
      say(next);
      emit({ kind: 'phase', phase: next });
    },
    phase: () => current,
    end,
    refused: (message) => end({ result: 'refused', remote: 'as-before', message }),
    refusedBy: (error) => {
      const words = said(error);
      if (!(error instanceof RailError) || !NAMES_A_SWITCH.test(words)) return end({ result: 'refused', remote: 'as-before', message: words });
      say(`the rail refused: ${words}`);
      return end({ result: 'refused', remote: 'as-before', message: SWITCHED_OFF });
    },
    differs: (detail) => {
      say(`the remote differs from its record: ${detail}`);
      return end({ result: 'differs', remote: 'as-before', message: REMOTE_DIFFERS });
    },
    stopped: (before) => end({ result: 'stopped', remote: 'as-before', message: `stopped before ${before}, with nothing written` }),
    asked: () => request.stop?.aborted === true,
    leftOut: (activities) => {
      left = activities;
      // One line per reason, in the order of `LEFT_OUT_WORDS`, each naming its activities in the document's order.
      for (const [reason, words] of LEFT_OUT_WORDS) {
        const these = activities.filter((one) => one.reason === reason);
        if (these.length > 0) say(`left out, ${words}: ${these.map((one) => `activity ${one.name}${one.id === undefined ? '' : ` (${one.id})`}`).join(', ')}`);
      }
    },
    cutNames: (names) => {
      cut = names;
      // One line per name and place, in the order the build drew them.
      for (const one of names) {
        say(`cut short, ${one.owner} ${one.name}${one.id === undefined ? '' : ` (${one.id})`} at its ${one.place}: `
          + `${one.drawn.join(' ')}`);
      }
    },
    record: (record) => {
      kept = record;
    },
    savedDelays: (report) => {
      saved = report;
      say(`saved on the remote: ${'notRead' in report ? `not read, ${report.notRead}` : report.message ?? 'nothing that differs from the document'}`);
    },
    battery: (judgement) => {

      judged = judgement;

      const low = judgement.lowAt === undefined ? '' : `, low at or below ${judgement.lowAt} mV`;
      const cut = judgement.cutOff === undefined ? '' : `, cut off below ${judgement.cutOff.millivolts} mV`;
      say(`battery ${judgement.millivolts} mV, ${judgement.state}${low}${cut}`);

    },
    liveSettings: (report) => {

      // On the outcome only where it has something to say: a change found, or why nothing was read.
      if ('notRead' in report || report.found.length > 0) changed = report;

      const what = 'notRead' in report ? `not read, ${report.notRead}` : report.message ?? 'nothing that differs from the document';
      say(`changed on the remote: ${what}`);

    },
  };
}

/**
 * **What a person changed on a Harmony One, held against the configuration about to be written**,
 * `SyncOutcome.liveSettings`: the settings read set against what the configuration the remote holds started each at
 * and what the document states, `liveSettingsAgainst`, and the sentence that says the same for a person.
 */
export function liveSettingsReport(
  read: LiveSettingsRead,
  bytes: Uint8Array,
  document: Recipe,
): LiveSettingsReport {

  if ('notRead' in read) return { notRead: read.notRead };

  const found = liveSettingsAgainst(
    read.live,
    read.held,
    document,
    parse(bytes),
  );
  const message = liveSettingsWords(found);

  return message === undefined ? { found } : { found, message };

}

/**
 * **The battery, judged against the configuration about to be written**, `SyncOutcome.battery`: the reading set
 * against the level the curve of `bytes` gives it and the cut off of the build it was read on, `judgeBattery`.
 *
 * The curve is the new configuration's because that is what the remote judges itself by once the sync is done, and a
 * person deciding whether to sync wants to know whether the remote will then run. It is also the curve the remote
 * holds now wherever its configuration is Logitech's or ours: every compile of Logitech's carries its model's one, on
 * 13 of 13 compiles of the Harmony 600, 650 and 700 and 19 of 19 of the One, and
 * the 665's compile the 650's wiring byte for byte (`config/test/families/harmony-600-650-700/harmony665.test.ts`),
 * and every build of ours carries the same, `test/read/battery.test.ts`.
 */
export function batteryReport(read: BatteryRead, bytes: Uint8Array): BatteryJudgement {

  return judgeBattery(read.millivolts, {
    configuration: parse(bytes),
    architecture: read.architecture,
    firmware: read.firmware,
  });

}

/** A delay's value in seconds as a person reads it, one decimal. */
const seconds = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;

/**
 * **What the remote had saved, held against the configuration about to be written**, `SyncOutcome.savedDelays`: the
 * slots read become the stored delays, `savedDelaysAgainst` says which differ and what becomes of each, and the
 * sentence says the same for a person.
 */
export function savedDelaysReport(
  read: SavedDelaysRead,
  bytes: Uint8Array,
  document: Recipe,
  formerIdentifiers: readonly FormerIdentifier[] | undefined,
): SavedDelaysReport {

  if ('notRead' in read) return { notRead: read.notRead };
  const stored: StoredDelay[] = read.slots.map((slot) => ({
    key: slot.key,
    delay: slot.table,
    tenths: slot.value,
  }));
  const found = savedDelaysAgainst(parse(bytes), document, stored, formerIdentifiers ?? []);
  if (found.length === 0) return { found };

  const said = found.map((one) => {
    const what = `${one.delay === 'power on' ? 'power on delay' : 'delay between devices'} of ${seconds(one.savedMs)}`;
    if (one.fate === 'kept') {
      return `the ${one.device?.name ?? `device saved under key ${one.key}`}'s ${what} saved on the remote, where the document `
        + `gives ${one.documentMs === undefined ? 'none' : seconds(one.documentMs)}, which the remote keeps using`;
    }
    // `left`: the new configuration sweeps nothing, so the value stays saved and a later setup that reads its key
    // uses it again, `recipe.SavedDelayFound`.
    if (one.fate === 'left') {
      return `${one.device === undefined ? `a ${what} saved on the remote under key ${one.key}`
        : `the ${one.device.name}'s ${what} saved on the remote under its earlier setup`}, which no device of this setup `
        + `reads, and which stays saved on the remote: a later setup with a device under key ${one.key} uses it again`;
    }
    if (one.device !== undefined) {
      return `the ${one.device.name}'s ${what} saved on the remote under its earlier setup, which the remote erases at `
        + 'its next start unless the document takes it';
    }
    return `a ${what} saved on the remote under key ${one.key}, which no device of this setup reads, and which the remote `
      + 'erases at its next start';
  });

  return {
    found,
    message: `${said.join('; ')}.`.replace(/^./, (first) => first.toUpperCase()),
  };

}

/**
 * The `identify` phase: whether the document is for the remote, by the skin the remote reports without being opened.
 * The skin a document is for is asked the way its path asks it, `recipeTarget` for a model whose configuration is
 * written into flash and the registry's choice for the others, `recipeTarget` refusing them. Undefined where it is;
 * the outcome to end with where it is not or a stop was asked.
 *
 * **The models are compared, not the printings**, `sameModel`. A document of either printing of a Harmony One, 600,
 * 650 or 700 is for a remote of either, since the two are one remote whose keys carry other words, and the
 * configuration written states the number the remote reports, `BuildSources.skin`. **For a file the
 * enumeration names the model and not the printing**: a Harmony 300 of either printing enumerates with the family's
 * base skin, 78, and states its own in its identity file, `reference/remotes/harmony-300/usb.md`. So the printing is
 * the write's to compare, against the skin the remote's identity file states, once it is opened.
 */
export function identify(r: Reporter, document: Recipe, way: SyncWay, reported: number | undefined): SyncOutcome | undefined {
  if (r.asked()) return r.stopped('identify');
  r.enter('identify');
  let skin: number;
  try {
    skin = way === 'flash' ? recipeTarget(document).skin : chooseByModel(document.model).skin;
  } catch (error) {
    return r.refused(said(error));
  }
  if (reported !== skin && !(way !== 'documents' && sameModel(reported, skin))) {
    return r.refused(`the document is for a ${document.model.name}, skin ${skin}, and the remote on the cable reports ${reported === undefined ? 'no skin' : `skin ${reported}`}`);
  }
  return undefined;
}

/**
 * Whether two skins are one model's, by the name the libraries give each skin's model, `modelNameOfSkin`: the two
 * printings of a Harmony One, 600, 650 or 700, each the other's regional twin, and, for the skin a Harmony 300
 * enumerates with, either of its printings. False where either names no model.
 */
export function sameModel(reported: number | undefined, skin: number | undefined): boolean {

  if (reported === undefined || skin === undefined) return false;

  const model = modelNameOfSkin(reported);

  return model !== undefined && model === modelNameOfSkin(skin);

}

/** What `checkAndBuild` takes besides the reporter and the request. */
interface CheckAndBuildOptions {
  /** A failure the pretend remote stands in for in either phase; an attached sync passes none. */
  readonly inject?: (phase: 'check' | 'build') => string | undefined;
  /** The skin the configuration states, the remote's own where the path knows it; the document's where not given. */
  readonly skin?: number;
}

/**
 * The `check` and `build` phases, the same for every path: the document's check, refused on its first error with the
 * count of the rest, and the build from the request's sources, stating the remote's skin where `options` gives it, which leaves out the activities the document switches
 * off, and those that use no device, since an activity is never invalid, and says which and why, in the journal and on
 * the outcome. A note of the check, such as an activity with no device, stops nothing. `inject` lets the pretend remote
 * stand in for a document that fails either; an attached sync passes none.
 */
export function checkAndBuild(
  r: Reporter,
  request: SyncRequest,
  options: CheckAndBuildOptions = {},
): { readonly built: Built } | { readonly outcome: SyncOutcome } {
  const { document } = request;
  const { inject, skin } = options;
  if (r.asked()) return { outcome: r.stopped('check') };
  r.enter('check');
  const checkFails = inject?.('check');
  if (checkFails !== undefined) return { outcome: r.refused(checkFails) };
  let errors: ReturnType<typeof recipe.check>;
  try {
    // Judged by the build it stands for: a build that leaves our record out, `BuildSources.record`, is checked with it
    // left out, so a record too large to carry does not refuse a sync whose build would never write it.
    const checkSources = request.sources.record === undefined ? undefined : { record: request.sources.record };
    errors = recipe.check(document, checkSources).filter((one) => one.severity === 'error');
  } catch (error) {
    return { outcome: r.refused(said(error)) };
  }
  if (errors.length > 0) return { outcome: r.refused(firstOf(errors.map((one) => one.message), 'problem', 'the check')) };

  if (r.asked()) return { outcome: r.stopped('build') };
  r.enter('build');
  const buildFails = inject?.('build');
  if (buildFails !== undefined) return { outcome: r.refused(buildFails) };
  let built: Built;
  try {
    // The number the configuration states is the remote's where the path gives it, so a document of the
    // other printing builds as the remote's printing, `BuildSources.skin`.
    built = buildFromRecipe(document, skin === undefined ? request.sources : { ...request.sources, skin });
  } catch (error) {
    // Every refusal of a build is the document's or the sources', and nothing has touched the remote.
    return { outcome: r.refused(said(error)) };
  }
  // The activities the build left out, switched off or with no device, and the names it cut short: said here, once, for
  // every path.
  r.leftOut(built.leftOut);
  r.cutNames(built.cutNames);
  return { built };
}

/**
 * A write into flash as the sync sees it: called with the observer of its steps, it resolves with how the write ended
 * and the blocks it wrote or would write, or throws as `writeConfiguration` throws, `ConfigWriteStopped` for a stop it
 * honoured, `ConfigWriteRefusal` or `RailError` for a refusal, anything else for a failure.
 */
export type FlashWrite = (onStep: (at: ConfigWriteStep) => void) => Promise<{
  readonly outcome: ConfigWriteResult['outcome'];
  readonly blocks: readonly number[];
}>;

/**
 * The words a failure in each phase of a write into flash is reported with, in front of what the write said: each is
 * true of that phase and of no other, so a read back that did not come back as written never reads as a write that
 * stopped part way, nor a withheld restart as a failed one. Stated once, so the pretend remote and an attached one say
 * the same, as `ATTENTION` is.
 */
const FLASH_FAILED = {
  identify: 'the remote on the cable could not be identified, so nothing was written',
  backup: 'reading what the remote holds stopped, so nothing was written',
  write: 'the write stopped part way',
  verify: 'every block was written, and the whole configuration did not read back as written',
  restart: 'the configuration is written and read back, and the restart failed',
  withheld: 'the configuration is written and read back, and the restart was withheld',
} as const;

/**
 * From the build on, for a configuration written into flash: the write's steps turned into phases and progress, and
 * how it ended into the outcome.
 *
 * **Which phase a failure is in decides what the remote is left as and what the outcome says**, and that is tracked
 * by the steps the write itself reports: until the unit is identified a failure is `identify`'s, and until the first
 * command that changes the remote, `backup`'s, the remote as it was either way; from there until the whole
 * configuration has read back it holds a part of each, `write-unfinished` while the blocks are written and
 * `read-back-failed` once they all are, and the same sync run again is the way out, since the write recognises its
 * own interrupted blocks; once it has read back whole it holds the new configuration and only the restart is owed,
 * `restart-withheld` where a check before the restart refused it and `restart-owed` where the restart itself failed.
 */
export async function intoFlash(
  r: Reporter,
  request: SyncRequest,
  write: FlashWrite,
  onWhole?: () => void,
  onBegun?: () => void,
): Promise<SyncOutcome> {
  // What the write reports, turned into phases and progress. `at`, `began`, `verified` and `restarting` are what a
  // failure is judged by: the phase whose work was going on, whether anything that changes the remote was sent,
  // whether the whole configuration read back as written, and whether the restart was sent.
  // Widened on purpose: the step observer assigns it, which the compiler's narrowing does not follow.
  let at = 'identify' as SyncPhase;
  let began = false;
  let verified = false;
  let restarting = false;
  const onStep = (step: ConfigWriteStep): void => {
    if (step.step === 'identified') {
      at = 'backup';
      r.say(`the remote on the cable is ${step.unit}`);
    } else if (step.step === 'comparing') {
      if (r.phase() !== 'backup') r.enter('backup');
      r.emit({ kind: 'progress', phase: 'backup', done: step.done, total: step.total });
    } else if (step.step === 'writing') {
      if (step.done === 0) {
        began = true;
        at = 'write';
        // From here the remote holds a part of this build until the write is whole: a sync through an adoption
        // record now states the build's moment in the record it returns, so the sync run again builds the same bytes.
        onBegun?.();
        r.emit({ kind: 'attention', attention: 'do-not-unplug', message: ATTENTION['do-not-unplug'] });
        r.enter('write');
      } else {
        r.emit({ kind: 'progress', phase: 'write', done: step.done, total: step.total });
      }
    } else if (step.step === 'verifying') {
      at = 'verify';
      r.enter('verify');
    } else if (step.step === 'verified') {
      // Read back whole: from here a failure leaves the new configuration in place with the restart owed. The phase
      // is entered with the restart itself, so a screen moves on when the remote is about to leave the cable.
      verified = true;
      at = 'restart';
      // The remote holds the new configuration whole from here, whatever the restart does: a sync through an adoption
      // record now states that in the record it returns, so the next sync compares with what is there.
      onWhole?.();
    } else {
      restarting = true;
      r.emit({ kind: 'attention', attention: 'restarting', message: ATTENTION.restarting });
      r.enter('restart');
    }
  };

  if (r.asked()) return r.stopped('the remote was opened');
  try {
    const result = await write(onStep);
    if (result.outcome === 'nothing to write') return r.end({ result: 'nothing-to-write', remote: 'as-before', message: 'the remote already holds this configuration' });
    if (result.outcome === 'dry run') {
      return r.end({
        result: 'dry-run', remote: 'as-before',
        message: `everything up to the write was done, and ${result.blocks.length} ${result.blocks.length === 1 ? 'block' : 'blocks'} would be written`,
      });
    }
    r.emit({ kind: 'attention', attention: 'safe-to-unplug', message: ATTENTION['safe-to-unplug'] });
    return r.end({ result: 'written', remote: 'new-configuration' });
  } catch (error) {
    if (error instanceof ConfigWriteStopped) return r.stopped('the write');
    if (!began) {
      // Nothing that changes the remote was sent: a remote that differs from its record where the request asked to stop
      // there, a refusal of the write or of a rail, or a failure while the unit was identified or what it holds was read.
      if (error instanceof RemoteDiffers) return r.differs(said(error));
      if (error instanceof ConfigWriteRefusal || error instanceof RailError) return r.refusedBy(error);
      const phase = at === 'identify' ? 'identify' : 'backup';
      return r.end({ result: 'failed', remote: 'as-before', phase, message: `${FLASH_FAILED[phase]}: ${said(error)}` });
    }
    if (restarting) {
      r.emit({ kind: 'attention', attention: 'restart-by-hand', message: ATTENTION['restart-by-hand'] });
      return r.end({
        result: 'failed', remote: 'new-configuration', phase: 'restart', state: 'restart-owed',
        message: `${FLASH_FAILED.restart}: ${said(error)}`,
      });
    }
    if (verified) {
      // Between the read back and the restart only the check that can withhold the restart runs, so whatever ended the
      // write here kept the restart from being sent, and nothing is asked of a person: the check's words say why.
      return r.end({
        result: 'failed', remote: 'new-configuration', phase: 'restart', state: 'restart-withheld',
        message: `${FLASH_FAILED.withheld}: ${said(error)}`,
      });
    }
    if (error instanceof BlockWriteError && error.message.includes(BlockWriteError.NEIGHBOUR_ERASED)) {
      // Chosen by the block write's own constant, so a rewording of its message cannot turn this back into a write
      // left unfinished, whose way back, the same sync again, is the one thing this state must not be offered.
      return r.end({
        result: 'failed', remote: 'needs-recovery', phase: 'write', state: 'neighbour-erased',
        message: `${FLASH_FAILED.write}: ${said(error)}`,
      });
    }
    if (at === 'verify') {
      return r.end({
        result: 'failed', remote: 'needs-recovery', phase: 'verify', state: 'read-back-failed',
        message: `${FLASH_FAILED.verify}: ${said(error)}`,
      });
    }
    return r.end({
      result: 'failed', remote: 'needs-recovery', phase: 'write', state: 'write-unfinished',
      message: `${FLASH_FAILED.write}: ${said(error)}`,
    });
  }
}

/**
 * A file put on a Harmony 300 or 350 as the sync sees it: called with the observer of its steps, it resolves with
 * whether it wrote and what it wrote or would write, or throws as `writeFileFamilyConfiguration` throws,
 * `FileWriteStopped` for a stop it honoured, `RailError` for a refusal, anything else for a failure.
 */
export type FileWrite = (onStep: (at: FileWriteStep) => void) => Promise<{
  readonly written: boolean;
  readonly bytes: number;
  readonly chunks: number;
}>;

/** What a file write reports as `FileWrite` wants it: whether it wrote, and what it wrote or would write. */
export const fileWritten = (result: FileFamilyWriteResult): Awaited<ReturnType<FileWrite>> => ({
  written: result.written !== undefined,
  bytes: result.container.length,
  chunks: result.chunks,
});

/**
 * The words a failure in each phase of a file put on a Harmony 300 or 350 is reported with, in front of what the write
 * said, each true of that phase, as `FLASH_FAILED`'s are. Stated once, so the pretend remote and an attached one say
 * the same.
 */
const FILE_FAILED = {
  identify: 'the remote on the cable could not be identified, so nothing was written',
  backup: 'reading what the remote holds stopped, so nothing was written',
  write: 'the write stopped part way, after the remote erased the configuration it held',
  verify: 'the whole configuration was sent, and it did not read back as written',
  restart: 'the configuration is written and read back, and the restart failed',
} as const;

/**
 * From the build on, for a configuration put on a Harmony 300 or 350 as a file: the write's steps turned into phases
 * and progress, and how it ended into the outcome.
 *
 * **Which phase a failure is in decides what the remote is left as**, as for flash, by the steps the write reports:
 * until the unit is identified a failure is `identify`'s, and until the open for writing, `backup`'s, the remote as it
 * was either way; from the open, which erases the whole file before the remote answers it, until the file has read
 * back whole the remote holds no whole configuration, `file-write-unfinished` while the chunks are written and
 * `file-read-back-failed` once all were sent; once it has read back whole only the restart is owed, `restart-owed`.
 *
 * **Progress, where the protocol states a total.** The file as the remote holds it is read before the unit is judged,
 * since one round of reads gives the identity and the file, so `backup` is entered with that read's first piece and
 * reports the bytes in hand of the size the remote stated; a commit reads it once more before the open for writing,
 * which `backup` reports again. The write reports one per write command answered, and `verify` the read back's bytes
 * as `backup` does.
 */
export async function intoFile(
  r: Reporter,
  write: FileWrite,
  onWhole?: () => void,
): Promise<SyncOutcome> {
  // The phase whose work was going on, whether the open that erases was sent, and whether the restart was. Widened on
  // purpose: the step observer assigns them, which the compiler's narrowing does not follow.
  let at = 'identify' as SyncPhase;
  let began = false;
  let restarting = false;
  const onStep = (step: FileWriteStep): void => {
    if (step.step === 'reading') {
      // Before the unit is judged, so a failure here is still `identify`'s: `at` moves with `identified` alone.
      if (r.phase() !== 'backup') r.enter('backup');
      r.emit({ kind: 'progress', phase: 'backup', done: step.done, total: step.total });
    } else if (step.step === 'identified') {
      at = 'backup';
      r.say(`the remote on the cable is ${step.unit}`);
      if (r.phase() !== 'backup') r.enter('backup');
    } else if (step.step === 'compared') {
      r.say(`the remote holds ${step.holds}`);
    } else if (step.step === 'writing') {
      if (step.done === 0) {
        began = true;
        at = 'write';
        r.emit({ kind: 'attention', attention: 'do-not-unplug', message: ATTENTION['do-not-unplug'] });
        r.enter('write');
      } else {
        r.emit({ kind: 'progress', phase: 'write', done: step.done, total: step.total });
      }
    } else if (step.step === 'verifying') {
      at = 'verify';
      r.enter('verify');
    } else if (step.step === 'reading-back') {
      r.emit({ kind: 'progress', phase: 'verify', done: step.done, total: step.total });
    } else if (step.step === 'verified') {
      // Read back whole: from here the remote holds the new configuration, whatever the restart does, and a sync
      // through an adoption record states that in the record it returns.
      at = 'restart';
      onWhole?.();
    } else {
      restarting = true;
      r.emit({ kind: 'attention', attention: 'restarting', message: ATTENTION.restarting });
      r.enter('restart');
    }
  };

  if (r.asked()) return r.stopped('the remote was opened');
  try {
    const result = await write(onStep);
    if (!result.written) {
      return r.end({
        result: 'dry-run', remote: 'as-before',
        message: `everything up to the write was done, and a configuration of ${result.bytes} bytes would be written `
          + `whole, in ${result.chunks} ${result.chunks === 1 ? 'write command' : 'write commands'}`,
      });
    }
    r.emit({ kind: 'attention', attention: 'safe-to-unplug', message: ATTENTION['safe-to-unplug'] });
    return r.end({ result: 'written', remote: 'new-configuration' });
  } catch (error) {
    if (error instanceof FileWriteStopped) return r.stopped('the write');
    if (!began) {
      // Nothing that erases was sent: a remote that differs from its record where the request asked to stop there, a
      // refusal of the write or of a rail, or a failure while the unit was identified or what it holds was read.
      if (error instanceof RecordNotHeld) return r.differs(said(error));
      if (error instanceof RailError) return r.refusedBy(error);
      const phase = at === 'identify' ? 'identify' : 'backup';
      return r.end({ result: 'failed', remote: 'as-before', phase, message: `${FILE_FAILED[phase]}: ${said(error)}` });
    }
    if (restarting || at === 'restart') {
      r.emit({ kind: 'attention', attention: 'restart-by-hand', message: ATTENTION['restart-by-hand'] });
      return r.end({
        result: 'failed', remote: 'new-configuration', phase: 'restart', state: 'restart-owed',
        message: `${FILE_FAILED.restart}: ${said(error)}`,
      });
    }
    if (at === 'verify') {
      return r.end({
        result: 'failed', remote: 'needs-recovery', phase: 'verify', state: 'file-read-back-failed',
        message: `${FILE_FAILED.verify}: ${said(error)}`,
      });
    }
    return r.end({
      result: 'failed', remote: 'needs-recovery', phase: 'write', state: 'file-write-unfinished',
      message: `${FILE_FAILED.write}: ${said(error)}`,
    });
  }
}

/**
 * The two lines of the answerer's account that move a screen on, out of `SYNC_LINES`, its own list of every line it
 * reports: the hand over starting, the first request that acts on the remote, and the sync started. Taken from the
 * list rather than typed again, and `sync-attached-touch.test.ts` holds that each is still one of its forms and that
 * the events follow it.
 */
const HANDING_OVER = SYNC_LINES.find((form) => form.test('sync: handing over the remote\'s changes'))!;
const STARTED = SYNC_LINES.find((form) => form.test('sync: started'))!;

/**
 * The words a failure in each phase of an answered sync is reported with, in front of the answerer's reason, each true
 * of that phase: the remote not opened or not identified, the hand over stopped, the hand over ended with the sync not
 * started, and the sync stopped while the remote was being answered. The same for every path, as `FLASH_FAILED` is.
 */
const TOUCH_FAILED = {
  identify: 'the remote could not be opened and identified, so nothing that acts on it was sent',
  handOver: 'the sync stopped while the remote handed its own changes up',
  notStarted: 'the remote handed its own changes up, and the sync was not started',
  write: 'the sync stopped while the remote was being answered',
} as const;

/** The dry run's words for a set of documents, the same for every path. */
const documentsDryRun = (documents: number, pictures: number): string =>
  `everything before the remote is acted on was done, and the set holds ${documents} ${documents === 1 ? 'document' : 'documents'} `
  + `and ${pictures} ${pictures === 1 ? 'picture' : 'pictures'}`;

/** What a sync delivered as documents needs from its path, once the set is made and has passed the gate. */
/** How far an answered sync is, in documents and pictures the remote asked for, `TouchSyncOptions.onProgress`. */
export type TouchProgress = (progress: { readonly done: number; readonly total: number }) => void;

export interface DocumentDelivery {
  /** A dry run's one read: the remote's power source, opened for and closed again; throws as the open or the read does. */
  readonly powerSource: () => Promise<TouchPowerSource>;
  /**
   * What a commit does before the remote is opened, the flags, the folder and the set kept: a refusal, or undefined.
   * A rail's refusal is thrown, so that one naming a switch is worded as `refusedBy` words it; anything else it throws,
   * a keeper whose folder or keep fails, ends the sync `failed` with the remote as it was.
   */
  readonly beforeCommit: () => string | undefined;
  /**
   * The answered sync, its account reported line by line and its progress as `TouchSyncOptions.onProgress` tells it;
   * throws only before anything acts, as `answerTouchSync`.
   */
  readonly answer: (report: (line: string) => void, progress: TouchProgress) => Promise<TouchSyncOutcome>;
  /** Called with the outcome of a sync that finished, before the sync's own outcome is made: the record's update. */
  readonly finished?: (outcome: TouchSyncOutcome) => void;
}

/**
 * From the gate on, for a remote given documents: a dry run's power source, and a commit's answered sync, whose
 * account becomes the events and whose outcome becomes the sync's.
 *
 * **A dry run reads the remote's power source and ends**, refusing on any source but `usb` as a commit would, since a
 * dry run exists to say up front whether a commit would go through. **A stop is honoured up to the moment the remote
 * is opened, and never after**: the answerer takes no stop, so once it is called the sync runs to its end.
 *
 * **What the outcome says**, `SyncOutcome`'s header: `written` once the remote committed and finished; a refusal
 * before the remote was acted on `refused` and `as-before`, a power source but `usb` among them; one after it `failed`
 * and `needs-recovery`, in the phase it happened in and with the state the answerer's stage says it left, in words of
 * that phase and the answerer's reason; the remote's own abort `failed` and `as-before`. A throw out of the answer is
 * always before anything acts: a rail's refusal is `refused`, anything else, the open or the session failing,
 * `failed` in `identify`, and either `as-before`. **The answerer's recovery order and abort cost are not in the
 * message**: they are the bench's commands, and the journal has them as the answerer reported them; an application
 * reads the same from the state, `SYNC_STATES`.
 */
export async function deliverDocuments(
  r: Reporter, request: SyncRequest, counts: { readonly documents: number; readonly pictures: number }, path: DocumentDelivery,
): Promise<SyncOutcome> {
  if (!request.commit) {
    // The power source, the one thing a dry run reads off the remote: a read, closed again before the dry run ends.
    if (r.asked()) return r.stopped('the remote was opened');
    let source: TouchPowerSource;
    try {
      source = await path.powerSource();
    } catch (error) {
      // Nothing that acts was sent: the guard refused the read, or the open or the read failed, which is the remote
      // not being opened and identified.
      if (error instanceof RailError) return r.refusedBy(error);
      return r.end({ result: 'failed', remote: 'as-before', phase: 'identify', message: `${TOUCH_FAILED.identify}: ${said(error)}` });
    }
    r.say(`power source, ${describePowerSource(source)}`);
    const unpowered = touchPowerRefusal(source);
    if (unpowered !== undefined) return r.refused(unpowered);
    return r.end({ result: 'dry-run', remote: 'as-before', message: documentsDryRun(counts.documents, counts.pictures) });
  }

  // The last moment a stop is honoured, the header says why.
  if (r.asked()) return r.stopped('the remote was opened');
  // A keeper that cannot make its folder or keep the set fails before anything is opened, and an application learns
  // of it through the outcome as of every other failure, never as a throw out of `syncDocument`; the same as the
  // keeper of a write into flash. A keeper's failure is the build's, whose result it was keeping, in its own words.
  let before: string | undefined;
  try {
    before = path.beforeCommit();
  } catch (error) {
    if (error instanceof RailError) return r.refusedBy(error);
    return r.end({ result: 'failed', remote: 'as-before', phase: 'build', message: said(error) });
  }
  if (before !== undefined) return r.refused(before);

  /** The answerer's account: every line into the journal, and the two that move a screen on, into events. */
  const report = (line: string): void => {
    r.log(line);
    if (HANDING_OVER.test(line)) {
      // From the hand over on, the remote has been acted on: a cable pulled now can leave a sync marked running.
      r.emit({ kind: 'attention', attention: 'do-not-unplug', message: ATTENTION['do-not-unplug'] });
      r.enter('hand-over');
    } else if (STARTED.test(line)) {
      r.enter('write');
    }
  };
  // The answerer's count, from the first list of the sync down: in `write`, which its line has entered by then.
  const progress: TouchProgress = (at) => {
    r.emit({ kind: 'progress', phase: 'write', done: at.done, total: at.total });
  };
  let outcome: TouchSyncOutcome;
  try {
    outcome = await path.answer(report, progress);
  } catch (error) {
    // Every throw of the answer is before anything that acts on the remote was sent: a rail's refusal, or the remote
    // not opened, its power source not read or its unit not identified, which is `identify`'s work.
    if (error instanceof RailError) return r.refusedBy(error);
    return r.end({ result: 'failed', remote: 'as-before', phase: 'identify', message: `${TOUCH_FAILED.identify}: ${said(error)}` });
  }
  if (outcome.ending === 'finished') {
    path.finished?.(outcome);
    r.emit({ kind: 'attention', attention: 'safe-to-unplug', message: ATTENTION['safe-to-unplug'] });
    return r.end({ result: 'written', remote: 'new-configuration' });
  }
  if (outcome.notHeld === true) {
    // Through an adoption record, the remote was found changed since: the run delivered nothing, and what it committed
    // is what the remote held, its own changes under a tag of ours, so no sync is left running and nothing is owed.
    r.emit({ kind: 'attention', attention: 'safe-to-unplug', message: ATTENTION['safe-to-unplug'] });
    return r.differs(outcome.reason ?? 'the remote no longer holds what the adoption record says');
  }
  if (outcome.ending === 'aborted') {
    // The remote's own abort deletes the set it was gathering and reloads the one it held before it is queued,
    // `reference/architectures/harmony-touch/answering-a-sync.md` "How a sync aborts", so nothing is left running.
    r.emit({ kind: 'attention', attention: 'safe-to-unplug', message: ATTENTION['safe-to-unplug'] });
    return r.end({
      result: 'failed', remote: 'as-before', ...phaseNow(r),
      message: 'the remote aborted the sync, deleted what it had gathered and kept the set it held',
    });
  }
  const reason = outcome.reason ?? 'no reason given';
  if (!outcome.acted) return r.refused(reason);
  // Acted on, so the answerer stood in the hand over or past it. Its stage says what an abort would cost and so which
  // state the remote is in; the phase last entered says whether the sync had started. An error of the cable or the
  // remote comes with the answerer's own words for one in front, which the lead says already.
  const why = reason.startsWith(RUN_STOPPED) ? reason.slice(RUN_STOPPED.length) : reason;
  if (outcome.stage === 'hand over') {
    return r.end({ result: 'failed', remote: 'needs-recovery', phase: 'hand-over', state: 'stopped-in-hand-over', message: `${TOUCH_FAILED.handOver}: ${why}` });
  }
  const started = r.phase() === 'write';
  return r.end({
    result: 'failed', remote: 'needs-recovery', phase: started ? 'write' : 'hand-over', state: 'stopped-after-hand-over',
    message: `${started ? TOUCH_FAILED.write : TOUCH_FAILED.notStarted}: ${why}`,
  });
}

/** The phase last entered as an outcome's `phase`, or nothing before the first. */
const phaseNow = (r: Reporter): { readonly phase?: SyncPhase } => {
  const phase = r.phase();
  return phase === undefined ? {} : { phase };
};

/**
 * The set a build of documents is delivered as, through the answerer's gate, `touchSetOf`; the outcome where the gate
 * refuses it, with nothing opened, as the answerer would refuse it with nothing sent.
 */
export function setOf(r: Reporter, built: Extract<Built, { kind: 'documents' }>, addresses: Readonly<Record<string, string>>): TouchSet | SyncOutcome {
  const made = touchSetOf(built, addresses);
  if ('refusals' in made) return r.refused(firstOf(made.refusals, 'reason', 'the gate'));
  r.say(`built ${Object.keys(built.documents).length} documents and ${built.pictures.length} pictures, `
    + `a set of ${made.set.answers.length} answers the gate passes`);
  return made.set;
}
