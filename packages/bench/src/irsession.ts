/**
 * Recordings and tests on top of the infrared monitor.
 *
 * **A recording** is everything the receiver hears between a Start and a Stop, kept as one run: the
 * whole of an activity's start, say, as a timeline per device.
 *
 * **A test** is a list of steps somebody at the bench performs, each an instruction ("press TV
 * kijken") and, optionally, what that step is expected to send. The person presses Next after each
 * step, and **those presses are the step boundaries**, which is the point of the design: which commands
 * belong to which step is stated by the person doing it, rather than guessed from the pauses, and an
 * activity's power on delays are exactly the pauses a guess would get wrong.
 *
 * A test is written so that a written configuration can be checked without anybody describing what
 * they saw: the run file in the lab says what was sent, per step, with the timing, and which
 * expectations held. Definitions live in this repository, `packages/bench/irtests/`, since they carry
 * only steps and device and command names; runs go to the lab, since they carry captured codes.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { LEARN_UNITS } from '@freeharmony-sdk/usb/write';

import type { HeardFrame, IrMonitor } from './irmonitor.ts';
import type { LearnOutcomeView } from './learnbench.ts';

/** What a step is expected to send, one command. */
export interface Expectation {
  /** The device, as the configurations name it; several names when the remotes disagree, `TV` and `LG`. */
  readonly device: string | readonly string[];
  /**
   * Logitech's command name, `VolumeUp`, as the monitor reports it. Or, for a device whose codes the
   * catalogue cannot name, the code number instead, with the configuration it is a number in: code
   * numbers are per configuration, so the same KPN box is code 35 on one remote and something else
   * on the next. A definition gives one of the two.
   */
  readonly command?: string;
  readonly code?: number;
  readonly config?: string;
  /** How many separate presses of it, default one. A held key is one press with repeats. */
  readonly times?: number;
  /** The pause before it, since the previous command of the step, in milliseconds, as `[least, most]`. */
  readonly pauseMs?: readonly [number, number];
}

/**
 * A code a step learns, on the bench's learn: the person starts it on the infrared monitor's page and presses the
 * key on the sending remote each time the page says to, and the step's entry in the run file holds what came of it.
 * The receiver records every press meanwhile, as it does for any step.
 */
export interface LearnStep {
  /** The remote that learns, by the name of its record; one the library's `LEARN_UNITS` names. */
  readonly unit: string;
  /** The remote the code is sent from, in words the person reads: `the spare One`, `the Denon's own remote`. */
  readonly sender: string;
  /** What is pressed on it, in words the person reads: `LG TV Mute`. */
  readonly command: string;
  /**
   * The number the receiver should hear and the kept code should read as, as the monitor writes a number, where the
   * code is one a reader names; absent for a code no reader names, which is then judged by whether a code was kept.
   */
  readonly number?: string;
}

export interface TestStep {
  readonly instruction: string;
  readonly expect?: readonly Expectation[];
  /**
   * `per device` checks the order of each device's expectations among themselves only, and a pause since that
   * device's previous expectation. A remote keeps each device's own order, but its send queue mixes the devices by
   * their delays, so on the Harmony 600 and the Harmony 650 one start went out in two different mixes; the default
   * checks the order across devices too, which a power order needs.
   */
  readonly order?: 'per device';
  /** A code to learn in this step, instead of or beside what it expects to hear. */
  readonly learn?: LearnStep;
}

export interface TestDefinition {
  readonly name: string;
  readonly description?: string;
  /** One short line the bench page shows above the steps; the description is for the record and is not shown. */
  readonly summary?: string;
  readonly steps: readonly TestStep[];
}

/** One expectation, judged. */
export interface Verdict {
  readonly expected: string;
  readonly ok: boolean;
  readonly detail: string;
}

/** A press as a run keeps it: the frame that started it and how many repeats followed. */
export interface RunPress {
  readonly frame: HeardFrame;
  repeats: number;
  /** Milliseconds since the run started, by the host's clock when the frame arrived. */
  readonly atMs: number;
}

export interface RunStep {
  readonly instruction: string;
  readonly expect: readonly Expectation[];
  /** The definition's order, `TestStep.order`. */
  readonly order?: 'per device';
  readonly startedMs: number;
  endedMs: number | undefined;
  readonly presses: RunPress[];
  verdicts: Verdict[];
  /** False for a step the run was stopped before, so a stopped test does not read as one that passed quietly. */
  readonly reached: boolean;
  /**
   * What the person at the bench saw go wrong, in their words, or undefined for a step nobody marked.
   * The receiver only hears infrared, so a wrong screen or a missing page counter can reach the run file
   * no other way.
   */
  problem: string | undefined;
  /** The code the step learns, as its definition states it, on a learn step. */
  readonly learn?: LearnStep;
  /**
   * Every learn started while the step was open, in order, each as it ended; the last is the one judged. Present on a
   * learn step, empty until a learn has ended.
   */
  readonly learns?: StepLearn[];
}

/**
 * A learn run in a step, as the run file keeps it: the unit and when the learn started, and its outcome as the bench's
 * learn shows it, the learn run's file and its journal, the kept session and its file, the kept code's three numbers
 * and the numbers it reads as, and the press the remote heard in the kept session as the receiver heard it.
 */
export interface StepLearn extends LearnOutcomeView {
  readonly unit: string;
  readonly startedAt: string;
}

export interface Run {
  readonly kind: 'recording' | 'test';
  readonly name: string;
  readonly startedAt: string;
  endedAt: string | undefined;
  readonly steps: RunStep[];
  /** Which step is open; the length of `steps` once the run has stopped. */
  current: number;
  /** Where the run was written when it stopped. */
  file: string | undefined;
}

/** The device and command names a press carries, and its code number per configuration, one per bench remote that holds it. */
function namesOf(frame: HeardFrame): { device: string; command: string | undefined; config: string; code: number }[] {
  return frame.matches.map((one) => ({ device: one.device, command: one.command, config: one.config, code: one.code }));
}

/**
 * Judge a step's presses against what it expected, in order.
 *
 * Each expectation is looked for after the press the previous one matched, so the order is checked
 * as well as the presence. A press nobody expected is not a failure here, since a remote sends things
 * a test did not think to list, a power off before a power on for one; the run shows every press and
 * the verdicts say only what was asked.
 */
function devicesOf(want: Expectation): string[] {
  return (typeof want.device === 'string' ? [want.device] : want.device).map((d) => d.toLowerCase());
}

function labelOf(want: Expectation): string {
  const what = want.command ?? `code ${want.code} of ${want.config}`;
  return `${devicesOf(want).join(' or ')} · ${what}${(want.times ?? 1) > 1 ? ` ×${want.times}` : ''}`;
}

export function judge(step: Pick<RunStep, 'expect' | 'presses'> & { readonly order?: 'per device' }): Verdict[] {
  const out: Verdict[] = [];
  // Where the search resumes and when the last match was, for the whole step or, per device, for each device's own.
  const cursors = new Map<string, number>();
  const previous = new Map<string, number>();
  for (const want of step.expect) {
    const devices = devicesOf(want);
    const label = labelOf(want);
    const key = step.order === 'per device' ? devices.join('|') : '';
    let cursor = cursors.get(key) ?? 0;
    const previousMs = previous.get(key);
    const names = (press: RunPress) => namesOf(press.frame).some((one) =>
      devices.includes(one.device.toLowerCase()) && (want.command !== undefined
        ? one.command?.toLowerCase() === want.command.toLowerCase()
        : one.config === want.config && one.code === want.code));
    const fits = (press: RunPress) => !press.frame.bare && names(press);
    let found = 0;
    // How many of the presses counted the monitor matched by their tail alone, their start run together by the
    // receiver, `HeardFrame.byTail`: still the command, and said in the verdict so a report tells them from whole ones.
    let byTail = 0;
    let firstAt: RunPress | undefined;
    for (let i = cursor; i < step.presses.length && found < (want.times ?? 1); i += 1) {
      if (!fits(step.presses[i]!)) continue;
      found += 1;
      if (step.presses[i]!.frame.byTail === true) byTail += 1;
      firstAt ??= step.presses[i]!;
      cursor = i + 1;
    }
    if (found < (want.times ?? 1)) {
      // Still a failure, since a trailing frame alone proves nothing for a family whose trailing frame
      // every code shares. But saying it was there tells a person at the bench that the command most
      // likely went out and its opening frame was not recognised, which on the Harmony 600's KPN box
      // was a receiver merging the first two flashes into one, rather than that nothing was sent.
      const trailing = step.presses.slice(cursor).find((one) => one.frame.bare && names(one));
      const also = trailing === undefined ? '' : `, only a trailing frame at ${(trailing.atMs / 1000).toFixed(2)} s`;
      out.push({ expected: label, ok: false, detail: `heard ${found} of ${want.times ?? 1}${also}` });
      cursors.set(key, cursor);
      continue;
    }
    let ok = true;
    let detail = `heard at ${(firstAt!.atMs / 1000).toFixed(2)} s`;
    if (byTail > 0) detail += found === 1 ? ', matched by its tail' : `, ${byTail} of ${found} matched by their tail`;
    if (want.pauseMs !== undefined && previousMs !== undefined) {
      const pause = firstAt!.atMs - previousMs;
      ok = pause >= want.pauseMs[0] && pause <= want.pauseMs[1];
      detail += `, ${Math.round(pause)} ms after the previous, wanted ${want.pauseMs[0]} to ${want.pauseMs[1]}`;
    }
    previous.set(key, step.presses[cursor - 1]!.atMs);
    cursors.set(key, cursor);
    out.push({ expected: label, ok, detail });
  }
  return out;
}

/** What a learn step is judged as, in the words the page lists it by. */
function learnLabel(learn: LearnStep): string {

  const number = learn.number === undefined ? '' : ` as ${learn.number.toLowerCase()}`;

  return `learn · ${learn.command} from ${learn.sender}${number}`;

}

/**
 * A learn step judged by its last learn: kept from two presses that agree, and, where the step states a number, a
 * kept code that reads as it. No verdict on a step that learns nothing.
 */
export function judgeLearn(step: Pick<RunStep, 'learn' | 'learns'>): Verdict[] {

  const { learn } = step;

  if (learn === undefined) return [];

  const expected = learnLabel(learn);
  const last = step.learns?.at(-1);

  if (last === undefined) {
    return [{
      expected,
      ok: false,
      detail: 'no learn has ended in this step',
    }];
  }

  if (last.result !== 'agreed') {
    return [{
      expected,
      ok: false,
      detail: `${last.result}${last.message === undefined ? '' : `: ${last.message}`}`,
    }];
  }

  const reads = last.captureNumbers ?? [];
  const readsAs = reads.length === 0 ? 'no number a reader names' : reads.join(', ');
  const heard = last.monitor?.number === undefined ? '' : `, the receiver heard ${last.monitor.number} in its session`;
  const kept = `kept from session ${last.keptSession ?? '?'}, reads as ${readsAs}${heard}`;

  // A code no reader names is judged by being kept: two presses agreed on it, which is all the step can ask.
  if (learn.number === undefined) {
    return [{
      expected,
      ok: true,
      detail: kept,
    }];
  }

  return [{
    expected,
    ok: reads.includes(learn.number.toLowerCase()),
    detail: kept,
  }];

}

/** A step's verdicts: what it expected to hear, in order, and then its learn. */
function verdictsOf(step: RunStep): Verdict[] {
  return [...judge(step), ...judgeLearn(step)];
}

/**
 * What is wrong with a learn step as a definition states it, in a sentence, or undefined when nothing is: a unit the
 * library may learn on, a sender and a command in words, and a number, where given, as the monitor writes one.
 */
export function learnStepProblem(learn: unknown): string | undefined {

  if (typeof learn !== 'object' || learn === null || Array.isArray(learn)) return 'learn is not an object';

  const { unit, sender, command, number } = learn as Record<string, unknown>;

  if (typeof unit !== 'string' || !Object.hasOwn(LEARN_UNITS, unit)) {
    return `learn.unit is ${JSON.stringify(unit)}, and a learn may run on ${Object.keys(LEARN_UNITS).join(', ')}`;
  }

  if (typeof sender !== 'string' || sender.trim() === '') return 'learn.sender is not words a person reads';
  if (typeof command !== 'string' || command.trim() === '') return 'learn.command is not words a person reads';

  if (number !== undefined && (typeof number !== 'string' || !/^[0-9a-f]+$/i.test(number))) {
    return `learn.number is ${JSON.stringify(number)}, not a number as the monitor writes one`;
  }

  const known = new Set(['unit', 'sender', 'command', 'number']);
  const unknown = Object.keys(learn).filter((key) => !known.has(key));

  if (unknown.length > 0) return `learn has fields no learn step reads: ${unknown.join(', ')}`;

  return undefined;

}

/**
 * The test definitions on disk, by file name without `.json`. A definition whose learn step is malformed is refused
 * here, naming the file and the step, so a test is never started that would learn on a unit the library does not
 * name or with words a person cannot follow.
 */
export function testDefinitions(directory: string): { id: string; definition: TestDefinition }[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).filter((file) => file.endsWith('.json')).sort().map((file) => {

    const definition = JSON.parse(readFileSync(join(directory, file), 'utf8')) as TestDefinition;

    for (const [index, step] of (definition.steps ?? []).entries()) {
      if (step.learn === undefined) continue;

      const problem = learnStepProblem(step.learn);

      if (problem !== undefined) throw new Error(`${file}, step ${index + 1}: ${problem}`);
    }

    return {
      id: file.slice(0, -5),
      definition,
    };

  });
}

/**
 * The one run that can be open at a time, fed by the monitor.
 */
export class IrSessions {
  private run: Run | undefined;
  private startedMs = 0;
  private readonly now: () => Date;
  private readonly runPath: (run: Run) => string | undefined;
  private readonly changed: (run: Run) => void;

  constructor(
    monitor: Pick<IrMonitor, 'subscribe'>,
    now: () => Date,
    runPath: (run: Run) => string | undefined,
    changed: (run: Run) => void,
  ) {
    this.now = now;
    this.runPath = runPath;
    this.changed = changed;
    monitor.subscribe((event) => { if (event.type === 'frame') this.frame(event.frame); });
  }

  get current(): Run | undefined { return this.run; }

  /** Start a recording, or a test from its definition. Refused while another run is open. */
  start(kind: 'recording' | 'test', name: string, definition?: TestDefinition): Run {
    if (this.run !== undefined && this.run.endedAt === undefined) throw new Error('a run is already open; stop it first');
    const at = this.now();
    this.startedMs = at.getTime();
    const steps = kind === 'test' ? definition?.steps ?? [] : [{ instruction: 'recording' }];
    if (steps.length === 0) throw new Error('a test needs at least one step');
    this.run = {
      kind, name, startedAt: at.toISOString(), endedAt: undefined, current: 0, file: undefined,
      steps: [this.step(steps[0]!, 0)],
    };
    this.pending = steps.slice(1);
    this.changed(this.run);
    return this.run;
  }

  private pending: readonly TestStep[] = [];

  private step(from: TestStep, startedMs: number): RunStep {

    // A learn step carries what it learns and the learns run in it, so the run file says both.
    const learn = from.learn === undefined ? {} : {
      learn: from.learn,
      learns: [],
    };

    return {
      instruction: from.instruction, expect: from.expect ?? [], ...(from.order === undefined ? {} : { order: from.order }), startedMs, endedMs: undefined, presses: [], verdicts: [],
      reached: true, problem: undefined, ...learn,
    };

  }

  /** The run and the step a learn was started in, until that learn ends; undefined when none runs in a learn step. */
  private learning: { readonly run: Run; readonly step: number } | undefined;

  /**
   * A learn started on the bench. When the open step of a test learns, the learn belongs to that step, wherever the
   * run is by the time it ends; a learn started outside a learn step belongs to no run.
   */
  learnStarted(): void {

    const run = this.run;
    const open = run !== undefined && run.endedAt === undefined ? run : undefined;
    const step = open?.steps[open.current];

    this.learning = open !== undefined && step?.learn !== undefined
      ? { run: open, step: open.current }
      : undefined;

  }

  /**
   * A learn ended: kept on the step it was started in and judged there. A run already stopped and written is written
   * again, so its file holds the learn that ended after it.
   */
  learnEnded(learned: StepLearn): void {

    const learning = this.learning;
    this.learning = undefined;

    if (learning === undefined) return;

    const { run } = learning;
    const step = run.steps[learning.step];

    if (step?.learns === undefined) return;

    step.learns.push(learned);

    // Judged now, as a frame or Next judges a step, so the page shows the verdict as soon as the learn ends.
    step.verdicts = verdictsOf(step);

    // Without its own `file`, as the stop wrote it the first time.
    if (run.file !== undefined) {
      try {
        writeFileSync(run.file, `${JSON.stringify({ ...run, file: undefined }, null, 2)}\n`);
      } catch {
        // The run is still on the page; the file keeps what it held when the run stopped.
      }
    }

    this.changed(run);

  }

  /**
   * Mark the open step as wrong, with what was seen; empty text takes the mark off again. Only the open
   * step, so a note cannot land on a step other than the one the person is looking at.
   */
  mark(text: string): Run {
    const run = this.open();
    const trimmed = text.trim();
    run.steps[run.current]!.problem = trimmed === '' ? undefined : trimmed;
    this.changed(run);
    return run;
  }

  /** Close the open step and open the next; on the last step this is the same as stopping. */
  next(): Run {
    const run = this.open();
    const ms = this.now().getTime() - this.startedMs;
    this.close(run, ms);
    const following = this.pending[0];
    if (following === undefined) return this.stop();
    this.pending = this.pending.slice(1);
    run.steps.push(this.step(following, ms));
    run.current += 1;
    this.changed(run);
    return run;
  }

  stop(): Run {
    const run = this.open();
    const ms = this.now().getTime() - this.startedMs;
    const last = run.steps[run.current];
    if (last !== undefined && last.endedMs === undefined) this.close(run, ms);
    // Steps never reached are recorded as never reached, so a stopped test does not read as a short one.
    for (const left of this.pending) {
      const expect = left.expect ?? [];
      run.steps.push({
        ...this.step(left, ms), endedMs: ms, reached: false,
        verdicts: [
          ...expect.map((want) => ({ expected: labelOf(want), ok: false, detail: 'not reached' })),
          ...(left.learn === undefined ? [] : [{ expected: learnLabel(left.learn), ok: false, detail: 'not reached' }]),
        ],
      });
    }
    this.pending = [];
    run.current = run.steps.length;
    run.endedAt = this.now().toISOString();
    const path = this.runPath(run);
    if (path !== undefined) {
      try {
        writeFileSync(path, `${JSON.stringify(run, null, 2)}\n`);
        run.file = path;
      } catch {
        // The run is still on the page; losing the file is reported by its absence in `file`.
      }
    }
    this.changed(run);
    return run;
  }

  private open(): Run {
    if (this.run === undefined || this.run.endedAt !== undefined) throw new Error('no run is open');
    return this.run;
  }

  private close(run: Run, ms: number): void {
    const step = run.steps[run.current]!;
    step.endedMs = ms;
    step.verdicts = verdictsOf(step);
  }

  private frame(frame: HeardFrame): void {
    const run = this.run;
    if (run === undefined || run.endedAt !== undefined) return;
    const step = run.steps[run.current];
    if (step === undefined) return;
    if (frame.repeatOf !== undefined) {
      const press = step.presses.find((one) => one.frame.seq === frame.repeatOf);
      if (press !== undefined) press.repeats += 1;
    } else {
      step.presses.push({ frame: slim(frame), repeats: 0, atMs: new Date(frame.at).getTime() - this.startedMs });
    }
    // Judged as it goes, so the page can show a step turning green while it is being done.
    step.verdicts = verdictsOf(step);
    this.changed(run);
  }
}

/**
 * A frame as a run keeps it: what was heard and what it matched, without each match's stored durations
 * and the comparison. The whole run goes to the page on every change, and a bare repeat signal can match
 * a thousand stored frames, so carrying those durations would make a long test megabytes per update.
 */
function slim(frame: HeardFrame): HeardFrame {
  return {
    ...frame,
    matches: frame.matches.map((one) => ({ ...one, stored: [] })),
    compare: undefined,
  };
}

/** Where a stopped run is written: `reads/<stamp>-ir-<kind>-<name>.json` in the lab. */
export function runFilePath(labRoot: string | undefined, run: Run): string | undefined {
  if (labRoot === undefined) return undefined;
  const stamp = run.startedAt.replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const slug = run.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'run';
  return join(labRoot, 'reads', `${stamp}-ir-${run.kind}-${slug}.json`);
}
