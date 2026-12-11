/**
 * **A build made once and kept on disk**, for the tests that only look at what a build gave.
 *
 * **Why.** A whole configuration built from a document takes seconds, and the tests that look at one each built
 * their own: every test file is a process of its own, so a build kept in a file's memory is made again by the next
 * file, and the same reference setup was built in a dozen of them. `builtOnce` answers "what this build gives" from
 * a folder on disk and runs the build only where the folder holds no answer, so one run of the tests builds each
 * document once, and the run after it builds none.
 *
 * **It knows nothing of what is built.** The caller hands over the build as a function, everything the result
 * depends on as plain data, `inputs`, and where the code the build runs through is: its workspace and the names of
 * the packages in it, `packages`. The kit stands below the packages that build, so it could not name a builder if it
 * wanted to.
 *
 * **A kept answer that is out of date would hide the regression a test exists to catch**, so the key holds
 * everything the result depends on, and is wider wherever that is in doubt:
 *
 * * the inputs, written out value for value: a member left out and one stated as undefined are two keys, and a value
 *   that is no plain data, a function or an object of a class, is refused, since nothing of it could be compared;
 * * the code, as a hash over every file of the packages named, their tests and what is installed or compiled left
 *   out, with the workspace's manifest and lock file, which pin what is installed, and the version of Node and of
 *   what it is built from, since a build may lean on its compression and the kept form is Node's own;
 * * the kind of build, a word the caller gives, which also keeps one kind's builds apart from another's.
 *
 * So a change to any file of a package named misses, whichever builder it was in. The hash is taken once per process.
 * **What the key cannot see is the caller's to keep out**: a build that depends on something not among its inputs,
 * a file read from outside the packages named, or a function of a family replaced for the length of a test, must not
 * go through here.
 *
 * **What comes back is the same on a hit and on a miss**: the result is written in Node's own serialised form,
 * which keeps bytes as bytes, and what is returned is always that form read back, each caller its own copy, so a
 * test that changes what it was given changes nobody else's. A result that does not read back as it was built, one
 * holding an object of a class, is refused when it is built rather than returned changed on a later run.
 *
 * **Several test processes at once.** A file is written under a name of the process's own and renamed into place,
 * so two processes building the same thing at the same moment both end with a whole file, and a reader never meets
 * half of one. Each file opens with the SHA-256 of the rest, and a file that does not match it, cut short by
 * whatever means, is not read: the build runs and the file is replaced.
 *
 * **Where it lives and how it stays bounded**: `node_modules/.cache/freeharmony-sdk/builds` of the workspace, which
 * git ignores and a clean checkout does not have, one folder per kind and under it one per hash of the code. When a
 * process first writes under a hash, the folders of every other hash of that kind are removed, so what is kept is
 * what the code as it is now built.
 *
 * **The switch**: with `HARMONY_NO_BUILD_CACHE=1` nothing is read or written and every call builds, for a run that
 * is to show no test leans on a kept answer.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  mkdirSync, readFileSync, readdirSync, readlinkSync, renameSync, rmSync, writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { deserialize, serialize } from 'node:v8';

/** The variable that turns the cache off: set to 1, every call builds and the disk is left alone. */
export const NO_BUILD_CACHE = 'HARMONY_NO_BUILD_CACHE';

/** The length of a SHA-256, which each kept file opens with. */
const DIGEST_BYTES = 32;

/** One build to answer from the cache, or to make and keep. */
export interface BuildOnce<T> {
  /**
   * What is built, in a word that can name a folder, `configuration`: one kind's builds are kept apart from
   * another's, and tidied apart.
   */
  readonly kind: string;
  /**
   * Everything the result depends on beside the code, as plain data: the document and every option of the build.
   * Numbers, strings, booleans, null, undefined, arrays and plain objects of those; anything else is refused.
   */
  readonly inputs: unknown;
  /**
   * The workspace the build's code is in, the folder that holds `packages/`: the caller's own, found from the
   * caller's own file. Never taken from where this kit is, since a second checkout that links its installed packages
   * to the first one's loads this kit from the first, and would be answered with what the first one's code built.
   */
  readonly workspace: string;
  /** The packages whose code the build runs through, by their folder's name under the workspace's `packages/`. */
  readonly packages: readonly string[];
  /** The build, run where the cache holds no answer. Its result is plain data and bytes. */
  readonly build: () => T;
  /**
   * The folder the builds are kept in: `node_modules/.cache/freeharmony-sdk/builds` of the workspace where not
   * given. A test of the cache gives another.
   */
  readonly folder?: string;
}

/** The folders of a package that are no part of what a build runs: its tests, and what is installed or compiled. */
const NOT_CODE: ReadonlySet<string> = new Set(['test', 'test-archive', 'node_modules', 'dist']);

/** Every file under a folder as its path from `root`, sorted, with what is no code and every dot entry left out. */
function filesUnder(root: string, prefix: string): string[] {

  const found: string[] = [];
  const entries = readdirSync(join(root, prefix), { withFileTypes: true });

  for (const entry of entries) {
    if (NOT_CODE.has(entry.name) || entry.name.startsWith('.')) continue;
    const path = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) found.push(...filesUnder(root, path));
    else found.push(path);
  }

  return found.sort();

}

/**
 * The hash of the code a build runs through: every file of the packages named, by its path and its bytes, the
 * workspace's manifest and lock file, and the Node that runs it. Read from disk on every call; `builtOnce` asks once
 * per process.
 */
export function codeHash(packages: readonly string[], workspace: string): string {

  const hash = createHash('sha256');

  // The Node that runs the build and writes the kept form: its version and those of what it is built from.
  hash.update(JSON.stringify([process.platform, process.arch, process.versions]));

  const files = [
    'package.json',
    'pnpm-lock.yaml',
    ...[...packages].sort().flatMap((name) => filesUnder(workspace, `packages/${name}`)),
  ];

  for (const path of files) {
    const absolute = join(workspace, path);
    let bytes: Uint8Array;
    try {
      bytes = readFileSync(absolute);
    } catch (error) {
      // A link to a folder, or to nothing, has no bytes of its own to read, so where it points is what is hashed:
      // pointing it elsewhere is a change. What lies behind such a link is not read, and no package here has one.
      if (!['EISDIR', 'ENOENT'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error;
      bytes = Buffer.from(`link to ${readlinkSync(absolute)}`);
    }
    // The length in front of each part, so no two lists of files run together into the same bytes.
    hash.update(`${path.length}:${path}:${bytes.length}:`);
    hash.update(bytes);
  }

  return hash.digest('hex');

}

/** The code hashes this process has taken, by workspace and packages. */
const CODE_HASHES = new Map<string, string>();

/** `codeHash`, taken once per process for each list of packages. */
function codeHashOnce(packages: readonly string[], workspace: string): string {

  const asked = JSON.stringify([workspace, [...packages].sort()]);
  let hash = CODE_HASHES.get(asked);
  if (hash === undefined) CODE_HASHES.set(asked, hash = codeHash(packages, workspace));

  return hash;

}

/**
 * Plain data written out so that two values are written alike only where they are alike: a member's name and its
 * value, an array's length and its items, a string in JSON's quotes, and undefined as itself, which JSON would drop.
 * Throws naming the place of the first value that is no plain data.
 */
function written(value: unknown, place: string): string {

  if (value === null || value === undefined || typeof value === 'boolean') return String(value);
  if (typeof value === 'string') return JSON.stringify(value);

  if (typeof value === 'number') {
    assert.ok(Number.isFinite(value), `${place} is ${value}, which is no number a build's input holds`);
    // Zero below nothing is written as it is, where a template would drop its sign.
    return Object.is(value, -0) ? '-0' : String(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map((item, at) => written(item, `${place}[${at}]`)).join(',')}]`;
  }

  const plain = typeof value === 'object'
    && [Object.prototype, null].includes(Object.getPrototypeOf(value) as object | null);

  if (typeof value !== 'object' || !plain) {
    assert.fail(`${place} is no plain data, so the cache cannot tell one of it from another: a build that needs it is not kept`);
  }

  const members = Object
    .entries(value)
    .map(([name, member]) => `${JSON.stringify(name)}:${written(member, `${place}.${name}`)}`);

  return `{${members.join(',')}}`;

}

/** A result read back from its kept form, every run of bytes a copy with a buffer of its own. */
function readBack<T>(kept: Uint8Array): T {
  // Node reads bytes back as views of the buffer it was handed, so it is handed a copy and each view is copied out.
  return ownBytes(deserialize(Buffer.from(kept))) as T;
}

/** The `slice` every typed array inherits, which answers a copy of the same kind with a buffer of its own. */
const TYPED_ARRAY_SLICE = (Object.getPrototypeOf(Uint8Array.prototype) as Uint8Array).slice;

/** `value` with every typed array in it replaced by a copy that owns its buffer, as a build makes them. */
function ownBytes(value: unknown): unknown {

  if (ArrayBuffer.isView(value) && !(value instanceof DataView)) {
    // Every kind of typed array shares this one `slice`, which copies, where a Buffer's own gives a view.
    return TYPED_ARRAY_SLICE.call(value);
  }

  if (Array.isArray(value)) {
    for (let at = 0; at < value.length; at += 1) value[at] = ownBytes(value[at]);
    return value;
  }

  if (typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype) {
    const members = value as Record<string, unknown>;
    for (const name of Object.keys(members)) members[name] = ownBytes(members[name]);
  }

  return value;

}

/** The kept form of a file whose opening digest is the digest of the rest, or undefined for any other file. */
function wholeFile(path: string): Uint8Array | undefined {

  let file: Uint8Array;
  try {
    file = readFileSync(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }

  if (file.length <= DIGEST_BYTES) return undefined;

  const kept = file.subarray(DIGEST_BYTES);
  const digest = createHash('sha256').update(kept).digest();

  return digest.equals(file.subarray(0, DIGEST_BYTES)) ? kept : undefined;

}

/** The kinds this process has tidied, each under the hash it writes to. */
const TIDIED = new Set<string>();

/** How many files this process has written, for a name of its own beside each. */
let writes = 0;

/** A kept form written whole: under a name of this process's own, then renamed into place. */
function keep(
  kindFolder: string,
  hash: string,
  name: string,
  kept: Uint8Array,
): void {

  const folder = join(kindFolder, hash);
  mkdirSync(folder, { recursive: true });

  // What other code built is of no use to this code, and is what would otherwise grow without end.
  if (!TIDIED.has(folder)) {
    TIDIED.add(folder);
    for (const other of readdirSync(kindFolder)) {
      if (other !== hash) rmSync(join(kindFolder, other), { recursive: true, force: true });
    }
  }

  writes += 1;
  const partial = join(folder, `.${process.pid}-${writes}.partial`);
  const digest = createHash('sha256').update(kept).digest();

  try {
    writeFileSync(partial, Buffer.concat([digest, kept]));
    renameSync(partial, join(folder, name));
  } catch (error) {
    // Another process tidying this hash away as this one wrote, which happens only while the code is being changed
    // under a run: the build is still good, it is only not kept.
    rmSync(partial, { force: true });
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }

}

/**
 * What `request.build` gives, from the cache where it holds the answer for these inputs and this code, and built and
 * kept where it does not. With the cache switched off, built every time. Either way the result is the kept form read
 * back, the caller's own copy.
 */
export function builtOnce<T>(request: BuildOnce<T>): T {

  const {
    kind,
    workspace,
    packages,
    build,
  } = request;

  const folder = request.folder ?? join(
    workspace,
    'node_modules',
    '.cache',
    'freeharmony-sdk',
    'builds',
  );

  assert.match(kind, /^[a-z][a-z0-9-]*$/, `a kind of build names a folder, and ${JSON.stringify(kind)} cannot`);
  assert.ok(packages.length > 0, 'a build runs through some package\'s code, and none is named');

  const off = process.env[NO_BUILD_CACHE] === '1';
  const hash = codeHashOnce(packages, workspace);

  const name = createHash('sha256')
    .update(written(request.inputs, 'inputs'))
    .digest('hex');

  const kindFolder = join(folder, kind);

  if (!off) {
    const kept = wholeFile(join(kindFolder, hash, name));
    if (kept !== undefined) return readBack<T>(kept);
  }

  const built = build();
  const kept = serialize(built);

  // Held to what was built before it is kept, so a hit can never hand back something a build did not give.
  assert.deepStrictEqual(
    readBack<T>(kept),
    built,
    `a ${kind} build's result does not read back as it was built, so it cannot be kept`,
  );

  if (!off) {
    keep(
      kindFolder,
      hash,
      name,
      kept,
    );
  }

  return readBack<T>(kept);

}
