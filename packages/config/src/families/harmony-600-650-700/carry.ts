/**
 * **A screen's look read off a configuration once and carried from screen to screen**, for a composer of the Harmony
 * 600, 650 and 700 that adds several screens in a row through `appendMode`.
 *
 * What a screen is drawn with, its pictures, its fonts, its spelling and the inline homes its texts point at, is the
 * same on every screen such a composer adds, but the configuration it is read off is a new one after each screen, so
 * read again it costs a walk of every picture and program for each screen, which was most of a build's time. Carried
 * instead: each screen's insertions move every address the look holds by the arithmetic a relocation moves things by,
 * `movedBy`, and the runs the screen's own program draws inline join the homes, `withModeHomes`. Both are what reading
 * the look again off the result gives, since adding a mode changes no picture, font or glyph and no program but its
 * own. Whatever a look holds that is not an address, a font, a width, a spelling, stays as it was read; a look reads
 * those off the configuration it was read from, which nothing changes after.
 */
import type { Container } from '../../container/gspm.ts';
import { type Insertion, movedBy } from '../../edit/relocate.ts';
import { type AppendModeOptions, appendModeMoved, type ModeBlock, type ModeProgram } from '../../shared/modes.ts';
import { inlineHomes, type KeyMapEntry, movedHomes, withModeHomes } from './chrome.ts';

/** A look, the configuration's inline homes and the base its addresses are counted from, all as read or carried. */
export interface CarriedLook<L> {
  readonly look: L;
  readonly flashBase: number;
  readonly homes: ReadonlyMap<string, number>;
}

/** How a kind of look is read off a configuration, and how every address it holds is moved. */
export interface LookCarrier<L> {
  readonly read: (c: Container) => L;
  /** `look` with each address it holds passed through `moved`; what is not an address is kept. */
  readonly move: (look: L, moved: (address: number) => number) => L;
}

/** `carrier`'s look read off `c`, with the configuration's inline homes. */
export function readLook<L>(carrier: LookCarrier<L>, c: Container): CarriedLook<L> {
  return {
    look: carrier.read(c),
    flashBase: c.flashBase,
    homes: inlineHomes(c),
  };
}

/** `carried` once the insertions `moves` have been made. */
function movedLook<L>(carrier: LookCarrier<L>, carried: CarriedLook<L>, moves: readonly Insertion[]): CarriedLook<L> {

  const { flashBase } = carried;
  const moved = (address: number): number => flashBase + movedBy(moves, address - flashBase);

  return {
    look: carrier.move(carried.look, moved),
    flashBase,
    homes: movedHomes(carried.homes, flashBase, moves),
  };

}

/**
 * **`appendMode` with a carried look**: mode `mode` added to `current`, its programs built by `programsFor` from the
 * look as it stands in the configuration they are placed in, and the look carried past the mode. `programsFor` is
 * handed that configuration too, for a screen drawn some other way that the look still has to be carried past.
 * `carried` is the look as it stands in `current`, or undefined to read it off `current` now.
 */
export function appendModeWithLook<L>(
  current: Container,
  carried: CarriedLook<L> | undefined,
  carrier: LookCarrier<L>,
  mode: number,
  own: readonly KeyMapEntry[],
  lists: readonly Uint8Array[],
  programsFor: (look: L, homes: ReadonlyMap<string, number>, here: Container) => ModeBlock | ModeProgram[],
  options: AppendModeOptions = {},
): { container: Container; carried: CarriedLook<L> } {

  const start = carried ?? readLook(carrier, current);
  const placed = appendModeMoved(
    current,
    mode,
    own,
    lists,
    (here, _headAt, moves) => {
      const now = movedLook(carrier, start, moves);
      return programsFor(now.look, now.homes, here);
    },
    options,
  );
  const after = movedLook(carrier, start, placed.moves);
  const next = {
    ...after,
    homes: withModeHomes(after.homes, placed.container, mode),
  };

  return { container: placed.container, carried: next };

}
