/**
 * **Our record put into a configuration**, decisions 48 and 52: the bytes `encodeOurRecord` gives, placed in base slot 0 after
 * Logitech's name tree, and every address and the trailer written again around them.
 *
 * **By the frame, not by a relocation.** The configuration is taken apart into the pieces `layOutContainer` puts back,
 * `takeApart`, the record goes in as base slot 0's second piece, after the tree, and the frame lays the whole out
 * again: base slot 1 lands on the byte after the record, every later address moves with it, and the end address and
 * the trailer checksum are computed over the result. Taking apart and laying out again gives every build of ours back
 * byte for byte, on the Harmony One, the Harmony 600, 650 and 700 and the Harmony 300 and 350, which
 * `test/families/ourrecord.test.ts` holds, so the record is the only difference the step makes.
 *
 * Generic: it names no remote and asks nothing of a family. Which configurations may carry a record is the families'
 * question, `Family.recordReadOn`, and the build's, `families/fromrecipe.ts`.
 */
import { parse } from '../container/gspm.ts';
import { OurRecordError, ourRecordExtent } from '../container/ourrecord.ts';
import { LayoutError, layOutContainer, takeApart } from './frame.ts';

/**
 * The configuration `bytes` with `record` in base slot 0, after the name tree. Refuses, with `OurRecordError`, a
 * configuration that carries a record already, and with `LayoutError` one whose base slot 0 is not a table the frame
 * lays out.
 */
export function withOurRecord(bytes: Uint8Array, record: Uint8Array): Uint8Array {
  const c = parse(bytes);
  if (ourRecordExtent(c) !== undefined) throw new OurRecordError('the configuration carries a record of ours already');

  const layout = takeApart(c);
  const tree = layout.sections[0];
  if (tree === undefined || tree.head.length === 0) {
    throw new LayoutError('the configuration has no name tree to put a record after');
  }
  tree.head.push({ bytes: record, refs: [], owner: 'slot-0-record' });

  return layOutContainer(layout).bytes;

}
