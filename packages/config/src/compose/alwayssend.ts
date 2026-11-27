/**
 * **A device whose input is sent every time an activity puts it on one**, `RecipeDevice.alwaysSendInput`: which of its
 * inputs can be sent so, and what a build changes to send them, judged on the device's driving, `DeviceDriving`, with
 * nothing of any family's bytes.
 *
 * **What a remote remembers, before what is changed.** An activity does not send an input's code: it puts a number into
 * the device's input variable, and that variable's transition sends, `inputs.ts`. The catalogue states two ways of
 * reaching a value, Logitech's `setType`: 1, sent on every write, and 2, sent only where the value held differs from
 * the one written. An input of a code of its own is reached the first way on every family read, so it goes out on every
 * start already; **what the remote remembers is a state an input sets**, a television's picture source, where the
 * catalogue reaches the value the second way. A person who changed that source with the television's own remote then
 * starts an activity on the wrong one, since the remote believes it is where it left it. So sending an input every time
 * means making each state an input sets go out on every write, and nothing about the input variable itself.
 *
 * **How each family's build does that**, each by the remote's own means:
 *
 * - **The Harmony One and the Harmony 600, 650, 665 and 700**: every way of reaching a value of a state an input sets
 *   is written as the first kind, `drivingSendingInputsEveryTime`, so its transition is the one that fires on every
 *   write, `from -2`, where it was the one firing only on a change, `from -3`,
 *   `reference/config-format/state.md`, "Which transitions a write fires". A state is written by an input's transition
 *   alone, and by the reset after power on, which is a silent write and fires nothing either way, so nothing but an input
 *   sends more often than before.
 * - **The Harmony 300 and 350** need no change for an input of a code of its own, which Watch TV sends on every start
 *   already, `reference/architectures/harmony-300-350/memory.md`, "The activity"; an input setting states sends nothing
 *   on that family at all, and is not built.
 * - **The Harmony Touch**: the engine forgets a state's value when told to by an action that forces it without sending,
 *   so each state an input sets is forced to another of its values at the head of the input's own actions, and the set
 *   that follows then differs and sends, `statesAnInputSets`. The reset after power on is a set on that remote, not a
 *   silent write, so the first family's way would send it more often too, which is why the Touch is given the other.
 *
 * **What cannot be sent every time**, `alwaysSendRefusal`: an input reached by stepping, through the device's inputs with
 * one key or through a state it sets, where the number of presses is the distance from the input the remote remembers,
 * so there is no code to send that does not depend on it; one reached by holding a key, which no family builds an input
 * of; and a device's only input, which no start sends since there is nothing to move from.
 *
 * @privateRemarks
 * R95.
 */
import type { DeviceDriving, DeviceState, DriveStep } from '../catalogue/driving.ts';
import type { BuildRefusal, Recipe, RecipeDevice } from '../recipe/recipe.ts';

/** Logitech's `setType` of a way sent on every write. */
const SET_EVERY_TIME = 1;
/** Logitech's `setType` of a way sent only where the value held differs from the one written. */
const SET_ON_A_CHANGE = 2;

/** The states a list of steps writes, by name, in order. */
function statesWritten(steps: readonly DriveStep[] | undefined): string[] {
  return (steps ?? []).flatMap((one) => (one.kind === 'state' ? [one.state] : []));
}

/** Whether a list of steps holds a key, for a stated time or for one nobody stated. */
function holdsAKey(steps: readonly DriveStep[] | undefined): boolean {
  return (steps ?? []).some((one) => one.kind === 'hold' || (one.kind === 'send' && one.holdMs !== undefined));
}

/**
 * **The states a device's inputs reach**, by name: those an input's commands or the inputs' `next` write, and those a
 * reached state's own ways and `next` write in turn, followed to the end. The one reading of it, which the plan of a
 * device's inputs leaves the rest out by, `inputPlan`, and the build of an input sent every time changes the ways of.
 */
export function statesInputsReach(driving: DeviceDriving): ReadonlySet<string> {

  const states: ReadonlyMap<string, DeviceState> = driving.states ?? new Map<string, DeviceState>();
  const list = driving.inputs?.list ?? [];
  const pending = [
    ...statesWritten(driving.inputs?.next),
    ...list.flatMap((one) => statesWritten(one.commands)),
  ];
  const reached = new Set<string>();

  while (pending.length > 0) {

    const name = pending.pop()!;
    if (reached.has(name)) continue;
    reached.add(name);

    const state = states.get(name);
    if (state === undefined) continue;

    const ways = state.values.flatMap((value) => value.select ?? []);
    pending.push(...statesWritten(state.next), ...ways.flatMap((way) => statesWritten(way.steps)));

  }

  return reached;

}

/** One state an input sets on its way to the device being on it, and the value it sets. */
export interface StateAnInputSets {
  readonly state: string;
  readonly value: string;
}

/**
 * **The states one input sets**, each with the value it sets, in the order the steps set them: those its own commands
 * set, and those the ways of a value set in turn, followed to the end, each pair once. Empty for an input the device
 * does not list, or one setting no state.
 */
export function statesAnInputSets(driving: DeviceDriving, input: string): StateAnInputSets[] {

  const chosen = (driving.inputs?.list ?? []).find((one) => one.name === input);
  const found: StateAnInputSets[] = [];
  const seen = new Set<string>();

  const follow = (steps: readonly DriveStep[] | undefined): void => {

    for (const step of steps ?? []) {

      if (step.kind !== 'state') continue;

      const key = JSON.stringify([step.state, step.value]);
      if (seen.has(key)) continue;
      seen.add(key);
      found.push({ state: step.state, value: step.value });

      const value = driving.states?.get(step.state)?.values.find((one) => one.name === step.value);
      for (const way of value?.select ?? []) follow(way.steps);

    }

  };

  follow(chosen?.commands);

  return found;

}

/**
 * **A device's driving with every input sent every time**, as a family whose transition from any value fires on every
 * write builds it: every way of reaching a value of a state the inputs reach, `statesInputsReach`, sent on every write,
 * Logitech's `setType` 1, where the catalogue or the person said only on a change, 2. A state's stepping and every other
 * member are as they were, and a driving with nothing to change is returned as it came.
 */
export function drivingSendingInputsEveryTime(driving: DeviceDriving): DeviceDriving {

  const reached = statesInputsReach(driving);

  if (driving.states === undefined || reached.size === 0) return driving;

  const states = new Map([...driving.states].map(([name, state]): [string, DeviceState] => {

    if (!reached.has(name)) return [name, state];

    const values = state.values.map((value) => (value.select === undefined ? value : {
      ...value,
      select: value.select.map((way) => (way.setType === SET_ON_A_CHANGE ? { ...way, setType: SET_EVERY_TIME } : way)),
    }));

    return [name, { ...state, values }];

  }));

  return { ...driving, states };

}

/** How a family's build forgets a state an input sets, which decides what it cannot send every time. */
export interface AlwaysSendRules {
  /**
   * **The remote is made to forget a state by putting another of its values there first**, the Harmony Touch's force,
   * so a state of one value, reached only on a change, cannot be made to forget. Absent where every way is made the
   * kind sent on every write instead, which a state of one value takes as well as any.
   */
  readonly byAnotherValue?: true;
}

/**
 * **Why `input` cannot be sent every time the device is put on it**, or undefined where it can, an input the device does
 * not list among them, which the check lists as an input unknown: one reached by stepping through the device's inputs
 * with one key; the device's only input, which no start sends; one reached by holding a key, by its own commands or by
 * a way of a state it sets; one reached partly by stepping through a state it sets; and, where `rules` say a state is
 * forgotten by another value, one setting a state of one value reached only on a change. Each words what follows
 * "which", as `alwaysSendRefusals` says it.
 */
export function alwaysSendRefusal(driving: DeviceDriving, input: string, rules: AlwaysSendRules = {}): string | undefined {

  const list = driving.inputs?.list ?? [];
  const chosen = list.find((one) => one.name === input);

  if (chosen === undefined) return undefined;

  if (driving.inputs?.next !== undefined) {
    return 'is reached by stepping through the device\'s inputs with one key, as far as the input the remote remembers '
      + 'is from it, so no code reaches it from wherever the device is';
  }

  if (list.length === 1) return 'is the device\'s only input, which no activity\'s start sends, there being no other to move from';

  if (holdsAKey(chosen.commands)) return 'is reached by holding a key, which no build sends as an input';

  for (const set of statesAnInputSets(driving, input)) {

    const state = driving.states?.get(set.state);
    if (state === undefined) continue;

    if (state.next !== undefined) {
      return `sets the device's ${set.state} by stepping through it, as far as the value the remote remembers is from it, `
        + 'so no code reaches it from wherever the device is';
    }

    const ways = state.values.find((one) => one.name === set.value)?.select ?? [];
    if (ways.some((way) => holdsAKey(way.steps))) return `sets the device's ${set.state} by holding a key, which no build sends as an input`;

    const onAChange = ways.some((way) => way.setType === SET_ON_A_CHANGE);
    if (rules.byAnotherValue === true && onAChange && state.values.length < 2) {
      return `sets the device's ${set.state}, a state of one value the remote sends only on a change, and so cannot be made `
        + 'to forget';
    }

  }

  return undefined;

}

/**
 * **What a build refuses about a device whose input is sent every time**, `RecipeDevice.alwaysSendInput`, one refusal
 * per input an activity of `recipe` puts such a device on that cannot be sent so, `alwaysSendRefusal`, in the words the
 * build refuses it with and `check` lists it with, at the device, since the person settles it there by switching the
 * setting off, or at the activity by choosing another input. `drivingOf` is the family's reading of a device's driving,
 * the catalogue's with what the person states over it, and undefined for a device it cannot read, which the build refuses
 * on first. Each activity of `recipe` is judged, so a caller hands it the activities that take part, as every build and
 * `check` do.
 */
export function alwaysSendRefusals(
  recipe: Recipe,
  drivingOf: (device: RecipeDevice) => DeviceDriving | undefined,
  rules: AlwaysSendRules = {},
): BuildRefusal[] {

  const refused: BuildRefusal[] = [];

  for (const device of recipe.devices) {

    if (device.alwaysSendInput !== true) continue;

    const driving = drivingOf(device);
    if (driving === undefined) continue;

    const said = new Set<string>();

    for (const activity of recipe.activities) {

      const input = activity.devices.find((one) => one.device === device.name)?.input;
      if (input === undefined || said.has(input)) continue;

      const why = alwaysSendRefusal(driving, input, rules);
      if (why === undefined) continue;

      said.add(input);
      refused.push({
        owner: { device: device.name },
        code: 'invalid',
        message: `the device ${device.name}'s input cannot be sent every time: activity ${activity.name} puts it on `
          + `${input}, which ${why}`,
      });

    }

  }

  return refused;

}
