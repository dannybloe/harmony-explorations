/**
 * A Harmony One's or a Harmony 600, 650 or 700's configuration, walked press by press for a bench test of a setup
 * taken over: what each press sends, in the order the remote is expected to send it, read off the file through the
 * takeover's own reading, `beginTakeover`, which is the reading the takeover census holds Logitech's compiles and our
 * builds side by side by.
 *
 * **Why the takeover's reading and not an interpreter of the action lists.** The Harmony 300 and 350's tests walk the
 * lists themselves, `harmony-300-350/filemodel.ts`, since their instruction set is small enough to read whole and a
 * model that throws on an instruction it does not read cannot skip a send. These two families' lists hold screens,
 * timers, value maps and a delay step before every command, and an interpreter of all of it is a project of its own.
 * The takeover already reads, per device, the codes its power sends on and off, every move of its input and of the
 * states a move sets, `TakeoverVariable`, and its delays; per activity the devices its start switches on in order, those
 * it switches off and the input it puts each on; per key what it sends. So the walk here is that reading plus the one
 * thing it holds no answer for, **which devices are on**, kept from press to press.
 *
 * **What a press sends**, in the order pushed:
 *
 * * **An activity started**: the end steps of the activity running before it; each device its start switches on that
 *   is not on yet, its power codes; each input, the move of its input variable from the value held to the value
 *   stated, a move writing another state of the device followed into that state's move; each device its start switches
 *   off that is on, its power off codes; then the start's extra steps. A device a start neither switches on nor off is
 *   left as it is, which is how a device kept on between activities stays on.
 * * **All Off**: the end steps of the running activity, then each device of the list the remote switches off with, in
 *   that list's order, `allOffList`, its power off codes where it is on.
 * * **A key in an activity, or in a device's mode**: what the takeover reads its press to run, its codes and pauses.
 *
 * A move matches as `reference/config-format/state.md` "Which transitions a write fires" states: `any` always,
 * `changed` where the value changes, a number where it is the value held. Every state starts at the value the
 * configuration seeds it with, its record's `first`: a write ends in a restart, and after a restart every device is
 * counted off, `reference/remotes/harmony-650/behaviour.md`.
 *
 * **When each code goes out.** The remote queues every code with the device it goes to, and a wait queued for a device
 * holds back that device's next code and nothing else, `reference/config-format/actions.md` "`0x7C` is a per device
 * delay in tenths of a second": a code's own wait after it, the interval between commands or for an input the input
 * delay; the power on delay after a device's power on; a sequence's pause; and on the Harmony 600, 650 and 700 the
 * delay between devices in front of every code of a start and of All Off, `reference/remotes/harmony-650/features.md`
 * "Delays", which the caller switches on. Two waits that meet in the queue fold into the larger, and two that do not
 * add up, so each code carries a window, the earliest moment its device is free if every wait folded and the latest if
 * none did, counted from the press and leaving out how long a code takes to transmit. `heardOrder` turns that into the
 * order a receiver can be held to.
 *
 * **What it does not read**: a key held, a screen entry, Help, how long a code takes on air, and the inputs of a
 * device whose moves the takeover could not read whole, `TakeoverDevice.variables` empty. It names a device and a
 * code by the takeover's places, so two files are compared by what a code is, never by where it sits.
 */
import {
  beginTakeover,
  devices,
  type Container,
  type Takeover,
  type TakeoverDevice,
  type TakeoverActivityStep, type TakeoverStep,
} from '@freeharmony-sdk/config/node';
import {
  actionListSteps,
  allOffList,
  deviceVariables,
  stateRecords,
} from '@freeharmony-sdk/config/internal';

/** What a person does: start an activity, press All Off, or press a key of the running activity or of a device's mode. */
export type Press =
  | { readonly start: string }
  | { readonly allOff: true }
  | { readonly key: string }
  | { readonly device: string; readonly key: string };

/** Why a code is sent, which is what decides whether a run can judge it. */
export type SendKind =
  | 'power-on'
  | 'power-off'
  | 'input'
  | 'step';

/** One code a press sends. */
export interface Sent {
  /** The device, by its place among the takeover's devices. */
  readonly device: number;
  /** The code, by its place among the device's stored codes, `TakeoverDevice.stored`. */
  readonly code: number;
  readonly kind: SendKind;
  /** The order the press queued it in, counted from 0. */
  readonly queued: number;
  /** The earliest and the latest moment its device is free to send it, in milliseconds after the press. */
  readonly earliest: number;
  readonly latest: number;
}

/** The interval between commands where a configuration states none, a tenth of a second. */
const DEFAULT_WAIT = 100;

/** A tenth of a second, the unit of a pause and of a delay in a configuration, in milliseconds. */
const TENTH = 100;

export interface ModelOptions {
  /** Whether a start and All Off queue each device's delay between devices in front of its every code. */
  readonly waitsBetweenDevices?: boolean;
}

export class TakeoverRemote {

  readonly takeover: Takeover;

  private readonly waitsBetweenDevices: boolean;
  private readonly on = new Set<number>();
  /** Each device's states by the name the takeover gives them, `TakeoverVariable.name`. */
  private readonly states: Map<string, number | undefined>[];
  private readonly offOrder: number[];
  /** Each device's power codes, by their places among its stored codes, `powerCodes`. */
  private readonly power: { readonly on: number[]; readonly off: number[] }[];
  private running: number | undefined;

  constructor(c: Container, options: ModelOptions = {}) {

    const { waitsBetweenDevices = false } = options;

    this.takeover = beginTakeover(c);
    this.waitsBetweenDevices = waitsBetweenDevices;

    const records = stateRecords(c) ?? [];
    const variables = deviceVariables(c);

    // A device's label in the configuration spells a space as an underscore, which the takeover gives back.
    const labelOf = (device: TakeoverDevice): string | undefined => device.name?.replaceAll(' ', '_');

    this.states = this.takeover.devices.map((device) => new Map(device.variables.map((variable) => {
      const found = variables.find((one) => one.device === labelOf(device) && one.property === variable.name);
      return [variable.name, found === undefined ? undefined : records[found.index]?.first];
    })));

    // The list All Off runs, as the devices it names, in its order.
    this.offOrder = (allOffList(c)?.variables ?? [])
      .map((index) => variables.find((one) => one.index === index)?.device)
      .map((label) => this.takeover.devices.findIndex((device) => labelOf(device) === label))
      .filter((index) => index >= 0);

    this.power = this.takeover.devices.map((device) => powerCodes(c, labelOf(device)));

  }

  /** The devices counted on, by their places, in the order of the takeover's devices. */
  devicesOn(): number[] {
    return [...this.on].sort((a, b) => a - b);
  }

  /** What one press sends, in the order it queues the codes. */
  press(press: Press): Sent[] {

    const queue = new PressQueue(this.takeover.devices);

    if ('start' in press) this.start(press.start, queue);
    else if ('allOff' in press) this.allOff(queue);
    else if ('device' in press) this.deviceKey(press.device, press.key, queue);
    else this.activityKey(press.key, queue);

    return queue.sent;

  }

  private activityNamed(name: string): number {

    const found = this.takeover.activities.findIndex((one) => one.name === name);
    if (found < 0) throw new Error(`no activity ${name}`);

    return found;

  }

  private start(name: string, queue: PressQueue): void {

    const at = this.activityNamed(name);
    const activity = this.takeover.activities[at]!;
    const between = this.waitsBetweenDevices;

    this.ending(queue);

    for (const device of activity.switchesOn) {
      if (this.on.has(device)) continue;
      const { timing } = this.takeover.devices[device]!;
      for (const code of this.power[device]!.on) {
        queue.send(device, code, 'power-on', { between, after: timing?.interKeyDelay ?? DEFAULT_WAIT });
      }
      queue.wait(device, timing?.powerOnDelay ?? 0);
      this.on.add(device);
    }

    for (const input of activity.inputs) this.write(input.device, this.inputName(input.device), input.value, queue);

    for (const device of activity.switchesOff) {
      if (!this.on.has(device)) continue;
      this.powerOff(device, queue);
    }

    if (activity.start !== 'not-read') this.steps(inOrder(activity.start), queue);

    this.running = at;

  }

  private allOff(queue: PressQueue): void {

    this.ending(queue);

    for (const device of this.offOrder) {
      if (this.on.has(device)) this.powerOff(device, queue);
    }

    this.running = undefined;

  }

  /** The running activity's end steps, sent as it ends. */
  private ending(queue: PressQueue): void {

    const before = this.running === undefined ? undefined : this.takeover.activities[this.running]!;
    if (before !== undefined && before.end !== 'not-read') this.steps(inOrder(before.end), queue);

  }

  private powerOff(device: number, queue: PressQueue): void {

    const { timing } = this.takeover.devices[device]!;

    for (const code of this.power[device]!.off) {
      queue.send(device, code, 'power-off', {
        between: this.waitsBetweenDevices,
        after: timing?.interKeyDelay ?? DEFAULT_WAIT,
      });
    }

    this.on.delete(device);

  }

  private activityKey(key: string, queue: PressQueue): void {

    if (this.running === undefined) throw new Error(`${key} pressed with no activity running`);

    const found = this.takeover.activities[this.running]!.keys.find((one) => one.key === key);
    if (found !== undefined) this.steps(found.steps, queue);

  }

  private deviceKey(name: string, key: string, queue: PressQueue): void {

    const device = this.takeover.devices.find((one) => one.name === name);
    if (device === undefined) throw new Error(`no device ${name}`);
    if (device.keys === 'not-read') throw new Error(`${name} has no device mode read`);

    const found = device.keys.find((one) => one.key === key);
    if (found !== undefined) this.steps(found.steps, queue);

  }

  /** A key's or an activity's own steps: each code with the wait its device keeps after a command, each pause. */
  private steps(steps: readonly TakeoverStep[], queue: PressQueue): void {

    for (const step of steps) {
      if ('pause' in step) {
        queue.pauseAll(step.pause * TENTH);
        continue;
      }
      if (step.device === undefined || step.code === undefined) throw new Error('a step to a device or code not found');
      const timing = this.takeover.devices[step.device]!.timing;
      queue.send(step.device, step.code, 'step', { after: timing?.interKeyDelay ?? DEFAULT_WAIT });
    }

  }

  /** The name of the device's input variable, the first the takeover reads, or undefined where it reads none. */
  private inputName(device: number): string | undefined {
    return this.takeover.devices[device]!.variables[0]?.name;
  }

  /** A device's state set, and every move that fires for it followed, as a start sets an input. */
  private write(
    device: number,
    name: string | undefined,
    value: number,
    queue: PressQueue,
  ): void {

    if (name === undefined) return;

    const states = this.states[device]!;
    const variable = this.takeover.devices[device]!.variables.find((one) => one.name === name);
    const before = states.get(name);
    const timing = this.takeover.devices[device]!.timing;

    states.set(name, value);

    for (const move of variable?.moves ?? []) {
      const fires = move.from === 'any' || (move.from === 'changed' ? before !== value : move.from === before);
      if (!fires || move.to !== value) continue;
      for (const step of move.steps) {
        if ('code' in step) {
          queue.send(device, step.code, 'input', {
            between: this.waitsBetweenDevices,
            after: timing?.inputDelay ?? timing?.interKeyDelay ?? DEFAULT_WAIT,
          });
        } else if ('pause' in step) {
          queue.wait(device, step.pause * TENTH);
        } else {
          this.write(device, step.variable, step.value, queue);
        }
      }
    }

  }

}

/**
 * **The codes a device's power sends where it is switched on and where off**, by their places in its infrared group:
 * the sends of the list its `Power` state's move from off to on runs, and from on to off, read through the lists it
 * calls, `actionListSteps`, and never through a state the list writes. The takeover's own `TakeoverDevice.power`
 * follows such a write, and on the Harmony 600, 650 and 700 a power on list writes a state of the device after the
 * silent flag, `SILENT_WRITE`, which sets it and runs nothing: on Logitech's compile of the test setup the Plasma's
 * power on writes its input type so, and `power.on` names the code that state's move would send beside the power code.
 */
function powerCodes(c: Container, label: string | undefined): { on: number[]; off: number[] } {

  const group = devices(c).find((one) => one.name === label)?.group;
  const variable = deviceVariables(c).find((one) => one.device === label && one.property === 'Power');
  const record = variable === undefined ? undefined : stateRecords(c)?.[variable.index];

  // A move from the given value, or from any value, to the other; -2 is any and -3 a changed value.
  const sends = (from: number, to: number): number[] => (record?.values ?? [])
    .filter((move) => move.to === to && (move.from === from || move.from === -2 || move.from === -3))
    .flatMap((move) => (move.opcode === 0x7f ? actionListSteps(c, move.operand) : []))
    .filter((step) => step.kind === 'send' && step.group === group)
    .map((step) => step.value);

  return { on: sends(0, 1), off: sends(1, 0) };

}

/** The codes one press queues, each with the window its device is free to send it in. */
class PressQueue {

  readonly sent: Sent[] = [];

  /** Per device: the window of its last code, and the waits queued for it since. */
  private readonly earliest: number[];
  private readonly latest: number[];
  private readonly waits: number[][];
  private readonly devices: readonly TakeoverDevice[];

  constructor(devices: readonly TakeoverDevice[]) {
    this.devices = devices;
    this.earliest = devices.map(() => 0);
    this.latest = devices.map(() => 0);
    this.waits = devices.map(() => []);
  }

  wait(device: number, ms: number): void {
    if (ms > 0) this.waits[device]!.push(ms);
  }

  /** A sequence's pause, which every device waits. */
  pauseAll(ms: number): void {
    this.waits.forEach((_, device) => this.wait(device, ms));
  }

  send(
    device: number,
    code: number,
    kind: SendKind,
    options: { readonly between?: boolean; readonly after: number },
  ): void {

    const waits = this.waits[device]!;

    if (options.between === true) this.wait(device, this.devices[device]!.timing?.interDeviceDelay ?? 0);

    this.earliest[device]! += Math.max(0, ...waits);
    this.latest[device]! += waits.reduce((sum, one) => sum + one, 0);
    waits.length = 0;

    this.sent.push({
      device,
      code,
      kind,
      queued: this.sent.length,
      earliest: this.earliest[device]!,
      latest: this.latest[device]!,
    });

    this.wait(device, options.after);

  }

}

/**
 * How much later a code ready after another may still go out first, in milliseconds: the remote sends one code at a
 * time, and a code queued earlier whose device is free by the time the transmitter is goes before one queued later.
 * A second covers the longest code the bench's devices send, a power code of seven frames.
 */
export const TRANSMIT_MARGIN = 1000;

/** Whether `first` goes out before `then` whatever the waits fold into and however long a code takes. */
function surelyBefore(first: Sent, then: Sent): boolean {

  if (first.device === then.device) return first.queued < then.queued;
  if (first.queued < then.queued) return first.latest <= then.earliest;

  return first.latest + TRANSMIT_MARGIN < then.earliest;

}

/**
 * **The codes a run can be held to, in the order it will hear them**: those `judged` keeps, ordered by when their device
 * is first free and then by the order queued, keeping each only where its order against every code kept before it is
 * certain, `surelyBefore`. A code left out is still sent; a run only does not judge where it falls.
 */
export function heardOrder(sent: readonly Sent[], judged: (one: Sent) => boolean): Sent[] {

  const candidates = sent
    .filter(judged)
    .sort((a, b) => a.earliest - b.earliest || a.queued - b.queued);
  const kept: Sent[] = [];

  for (const one of candidates) {
    if (kept.every((before) => surelyBefore(before, one))) kept.push(one);
  }

  return kept;

}

/**
 * An activity's steps as the remote sends them: a step running a sequence is that sequence's commands and pauses in
 * their order, since a sequence sends nothing of its own.
 */
function inOrder(steps: readonly TakeoverActivityStep[]): TakeoverStep[] {

  return steps.flatMap((one) => ('runs' in one ? one.runs : [one]));

}
