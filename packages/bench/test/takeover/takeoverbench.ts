/**
 * What the two takeover bench tests share beside the model, `takeovermodel.ts`: walking a test's steps on a file, the
 * form two files' sends are compared in, and the expectation the monitor will meet for a code.
 *
 * A step is the keys a person presses, as the instruction prints them, and the presses the model walks for them; a
 * screen key that only moves between screens sends nothing and has no press. Within a step each press is heard after
 * the one before it, since a person presses one key at a time, and a power off is judged in All Off alone: where a
 * power off falls against another device's input in a switch varies from run to run on these remotes.
 */
import { devices, irGroups, type Container } from '@freeharmony-sdk/config/node';
import { irBlockWords, irHeaderPointers } from '@freeharmony-sdk/config/internal';

import { CodeBook, type HeardFrame } from '../../src/irmonitor.ts';
import type { Expectation, RunPress } from '../../src/irsession.ts';
import { heardOrder, TakeoverRemote, type ModelOptions, type Press, type Sent } from './takeovermodel.ts';

/** One step of a bench test after its preamble. */
export interface Step {
  /** The keys pressed, in order, in the words the instruction uses. */
  readonly keys: readonly string[];
  readonly presses: readonly Press[];
}

/** A step walked on one file: every code each press queues, and the codes a run is held to, in the order heard. */
export interface Walked {
  readonly presses: readonly (readonly Sent[])[];
  readonly sent: readonly Sent[];
  readonly heard: readonly Sent[];
}

/** Every step walked on one file, from the state the configuration seeds. */
export function walk(
  c: Container,
  steps: readonly Step[],
  options: ModelOptions = {},
): { remote: TakeoverRemote; steps: Walked[] } {

  const remote = new TakeoverRemote(c, options);

  const walked = steps.map((step) => {

    const perPress = step.presses.map((press) => remote.press(press));
    const heard = perPress.flatMap((sent, at) => {
      const allOff = 'allOff' in step.presses[at]!;
      return heardOrder(sent, (one) => one.kind !== 'power-off' || allOff);
    });

    return { presses: perPress, sent: perPress.flat(), heard };

  });

  return { remote, steps: walked };

}

/** A send as two files are compared: the device's name, the number the code spells, and why it is sent. */
export function spelled(remote: TakeoverRemote, sent: Sent): string {

  const device = remote.takeover.devices[sent.device]!;

  return `${device.name} ${device.stored[sent.code]!.number ?? `code ${sent.code}`} ${sent.kind}`;

}

/** A device's infrared group in the container, found by the label the configuration spells its name with. */
export function groupOf(c: Container, remote: TakeoverRemote, sent: Sent): number {

  const label = remote.takeover.devices[sent.device]!.name?.replaceAll(' ', '_');
  const group = devices(c).find((one) => one.name === label)?.group;
  if (group === undefined) throw new Error(`no group for ${label}`);

  return group;

}

/**
 * **What the monitor will name a code**, as the expectation a run is held to: the code as the configuration `config` on
 * the bench's list stores it, `code` in `group`, named by its device and by its catalogue command where the catalogue
 * gives that name to one code of the device. A code the catalogue does not name, or names for two codes of the device,
 * is expected by its number in that configuration, which the monitor reports for every frame it matches. Undefined
 * where the configuration holds no such code, so the monitor cannot match it.
 */
export function expectationOf(
  book: CodeBook,
  config: string,
  c: Container,
  group: number,
  code: number,
): Expectation | undefined {

  const named = book.storedName(config, group, code);
  if (named === undefined) return undefined;

  const { device, command } = named;
  const twice = irGroups(c)![group]!.addresses
    .filter((_, one) => book.storedName(config, group, one)?.command === command)
    .length > 1;

  return command === undefined || twice ? { device, code, config } : { device, command };

}

/** A code by its bytes: the words of its three blocks, which is what a receiver can hear of it and more. */
export function codeBytes(c: Container, group: number, code: number): string {

  const address = irGroups(c)![group]!.addresses[code]!;

  return irHeaderPointers(c, address)
    .map((pointer) => (pointer ? (irBlockWords(c, pointer) ?? []).join(',') : '-'))
    .join('|');

}

/**
 * **A press as the monitor would report a frame of a code** that `config` stores as `code` in `group`, `atMs` into the
 * step: matched to that code alone, with the device and the command the book names it by. For a control that judges
 * what a file sends through the bench's own `judge`, with no receiver.
 */
export function pretendPress(
  book: CodeBook,
  config: string,
  group: number,
  code: number,
  atMs: number,
): RunPress {

  const stored = book.storedName(config, group, code);
  const frame: HeardFrame = {
    seq: atMs,
    at: '',
    gapUs: undefined,
    pulses: [],
    number: undefined,
    bits: undefined,
    matches: stored === undefined ? [] : [{
      config,
      device: stored.device,
      group,
      code,
      command: stored.command,
      repeat: false,
      opening: true,
      stored: [],
    }],
    guesses: [],
    repeatOf: undefined,
    bare: false,
    unreadable: false,
    compare: undefined,
  };

  return { frame, repeats: 0, atMs };

}

/** A press's codes in the order the model says they go out: by when their device is free, then as queued. */
export function inSendingOrder(press: readonly Sent[]): Sent[] {
  return [...press].sort((a, b) => a.earliest - b.earliest || a.queued - b.queued);
}
