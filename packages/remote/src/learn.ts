/**
 * **Learning a code**, as an application asks for one: the one call beside `syncDocument` on
 * `@freeharmony-sdk/remote/write`, `learnCode`, for a remote on the cable and for a pretend remote alike, reporting as
 * events and ending with the capture `recipe.codeOfCapture` makes the code of a device's command.
 *
 * **What it adds to the library's learn, and what it does not.** The learn itself is `learnAgreedCode` on
 * `@freeharmony-sdk/usb/write`: one session after another until two presses agree, every session behind
 * the learn rail, `assertLearnAllowed` for the command protocol, `assertFileLearnAllowed` for the Harmony 300 and 350
 * and `assertTouchLearnAllowed` for the Harmony Touch, each needing `HARMONY_ENABLE_WRITES=1` and `HARMONY_LEARN=1`,
 * the unit's identity block and a build the session was read in. This module calls it and nothing under it, so every
 * one of those checks is made as it is made for the bench's own learn, on the same inputs. What is added is the choice
 * an application should not have to make: **how the remote is opened, by its model**, the command protocol's guarded
 * transport, `openHarmony`, for the Harmony One, 600, 650, 665 and 700, and the file protocol's, `openFileBasedRemote`,
 * for the Harmony 300, 350 and Touch, as `LEARN_UNITS` says each unit's model is learned on; the dialect a session
 * speaks is then the library's choice by that same unit, as it is for the bench.
 *
 * **Which remotes**: two doors, as the configuration write and the clock have. A unit of `LEARN_UNITS`, by its record's
 * name and its identity block; or a person's own remote of a model of `ADOPTED_LEARN_MODELS`, the Harmony 600, 650,
 * 665 and 700, by its adoption record, `AdoptedAttachedLearner`, its model, its build and its identity judged by the
 * library's learn before anything is opened and on the cable as a unit's are.
 *
 * **A pretend remote answers a learn with nothing attached and no switch**, by a route of its own that sends nothing to
 * anything: `learnPretend`, which reads what the pretend remote hears, `PretendOptions.heard`, and tells the events a
 * learn of two agreeing presses tells. The two routes part at the first line of `learnCode`, by the remote's `kind`,
 * and the pretend route imports nothing that opens or sends; a pretend remote put together by hand is refused with a
 * `TypeError` before anything, as a sync refuses one, so no object can reach the pretend route without having been
 * made by `pretendRemote`, and none can reach a remote on the cable through it.
 */
import {
  isFileBasedRemote,
  openFileBasedRemote,
  openHarmony,
  type FoundRemote,
  type Transport,
} from '@freeharmony-sdk/usb';
import {
  ADOPTED_LEARN_MODELS,
  LEARN_UNITS,
  LearnRunRefused,
  keptOf,
  learnAgreedCode,
  type AgreedLearnEvent,
  type AgreedLearnOutcome,
  type LearnCapture,
  type LearnEvent,
} from '@freeharmony-sdk/usb/write';

import { modelNameOfSkin } from './adoption.ts';
import { pretendLearnFacts, type PretendHeard, type PretendRemote } from './sync.ts';
import type { AdoptedUnit } from './writeconfig.ts';

/**
 * **A remote on the cable to learn with**: the one `listHarmony` or `listFileBasedRemotes` found, and the unit it is,
 * by the name of its record in `LEARN_UNITS` and the identity block that record holds. The model the unit is decides
 * how it is opened, and the remote found has to be of that kind, a remote of the file based family or not.
 */
export interface AttachedLearner {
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

/**
 * **A person's own remote on the cable to learn with, through its adoption record**: what a unit of the list is given
 * but the unit and its record, and the adoption record's unit in their place. The model has to be one of
 * `ADOPTED_LEARN_MODELS`, the build the record states one the learn session was read in, and the record's identity one
 * that tells a unit apart, each refused before anything is opened; on the cable the remote's skin has to be one of its
 * model's and its identity block the record's.
 */
export interface AdoptedAttachedLearner extends Omit<AttachedLearner, 'unit' | 'permittedUnit'> {
  readonly adopted: AdoptedUnit;
}

/** The remote a learn is asked of: one on the cable, a unit of the list or a person's own, or a pretend one. */
export type LearnRemote =
  | AttachedLearner
  | AdoptedAttachedLearner
  | PretendRemote;

/** What a learn is given. */
export interface LearnRequest {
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

/** What a learn came to. */
export interface LearnedCode {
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

/**
 * **Learn a code from two presses that agree**, on a remote on the cable or a pretend one: the remote is told to listen,
 * the person presses the original remote's key, pointed at the Harmony's receiver, and again, until two presses agree.
 * Resolves with how it ended, `LearnedCode`, whatever that was; the capture is there on `agreed`. **A refusal by the
 * learn rail resolves too**, as the library's learn ends one: where the switches it needs are not set, or the unit or
 * build is not one it names, the outcome is `refused` with no session started, and the rail's own sentence is in the
 * journal.
 *
 * Throws, the outcome told to `onEvent` first, as the library's learn throws: `LearnRunRefused` for a unit the library
 * does not name, a remote of the other protocol than its unit's model is learned on, a remote that is not that unit or
 * model, or a pretend remote of a model no unit of `LEARN_UNITS` is; any other error of the cable, after the session
 * was stopped. A pretend remote put together by hand is a `TypeError`.
 */
export async function learnCode(request: LearnRequest): Promise<LearnedCode> {

  const { remote } = request;

  // The two routes part here, and nothing below the pretend's opens or sends.
  if (remote.kind === 'pretend') return learnPretend(request, remote);

  return learnAttached(request, remote);

}

// ---------------------------------------------------------------------------------------------------
// A remote on the cable
// ---------------------------------------------------------------------------------------------------

/** The model and protocol a remote on the cable is learned as, by the door it came through, or undefined off the lists. */
function aboutOf(remote: AttachedLearner | AdoptedAttachedLearner): { model: string; protocol: string } | undefined {

  if (!('adopted' in remote)) return Object.hasOwn(LEARN_UNITS, remote.unit) ? LEARN_UNITS[remote.unit] : undefined;

  const { model } = remote.adopted;
  const facts = Object.hasOwn(ADOPTED_LEARN_MODELS, model) ? ADOPTED_LEARN_MODELS[model] : undefined;

  return facts === undefined ? undefined : { model, protocol: facts.protocol };

}

/** A learn on a remote on the cable: the library's learn, the remote opened as its unit's model is learned on. */
async function learnAttached(
  request: LearnRequest,
  remote: AttachedLearner | AdoptedAttachedLearner,
): Promise<LearnedCode> {

  const { found } = remote;
  const about = aboutOf(remote);
  // What the refusal of a remote of the other family calls it: "the adopted unit is a Harmony 650".
  const unit = 'adopted' in remote ? 'adopted' : remote.unit;
  const selector = found.path === undefined
    ? { productId: found.productId }
    : { productId: found.productId, path: found.path };

  // Called by the learn once the unit's name has passed, so `about` is there; the protocol is the unit's model's, and
  // a remote of the other family is refused before it is opened, as the learn refuses a remote of another model.
  const open = async (): Promise<Transport> => {

    const fileBased = about!.protocol !== 'command';

    if (isFileBasedRemote(found.vendorId, found.productId) !== fileBased) {
      throw new LearnRunRefused(`the remote found is ${fileBased ? 'not ' : ''}one of the file based family, and the `
        + `${unit} unit is a ${about!.model}, which ${fileBased ? 'is' : 'is not'}`);
    }

    if (remote.open !== undefined) return remote.open();

    return fileBased ? openFileBasedRemote(selector) : openHarmony(selector);

  };

  // The door the remote came through, which the library's learn judges before it opens anything.
  const door = 'adopted' in remote
    ? {
      adopted: { model: remote.adopted.model, firmware: remote.adopted.firmware },
      permittedUnit: remote.adopted.identity,
    }
    : { unit: remote.unit, permittedUnit: remote.permittedUnit };

  const result = await learnAgreedCode({
    ...door,
    open,
    commit: request.commit,
    line: request.journal,
    ...(request.onEvent === undefined ? {} : { onEvent: request.onEvent }),
    ...(request.stop === undefined ? {} : { stop: request.stop }),
  });

  // Past the learn's own check of the name, so the unit is one the library names.
  return {
    model: about!.model,
    outcome: result.outcome,
    ...(result.capture === undefined ? {} : { capture: result.capture }),
  };

}

// ---------------------------------------------------------------------------------------------------
// A pretend remote
// ---------------------------------------------------------------------------------------------------

/** The models a learn runs on, by the units the library names: the only models a pretend remote learns as. */
const LEARN_MODELS: ReadonlySet<string> = new Set(Object.values(LEARN_UNITS).map((one) => one.model));

/**
 * The code a pretend remote hears where it is told none, `PretendOptions.heard`: one frame of the NEC rhythm at 38 kHz,
 * a lead in of 9 ms on and 4.5 ms off, 32 bits of 560 microseconds on and 560 off for a 0 or 1690 for a 1, and a last
 * flash of 560. The bits are address 0x04 and command 0x08 with their inverses, made up and of no device.
 */
const PRETEND_HEARD: PretendHeard = {
  carrierHz: 38000,
  durations: necFrame(0x04, 0x08),
};

/** One frame of the NEC rhythm, address and command each followed by its inverse, least significant bit first. */
function necFrame(address: number, command: number): number[] {

  const bytes = [address, address ^ 0xff, command, command ^ 0xff];
  const durations = [9000, 4500];

  for (const byte of bytes) {
    for (let bit = 0; bit < 8; bit += 1) durations.push(560, (byte >> bit) & 1 ? 1690 : 560);
  }

  durations.push(560);

  return durations;

}

/**
 * **A learn on a pretend remote**: nothing is sent to anything and no switch is asked, since nothing here reaches a
 * remote. Its model is held to the models a unit of `LEARN_UNITS` is, as the library holds a remote on the cable to its
 * unit's, and refused with `LearnRunRefused` otherwise, the refusal told first. A dry run ends after the judgement, as
 * on the cable. Otherwise two presses, each a session that hears `PretendOptions.heard`, compared and agreeing, and the
 * capture of the one `keptOf` keeps, with the events in the order and shapes the library's learn tells them and the
 * press and comparison in its words. A stop asked before a press ends it `stopped`.
 */
async function learnPretend(request: LearnRequest, remote: PretendRemote): Promise<LearnedCode> {

  const facts = pretendLearnFacts(remote);
  const model = modelNameOfSkin(facts.skin) ?? remote.model.name;
  const say = (line: string): void => request.journal(`pretend ${remote.model.name}: ${line}`);

  // As the library's learn: an observer never stops it.
  const emit = (event: AgreedLearnEvent): void => {
    try {
      request.onEvent?.(event);
    } catch {
      // Dropped on purpose.
    }
  };

  const tell = (session: number, event: LearnEvent): void => emit({ kind: 'session', session, event });
  const ended = (outcome: AgreedLearnOutcome, capture?: LearnCapture): LearnedCode => {

    emit({ kind: 'outcome', outcome });

    return { model, outcome, ...(capture === undefined ? {} : { capture }) };

  };

  tell(1, { kind: 'phase', phase: 'identify' });

  if (!LEARN_MODELS.has(model)) {

    const message = 'This remote was not asked to learn, and nothing but reads was sent to it.';
    emit({ kind: 'outcome', outcome: { result: 'refused', message, presses: 0, sessions: 0 } });

    throw new LearnRunRefused(`a ${model} is not a model a learn runs on: ${[...LEARN_MODELS].join(', ')}`);
  }

  say(`judged as a ${model}`);

  if (!request.commit) {
    say('nothing sent: a dry run sends only reads');

    return ended({
      result: 'dry-run',
      message: 'The remote was checked, and nothing was sent to it.',
      presses: 0,
      sessions: 0,
    });
  }

  const heard = facts.heard ?? PRETEND_HEARD;
  const captures: LearnCapture[] = [];

  for (const press of [1, 2]) {

    if (request.stop?.aborted === true) {
      say('stopped between two sessions');

      return ended({
        result: 'stopped',
        message: 'Stopped before anything was heard.',
        presses: captures.length,
        sessions: captures.length,
      });
    }

    const message = `Press ${press} of 2.`;
    say(`session ${press}, for press ${press}: ${message}`);
    emit({
      kind: 'press',
      press,
      of: 2,
      message,
    });

    const capture = captureOf(heard);
    sessionEvents(press, capture, (event) => tell(press, event));
    captures.push(capture);

    const agreesWith = press === 1 ? [] : [1];
    emit({
      kind: 'compared',
      press,
      agreesWith,
      message: press === 1 ? 'Press 1 heard.' : 'Press 2 agrees with press 1.',
    });
  }

  // Two captures of one code agree; the one kept is the library's choice of the two, as on the cable.
  const kept = keptOf(captures[0]!, captures[1]!);
  const keptPress = kept === captures[0] ? 1 : 2;
  say(`presses 1 and 2 agree; press ${keptPress} is kept`);

  return ended({
    result: 'agreed',
    message: `Presses 1 and 2 agree; the code of press ${keptPress} is kept.`,
    capture: kept,
    agreed: [1, 2],
    kept: keptPress,
    presses: 2,
    sessions: 2,
  }, kept);

}

/** What a session of a pretend remote captures from what it hears, in the shape a session's reports make. */
function captureOf(heard: PretendHeard): LearnCapture {

  const periodUs = 1e6 / heard.carrierHz;

  return {
    carrierHz: Math.round(heard.carrierHz),
    periodUs,
    edges: Math.max(0, Math.round((heard.durations[0] ?? 0) / periodUs) - 1),
    durations: [...heard.durations],
    // The lamp dark until the session was stopped, a second as the session listens on, as a capture states it.
    quietAfterUs: 1_000_000,
    cutInAFlash: false,
  };

}

/** One session of a pretend remote, as the library's session tells it: open, wait, press, heard, stopped, captured. */
function sessionEvents(
  session: number,
  capture: LearnCapture,
  tell: (event: LearnEvent) => void,
): void {

  tell({ kind: 'phase', phase: 'start-learn' });
  tell({ kind: 'phase', phase: 'waiting' });
  tell({
    kind: 'attention',
    attention: 'wait',
    message: 'Wait: the remote is getting ready to listen. Do not press yet.',
  });
  tell({
    kind: 'attention',
    attention: 'press-now',
    message: 'Press the key on the original remote now, once, pointed at the receiver.',
  });
  tell({ kind: 'report', atMs: 1_000 * session, heard: true });
  tell({ kind: 'phase', phase: 'listening' });
  tell({ kind: 'phase', phase: 'stopping' });
  tell({ kind: 'phase', phase: 'stop-learn' });
  tell({ kind: 'outcome', outcome: { result: 'captured', capture } });

}
