/**
 * Which modules of the released packages open a network connection, held to a list.
 *
 * A module opens one when it calls the platform's `fetch`, names `globalThis.fetch`, constructs a `WebSocket` or an
 * `XMLHttpRequest`, or imports one of Node's network modules. A module that is handed a way to fetch by its caller
 * and calls only that, as the codec's network archive does, opens nothing itself and is not on the list: the
 * application decides whether that fetch reaches anything.
 *
 * The sources are read with the compiler's parser, so a comment or a string that mentions `fetch(` is not a call,
 * a method named `fetch` is not the platform's, and `typeof fetch` is a type. Each check has a control.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const PACKAGES = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..');

/** The packages a release carries, as `bin/release-pack.ts` names them. */
const RELEASED = [
  'base',
  'usb',
  'config',
  'remote',
  'silhouettes',
] as const;

/** Node's modules that open a socket, with and without the `node:` prefix. */
const NETWORK_MODULES = new Set(['http', 'https', 'http2', 'net', 'tls', 'dgram']
  .flatMap((name) => [name, `node:${name}`]));

/** The globals a browser or Node offers for a connection, beside `fetch`. */
const NETWORK_GLOBALS = new Set(['WebSocket', 'XMLHttpRequest', 'EventSource']);

/** What in a source opens a connection, each as a short phrase; empty for a module that opens none. */
function connectionsIn(source: string): string[] {

  const found = ts.preProcessFile(source, true, true).importedFiles
    .map((file) => file.fileName)
    .filter((specifier) => NETWORK_MODULES.has(specifier))
    .map((specifier) => `imports ${specifier}`);

  const file = ts.createSourceFile(
    'module.ts',
    source,
    ts.ScriptTarget.Latest,
    true,
  );

  const visit = (node: ts.Node): void => {

    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'fetch') {
      found.push('calls fetch');
    }

    if (
      ts.isPropertyAccessExpression(node)
      && ts.isIdentifier(node.expression)
      && node.expression.text === 'globalThis'
      && (node.name.text === 'fetch' || NETWORK_GLOBALS.has(node.name.text))
    ) {
      found.push(`names globalThis.${node.name.text}`);
    }

    if (ts.isNewExpression(node) && ts.isIdentifier(node.expression) && NETWORK_GLOBALS.has(node.expression.text)) {
      found.push(`constructs ${node.expression.text}`);
    }

    ts.forEachChild(node, visit);

  };

  visit(file);

  return found;

}

/** Every TypeScript source under a folder, tests and declaration files aside. */
function sourcesUnder(directory: string): string[] {

  if (!existsSync(directory)) return [];

  const found: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) found.push(...sourcesUnder(path));
    else if (/\.(ts|tsx|mts)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) found.push(path);
  }

  return found;

}

test('the modules of the released packages that open a network connection are exactly those listed', () => {

  // The application must work with no server; a new user of the network is a decision.
  const LISTED = [
    // Logitech's firmware from archive.org, fetched when the application asks for it.
    'remote/src/firmwarefetch.ts',
    // Logitech's service, an optional import with the person's own login.
    'remote/src/myharmony.ts',
  ];

  const found = RELEASED
    .flatMap((name) => sourcesUnder(join(PACKAGES, name, 'src')))
    .filter((file) => connectionsIn(readFileSync(file, 'utf8')).length > 0)
    .map((file) => relative(PACKAGES, file).split(sep).join('/'))
    .sort();

  assert.deepEqual(found, LISTED);

});

test('the control: each way of opening a connection is found, and its look alikes are not', () => {

  assert.deepEqual(connectionsIn([
    "import { request } from 'node:https';",
    "import net from 'net';",
    "const reply = await fetch('https://example.org');",
    'const send = globalThis.fetch;',
    "const socket = new WebSocket('wss://example.org');",
    'const request = new XMLHttpRequest();',
  ].join('\n')), [
    'imports node:https',
    'imports net',
    'calls fetch',
    'names globalThis.fetch',
    'constructs WebSocket',
    'constructs XMLHttpRequest',
  ]);

  // The allowed forms: a fetch the caller hands in, a method named fetch, the type of fetch, and the words in a
  // comment or a string.
  assert.deepEqual(connectionsIn([
    'export function source(options: { readonly fetch: typeof fetch }) {',
    "  return { async fetch(url: string) { return options.fetch(url); } };",
    '}',
    "// const reply = await fetch('https://example.org');",
    "const text = \"new WebSocket('wss://example.org')\";",
    "import { readFileSync } from 'node:fs';",
  ].join('\n')), []);

  // And the scan read the released sources rather than nothing, of the packages the release script packs.
  const read = RELEASED.flatMap((name) => sourcesUnder(join(PACKAGES, name, 'src')));
  assert.ok(read.some((file) => file.endsWith(join('config', 'src', 'catalogue', 'network.ts'))));

  const script = readFileSync(join(PACKAGES, 'lab', 'bin', 'release-pack.ts'), 'utf8');
  const packed = [...script.matchAll(/^\s*(?:\{ )?name: '(\w+)'/gm)].map((match) => match[1]);
  assert.deepEqual(packed, [...RELEASED]);

});
