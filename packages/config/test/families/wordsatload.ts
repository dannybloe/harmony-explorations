/**
 * **The words a family's module reads when it loads**, for the test that holds every screen family to asking its
 * words at the moment it draws them, `test/families/language.test.ts`. A word read into a constant when its module loads
 * is the language spoken then, English, whatever a document states, so a build in another language would draw it in
 * English and report nothing. Found with the compiler's own parser: a member read off the family's words outside every
 * function, arrow function, method and accessor.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

/** The members of `words` a source reads outside every function, each as `line: member`, in the order met. */
export function wordsReadAtLoad(source: string, words: string): string[] {

  const file = ts.createSourceFile('load.ts', source, ts.ScriptTarget.Latest, true);
  const read: string[] = [];

  const visit = (node: ts.Node, inFunction: boolean): void => {
    const inside = inFunction || ts.isFunctionLike(node);
    if (!inside && ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === words) {
      read.push(`${file.getLineAndCharacterOfPosition(node.getStart()).line + 1}: ${node.name.text}`);
    }
    ts.forEachChild(node, (child) => visit(child, inside));
  };
  visit(file, false);

  return read;

}

/** Every word the TypeScript files of `folder` read off `words` when they load, by file; `skip` left out. */
export function wordsReadAtLoadIn(folder: string, words: string, skip: readonly string[]): Record<string, string[]> {

  const out: Record<string, string[]> = {};
  const files = readdirSync(folder)
    .filter((name) => name.endsWith('.ts') && !skip.includes(name))
    .sort();

  for (const name of files) {
    const read = wordsReadAtLoad(readFileSync(join(folder, name), 'utf8'), words);
    if (read.length > 0) out[name] = read;
  }

  return out;

}
