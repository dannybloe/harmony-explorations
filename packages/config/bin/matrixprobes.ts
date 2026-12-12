/**
 * **The matrix check's probes**: per line of the work list's "setup" list, `matrix/matrix.json`, a function that takes a
 * model's base document and returns it with that one thing stated, as an application would state it, through the
 * document toolkit, `recipe`. `matrixjudge.ts` runs each probe, checks and builds the result and compares the build with
 * the base's, and `matrix-check.ts` prints what it found against the matrix.
 *
 * **Through the toolkit where it has a change, and the member itself where it has none.** A setup line asks whether the
 * SDK puts the thing on the remote when the configuration states it. Where the toolkit has a change for it, the probe
 * goes through that change, since that is how an application states it, and a refusal there, for one model or one
 * value, is the answer. **Where the toolkit has no change, or only a stub that refuses as not built whatever it is
 * given**, the probe states the member in the configuration directly, the way the test setups already hold it, and its
 * entry says so: the build then answers for the line, and the missing change is a line of the "editing" list, which the
 * check holds to the code apart, and never a refusal here. The letters and the colours are the two such probes, past
 * the stub `setLook`, `withLook`. Otherwise the document's members are only read, to choose a value the base does not
 * already hold: a device's definition, through `deviceDriving`, for its delays, power and inputs.
 *
 * **One thing per probe, and the preparation apart.** Some lines need something in place before the thing itself can be
 * stated: room for one more device, a sequence to run, a taught command to put somewhere. A probe then returns both
 * documents, `Prepared`: `before` with the preparation and `after` with the thing stated on top, and the judge compares
 * the build of `after` with the build of `before`, so the preparation is never what makes the two builds differ.
 *
 * **What a probe cannot find in a base** it says with `Unstated`, naming what was missing: a device with the inputs it
 * needs, an activity with two devices. That is a gap of the base, reported apart, and never a refusal of the code.
 *
 * **A line with no probe** is on `NO_PROBE` with the reason: a line about what the build does by default, or about
 * something kept on the remote, has nothing a document states for it. Forcing a probe there would make the check report
 * an answer to a question nobody can ask.
 *
 * Imported by `matrix-check.ts` and by `test/package/matrix-check.test.ts`, and never run itself.
 */
import {
  capabilitiesOf,
  deviceDriving,
  recipe,
  type ActivityRoleName,
  type DeviceDriving,
  type DeviceInput,
  type Recipe,
  type RecipeLearnedCode,
} from '../src/node.ts';

/**
 * Thrown by a probe whose base holds nothing it can state the line with: no device with inputs, no second activity.
 * The message names what was missing.
 */
export class Unstated extends Error {

  constructor(message: string) {
    super(message);
    this.name = 'Unstated';
  }

}

/**
 * A probe's result where the line needs something in place first: `before` is the base with that preparation, and
 * `after` is `before` with the line's one thing stated. The two builds compared are these two.
 */
export interface Prepared {
  readonly before: Recipe;
  readonly after: Recipe;
}

/**
 * A probe's result where it could state the line on more than one device or activity: `taken` is the first the toolkit
 * takes, and `others` yields the rest it takes, one at a time and only when asked. **The judge asks only when `taken`
 * builds the same bytes as before**: a setting can mean nothing on one device and something on another, an input
 * delay on a device whose input is reached by states of its own, or always sending an input to a device whose input
 * is sent every time anyway, so a line is called ignored only where the others build the same too.
 */
export interface Candidates {
  readonly taken: Recipe | Prepared;
  readonly others: () => Iterable<Recipe | Prepared>;
}

/**
 * One line's probe. `state` takes the model's base document and returns it with the line stated, or both documents
 * where a preparation comes first, or the candidates where it could be stated more than one way. `help` asks for
 * builds with every activity's Help, on the models whose family builds it, for a line whose effect lives there; every
 * other probe compares builds without it, which takes a fifth of the time on those models and leaves nothing a probe
 * states unbuilt.
 */
export interface Probe {
  readonly state: (base: Recipe) => Recipe | Prepared | Candidates;
  readonly help?: boolean;
}

// ---------------------------------------------------------------------------------------------------
// What a probe reads off a base
// ---------------------------------------------------------------------------------------------------

/** The commands a probe prefers to put somewhere, since most devices have one of them and none is a digit. */
const USUAL_COMMANDS = ['Mute', 'Info', 'Menu', 'Guide', 'Exit', 'Home', 'Back', 'Return', 'Play', 'Pause', 'Stop'];

/** The keys a probe prefers to change, in this order, so a run picks the same key on every model that has it. */
const USUAL_KEYS = ['Info', 'Guide', 'Menu', 'Exit', 'Red', 'Green', 'Play', 'Pause', 'Stop', 'Record'];

/** The activities of a document, refused as unstated where it has none. */
function activitiesOf(document: Recipe): recipe.ActivitySummary[] {

  const found = recipe.activities(document);

  if (found.length === 0) throw new Unstated('the base holds no activity');

  return found;

}

/** The first activity. */
function firstActivity(document: Recipe): recipe.ActivitySummary {
  return activitiesOf(document)[0]!;
}

/** The ids of the devices an activity uses, in its order. */
function devicesOf(activity: recipe.ActivitySummary): string[] {
  return activity.devices.map((one) => one.device);
}

/** The commands of a device that are not taken away, by name. */
function commandsOf(document: Recipe, device: string): string[] {

  return recipe
    .commands(document, device)
    .filter((one) => !one.removed)
    .map((one) => one.name);

}

/**
 * A command of `device` other than those in `avoid`: one of the usual ones where the device has it, else the first that
 * is no digit, so a key or an entry given it shows a word.
 */
function commandOf(
  document: Recipe,
  device: string,
  avoid: readonly string[] = [],
): string {

  const all = commandsOf(document, device).filter((name) => !avoid.includes(name));
  const usual = USUAL_COMMANDS.find((name) => all.includes(name));
  const word = all.find((name) => !/^[0-9]+$/.test(name));
  const chosen = usual ?? word ?? all[0];

  if (chosen === undefined) throw new Unstated(`device ${device} has no command to choose`);

  return chosen;

}

/** A device's definition read as the catalogue's statement of how to drive it. */
function drivingOf(document: Recipe, device: string): DeviceDriving {

  const record = document.devices.find((one) => one.id === device)?.definition?.record;

  if (record === undefined) throw new Unstated(`device ${device} carries no definition to read`);

  return deviceDriving(record);

}

/** A device's timing as it is sent: the definition's, with the person's own members over it. */
function timingOf(document: Recipe, device: string): Readonly<Record<string, number | boolean | undefined>> {

  const own = document.devices.find((one) => one.id === device)?.timing ?? {};

  return {
    ...drivingOf(document, device).timing,
    ...own,
  };

}

/**
 * The first device of the first activity that also has a definition to read: the device a probe of a device's own
 * settings changes, so the change reaches an activity's start as well as the device's own keys.
 */
function activityDevice(document: Recipe): string {

  const used = devicesOf(firstActivity(document));
  const device = used.find((id) => document.devices.some((one) => one.id === id && one.definition !== undefined));

  if (device === undefined) throw new Unstated('the first activity uses no device with a definition');

  return device;

}

/** The device of an activity holding `role`, and the activity, or undefined where none does. */
function deviceWithRole(document: Recipe, role: ActivityRoleName): { activity: string; device: string } | undefined {

  for (const activity of activitiesOf(document)) {
    const used = activity.devices.find((one) => one.roles.includes(role));
    if (used !== undefined) return { activity: activity.id, device: used.device };
  }

  return undefined;

}

/** The device that changes channels, the first activity's where none is said to. */
function channelDevice(document: Recipe): string {
  return deviceWithRole(document, 'ChannelChanging')?.device ?? activityDevice(document);
}

/**
 * The devices the activities use, each once, the first activity's first, that carry a definition to read: the devices a
 * probe of a device's own settings tries in turn, so the change reaches an activity's start as well as the device's
 * own keys.
 */
function devicesInUse(document: Recipe): string[] {

  const found: string[] = [];

  for (const activity of activitiesOf(document)) {
    for (const id of devicesOf(activity)) {
      if (found.includes(id)) continue;
      if (document.devices.some((one) => one.id === id && one.definition !== undefined)) found.push(id);
    }
  }

  if (found.length === 0) throw new Unstated('no activity uses a device with a definition');

  return found;

}

/**
 * The devices of `onInputs`, each once and in their order: the candidates for a setting of the device's own, where a
 * device listed once per activity would spend the judge's tries on one device.
 */
function eachOnce(onInputs: readonly OnAnInput[]): OnAnInput[] {
  return onInputs.filter((one, at) => onInputs.findIndex((other) => other.device === one.device) === at);
}

/** One device an activity sets to an input, with the input and the device's other inputs. */
interface OnAnInput {
  readonly activity: string;
  readonly device: string;
  readonly input: string;
  readonly others: readonly string[];
}

/**
 * Every device an activity sets to an input it could be set otherwise, the ones a probe of inputs tries in turn. **The
 * plain case first**: a device whose inputs each send a command rather than set states of its own, which reach an
 * input in two layers, and among those first one whose list of inputs names only commands it has, since a list stated
 * again is held to the device's commands. The others follow, so a base holding only those is still probed.
 */
function devicesOnInputs(document: Recipe): OnAnInput[] {

  const ranked: { one: OnAnInput; rank: number }[] = [];

  for (const activity of activitiesOf(document)) {
    for (const used of activity.devices) {
      if (used.input === undefined) continue;
      const others = recipe.inputs(document, used.device).filter((name) => name !== used.input);
      if (others.length === 0) continue;
      const one = {
        activity: activity.id,
        device: used.device,
        input: used.input,
        others,
      };
      const driving = drivingOf(document, used.device);
      const known = new Set(commandsOf(document, used.device));
      const sound = (driving.inputs?.list ?? []).every((input) => (input.commands ?? [])
        .every((step) => !('command' in step) || known.has(step.command)));
      const stateless = (driving.states?.size ?? 0) === 0;
      ranked.push({ one, rank: (stateless ? 0 : 2) + (sound ? 0 : 1) });
    }
  }

  // A stable sort, so devices of one rank keep the activities' order.
  const found = ranked
    .sort((a, b) => a.rank - b.rank)
    .map((entry) => entry.one);

  if (found.length === 0) throw new Unstated('no activity sets a device with more than one input to an input');

  return found;

}

/**
 * A device's inputs as the catalogue lists them, with the person's own list over it where the document states one:
 * the list a probe states whole with one input changed, since a list is stated whole.
 */
function inputListOf(document: Recipe, device: string): DeviceInput[] {

  const own = document.devices.find((one) => one.id === device)?.inputs?.list;
  const list = own ?? drivingOf(document, device).inputs?.list;

  if (list === undefined) throw new Unstated(`device ${device} states no list of inputs`);

  return [...list];

}

/**
 * A key of `owner` whose short press sends a device's command, one of the usual keys where the owner has one: the key
 * a probe of a key gives another command, or nothing.
 */
function boundKey(document: Recipe, owner: recipe.Owner): { key: string; device: string; command: string } {

  const found: { key: string; device: string; command: string }[] = [];

  for (const answer of recipe.keys(document, owner)) {
    if (answer.surface === 'gesture') continue;
    const short = answer.presses.find((press) => press.press === undefined || press.press === 'short');
    const action = short?.action;
    if (action === undefined || !('device' in action)) continue;
    found.push({
      key: answer.key,
      device: action.device,
      command: action.command,
    });
  }

  const usual = USUAL_KEYS
    .map((name) => found.find((one) => one.key === name))
    .find((one) => one !== undefined);
  const chosen = usual ?? found[0];

  if (chosen !== undefined) return chosen;

  // No key of the owner's map sends anything, as on a model whose build makes no map of that owner's yet: one of the
  // model's keys with a command of the device, so the change itself answers for the model.
  const names = recipe.keyNames(document).map((one) => one.key);
  const key = USUAL_KEYS.find((name) => names.includes(name)) ?? names[0];
  const device = 'device' in owner ? owner.device : activityDevice(document);

  if (key === undefined) throw new Unstated('the model names no key');

  return { key, device, command: commandOf(document, device) };

}

/**
 * An owner's screen as the toolkit takes it back: each entry as the answer gives it, a label only where it is stated,
 * so stating the list again changes nothing but what a probe adds. An entry the remote acts on itself cannot be
 * stated, so a screen holding one is unstated.
 */
function screenOf(document: Recipe, owner: recipe.Owner): recipe.ScreenItem[] {

  return recipe.screen(document, owner).items.map((entry): recipe.ScreenItem => {

    if ('command' in entry) {
      return {
        device: entry.device,
        command: entry.command,
        ...(entry.label === undefined ? {} : { label: entry.label }),
        ...(entry.icon === undefined ? {} : { icon: entry.icon }),
        ...(entry.blank === undefined ? {} : { blank: entry.blank }),
        ...(entry.circle === undefined ? {} : { circle: entry.circle }),
      };
    }

    if ('subscreen' in entry) return { subscreen: entry.subscreen };

    if ('sequence' in entry) {
      if (entry.id === undefined) throw new Unstated(`the screen runs sequence ${entry.sequence}, which has no id`);
      return { sequence: entry.id };
    }

    throw new Unstated(`the screen holds ${entry.label}, which the remote acts on itself and a document cannot state`);

  });

}

/** The first activity's screen as stated, with the activity: the screen a probe of an activity's screen changes. */
function activityScreen(document: Recipe): { activity: string; items: recipe.ScreenItem[] } {

  const activity = firstActivity(document).id;

  return { activity, items: screenOf(document, { activity }) };

}

/** A command of `device` that is on no entry of `items`, so an entry for it is new. */
function commandOffScreen(
  document: Recipe,
  device: string,
  items: readonly recipe.ScreenItem[],
): string {

  const shown = items.flatMap((item) => ('command' in item && item.device === device ? [item.command] : []));

  return commandOf(document, device, shown);

}

/**
 * An activity's extra steps at its start or end as the toolkit takes them back, read off the document: a device and a
 * sequence by its id where the document names them by name.
 */
function stepsOf(
  document: Recipe,
  activity: string,
  when: 'start' | 'end',
): recipe.ActivityStep[] {

  const held = document.activities.find((one) => one.id === activity);
  const idOf = (name: string): string => document.devices.find((one) => one.name === name)?.id ?? name;
  const sequenceOf = (name: string): string => held?.sequences?.find((one) => one.name === name)?.id ?? name;

  return (held?.[when] ?? []).map((step): recipe.ActivityStep => {
    if ('pause' in step) return { pause: step.pause };
    if ('sequence' in step) return { sequence: sequenceOf(step.sequence) };
    if ('channel' in step) return { device: idOf(step.device), channel: step.channel };
    return { device: idOf(step.device), command: step.command };
  });

}

/** A sequence of `activity`: one it holds, or one added to it, and the document holding it. */
function withSequence(document: Recipe, activity: string): { document: Recipe; sequence: string } {

  const held = recipe.sequences(document).find((one) => one.activity === activity);

  if (held !== undefined) return { document, sequence: held.id };

  const device = devicesOf(activitiesOf(document).find((one) => one.id === activity)!)[0];

  if (device === undefined) throw new Unstated(`activity ${activity} uses no device`);

  const first = commandOf(document, device);
  const second = commandOf(document, device, [first]);
  const added = recipe.addSequence(document, activity, {
    name: 'Probe sequence',
    steps: [
      { device, command: first },
      { pause: 5 },
      { device, command: second },
    ],
  }).document;
  const id = recipe.sequences(added).find((one) => one.activity === activity && one.name === 'Probe sequence')?.id;

  if (id === undefined) throw new Unstated('the sequence added has no id');

  return { document: added, sequence: id };

}

/**
 * Whether a problem the check lists stops what a probe states: an error, which a build and a sync refuse on, or a note
 * that it is not built or not on this model. The judge asks the same of the check.
 */
export const stops = (problem: recipe.Problem): boolean => problem.severity === 'error'
  || problem.code === 'not-built'
  || problem.code === 'not-on-this-model';

/**
 * **The candidates the toolkit takes without a new problem**, made by `make`: where a refusal is about the one device or
 * activity a probe picked, a repeat count its codes' family cannot carry or a list naming a command its codeset lacks,
 * another candidate answers for the line, and only a refusal every candidate meets is the line's. The first taken is
 * found here and the rest only when the judge asks. Where none is taken, the first candidate is made again, so its
 * refusal, thrown or listed by the check, is what the judge reports.
 */
function firstTaken<T>(
  base: Recipe,
  candidates: readonly T[],
  make: (candidate: T) => Recipe | Prepared,
): Recipe | Prepared | Candidates {

  const known = new Set(recipe.check(base, { record: false }).filter(stops).map((one) => JSON.stringify(one)));

  // The candidate made, where the toolkit takes it and the check lists nothing new that stops it.
  const take = (candidate: T): Recipe | Prepared | undefined => {
    try {
      const made = make(candidate);
      const after = 'before' in made ? made.after : made;
      const raised = recipe
        .check(after, { record: false })
        .filter((one) => stops(one) && !known.has(JSON.stringify(one)));
      return raised.length === 0 ? made : undefined;
    } catch {
      // Refused for this candidate: the next is tried, and the first's refusal is made again below if none is taken.
      return undefined;
    }
  };

  for (const [index, candidate] of candidates.entries()) {

    const taken = take(candidate);

    if (taken === undefined) continue;

    const others = function* (): Generator<Recipe | Prepared> {
      for (const other of candidates.slice(index + 1)) {
        const made = take(other);
        if (made !== undefined) yield made;
      }
    };

    return { taken, others };

  }

  const first = candidates[0];

  if (first === undefined) throw new Unstated('there is nothing to try the line on');

  return make(first);

}

// ---------------------------------------------------------------------------------------------------
// Preparations
// ---------------------------------------------------------------------------------------------------

/** The name of the command a probe teaches. */
const TAUGHT = 'Probe taught';

/**
 * A code taught off a device's original remote, a header and four cells, `k` varying one cell so two taught codes
 * differ. The shape the toolkit's own tests teach with.
 */
function taughtCode(k: number): RecipeLearnedCode {

  return recipe.codeOfCapture({
    carrierHz: 38000,
    durations: [9000, 4500, 560, 560 + 40 * k, 560, 1690, 560],
    cutInAFlash: false,
  });

}

/** The document with a taught command added to `device` under `TAUGHT`. */
function withTaught(document: Recipe, device: string): Recipe {
  return recipe.setDeviceCommand(document, device, TAUGHT, { code: taughtCode(1) }).document;
}

/** Whether a change was refused as more than the model takes. */
function overLimit(error: unknown): boolean {
  return error instanceof recipe.ChangeRefused && error.reason === 'over-limit';
}

/** Whether a document's check lists no error. */
function clean(document: Recipe): boolean {

  return recipe
    .check(document, { record: false })
    .every((problem) => problem.severity !== 'error');

}

/**
 * `add` on the base, or, where the model holds no more, on the base with one item taken out first: the last one whose
 * removal leaves the check clean, so the probe adds to a document a person could have. `items` lists what may go, the
 * last tried first; `what` names it for the removal. The removal is the preparation, `before`, so it is never what
 * makes the builds differ.
 */
function withRoom(
  base: Recipe,
  items: readonly recipe.Removable[],
  add: (document: Recipe) => Recipe,
): Prepared {

  try {
    return { before: base, after: add(base) };
  } catch (error) {
    if (!overLimit(error)) throw error;
  }

  for (const item of [...items].reverse()) {
    const before = recipe.remove(base, item).document;
    if (clean(before)) return { before, after: add(before) };
  }

  throw new Unstated('no device or activity can be taken out to make room with the check clean');

}

/** Room for one more device. */
function roomForADevice(base: Recipe, add: (document: Recipe) => Recipe): Prepared {

  const devices = recipe.devices(base).map((one): recipe.Removable => ({ device: one.id }));

  return withRoom(base, devices, add);

}

/** Room for one more activity. */
function roomForAnActivity(base: Recipe, add: (document: Recipe) => Recipe): Prepared {

  const activities = recipe.activities(base).map((one): recipe.Removable => ({ activity: one.id }));

  return withRoom(base, activities, add);

}

// ---------------------------------------------------------------------------------------------------
// Probes of the same shape
// ---------------------------------------------------------------------------------------------------

/**
 * A setting of the remote set to a value the base does not hold: the first of `names` the model's settings list, and
 * where they list none of them, or the model lists no settings, the first name, so the toolkit answers for the model.
 */
function settingProbe(
  names: readonly string[],
  next: (now: boolean | number | string | undefined) => boolean | number | string,
): Probe {

  return {
    state(base) {

      let answers: recipe.RemoteSettingAnswer[] = [];
      try {
        answers = recipe.settings(base);
      } catch {
        // A model whose family states no settings answers not built; the change below then answers for it.
      }
      const name = names.find((one) => answers.some((answer) => answer.name === one)) ?? names[0]!;
      const answer = answers.find((one) => one.name === name);

      return recipe.setSetting(base, name, next(answer?.value ?? answer?.default)).document;

    },
  };

}

/** On where it was off, and off where it was on. */
const flipped = (now: boolean | number | string | undefined): boolean => now !== true;

/** A number the base does not hold, `by` more than it holds, or `from` where it holds none. */
function moreThan(by: number, from: number): (now: boolean | number | string | undefined) => number {
  return (now) => (typeof now === 'number' ? now + by : from);
}

/** A percentage the base does not hold: 50, or 60 where it holds 50. */
const otherPercent = (now: boolean | number | string | undefined): number => (now === 50 ? 60 : 50);

/** One member of a device's timing, `by` milliseconds or counts more than it is sent with now. */
function timingProbe(member: string, by: number): Probe {

  return {
    state(base) {

      return firstTaken(base, devicesInUse(base), (device) => {

        const now = timingOf(base, device)[member];
        const value = (typeof now === 'number' ? now : 0) + by;

        return recipe.setDevice(base, device, { timing: { [member]: value } }).document;

      });

    },
  };

}

/**
 * How one command is sent, member by member: the command a key of a device sends in device mode, so the tuning lands on
 * a key a person presses.
 */
function sendingProbe(sending: NonNullable<recipe.CommandChange['sending']>): Probe {

  return {
    state(base) {

      return firstTaken(base, devicesInUse(base), (device) => {

        const key = boundKey(base, { device });

        return recipe.setDeviceCommand(base, key.device, key.command, { sending }).document;

      });

    },
  };

}

/** A device's power, with `power` stated over it. */
function powerProbe(
  power: (driving: DeviceDriving, device: string, document: Recipe) => NonNullable<recipe.DeviceChanges['power']>,
): Probe {

  return {
    state(base) {

      return firstTaken(base, devicesInUse(base), (device) => recipe.setDevice(base, device, {
        power: power(drivingOf(base, device), device, base),
      }).document);

    },
  };

}

/** The command that switches a device on: its own power on, else its toggle, else a usual one. */
function powerCommand(driving: DeviceDriving, document: Recipe, device: string): string {

  const steps = [...(driving.power?.on ?? []), ...(driving.power?.toggle ?? [])];
  const sent = steps.find((step) => step.kind === 'send' || step.kind === 'hold');

  return sent !== undefined && 'command' in sent ? sent.command : commandOf(document, device);

}

/** A key of the first activity that sends a device's command now, given `action` on its short press. */
function activityKeyProbe(
  action: (document: Recipe, activity: string, now: { device: string; command: string }) => recipe.KeyAction,
): Probe {

  return {
    state(base) {

      const activity = firstActivity(base).id;
      const key = boundKey(base, { activity });

      return recipe.setKey(base, { owner: { activity }, key: key.key }, action(base, activity, key)).document;

    },
  };

}

// ---------------------------------------------------------------------------------------------------
// The probes
// ---------------------------------------------------------------------------------------------------

/** Another lettering weight than `held`: Bold, or Regular where it is Bold already. */
function otherWeight(held: string): string {
  return held === 'Bold' ? 'Regular' : 'Bold';
}

/**
 * The base with one member of its look, `choices`, given another value, **stated directly and not through the
 * toolkit**, whose change of the look, `setLook`, is a stub that refuses as not built whatever it is given. The member
 * is the first of `members` the base's look states, the way the test setups hold it, and its function makes the new
 * value from the one held. Unstated where the base's look states none of them, which is every model whose test setup
 * holds no look, the Harmony 300, 350 and Touch: the configuration has no member of the look there to state.
 */
function withLook(base: Recipe, members: Readonly<Record<string, (held: unknown) => unknown>>): Recipe {

  const look = base.choices ?? {};
  const member = Object.keys(members).find((name) => Object.hasOwn(look, name));

  if (member === undefined) throw new Unstated(`the base's look states none of ${Object.keys(members).join(', ')}`);

  const choices = {
    ...look,
    [member]: members[member]!(look[member]),
  };

  return { ...base, choices };

}

/**
 * The probe per line, by the matrix line's id. What each states is read off the line's explanation and notes; the
 * comment on each says what it states where its code does not say it plainly.
 */
export const PROBES: Readonly<Record<string, Probe>> = {

  // A device added: the base's last device as a search would hand it over, added again under a name of its own, which
  // puts it on the first free device key where the model has them.
  'configured-devices-end-up-on-the-remote-and-their-buttons-work': {
    state(base) {

      const source = base.devices.at(-1);

      if (source?.definition === undefined) throw new Unstated('the base\'s last device carries no definition');

      const device: recipe.NewDevice = {
        name: 'Probe Device',
        device: {
          source: source.definition.source ?? 'archive',
          entry: source.device,
          definition: source.definition,
          protocols: base.protocols ?? [],
        },
      };

      return roomForADevice(base, (document) => recipe.addDevice(document, device).document);

    },
  },

  // A device made of taught commands alone, as the client describes one: a television with two inputs.
  'a-device-made-from-commands-taught-off-its-original-remote-works': {
    state(base) {

      const device = recipe.learnedDevice({
        name: 'Probe Taught TV',
        manufacturer: 'Acme',
        model: 'X1',
        type: 1,
        power: 'toggle',
        inputs: { way: 'discrete', names: ['HDMI1', 'HDMI2'] },
        commands: {
          PowerToggle: taughtCode(0),
          InputHDMI1: taughtCode(1),
          InputHDMI2: taughtCode(2),
          Mute: taughtCode(3),
        },
      });

      return roomForADevice(base, (document) => recipe.addDevice(document, device).document);

    },
  },

  // A taught command on a key of its device's own map; the command taught first is the preparation.
  'a-taught-command-works-on-a-button': {
    state(base) {

      return firstTaken(base, devicesInUse(base), (device) => {

        const before = withTaught(base, device);
        const key = boundKey(before, { device });
        const after = recipe.setKey(before, { owner: { device }, key: key.key }, { device, command: TAUGHT }).document;

        return { before, after };

      });

    },
  },

  // A taught command as a new entry of the first activity's screen.
  'a-taught-command-works-on-a-screen-button': {
    state(base) {

      const device = activityDevice(base);
      const before = withTaught(base, device);
      const screen = activityScreen(before);
      const after = recipe.setScreen(before, { activity: screen.activity }, [
        ...screen.items,
        { device, command: TAUGHT },
      ]).document;

      return { before, after };

    },
  },

  // The input an activity sets a device to, reached by a taught command in the device's list of inputs.
  'a-taught-command-works-as-an-input-switch': {
    state(base) {

      return firstTaken(base, eachOnce(devicesOnInputs(base)), (chosen) => {

        const before = withTaught(base, chosen.device);
        const list = inputListOf(before, chosen.device).map((input): DeviceInput => (input.name === chosen.input
          ? { ...input, commands: [{ kind: 'send', command: TAUGHT }] }
          : input));
        const after = recipe.setDevice(before, chosen.device, { inputs: { list } }).document;

        return { before, after };

      });

    },
  },

  // A command a key sends given a taught code of its own.
  'a-command-given-another-code-sends-that-code': {
    state(base) {

      return firstTaken(base, devicesInUse(base), (device) => {

        const key = boundKey(base, { device });

        return recipe.setDeviceCommand(base, key.device, key.command, { code: taughtCode(5) }).document;

      });

    },
  },

  // A command a key sends taken away from its device.
  'a-command-taken-away-is-gone-from-the-remote': {
    state(base) {

      return firstTaken(base, devicesInUse(base), (device) => {

        const key = boundKey(base, { device });

        return recipe.setDeviceCommand(base, key.device, key.command, 'removed').document;

      });

    },
  },

  // A device switched the other way: one power command where it had two, two where it had one.
  'a-device-switched-with-one-power-button-or-with-separate-on-and-off-bu': powerProbe((driving, device, document) => {

    const command = powerCommand(driving, document, device);
    const send = [{ kind: 'send' as const, command }];

    return driving.power?.type === 'toggle'
      ? { type: 'discrete', on: send, off: send }
      : { type: 'toggle', toggle: send };

  }),

  'a-device-set-to-need-no-switching-is-left-alone': powerProbe((driving) => {

    if (driving.power?.type === 'none') throw new Unstated('the device already needs no switching');

    return { type: 'none' };

  }),

  'a-device-set-as-always-on-is-never-switched-off': powerProbe(() => ({ alwaysOn: true })),

  // A device of the first activity that is not kept on, kept on.
  'a-device-kept-on-between-activities-stays-on-when-switching': {
    state(base) {

      const kept = new Set(base.devices.filter((one) => one.poweredOnBetweenActivities === true).map((one) => one.id));
      const devices = devicesInUse(base).filter((id) => !kept.has(id));

      if (devices.length === 0) throw new Unstated('every device an activity uses is kept on already');

      return firstTaken(base, devices, (device) => recipe.setDevice(base, device, {
        keptOnBetweenActivities: true,
      }).document);

    },
  },

  // One more command after the device's own power on steps.
  'extra-commands-to-power-a-device-up-are-sent': powerProbe((driving, device, document) => {

    const own = driving.power?.on ?? driving.power?.toggle ?? [];
    const extra = commandOf(document, device, [powerCommand(driving, document, device)]);

    return { on: [...own, { kind: 'send', command: extra }] };

  }),

  // The power command held for two seconds.
  'a-power-command-that-must-be-held-is-held-long-enough': powerProbe((driving, device, document) => {

    const held = [{ kind: 'send' as const, command: powerCommand(driving, document, device), holdMs: 2000 }];

    return driving.power?.type === 'toggle' ? { toggle: held } : { on: held };

  }),

  // An activity's device set to another of its inputs.
  'each-activity-puts-a-device-on-its-configured-input': {
    state(base) {

      return firstTaken(base, devicesOnInputs(base), (chosen) => {

        const activity = activitiesOf(base).find((one) => one.id === chosen.activity)!;
        const input = chosen.others[0]!;
        const devices = activity.devices.map((used) => (used.device === chosen.device ? { ...used, input } : used));

        return recipe.setActivity(base, chosen.activity, { devices }).document;

      });

    },
  },

  // An activity's device left on whatever input it is on.
  'a-device-an-activity-leaves-on-its-input-is-not-switched': {
    state(base) {

      return firstTaken(base, devicesOnInputs(base), (chosen) => {

        const activity = activitiesOf(base).find((one) => one.id === chosen.activity)!;
        const devices = activity.devices.map((used): recipe.ActivityDeviceChoice => (used.device === chosen.device
          ? { device: used.device, roles: used.roles }
          : used));

        return recipe.setActivity(base, chosen.activity, { devices }).document;

      });

    },
  },

  // The device's own list of inputs, the input an activity sets reached by another input's steps.
  'a-device-s-own-list-of-inputs-as-configured-works': {
    state(base) {

      return firstTaken(base, eachOnce(devicesOnInputs(base)), (chosen) => {

        const list = inputListOf(base, chosen.device);
        const own = JSON.stringify(list.find((one) => one.name === chosen.input)?.commands);
        const other = list.find((input) => input.name !== chosen.input && input.commands !== undefined
          && JSON.stringify(input.commands) !== own);
        const commands = other?.commands;

        if (commands === undefined) throw new Unstated('the device has no other input reached by steps of its own');

        const changed = list.map((input) => (input.name === chosen.input ? { ...input, commands } : input));

        return recipe.setDevice(base, chosen.device, { inputs: { list: changed } }).document;

      });

    },
  },

  // A device whose inputs are reached by stepping: its list without steps, and one command that moves to the next.
  'a-device-that-steps-through-its-inputs-ends-on-the-right-one': {
    state(base) {

      return firstTaken(base, eachOnce(devicesOnInputs(base)), (chosen) => {

        const list = inputListOf(base, chosen.device).map((input): DeviceInput => ({ name: input.name }));
        const next = commandOf(base, chosen.device);

        return recipe.setDevice(base, chosen.device, {
          inputs: {
            list,
            next: [{ kind: 'send', command: next }],
          },
        }).document;

      });

    },
  },

  // A device whose inputs are reached through its own menu in the shape Logitech's compiles hold for one: each input
  // opens the menu, waits three tenths, holds a key for two seconds, steps down once more for each input before it
  // and chooses.
  'a-device-that-picks-its-input-from-an-on-screen-menu-ends-on-the-right': {
    state(base) {

      return firstTaken(base, eachOnce(devicesOnInputs(base)), (chosen) => {

        const open = commandOf(base, chosen.device);
        const held = commandOf(base, chosen.device, [open]);
        const down = commandOf(base, chosen.device, [open, held]);
        const choose = commandOf(base, chosen.device, [open, held, down]);

        const list = inputListOf(base, chosen.device).map((input, k): DeviceInput => ({
          name: input.name,
          commands: [
            { kind: 'send', command: open },
            { kind: 'wait', ms: 300 },
            { kind: 'send', command: held, holdMs: 2000 },
            ...Array.from({ length: k + 1 }, () => ({ kind: 'send' as const, command: down })),
            { kind: 'send', command: choose },
          ],
        }));

        // The steps through the list go: each input is reached by its own commands, as on the compiles.
        return recipe.setDevice(base, chosen.device, {
          inputs: {
            list,
            next: [],
          },
        }).document;

      });

    },
  },

  'a-device-s-input-is-sent-every-time-an-activity-starts-when-set-so': {
    state(base) {

      return firstTaken(base, eachOnce(devicesOnInputs(base)), (chosen) => recipe.setDevice(base, chosen.device, {
        alwaysSendInput: true,
      }).document);

    },
  },

  'switch-on-delays-work': timingProbe('powerOnDelay', 300),

  'input-delays-work': {
    state(base) {

      // A device an activity switches to an input, where the wait after an input belongs.
      const once = eachOnce(devicesOnInputs(base)).map((one) => one.device);

      return firstTaken(base, once, (device) => {

        const now = timingOf(base, device).inputDelay;
        const value = (typeof now === 'number' ? now : 0) + 300;

        return recipe.setDevice(base, device, { timing: { inputDelay: value } }).document;

      });

    },
  },

  'delays-between-commands-work': timingProbe('interKeyDelay', 300),

  'delays-between-devices-work': timingProbe('interDeviceDelay', 300),

  'a-device-s-commands-repeat-as-many-times-as-configured': timingProbe('pressMinRepeats', 2),

  'a-command-is-sent-as-many-times-per-press-as-configured': sendingProbe({ copies: 3 }),

  'a-command-is-held-for-as-long-as-configured': sendingProbe({ holdMs: 2000 }),

  'a-held-button-waits-as-configured-before-it-repeats': sendingProbe({ heldDelayMs: 900 }),

  'a-held-button-repeats-as-fast-as-configured': sendingProbe({ heldPaceMs: 300 }),

  'a-silence-before-a-command-works': sendingProbe({ leadInMs: 120 }),

  // The channel changing device's channel numbers sent with three digits each, or four where it sends three. A channel
  // a build sends is needed for the tuning to show anywhere, so the preparation states one where the toolkit takes
  // one: a channel at the first activity's start, or else a favourite channel; where it takes neither, the base as it
  // is.
  'channel-numbers-are-tuned-as-configured': {
    state(base) {

      const device = channelDevice(base);
      const activity = activitiesOf(base).find((one) => devicesOf(one).includes(device))?.id;
      const tries: ((document: Recipe) => Recipe)[] = [
        (document) => recipe.setActivity(document, activity!, {
          start: [
            ...stepsOf(document, activity!, 'start'),
            { device, channel: '12' },
          ],
        }).document,
        (document) => recipe.setFavourites(document, device, [{ channel: '12' }]).document,
      ];
      let before = base;
      for (const one of activity === undefined ? tries.slice(1) : tries) {
        try {
          const tried = one(base);
          if (clean(tried)) {
            before = tried;
            break;
          }
        } catch {
          // Not taken on this model: the next way, or the base.
        }
      }

      const own = base.devices.find((one) => one.id === device)?.channelTuning?.fixedDigits;
      const now = own ?? drivingOf(base, device).channelTuning?.fixedDigits;
      const after = recipe.setDevice(before, device, { channelTuning: { fixedDigits: now === 3 ? 4 : 3 } }).document;

      return { before, after };

    },
  },

  // An activity added, using the first device of the base on its first input.
  'configured-activities-end-up-on-the-remote-and-work': {
    state(base) {

      const device = recipe.devices(base)[0];

      if (device === undefined) throw new Unstated('the base holds no device');

      const input = recipe.inputs(base, device.id)[0];

      return roomForAnActivity(base, (document) => recipe.addActivity(document, {
        name: 'Probe Activity',
        type: 'Custom',
        devices: [{
          device: device.id,
          ...(input === undefined ? {} : { input }),
          roles: ['Display'],
        }],
      }).document);

    },
  },

  // A device the first activity does not use, added to it with no role, on its first input.
  'a-device-that-only-passes-the-signal-through-is-switched-on-with-its-a': {
    state(base) {

      const activity = firstActivity(base);
      const used = new Set(devicesOf(activity));
      const device = recipe.devices(base).find((one) => !used.has(one.id));

      if (device === undefined) throw new Unstated('the first activity uses every device');

      const input = recipe.inputs(base, device.id)[0];

      return recipe.setActivity(base, activity.id, {
        devices: [
          ...activity.devices,
          {
            device: device.id,
            ...(input === undefined ? {} : { input }),
            roles: [],
          },
        ],
      }).document;

    },
  },

  // An activity's channels, or else its volume, given to another of its devices. Channels first, since on a remote
  // whose activity has no map of its own the channel changing device is whose map the activity ends in.
  'an-activity-s-buttons-follow-its-devices-roles': {
    state(base) {

      // An activity whose keys are its own choices first, last: a role moved can leave such a choice nothing to send.
      const own = new Set(base.activities.filter((one) => one.keys !== undefined).map((one) => one.id));
      const activities = [
        ...activitiesOf(base).filter((one) => !own.has(one.id)),
        ...activitiesOf(base).filter((one) => own.has(one.id)),
      ];
      for (const activity of activities) {
        for (const role of ['ChannelChanging', 'Volume'] as const) {
          const holder = activity.devices.find((used) => used.roles.includes(role));
          const other = activity.devices.find((used) => !used.roles.includes(role));
          if (holder === undefined || other === undefined) continue;
          const devices = activity.devices.map((used) => {
            if (used === holder) return { ...used, roles: used.roles.filter((one) => one !== role) };
            if (used === other) return { ...used, roles: [...used.roles, role] };
            return used;
          });
          return recipe.setActivity(base, activity.id, { devices }).document;
        }
      }

      throw new Unstated('no activity has a device with the channel or volume role beside one without');

    },
  },

  // A command at the end of the first activity's start, and one at the end of its end.
  'extra-commands-at-an-activity-s-start-and-end-are-sent': {
    state(base) {

      const activity = firstActivity(base).id;
      const device = activityDevice(base);
      const command = commandOf(base, device);

      return recipe.setActivity(base, activity, {
        start: [...stepsOf(base, activity, 'start'), { device, command }],
        end: [...stepsOf(base, activity, 'end'), { device, command }],
      }).document;

    },
  },

  // A pause between two extra commands at the first activity's start; the two commands are the preparation.
  'pauses-at-an-activity-s-start-and-end-are-kept': {
    state(base) {

      const activity = firstActivity(base).id;
      const device = activityDevice(base);
      const first = commandOf(base, device);
      const second = commandOf(base, device, [first]);
      const held = stepsOf(base, activity, 'start');
      const before = recipe.setActivity(base, activity, {
        start: [
          ...held,
          { device, command: first },
          { device, command: second },
        ],
      }).document;
      const after = recipe.setActivity(before, activity, {
        start: [
          ...held,
          { device, command: first },
          { pause: 30 },
          { device, command: second },
        ],
      }).document;

      return { before, after };

    },
  },

  // One of the first activity's sequences run at its start; the sequence, where one is added, is the preparation.
  'a-sequence-run-at-an-activity-s-start-or-end-works': {
    state(base) {

      const activity = firstActivity(base).id;
      const prepared = withSequence(base, activity);
      const after = recipe.setActivity(prepared.document, activity, {
        start: [
          ...stepsOf(prepared.document, activity, 'start'),
          { sequence: prepared.sequence },
        ],
      }).document;

      return { before: prepared.document, after };

    },
  },

  'a-channel-tuned-at-an-activity-s-start-is-tuned': {
    state(base) {

      const device = channelDevice(base);
      const activity = activitiesOf(base).find((one) => devicesOf(one).includes(device));

      if (activity === undefined) throw new Unstated('no activity uses the channel changing device');

      return recipe.setActivity(base, activity.id, {
        start: [
          ...stepsOf(base, activity.id, 'start'),
          { device, channel: '12' },
        ],
      }).document;

    },
  },

  // An activity's row, a device's row and the first command entry of the activity's screen, each in a colour of its
  // own, stated directly in the document: the toolkit's changes take no button colour yet.
  'each-activity-and-device-row-shows-a-background-colour-of-its-own': {
    state(base) {

      const first = firstActivity(base);
      const device = devicesOf(first)[0];

      const activities = base.activities.map((one) => (one.id !== first.id ? one : {
        ...one,
        colour: '#7a2e8a',
        ...(one.screen === undefined ? {} : {
          screen: one.screen.map((item, k) => (k === 0 && 'device' in item ? { ...item, colour: '#d9a400' } : item)),
        }),
      }));

      const devices = base.devices.map((one) => (one.id !== device ? one : { ...one, colour: '#a0522d' }));

      return { ...base, activities, devices };

    },
  },

  // The first activity's devices switched in the reverse of their order.
  'devices-switch-on-and-off-in-the-configured-order': {
    state(base) {

      const activity = activitiesOf(base).find((one) => one.devices.length > 1);

      if (activity === undefined) throw new Unstated('no activity uses two devices');

      return recipe.setActivity(base, activity.id, { powerOrder: devicesOf(activity).reverse() }).document;

    },
  },

  // The first activity opening on a screen other than the one it opens on now: the first word a model's build takes,
  // tried in an order that puts first a word that changes the bytes, "Devices" on the Harmony One, since its default
  // "Commands" builds the same bytes as stating nothing. A model that takes none answers with its first refusal.
  'an-activity-opens-on-the-configured-screen': {
    state(base) {

      const activity = firstActivity(base).id;
      const now = base.activities.find((one) => one.id === activity)?.opensOn;
      const words = ['Devices', 'Commands', 'Gesturepad', 'Favorites'].filter((one) => one !== now);

      return firstTaken(base, words, (screen) => recipe.setActivity(base, activity, { opensOn: screen }).document);

    },
  },

  'an-activity-shows-its-icon': {
    state(base) {
      return recipe.setActivity(base, firstActivity(base).id, { icon: 'rocket-launch' }).document;
    },
  },

  // The first activity moved one place down the menu.
  'the-activity-menu-is-in-the-configured-order': {
    state(base) {
      return recipe.move(base, { activity: firstActivity(base).id }, 1).document;
    },
  },

  // An activity's last device moved to the front of its list.
  'an-activity-s-device-list-is-in-the-configured-order': {
    state(base) {

      const activity = activitiesOf(base).find((one) => one.devices.length > 1);

      if (activity === undefined) throw new Unstated('no activity uses two devices');

      return recipe.move(base, { activity: activity.id, device: devicesOf(activity).at(-1)! }, 0).document;

    },
  },

  // An activity that starts from no activity key now, put on the first one.
  'the-activity-buttons-start-the-configured-activities': {
    state(base) {

      const held = new Set(base.activities.flatMap((one) => (one.activityKey === undefined ? [] : [one.id])));
      const custom = activitiesOf(base).find((one) => one.type === 'Custom' && !held.has(one.id)) ?? activitiesOf(base).at(-1)!;

      return recipe.setActivity(base, custom.id, { activityKey: 0 }).document;

    },
  },

  'a-button-in-an-activity-sends-another-configured-command': activityKeyProbe((document, activity, now) => {

    const device = devicesOf(activitiesOf(document).find((one) => one.id === activity)!)
      .find((id) => id !== now.device) ?? now.device;

    return { device, command: commandOf(document, device, device === now.device ? [now.command] : []) };

  }),

  'a-button-in-an-activity-set-to-do-nothing-does-nothing': activityKeyProbe(() => ({ nothing: true })),

  // A key of the first activity running one of its sequences; the sequence, where one is added, is the preparation.
  'a-button-in-an-activity-runs-a-sequence': {
    state(base) {

      const activity = firstActivity(base).id;
      const prepared = withSequence(base, activity);
      const key = boundKey(prepared.document, { activity });
      const after = recipe.setKey(prepared.document, { owner: { activity }, key: key.key }, { sequence: prepared.sequence }).document;

      return { before: prepared.document, after };

    },
  },

  // A key of a device's own map sending another device's command.
  'a-button-in-device-mode-sends-another-device-s-command': {
    state(base) {

      return firstTaken(base, devicesInUse(base), (device) => {

        const other = recipe.devices(base).find((one) => one.id !== device);

        if (other === undefined) throw new Unstated('the base holds one device');

        const key = boundKey(base, { device });

        return recipe.setKey(base, { owner: { device }, key: key.key }, { device: other.id, command: commandOf(base, other.id) }).document;

      });

    },
  },

  'a-button-in-device-mode-set-to-do-nothing-does-nothing': {
    state(base) {

      return firstTaken(base, devicesInUse(base), (device) => {

        const key = boundKey(base, { device });

        return recipe.setKey(base, { owner: { device }, key: key.key }, { nothing: true }).document;

      });

    },
  },

  // A key of the first activity given a second command on its held press.
  'a-held-button-sends-its-second-command': {
    state(base) {

      const activity = firstActivity(base).id;
      const key = boundKey(base, { activity });
      const command = commandOf(base, key.device, [key.command]);

      return recipe.setKey(base, { owner: { activity }, key: key.key, press: 'held' }, { device: key.device, command }).document;

    },
  },

  // Two devices on device keys swapping places: the first on a short press goes to the first long press of another
  // key, and that device to the first one's short press.
  'the-device-buttons-put-a-device-in-charge-short-and-long-press': {
    state(base) {

      const held = base.devices.filter((one) => one.key !== undefined && one.id !== undefined);
      const short = held.find((one) => (one.key!.press ?? 'short') === 'short');
      const long = held.find((one) => one.key!.press === 'long' && one.key!.place !== short?.key!.place);
      const any = recipe.devices(base)[0];

      if (short === undefined || long === undefined) {
        // No device is on a device key, which is every model without them: the toolkit answers for the model.
        if (any === undefined) throw new Unstated('the base holds no device');
        return recipe.setDevice(base, any.id, { deviceKey: { place: 0, press: 'long' } }).document;
      }

      const moved = recipe.setDevice(base, short.id!, { deviceKey: long.key! }).document;

      return recipe.setDevice(moved, long.id!, { deviceKey: short.key! }).document;

    },
  },

  // A swipe on the first activity sending a command of its device.
  'touch-gestures-send-their-commands': {
    state(base) {

      const activity = firstActivity(base).id;
      const device = activityDevice(base);

      return recipe.setKey(base, { owner: { activity }, key: 'SwipeLeft' }, { device, command: commandOf(base, device) }).document;

    },
  },

  // A new entry at the front of the first activity's screen, so the entries are in another order too.
  'commands-on-an-activity-s-screen-work-in-order': {
    state(base) {

      const screen = activityScreen(base);
      const device = activityDevice(base);
      const command = commandOffScreen(base, device, screen.items);

      return recipe.setScreen(base, { activity: screen.activity }, [{ device, command }, ...screen.items]).document;

    },
  },

  // A new entry of the first activity's screen, with a label of its own; the entry without it is the preparation.
  'a-label-of-the-person-s-own-shows-on-an-activity-s-screen': {
    state(base) {

      const screen = activityScreen(base);
      const device = activityDevice(base);
      const command = commandOffScreen(base, device, screen.items);
      const before = recipe.setScreen(base, { activity: screen.activity }, [...screen.items, { device, command }]).document;
      const after = recipe.setScreen(before, { activity: screen.activity }, [
        ...screen.items,
        { device, command, label: 'Probe label' },
      ]).document;

      return { before, after };

    },
  },

  // Twenty more entries on the first activity's screen than it holds, more than a page of any model.
  'an-activity-s-screen-with-more-entries-than-fit-pages-correctly': {
    state(base) {

      const screen = activityScreen(base);
      const device = activityDevice(base);
      const shown = new Set(screen.items.flatMap((item) => ('command' in item && item.device === device ? [item.command] : [])));
      const more = commandsOf(base, device)
        .filter((name) => !shown.has(name) && !/^[0-9]+$/.test(name))
        .slice(0, 20)
        .map((command): recipe.ScreenItem => ({ device, command }));

      if (more.length < 12) throw new Unstated('the device has too few commands to fill more than a page');

      return recipe.setScreen(base, { activity: screen.activity }, [...screen.items, ...more]).document;

    },
  },

  // A new entry of the first activity's screen showing an icon; the entry without it is the preparation.
  'an-icon-or-a-colour-circle-on-a-screen-entry-shows': {
    state(base) {

      const screen = activityScreen(base);
      const device = activityDevice(base);
      const command = commandOffScreen(base, device, screen.items);
      const before = recipe.setScreen(base, { activity: screen.activity }, [...screen.items, { device, command }]).document;
      const after = recipe.setScreen(before, { activity: screen.activity }, [
        ...screen.items,
        { device, command, icon: 'star' },
      ]).document;

      return { before, after };

    },
  },

  // A device's own screen stated as two of its commands.
  'commands-on-a-device-s-screen-pages-work': {
    state(base) {

      const device = activityDevice(base);
      const first = commandOf(base, device);
      const second = commandOf(base, device, [first]);

      return recipe.setScreen(base, { device }, [
        { device, command: first },
        { device, command: second },
      ]).document;

    },
  },

  // A subscreen of the first activity's screen holding one command; the screen stated as it is, which a subscreen
  // needs, is the preparation.
  'a-screen-button-opens-a-page-of-the-person-s-own-commands-with-a-way-b': {
    state(base) {

      const screen = activityScreen(base);
      const owner = { activity: screen.activity };
      const device = activityDevice(base);
      const before = recipe.setScreen(base, owner, screen.items).document;
      const after = recipe.addSubscreen(before, owner, {
        name: 'Probe page',
        screen: [{ device, command: commandOf(base, device) }],
      }).document;

      return { before, after };

    },
  },

  // That subscreen given a colour of its own; the subscreen without one is the preparation.
  'such-a-page-shows-in-the-colour-configured': {
    state(base) {

      const screen = activityScreen(base);
      const owner = { activity: screen.activity };
      const device = activityDevice(base);
      const stated = recipe.setScreen(base, owner, screen.items).document;
      const before = recipe.addSubscreen(stated, owner, {
        name: 'Probe page',
        screen: [{ device, command: commandOf(base, device) }],
      }).document;
      const after = recipe.setSubscreen(before, owner, 'Probe page', { colour: '#3366cc' }).document;

      return { before, after };

    },
  },

  // One of the first activity's sequences as a new entry of its screen; the sequence, where one is added, is the
  // preparation.
  'a-sequence-on-a-screen-button-works': {
    state(base) {

      const activity = firstActivity(base).id;
      const prepared = withSequence(base, activity);
      const items = screenOf(prepared.document, { activity });
      const after = recipe.setScreen(prepared.document, { activity }, [...items, { sequence: prepared.sequence }]).document;

      return { before: prepared.document, after };

    },
  },

  // The letters, stated directly in the look, past the toolkit's stub: each face's weight on the Harmony 600, 650, 665
  // and 700, the labels' weight on the Harmony One, as their test setups state them.
  'the-chosen-letters-show-on-the-screen': {
    state(base) {

      return withLook(base, {
        faceWeights: (held) => {

          const faces = Object
            .entries(held as Record<string, string>)
            .map((face) => [face[0], otherWeight(face[1])]);

          return Object.fromEntries(faces);

        },
        labelWeight: (held) => otherWeight(String(held)),
      });

    },
  },

  // The colours, stated directly in the look in the same way: the screen states' colours on the Harmony 600, 650, 665 and
  // 700, three dark ones as RGB565 so white letters still read on them, and an activity's boxes on the Harmony One.
  'the-chosen-colours-show-on-the-screen': {
    state(base) {

      return withLook(base, {
        stateColours: () => ({
          device: 0x4208,
          activity: 0x0010,
          idle: 0x4000,
        }),
        activityBox: () => ({ fill: '#203040', rim: '#f0f0f0' }),
      });

    },
  },

  // The background: the setting where the model's settings list one, else the toolkit's change of the look, `setLook`,
  // still, an exception to the rule of the module's header: no member of the look of the other models states a
  // background a person chose, a picture, so there is no member to state directly, and the stub's refusal stands as
  // the answer. Whether the state colours of the Harmony 600, 650, 665 and 700 are that background is a question about
  // what the line means, not one this probe settles.
  'a-background-of-the-person-s-choice-shows': {
    state(base) {

      let names: string[] = [];
      try {
        names = recipe.settings(base).map((one) => one.name);
      } catch {
        // No settings on this model: the look answers.
      }

      if (names.includes('BackgroundColour')) return recipe.setSetting(base, 'BackgroundColour', '#203040').document;

      return recipe.setLook(base, { backgroundFill: false }).document;

    },
  },

  // The first language other than English the model takes, or Dutch where it takes none, so the toolkit answers.
  'the-remote-s-own-words-show-in-the-chosen-language': {
    state(base) {

      const languages = capabilitiesOf(base)?.properties.languages ?? [];
      const language = languages.find((one) => one !== 'en') ?? 'nl';

      return recipe.setLanguage(base, language).document;

    },
  },

  // Favourite channels in an order the base does not hold.
  'favourite-channels-end-up-on-the-remote-in-order-and-tune-their-channe': {
    state(base) {

      return recipe.setFavourites(base, channelDevice(base), [
        { channel: '12' },
        { channel: '7' },
        { channel: '101' },
      ]).document;

    },
  },

  // The same favourites with names; the favourites without them are the preparation.
  'a-favourite-channel-shows-its-name': {
    state(base) {

      const device = channelDevice(base);
      const before = recipe.setFavourites(base, device, [{ channel: '12' }, { channel: '7' }]).document;
      const after = recipe.setFavourites(before, device, [
        { channel: '12', name: 'Probe One' },
        { channel: '7', name: 'Probe Two' },
      ]).document;

      return { before, after };

    },
  },

  'a-favourite-channel-shows-its-icon': {
    state(base) {
      return recipe.setFavourites(base, channelDevice(base), [{ channel: '12', icon: 'star' }]).document;
    },
  },

  'how-long-the-screen-stays-lit-works': settingProbe(['GlowTime', 'ScreenTimeout'], moreThan(5, 15)),

  'screen-brightness-works': settingProbe(['ScreenBrightness'], otherPercent),

  'the-motion-sensor-on-or-off-works': settingProbe(['TiltSensor', 'AccelFlag'], flipped),

  'the-remote-assistant-on-or-off-works': { ...settingProbe(['RemoteAssistant', 'activityAssistant', 'startupAssistant'], flipped), help: true },

  'screen-sounds-on-or-off-work': settingProbe(['screenSounds'], flipped),

  // The other of the One's named values: 2 where it sends none, 0 otherwise.
  'the-touch-screen-s-sensitivity-works': settingProbe(['screenSensitivity'], (now) => (now === 2 ? 0 : 2)),

  'the-tour-after-the-first-write-on-or-off-works': settingProbe(['welcomeTour'], flipped),

  'the-clock-shows-12-or-24-hours-as-configured': settingProbe(['TwelveHourClock'], flipped),

  'the-key-backlight-brightness-works': settingProbe(['KeyBrightness'], otherPercent),

  'the-lock-screen-on-or-off-works': settingProbe(['ScreenLockFlag'], flipped),

  'the-edit-lock-on-or-off-works': settingProbe(['EditLock'], flipped),

  'vibration-on-or-off-works': settingProbe(['HapticFlag'], flipped),

};

/**
 * The "setup" lines with no probe, and why: each is about what a build does by default or what the remote keeps for
 * itself, so a document has nothing of its own to state for it, or it cannot be told apart in the bytes from a line
 * that has a probe.
 */
export const NO_PROBE: Readonly<Record<string, string>> = {
  'every-button-and-screen-page-of-a-configured-device-works-in-device-mo':
    'the whole default layout of a device is what the build derives for every device; a document states the device and nothing more for it, which the line on configured devices probes',
  'a-command-keeps-its-count-and-hold-when-a-sequence-a-start-or-a-screen':
    'a tuned command changes the device\'s own keys and pages as well, so a build comparison cannot tell whether the tuning reached the sequence, the start or the screen; the lines on a command\'s count and hold probe the tuning',
  'a-taught-command-with-a-usual-name-lands-on-its-usual-button':
    'where a taught command lands is the default the build derives from its name; the only thing stated is the command, and its name is drawn on the device\'s pages too, so the bytes cannot tell the landing apart',
  'help-for-each-activity-asks-its-questions-and-fixes-with-the-right-cod':
    'every activity gets its Help by default, built from its start; a document states nothing of its own for it',
  'help-with-nothing-running-works':
    'the Help with nothing running is built by default from the devices All Off switches; a document states nothing of its own for it',
  'a-delay-fixed-through-help-is-kept-and-used-at-every-start':
    'the delay is changed on the remote and kept in its own store; what a document holds of it is the device\'s delays, which the delay lines probe',
  'fix-it-now-after-all-off-offers-the-device-s-delay':
    'the offer is the remote\'s own, from counts it keeps; a document states nothing of its own for it',
  'the-starting-activity-message-on-or-off-works':
    'every activity gets its start screen by default, built from its name and icon; a document states nothing of its own for it',
  'a-slideshow-of-the-person-s-pictures-shows':
    'no model\'s settings or document fields hold pictures for a slideshow, so a document has no way to state it yet',
  'a-setup-holds-as-many-devices-as-the-remote-can-take':
    'a limit is a number of devices, not a member a document states; the Harmony One\'s own, 16, is held by its device limit test, and for the other remotes the number is not known',
  'a-sequence-or-a-step-sends-to-a-device-outside-its-activity':
    'a step names its device the same way inside the activity and outside it, so the bytes tell the two apart only by the device; the tests of sequences and steps on the Harmony One and the Harmony 650 hold it',
};
