// Write matrix/index.html: the release matrix as one self contained, read only file.
//
//   node matrix/build.mjs [--data matrix/matrix.json] [--out matrix/index.html]
//
// The file opens straight from disk, with no server, so it can be looked at anywhere or handed on.
// Everything is inlined: the style sheet, the data, the library and the page's code. It shows the same
// view as the served page and no editing controls, because there is nothing it could save a change
// to; page.mjs sees the inlined data and switches editing off by itself.
//
// The inlined script and style are pinned by a content security policy in a meta element, by their
// SHA-256, so the file runs exactly the code it was built with and loads or contacts nothing else.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** The two tags of page.html that are replaced, written exactly as they stand there. */
export const STYLE_TAG = '<link rel="stylesheet" href="page.css">';
export const SCRIPT_TAG = '<script type="module" src="page.mjs"></script>';

/** page.mjs's one import, which is dropped because the library is inlined right before the page. */
const LIBRARY_IMPORT = /^import\s*\{[^}]*\}\s*from\s*'\.\/lib\.mjs';[ \t]*\n/m;

function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('base64');
}

function replaceOnce(text, search, replacement, what) {
  const first = text.indexOf(search);
  if (first === -1 || text.indexOf(search, first + 1) !== -1) {
    throw new Error(`page.html has to hold ${what} exactly once, as ${search}`);
  }
  // A function as the replacement, so a "$" in the inlined code is not read as a pattern.
  return text.replace(search, () => replacement);
}

/**
 * Put the page together from its parts. Pure, so a test can build without writing anything.
 * Throws rather than produce a page that would break: an inlined text that could close its own
 * element early, a library line left as `export` or `import`, a page with a second import.
 */
export function buildPage({ html, css, lib, page, data }) {
  // The library's exports become plain declarations, wrapped below.
  const library = lib.replace(/^export /gm, '');
  if (/^\s*(export|import)\b/m.test(library)) {
    throw new Error('lib.mjs has an import or an export that is not at the start of a line as "export ".');
  }

  const matches = page.match(new RegExp(LIBRARY_IMPORT.source, 'gm')) || [];
  if (matches.length !== 1) throw new Error('page.mjs has to import from ./lib.mjs exactly once.');
  const pageCode = page.replace(LIBRARY_IMPORT, '');
  if (/^\s*import\b/m.test(pageCode)) throw new Error('page.mjs may import nothing but ./lib.mjs.');

  // The library runs inside a function of its own and hands back exactly the names the page imports,
  // so its private helpers cannot collide with a name in the page, as they could if both shared one
  // scope. The names come from the page's own import line, which keeps the two lists one list.
  const names = matches[0].slice(matches[0].indexOf('{') + 1, matches[0].indexOf('}'))
    .split(',').map((name) => name.trim()).filter(Boolean);
  if (names.some((name) => !/^[A-Za-z_$][\w$]*$/.test(name))) {
    throw new Error('page.mjs imports from ./lib.mjs by plain names only, with no "as".');
  }
  const imported = `{ ${names.join(', ')} }`;
  const script = `\nconst ${imported} = (() => {\n${library}\nreturn ${imported};\n})();\n${pageCode}\n`;
  if (/<\/script/i.test(script) || /<!--/.test(script)) {
    throw new Error('The page code holds "</script" or "<!--", which would end the inlined script early.');
  }
  if (/<\/style/i.test(css)) throw new Error('page.css holds "</style", which would end the inlined style early.');

  // Parse to check, then write compact; every "<" is escaped so the data cannot close its element.
  const json = JSON.stringify(JSON.parse(data)).replace(/</g, '\\u003c');

  const style = `\n${css}`;
  const policy = [
    "default-src 'none'",
    `script-src 'sha256-${sha256(script)}'`,
    `style-src 'sha256-${sha256(style)}'`,
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');

  let out = replaceOnce(html, STYLE_TAG,
    `<meta http-equiv="Content-Security-Policy" content="${policy}">\n<style>${style}</style>`,
    'the style sheet link');
  out = replaceOnce(out, SCRIPT_TAG,
    `<script type="application/json" id="matrix-data">${json}</script>\n<script type="module">${script}</script>`,
    'the page script tag');
  return out;
}

function parseArguments(argv) {
  const options = { data: path.join(HERE, 'matrix.json'), out: path.join(HERE, 'index.html') };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const value = argv[index + 1];
    if ((argument === '--data' || argument === '--out') && value) {
      options[argument.slice(2)] = path.resolve(value);
      index += 1;
    } else {
      throw new Error(`Unknown argument ${argument}. Use --data FILE and --out FILE.`);
    }
  }
  return options;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const options = parseArguments(process.argv.slice(2));
    const read = (name) => fs.readFileSync(path.join(HERE, name), 'utf8');
    const text = buildPage({
      html: read('page.html'),
      css: read('page.css'),
      lib: read('lib.mjs'),
      page: read('page.mjs'),
      data: fs.readFileSync(options.data, 'utf8'),
    });
    fs.writeFileSync(options.out, text, 'utf8');
    console.log(`Wrote ${options.out}. Open it in a browser; it needs no server and shows the matrix read only.`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
