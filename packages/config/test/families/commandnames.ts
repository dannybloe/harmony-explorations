/**
 * **Naming a built record by a device's own commands**, for the tests that hold a family's maps to what its build binds:
 * the Harmony One's, `harmony-one/onerecipemaps.test.ts`, and the Harmony 600, 650 and 700's,
 * `harmony-600-650-700/recipemaps.test.ts`. A key's press sends a record of a device's group; which command that record
 * is, is read here from the device's carried definition and the record's own bytes, never from the composer that built
 * it, so the build side of those comparisons does not ask the code it is checked against.
 *
 * **How a record is named**: every command of the definition whose once block is the record's word for word, from its
 * first mark, so a lead in of silence does not decide a match; and where no command's block is the record's, every
 * command whose stated frame value the record decodes to. A code several commands state, catalogue synonyms, names all
 * of them, which those tests count apart.
 */
import { type Container, irFrame, statedCode } from '../../src/node.ts';
import { blockOfStatedCode, irBlockWords, irHeaderPointers, IR_PULSE_MARK } from '../../src/internal.ts';
import { compiledBlockWords } from '../../src/build.ts';

/** A block as marks and silences from its first mark, so a lead in of silence does not decide a match. */
function fromFirstMarkWords(pairs: readonly { mark: boolean; us: number }[]): string {
  let k = 0;
  while (k < pairs.length && !(pairs[k] as { mark: boolean }).mark) k += 1;
  return pairs.slice(k).map((p) => `${p.mark ? 'm' : 's'}${p.us}`).join(',');
}

/** A built record's once block, spelt as `fromFirstMarkWords` spells it. */
function recordWords(c: Container, record: number): string | undefined {
  const once = irHeaderPointers(c, record)[0];
  if (once === undefined || once === 0) return undefined;
  const words = irBlockWords(c, once);
  if (words === undefined) return undefined;
  return fromFirstMarkWords(words.filter((w) => w !== 0).map((w) => ({ mark: (w & IR_PULSE_MARK) !== 0, us: w & 0x7fff })));
}

/** A command's once block as its code states it, built and spelt the same way. */
function codeWords(keycode: string): string | undefined {
  const block = blockOfStatedCode(keycode, undefined, 'once');
  if (block === undefined) return undefined;
  return fromFirstMarkWords(compiledBlockWords(block, 0).map((p) => ({ mark: p.mark, us: p.microseconds })));
}

/**
 * The names of a record of one device: every command of its carried definition whose once block is the record's word
 * for word, and where none is, every command whose stated frame value the record decodes to.
 */
export function namer(c: Container, commands: readonly { name: string; keycode: string }[]): (record: number) => Set<string> {
  const byWords = new Map<string, Set<string>>();
  const byValue = new Map<string, Set<string>>();
  for (const command of commands) {
    const words = codeWords(command.keycode);
    if (words !== undefined) byWords.set(words, (byWords.get(words) ?? new Set()).add(command.name));
    const value = statedCode(command.keycode)?.frames[0]?.value.toString(16);
    if (value !== undefined) byValue.set(value, (byValue.get(value) ?? new Set()).add(command.name));
  }
  return (record) => {
    const words = recordWords(c, record);
    const named = words === undefined ? undefined : byWords.get(words);
    if (named !== undefined && named.size > 0) return named;
    const value = irFrame(c, record)?.value.toString(16);
    return value === undefined ? new Set() : byValue.get(value) ?? new Set();
  };
}
