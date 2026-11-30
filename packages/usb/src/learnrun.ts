/**
 * One learn on a unit of the bench, as a function a script and an application call: the unit refused before
 * anything opens unless the library names it, the remote's version and identity read and judged, what the session
 * would send said in words, and, when the caller commits, the session run and its reports turned into a capture.
 *
 * **Why a library function and not a script alone**: the same reason as every write path here, the `architecture`
 * skill. The list of units is the library's, a caller supplies only what is its own, the unit's record, the open
 * and where the lines go, and the whole run can be driven against a fake transport, which is how it is tested.
 *
 * **What lets a commit through** is `assertLearnAllowed`, applied by `HarmonyRemote.learnCode` to each of the
 * session's two reports: `HARMONY_ENABLE_WRITES=1` and `HARMONY_LEARN=1`, the unit, and a build the session was read
 * in. Its refusal at the start is reported as the run's refusal, and the remote never entered a session.
 */
import { readVersion } from './protocol.ts';
import { RailError, assertUnitIsPermitted } from './rails.ts';
import { HarmonyRemote } from './remote.ts';
import { captureOfReports, LearnError } from './learn.ts';
import type { LearnCapture, LearnOptions, LearnSession } from './learn.ts';
import type { Transport } from './transport.ts';
import { TransportError } from './transport.ts';

/**
 * The units a learn may be run on, by the name of their record, each with the model and the skin its version block
 * has to state. One unit: the Harmony 650 of the bench, the model the session was read for on its 0.2 build.
 *
 * @privateRemarks
 * The library's list, as `FILE_FAMILY_UNITS` and the configuration writer's are, so a script reads this rather than
 * keeping a copy. A unit added here is a line beside the decision that permits it.
 */
export const LEARN_UNITS: Readonly<Record<string, { readonly model: string; readonly skin: number }>> = {
  h650: { model: 'Harmony 650', skin: 72 },
};

/** What a caller has for one learn. */
export interface LearnRun {
  /** The name of the unit's record; refused unless it is a key of `LEARN_UNITS`. */
  readonly unit: string;
  /** The unit's identity block as recorded. */
  readonly permittedUnit: Uint8Array;
  /** Opens the remote; called once, after the label has passed. */
  readonly open: () => Promise<Transport>;
  /** Run the session. Without it the run reads and says what it would send, and sends nothing that is not a read. */
  readonly commit: boolean;
  /** Where every line of the run's account goes, the journal a caller keeps. */
  readonly line: (text: string) => void;
  /** Passed on to the session. */
  readonly session?: LearnOptions;
}

/** What one learn came to. */
export interface LearnRunResult {
  readonly firmware: string;
  readonly skin: number;
  /** Absent on a dry run, and when the transport refused the start. */
  readonly session?: LearnSession;
  /** Present when the session's reports made a capture. */
  readonly capture?: LearnCapture;
  /** Why there is no capture, when a session ran or was refused. */
  readonly refusal?: string;
}

/** A refusal before the session, with the reason in words. */
export class LearnRunRefused extends Error {}

const hex = (bytes: Uint8Array, count: number): string => [...bytes.subarray(0, count)]
  .map((b) => b.toString(16).padStart(2, '0'))
  .join(' ');

/**
 * One learn on the unit `run.unit` names. Throws `LearnRunRefused` for a label outside `LEARN_UNITS`, before
 * anything opens, and for a remote that is not that unit or not that model, before anything but a read is sent.
 */
export async function learnOneCode(run: LearnRun): Promise<LearnRunResult> {

  const unit = Object.hasOwn(LEARN_UNITS, run.unit) ? LEARN_UNITS[run.unit] : undefined;

  if (unit === undefined) {
    throw new LearnRunRefused(
      `${run.unit} is not a unit a learn may be run on; the library names ${Object.keys(LEARN_UNITS).join(', ')}`,
    );
  }

  const remote = new HarmonyRemote(await run.open(), { architecture: 14 });

  try {
    const version = readVersion(await remote.getVersion());
    run.line(`firmware ${version.firmware}, skin ${version.skin}`);

    if (version.skin !== unit.skin) {
      throw new LearnRunRefused(
        `the remote states skin ${version.skin}, and ${run.unit} is a ${unit.model}, skin ${unit.skin}`,
      );
    }

    const identityBlock = await remote.readUnitIdentity();

    try {
      assertUnitIsPermitted({ identityBlock, permittedUnit: run.permittedUnit });
    } catch (error: unknown) {
      throw new LearnRunRefused(error instanceof Error ? error.message : String(error));
    }

    run.line(`the unit on the cable is the recorded ${run.unit}`);
    run.line('a learn sends 70, reads the reports until a key is pressed at the receiver and a moment after, '
      + 'then sends 80 and reads until f0 70; nothing else is sent while the session is open');

    if (!run.commit) {
      run.line('nothing sent: a dry run sends only reads');

      return { firmware: version.firmware, skin: version.skin };
    }

    let session: LearnSession;

    try {
      session = await remote.learnCode({ permittedUnit: run.permittedUnit }, {
        ...run.session,
        onStep: (step) => {
          run.line(`session: ${step}`);
          run.session?.onStep?.(step);
        },
        onReport: (report) => {
          run.line(`report ${hex(report, 8)} ... last byte ${report[report.length - 1]}`);
          run.session?.onReport?.(report);
        },
      });
    } catch (error: unknown) {
      // The rail refuses at the start, before anything is sent; the transport's refusal is the second line behind
      // it, met only by a session whose report was not authorised. Either way the remote never entered a session.
      if (!(error instanceof RailError) && !(error instanceof TransportError)) throw error;

      const by = error instanceof RailError ? 'the learn rail' : 'the transport';
      const refusal = `${by} refused the start, so the remote never entered a session: ${error.message}`;
      run.line(refusal);

      return {
        firmware: version.firmware,
        skin: version.skin,
        refusal,
      };
    }

    run.line(`session ended: ${session.ending}, ${session.reports.length} learn reports, `
      + `${session.other.length} other reports`);

    if (session.ending !== 'heard') {
      return {
        firmware: version.firmware,
        skin: version.skin,
        session,
        refusal: session.ending,
      };
    }

    try {
      const capture = captureOfReports(session.reports);
      run.line(`carrier ${capture.carrierHz} Hz, ${(capture.durations.length + 1) / 2} flashes, `
        + `quiet after at least ${capture.quietAfterUs} us${capture.cutInAFlash ? ', stopped in a flash' : ''}`);
      run.line(`durations ${capture.durations.join(' ')}`);

      return {
        firmware: version.firmware,
        skin: version.skin,
        session,
        capture,
      };
    } catch (error: unknown) {
      if (!(error instanceof LearnError)) throw error;

      run.line(`no capture: ${error.message}`);

      return {
        firmware: version.firmware,
        skin: version.skin,
        session,
        refusal: error.message,
      };
    }
  } finally {
    await remote.close();
  }

}
