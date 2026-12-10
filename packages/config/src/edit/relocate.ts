/**
 * Make room in a container: shift everything at or above one offset, rewrite every field that
 * states a moved address, and restamp what a length change invalidates.
 *
 * **This is the write side of `growth.ts`, and deliberately nothing more.** The survey there
 * answers "what would a length change move"; this performs exactly that list and not one byte
 * else. The pointer census is the single source of what gets rewritten, so a reader added
 * tomorrow joins the rewrite by joining the census, and `growth.ts`'s own rule that every entry
 * is checked against the reader that produced it holds here too: a census refusal aborts the
 * relocation rather than producing a file with one stale field.
 *
 * **What it does not do is decide where an insertion is safe.** The bytes between structures are
 * mechanical; the choice of `at` is not. Inserting inside an implied chain, a picture's rows or a
 * screen program's instruction run, produces a file that parses and means something different, as
 * a device cloned into a configuration once showed: it passed both checksums and this codec's
 * parser with the infrared tables moved under pointers that still named the old place. So a
 * caller inserts at a stated boundary and the
 * corpus check in `test/edit/relocate.test.ts` is what demonstrates those boundaries hold. The floor
 * and ceiling here refuse the only offsets that are wrong for **every** caller: the header and
 * section table, whose layout is the format's own arithmetic, and the trailer.
 *
 * **`edit.ts` keeps refusing length changes and this does not weaken that.** A same length edit
 * must not accidentally take this road: the two are separate entry points on purpose, and nothing
 * in `edit.ts` calls this.
 *
 * **The six steps of a relocation**, kept here rather than in `reference/config-format/relocation.md`
 * because they describe this code rather than the format. The reference page
 * keeps the census, the costs and what no address protects; this is the procedure built on them.
 *
 * 1. **Decide the insertion point and get the cost from the census.** `insertionCost` in `growth.ts`
 *    answers in a fraction of a second per container, and the cheapest place is the top of the picture
 *    bank, where nothing above the cut is addressed.
 * 2. **Move the bytes.** Everything at or above the insertion point shifts by the delta; `relocate`.
 * 3. **Rewrite every address whose target moved.** Every census entry but base slot 2's two outward
 *    pointers is a candidate, and which of them moved is the comparison against the insertion point;
 *    `relocate`, out of `pointers` in `growth.ts`.
 * 4. **Reproduce every implied position.** The frame ones fall out of the container's arithmetic. The
 *    packed ones, a mode page list's second copy and base slot 15's group 9, need whatever produced their
 *    neighbour to produce them in the same pass. The chained ones are the dangerous set, because nothing
 *    says when a walk now lands one byte out. This is the caller's: `relocate` refuses only the offsets
 *    wrong for every caller, `relocationFloor` and the trailer.
 * 5. **Restamp `end_addr` and the trailer checksum**; `relocate`.
 * 6. **Verify by reading it back**, because nothing in steps 3 or 4 is checked by the format: a wrong
 *    address reads its neighbours rather than raising an error. `test/edit/relocate.test.ts` does this over the
 *    corpus; a writer does it again against the remote.
 *
 * Read only towards hardware, like everything in this package: the result is bytes in memory, and
 * what may ever be written to a remote is `packages/usb`'s rails' question, not this file's.
 */
import { u32 } from '../support/bytes.ts';
import {
  Container,
  END_MARKER_LENGTH,
  parse,
  TRAILER_CHECKSUM_OFFSET,
  trailerChecksum,
} from '../container/gspm.ts';
import { type Pointer, POINTER_WIDTH, pointers } from './growth.ts';
import { modeRecords } from '../container/sections.ts';
import { Writer } from '../container/emit.ts';

/** A refusal, named so a caller can tell a bad argument from a container the census disowns. */
export class RelocateError extends Error {}

/** One field the relocation rewrote, at its offset in the **new** blob, for the check to consume. */
export interface RewrittenField {
  at: number;
  /** The address now written there, which is the old target plus the delta. */
  to: number;
  /** The structure the field sits in, `coverage.ts`'s owner vocabulary via the census. */
  holder: string;
}

export interface Relocated {
  bytes: Uint8Array;
  /**
   * Every pointer field whose value changed, so a check can demand that the byte diff against the
   * shifted original is exactly this list plus the two restamps, and nothing else.
   */
  rewritten: RewrittenField[];
}

/** The largest address a three byte pointer can state, which a growth must not push one past. */
const POINTER_CEILING = 0xffffff;

/**
 * The lowest offset an insertion can go, which is **past the key table** and not merely past the
 * marker, and the corpus check is what established that rather than a reading: a parse reads the
 * key table at a fixed offset after the marker, so filler between the two would be read
 * as key records whatever the mode table's rewritten pointer says. The one place in the format where
 * a structure's position is stated by a pointer **and** demanded by arithmetic at once, which is why
 * it gets its own function rather than a constant.
 *
 * **Whose parse that is.** On the Harmony 600 0.2, 650 0.2 and 0.4 and 700 2.8 images no instruction
 * loading a literal loads the key table's offset, and mode 0 is reached through base slot 6. So
 * the floor is this codec's readers' demand, and the remote's is not shown either way: the Harmony One's
 * firmware half is unread, and no container with the key table elsewhere has been written.
 */
export function relocationFloor(c: Container): number {
  const content = c.markerOffset + END_MARKER_LENGTH;
  const keyRecord = (modeRecords(c) ?? [])
    .find((record) => c.blobOffsetOf(record.start) === content);
  return c.hasKeyTable && keyRecord !== undefined ? content + keyRecord.length : content;
}

/**
 * Insert `delta` bytes of `fill` at blob offset `at` and return a container that means the same.
 *
 * Everything below `at` keeps its bytes; everything at or above moves up by `delta`; every census
 * pointer whose target moved is rewritten to the new address; `end_addr` grows by `delta` and the
 * trailer checksum is recomputed last, over the finished bytes. The two outward pointers, base
 * slot 2's log area naming flash above the container, are deliberately untouched: they state
 * flash the container does not own, so no shift of the container moves what they name.
 *
 * `omitForTest` disables the rewrite of one census holder class and exists only so the corpus
 * check can prove it would notice: a file relocated with a class omitted is exactly the valid
 * looking wrong file a cloned device once produced, which is why the option's name says what it is for.
 */
export function relocate(
  c: Container,
  at: number,
  delta: number,
  options: { fill?: number; omitForTest?: string } = {},
): Relocated {

  const done = insertAll(
    c,
    [{ at, delta }],
    options,
  );

  return { bytes: done.bytes, rewritten: done.rewritten };

}

/** One insertion of `delta` bytes at blob offset `at`, counted in the blob as the insertions before it left it. */
export interface Insertion {
  at: number;
  delta: number;
}

/** What `relocateEach` produced: the bytes, and the census of the result. */
export interface RelocatedEach {
  bytes: Uint8Array;
  /**
   * `c`'s census carried through the insertions, every field at its place in the result and naming what it named
   * moved with it: the census of the result, which a further `relocateEach` on it may be handed instead of taking one.
   */
  census: Pointer[];
}

/**
 * **`relocate`, once per insertion and in order, with one census.** Each insertion's `at` is an offset in the blob as
 * the insertions before it left it, so a list of `relocate` calls becomes one call with the same numbers.
 *
 * Why it exists: a composer that inserts several pieces in a row, a mode with its table entry, its pool copies, its
 * page lists and its block, paid a census of the whole configuration and a copy of every byte for each piece, and the
 * census is the dearest step of a relocation. Here it is taken once and carried through the insertions by the rule
 * `relocate` itself applies: a field at or above an insertion moves up by its length, and so does the address it states
 * when what it names is at or above it. That is the census `relocate` would take of each result, because a relocation
 * returns a container that means the same, which `test/edit/relocate.test.ts` holds over the corpus.
 *
 * Each insertion is refused as `relocate` would refuse it, in the same order: a length that is not a positive whole
 * number, an offset outside the content, a census that disagrees with its readers (checked once, on `c`), a field the
 * insertion would split, and an address pushed past a `u24`. The result carries `end_addr` grown by every insertion
 * and the trailer checksum over the finished bytes with every hole zero, as the last of the `relocate` calls leaves it.
 *
 * `census`, when given, is `c`'s census already taken, usually the one an earlier call returned; what a caller wrote
 * into a hole since, a pointer of its own, it adds to the list itself.
 */
export function relocateEach(
  c: Container,
  insertions: readonly Insertion[],
  options: { census?: readonly Pointer[] } = {},
): RelocatedEach {

  const done = insertAll(
    c,
    insertions,
    options,
  );

  return { bytes: done.bytes, census: done.census };

}

/**
 * Where blob offset `offset` is after `insertions`, by the rule `relocate` moves a field and the address it states by:
 * an offset at or above an insertion moves up by its length.
 */
export function movedBy(insertions: readonly Insertion[], offset: number): number {
  return insertions.reduce((now, one) => (now >= one.at ? now + one.delta : now), offset);
}

/**
 * The one body of `relocate` and `relocateEach`: every insertion checked against the census as the ones before it left
 * it, the bytes laid out once, the fields whose target moved written with where it now is, and the two restamps.
 */
function insertAll(
  c: Container,
  insertions: readonly Insertion[],
  options: { fill?: number; omitForTest?: string; census?: readonly Pointer[] },
): { bytes: Uint8Array; rewritten: RewrittenField[]; census: Pointer[] } {

  // The floor is the first insertable byte of content, past the marker **and** past the key
  // table, per `relocationFloor`. Nothing below it moves, so it is the same before every insertion.
  // The ceiling allows an insertion immediately below the trailer and nowhere inside it.
  const floor = relocationFloor(c);
  let length = c.blob.length;
  let census: (Pointer & { moved: boolean })[] | undefined;
  for (const { at, delta } of insertions) {
    if (!Number.isInteger(at) || !Number.isInteger(delta) || delta <= 0) {
      throw new RelocateError(`a relocation inserts a positive whole number of bytes, not ${delta}`);
    }
    const ceiling = length - TRAILER_CHECKSUM_OFFSET;
    if (at < floor || at > ceiling) {
      throw new RelocateError(
        `insertion at ${at} is outside the content, which runs from ${floor} to ${ceiling}`);
    }

    // Taken after the first offset is checked, as `relocate` always took it, so a refusal names the same thing first.
    if (census === undefined) census = takenCensus(c, options.census);
    for (const p of census) {
      if (p.at < at && at < p.at + POINTER_WIDTH) {
        throw new RelocateError(
          `insertion at ${at} splits the ${p.holder} field at ${p.at}`);
      }
      if (p.lands !== undefined && p.lands >= at && p.target + delta > POINTER_CEILING) {
        throw new RelocateError(
          `${p.holder} would state 0x${(p.target + delta).toString(16)}, past a u24`);
      }
    }

    // A field's own position moves with the shift; whether its value moves is where it points. A field the control
    // test leaves alone keeps the address it held, and so names what it named before.
    for (const p of census) {
      if (p.at >= at) p.at += delta;
      if (p.lands === undefined || p.lands < at) continue;
      if (options.omitForTest !== undefined && p.holder === options.omitForTest) continue;
      p.target += delta;
      p.lands += delta;
      p.moved = true;
    }
    length += delta;
  }

  const bytes = laidOut(c.blob, insertions, options.fill ?? 0);
  const rewritten: RewrittenField[] = [];
  for (const p of census ?? []) {
    if (!p.moved) continue;
    bytes.set(new Writer(POINTER_WIDTH).u24(p.target).bytes, p.at);
    rewritten.push({ at: p.at, to: p.target, holder: p.holder });
  }

  // The two restamps a growth invalidates, `restamps` in growth.ts: `end_addr` first, because the
  // checksum runs over it. The end marker's own position after the section table is untouched,
  // since it moves only when the slot count changes, which is per architecture and never a growth.
  const grown = insertions.reduce((sum, one) => sum + one.delta, 0);
  bytes.set(new Writer(4).u32(u32(c.blob, 4) + grown).bytes, 4);
  bytes.set(new Writer(2).u16(trailerChecksum(bytes)).bytes,
            bytes.length - TRAILER_CHECKSUM_OFFSET);

  const carried = (census ?? []).map((p) => ({
    at: p.at,
    target: p.target,
    lands: p.lands,
    holder: p.holder,
    names: p.names,
  }));

  return { bytes, rewritten, census: carried };

}

/** `c`'s census to carry through insertions, a copy of `given` or one taken now and refused where it disagrees. */
function takenCensus(c: Container, given: readonly Pointer[] | undefined): (Pointer & { moved: boolean })[] {

  if (given !== undefined) return given.map((p) => ({ ...p, moved: false }));

  const refusals: string[] = [];
  const census = pointers(c, refusals);
  if (refusals.length > 0) {
    throw new RelocateError(`the census disagrees with its readers: ${refusals[0]}`);
  }

  return census.map((p) => ({ ...p, moved: false }));

}

/**
 * `blob` with `fill` inserted for each insertion in turn, copied once: the pieces of the result in order, each a run
 * of the blob's bytes or a hole, an insertion going in front of whatever stood at its offset, as `relocate` puts it.
 */
function laidOut(blob: Uint8Array, insertions: readonly Insertion[], fill: number): Uint8Array {

  type Piece = { from: number; to: number } | { hole: number };
  const span = (piece: Piece): number => ('hole' in piece ? piece.hole : piece.to - piece.from);
  const pieces: Piece[] = [{ from: 0, to: blob.length }];
  for (const { at, delta } of insertions) {
    let start = 0;
    let k = 0;
    while (k < pieces.length && start + span(pieces[k] as Piece) <= at) {
      start += span(pieces[k] as Piece);
      k += 1;
    }
    const piece = pieces[k];
    if (piece !== undefined && at > start && !('hole' in piece)) {
      // The offset falls inside a run of the blob: the run splits around the hole.
      const cut = piece.from + (at - start);
      pieces.splice(
        k,
        1,
        { from: piece.from, to: cut },
        { hole: delta },
        { from: cut, to: piece.to },
      );
    } else {
      pieces.splice(k, 0, { hole: delta });
    }
  }

  const total = pieces.reduce((sum, piece) => sum + span(piece), 0);
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const piece of pieces) {
    if ('hole' in piece) bytes.fill(fill, offset, offset + piece.hole);
    else bytes.set(blob.subarray(piece.from, piece.to), offset);
    offset += span(piece);
  }

  return bytes;

}

/**
 * Remove `count` bytes at blob offset `at` and return a container that means the same, less them.
 *
 * **`relocate`'s mirror, and it exists for one structure first**: a one page screen deadens the two
 * page turn keys with entries in its mode record's own tagged list, 598 of 598 one page modes of the
 * six Harmony One containers, 531 of them both null, and a menu that grows to a second page has to lose
 * them or its second page cannot be reached. Rebinding them to something else instead would be a
 * list no compiled configuration carries, so the entries are cut, which is a length change that
 * shrinks.
 *
 * The same census does the work, in the other direction: everything above the cut moves down by
 * `count`, every pointer landing above it is rewritten, `end_addr` shrinks and the checksum is
 * recomputed last. **What it refuses is what makes a cut unsafe and an insertion never is**: a
 * pointer field inside the removed bytes, since the field itself would vanish, and a pointer landing
 * inside them, since the thing it names would. A pointer landing exactly on `at + count` is fine and
 * moves to `at`. Like `relocate`, the choice of `at` is the caller's: cutting through an implied
 * chain produces a file that parses and means something else, so a caller cuts whole entries at a
 * stated boundary and its own check is what shows the readers agree afterwards.
 *
 * **`wholeFields` lets a pointer field go when it lies wholly inside the cut**, for a caller cutting a whole
 * instruction that holds one: a text drawn by reference, `SCREEN_TEXT_AT`, is six bytes whose last three
 * point at another text's glyphs, and cutting the instruction takes its pointer with it and leaves nothing
 * naming anything that moved. A field the cut only overlaps is still refused, and so is a pointer landing
 * inside the cut, either way. Needed for the Harmony One's colour buttons, whose words Logitech's compiles
 * draw by reference, 360 of 424; a screen entry showing an icon or nothing has its words cut the same way,
 * `entrylooks.ts`.
 */
export function excise(c: Container, at: number, count: number, options: { wholeFields?: boolean } = {}): Relocated {
  if (!Number.isInteger(at) || !Number.isInteger(count) || count <= 0) {
    throw new RelocateError(`a cut removes a positive whole number of bytes, not ${count}`);
  }
  const floor = relocationFloor(c);
  const ceiling = c.blob.length - TRAILER_CHECKSUM_OFFSET;
  if (at < floor || at + count > ceiling) {
    throw new RelocateError(
      `a cut of ${count} at ${at} is outside the content, which runs from ${floor} to ${ceiling}`);
  }

  const refusals: string[] = [];
  const census = pointers(c, refusals);
  if (refusals.length > 0) {
    throw new RelocateError(`the census disagrees with its readers: ${refusals[0]}`);
  }
  const end = at + count;
  const inside = (p: { at: number }): boolean => p.at >= at && p.at + POINTER_WIDTH <= end;
  for (const p of census) {
    if (p.at < end && p.at + POINTER_WIDTH > at && !(options.wholeFields === true && inside(p))) {
      throw new RelocateError(`a cut of ${count} at ${at} removes the ${p.holder} field at ${p.at}`);
    }
    if (p.lands !== undefined && p.lands >= at && p.lands < end) {
      throw new RelocateError(
        `a cut of ${count} at ${at} removes what the ${p.holder} field at ${p.at} names`);
    }
  }

  const bytes = new Uint8Array(c.blob.length - count);
  bytes.set(c.blob.subarray(0, at), 0);
  bytes.set(c.blob.subarray(end), at);

  const rewritten: RewrittenField[] = [];
  for (const p of census) {
    // A field the cut took with it, `wholeFields`, is gone and has nothing to rewrite.
    if (p.lands === undefined || p.lands < end || inside(p)) continue;
    const fieldAt = p.at >= end ? p.at - count : p.at;
    bytes.set(new Writer(POINTER_WIDTH).u24(p.target - count).bytes, fieldAt);
    rewritten.push({ at: fieldAt, to: p.target - count, holder: p.holder });
  }

  bytes.set(new Writer(4).u32(u32(c.blob, 4) - count).bytes, 4);
  bytes.set(new Writer(2).u16(trailerChecksum(bytes)).bytes,
            bytes.length - TRAILER_CHECKSUM_OFFSET);

  return { bytes, rewritten };
}

/** What `rebase` produced: the moved bytes, the fields it rewrote, and the ones it left alone. */
export interface Rebased extends Relocated {
  /** The flash address the bytes are now linked for. */
  base: number;
  /**
   * Fields naming flash outside the container, left exactly as they were, since moving a container
   * does not move what it names elsewhere: base slot 2's log area on the Harmony 600, 650 and 700
   * containers, and on the Harmony 300 and 350 that plus thirteen base slot 5 entries such as
   * `0x7F0082`, which are not addresses at all. A caller writing the result somewhere else decides
   * whether that flash is still right there.
   */
  outward: { at: number; target: number; holder: string }[];
}

/**
 * Link a container for another flash address without moving a byte of it: every census pointer
 * landing inside the container moves by the difference, `end_addr` moves with them, and the trailer
 * checksum is recomputed last.
 *
 * **Why it is needed.** A container states absolute flash addresses, so one built for one place is
 * wrong anywhere else. The Harmony 650's status screen library, the container its firmware package
 * carries, is linked for `0x020000`, and written unchanged at the configuration's `0x030000` every
 * one of its addresses pointed sixty four kilobytes short, which the writer's read back refused.
 * Placing a container where it was not built is the whole of what this does.
 *
 * **The same census as `relocate`**, which is what makes the two agree on what an address is: an
 * insertion moves the pointers landing above it, a rebase moves all of them, so a reader that joins
 * the census joins both.
 *
 * **It checks its own result and refuses rather than return one it cannot vouch for**: the input has
 * to pass its own checks, and the output has to parse at the new base, pass them too, and have every
 * census field on the same byte naming the same byte. That is only as complete as the census, so a
 * kind of pointer the census does not know would pass it; what reads the result, the section claims,
 * the screen text and the keys, is the check that does not share the census's blind spots, and the
 * tests hold both. The input check is what refuses every Harmony 890 file in the lab,
 * none of which passes its own checks, and whose census reads differently at another base.
 */
export function rebase(c: Container, base: number, options: { omitForTest?: string } = {}): Rebased {
  if (!Number.isInteger(base) || base <= 0 || base > POINTER_CEILING) {
    throw new RelocateError(`a container is linked for a positive three byte address, not ${base}`);
  }
  if (!c.allChecksPass) throw new RelocateError('a container that fails its own checks cannot be vouched for at another base');
  const delta = base - c.flashBase;
  const refusals: string[] = [];
  const census = pointers(c, refusals);
  if (refusals.length > 0) {
    throw new RelocateError(`the census disagrees with its readers: ${refusals[0]}`);
  }
  const bytes = new Uint8Array(c.blob);
  const rewritten: RewrittenField[] = [];
  const outward: Rebased['outward'] = [];
  for (const p of census) {
    if (p.lands === undefined) {
      outward.push({ at: p.at, target: p.target, holder: p.holder });
      continue;
    }
    if (options.omitForTest !== undefined && p.holder === options.omitForTest) continue;
    const to = p.target + delta;
    if (to <= 0 || to > POINTER_CEILING) {
      throw new RelocateError(`${p.holder} would state 0x${to.toString(16)}, outside a u24`);
    }
    bytes.set(new Writer(POINTER_WIDTH).u24(to).bytes, p.at);
    rewritten.push({ at: p.at, to, holder: p.holder });
  }
  bytes.set(new Writer(4).u32(u32(c.blob, 4) + delta).bytes, 4);
  bytes.set(new Writer(2).u16(trailerChecksum(bytes)).bytes,
            bytes.length - TRAILER_CHECKSUM_OFFSET);
  // The control test leaves a kind of field out on purpose to see what notices, so it skips this.
  if (options.omitForTest === undefined) {
    const after = parse(bytes);
    if (after.flashBase !== base) {
      throw new RelocateError(`the result parses at 0x${after.flashBase.toString(16)}, not 0x${base.toString(16)}`);
    }
    if (!after.allChecksPass) throw new RelocateError('the result fails its own checks');
    const landings = (x: Container): string => pointers(x).map((p) => `${p.holder}@${p.at}>${p.lands}`).join();
    if (landings(after) !== landings(c)) throw new RelocateError('a census field lands somewhere else after the move');
  }
  return { bytes, rewritten, base, outward };
}
