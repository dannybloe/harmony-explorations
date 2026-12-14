/**
 * What the Harmony 650's runs tests share, from an activity's Help, subscreens and three tuned commands to an activity's
 * start and end steps, keys chosen, a repeat count, a removal and learned codes: a run, a document and the monitor's log
 * by their lab names, the build kept beside a document, each heard press as the codes of the build it is, a step held to
 * the takeover walk of that build, the codes an action list sends, the frames the log holds inside each step, and those
 * frames split into presses by the silence between them; and for a tuned command, the record a press is or the record at
 * a place, its first block, its held block, its lead in and the count read back off it, with the lengths and paces a run's frames are held to, the committed
 * write's journal beside a document, a document with its tunings taken out, and an activity's start and end as a build
 * and as a document state them, which the 650's and the 600's runs of steps at a start and an end both read.
 *
 * **A press is matched from its pulses against the build alone**, `CodeBook` over the one configuration, so the names
 * the monitor gave it at the bench take no part; a press is named again by the document's own definitions through
 * `documentcodes.ts`. **A step is held to the walk** as a set and an order: every code the walk sends is heard once and
 * nothing else is, and the codes whose order the walk is sure of, `heardOrder`, are heard in that order. A power off is
 * in the set and outside the order, as the walk has it, since where a power off falls against another device's code in
 * a switch varies from run to run on these remotes.
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import {
  beginTakeover,
  devices,
  irGroups,
  parse,
  recipe,
  type Container,
  type Pulse,
  type Recipe,
  type TakeoverActivityStep,
} from '@freeharmony-sdk/config/node';
import {
  SEND_INFRARED,
  irBlockWords,
  irCarrier,
  irClass,
  irGroupCount,
  irHeaderPointers,
  irSendsPerPress,
  ourRecordExtent,
  pulsesOfWords,
} from '@freeharmony-sdk/config/internal';
import { TRAILER_CHECKSUM_OFFSET, trailerChecksum } from '@freeharmony-sdk/base/trailer';
import * as lab from '@freeharmony-sdk/lab';

import { CodeBook, framesOfTrain } from '../../src/irmonitor.ts';
import type { Run, RunPress } from '../../src/irsession.ts';
import { documentCodes, namesOf, type DefinedDocument } from '../irmonitor/documentcodes.ts';
import { groupOf, walk, type Step } from '../takeover/takeoverbench.ts';

/** The Harmony 600, 650 and 700's start and All Off wait each device's delay between devices before its codes. */
const OPTIONS = { waitsBetweenDevices: true };

/** The instruction of every run's first step, which sends nothing. */
export const PREAMBLE = 'Off the cable, point at the Flirc';

/** A lab file as text, failing rather than skipping once the test has asked for it. */
export function text(name: string): string {
  return new TextDecoder().decode(lab.require_(name));
}

/** A document of the lab by its name: the part the naming reads, and the rest as data. */
export function documentOf(name: string): DefinedDocument & Record<string, unknown> {
  return JSON.parse(text(name)) as DefinedDocument & Record<string, unknown>;
}

/** A bench run of the lab by its name. */
export function runOf(name: string): Run {
  return JSON.parse(text(name)) as Run;
}

/** The build a sync wrote for a document, kept beside it in the lab. */
export function builtOf(document: string): Uint8Array {

  const path = `${lab.imagePath(document)!}.built.bin`;
  assert.ok(existsSync(path), `${lab.IMAGES[document]!}.built.bin is in the lab`);

  return new Uint8Array(readFileSync(path));

}

/**
 * **The models whose bench files no build of the SDK makes again**, so a run of theirs is not held to a rebuild: the
 * Harmony 600, whose units ran builds that drew every state in one grey, where the SDK draws the 600 as the Harmony 650,
 * `reference/remotes/harmony-600/display.md`. What a run reads off the file the unit was given still holds.
 */
export const NOT_BUILT_AGAIN: ReadonlySet<string> = new Set(['Harmony 600']);

/**
 * **`built` with the record of ours `given` carries in place of its own**, the trailer checksum taken again: what a
 * build of a document is compared with the file a unit was given by, outside our record. The record carries the
 * checksum of the document it was built from, which moves with any change of the document, the whole key maps a
 * document now states among them, so what is held is every other byte. `built` as it is where either carries no record
 * or the two sit at other places, so the comparison then fails on them.
 */
export function withRecordOf(built: Uint8Array, given: Uint8Array): Uint8Array {

  const ours = ourRecordExtent(parse(built));
  const theirs = ourRecordExtent(parse(given));
  if (ours === undefined || theirs === undefined || ours.start !== theirs.start || ours.length !== theirs.length) return built;

  const out = new Uint8Array(built);
  out.set(given.subarray(theirs.start, theirs.start + theirs.length), ours.start);
  const sum = trailerChecksum(out);
  const at = out.length - TRAILER_CHECKSUM_OFFSET;
  out[at] = sum & 0xff;
  out[at + 1] = sum >> 8;

  return out;

}

/**
 * **The keys an owner of a document states otherwise than its model's rules work them out**, the person's choices, in
 * the document's order: every map is whole, so a document's own choices are these, and a key a choice was taken off
 * states what the rules give it. Read by the questions' mark on the document opened; every key where its keys cannot
 * be asked, or where the owner states none.
 */
export function choicesOf(
  document: unknown,
  kind: 'devices' | 'activities',
  at: number,
): Recipe['devices'][number]['keys'] {

  const opened = recipe.open(document);
  const owner = opened[kind][at];
  if (owner === undefined || owner.keys === undefined) return undefined;
  const id = owner.id!;

  let worked: Set<string>;
  try {
    worked = new Set(recipe.keys(opened, kind === 'devices' ? { device: id } : { activity: id })
      .flatMap((one) => one.presses.filter((press) => press.isDefault).map((press) => `${one.key}/${press.press}`)));
  } catch {
    worked = new Set();
  }

  const chosen = ((document as Recipe)[kind][at]!.keys ?? []).filter((key) => !worked.has(`${key.key}/${key.press ?? 'short'}`));

  return chosen.length === 0 ? undefined : chosen;

}

/**
 * **A document with each owner's keys cut to the person's choices**, `choicesOf`, and none stated where it chose none:
 * what two documents chose compared, whatever each states of the rest. A document filled with whole maps since states
 * a key a command added later works out, which the one before, filled or not, does not.
 */
export function choicesAlone<T>(document: T): T {

  const copy = structuredClone(document) as { devices: { keys?: unknown }[]; activities: { keys?: unknown }[] };
  for (const kind of ['devices', 'activities'] as const) {
    copy[kind].forEach((owner, at) => {
      const chosen = choicesOf(document, kind, at);
      if (chosen === undefined) delete owner.keys;
      else owner.keys = chosen;
    });
  }

  return copy as T;

}

/**
 * **A document written by hand or converted from an older form, with each owner's whole map**, as the toolkit writes
 * one when the owner is made: the keys the document states first, where they are, since a build composes the sequences
 * its keys run in the document's order, and after them every other key as the model's rules work it out,
 * `recipe.resetKeys`. A document that states only the keys a
 * person changed has every other key doing nothing; this gives it what it was built with. Nothing else changes, not its
 * ids; an owner whose keys cannot be worked out is left as it is.
 */
export function withWholeMaps<T extends Recipe>(document: T): T {

  const opened = recipe.open(document);
  type Key = NonNullable<Recipe['devices'][number]['keys']>[number];
  const at = (one: Key): string => `${one.key}/${one.press ?? 'short'}`;
  const workedOut = (owner: recipe.Owner): readonly Key[] | undefined => {
    try {
      const reset = recipe.resetKeys(opened, owner).document;
      return ('device' in owner
        ? reset.devices.find((one) => one.id === owner.device)!.keys
        : reset.activities.find((one) => one.id === owner.activity)!.keys) ?? [];
    } catch {
      return undefined;
    }
  };
  const merged = (stated: readonly Key[] | undefined, worked: readonly Key[] | undefined): readonly Key[] | undefined => {
    if (worked === undefined) return stated;
    const given = new Set((stated ?? []).map((one) => at(one)));
    return [...(stated ?? []), ...worked.filter((one) => !given.has(at(one)))];
  };

  return {
    ...document,
    devices: document.devices.map((one, k) => ({ ...one, keys: merged(one.keys, workedOut({ device: opened.devices[k]!.id! })) })),
    activities: document.activities.map((one, k) => ({ ...one, keys: merged(one.keys, workedOut({ activity: opened.activities[k]!.id! })) })),
  };

}

/** One frame of the monitor's log: the silence before it as the receiver reported it, and its durations. */
export interface LoggedFrame {
  readonly seq: number;
  readonly at: string;
  readonly gapUs: number | undefined;
  readonly pulses: readonly Pulse[];
  readonly repeatOf: number | undefined;
}

/** Every frame of a session's log, in the order heard; the log's other lines, the receiver's own messages, left out. */
export function loggedFrames(name: string): LoggedFrame[] {
  return text(name)
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as Partial<LoggedFrame> & { type?: string })
    .filter((one): one is LoggedFrame => one.type === undefined && typeof one.seq === 'number');
}

/**
 * A press and every frame the monitor took for its repeats, from the log: the press's own frame, found by its number
 * and its moment, and each frame after it that names it as the press it repeats.
 */
export function framesOfPress(log: readonly LoggedFrame[], press: RunPress): LoggedFrame[] {

  const first = log.findIndex((one) => one.seq === press.frame.seq && one.at === press.frame.at);
  assert.ok(first >= 0, `frame ${press.frame.seq} is in the log`);

  const repeats = log
    .slice(first + 1)
    .filter((one) => one.repeatOf === press.frame.seq);

  return [log[first]!, ...repeats];

}

/**
 * How many frames of a session's log fall inside each step of a run, by the host's clock: from the moment a step was
 * marked started to the moment it was marked ended. The log is a second file, written by another path than the run, so
 * a step with no press and no frame in it is silent by both.
 */
export function framesInSteps(log: readonly LoggedFrame[], run: Run): number[] {

  const started = Date.parse(run.startedAt);
  const within = (from: number, to: number): number => log
    .filter((one) => Date.parse(one.at) >= started + from && Date.parse(one.at) < started + to)
    .length;

  return run.steps.map((step) => within(step.startedMs, step.endedMs!));

}

/**
 * The frames of a session's log inside one step of a run, by the host's clock, in the order heard: from the moment the
 * step was marked started to the moment it was marked ended, as `framesInSteps` counts them.
 */
export function framesOfStep(
  log: readonly LoggedFrame[],
  run: Run,
  at: number,
): LoggedFrame[] {

  const started = Date.parse(run.startedAt);
  const step = run.steps[at]!;

  return log.filter((one) => {

    const moment = Date.parse(one.at);

    return moment >= started + step.startedMs && moment < started + step.endedMs!;

  });

}

/** A pause longer than this, in microseconds, is taken as the start of another press: a quarter of a second. */
export const BETWEEN_PRESSES_US = 250_000;

/**
 * Frames split into presses where the silence before a frame is longer than `betweenUs`, `BETWEEN_PRESSES_US` unless
 * a caller states another. A code sent as several frames a press, as a learned code of four frames is, comes out as
 * one press of four, whatever the monitor took each frame for, so a frame the receiver heard broken still counts in
 * its press. A caller states another silence where a code's own pause or a quick finger comes near the quarter second.
 */
export function pressesOf(frames: readonly LoggedFrame[], betweenUs = BETWEEN_PRESSES_US): LoggedFrame[][] {

  const presses: LoggedFrame[][] = [];

  for (const frame of frames) {
    if (presses.length === 0 || (frame.gapUs ?? Infinity) > betweenUs) presses.push([frame]);
    else presses[presses.length - 1]!.push(frame);
  }

  return presses;

}

/**
 * The codes of one build a frame matches, `group.code`, from its pulses against that build alone: those it is the
 * opening frame of, or with `any` its repeats too. Several where two codes are stored alike.
 */
export function codesOfFrame(
  built: Uint8Array,
  frame: Pick<LoggedFrame, 'pulses'>,
  any = false,
): string[] {

  const book = new CodeBook((name) => (name === 'built' ? built : undefined), ['built']);
  const codes = book
    .match(frame.pulses)
    .filter((one) => any || one.opening)
    .map((one) => `${one.group}.${one.code}`);

  return [...new Set(codes)];

}

/** How long a frame's durations last, in microseconds. */
export function lengthOf(pulses: readonly Pulse[]): number {
  return pulses.reduce((sum, one) => sum + one.us, 0);
}

/** Each frame's start after the first frame's, in microseconds, by the receiver: durations and silences added up. */
export function startsOf(frames: readonly LoggedFrame[]): number[] {

  const starts = [0];

  for (let at = 1; at < frames.length; at += 1) {
    starts.push(starts[at - 1]! + lengthOf(frames[at - 1]!.pulses) + frames[at]!.gapUs!);
  }

  return starts;

}

/** The codes of a build a press's opening frame is, `group.code`, several where two are stored alike. */
function storedCodes(book: CodeBook, press: RunPress): string[] {

  const codes = book
    .match(press.frame.pulses)
    .filter((one) => one.opening)
    .map((one) => `${one.group}.${one.code}`);

  return [...new Set(codes)];

}

/** Each step's presses, after the preamble, as the codes of the build they are. */
export function heardCodes(built: Uint8Array, run: Run): string[][][] {

  const book = new CodeBook((name) => (name === 'built' ? built : undefined), ['built']);

  return run.steps
    .slice(1)
    .map((step) => step.presses.map((press) => storedCodes(book, press)));

}

/** Each step's presses, after the preamble, named by the document, two names of one code joined. */
export function heardNames(document: DefinedDocument, run: Run): string[][] {

  const codes = documentCodes(document);

  return run.steps
    .slice(1)
    .map((step) => step.presses.map((press) => namesOf(codes, press.frame.pulses).join(' or ')));

}

/** A step walked: every code it sends, and those whose order the walk is sure of, in that order, as `group.code`. */
export interface WalkedCodes {
  readonly sent: readonly string[];
  readonly heard: readonly string[];
}

/** What the walk of a build says each step sends. */
export function walkedCodes(c: Container, steps: readonly Step[]): WalkedCodes[] {

  const walked = walk(c, steps, OPTIONS);
  const code = (one: Parameters<typeof groupOf>[2]): string => `${groupOf(c, walked.remote, one)}.${one.code}`;

  return walked.steps.map((step) => ({
    sent: step.sent.map(code),
    heard: step.heard.map(code),
  }));

}

/**
 * Whether a step's presses are what the walk sends: each press one code the walk sends, every such code heard once,
 * and the codes whose order the walk is sure of heard in that order.
 */
export function asWalked(heard: readonly (readonly string[])[], walked: WalkedCodes): boolean {

  const left = [...walked.sent];
  const taken: string[] = [];

  for (const press of heard) {

    // A press matching two codes stored alike is taken by whichever of them the walk sends.
    const at = left.findIndex((one) => press.includes(one));
    if (at < 0) return false;

    taken.push(left[at]!);
    left.splice(at, 1);

  }

  const ordered = taken.filter((one) => walked.heard.includes(one));

  return left.length === 0 && JSON.stringify(ordered) === JSON.stringify(walked.heard);

}

/** The codes a build's action lists send, in order, `group.code`: each send of each list, following no call. */
export function listCodes(c: Container, lists: readonly number[]): string[] {

  const actions = c.actionLists() ?? [];

  return lists.flatMap((list) => (actions[list] ?? [])
    .filter((one) => one.opcode === SEND_INFRARED)
    .map((one) => `${one.operand >> 8}.${one.operand & 0xff}`));

}

/** One step of a start or an end as a build states it: a code as `group.code`, a pause in tenths of a second. */
export type Stated = string | number;

/**
 * An activity's start or end as the takeover reads it off a build: each step, a run of a sequence opened into its
 * steps, a code as the group of its device in the configuration and its place there.
 */
export function statedOf(
  c: Container,
  activity: string,
  which: 'start' | 'end',
): Stated[] {

  const takeover = beginTakeover(c);
  const found = takeover.activities.find((one) => one.name === activity);
  assert.ok(found !== undefined, `the build holds ${activity}`);

  const steps = found[which];
  assert.ok(steps !== 'not-read', `${activity}'s ${which} is read`);

  const groupOf = (device: number): number => {

    const label = takeover.devices[device]!.name?.replaceAll(' ', '_');
    const group = devices(c).find((one) => one.name === label)?.group;
    assert.ok(group !== undefined, `a group for ${label}`);

    return group;

  };

  return steps
    .flatMap((one: TakeoverActivityStep) => ('runs' in one ? one.runs : [one]))
    .map((one) => ('pause' in one ? one.pause : `${groupOf(one.device!)}.${one.code!}`));

}

/**
 * The steps of an activity's start or end in a document of the lab, by its name, a sequence opened into its steps, a
 * command as its device and name: what the document says, to hold `statedOf`'s reading of its build against.
 */
export function documentStepsOf(
  document: string,
  activity: string,
  which: 'start' | 'end',
): Stated[] {

  type Said = { device?: string; command?: string; pause?: number; sequence?: string };
  const read = documentOf(document) as unknown as {
    activities: { name: string; start?: Said[]; end?: Said[]; sequences?: { name: string; steps: Said[] }[] }[];
  };
  const found = read.activities.find((one) => one.name === activity)!;
  const opened = (one: Said): Said[] => (one.sequence === undefined
    ? [one]
    : found.sequences!.find((sequence) => sequence.name === one.sequence)!.steps);

  return (found[which] ?? [])
    .flatMap(opened)
    .map((one) => (one.pause !== undefined ? one.pause : `${one.device!} ${one.command!}`));

}

/** A record of a build: its first block and its held block, and the count of a press read off the two. */
export interface StoredRecord {
  readonly once: readonly Pulse[];
  readonly held: readonly Pulse[];
  readonly count: number | undefined;
}

/**
 * The record of a build whose opening frame `pulses` is: one code of the build, read whole, through the codec's own
 * readers of a record's pointers, its blocks and its count.
 */
export function recordOf(built: Uint8Array, pulses: readonly Pulse[]): StoredRecord {

  const book = new CodeBook((name) => (name === 'built' ? built : undefined), ['built']);
  const codes = new Set(book
    .match(pulses)
    .filter((one) => one.opening)
    .map((one) => `${one.group}.${one.code}`));
  assert.equal(codes.size, 1, 'one code of the build');

  const [group, code] = [...codes][0]!.split('.').map(Number);

  return recordAt(built, group!, code!);

}

/**
 * The record of a build at a place, `group.code`, read whole the way `recordOf` reads one. For a code whose opening
 * frame two records share, a long press version and the ordinary press of the same command, or a key's record and a
 * sequence's one block copy of it, where a frame cannot say which it is and the caller names the place.
 */
export function recordAt(
  built: Uint8Array,
  group: number,
  code: number,
): StoredRecord {

  const c: Container = parse(built);
  const address = irGroups(c)![group]!.addresses[code]!;
  const [once, held] = irHeaderPointers(c, address);
  const block = (pointer: number | undefined): Pulse[] => (pointer ? pulsesOfWords(irBlockWords(c, pointer)!) : []);

  return {
    once: block(once),
    held: block(held),
    count: irSendsPerPress(c, address),
  };

}

/** A block's length from its first mark, its lead in left out, in microseconds. */
export function fromFirstMark(block: readonly Pulse[]): number {

  const lead = block.findIndex((one) => one.mark);

  return lengthOf(block.slice(lead));

}

/** A block's lead in, the silence before its first mark, in microseconds: a record's own wait before it sends. */
export function leadInOf(block: readonly Pulse[]): number {
  return lengthOf(block.slice(0, block.findIndex((one) => one.mark)));
}

/** A block's frames as their numbers of durations: on an NEC code a frame 67 long and a repeat frame 3. */
export const shapes = (block: readonly Pulse[]): number[] => framesOfTrain(block).map((one) => one.length);

/** Microseconds as milliseconds to a tenth. */
export const ms = (us: number): number => Math.round(us / 100) / 10;

/** The moment the host heard a frame, in milliseconds. */
export const hostMs = (frame: { readonly at: string }): number => Date.parse(frame.at);

/** The average of the intervals between consecutive starts from `from` on, in the starts' unit. */
export function pace(starts: readonly number[], from: number): number {

  const intervals = starts
    .slice(from + 1)
    .map((one, at) => one - starts[from + at]!);

  return intervals.reduce((sum, one) => sum + one, 0) / intervals.length;

}

/** One infrared record as what it holds: its class, carrier, count of pointer groups and every block's words. */
export interface HeldRecord {
  readonly class: number | undefined;
  readonly periodNs: number | undefined;
  readonly onNs: number | undefined;
  readonly groups: number;
  readonly blocks: readonly (readonly number[] | null)[];
}

/** Every record of every infrared group of a build, by group and place, as what it holds. */
export function heldRecords(c: Container): HeldRecord[][] {
  return (irGroups(c) ?? []).map((group) => group.addresses.map((address) => {

    const carrier = irCarrier(c, address);
    const blocks = irHeaderPointers(c, address)
      .map((pointer) => (pointer === 0 ? null : irBlockWords(c, pointer) ?? null));

    return {
      class: irClass(c, address),
      periodNs: carrier?.periodNs,
      onNs: carrier?.onNs,
      groups: irGroupCount(c, address),
      blocks,
    };

  }));
}

/**
 * The committed write's journal beside a document, the one whose command line ends in the flag: a dry run beside it
 * writes a journal too, and one that never reached the remote leaves its own. **The first committed write**, the one
 * the bench run was made on: a document written to its unit again later, as the Harmony 650's and 700's were after
 * their firmware was installed, leaves a journal of its own beside it, and the build that write kept is in the lab
 * under the document's build name with that write's date after it, so the build kept under the plain name is still
 * the first write's. The names carry the moment, so they sort by it.
 */
export function committedJournal(document: string): string {

  const path = lab.imagePath(document)!;
  const found = readdirSync(dirname(path))
    .filter((one) => one.startsWith(`${basename(path)}.sync-`))
    .sort()
    .map((one) => readFileSync(join(dirname(path), one), 'utf8'))
    .filter((one) => one.split('\n')[0]!.endsWith(' --commit'));

  assert.ok(found.length > 0, 'a committed write');

  return found[0]!;

}

/** The moment the committed write stamped its build with, as its journal states it. */
export function stampOf(document: string): string {

  const stamp = /stamped (\S+)/.exec(committedJournal(document))?.[1];
  assert.ok(stamp !== undefined, 'the journal states the stamp');

  return stamp;

}

/** A device of a document as far as tuning reads it: its name, its commands and the setting on its input. */
interface TunedDevice {
  name: string;
  alwaysSendInput?: boolean;
  commands?: Record<string, { sending?: Record<string, number> }>;
}

/**
 * What a document tunes: each command's `sending` as `device command` and its values, and each device stating
 * `alwaysSendInput`, in the document's order.
 */
export function tuningsOf(document: unknown): { sending: [string, Record<string, number>][]; alwaysSendInput: string[] } {

  const devices = (document as { devices: TunedDevice[] }).devices;
  const sending = devices.flatMap((device) => Object
    .entries(device.commands ?? {})
    .filter(([, command]) => command.sending !== undefined)
    .map(([name, command]): [string, Record<string, number>] => [`${device.name} ${name}`, command.sending!]));
  const alwaysSendInput = devices
    .filter((device) => device.alwaysSendInput === true)
    .map((device) => device.name);

  return { sending, alwaysSendInput };

}

/**
 * A document with what it tunes taken out, and its description, which says what it is for: every command's `sending`,
 * a command left with nothing then, a device's commands left with none, and `alwaysSendInput`. Held against the
 * document a tuned one was made from, it shows the two differ in their tunings alone.
 */
export function untunedOf(document: unknown): unknown {

  const copy = structuredClone(document) as { about?: unknown; devices: TunedDevice[] };
  delete copy.about;

  for (const device of copy.devices) {

    delete device.alwaysSendInput;

    for (const [name, command] of Object.entries(device.commands ?? {})) {
      delete command.sending;
      if (Object.keys(command).length === 0) delete device.commands![name];
    }

    if (device.commands !== undefined && Object.keys(device.commands).length === 0) delete device.commands;

  }

  return copy;

}
