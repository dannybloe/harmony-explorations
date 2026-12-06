/**
 * **What is attached, and the model a document is made for**: one route from a remote on the cable, or a skin it
 * reported, or a document, to everything an application needs to start work on it.
 *
 * Before this an application went from the cable to a document through two enumerations, `skinId`, two openers,
 * `profileFor`, `capabilitiesOf` with a key written by hand and the registry's `chooseByModel`, and each route failed
 * for some model: the Harmony 300, 350 and Touch have no record in the model table, a European printing's name is not
 * its model's, and a document created by name states no skin. Here it is two calls:
 *
 * * `listAttached`, every remote on the cable as enumeration finds it, opening none: its model, its skin, its firmware
 *   where its product string states it, and which of the USB package's openers opens it. **Enumerating is not
 *   opening** (`CLAUDE.md`): it asks the operating system what is attached and nothing more.
 * * `remoteModel`, by a skin or a document or a model's name: the codec's answer, `capabilitiesOf`, which carries the
 *   model `recipe.create` takes and the drawing of the remote's face, with this package's answer beside it, whether the
 *   SDK adopts and writes the model through a record, `adoptionAnswer`.
 *
 * **Why here and on `./adopt`.** The model's abilities are the codec's and the cable is the USB package's, which
 * cannot import the codec, so the join sits in the package that stands on both. Whether a model is adopted and
 * written through a record is this package's question, answered by `adoptionAnswer` beside the sync, and asking it
 * loads the sync's module, which loads the codec's Node entry; the main entry stays without that, so a reading
 * application that imports it alone supplies no fonts process wide. `./adopt` already carries what an application
 * needs for a user's own remote, and this is the step before it.
 */
import { capabilitiesOf, type BenchModelKey, type ModelAsked, type ModelCapabilities } from '@freeharmony-sdk/config';
import {
  firmwareStateOfProduct,
  listFileBasedRemotes,
  listHarmony,
  listTunnelledRemotes,
  skinId,
  type FirmwareState,
  type FoundRemote,
} from '@freeharmony-sdk/usb';

import { adoptionAnswer, type AdoptionAnswer } from './sync.ts';

/**
 * A model as `remoteModel` answers it: what the codec states of it, `capabilitiesOf`, among it `recipeModel`, the model
 * `recipe.create` takes, and `silhouette`, the drawing of its face; and `adoption`, whether the SDK adopts it and
 * writes it through a record, and if not why, asked by the skin of `recipeModel`.
 */
export interface RemoteModel extends ModelCapabilities {
  readonly adoption: AdoptionAnswer;
}

/**
 * **The model a remote is**, by the skin it reported, by a document, by a model's name with or without its skin, or by
 * its key: the codec's answer, `capabilitiesOf`, with whether the SDK adopts and writes it through a record. Undefined
 * where the codec answers nothing, a skin or a name of no model the SDK states abilities for; a name and a skin of two
 * different models are refused, `ModelMismatchError`.
 *
 * **A skin is taken as the printing it names.** Skin 78 is the Harmony 300's US printing, which nothing builds for,
 * and is answered undefined; it is also the skin every Harmony 300 enumerates with, whatever its printing, which
 * `listAttached` knows and says, since there the skin came off the cable.
 */
export function remoteModel(asked: ModelAsked): RemoteModel | undefined {

  const capabilities = capabilitiesOf(asked);
  if (capabilities === undefined) return undefined;

  // Asked by the skin the document is made for, as a sync judges an adopted remote, with no firmware build: a build is
  // a remote's, read when it is adopted, and the answer without one is the model's.
  const adoption = adoptionAnswer({ skin: capabilities.recipeModel.skin });

  return {
    ...capabilities,
    adoption,
  };

}

/** Which function of `@freeharmony-sdk/usb` opens a remote: the command protocol's or the file protocol's. */
export type RemoteOpener =
  | 'openHarmony'
  | 'openFileBasedRemote';

/** One remote on the cable, as `listAttached` finds it. */
export interface ListedRemote {
  /** What enumeration reports of it, unchanged: the product id and path an opener is given among it. */
  readonly found: FoundRemote;
  /**
   * The opener that opens it, given `{ path: found.path }`: `openHarmony` for the Harmony One, 600, 650, 665, 700 and
   * the older remotes of the command protocol, `openFileBasedRemote` for the Harmony 300, 350 and Touch; undefined for
   * a remote this library does not open, `message` saying why.
   */
  readonly opener: RemoteOpener | undefined;
  /** The skin its descriptor states, `skinId` of its release, or undefined where it states none that reads. */
  readonly skin: number | undefined;
  /**
   * The firmware its product string states, `firmwareStateOfProduct`: the mode it is in, and its version against the
   * newest Logitech names. Undefined where the string states none. A version block read once the remote is open is the
   * reading to prefer for a remote `openHarmony` opens.
   */
  readonly firmware: FirmwareState | undefined;
  /** The model's own name, "Harmony One", where the skin names one; for a Harmony 300 before it is read too. */
  readonly name: string | undefined;
  /**
   * The model, `remoteModel` of its skin, the model a document for it is made for among it, `recipeModel`; undefined
   * where the skin names none the SDK states abilities for, or names the model and not its printing, `message`
   * saying which.
   */
  readonly model: RemoteModel | undefined;
  /**
   * Whether the SDK adopts it and writes it through a record, by the skin it enumerates with, `adoptionAnswer`: there
   * also where `model` is not, for a Harmony 300 adopted before its printing is known.
   */
  readonly adoption: AdoptionAnswer;
  /** Why `opener` or `model` is missing, in a sentence for the person whose remote it is. */
  readonly message?: string;
}

/**
 * **The skins enumeration reports for every printing of a model**, which so name the model and not the printing: every
 * Harmony 300's descriptor states 78, the US printing's skin, where a European remote's own identity file states 79,
 * `reference/remotes/harmony-300/usb.md`. Which printing it is, and so the drawing and the model a document is made
 * for, is known once it is read: its adoption record states it.
 */
const BUS_SKINS_OF_EVERY_PRINTING: Readonly<Record<number, BenchModelKey>> = {
  78: 'harmony-300',
};

/** One remote found by a list, judged: its opener, skin, firmware, model and adoption, and why where one is missing. */
function listed(found: FoundRemote, opener: RemoteOpener | undefined): ListedRemote {

  const skin = found.release === undefined ? undefined : skinId(found.release);
  const firmware = firmwareStateOfProduct(found);
  const adoption = adoptionAnswer({ skin });
  const base = {
    found,
    opener,
    skin,
    firmware,
    adoption,
  };

  if (opener === undefined) {
    // The tunnelled family: Harmonys of another protocol over USB, which no opener here speaks.
    return {
      ...base,
      name: undefined,
      model: undefined,
      message: 'this remote speaks another protocol over USB, which this library does not open',
    };
  }

  const everyPrinting = skin === undefined ? undefined : BUS_SKINS_OF_EVERY_PRINTING[skin];

  if (everyPrinting !== undefined) {

    const name = capabilitiesOf(everyPrinting)?.name;

    return {
      ...base,
      name,
      model: undefined,
      message: `a ${name} says which of its printings it is only once it is read: adopt it, and the skin its `
        + 'record states gives the model a document is made for',
    };
  }

  const model = skin === undefined ? undefined : remoteModel(skin);

  if (model === undefined) {

    const which = skin === undefined ? 'this remote states no skin' : `this library knows no model of skin ${skin}`;

    return {
      ...base,
      name: undefined,
      model: undefined,
      message: `${which}, so it is listed and nothing is made for it`,
    };
  }

  return {
    ...base,
    name: model.name,
    model,
  };

}

/**
 * **Every Harmony on the cable, without opening any**: per remote its model, its skin, its firmware where its product
 * string states it, which opener opens it, and whether the SDK adopts and writes it. Over the three lists of the USB
 * package that name a Harmony, the command protocol's, the file protocol's and the tunnelled family's, in that order;
 * a remote waiting in its processor's bootloader is not listed, since that enumeration does not say it is a Harmony.
 *
 * Enumeration only: each list asks the operating system what is attached, and nothing here sends a remote a byte.
 * Opening one is the caller's next step, with the opener named and the remote's path.
 */
export async function listAttached(): Promise<ListedRemote[]> {

  const command = await listHarmony();
  const file = await listFileBasedRemotes();
  const tunnelled = await listTunnelledRemotes();

  return [
    ...command.map((found) => listed(found, 'openHarmony')),
    ...file.map((found) => listed(found, 'openFileBasedRemote')),
    ...tunnelled.map((found) => listed(found, undefined)),
  ];

}
