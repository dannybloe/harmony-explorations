/**
 * **Our record in what the one build gives**, decisions 48 and 52: every configuration `buildFromRecipe` builds carries a
 * record of the document it was built from after the name tree in base slot 0, its id, its checksum and its devices' and
 * activities' names with the catalogue devices and types it states, and reading the configuration back gives that record
 * again, which the document it was built from matches. The encoding on its own terms is
 * `test/container/ourrecord.test.ts`, what a document's record says `test/recipe/record.test.ts`.
 *
 * **The build with the record is the build without it and the record, and nothing else.** That is what lets the
 * references a remote ran, built with the record left out, stand for the build with it: `withOurRecord` takes the
 * configuration apart and lays it out again with the record as base slot 0's second piece, and on every compiled
 * family a recipe builds that gives every other byte where it was, moved by the record's length, the end address and
 * the trailer computed again. Held here by the build itself against `withOurRecord` over the record-less build, on the
 * Harmony 350 and the Harmony 650, and on every family by what reads a configuration: the frame laid out again, the
 * emitter, the trailer, the coverage and the record read back.
 *
 * **Where it may be written** is `Family.recordReadOn`, per skin the firmware builds read and found never to reach
 * base slot 0, `tests/firmware/test_base_slot_0_unread.py`; this file holds that every skin a compiled family builds
 * from a recipe has such a list, the Harmony 665's 0.5 the last added, and that a skin without one is refused.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { MODELS_BY_SKIN } from '@freeharmony-sdk/base/models';
import { IMAGES, PARSEABLE_EXCLUDED, require_, skipWithoutLab } from '@freeharmony-sdk/lab';
import '../../src/support/resources.node.ts';
import {
  applyEdits,
  buildFromRecipe,
  chooseByModel,
  ComposeError,
  modelName,
  NotBuiltError,
  ourRecord,
  parse,
  recipe,
  saveEdits,
  setParameter,
  type Built,
} from '../../src/node.ts';
import { layOutContainer, takeApart, withOurRecord } from '../../src/build.ts';
import { claims, coverage, encodeOurRecord, ourRecordExtent, roundTrip, trailerAgrees, type OurRecord } from '../../src/internal.ts';
import { readRecipe } from '../../src/recipe/recipe.ts';
import { documentChecksum, matchRecord, recordContentOf } from '../../src/recipe/record.ts';
import { proves } from '@freeharmony-sdk/testkit/proof';

const BUILT_AT = '2026-11-18T12:00:00';
const REFERENCES = new URL('../references/', import.meta.url);

const empty = (name: string, skin: number): Record<string, unknown> => ({ model: { name, skin }, devices: [], activities: [] });
const reference = (name: string): Record<string, unknown> => JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8')) as Record<string, unknown>;

/** The record a document's build carries, encoded as the build encodes it. */
const recordOf = (json: unknown): Uint8Array => encodeOurRecord(recordContentOf(readRecipe(json), json));

/** The record a configuration carries, failing the test where it carries none of this build's version. */
function readBack(bytes: Uint8Array): OurRecord {
  const record = ourRecord(parse(bytes));
  assert.equal(record?.kind, 'record');
  return record as OurRecord;
}

/** The configuration a build gave. */
function bytesOf(built: Built): Uint8Array {
  assert.equal(built.kind, 'configuration');
  return (built as { bytes: Uint8Array }).bytes;
}

/** Every compiled family a recipe builds, by one of its models: the Harmony One, 600, 650, 700, 300 and 350. */
const MODELS = [
  ['Harmony One', 54],
  ['Harmony 600', 71],
  ['Harmony 650', 72],
  ['Harmony 700', 66],
  ['Harmony 300', 79],
  ['Harmony 350', 104],
] as const;

test('the build with our record is the build without it and the record, byte for byte', () => {
  for (const [name, skin] of [['Harmony 350', 104], ['Harmony 650', 72]] as const) {
    const json = empty(name, skin);
    const without = bytesOf(buildFromRecipe(json, { builtAt: BUILT_AT, record: false }));
    const built = buildFromRecipe(json, { builtAt: BUILT_AT });
    assert.deepEqual(bytesOf(built), withOurRecord(without, recordOf(json)), name);
    // What the build says it wrote is what reading the bytes gives.
    assert.deepEqual((built as { record?: unknown }).record, ourRecord(parse(bytesOf(built))), name);
  }
});

test('on every compiled family a recorded configuration lays out again, emits, sums and accounts as itself', () => {
  // The Harmony 300 and 350's configuration is a file the remote package's read does not serve, so what an application
  // reads it back with is this, the codec's reader over the file's bytes.
  proves(3, ['harmony-300', 'harmony-350']);
  for (const [name, skin] of MODELS) {
    const json = empty(name, skin);
    const bytes = withOurRecord(bytesOf(buildFromRecipe(json, { builtAt: BUILT_AT, record: false })), recordOf(json));
    const c = parse(bytes);
    assert.equal(matchRecord(readBack(bytes), readRecipe(json)), 'same-document', `${name}: the document matched`);
    assert.ok(trailerAgrees(c), `${name}: the trailer`);
    assert.deepEqual(layOutContainer(takeApart(c)).bytes, bytes, `${name}: taken apart and laid out again`);
    assert.ok(roundTrip(c).equal, `${name}: the emitter`);
    // The coverage names the record's bytes, and they are the bytes the reader found.
    const extent = ourRecordExtent(c)!;
    assert.deepEqual(claims(c).filter((one) => one.owner === 'slot-0-record').map((one) => [one.start, one.length]), [[extent.start, extent.length]], name);
  }
});

test('a whole document built reads back off the configuration as its record, which the document matches and no other', () => {

  // The Harmony 350's test setup: eight devices with every definition carried, about 50 KB of JSON, and one activity.
  const json = reference('h350-test');
  const record = readBack(bytesOf(buildFromRecipe(json, { builtAt: BUILT_AT })));

  // The names, and the catalogue entries with the manufacturer and the model each carried definition states.
  assert.deepEqual(record.devices.map((one) => [one.name, one.catalogue?.entry, one.catalogue?.manufacturer, one.catalogue?.model]), [
    ['LG TV', 'LG/OLED65G26LA', 'LG', 'OLED65G26LA'],
    ['Plasma', 'Panasonic/TX-P42GT30E', 'Panasonic', 'TX-P42GT30E'],
    ['Denon', 'Denon/AVR-X4800H', 'Denon', 'AVR-X4800H'],
    ['KPN', 'KPN/TV6000COK', 'KPN', 'TV6000COK'],
    ['Kodi', 'Plex/Plex_Player', 'Plex', 'Plex Player'],
    ['Switch', 'Ligawo/3090063', 'Ligawo', '3090063'],
    ['Sony HT', 'Sony/DAV-C540', 'Sony', 'DAV-C540'],
    ['Knoll', 'Knoll/HDP-1100', 'Knoll', 'HDP-1100'],
  ]);
  assert.deepEqual(record.activities, [{ name: 'TV kijken', type: 'WatchTV' }]);

  // A reference written by hand has no id, so its record names none; its checksum is the document's.
  assert.equal(record.documentId, undefined);
  assert.equal(record.checksum, documentChecksum(json));

  // Its size: under a kilobyte, where the document is fifty.
  assert.equal(record.size, 976);

  // The document matches it; the same document with its about changed does not, and has no id to be the same one by.
  assert.equal(matchRecord(record, readRecipe(json)), 'same-document');
  const renamed = { ...json, about: 'another about' };
  assert.equal(matchRecord(record, readRecipe(renamed)), 'another-document');

});

test('a configuration built without the record reads as carrying none', () => {
  assert.equal(ourRecord(parse(bytesOf(buildFromRecipe(empty('Harmony 350', 104), { builtAt: BUILT_AT, record: false })))), undefined);
  // The control: the same build with the record reads one.
  assert.notEqual(ourRecord(parse(bytesOf(buildFromRecipe(empty('Harmony 350', 104), { builtAt: BUILT_AT })))), undefined);
});

test('every configuration in the lab reads as carrying none: Logitech\'s, and ours built before the record', skipWithoutLab(), () => {
  let read = 0;
  for (const name of Object.keys(IMAGES)) {
    if (PARSEABLE_EXCLUDED.includes(name)) continue;
    let c;
    try {
      c = parse(require_(name));
    } catch {
      // Not a container: the population is what parses, not what is named.
      continue;
    }
    assert.equal(ourRecord(c), undefined, name);
    read += 1;
  }
  // The count, so a lab that parses nothing cannot pass; a configuration registered later raises it.
  assert.equal(read, 48);
});

test('the Harmony Touch\'s documents carry no record of ours', () => {
  const account = JSON.parse(readFileSync(new URL('john-doe-account.json', REFERENCES), 'utf8')) as unknown;
  const built = buildFromRecipe(reference('touch-test'), { builtAt: BUILT_AT, account: account as never });
  assert.equal(built.kind, 'documents');
  assert.equal('record' in built, false);
  assert.doesNotMatch(JSON.stringify(built), /FHSDKREC/);
});

test('a document whose record would be too large is refused by the build and said by the check, and builds with the record left out', () => {
  // The Harmony 350's test setup with its first device's manufacturer as its definition states it made longer than a
  // record holds; nothing else of the document changes, and the record is the only thing that passes a limit.
  const setup = reference('h350-test') as { devices: { definition: { record: Record<string, unknown> } }[] };
  const [first, ...rest] = setup.devices;
  const json = {
    ...setup,
    devices: [
      { ...first!, definition: { ...first!.definition, record: { ...first!.definition.record, manufacturer: 'L'.repeat(9000) } } },
      ...rest,
    ],
  };
  assert.throws(() => buildFromRecipe(json, { builtAt: BUILT_AT }),
    (error: unknown) => error instanceof ComposeError && /too long to carry/.test(error.message));
  const problems = recipe.check(recipe.open(json));
  assert.deepEqual(problems.map((one) => [one.severity, one.code, one.place]), [['error', 'over-limit', { kind: 'document' }]]);
  assert.match(problems[0]!.message, /too long to carry in a configuration/);
  // Left out, the record is not judged, and the build takes the document.
  assert.deepEqual(recipe.check(recipe.open(json), { record: false }), []);
  assert.equal(ourRecord(parse(bytesOf(buildFromRecipe(json, { builtAt: BUILT_AT, record: false })))), undefined);
  // The control: the document as it is, checked with its record, has no problem.
  assert.deepEqual(recipe.check(recipe.open(setup)), []);
});

test('every skin a compiled family builds from a recipe has firmware builds read for our record, and one without is refused', () => {
  const unread: string[] = [];
  const read: string[] = [];
  for (const [skin, model] of Object.entries(MODELS_BY_SKIN)) {
    let family;
    try {
      family = chooseByModel({ name: modelName(model), skin: Number(skin) }).family;
    } catch {
      continue;
    }
    if (family.kind !== 'compiled' || family.fromRecipe === undefined) continue;
    if ((family.recordReadOn?.[Number(skin)] ?? []).length === 0) unread.push(`${skin} ${modelName(model)}`);
    else read.push(skin);
  }
  assert.deepEqual(unread, []);
  // The population, so an emptied table cannot pass by listing nothing: the One's two printings, the 600's, 650's and
  // 700's two each and the 665's one. The model table knows the Harmony 300 and 350 by their product, not by a skin,
  // so their lists are held in `record-builds.test.ts` in `@freeharmony-sdk/remote`.
  assert.deepEqual(read, ['54', '59', '66', '69', '71', '72', '73', '74', '75']);
  // The Harmony 665, read last: its build carries the record, and the check says nothing of it.
  assert.ok(ourRecord(parse(bytesOf(buildFromRecipe(empty('Harmony 665', 75), { builtAt: BUILT_AT })))) !== undefined);
  assert.deepEqual(recipe.check(recipe.open(empty('Harmony 665', 75))), []);

  // The control, since no skin is unread: skin 75 taken out of its family's list for the length of this, the record in
  // a build is refused as not built, R3, and the check says so, since it judges the record by the same lists. Left out,
  // the build takes the document and writes no record.
  const { family } = chooseByModel({ name: 'Harmony 665', skin: 75 });
  if (family.kind !== 'compiled' || family.recordReadOn === undefined) assert.fail('the Harmony 665 builds a record');
  const lists = family.recordReadOn as Record<number, readonly string[]>;
  const builds = lists[75]!;
  delete lists[75];
  try {
    assert.throws(() => buildFromRecipe(empty('Harmony 665', 75), { builtAt: BUILT_AT }),
      (error: unknown) => error instanceof NotBuiltError && error.requirement === 3 && /Harmony 665/.test(error.message));
    assert.equal(ourRecord(parse(bytesOf(buildFromRecipe(empty('Harmony 665', 75), { builtAt: BUILT_AT, record: false })))), undefined);
    const said = recipe.check(recipe.open(empty('Harmony 665', 75)));
    // Not built, with the requirement as a field and no number in the sentence.
    assert.deepEqual(said.map((one) => [one.code, one.requirement]), [['not-built', 3]]);
    assert.match(said[0]!.message, /our record, which nothing builds for a Harmony 665 yet: none of its firmware builds is read for it/);
    assert.doesNotMatch(said[0]!.message, /\bR[0-9]+\b/);
    assert.deepEqual(recipe.check(recipe.open(empty('Harmony 665', 75)), { record: false }), []);
  } finally {
    lists[75] = builds;
  }
});

test('the record keeps every later byte\'s alignment, so one document built at two moments differs in one erase block', () => {
  // The empty Harmony One: its stamps sit before and after the record, and with an odd record they no longer cancelled
  // in the trailer checksum, which put the last block among those a write sends.
  const json = empty('Harmony One', 54);
  const blocks = (a: Uint8Array, b: Uint8Array): number[] => {
    const differing = new Set<number>();
    for (let k = 0; k < Math.max(a.length, b.length); k += 1) if (a[k] !== b[k]) differing.add(Math.floor(k / 0x10000));
    return [...differing];
  };
  const at = (builtAt: string, record: boolean): Uint8Array => bytesOf(buildFromRecipe(json, { builtAt, record }));
  assert.deepEqual(blocks(at('2026-11-14T10:00:00', true), at('2026-11-14T10:00:07', true)), [0]);
  // Beside it, the build without the record, which differs in the same one block. An unpadded record, which differed in
  // the last block as well, cannot be built through the API, so it is not repeated here.
  assert.deepEqual(blocks(at('2026-11-14T10:00:00', false), at('2026-11-14T10:00:07', false)), [0]);
});

test('an edit in place retires the record, which still accounts for its bytes, and a save that only stamps keeps it', () => {
  const json = empty('Harmony 650', 72);
  const c = parse(bytesOf(buildFromRecipe(json, { builtAt: BUILT_AT })));
  const before = coverage(c);

  // A parameter changed: the configuration is no longer the document's build, so the record reads as none.
  const edited = applyEdits(c, setParameter(c, 0, 0, 1));
  const after = parse(edited.bytes);
  // Three runs: the mark's last three letters, `REC` to `OLD`, the parameter, and the trailer's checksum word.
  const mark = ourRecordExtent(c)!.start + c.blobOffset + 5;
  assert.equal(edited.changed.length, 3, JSON.stringify(edited.changed));
  assert.deepEqual(edited.changed[0], { start: mark, length: 3 });
  assert.equal(ourRecord(after), undefined);
  assert.deepEqual(ourRecordExtent(after), { ...ourRecordExtent(c)!, retired: true });
  // Its bytes are still claimed, so the accounting is what it was.
  assert.equal(coverage(after).accounted, before.accounted);
  assert.deepEqual(coverage(after).gaps, before.gaps);
  // A retired record is not given a second.
  assert.throws(() => withOurRecord(edited.bytes, recordOf(json)), /already/);

  // The control: a save with no edit of its own moves only the stamps, and the record still reads.
  const saved = saveEdits(c, [], '2026-11-19T08:30:00').bytes;
  assert.equal(matchRecord(readBack(saved), readRecipe(json)), 'same-document');
});

test('the same document gives the same record, byte for byte, whatever the order of its members', () => {
  const json = reference('h350-test');
  // The same members written in the reverse order, all the way down.
  const reversed = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(reversed);
    if (value === null || typeof value !== 'object') return value;
    return Object.fromEntries(Object.entries(value).reverse().map(([key, one]) => [key, reversed(one)]));
  };
  assert.notEqual(JSON.stringify(reversed(json)), JSON.stringify(json));
  assert.deepEqual(recordOf(reversed(json)), recordOf(json));
});
