/**
 * A run of the Harmony 300 or 350 read as the sends of the file it ran: which record each frame heard is, with its
 * toggle bit as stated or flipped, and which frames belong to one send. The Philips television's codes are RC6, whose
 * toggle bit alternates from one press to the next, and the remote keeps each record's code both ways, its pointer
 * groups 0 and 3, `reference/config-format/infrared-records.md`; the monitor's own code book reads the first alone, so a
 * flipped frame is matched here against both.
 *
 * Shared by the run tests of the family that hear the Philips: `heldinput300.test.ts` and
 * `tuned-commands-300-runs.test.ts`.
 */
import { irGroups, type Container, type Pulse } from '@freeharmony-sdk/config/node';
import { irBlockWords, irHeaderPointers, pulsesOfWords } from '@freeharmony-sdk/config/internal';

import { framesOfTrain, sameFrame } from '../../src/irmonitor.ts';

/** Where the remote keeps a record's code as stated and with its toggle bit flipped: its pointer groups 0 and 3. */
export const AS_STATED = 0;
export const FLIPPED = 3;

/** A record's first block, as stated or flipped, cut into its frames. */
export function blockFrames(c: Container, group: number, code: number, slot: number): Pulse[][] {

  const pointer = irHeaderPointers(c, irGroups(c)![group]!.addresses[code]!)[slot];
  const words = pointer ? irBlockWords(c, pointer) : undefined;

  return words === undefined ? [] : framesOfTrain(pulsesOfWords(words));

}

/** One send heard: the frames of one record's block, the codes it can be, and which way the toggle bit went. */
export interface HeardSend {
  readonly codes: string[];
  readonly frames: number;
  readonly flipped: boolean;
  readonly pulses: (readonly Pulse[])[];
}

/**
 * A step's frames as the sends of the file they are. A frame is every record whose block holds a frame of its shape,
 * either way; a frame joins the send before it where a record of both holds more frames than that send has, and once
 * all are read a send of several frames is a record whose block holds exactly as many.
 */
export function sendsOf(c: Container, frames: readonly (readonly Pulse[])[]): HeardSend[] {

  const groups = irGroups(c)!;
  const stored = groups.flatMap((group, at) => group.addresses.flatMap((_, code) => [AS_STATED, FLIPPED]
    .map((slot) => ({
      key: `${at}.${code}`,
      flipped: slot === FLIPPED,
      frames: blockFrames(c, at, code, slot),
    }))));
  const count = new Map(stored.map((one) => [one.key, one.frames.length]));
  const out: { codes: Set<string>; frames: number; flipped: boolean; pulses: (readonly Pulse[])[] }[] = [];

  for (const pulses of frames) {

    const matching = stored.filter((one) => one.frames.some((frame) => sameFrame(frame, pulses)));
    const last = out.at(-1);
    const shared = last === undefined ? [] : [...last.codes]
      .filter((key) => matching.some((one) => one.key === key) && count.get(key)! > last.frames);

    if (last !== undefined && shared.length > 0) {
      last.codes = new Set(shared);
      last.frames += 1;
      last.pulses.push(pulses);
      continue;
    }

    out.push({
      codes: new Set(matching.map((one) => one.key)),
      frames: 1,
      flipped: matching.length > 0 && matching.every((one) => one.flipped),
      pulses: [pulses],
    });

  }

  return out.map((one) => ({
    ...one,
    codes: [...one.codes].filter((key) => one.frames === 1 || count.get(key) === one.frames),
  }));

}
