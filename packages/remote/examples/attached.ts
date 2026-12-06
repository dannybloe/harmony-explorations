// The remote on the cable, to a document for it: listed without opening it,
// its model answered from the number it reports, and a document created for
// that model. A module and not a program, since running it would list what is
// attached: the examples' test calls `documentForAttached` with a pretend list
// in place of `listAttached`.
import { recipe, type Recipe } from '@freeharmony-sdk/config';
import {
  listAttached,
  type ListedRemote,
} from '@freeharmony-sdk/remote/adopt';

/** The remote found, and the empty document made for its model. */
export interface Started {
  readonly listed: ListedRemote;
  readonly document: Recipe;
}

/**
 * A document for the one remote on the cable. `listAttached` opens nothing:
 * each remote it lists comes with its model, the number it reports, its
 * firmware, and which function of the USB package opens it.
 */
export async function documentForAttached(
  list: () => Promise<ListedRemote[]> = listAttached,
): Promise<Started> {

  const attached = await list();

  if (attached.length !== 1) {

    const message = `${attached.length} remotes are attached; attach one`;

    throw new Error(message);
  }

  const listed = attached[0]!;

  // A remote whose model is not known yet says why, in a sentence for the
  // person: a Harmony 300 before it is adopted, a remote of another protocol,
  // a number no model has.
  if (listed.model === undefined) {
    throw new Error(listed.message);
  }

  // `opener` names the function that opens the remote, given its path,
  // `found.path`, for a read or an adoption. A document needs neither: its
  // model is the one the listing answered.
  const document = recipe.create(listed.model.recipeModel);

  return { listed, document };

}
