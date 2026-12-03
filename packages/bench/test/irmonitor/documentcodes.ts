/**
 * A heard frame named by a document's own definitions, for the runs tests that hold a bench run against the document
 * the remote was synced with.
 *
 * **Why a reading of its own beside the monitor's names.** The monitor names a frame from the configurations on the
 * bench's list and from Logitech's catalogue, which can name a code by another configuration's device or not at all; a
 * runs test wants the name the document gives the code it sent. A document carries every device's definition, each
 * command a keycode, and the protocol definitions those keycodes are written in, so the codec's one reading of a
 * catalogue command, `waveformOfArchiveCommand`, renders each command as the configuration stores it. A frame is named
 * by every command whose first frame it is, as the monitor matches one, `sameFrame`: the same number of durations,
 * each within the receiver's tolerance once the receiver's bias at the command's carrier is taken out, the carrier its
 * protocol definition states.
 *
 * **The toggle bit both ways.** A family with a toggle bit is stored twice, as stated and with the bit flipped, and the
 * remote alternates between the two, so each command is rendered both ways and a name says which way it was heard.
 *
 * A command the reading declines is left out, so it names no frame, as the monitor leaves out a Touch command its
 * renderer declines.
 */
import { waveformOfArchiveCommand, type ArchiveProtocol, type Pulse } from '@freeharmony-sdk/config/node';

import { framesOfTrain, sameFrame } from '../../src/irmonitor.ts';

/** The part of a document this reads: each device's name and definition, and the protocol definitions. */
export interface DefinedDocument {
  readonly devices: readonly {
    readonly name: string;
    readonly definition: { readonly commands: readonly { readonly name: string; readonly keycode: string }[] };
  }[];
  readonly protocols: readonly Readonly<Record<string, unknown>>[];
}

/** One command of a document, rendered: its device, its name, which way its toggle bit went and its first frame. */
export interface DocumentCode {
  readonly device: string;
  readonly command: string;
  readonly flipped: boolean;
  readonly frame: readonly Pulse[];
  /** The carrier its protocol definition states, in hertz, for the receiver's bias at it. */
  readonly carrierHz: number;
}

/** Every command of every device of `document` the codec renders, both ways where the bit can flip. */
export function documentCodes(document: DefinedDocument): DocumentCode[] {

  const protocols = new Map(document.protocols.map((one) => [String(one['name']), one as unknown as ArchiveProtocol]));
  const out: DocumentCode[] = [];

  for (const device of document.devices) {
    for (const command of device.definition.commands) {

      // The family a keycode names, `G:family:`, and its definition among the document's.
      const family = /^G:([^:]+):/.exec(command.keycode)?.[1];
      const protocol = family === undefined ? undefined : protocols.get(family);
      if (protocol === undefined) continue;

      for (const flipped of [false, true]) {

        const sent = waveformOfArchiveCommand(protocol, command.keycode, {
          asStored: true,
          toggleFlipped: flipped,
        });
        if ('refusal' in sent) continue;

        const frame = framesOfTrain(sent.once)[0];
        if (frame === undefined) continue;

        out.push({
          device: device.name,
          command: command.name,
          flipped,
          frame,
          carrierHz: protocol.carrierHz,
        });

      }

    }
  }

  return out;

}

/** The codes `pulses` is the first frame of. */
export function codesOf(codes: readonly DocumentCode[], pulses: readonly Pulse[]): DocumentCode[] {
  return codes.filter((one) => sameFrame(one.frame, pulses, one.carrierHz));
}

/** The names a frame has in a document, `device command`, each once, in the document's order. */
export function namesOf(codes: readonly DocumentCode[], pulses: readonly Pulse[]): string[] {
  return [...new Set(codesOf(codes, pulses).map((one) => `${one.device} ${one.command}`))];
}
