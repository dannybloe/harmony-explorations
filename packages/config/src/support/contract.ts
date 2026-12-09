/**
 * The refusal of a function that is in the contract and not built yet.
 *
 * **Why a function that only refuses exists at all.** The outside an application builds on is fixed before the
 * inside is complete, so that an application can be written against the whole of it while the libraries are filled
 * in per remote. A name that is missing cannot be called, imported or type checked against; a name that refuses can,
 * and its refusal says what is not built yet, so an application shows "not yet" from the same call it will later get
 * an answer from.
 *
 * **It is not the refusal of a model.** A model that cannot do something is refused as not on that model; this is
 * thrown where nothing is behind the name yet for the model asked about. A function leaves this state by being built,
 * never by a caller catching the error and working around it.
 */

/**
 * A function of the contract that nothing is behind yet, by its name.
 *
 * **The sentence is what an application may show a person**, so it says what is not built yet and no more.
 */
export class NotBuiltError extends Error {
  /**
   * What is not built yet, as an application asked for it: the function as it is called, `recipe.setKey`,
   * `findDevices`, `syncDocument`, and where only a part of it waits, that part and the model after it,
   * `recipe.setFavourites for the Harmony One`.
   */
  readonly contract: string;

  constructor(contract: string) {
    super(`${contract} is not built yet`);
    this.name = 'NotBuiltError';
    this.contract = contract;
  }
}

/** Refuse as a function of the contract that is not built: `return notBuilt('recipe.setKey')`. */
export function notBuilt(contract: string): never {
  throw new NotBuiltError(contract);
}
