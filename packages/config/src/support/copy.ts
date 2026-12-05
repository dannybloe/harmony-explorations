/**
 * **A copy of plain data that shares nothing with what it was made from.**
 *
 * A document, a library entry and a Harmony Touch's sync documents are plain data by definition: records, lists,
 * texts, numbers, true, false and null, the things JSON writes. So a copy through JSON loses nothing of them, and
 * every object in it is new, which is what a change relies on: it returns a document of its own, and whoever holds
 * the document it was given never sees the change in theirs.
 *
 * **One copy of the helper**, for the toolkit, the library and the Harmony Touch's composers alike: a helper each
 * module keeps for itself is as many places a rule about copying has to be remembered.
 *
 * **What it is not for**: anything that is not plain data. A value JSON does not write, `undefined` in a record, a
 * `Uint8Array`, a `Map`, a date, is dropped or turned into something else, silently. Bytes are copied with `slice`.
 *
 * Generic: nothing here is true of one remote and not another.
 */

/** A copy of plain data through JSON: equal to `value`, and sharing no object with it. */
export function copyOf<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
