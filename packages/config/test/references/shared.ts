/**
 * **The shared documents and the builds the tests read off them**: `shared/*.json`, each a reference setup with
 * many cases stated at once, every case on a device, an activity, a key or a command of its own, built once and
 * looked at by many tests. `shared/README.md` lists the cases each holds and which test reads each.
 *
 * **One build of each, for every test in the run.** A shared document is built as a remote would be given it, with
 * every option of the build left as it comes, at the moment its reference setup's fingerprint was recorded at, and
 * kept by the build cache, `built.ts`. The reference setup itself, built the same way, is the build its fingerprint
 * is of, `test/recipe/references.test.ts`, so a test that holds a shared build against "the setup with nothing
 * stated" asks for that one and no third build is made.
 *
 * **A test that reads a shared build asserts on what its case put there, at the place it put it**: the record a
 * named key sends, the entry of a named screen, the delay of a named device. A count over the whole configuration
 * is stated as the sum of the cases the document holds, in one test, so that adding a case moves one number.
 *
 * Not a test file itself, so the runner does not pick it up.
 */
import { readFileSync } from 'node:fs';

import type { Recipe } from '../../src/node.ts';
import { builtConfiguration, type BuiltConfiguration } from './built.ts';

/**
 * Each shared document, and the reference setup it is made from: five of each remote of the Harmony 600, 650, 665
 * and 700's family, named by the remote and by what the document is for.
 */
export const SHARED_DOCUMENTS = {
  'h650-tuned': 'h650-test',
  'h650-tuned-otherwise': 'h650-test',
  'h650-names': 'h650-test',
  'h650-arranged': 'h650-test',
  'h650-arranged-otherwise': 'h650-test',
  'h600-tuned': 'h600-five',
  'h600-tuned-otherwise': 'h600-five',
  'h600-names': 'h600-five',
  'h600-arranged': 'h600-five',
  'h600-arranged-otherwise': 'h600-five',
  'h665-tuned': 'h665-test',
  'h665-tuned-otherwise': 'h665-test',
  'h665-names': 'h665-test',
  'h665-arranged': 'h665-test',
  'h665-arranged-otherwise': 'h665-test',
  'h700-tuned': 'h700-test-bright',
  'h700-tuned-otherwise': 'h700-test-bright',
  'h700-names': 'h700-test-bright',
  'h700-arranged': 'h700-test-bright',
  'h700-arranged-otherwise': 'h700-test-bright',
  // The Harmony One's four: one arranged document holds what the other remotes spread over two.
  'one-tuned': 'one-test',
  'one-tuned-otherwise': 'one-test',
  'one-names': 'one-test',
  'one-arranged': 'one-test',
} as const;

/** The name of a shared document, its file's name without `.json`. */
export type SharedDocument = keyof typeof SHARED_DOCUMENTS;

const FOLDER = new URL('./', import.meta.url);

/** A reference's record in `references.json`, as far as this reads it. */
interface Recorded {
  readonly name: string;
  readonly builtAt: string;
}

const RECORDED = JSON.parse(readFileSync(new URL('references.json', FOLDER), 'utf8')) as readonly Recorded[];

/** The moment a reference setup's fingerprint was recorded at, which its shared documents are built at too. */
export function referenceBuiltAt(reference: string): string {

  const recorded = RECORDED.find((one) => one.name === reference);

  if (recorded === undefined) throw new Error(`${reference} is no reference of references.json`);

  return recorded.builtAt;

}

/** A reference setup as its file states it, read again on each call so that a caller may change what it is given. */
export function referenceDocument(reference: string): unknown {
  return JSON.parse(readFileSync(new URL(`${reference}.json`, FOLDER), 'utf8'));
}

/** A shared document as its file states it, read again on each call. */
export function sharedDocument(name: SharedDocument): unknown {
  return JSON.parse(readFileSync(new URL(`shared/${name}.json`, FOLDER), 'utf8'));
}

/** A reference setup's own build, the one its fingerprint is of: every option as it comes, at its recorded moment. */
export function referenceBuilt(reference: string): BuiltConfiguration {
  return builtConfiguration(referenceDocument(reference), { builtAt: referenceBuiltAt(reference) });
}

/** A shared document's build: every option as it comes, at the moment its reference setup is built at. */
export function sharedBuilt(name: SharedDocument): BuiltConfiguration {
  return builtConfiguration(sharedDocument(name), { builtAt: referenceBuiltAt(SHARED_DOCUMENTS[name]) });
}

/**
 * **A reference setup cut to some of its activities**, in the order named, with the devices those use and no other:
 * the document for a test that needs a build of its own, where the claim is about one activity or one device and a
 * whole test setup would only make the build longer. A Harmony 650's test setup builds in about eleven seconds, and
 * cut to one activity in two to three.
 */
export function referenceCutTo(document: Recipe, activities: readonly string[]): Recipe {

  const kept = activities.map((name) => {
    const found = document.activities.find((one) => one.name === name);
    if (found === undefined) throw new Error(`the document has no activity ${name}`);
    return found;
  });

  // Every device an activity kept names: those it switches on, those its screen shows a command of, and those its
  // sequences and its steps at its start and end send to, by the name or the id the document names a device by. A
  // step may send to a device the activity does not switch on, so that device is kept too.
  const used = new Set(kept.flatMap((one) => [
    ...one.devices.map((member) => member.device),
    ...(one.screen ?? []).flatMap((entry) => ('device' in entry ? [entry.device] : [])),
    ...(one.sequences ?? []).flatMap((sequence) => sequence.steps.flatMap((step) => ('device' in step ? [step.device] : []))),
    ...[...(one.start ?? []), ...(one.end ?? [])].flatMap((step) => ('device' in step ? [step.device] : [])),
  ]));

  return {
    ...document,
    devices: document.devices.filter((one) => used.has(one.name) || (one.id !== undefined && used.has(one.id))),
    activities: kept,
  };

}

/** The remotes that have shared documents, by the prefix their documents' names carry, each with its reference setup. */
export const SHARED_REMOTES = {
  h650: 'h650-test',
  h600: 'h600-five',
  h665: 'h665-test',
  h700: 'h700-test-bright',
} as const;

/** The prefix of a remote's shared documents. */
export type SharedRemote = keyof typeof SHARED_REMOTES;

/** The prefix of the shared documents made from a reference setup, for a test that loops over reference setups. */
export function sharedRemoteOf(reference: string): SharedRemote {

  const found = (Object.keys(SHARED_REMOTES) as SharedRemote[]).find((one) => SHARED_REMOTES[one] === reference);

  if (found === undefined) throw new Error(`no shared document is made from ${reference}`);

  return found;

}
