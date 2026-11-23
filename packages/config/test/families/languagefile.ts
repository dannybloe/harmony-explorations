/**
 * **What a compiled family's builders ask of its language file**, for the tests that hold each family's file to its
 * builders, `harmony-one/onewords.test.ts` and `harmony-600-650-700/words.test.ts`.
 *
 * A builder takes a word as a member of the family's words, `ONE_WORDS.back` or `FOUR_SLOT_WORDS.offTitle`, so the keys
 * the builders ask are the members read off that name in the family's sources. They are found with the compiler's own
 * parser, as property accesses in code, so a name in a comment or a string is not taken for a word asked.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

/** The members of `words` a source reads, by name, in the order met. */
export function keysAsked(source: string, words: string): string[] {

  const file = ts.createSourceFile('asked.ts', source, ts.ScriptTarget.Latest, true);
  const asked: string[] = [];

  const visit = (node: ts.Node): void => {
    if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === words) {
      asked.push(node.name.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);

  return asked;

}

/**
 * Every member of `words` the TypeScript files of `folder` read, each with the files that read it; the language
 * files themselves, the shape and its languages, `skip`, are left out, since they state the words rather than ask them.
 */
export function keysAskedIn(folder: string, words: string, skip: readonly string[]): Map<string, string[]> {

  const out = new Map<string, string[]>();
  const files = readdirSync(folder)
    .filter((name) => name.endsWith('.ts') && !skip.includes(name))
    .sort();

  for (const name of files) {
    for (const key of keysAsked(readFileSync(join(folder, name), 'utf8'), words)) {
      const by = out.get(key) ?? [];
      if (!by.includes(name)) by.push(name);
      out.set(key, by);
    }
  }

  return out;

}

/**
 * Every text a language's words give, as a person reads them: each word, each line of a block, and what a word
 * composed with a name gives for a sample name. For the check that a language is written in Latin letters.
 */
export function textsOf(words: object): string[] {

  const out: string[] = [];
  const add = (value: unknown): void => {
    if (typeof value === 'string') out.push(value);
    else if (typeof value === 'function') out.push(String(value('Sample 7')));
    else if (Array.isArray(value)) value.forEach(add);
  };
  Object.values(words).forEach(add);

  return out;

}

/**
 * Whether a text is in Latin letters: every letter of the Latin script, besides digits, punctuation, symbols and the
 * plain space. Decision 49 takes languages written so and no other.
 */
export function inLatinLetters(text: string): boolean {
  return /^[\p{Script=Latin}\p{Nd}\p{P}\p{S} ]*$/u.test(text);
}
