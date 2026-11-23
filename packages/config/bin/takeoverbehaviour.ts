/**
 * **What a configuration makes a remote do, read through a takeover**, so that two configurations can be held side by
 * side by behaviour rather than by bytes: Logitech's compile and our build of the document a takeover made of it.
 * Imported by `takeoverkept.test.ts` and by `takeovercensus.ts`, and never run.
 *
 * **What is read**, each by the name the document gives a device or an activity, so the two sides line up even where a
 * name had to change before a build:
 *
 * * **every device's distinct codes**;
 * * **per activity, what each key sends**, by Logitech's word for the key, as the device each code goes to and the code;
 * * **the extra steps of its start and its end**, the same way;
 * * **its screen**, each entry's label and what it sends, in the order the screen shows them;
 * * **what its start switches**: the devices it switches on in order, those it switches off, and the input each is put
 *   on, by the value the configuration writes;
 * * **per device in device mode**, `deviceModeOf`: what each key of its own map sends, by the key's scan code, and what
 *   each entry of its own screen sends, by the label drawn.
 *
 * **A code is compared as the caller says**, `CodeOf`: by default as the runs its record holds word for word,
 * `TakeoverCode.kept`, which is what a code kept on the remote's own codes comes back as; a caller that also builds
 * codes from the catalogue asks again as the durations joined, `asDurations`, or as the number the code spells,
 * `asNumber`, to say how far apart two codes that differ are.
 *
 * **Only what reaches a device of the document is read**: a key, step or entry sending a code of a device that is not in
 * `kept` is left out of the maps, and listed in `uncompared` with the reason, so a caller counts what it could not hold
 * side by side.
 */
import { pulsesOfRun } from '../src/recipe/recipe.ts';
import type { RecipeLearnedCode } from '../src/recipe/recipe.ts';
import type { Takeover, TakeoverCode, TakeoverStep } from '../src/recipe/takeover.ts';
import { type Container, EVENT_PRESS } from '../src/container/gspm.ts';
import { mergedIntervals } from '../src/infrared/irframe.ts';
import { devices, infraredCodesPerList } from '../src/inventory/inventory.ts';
import { deviceModeMaps } from '../src/inventory/keys.ts';
import { deviceScreenItems } from '../src/compose/activityroles.ts';
import { ComposeError } from '../src/support/refusal.ts';

/** The names a document gives a device or an activity where it does not keep the remote's, by the remote's name. */
export interface Renames {
  /** Device names, by the remote's name. */
  readonly names?: Readonly<Record<string, string>>;
  /** Activity names likewise. */
  readonly activityNames?: Readonly<Record<string, string>>;
}

/** How a code is compared: what of it two sides must agree on. Undefined is a code with nothing to compare. */
export type CodeOf = (code: TakeoverCode) => unknown;

/** A code as the runs its record holds, word for word: what a code kept comes back as. */
export const exactly: CodeOf = (code) => code.kept;

/** A run as the durations it sends, joined where two of one kind stand side by side, from its first flash. */
function joinedRun(run: readonly number[] | undefined): readonly number[] | undefined {

  if (run === undefined) return undefined;

  const joined = mergedIntervals(pulsesOfRun(run));
  const first = joined.findIndex((one) => one.mark);

  return joined.slice(first < 0 ? joined.length : first).map((one) => one.us);

}

/**
 * A code as the durations it sends, every run joined and read from its first flash, with its carrier: two codes spelt in
 * other words for the same rhythm compare equal.
 */
export const asDurations: CodeOf = (code) => {

  const kept: RecipeLearnedCode | undefined = code.kept;
  if (kept === undefined) return undefined;

  return {
    periodNs: kept.periodNs,
    learned: joinedRun(kept.learned),
    held: joinedRun(kept.held),
    release: joinedRun(kept.release),
    toggled: kept.toggled === undefined ? undefined : {
      learned: joinedRun(kept.toggled.learned),
      held: joinedRun(kept.toggled.held),
      release: joinedRun(kept.toggled.release),
    },
  };

};

/** A code as the number it spells, `TakeoverCode.number`: the command a device sees, whatever its timing. */
export const asNumber: CodeOf = (code) => code.number;

/** Why a key, a step or an entry was not held side by side. */
export type Uncompared =
  | 'device-not-kept'
  | 'no-device'
  | 'no-word';

/** One takeover as compared: per device its distinct codes, per activity each key's and step's sends, and its screen. */
export interface Behaviour {
  readonly codes: Map<string, Set<string>>;
  readonly keys: Map<string, Map<string, string>>;
  readonly steps: Map<string, string>;
  readonly screens: Map<string, string>;
  /** Per activity, what its start switches: on in order, off, and each device's input value, as JSON. */
  readonly starts: Map<string, string>;
  /** What was not read into the maps above, one line each, `<activity> <what>: <why>`. */
  readonly uncompared: { readonly where: string; readonly why: Uncompared }[];
}

/**
 * A takeover read as `Behaviour`, every name renamed as the document renames it, only what reaches a device of `kept`,
 * each code as `codeOf` gives it.
 */
export function behaviourOf(
  takeover: Takeover,
  renames: Renames,
  kept: ReadonlySet<string>,
  codeOf: CodeOf = exactly,
): Behaviour {

  const uncompared: { where: string; why: Uncompared }[] = [];

  const device = (index: number | undefined) => {
    const name = index === undefined ? undefined : takeover.devices[index]?.name;
    return name === undefined ? undefined : renames.names?.[name] ?? name;
  };
  const activity = (name: string | undefined) => (name === undefined ? '' : renames.activityNames?.[name] ?? name);

  // What a key, a step list or an entry sends, as text two sides compare by; undefined where a code goes to no device
  // of the document, said in `uncompared` under `where`.
  const sent = (steps: readonly TakeoverStep[], where: string): string | undefined => {

    const out = [];

    for (const step of steps) {
      if ('pause' in step) {
        out.push({ pause: step.pause });
        continue;
      }
      const name = device(step.device);
      if (name === undefined || !kept.has(name) || step.code === undefined) {
        uncompared.push({ where, why: name === undefined || step.code === undefined ? 'no-device' : 'device-not-kept' });
        return undefined;
      }
      out.push({ device: name, code: codeOf(takeover.devices[step.device!]!.stored[step.code]!) });
    }

    return JSON.stringify(out);

  };

  const codes = new Map<string, Set<string>>();
  for (const one of takeover.devices) {
    const name = device(one.index);
    if (name !== undefined && kept.has(name)) codes.set(name, new Set(one.stored.map((code) => JSON.stringify(codeOf(code)))));
  }

  const keys = new Map<string, Map<string, string>>();
  const steps = new Map<string, string>();
  const screens = new Map<string, string>();
  const starts = new Map<string, string>();

  for (const one of takeover.activities) {

    const named = activity(one.name);
    const words = new Map<string, string>();

    for (const key of one.keys) {
      if (key.key === undefined) {
        uncompared.push({ where: `${named} scan ${key.scan}`, why: 'no-word' });
        continue;
      }
      const sends = sent(key.steps, `${named} ${key.key}`);
      if (sends !== undefined) words.set(key.key, sends);
    }

    keys.set(named, words);

    const [start, end] = [one.start, one.end].map((read, at) => {
      return read === 'not-read' ? read : sent(read, `${named} ${at === 0 ? 'start' : 'end'} steps`);
    });

    steps.set(named, JSON.stringify([start, end]));

    if (typeof one.screen !== 'string') {
      const entries = one.screen.map((entry) => [entry.label, sent(entry.steps, `${named} screen ${entry.label}`)]);
      screens.set(named, JSON.stringify(entries));
    }

    // The devices are named as the document names them, and only those it keeps: a device left out switches nothing.
    const keptName = (index: number) => {
      const name = device(index);
      return name !== undefined && kept.has(name) ? [name] : [];
    };
    const inputs = one.inputs
      .flatMap((input) => keptName(input.device).map((name) => [name, input.value] as const))
      .sort((a, b) => a[0].localeCompare(b[0]));

    starts.set(named, JSON.stringify({
      on: one.switchesOn.flatMap(keptName),
      off: one.switchesOff.flatMap(keptName).sort(),
      inputs,
    }));

  }

  return {
    codes,
    keys,
    steps,
    screens,
    starts,
    uncompared,
  };

}

/**
 * The two takeovers held side by side: for each device of the document whether its distinct codes are the same set;
 * how many keys were compared, and those that differ.
 */
export function compared(before: Behaviour, after: Behaviour) {

  const devices = [...before.codes].map(([name, codes]) => {
    const again = after.codes.get(name) ?? new Set<string>();
    const same = codes.size === again.size && [...codes].every((one) => again.has(one));
    return [name, same];
  });

  let keys = 0;
  const differ: string[] = [];
  for (const [activity, words] of before.keys) {
    for (const [word, sends] of words) {
      keys += 1;
      if (after.keys.get(activity)?.get(word) !== sends) differ.push(`${activity} ${word}`);
    }
  }

  return { devices, keys, differ };

}

/** One device in device mode: what each key of its own map sends, by its tag, and each own screen entry, by label. */
export interface DeviceMode {
  readonly keys: Map<number, string>;
  /** Each entry's label and what it sends, in the order its pages show them. */
  readonly screen: readonly (readonly [string, string])[];
}

/**
 * **Every device of `kept` in device mode**, by the name the document gives it: what each key of its own map sends and
 * what each entry of its own screen sends, each code as `codeOf` gives it. A key or an entry sending a code of another
 * device of the document says that device; one sending a code of a device not kept is left out. A device the
 * configuration keeps no device mode for, one that sends nothing, is absent.
 */
export function deviceModeOf(
  c: Container,
  takeover: Takeover,
  renames: Renames,
  kept: ReadonlySet<string>,
  codeOf: CodeOf = exactly,
): Map<string, DeviceMode> {

  // A takeover's devices are the inventory's, in its order, so a device's group is its inventory entry's.
  const deviceOfGroup = new Map<number, number>();
  devices(c).forEach((one, index) => {
    if (one.group !== undefined) deviceOfGroup.set(one.group, index);
  });

  const nameOf = (group: number) => {
    const index = deviceOfGroup.get(group);
    const name = index === undefined ? undefined : takeover.devices[index]?.name;
    return name === undefined ? undefined : renames.names?.[name] ?? name;
  };
  const codesOfList = infraredCodesPerList(c);

  // What a list of codes sends, or undefined where one goes to a device the document does not keep.
  const sent = (codes: readonly { readonly group: number; readonly code: number }[]): string | undefined => {

    const out = [];

    for (const one of codes) {
      const name = nameOf(one.group);
      const stored = takeover.devices[deviceOfGroup.get(one.group) ?? -1]?.stored[one.code];
      if (name === undefined || !kept.has(name) || stored === undefined) return undefined;
      out.push({ device: name, code: codeOf(stored) });
    }

    return JSON.stringify(out);

  };

  const out = new Map<string, DeviceMode>();

  for (const map of deviceModeMaps(c)) {

    const name = nameOf(map.group);
    if (name === undefined || !kept.has(name)) continue;

    const keys = new Map<number, string>();
    for (const binding of map.keypad) {
      const sends = sent(binding.codes);
      if (sends !== undefined) keys.set(binding.tag, sends);
    }

    // The device's own screen, its entries by label; a family that reads no device screen gives none.
    let items: ReturnType<typeof deviceScreenItems> = [];
    try {
      items = deviceScreenItems(c, map.group);
    } catch (error) {
      if (!(error instanceof ComposeError)) throw error;
    }
    const screen = items.flatMap((item) => {
      const sends = sent(codesOfList.get(item.list) ?? []);
      return sends === undefined ? [] : [[item.label, sends] as const];
    });

    out.set(name, { keys, screen });

  }

  // A family whose device mode is a map of the device's own with no mode record, the Harmony 300's and 350's, is read
  // by the takeover itself, `TakeoverDevice.keys` through `Family.deviceOwnKeys`; each key by its press's tag, as the
  // maps above give it. These remotes show no screen.
  for (const one of takeover.devices) {

    const name = one.name === undefined ? undefined : renames.names?.[one.name] ?? one.name;
    if (name === undefined || !kept.has(name) || out.has(name) || one.keys === 'not-read') continue;

    const keys = new Map<number, string>();
    for (const key of one.keys) {
      const steps = [];
      for (const step of key.steps) {
        if ('pause' in step) {
          steps.push({ pause: step.pause });
          continue;
        }
        const to = step.device === undefined ? undefined : takeover.devices[step.device];
        const toName = to?.name === undefined ? undefined : renames.names?.[to.name] ?? to.name;
        const stored = step.code === undefined ? undefined : to?.stored[step.code];
        if (toName === undefined || !kept.has(toName) || stored === undefined) {
          steps.length = 0;
          break;
        }
        steps.push({ device: toName, code: codeOf(stored) });
      }
      if (steps.length > 0) keys.set(EVENT_PRESS | key.scan, JSON.stringify(steps));
    }

    out.set(name, { keys, screen: [] });

  }

  return out;

}
