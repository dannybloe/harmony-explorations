/**
 * **A document's build, made once for every test that only looks at it**: `buildFromRecipe` answered through the
 * test kit's build cache, `@freeharmony-sdk/testkit/build-cache`, which says how a build is kept and when it is made
 * again. A test that reads what a successful build holds asks here; the first to ask in a run pays for the build and
 * every later one, in whatever test file, reads it from disk.
 *
 * **What it answers for**: the document as it is handed over, member for member, and every option of the build
 * beside it, with the code of the codec and of the tables below it. So a test changes a document or an option and is
 * given that build, never another's.
 *
 * **What must not go through here**:
 *
 * * a build with an archive among its sources, `BuildSources.archive`, since the archive's files are no part of the
 *   key: the reference setups and the documents beside them carry every device, and a build that reads an archive
 *   is refused here rather than kept;
 * * a build made while a test has changed what a family builds, a rule or a member taken off a family for the
 *   length of a call: the key cannot see that, and the build made then would be handed to every later test. Such a
 *   test calls `buildFromRecipe` itself.
 *
 * **A build that is refused** is thrown as the build throws it, the same error, and nothing is kept of it, so asked
 * again it is refused again.
 *
 * **A file that goes on to build many documents of its own may be slower for reading its first build here**,
 * measured on the Harmony 650's test setup: a process whose first work is a takeover, `beginTakeover`, with no build
 * before it, builds and takes over more slowly for as long as it runs, a build in about 12.4 seconds where it takes
 * 11.0 and a takeover in about 640 ms where it takes 385. Parsing a build first does not do this, nor does a build
 * read from here once the process has built anything. `test/recipe/takeover.test.ts` builds its references itself
 * for that reason.
 *
 * Not a test file itself, so the runner does not pick it up.
 */
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

import { builtOnce } from '@freeharmony-sdk/testkit/build-cache';

import '../../src/support/resources.node.ts';
import { buildFromRecipe, type BuildSources, type Built } from '../../src/node.ts';

/** The workspace this file is in, whose code the builds here run: four folders above this one. */
const WORKSPACE = fileURLToPath(new URL('../../../../', import.meta.url));

/** The packages a build from a document runs through: the codec, and the tables it stands on. */
const BUILD_PACKAGES: readonly string[] = ['base', 'config'];

/** What a kept build takes besides the document: every source of a build but an archive. */
export type KeptSources = Omit<BuildSources, 'archive'>;

/** A compiled family's build: the one configuration a remote is written with, and what the build said beside it. */
export type BuiltConfiguration = Extract<Built, { kind: 'configuration' }>;

/** What `buildFromRecipe` gives for a document and its sources, built once and read from the cache after that. */
export function built(document: unknown, sources: KeptSources): Built {

  // The options by name, so two tests that state the same ones in another order ask for the same build. The
  // document is left as it is handed over: the order of its members is the caller's, and part of what is asked.
  const options = Object.fromEntries(Object.entries(sources).sort(([a], [b]) => (a < b ? -1 : 1)));

  return builtOnce({
    kind: 'from-recipe',
    inputs: { document, options },
    workspace: WORKSPACE,
    packages: BUILD_PACKAGES,
    build: () => buildFromRecipe(document, sources),
  });

}

/** `built` for a model of a compiled family, whose build is a configuration: its bytes and what was said beside them. */
export function builtConfiguration(document: unknown, sources: KeptSources): BuiltConfiguration {

  const made = built(document, sources);

  if (made.kind !== 'configuration') {
    assert.fail(`the ${made.model}'s build is ${made.kind}, not a configuration`);
  }

  return made;

}
