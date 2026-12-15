/**
 * **Every recipe against its reference**: each recipe in `references/` is built from
 * nothing through `buildFromRecipe` and its fingerprint, `builtDigest`, compared with the one `references.json`
 * recorded, with no lab and no archive. These are the integration tests of the one build: several recipes per remote,
 * a remote with nothing and a full setup, on every remote served but the Harmony 885.
 *
 * **What a reference is.** A recipe of ours and the fingerprint of its build; no build is committed, since
 * the bytes a fingerprint stood for are rebuilt from the recipe at the commit that recorded it, and a committed build
 * would grow the repository each time the build moves. `bin/reference.ts --diff --name <reference>` does that rebuild
 * and shows where the two differ.
 *
 * **Which of them a remote ran.** `onRemote` says, per reference, and where a bench file is named the last test holds
 * it, when the lab is there: the build stamped as its write stamped it is that file byte for byte. All but two ran
 * before a build carried our record, so that test builds them with the record left out, and the
 * fingerprints of the compiled families' references are of the build with it, which none of those remotes ran. The
 * Harmony Touch's documents carry none, so its fingerprint did not move. **The Harmony 665's test setup and its empty
 * configuration ran with our record**, each written through the sync, which builds the document as the toolkit opens it, so the record's checksum is
 * of that document and not of the file as read: built from the file itself, the record and the trailer differ from
 * the bench file, in 63 bytes. `synced` marks such a reference, and the test builds it as the sync did. The Harmony One's test setup ran when a colour key's
 * entry was drawn as its circle alone, where the build now puts the key's word on it by default; so that test states
 * the setup's sixteen colour key entries as showing nothing, `COLOUR_KEYS_AS_RUN`, the look the remote ran, and the
 * build is the bench file again. **The Harmony 600, 650, 665 and 700 ran before a build gave every activity its Help**,
 * so the test builds those with it left out, `activityHelp` false; those with devices ran before a device's identifier
 * was the first of ours plus its number, so each delay variable's name is taken one lower, `IDENTIFIERS_FROM_ZERO`. The
 * Harmony One's two ran before its build gave every activity its own help by default, so the test builds those with it
 * left out too, `BEFORE_ONE_HELP`, and before USB Connected drew its notice not to unplug the remote, so with that choice
 * off, `BEFORE_USB_NOTICE`. Measured: the
 * Harmony One's empty and test setup, the Harmony 700's test setup in the
 * bench test colours, and the Harmony 350's test setup, which the Harmony 300 ran too; and the Harmony 665's test
 * setup and its empty configuration, both synced. The Harmony
 * 650's two, the Harmony 700's empty and the Harmony 350's empty differ from what their remotes ran only by fixes made
 * after the bench run, each pinned to its commit in `onRemote`; the Harmony 600's two ran in one grey, which no choice
 * builds now that the 600 is drawn as the 650 is, so they are held to no bench file; the Harmony Touch's differs by its
 * account, John Doe's here, `john-doe-account.json`, invented.
 *
 * **A reference may be built with our record left out**, `record` false in `references.json`, for a model none of whose
 * firmware builds is read for a record, where a build with one is refused as not built. None is today: every model
 * referenced has a firmware build read for one.
 *
 * **What each recipe must state**: every device carried, so no archive is read, and every choice its family makes,
 * `unstatedChoices` empty, so a default changed later cannot move a reference without its recipe saying so.
 *
 * **When a fingerprint fails**, the build changed. Run `--diff`, find the commit and say why; then fix the build, or,
 * where the change is wanted, `bin/reference.ts --record --name <reference>` and say in the commit which change moved
 * it and that the new build has not been on a remote, in `onRemote` too.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { LAB, skipWithoutLab, slow } from '@freeharmony-sdk/lab';
import '../../src/support/resources.node.ts';
import {
  buildFromRecipe, builtDigest, parse, recipe, SCREEN_COLOUR_KEYS, saveEdits, unstatedChoices, type Built, type Recipe,
} from '../../src/node.ts';
import { restamped } from '../../src/shared/core.ts';
import { ourRecordExtent } from '../../src/container/ourrecord.ts';
import { modeRecords, SCREEN_TEXT_AT, SCREEN_TEXT_INLINE, screenProgram } from '../../src/internal.ts';
import { FOUR_SLOT_TITLE_XY, OUR_TITLE_XY } from '../../src/families/harmony-600-650-700/chrome.ts';

const FOLDER = fileURLToPath(new URL('../references/', import.meta.url));

/** One reference, as `references.json` lists it. */
interface Reference {
  readonly name: string;
  readonly about: string;
  readonly builtAt: string;
  readonly sha256: string;
  readonly size: number;
  readonly onRemote: string;
  /** The lab file a remote ran, where this reference's build is that file once stamped as its write stamped it. */
  readonly benchFile?: string;
  readonly stampedAt?: string;
  /** False where the build leaves our record out, for a model none of whose firmware builds is read for one. */
  readonly record?: false;
  /**
   * True where the remote ran the build a sync made: the document as the toolkit opens it, built with our record, whose
   * checksum is of that document.
   */
  readonly synced?: true;
}

const REFERENCES = JSON.parse(readFileSync(join(FOLDER, 'references.json'), 'utf8')) as readonly Reference[];
const ACCOUNT = JSON.parse(readFileSync(join(FOLDER, 'john-doe-account.json'), 'utf8')) as unknown;
const recipeOf = (name: string): Record<string, unknown> => JSON.parse(readFileSync(join(FOLDER, `${name}.json`), 'utf8')) as Record<string, unknown>;
// No archive: a reference recipe carries every device it names.
const build = (recipe: unknown, builtAt: string, record?: false): Built => buildFromRecipe(recipe, {
  builtAt,
  account: ACCOUNT as never,
  ...(record === false ? { record } : {}),
});

test('the references listed are the recipes there are, fifteen on eight models', () => {
  const recipes = readdirSync(FOLDER).filter((f) => f.endsWith('.json') && f !== 'references.json' && f !== 'john-doe-account.json')
    .map((f) => f.slice(0, -5)).sort();
  assert.deepEqual(REFERENCES.map((r) => r.name).sort(), recipes);
  assert.equal(REFERENCES.length, 15);
  const models = new Set(REFERENCES.map((r) => (recipeOf(r.name)['model'] as { name: string }).name));
  assert.deepEqual([...models].sort(), [
    'Harmony 300',
    'Harmony 350',
    'Harmony 600 EMEA',
    'Harmony 650',
    'Harmony 665',
    'Harmony 700',
    'Harmony One',
    'Harmony Touch',
  ]);
  // Our record is left out of none: every model referenced has a firmware build read for it.
  assert.deepEqual(REFERENCES.filter((r) => r.record === false).map((r) => r.name), []);
  for (const r of REFERENCES) {
    assert.match(r.builtAt, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/, `${r.name}'s stamp`);
    assert.match(r.sha256, /^[0-9a-f]{64}$/, `${r.name}'s fingerprint`);
    assert.ok(r.onRemote.length > 0, `${r.name} says whether a remote ran it`);
  }
});

/**
 * The full setups of the screen families take seconds each to build, most of this file's time, so they run in the slow
 * tier, `make ts-test-all`; the empty ones, the file family's setup and the Touch's run on every `make ts-test`.
 */
const SLOW: ReadonlySet<string> = new Set(['one-test', 'h650-test', 'h665-test', 'h600-five', 'h700-test-bright']);

for (const reference of REFERENCES) {
  test(`${reference.name}: ${reference.about}, every choice stated and every device carried, built to its fingerprint`, SLOW.has(reference.name) ? slow() : {}, () => {
    const recipe = recipeOf(reference.name);
    assert.deepEqual(unstatedChoices(recipe), [], 'every choice of the family stated');
    const devices = recipe['devices'] as { definition?: unknown; name: string }[];
    assert.deepEqual(devices.filter((d) => d.definition === undefined).map((d) => d.name), [], 'every device carried');
    const built = build(recipe, reference.builtAt, reference.record);
    assert.equal(builtDigest(built), reference.sha256,
      `${reference.name} built differently: node packages/config/bin/reference.ts --diff --name ${reference.name}`);
  });
}

test('the control: a reference built with another stamp has another fingerprint, so the comparison can fail', () => {
  const r = REFERENCES.find((one) => one.name === 'h350-empty')!;
  assert.notEqual(builtDigest(build(recipeOf(r.name), r.builtAt.replace(/^2026/, '2025'))), r.sha256);
  assert.equal(builtDigest(build(recipeOf(r.name), r.builtAt)), r.sha256);
});

/**
 * The references a remote ran with a colour key drawn as its circle alone:
 * the recipe with every screen that holds one stated whole, as the toolkit answers it, those entries showing nothing,
 * `blank`, their circle left to its default, and every other entry as the toolkit gives it. Sixteen on the test setup.
 */
const COLOUR_KEYS_AS_RUN: Readonly<Record<string, number>> = { 'one-test': 16 };

/**
 * The references a remote ran before a build of the Harmony 600, 650, 665 and 700 gave every activity its Help: built
 * with the help left out.
 */
const BEFORE_HELP: ReadonlySet<string> = new Set(['h665-empty', 'h665-test', 'h700-test-bright']);

/**
 * The references a Harmony One ran before its build gave every activity its own help by default: built with the help
 * left out. The empty One holds no activity, so leaving the help out moves no byte of it; it is named because it ran
 * before as well.
 */
const BEFORE_ONE_HELP: ReadonlySet<string> = new Set(['one-empty', 'one-test']);

/**
 * The references a Harmony One ran before its USB Connected drew the notice to unplug it only when the app says so:
 * built with the choice off, `OneChoices.usbNotice`, which draws the screen's one line as the remote ran it.
 */
const BEFORE_USB_NOTICE: ReadonlySet<string> = new Set(['one-empty', 'one-test']);

/**
 * The references a remote ran while a Harmony 600, 650, 665 or 700 build made a device's identifier the first of ours
 * plus its number less one, before the delay fixing made it the first plus the number so that no device saves under key
 * 0. Only the names of the delay variables carry the identifier, eight digits in the name tree, so the file as run is
 * the build with each of those names one lower and the trailer checksum taken again, `identifiersAsRun`.
 */
const IDENTIFIERS_FROM_ZERO: ReadonlySet<string> = new Set(['h665-test', 'h700-test-bright']);

/**
 * `bytes` with every delay variable's identifier of ours one lower, the form the build wrote before keys started at 1,
 * and the trailer checksum restamped; how many names it moved besides, which the caller holds to the device count.
 */
function identifiersAsRun(bytes: Uint8Array): { bytes: Uint8Array; moved: number } {

  const out = new Uint8Array(bytes);
  const text = Buffer.from(out).toString('latin1');
  const named = /(?:PowerOnDelay|InterDeviceDelay)_(1000[0-9]{4})_/g;
  let moved = 0;
  for (let match = named.exec(text); match !== null; match = named.exec(text)) {
    const lower = String(Number(match[1]) - 1);
    const at = match.index + match[0].length - 1 - lower.length;
    out.set(Buffer.from(lower, 'latin1'), at);
    moved += 1;
  }

  return { bytes: restamped(out), moved };

}

/**
 * The references a Harmony 600, 650, 665 or 700 ran while a build drew a page's title at the left edge, Logitech's
 * place, before it was drawn in from the edge, `OUR_TITLE_XY`. No title of these setups is long enough to be cut where
 * the room it has shrank, so the file as run is the build with each title's x put back, `titlesAsRun`.
 */
const TITLES_AT_EDGE: ReadonlySet<string> = new Set(['h665-empty', 'h665-test', 'h700-test-bright']);

/**
 * `bytes` with every text a page draws at our title's place drawn at Logitech's, the x byte of each such instruction,
 * and the trailer checksum restamped; how many it moved, which the caller holds to be some.
 */
function titlesAsRun(bytes: Uint8Array): { bytes: Uint8Array; moved: number } {

  const c = parse(bytes);
  const out = new Uint8Array(bytes);
  // A program several pages draw is moved once.
  const seen = new Set<number>();
  let moved = 0;
  for (const record of modeRecords(c) ?? []) {
    for (const page of record.pages) {
      for (const one of screenProgram(c, page.program) ?? []) {
        const text = one.opcode === SCREEN_TEXT_AT || one.opcode === SCREEN_TEXT_INLINE;
        if (!text || seen.has(one.start)) continue;
        seen.add(one.start);
        if (one.operands[0] !== OUR_TITLE_XY[0] || one.operands[1] !== OUR_TITLE_XY[1]) continue;
        // The x is the byte after the opcode; a built file's blob is the file, so its offsets are the file's.
        out[one.start + 1] = FOUR_SLOT_TITLE_XY[0];
        moved += 1;
      }
    }
  }

  return { bytes: restamped(out), moved };

}

/** `json` read through the toolkit with its colour keys' entries stated as showing nothing, and how many were. */
function colourKeysBlank(json: unknown): { document: Recipe; blank: number } {
  let document = recipe.open(json);
  const colourKeys = new Set<string>(SCREEN_COLOUR_KEYS);
  const isColourKey = (item: recipe.ScreenEntryAnswer): boolean => 'command' in item && colourKeys.has(item.command.toLowerCase());
  const owners: recipe.Owner[] = [
    ...recipe.devices(document).map((one) => ({ device: one.id })),
    ...recipe.activities(document).map((one) => ({ activity: one.id })),
  ];
  let blank = 0;
  for (const owner of owners) {
    const answer = recipe.screen(document, owner);
    if (!answer.items.some(isColourKey)) continue;
    const items = answer.items.map((item): recipe.ScreenItem => {
      assert.ok('device' in item, 'a screen holding a colour key holds commands alone');
      const { isDefault: _default, label, ...entry } = item;
      if (isColourKey(item)) {
        blank += 1;
        return { ...entry, blank: true };
      }
      return label === undefined ? entry : { ...entry, label };
    });
    document = recipe.setScreen(document, owner, items).document;
  }
  return { document, blank };
}

test('the references a remote ran are its bench files byte for byte, stamped as their writes stamped them', slow(skipWithoutLab()), () => {
  const ran = REFERENCES.filter((r) => r.benchFile !== undefined);
  assert.deepEqual(ran.map((r) => r.name), ['one-empty', 'one-test', 'h665-empty', 'h665-test', 'h700-test-bright', 'h350-test']);
  assert.deepEqual(ran.filter((r) => r.synced === true).map((r) => r.name), ['h665-empty', 'h665-test']);
  for (const r of ran) {
    // Our record left out, for every one that ran before a build carried one. That the build with the
    // record is this build and the record and nothing else is `withOurRecord`'s claim, held in `ourrecord.test.ts`
    // beside the build's own tests, and the fingerprint above is of the build with it.
    let document: unknown = recipeOf(r.name);
    const beforeHelp = BEFORE_HELP.has(r.name);
    const asRun = COLOUR_KEYS_AS_RUN[r.name];
    if (asRun !== undefined) {
      const stated = colourKeysBlank(document);
      assert.equal(stated.blank, asRun, `${r.name}'s colour key entries`);
      document = stated.document;
    }
    // USB Connected's one line, as the remote ran it.
    if (BEFORE_USB_NOTICE.has(r.name)) {
      const stated = document as { choices?: Record<string, unknown> };
      document = { ...stated, choices: { ...stated.choices, usbNotice: false } };
    }
    // A synced one is built as the sync built it: from the document as the toolkit opens it, with our record.
    const helpLeftOut = beforeHelp || BEFORE_ONE_HELP.has(r.name) ? { activityHelp: false } : {};
    const built = r.synced === true
      ? buildFromRecipe(recipe.open(document), { builtAt: r.builtAt, account: ACCOUNT as never, ...helpLeftOut })
      : buildFromRecipe(document, { builtAt: r.builtAt, account: ACCOUNT as never, record: false, ...helpLeftOut });
    assert.equal(built.kind, 'configuration');
    const bytes = (built as { bytes: Uint8Array }).bytes;
    // The configuration writer stamps the moment of the write; the file family's writes nothing over the build.
    const stamped = r.stampedAt === undefined ? bytes : saveEdits(parse(bytes), [], r.stampedAt).bytes;
    // The identifiers as that build wrote them: two delay variables a device.
    const asRunIds = IDENTIFIERS_FROM_ZERO.has(r.name) ? identifiersAsRun(stamped) : { bytes: stamped, moved: 0 };
    if (IDENTIFIERS_FROM_ZERO.has(r.name)) {
      assert.equal(asRunIds.moved, 2 * (document as { devices: unknown[] }).devices.length, `${r.name}'s delay names`);
    }
    // The titles where that build drew them, at the left edge.
    const asRunTitles = TITLES_AT_EDGE.has(r.name) ? titlesAsRun(asRunIds.bytes) : { bytes: asRunIds.bytes, moved: 0 };
    if (TITLES_AT_EDGE.has(r.name)) assert.ok(asRunTitles.moved > 0, `${r.name}'s titles`);
    let written = asRunTitles.bytes;
    const bench = join(LAB!, r.benchFile!);
    assert.ok(existsSync(bench), `${r.name}: ${r.benchFile} is in the lab`);
    // Compared as a length and a count of differing bytes: a deep comparison of two files near a megabyte that differ
    // builds its message from a diff of both, which runs the test process out of memory, past seven gigabytes, and
    // has it killed with nothing reported.
    const onFile = new Uint8Array(readFileSync(bench));
    // Compared outside our record: the record carries the document's checksum, which moves with any change of the
    // document, so the bench file's record is put in its place and the trailer taken again, and what is held is that
    // the reference builds every other byte the bench unit holds.
    if (r.synced === true) {
      const ours = ourRecordExtent(parse(written));
      const theirs = ourRecordExtent(parse(onFile));
      assert.ok(ours !== undefined && theirs !== undefined, `${r.name}: both carry our record`);
      assert.deepEqual([ours.start, ours.length], [theirs.start, theirs.length], `${r.name}: our record's place`);
      const swapped = new Uint8Array(written);
      swapped.set(onFile.subarray(theirs.start, theirs.start + theirs.length), ours.start);
      written = restamped(swapped);
    }
    assert.equal(written.length, onFile.length, `${r.name} against ${r.benchFile}: its length`);
    let differing = 0;
    for (let i = 0; i < written.length; i += 1) if (written[i] !== onFile[i]) differing += 1;
    assert.equal(differing, 0, `${r.name} against ${r.benchFile}: bytes differing`);
  }
});
