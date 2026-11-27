/**
 * **Two sets of a Harmony Touch's documents held to each other by what the remote does with them**, for the tests of
 * the takeover of a Touch's documents: the engine's model of the remote, `TouchEngine`, run over the same steps on both,
 * and every step's sends compared. Two sets that differ in ids, order or wording and send the same are the same here,
 * which is the point: a taken over document is built again under ids of ours and in our order, decision 51 scores it by
 * behaviour.
 *
 * **The steps**, for every activity either set names: its start from nothing, its end after a start, every key of its
 * map tapped and held, every entry of its screen, and the switch from it to every other; and for every device, every key
 * of its own map tapped and held and every entry of its screen. A step only one set has is run on both, so a key or an
 * entry one side lacks is a difference rather than a step not taken.
 *
 * **What a send is compared by**: the device's and the command's names, the numbers the command's code spells, which
 * stay the same whatever protocol id or definition name a build gives them, its hold and whether the engine sends it
 * unordered. A step the engine refuses, an entry label found twice or not at all, is compared by the refusal.
 *
 * **Gestures** are not modelled by the engine, so each is compared as what the activity's map binds: the kind of action,
 * the device and the command, per tap, hold and double tap.
 *
 * Not a test file itself, so the runner does not pick it up.
 */
import { TIMING, TouchEngine, type Send } from '../../../src/families/harmony-touch/engine.ts';
import type { SyncDocuments } from '../../../src/families/harmony-touch/documents.ts';
import { readConfiguration, type Configuration } from '../../../src/families/harmony-touch/read.ts';
import { keycodeKeys } from '../../../src/infrared/stated.ts';

/** One step whose sends differ, with what each set sent as text. */
export interface BehaviourDifference {
  readonly step: string;
  readonly given: string;
  readonly built: string;
}

/** How two sets compare: the steps that send the same and those that do not, and the same for the gestures. */
export interface BehaviourScore {
  readonly same: number;
  readonly differ: readonly BehaviourDifference[];
  readonly gesturesSame: number;
  readonly gesturesDiffer: readonly BehaviourDifference[];
}

type Steps = (engine: TouchEngine) => readonly (readonly Send[])[];

/** The sends of a step as text, each by the device, the command, the numbers its code spells, its hold and its order. */
function sendsAsText(configuration: Configuration, sends: readonly Send[]): string[] {

  return sends.map((send) => {

    const device = configuration.devices.find((one) => one.name === send.device);
    const command = device?.commandsByName.get(send.command.toLowerCase());
    const code = typeof command?.keyCode === 'string'
      ? keycodeKeys(command.keyCode)
        .sort()
        .join('/')
      : 'none';

    return JSON.stringify([
      send.device,
      send.command.toLowerCase(),
      code,
      send.holdMs ?? 0,
      send.unordered,
    ]);

  });

}

/** A step run on a fresh engine, as text; a refusal of the engine's is part of what the step does. */
function run(configuration: Configuration, steps: Steps): string {

  const engine = new TouchEngine(
    configuration,
    TIMING.low,
    (once) => once,
  );

  try {
    return JSON.stringify(steps(engine).map((sends) => sendsAsText(configuration, sends)));
  } catch (error) {
    return `refused: ${(error as Error).message}`;
  }

}

/** Every step of `configuration` by its name, as the header lists them. */
function stepsOf(configuration: Configuration): Map<string, Steps> {

  const out = new Map<string, Steps>();
  const names = configuration.activities
    .map((one) => one.name)
    .filter((name): name is string => name !== undefined && name !== '');

  for (const name of names) {

    const activity = configuration.activities.find((one) => one.name === name)!;

    out.set(`start ${name}`, (e) => [e.start(name)]);
    out.set(`end ${name}`, (e) => {
      e.start(name);
      e.idle();
      return [e.start(undefined)];
    });

    for (const button of activity.map?.keys ?? []) {
      for (const how of ['tap', 'hold'] as const) {
        out.set(`key ${name} ${button.key} ${how}`, (e) => {
          e.start(name);
          e.idle();
          return [e.key(button.key!, how)];
        });
      }
    }

    for (const entry of activity.map?.entries.values() ?? []) {
      out.set(`entry ${name} ${entry.label}`, (e) => {
        e.start(name);
        e.idle();
        return [e.entry(entry.label!)];
      });
    }

    for (const other of names) {
      if (other === name) continue;
      out.set(`switch ${name} to ${other}`, (e) => {
        e.start(name);
        e.idle();
        return [e.start(other)];
      });
    }

  }

  for (const device of configuration.devices) {

    for (const button of device.map?.keys ?? []) {
      for (const how of ['tap', 'hold'] as const) {
        out.set(`device ${device.name} key ${button.key} ${how}`, (e) => [e.key(button.key!, how, device.name)]);
      }
    }

    for (const entry of device.map?.entries.values() ?? []) {
      out.set(`device ${device.name} entry ${entry.label}`, (e) => [e.entry(entry.label!, device.name)]);
    }

  }

  return out;

}

/** Every gesture an activity's map binds, by the activity, the gesture and how it is made, as text. */
function gesturesOf(configuration: Configuration): Map<string, string> {

  const out = new Map<string, string>();

  for (const activity of configuration.activities) {
    for (const gesture of activity.map?.gestures ?? []) {

      const made = [
        ['tap', gesture.press],
        ['hold', gesture.longPress],
        ['double', gesture.doublePress],
      ] as const;

      for (const [how, action] of made) {
        if (action === undefined) continue;
        out.set(`${activity.name} ${gesture.key} ${how}`, JSON.stringify([
          action.kind,
          action.device?.name,
          action.commandName?.toLowerCase(),
        ]));
      }

    }
  }

  return out;

}

/** The names of the steps one set's own activities and devices give, as the header lists them. */
export function stepNames(documents: SyncDocuments): string[] {
  return [...stepsOf(readConfiguration(documents)).keys()];
}

/** `given` and `built` held to each other by behaviour, as the header says. */
export function scoreBehaviour(given: SyncDocuments, built: SyncDocuments): BehaviourScore {

  const a = readConfiguration(given);
  const b = readConfiguration(built);
  const steps = new Map([...stepsOf(a), ...stepsOf(b)]);
  const differ: BehaviourDifference[] = [];
  let same = 0;

  for (const [step, walk] of steps) {

    const theirs = run(a, walk);
    const ours = run(b, walk);

    if (theirs === ours) same += 1;
    else differ.push({ step, given: theirs, built: ours });

  }

  const ga = gesturesOf(a);
  const gb = gesturesOf(b);
  const gesturesDiffer: BehaviourDifference[] = [];
  let gesturesSame = 0;

  for (const gesture of new Set([...ga.keys(), ...gb.keys()])) {

    const theirs = ga.get(gesture) ?? 'none';
    const ours = gb.get(gesture) ?? 'none';

    if (theirs === ours) gesturesSame += 1;
    else gesturesDiffer.push({ step: gesture, given: theirs, built: ours });

  }

  return {
    same,
    differ,
    gesturesSame,
    gesturesDiffer,
  };

}
