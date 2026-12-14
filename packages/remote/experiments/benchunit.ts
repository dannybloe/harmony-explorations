/**
 * **Which bench unit is on the cable, before a write with no record is handed the remote**: the bench's own rail for
 * `write-config.ts --no-record`, beside the script that runs it.
 *
 * **Why the bench needs one and the library does not.** A write with no record, `UnrecordedConfigWrite`, writes any
 * remote of the document's model, after a check of its model and its firmware alone, so the library says nothing about
 * which unit it is. The bench has a unit it must never write, the everyday Harmony One, which `CLAUDE.md` forbids
 * through any door, and it has no unit record for that reason. So the script names a bench unit by its label, and this
 * reads the identity block off the remote and holds it to that unit's record in the lab before the library opens the
 * remote for itself: a unit with no record, the everyday One among them, and a unit other than the one named are each
 * refused with the remote closed and nothing sent but reads.
 *
 * The comparison is the rail's own, `assertUnitIsPermitted`, the one every write's permission is held to, so a block
 * that tells no unit apart is refused here as well.
 */
import { RailError, unitIdentityFromText, type HarmonyRemote } from '@freeharmony-sdk/usb';
import { assertUnitIsPermitted } from '@freeharmony-sdk/usb/rails';

/** What `openTheBenchUnit` takes. */
export interface BenchUnit {
  /** The bench unit's label, as in the lab's `units/`. */
  readonly label: string;
  /** That unit's record as the lab keeps it, or undefined where the lab holds none. */
  readonly recorded: string | undefined;
  /** Where its record belongs, for the refusal's words. */
  readonly where: string;
  /** Open the one remote attached. */
  readonly open: () => Promise<{ readonly remote: HarmonyRemote; readonly productId: number }>;
}

/**
 * Open the remote and refuse it unless it is the bench unit named, by its identity block against the lab's record:
 * the leftovers drained, the version read, which tells the remote its architecture and so where its identity block
 * is, and the identity block read and compared. Reads only. Resolves with the remote as `open` gave it, for the write
 * to open as it always does; refuses with a `RailError` with the remote closed.
 */
export async function openTheBenchUnit(unit: BenchUnit): Promise<{ readonly remote: HarmonyRemote; readonly productId: number }> {

  const { label, recorded, where } = unit;

  // No record, no write: the everyday Harmony One has none, so it ends here before anything is opened.
  if (recorded === undefined) {
    throw new RailError(`the lab holds no unit record for ${label}, ${where}, so nothing can say the remote on the `
      + 'cable is that bench unit; the bench writes its own units only');
  }

  const permittedUnit = unitIdentityFromText(recorded);
  const opened = await unit.open();
  const { remote } = opened;

  try {

    await remote.drainLeftovers();
    await remote.getVersion();

    const identityBlock = await remote.readUnitIdentity();

    assertUnitIsPermitted({ identityBlock, permittedUnit });

  } catch (error) {
    await remote.close();
    throw error instanceof RailError
      ? new RailError(`the remote on the cable is not ${label}: ${error.message}`)
      : error;
  }

  return opened;

}
