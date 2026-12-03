/**
 * What the Harmony 650's runs tests share, from an activity's Help, subscreens and three tuned commands to an activity's
 * start and end steps, keys chosen, a repeat count, a removal and learned codes: a run, a document and the monitor's log
 * by their lab names, the build kept beside a document, each heard press as the codes of the build it is, a step held to
 * the takeover walk of that build, the codes an action list sends, the frames the log holds inside each step, and those
 * frames split into presses by the silence between them.
 *
 * **A press is matched from its pulses against the build alone**, `CodeBook` over the one configuration, so the names
 * the monitor gave it at the bench take no part; a press is named again by the document's own definitions through
 * `documentcodes.ts`. **A step is held to the walk** as a set and an order: every code the walk sends is heard once and
 * nothing else is, and the codes whose order the walk is sure of, `heardOrder`, are heard in that order. A power off is
 * in the set and outside the order, as the walk has it, since where a power off falls against another device's code in
 * a switch varies from run to run on these remotes.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import type { Container, Pulse } from '@freeharmony-sdk/config/node';
import { SEND_INFRARED } from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';

import { CodeBook } from '../../src/irmonitor.ts';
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
