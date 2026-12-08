/**
 * The generated blocks of the per remote reference, `reference/remotes/` and `reference/architectures/`.
 *
 * Those documents are hand written, one folder per model and one per architecture plus the model index
 * in `reference/remotes/README.md`, and a few of their facts already live in code: the skin table in `packages/base/src/models.ts`, the key list and the
 * measured scan codes in this package's own drawings, the screen raster in `packages/config`, the
 * product id in `packages/remote` and every write list in `packages/usb/src/rails.ts`. Typing those
 * into a document a second time is the two copies state this repository refuses everywhere else, and
 * the trigger for the reference was exactly that kind of drift: a session assumed something about a
 * model that nothing it read had stated.
 *
 * So a document carries a marked block, `<!-- generated:NAME -->` up to `<!-- /generated -->`, and
 * this script owns what is between the markers. Text outside them is never touched. Run without
 * arguments it checks, and exits 1 naming every block that differs from the code, every block a file
 * is missing and every marker this script does not know; `--write` rewrites the blocks in place.
 * `make remote-reference` and `make remote-reference-write` are the two spellings, and
 * `test/remotes.test.ts` runs the check in the suite, so a change to a source table that leaves a
 * document behind fails `make ts`.
 *
 * **It lives in `bin` of the silhouettes package and imports the other packages as dev dependencies**,
 * which is a choice and not a necessity. The drawing is the one source here that is about a model
 * rather than an architecture, and keeping the importer in `bin` leaves the library in `src` free of
 * any dependency, which is what FreeHarmony consumes.
 *
 * Adding a model is two lines: a row in `REMOTES` and the folder with its ten files, whose blocks
 * this then fills. Adding an architecture is a row in `ARCHITECTURES` the same way, naming the files its
 * folder holds and the blocks it carries. A model whose skins have no record in `MODELS_BY_SKIN`, or that has no screen,
 * gets rows that say so rather than a failure, which is what the Harmony 300 and 350 need.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SCREEN_SIZES } from '@freeharmony-sdk/config/node';
import { BASE_SLOT_COUNT, SLOT_MAPS } from '@freeharmony-sdk/config/internal';
import { PROFILES } from '@freeharmony-sdk/remote/read';
import {
  ARCH9_FLASH_TOP_MAX,
  ARCH9_FLASH_TOP_MIN,
  ARCH9_WINDOWS,
  ESCAPE_SUB_COMMANDS,
  FILE_BASED_PRODUCTS,
  FLASH_TOP_BYTE_BOUND,
  STORE_BLOCK_BYTES,
  STORE_OFFSET_IN_PAGE,
} from '@freeharmony-sdk/usb/internal';
import {
  ARCHITECTURES_WITH_A_LEARN_TARGET,
  ARCHITECTURES_WITH_A_RAM_WRITE_TARGET,
  ARCHITECTURES_WITH_A_REINSTALL_TARGET,
  ARCHITECTURES_WITH_A_RESET_TARGET,
  ARCHITECTURES_WITH_A_SETTINGS_WRITE_TARGET,
  ARCHITECTURES_WITH_A_WRITE_TARGET,
  ARCHITECTURES_WITH_AN_INVALIDATE_TARGET,
  CONFIG_REGION_BASE,
  ERASE_BLOCK_SIZE,
  LEARN_READ_ON,
  INSTALL_COPY_LIMIT,
  SETTINGS_WRITE_READ_ON,
  STAGING_REGION,
  STATUS_BYTE_READ_ON_APPLICATION,
  WRITABLE_CEILING,
} from '@freeharmony-sdk/usb/rails';
import {
  MODELS_BY_SKIN,
  SKINS_WITHOUT_A_MODEL_RECORD,
  SKINS_WITH_A_LONG_PRESS,
  hasLongPress,
} from '@freeharmony-sdk/base/models';

import { MODELS } from '../src/index.ts';
import { SCAN_SOURCES, scanFootnote } from '../src/types.ts';
import type { Key, Model as Drawing, ScanSource } from '../src/types.ts';
import { commandLine } from '@freeharmony-sdk/lab/cli';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

/** One model folder under `reference/remotes/`. */
interface RemoteFolder {
  readonly folder: string;
  /** The skins this folder describes, both regional variants where there are two. */
  readonly skins: readonly number[];
  /**
   * The drawing it uses, which may be a sibling's where the face is shared.
   *
   * **Absent for a model nobody has drawn yet**, which was the Harmony 885's case until its face was drawn and
   * the Harmony 890's folder's until the 890 Pro was drawn: plan 009 gives a model a full folder
   * before a unit or a drawing exists, so that a unit's arrival adds content and changes no path. Its keys and
   * display blocks then say that no drawing exists rather than failing, and `test/remotes.test.ts` names
   * exactly which folders may be without one, so a model that has a drawing cannot lose it unnoticed. Two rows are
   * without one: the Harmony Elite's, whose face is not read yet, and the Harmony Hub's, which has no face.
   */
  readonly drawing?: string;
  /**
   * The drawings of the model's other printings, where one model is sold with different words on the same
   * keys and each printing serves its own skins: the Harmony 300's European printing, skin 79, beside the US
   * one, skin 78, which is `drawing`. Each gets a keys block of its own on the keys page, named
   * `keys-<drawing>`, and the folder's skins are every printing's together, `test/remotes.test.ts`. A
   * regional twin whose face differs in a few keys as well is carried the same way: the Harmony 880, skin
   * 15, beside the 885, skin 17, its two chevron keys in place of the 885's four colour keys; and so is a
   * model whose face is another's printed otherwise, the Harmony 880 Pro, skin 39, in the same folder.
   */
  readonly printings?: readonly string[];
  /**
   * Skins the folder describes that none of its drawings serves, because that skin's face is not the one
   * drawn. `test/remotes.test.ts` holds the drawings' skins and these together to the folder's. The Harmony
   * 890's folder has two, the 890 and 895, beside the 890 Pro its drawing serves; the Harmony 880, skin 15, was
   * the case in the 885's folder until its drawing landed as a printing of that folder.
   */
  readonly undrawn?: readonly number[];
  readonly architecture: number;
  /**
   * Where the codec's raster for this architecture comes from, for the one row of `SCREEN_SIZES` that
   * is not measured from configurations' own full screen pictures.
   *
   * **The Harmony Touch is that row.** No configuration of a Touch has been read, section 200, so its
   * raster is read in the firmware instead, `tests/harmony_touch/test_harmony_touch_keys.py`. Before that reading
   * the codec had no row for it at all, and this field was `rasterFromDrawing`, naming the drawing's
   * raster from Logitech's user guide as the only source; `displayTable` refused a drawing with a screen
   * on an architecture with no row, and still does, since that is usually two sources disagreeing.
   */
  readonly rasterFrom?: string;
  /**
   * Why a model has no face to draw, neither keys nor a screen, said in words as the end of a sentence.
   *
   * **The Harmony Hub is that row.** Its keys block would otherwise say a drawing is still to come, and its
   * display block would print its remotes' raster, since a raster is keyed by architecture and the hub reports
   * the architecture its remotes report, 17, and would show its panel and touch as `no record`. With this both
   * blocks say there is nothing to draw and no panel. The Harmony 300 and 350 need nothing of the kind: they have
   * keys and a drawing, and their architecture has no raster at all.
   */
  readonly noFace?: string;
  /**
   * The files the folder holds, when they are not the ten every model folder has. Plan 009 section 5:
   * `test/remotes.test.ts` compares each folder with its row, so a folder that gains or loses a file
   * without its row saying so fails, and a row is where a folder with a different shape says it has one.
   */
  readonly files?: readonly string[];
  /**
   * The USB product id of a model in the **file based** family, which `PROFILES` does not list because
   * the command protocol never reads it.
   *
   * `FILE_BASED_PRODUCTS` in `packages/usb/src/transport.ts` holds the ids and deliberately maps none to
   * a model, since one id covers two models. So the row says which id its model enumerates as, measured
   * on a unit (sections 193 and 195), and the generator refuses an id that list does not hold. Until
   * plan 009's step 3.4 the usb identity block of these folders printed `none` for the product id, which
   * read as a measurement of nothing.
   */
  readonly fileBasedProduct?: number;
}

/**
 * The ten files of a model folder, `docs/README.md`'s "How the reference is kept": a missing file reads as
 * "nothing known", where a file whose section says "not checked" reads as what it is.
 */
export const MODEL_FILES: readonly string[] = ['README.md', 'behaviour.md', 'display.md', 'features.md',
  'firmware.md', 'hardware.md', 'keys.md', 'memory.md', 'misc.md', 'usb.md'];

/**
 * The blocks an architecture folder can carry. The pointer table's alignment is not among them: it is one
 * table across every architecture, in `reference/config-format/container.md`, and each folder links there.
 */
type ArchitectureBlock = 'skins' | 'memory-constants' | 'usb-identity' | 'write-rails';

/** One architecture folder under `reference/architectures/`. */
interface ArchitectureFolder {
  readonly folder: string;
  readonly architecture: number;
  /**
   * Which blocks the folder carries. The memory constants and the write rails are stated for the
   * architectures this library writes to, the Harmony 600, 650 and 700's and the Harmony 525's, so
   * an architecture the library never opens, the Harmony 300 and 350's, carries neither: a table of
   * `none` and `no` would say less than its folder's prose and look like a measurement.
   */
  readonly blocks: readonly ArchitectureBlock[];
  /**
   * The files the folder holds. Unlike a model folder an architecture folder has no fixed shape: the
   * file based family has no compiler page because nothing compiles for it here, and a thin folder may
   * hold three files. So every row names its own, and the test holds the folder to the row.
   */
  readonly files: readonly string[];
}

/**
 * The model folders that exist. The Harmony 650 uses the Harmony 600's drawing, because the 600, 650 and
 * 700 share one face, a statement made holding the three; `reference/remotes/harmony-650/keys.md` says so
 * beside the table.
 */
export const REMOTES: readonly RemoteFolder[] = [
  { folder: 'harmony-one', skins: [54, 59], drawing: 'one', architecture: 12 },
  // Neither model has a record in `MODELS_BY_SKIN`, so their skin and capability rows say so rather
  // than failing: 78 and 79 are named by `SKINS_WITHOUT_A_MODEL_RECORD`, and 104 by nothing in
  // models.ts but `SKINS_WITH_A_LONG_PRESS`. The 300 has two drawings, one per printing, both taking the
  // 350's shapes: the US printing for skin 78 and the European one for skin 79.
  {
    folder: 'harmony-300', skins: [78, 79], drawing: 'h300', printings: ['h300eu'], architecture: 16,
    fileBasedProduct: 0xc124,
  },
  { folder: 'harmony-350', skins: [104], drawing: 'h350', architecture: 16, fileBasedProduct: 0xc124 },
  { folder: 'harmony-600', skins: [71, 73], drawing: 'h600', architecture: 14 },
  { folder: 'harmony-650', skins: [72, 74], drawing: 'h650', architecture: 14 },
  { folder: 'harmony-700', skins: [66, 69], drawing: 'h700', architecture: 14 },
  // Skin 75 alone, read off a remote. The drawing is the 700's face with its own model number, `h665.ts`, on a
  // person's comparison of the two.
  { folder: 'harmony-665', skins: [75], drawing: 'h665', architecture: 14 },
  // Skin 22 alone, as the drawing serves it. Skin 18, the Harmony 520, is the same remote under its
  // other regional name in `MODELS_BY_SKIN`, but its face lacks the four teletext keys this drawing
  // carries, `reference/remotes/harmony-525/README.md`, so it is not this drawing's skin and not this
  // folder's.
  { folder: 'harmony-525', skins: [22], drawing: 'h525', architecture: 9 },
  // Skin 67 alone, as the drawing serves it; whether skin 68, the Harmony 510, has this face is not checked.
  { folder: 'harmony-515', skins: [67], drawing: 'h515', architecture: 9 },
  // Skin 48 alone, read off a remote. Skin 41, the Harmony 550, is its regional twin in `MODELS_BY_SKIN`, and
  // whether the two share a face is not checked.
  { folder: 'harmony-555', skins: [48], drawing: 'h555', architecture: 9 },
  // **Architecture 17 is what the remote reports**, `/sys/sysinfo` read off a unit, section 200, and
  // Logitech's own specification says 18, section 197. The drawing takes the remote's word and so
  // does this row; the folder states both.
  {
    folder: 'harmony-touch', skins: [99], drawing: 'touch', architecture: 17, fileBasedProduct: 0xc12b,
    rasterFrom: 'read in the firmware, since no configuration of this model has been read: the screens\' own constants, the kernel\'s panel entry, the drawing library and the touch driver, `tests/harmony_touch/test_harmony_touch_keys.py`',
  },
  // The two models plan 009's step 3.5 gave folders before a unit or a drawing existed. One folder per
  // regional pair, named for one of the two as `harmony-525` is: skins 15 and 17 are the Harmony 880 and
  // 885, one remote under two regional names, and 19 and 23 the Harmony 890 and 895.
  // The 885 is drawn, off a photograph, `h885.ts`, for skin 17. The Harmony 880 Pro, skin 39, is the 885's face
  // with six keys printed otherwise, `h880pro.ts`, and the same application build with its own skin, so it is a
  // printing of this folder rather than a folder of its own.
  { folder: 'harmony-885', skins: [17, 39], drawing: 'h885', printings: ['h880pro'], architecture: 8 },
  // Skin 15, the Harmony 880, read off a remote. **Its face is not the 885's**: two keys printed with an up and a
  // down chevron at the bottom of the band, where the 885 has its four colour keys, and `HARMONY TECHNOLOGY` above
  // the screen where the 885 prints its name, `h880.ts`, the 885's drawing with that band and nameplate. It was a
  // printing of the 885's folder until a unit of it was read; with a unit and every key measured it has a folder
  // of its own, which states what is the 880's own and links the 885's for what the two share.
  { folder: 'harmony-880', skins: [15], drawing: 'h880', architecture: 8 },
  // The 890 and 895 are not drawn. The Harmony 890 Pro, skin 40, is: the 880 Pro's face on this architecture,
  // `h890pro.ts`, so this folder's drawing is the Pro's, and 19 and 23, whose faces are not the Pro's (a
  // photograph of an 890 shows the 880's two chevron keys and `MUTE` and `PREV` on the edge keys), are named
  // as undrawn.
  { folder: 'harmony-890', skins: [19, 23, 40], drawing: 'h890pro', undrawn: [19, 23], architecture: 10 },
  // Skin 44 alone, as the drawing serves it. Skin 45, the Harmony 785, is the same remote under its other
  // regional name in `MODELS_BY_SKIN`, but a photograph of it shows four colour keys under the transport keys
  // that the 720 does not have, so it is not this drawing's skin and has a folder of its own below.
  { folder: 'harmony-720', skins: [44], drawing: 'h720', architecture: 8 },
  // Skin 45, the Harmony 785, read off two remotes: the 720's application build, but a face with keys the 720's has not,
  // so a folder of its own, and a drawing of its own, `h785.ts`: the 720's face with a row of colour keys.
  { folder: 'harmony-785', skins: [45], drawing: 'h785', architecture: 8 },
  // The two models of a Harmony Elite set, each read off a unit: the remote reports skin 111 and the hub skin 106,
  // both architecture 17, and they enumerate as `0xC12B`, the Touch's id, and `0xC129`. Neither is drawn: the
  // Elite's face is not read yet, and the hub has no face to draw. Skin 112, the Harmony 950, is not the Elite's
  // folder's, no unit of it having been read.
  {
    folder: 'harmony-elite', skins: [111], architecture: 17, fileBasedProduct: 0xc12b,
    rasterFrom: 'read in the firmware for the Harmony Touch, whose image this model runs; this model\'s own panel is not checked',
  },
  {
    folder: 'harmony-hub', skins: [106], architecture: 17, fileBasedProduct: 0xc129,
    noFace: 'its firmware drives no keys and no screen',
  },
];

/** The five files of a full architecture folder, and the same with the page on what Logitech's compiler writes. */
const ARCHITECTURE_FILES: readonly string[] = ['README.md', 'firmware.md', 'memory.md', 'misc.md', 'usb.md'];
const WITH_A_COMPILER: readonly string[] = [...ARCHITECTURE_FILES, 'compiler.md'];

export const ARCHITECTURES: readonly ArchitectureFolder[] = [
  {
    folder: 'harmony-600-650-700', architecture: 14, files: WITH_A_COMPILER,
    blocks: ['skins', 'memory-constants', 'usb-identity', 'write-rails'],
  },
  { folder: 'harmony-300-350', architecture: 16, files: ARCHITECTURE_FILES, blocks: ['skins', 'usb-identity'] },
  // Named for the 5xx series rather than for the one bench model, because the skins it lists are every
  // model `MODELS_BY_SKIN` places on architecture 9, the Harmony 510, 515, 520 and the Xbox 360 remote
  // among them.
  {
    folder: 'harmony-5xx', architecture: 9, files: ARCHITECTURE_FILES,
    blocks: ['skins', 'memory-constants', 'usb-identity', 'write-rails'],
  },
  // The Harmony One alone, plan 009's architecture folder for it: until step 3.2 its platform was stated
  // in the model's folder, on the ground that one model needs no folder to share with. It carries every
  // block the Harmony 600, 650 and 700's folder does, since this library writes to both architectures,
  // and its compiler page is the Harmony 600's counterpart.
  {
    folder: 'harmony-one', architecture: 12, files: WITH_A_COMPILER,
    blocks: ['skins', 'memory-constants', 'usb-identity', 'write-rails'],
  },
  // The two architectures this project knows only from contributed configurations and, for arch 8,
  // firmware images, plan 009's step 3.5. **Neither carries the memory constants, the USB identity or
  // the write rails**, for the reason the Harmony 300 and 350's folder gives: this library opens no
  // remote of either, so every row would read `none` or `no`, which says less than the folder's prose
  // and looks like a measurement. The pointer table's alignment, which is what a reader of these
  // configurations depends on most, is the container page's one table for every architecture.
  { folder: 'harmony-880-885', architecture: 8, files: ARCHITECTURE_FILES, blocks: ['skins'] },
  { folder: 'harmony-890-895', architecture: 10, files: ARCHITECTURE_FILES, blocks: ['skins'] },
  // The Harmony Touch's generation, plan 009's thin folder of three files, and three more, one per group of the
  // documents a sync hands the remote: no memory page, because no address on it
  // has been read, and no misc page, because nothing is left over. 17 is the remote's own
  // number and Logitech's templates say 18, section 197, so this row takes the remote's word the way the
  // model's row does and the folder's README states both. It carries the skin table alone: the USB
  // identity block would be a row of `none`, since `openHarmony` never opens this family, and the
  // model's usb.md already says so beside its own copy of that block. `api` is a folder: the remote's interface
  // as an API, one page per group of requests, indexed by its own README.
  {
    folder: 'harmony-touch', architecture: 17,
    files: ['README.md', 'activities-and-buttons.md', 'answering-a-sync.md', 'api', 'devices-and-infrared.md', 'favourites-and-settings.md', 'firmware.md', 'hub', 'remote-and-hub.md', 'usb.md'],
    blocks: ['skins'],
  },
];

/**
 * Where an architecture's external flash sits in the protocol's address space, and the constants that
 * say so.
 *
 * Every architecture but one states a ceiling, `FLASH_TOP_BYTE_BOUND`, with the flash starting at the
 * bottom of the space. **Arch 9 (Harmony 525) states a window instead**, top bytes `0x80` to `0x87`, a
 * megabyte up, sections 76 and 119, so reading its size off the ceiling table finds nothing and reading
 * it as a ceiling would call 512 KiB eight and a half megabytes. The literal 9 is the one
 * `validateRegionByte` in `packages/usb/src/protocol.ts` tests as well.
 */
function flashSpan(architecture: number): { start: number; end: number; constants: string } | undefined {
  const bound = FLASH_TOP_BYTE_BOUND[architecture];
  if (bound !== undefined) return { start: 0, end: bound << 16, constants: '`FLASH_TOP_BYTE_BOUND`' };
  if (architecture === 9) {
    return {
      start: ARCH9_FLASH_TOP_MIN << 16,
      end: (ARCH9_FLASH_TOP_MAX + 1) << 16,
      constants: '`ARCH9_FLASH_TOP_MIN` and `ARCH9_FLASH_TOP_MAX`',
    };
  }
  return undefined;
}

/** Every skin a folder of this architecture names, so a skin with no model record still gets a row. */
function folderSkins(architecture: number): number[] {
  return REMOTES.filter((r) => r.architecture === architecture).flatMap((r) => r.skins);
}

function hex(n: number, width = 6): string {
  return `0x${n.toString(16).toUpperCase().padStart(width, '0')}`;
}

function kib(n: number): string {
  return n % 1024 === 0 ? `${n / 1024} KiB` : `${n} bytes`;
}

function yes(b: boolean): string {
  return b ? 'yes' : 'no';
}

function provenance(source: string): string {
  return `Generated from ${source} by \`make remote-reference-write\`. Change the source, not this block.`;
}

/** The cell a skin with no record in `MODELS_BY_SKIN` gets for a field only that table holds. */
const NO_RECORD = 'no record';

/** A skin's model name: the record's, else the catalogue name `SKINS_WITHOUT_A_MODEL_RECORD` keeps. */
function modelName(skin: number): string {
  const m = MODELS_BY_SKIN[skin];
  if (m !== undefined) return `Harmony ${m.name}`;
  const named = SKINS_WITHOUT_A_MODEL_RECORD[skin];
  return named === undefined ? `${NO_RECORD} in models.ts` : `Harmony ${named}, ${NO_RECORD}`;
}

/** The skins of one model folder, with the fields models.ts holds for each. */
function skinTable(skins: readonly number[], architecture: number): string {
  // The provenance names `SKINS_WITHOUT_A_MODEL_RECORD` only where a row came from it.
  // Skin 104 has neither a record nor a catalogue name, so its folder cites the first table alone.
  const source = skins.every((s) => SKINS_WITHOUT_A_MODEL_RECORD[s] === undefined)
    ? '`MODELS_BY_SKIN` in `packages/base/src/models.ts`'
    : '`MODELS_BY_SKIN` and `SKINS_WITHOUT_A_MODEL_RECORD` in `packages/base/src/models.ts`';
  const rows = skins.map((skin) => {
    const m = MODELS_BY_SKIN[skin];
    if (m === undefined) {
      // The architecture is the folder's, not the table's, and the row says which of the two it is.
      return `| ${skin} | ${modelName(skin)} |  | ${architecture}, the folder's | ${NO_RECORD} | ${NO_RECORD} |  |`;
    }
    return `| ${skin} | ${modelName(skin)} | ${m.alias === undefined ? '' : `Harmony ${m.alias}`} `
      + `| ${m.architecture} | ${m.panel} | ${yes(m.touch)} | ${m.firmwareSeen ?? ''} |`;
  });
  return [
    '| skin | model | regional twin | architecture | panel | touch | newest firmware the forum table knows |',
    '|---|---|---|---|---|---|---|',
    ...rows,
    '',
    provenance(source),
  ].join('\n');
}

/** The capability fields of models.ts, per skin. */
function featureTable(skins: readonly number[]): string {
  const rows = skins.map((skin) => {
    const m = MODELS_BY_SKIN[skin];
    if (m === undefined) {
      const none = NO_RECORD;
      return `| ${skin} | ${none} | ${none} | ${none} | ${none} | ${none} | ${yes(hasLongPress(skin))} |`;
    }
    return `| ${skin} | ${m.maxDevices} | ${m.favourites ?? 'none'} | ${yes(m.macros)} | ${yes(m.pageButton)} `
      + `| ${yes(m.soundPictureButtons)} | ${yes(hasLongPress(skin))} |`;
  });
  return [
    '| skin | max devices | favourite channel buttons | sequences | page button | sound and picture keys | long press |',
    '|---|---|---|---|---|---|---|',
    ...rows,
    '',
    provenance('`MODELS_BY_SKIN` and `hasLongPress` in `packages/base/src/models.ts`'),
  ].join('\n');
}

/**
 * A scan code's cell, with the footnote of the archive section or test that established it.
 *
 * **The footnote is the drawing's `scanFrom`, printed as plan 009 section 4's label `[^sN]`**, or the
 * test's own label where the source is a test, `scanFootnote`, so the page
 * this block lands in must define that label, and `tests/project/test_reference.py` fails a page that references
 * one it does not define. That coupling is the point: a scan code is a fact in the reference like any
 * other and carries its evidence, and the evidence words belong to the page, which knows whether its
 * model is the one the code was measured on or one that shares the face.
 */
function scanCell(k: Key): string {
  if (k.scan !== undefined) {
    if (k.scanFrom === undefined) throw new Error(`${k.name} carries scan ${k.scan} and no scanFrom`);
    return `${k.scan} (${hex(k.scan, 2)})[^${scanFootnote(k.scanFrom)}]`;
  }
  if (k.scanCandidates !== undefined) return `one of ${k.scanCandidates.join(' or ')}`;
  return 'not measured';
}

/**
 * How many scan codes each source gave, as a clause: "32 named through ...[^s133], 4 decided ...[^s398]".
 *
 * This is what settled the Harmony One's count: the block said 34 carried a measured code while the page
 * said 32, because the two strips beside the screen come from the touch hit map and not from the button
 * maps, and nothing in the sentence said so. Counting per source makes every number in it name its own.
 */
function scanSources(drawing: Drawing): string {
  const counts = new Map<ScanSource, number>();
  for (const k of drawing.keys) {
    if (k.scanFrom !== undefined) counts.set(k.scanFrom, (counts.get(k.scanFrom) ?? 0) + 1);
  }
  // The largest source first, which is the button maps wherever there are any, and in the table's order
  // after that. A key of `SCAN_SOURCES` that spells a number is a section, the rest are tests' labels.
  const order = Object.keys(SCAN_SOURCES).map((s) => (/^\d+$/.test(s) ? Number(s) : s) as ScanSource);
  const sources = order.filter((s) => counts.has(s))
    .sort((a, b) => (counts.get(b)! - counts.get(a)!) || order.indexOf(a) - order.indexOf(b));
  return sources.map((s) => `${counts.get(s)} ${SCAN_SOURCES[s]}[^${scanFootnote(s)}]`).join('; ');
}

function keyTable(drawing: Drawing): string {
  const kindOrder = { keypad: 0, screen: 1, touch: 2 } as const;
  const keys = [...drawing.keys].sort((a, b) =>
    kindOrder[a.kind] - kindOrder[b.kind]
      || (a.scan ?? 1000) - (b.scan ?? 1000)
      || a.name.localeCompare(b.name));
  const rows = keys.map((k) => {
    const printed = (k.labels ?? []).map((l) => l.text).join(', ');
    return `| \`${k.name}\` | ${k.kind} | ${k.src} | ${scanCell(k)} | ${k.zone ?? ''} | ${printed} |`;
  });
  const scanned = drawing.keys.filter((k) => k.scan !== undefined).length;
  const narrowed = drawing.keys.filter((k) => k.scanCandidates !== undefined).length;
  const kinds = (kind: Key['kind']): number => drawing.keys.filter((k) => k.kind === kind).length;
  // Each clause appears only where it has something to count, so a drawing with no scan code at all
  // reads as one sentence about its keys and nothing about codes it does not have.
  const codes = scanned === 0
    ? ' None carries a scan code.'
    : ` ${scanned} carry a scan code: ${scanSources(drawing)}.`;
  const candidates = narrowed === 0 ? '' : ` ${narrowed} are narrowed to a set of candidate codes and not decided.`;
  return [
    // A touch key is counted only where a drawing has one, the Harmony One's, so the sentence on
    // every other model reads as it did before the One's folder existed.
    `${drawing.keys.length} keys on the drawing \`${drawing.id}\`, ${kinds('keypad')} on the keypad`
      + `${kinds('touch') > 0 ? `, ${kinds('touch')} on the touch panel` : ''} and `
      + `${kinds('screen')} that the screen speaks for.${codes}${candidates}`,
    '',
    '| key | kind | name from | scan code | screen zone | printed on or beside it |',
    '|---|---|---|---|---|---|',
    ...rows,
    '',
    provenance(`\`packages/silhouettes/src/models/${drawing.id}.ts\``),
  ].join('\n');
}

/**
 * The keys block of a model nobody has drawn. One sentence and the provenance, and no table: a key
 * list from anywhere else, a configuration's key table say, would be a second source of the keys for
 * a model whose drawing will become the first, and the folder's prose is where what is known from
 * configurations is stated with its footnotes.
 */
function noDrawingKeys(remote: RemoteFolder): string {
  if (remote.noFace !== undefined) {
    return [
      `Nothing to draw and no key to list: ${remote.noFace}, as the row for \`${remote.folder}\` in \`REMOTES\` says.`,
      '',
      provenance('`REMOTES` in `packages/silhouettes/bin/remotes.ts`'),
    ].join('\n');
  }

  return [
    `No drawing of this model exists yet, so no key is listed here: the row for \`${remote.folder}\` in`
      + ' `REMOTES` names none. A drawing added to `packages/silhouettes` fills this block.',
    '',
    provenance('`REMOTES` in `packages/silhouettes/bin/remotes.ts`'),
  ].join('\n');
}

function displayTable(remote: RemoteFolder, drawing: Drawing | undefined): string {
  const { architecture, skins } = remote;
  const size = SCREEN_SIZES[architecture];
  if (drawing === undefined) return undrawnDisplayTable(remote);
  // A model with no screen has neither a raster nor a screen on its drawing, and both are stated as
  // absent. A raster with no screen on the drawing, or the reverse, is a disagreement and refused.
  if ((size === undefined) !== (drawing.screen === undefined)) {
    throw new Error(`architecture ${architecture} and the drawing ${drawing.id} disagree about a screen`);
  }
  const panels = [...new Set(skins.map((s) => MODELS_BY_SKIN[s]?.panel ?? NO_RECORD))].join(', ');
  const touch = [...new Set(skins.map((s) => {
    const m = MODELS_BY_SKIN[s];
    return m === undefined ? NO_RECORD : yes(m.touch);
  }))].join(', ');
  const raster = size === undefined
    ? `| raster | none: no entry for architecture ${architecture} | \`SCREEN_SIZES\` in \`packages/config/src/screens/render.ts\` |`
    : `| raster | ${size.width} by ${size.height} pixels | \`SCREEN_SIZES\` in \`packages/config/src/screens/render.ts\`, ${remote.rasterFrom ?? 'measured from the configurations\' full screen pictures'} |`;
  const drawn = drawing.screen === undefined
    ? `| raster on the drawing | no screen on the drawing | \`${drawing.id}.ts\` |`
    : `| raster on the drawing | ${drawing.screen.pixels.width} by ${drawing.screen.pixels.height} | \`${drawing.id}.ts\`, which must agree with the row above |`;
  return [
    '| field | value | from |',
    '|---|---|---|',
    raster,
    drawn,
    `| panel | ${panels} | \`packages/base/src/models.ts\` |`,
    `| touch | ${touch} | \`packages/base/src/models.ts\`, and \`touch\` on the drawing's screen is ${yes(drawing.screen?.touch ?? false)} |`,
    '',
    provenance('`packages/config`, `packages/usb` and the drawing'),
  ].join('\n');
}

/**
 * The display block of a model nobody has drawn: the codec's raster and the model table's fields, with
 * the drawing's row saying there is none. The refusal `displayTable` makes when a raster and a drawing
 * disagree has nothing to compare here, so it does not apply; the raster stands on the configurations, or on
 * what the row's `rasterFrom` names. A row with `noFace` gets `faceless` instead.
 */
function undrawnDisplayTable(remote: RemoteFolder): string {
  if (remote.noFace !== undefined) return faceless(remote, remote.noFace);
  const { architecture, skins } = remote;
  const size = SCREEN_SIZES[architecture];
  const panels = [...new Set(skins.map((s) => MODELS_BY_SKIN[s]?.panel ?? NO_RECORD))].join(', ');
  const touch = [...new Set(skins.map((s) => {
    const m = MODELS_BY_SKIN[s];
    return m === undefined ? NO_RECORD : yes(m.touch);
  }))].join(', ');
  // A raster that is not measured from configurations names where it was read, as `displayTable` does.
  let raster: string;
  if (size === undefined) {
    raster = `| raster | none: no entry for architecture ${architecture} | \`SCREEN_SIZES\` in \`packages/config/src/screens/render.ts\` |`;
  } else {
    raster = `| raster | ${size.width} by ${size.height} pixels | \`SCREEN_SIZES\` in \`packages/config/src/screens/render.ts\`, ${remote.rasterFrom ?? 'measured from the configurations\' full screen pictures'} |`;
  }

  return [
    '| field | value | from |',
    '|---|---|---|',
    raster,
    `| raster on the drawing | no drawing of this model exists yet | \`REMOTES\` in \`packages/silhouettes/bin/remotes.ts\` |`,
    `| panel | ${panels} | \`packages/base/src/models.ts\` |`,
    `| touch | ${touch} | \`packages/base/src/models.ts\` |`,
    '',
    provenance('`packages/config`, `packages/usb` and the model folders\' rows'),
  ].join('\n');
}

/**
 * The display block of a model with no face: no raster, nothing to draw and no panel, each said rather than
 * left as `no record`, which would read as a screen nobody has looked up. The architecture's raster is not
 * consulted, since it may be another model's.
 */
function faceless(remote: RemoteFolder, why: string): string {
  const from = '`REMOTES` in `packages/silhouettes/bin/remotes.ts`';
  return [
    '| field | value | from |',
    '|---|---|---|',
    `| raster | none: ${why} | ${from} |`,
    `| raster on the drawing | nothing to draw | ${from} |`,
    `| panel | none | ${from} |`,
    `| touch | none | ${from} |`,
    '',
    provenance(from),
  ].join('\n');
}

/**
 * Where each base slot sits on every architecture `SLOT_MAPS` holds, one table in
 * `reference/config-format/container.md`, which the architecture folders link to rather than carrying a
 * copy each: plan 009's one home per fact, applied to a generated fact as much as to a written one.
 *
 * **What an empty cell means depends on whether the map is complete, and the table says which.** On
 * arch 10 (Harmony 890 and 895) `undefined` is a base slot the architecture does not have; on arch 16
 * (Harmony 300 and 350) it is one not yet identified, and `gspm.ts` documents the two the other way up on
 * purpose. The test told apart here is the map's own: a complete map places base slots 18 and 19, the
 * two NULLs every container of the base layout ends in, and a partial one leaves them unplaced, so
 * no architecture number is written into this function.
 *
 * **The raw slot count is derived for a complete map only.** Base slots 18 and 19 being placed, the
 * highest raw slot named is the last the container carries: 20 on arch 8, a 21 slot table, and 22 on
 * arch 10, a 23 slot one, which is what each container's own format word states, section 194. A partial
 * map says nothing about the slots it leaves unread, so its count is the container page's table, which
 * reads it off the marker.
 */
function slotMapsTable(): string {
  const architectures = Object.keys(SLOT_MAPS).map(Number).sort((x, y) => x - y);
  const complete = (map: readonly (number | undefined)[]): boolean =>
    map[BASE_SLOT_COUNT - 1] !== undefined && map[BASE_SLOT_COUNT - 2] !== undefined;
  const list = (ns: readonly number[]): string => (ns.length === 0 ? 'none' : ns.join(', '));
  const heading = architectures.map((architecture) => {
    const folder = ARCHITECTURES.find((f) => f.architecture === architecture)?.folder;
    if (folder === undefined) throw new Error(`no architecture folder for ${architecture}`);
    return `[${architecture}](../architectures/${folder}/memory.md)`;
  });
  const mapOf = (architecture: number): readonly (number | undefined)[] => {
    const map = SLOT_MAPS[architecture];
    if (map === undefined) throw new Error(`no slot map for architecture ${architecture}`);
    return map;
  };
  const summary = architectures.map((architecture, i) => {
    const map = mapOf(architecture);
    const present = map.filter((raw): raw is number => raw !== undefined);
    const empty = map.map((raw, base) => (raw === undefined ? base : -1)).filter((base) => base >= 0);
    if (!complete(map)) {
      return `| ${heading[i]} | partial | ${present.length} | unread: ${list(empty)} | not derived |`;
    }
    const slots = Math.max(...present) + 1;
    const unnamed = Array.from({ length: slots }, (_unused, raw) => raw).filter((raw) => !present.includes(raw));
    return `| ${heading[i]} | complete, ${slots} raw slots | ${present.length} | absent: ${list(empty)} | ${list(unnamed)} |`;
  });
  const rows = Array.from({ length: BASE_SLOT_COUNT }, (_unused, base) =>
    `| ${base} | ${architectures.map((architecture) => mapOf(architecture)[base] ?? '').join(' | ')} |`);
  return [
    '| architecture | map | base slots placed | the others | raw slots no base slot names |',
    '|---|---|---|---|---|',
    ...summary,
    '',
    'Each base slot\'s raw slot, by architecture; an empty cell is one the row above names absent or unread:',
    '',
    `| base slot | ${heading.join(' | ')} |`,
    `|---|${architectures.map(() => '---').join('|')}|`,
    ...rows,
    '',
    provenance('`SLOT_MAPS` in `packages/config/src/container/slots.ts`'),
  ].join('\n');
}

/**
 * The identity block of the file based family: the product id its models enumerate as, and nothing about
 * flash or the escape, which this family does not have.
 *
 * The id comes from the folders' rows, checked against `FILE_BASED_PRODUCTS`, so a row naming an id
 * that list does not hold fails here rather than printing a number the transport would not recognise.
 *
 * **On a model's page the id is that model's own, and on an architecture's page every model's.** The two were
 * the same while each file based architecture had one id, the Harmony 300 and 350's `0xC124` and the Touch's
 * `0xC12B`; the Harmony Hub enumerates as `0xC129` on the Touch's architecture, so the Touch's page would
 * otherwise print the hub's id beside its own.
 */
function fileBasedIdentity(architecture: number, remote?: RemoteFolder): string {
  const rows = remote?.fileBasedProduct === undefined
    ? REMOTES.filter((r) => r.architecture === architecture)
    : [remote];
  const ids = [...new Set(rows.map((r) => r.fileBasedProduct).filter((id): id is number => id !== undefined))]
    .sort((a, b) => a - b);
  for (const id of ids) {
    if (!FILE_BASED_PRODUCTS.includes(id)) throw new Error(`${hex(id, 4)} is not in FILE_BASED_PRODUCTS`);
  }
  return [
    '| field | value | from |',
    '|---|---|---|',
    `| USB product id | ${ids.map((id) => hex(id, 4)).join(', ')}, file based | \`FILE_BASED_PRODUCTS\` in \`packages/usb/src/transport.ts\`, and the model's row in \`REMOTES\` |`,
    '| flash addresses and escape sub commands | none: a file based remote is read by file name, and `openHarmony` refuses it | `isFileBasedRemote` in `packages/usb/src/transport.ts` |',
    '',
    provenance('`packages/usb` and `REMOTES` in `packages/silhouettes/bin/remotes.ts`'),
  ].join('\n');
}

/**
 * How far an escape row was read, where it is narrower than the architecture. The row is keyed by
 * architecture and printed on every model's page of it, and arch 8's was read in the Harmony 880 and 885
 * application 4.4 only (`tests/harmony_880_885/test_harmony_885_write_end.py`): the 720, the 785 and the 880 Pro run other
 * builds. Pointed out by a review when the row first appeared on the 720's page.
 */
const ESCAPE_SCOPE: Readonly<Record<number, string>> = {
  8: ' in the Harmony 880 and 885 application 4.4; other arch 8 models not read',
};

/** The identity block of an architecture's page, or with `remote` of that model's page. */
function usbIdentity(architecture: number, remote?: RemoteFolder): string {
  const profiles = PROFILES.filter((p) => p.architecture === architecture);
  // The file based family has no profile; its rows name the product id instead.
  if (profiles.length === 0 && REMOTES.some((r) => r.architecture === architecture && r.fileBasedProduct !== undefined)) {
    return fileBasedIdentity(architecture, remote);
  }
  const bound = FLASH_TOP_BYTE_BOUND[architecture];
  const escapes = ESCAPE_SUB_COMMANDS[architecture] ?? [];
  const span = flashSpan(architecture);
  // A ceiling is one row and the arch 9 window is two: where the flash is, and the four smaller
  // windows the same validator serves before it reaches the flash test, section 119.
  const flashRows = bound === undefined && span !== undefined
    ? [
      `| flash top bytes accepted | ${hex(ARCH9_FLASH_TOP_MIN, 2)} to ${hex(ARCH9_FLASH_TOP_MAX, 2)}, so external flash is ${hex(span.start)} to ${hex(span.end)} | ${span.constants} in \`packages/usb/src/protocol.ts\` |`,
      `| the other windows | ${Object.entries(ARCH9_WINDOWS).map(([top, w]) => `${hex(Number(top), 2)} ${w.region} below ${hex(w.bound, 4)}`).join(', ')} | \`ARCH9_WINDOWS\` in \`packages/usb/src/protocol.ts\` |`,
    ]
    : [`| first refused flash top byte | ${bound === undefined ? 'none read' : `${hex(bound, 2)}, so external flash ends at ${hex(bound << 16)}`} | \`FLASH_TOP_BYTE_BOUND\` in \`packages/usb/src/protocol.ts\` |`];
  return [
    '| field | value | from |',
    '|---|---|---|',
    `| USB product id | ${profiles.map((p) => hex(p.productId, 4)).join(', ') || 'none'} | \`PROFILES\` in \`packages/remote/src/read.ts\` |`,
    ...flashRows,
    `| escape sub commands dispatched | ${escapes.length === 0 ? 'none read' : `${escapes.map((e) => hex(e, 2)).join(', ')}${ESCAPE_SCOPE[architecture] ?? ''}`} | \`ESCAPE_SUB_COMMANDS\` in \`packages/usb/src/protocol.ts\` |`,
    '',
    provenance('`packages/remote` and `packages/usb`'),
  ].join('\n');
}

function architectureSkins(architecture: number): string {
  const recorded = Object.keys(MODELS_BY_SKIN).map(Number)
    .filter((s) => MODELS_BY_SKIN[s]?.architecture === architecture);
  const unrecorded = folderSkins(architecture).filter((s) => MODELS_BY_SKIN[s] === undefined);
  const skins = [...new Set([...recorded, ...unrecorded])].sort((a, b) => a - b);
  const rows = skins.map((skin) => {
    const m = MODELS_BY_SKIN[skin];
    if (m === undefined) return `| ${skin} | ${modelName(skin)} | ${NO_RECORD} | ${NO_RECORD} | ${NO_RECORD} |  |`;
    return `| ${skin} | ${modelName(skin)} | ${m.panel} | ${m.maxDevices} | ${m.favourites ?? 'none'} | ${m.firmwareSeen ?? ''} |`;
  });
  // The provenance names the second table only where a row came from it, so a folder whose skins all
  // have a record reads exactly as it did before.
  const source = unrecorded.length === 0
    ? '`MODELS_BY_SKIN` in `packages/base/src/models.ts`'
    : '`MODELS_BY_SKIN` and `SKINS_WITHOUT_A_MODEL_RECORD` in `packages/base/src/models.ts`, and the skins the model folders name';
  return [
    '| skin | model | panel | max devices | favourite channel buttons | newest firmware the forum table knows |',
    '|---|---|---|---|---|---|',
    ...rows,
    '',
    provenance(source),
  ].join('\n');
}

function memoryConstants(architecture: number): string {
  const base = CONFIG_REGION_BASE[architecture];
  const ceiling = WRITABLE_CEILING[architecture];
  const block = ERASE_BLOCK_SIZE[architecture];
  const span = flashSpan(architecture);
  const staging = STAGING_REGION[architecture];
  const cell = (n: number | undefined, f: (n: number) => string): string => (n === undefined ? 'none' : f(n));
  // A flash that starts at the bottom of the space is stated by its size alone, as it always was; one
  // that sits in a window says where, since the size alone would not tell a reader which addresses.
  const flash = span === undefined
    ? 'none'
    : `${kib(span.end - span.start)}${span.start === 0 ? '' : `, at external ${hex(span.start)} to ${hex(span.end)}`}`;
  // The settings store's constants are the arch 14 store's, so an architecture off that list gets a
  // row saying none is read rather than the arch 14 offsets under its own name.
  const store = ARCHITECTURES_WITH_A_SETTINGS_WRITE_TARGET.includes(architecture)
    ? `| settings store | internal page \`0xFF\` \`+${hex(STORE_OFFSET_IN_PAGE, 4)}\`, two blocks of ${kib(STORE_BLOCK_BYTES)} | \`STORE_OFFSET_IN_PAGE\` and \`STORE_BLOCK_BYTES\`, \`settings.ts\` |`
    : `| settings store | none read: its constants are architecture ${ARCHITECTURES_WITH_A_SETTINGS_WRITE_TARGET.join(', ')}'s | \`ARCHITECTURES_WITH_A_SETTINGS_WRITE_TARGET\`, \`rails.ts\` |`;
  return [
    '| what | value | constant |',
    '|---|---|---|',
    `| external flash size | ${flash} | ${span?.constants ?? '`FLASH_TOP_BYTE_BOUND`'}, \`protocol.ts\` |`,
    `| user configuration starts at | ${cell(base, (n) => `external ${hex(n)}`)} | \`CONFIG_REGION_BASE\`, \`rails.ts\` |`,
    `| highest address a write may reach | ${cell(ceiling, (n) => `external ${hex(n)}`)} | \`WRITABLE_CEILING\`, \`rails.ts\` |`,
    `| erase block | ${cell(block, kib)} | \`ERASE_BLOCK_SIZE\`, \`rails.ts\` |`,
    `| firmware staging region | ${staging === undefined ? 'none' : `external ${hex(staging.start)} to ${hex(staging.end)}`} | \`STAGING_REGION\`, \`rails.ts\` |`,
    store,
    '',
    provenance('`packages/usb/src/protocol.ts`, `rails.ts` and `settings.ts`'),
  ].join('\n');
}

function writeRails(architecture: number): string {
  const on = (list: readonly number[]): string => yes(list.includes(architecture));
  const builds = (table: Readonly<Record<number, readonly string[]>>): string =>
    (table[architecture] ?? []).join(', ') || 'none';
  // The qualifiers describe an open path, so a closed one reads "no" and stops, rather than "no, on
  // builds none", which is what the Harmony 525's row said the first time it was generated.
  const settings = ARCHITECTURES_WITH_A_SETTINGS_WRITE_TARGET.includes(architecture)
    ? `yes, on builds ${builds(SETTINGS_WRITE_READ_ON)}`
    : 'no';
  const learn = ARCHITECTURES_WITH_A_LEARN_TARGET.includes(architecture)
    ? `yes, on builds ${builds(LEARN_READ_ON)}`
    : 'no';
  const reinstall = ARCHITECTURES_WITH_A_REINSTALL_TARGET.includes(architecture)
    ? `yes, at most ${INSTALL_COPY_LIMIT[architecture]} bytes; from a running application on builds ${builds(STATUS_BYTE_READ_ON_APPLICATION)}`
    : 'no';
  return [
    '| path | open on this architecture | list |',
    '|---|---|---|',
    `| erase and write a configuration block | ${on(ARCHITECTURES_WITH_A_WRITE_TARGET)} | \`ARCHITECTURES_WITH_A_WRITE_TARGET\` |`,
    `| drop the cached region descriptors, \`WRITE_MISC\` 0x02 | ${on(ARCHITECTURES_WITH_AN_INVALIDATE_TARGET)} | \`ARCHITECTURES_WITH_AN_INVALIDATE_TARGET\` |`,
    `| restart, the escape's 0x02 | ${on(ARCHITECTURES_WITH_A_RESET_TARGET)} | \`ARCHITECTURES_WITH_A_RESET_TARGET\` |`,
    `| write a byte of data memory, \`WRITE_MISC\` 0x07 | ${on(ARCHITECTURES_WITH_A_RAM_WRITE_TARGET)} | \`ARCHITECTURES_WITH_A_RAM_WRITE_TARGET\` |`,
    `| append to the settings store | ${settings} | \`ARCHITECTURES_WITH_A_SETTINGS_WRITE_TARGET\`, \`SETTINGS_WRITE_READ_ON\` |`,
    `| open a learn session, \`0x70\` and \`0x80\` | ${learn} | \`ARCHITECTURES_WITH_A_LEARN_TARGET\`, \`LEARN_READ_ON\` |`,
    `| ask safe mode to install the staged firmware | ${reinstall} | \`ARCHITECTURES_WITH_A_REINSTALL_TARGET\`, \`INSTALL_COPY_LIMIT\`, \`STATUS_BYTE_READ_ON_APPLICATION\` |`,
    '',
    // This named "three units of this architecture" until the Harmony 525's folder took the block,
    // which is one architecture's count stated in a sentence every architecture's folder now carries.
    // "a record kept outside this repository" said "the lab's record" until plan 009's step 3.2: the
    // reference describes no bench, `tools/reference_guards.py`, and this sentence lands in every
    // architecture folder that carries the block.
    'Every row also needs `HARMONY_ENABLE_WRITES=1`, its own named door where it has one, and the unit check on the identity block. Which **unit** may be written is not in this table and cannot be: an architecture names a kind of remote, and the unit check compares the identity block read off the remote with a record of a permitted unit kept outside this repository.',
    '',
    provenance('`packages/usb/src/rails.ts`'),
  ].join('\n');
}

/** The folder a skin belongs to, as a link from `reference/remotes/README.md`, or empty. */
function folderLink(skin: number): string {
  const r = REMOTES.find((row) => row.skins.includes(skin));
  return r === undefined ? '' : `[${r.folder}](${r.folder}/README.md)`;
}

/**
 * The index of every model, `reference/remotes/README.md`: every skin `MODELS_BY_SKIN` holds, with every
 * field of its record and the folder that describes it.
 *
 * This is what `reference/capabilities.md` held as a hand table of 22 rows until plan 009's step 3.4,
 * which drifted from `models.ts` in the way every hand copy here has: it had 22 rows when the record had
 * 35. The standing of each column is the page's prose, since a column's source is not in the record.
 */
function modelIndex(): string {
  const skins = Object.keys(MODELS_BY_SKIN).map(Number).sort((a, b) => a - b);
  const rows = skins.map((skin) => {
    const m = MODELS_BY_SKIN[skin]!;
    return `| ${skin} | ${modelName(skin)} | ${m.alias === undefined ? '' : `Harmony ${m.alias}`} | ${m.architecture} `
      + `| ${m.panel} | ${yes(m.touch)} | ${m.maxDevices} | ${m.favourites ?? 'none'} | ${m.rfChannels ?? ''} `
      + `| ${yes(m.macros)} | ${yes(m.pageButton)} | ${yes(m.soundPictureButtons)} | ${m.firmwareSeen ?? ''} `
      + `| ${folderLink(skin)} |`;
  });
  return [
    `${skins.length} skins have a record.`,
    '',
    '| skin | model | regional twin | architecture | panel | touch | max devices | favourite channel buttons '
      + '| radio channels | sequences | page button | sound and picture keys | newest firmware the forum table knows | folder |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|',
    ...rows,
    '',
    provenance('`MODELS_BY_SKIN` in `packages/base/src/models.ts` and the folders\' rows in `REMOTES`'),
  ].join('\n');
}

/**
 * The skins Logitech names that have no record, `reference/remotes/README.md`: the catalogue names
 * `SKINS_WITHOUT_A_MODEL_RECORD` keeps, the long press list, and any skin a folder names, so that a model
 * with a folder and no record, the Harmony 350's skin 104 say, is listed rather than missing.
 */
function unrecordedSkins(): string {
  const skins = [...new Set([
    ...Object.keys(SKINS_WITHOUT_A_MODEL_RECORD).map(Number),
    ...SKINS_WITH_A_LONG_PRESS,
    ...REMOTES.flatMap((r) => r.skins),
  ])].filter((s) => MODELS_BY_SKIN[s] === undefined).sort((a, b) => a - b);
  const rows = skins.map((skin) => {
    const named = SKINS_WITHOUT_A_MODEL_RECORD[skin];
    // "Harmony" goes before a model number only: a rebadge, "Monster AVL 300", is somebody else's name.
    const name = named === undefined ? 'not named in models.ts' : /^\d/.test(named) ? `Harmony ${named}` : named;
    return `| ${skin} | ${name} `
      + `| ${yes(hasLongPress(skin))} | ${folderLink(skin)} |`;
  });
  return [
    `${skins.length} skins without a record.`,
    '',
    '| skin | Logitech\'s name | long press | folder |',
    '|---|---|---|---|',
    ...rows,
    '',
    provenance('`SKINS_WITHOUT_A_MODEL_RECORD` and `SKINS_WITH_A_LONG_PRESS` in `packages/base/src/models.ts`, '
      + 'and the folders\' rows in `REMOTES`'),
  ].join('\n');
}

/** Every block, keyed by the file it lives in and then by its name. */
export function expectedBlocks(): Map<string, Map<string, string>> {
  const files = new Map<string, Map<string, string>>();
  const put = (file: string, name: string, body: string): void => {
    const blocks = files.get(file) ?? new Map<string, string>();
    blocks.set(name, body);
    files.set(file, blocks);
  };
  for (const r of REMOTES) {
    // A row that names a drawing must find it; a row that names none is a model nobody has drawn.
    const drawing = r.drawing === undefined ? undefined : MODELS[r.drawing];
    if (r.drawing !== undefined && drawing === undefined) throw new Error(`no drawing ${r.drawing}`);
    const dir = join('reference', 'remotes', r.folder);
    put(join(dir, 'README.md'), 'skins', skinTable(r.skins, r.architecture));
    put(join(dir, 'features.md'), 'capabilities', featureTable(r.skins));
    put(join(dir, 'keys.md'), 'keys', drawing === undefined ? noDrawingKeys(r) : keyTable(drawing));
    for (const id of r.printings ?? []) {
      const printing = MODELS[id];
      if (printing === undefined) throw new Error(`no drawing ${id}`);
      // One display block serves every printing, so a printing whose screen differs would be described by
      // another drawing's; the printings of one model share a face, which this holds.
      if (JSON.stringify(printing.screen) !== JSON.stringify(drawing?.screen)) {
        throw new Error(`${r.folder}: the printing ${id} and the drawing ${r.drawing} disagree about a screen`);
      }
      put(join(dir, 'keys.md'), `keys-${id}`, keyTable(printing));
    }
    put(join(dir, 'display.md'), 'display', displayTable(r, drawing));
    put(join(dir, 'usb.md'), 'usb-identity', usbIdentity(r.architecture, r));
  }
  // The model index, plan 009's generated table in `reference/remotes/README.md`.
  put(join('reference', 'remotes', 'README.md'), 'model-index', modelIndex());
  put(join('reference', 'remotes', 'README.md'), 'skins-without-a-record', unrecordedSkins());
  for (const a of ARCHITECTURES) {
    const dir = join('reference', 'architectures', a.folder);
    if (a.blocks.includes('skins')) put(join(dir, 'README.md'), 'skins', architectureSkins(a.architecture));
    if (a.blocks.includes('memory-constants')) {
      put(join(dir, 'memory.md'), 'memory-constants', memoryConstants(a.architecture));
    }
    if (a.blocks.includes('usb-identity')) put(join(dir, 'usb.md'), 'usb-identity', usbIdentity(a.architecture));
    if (a.blocks.includes('write-rails')) put(join(dir, 'usb.md'), 'write-rails', writeRails(a.architecture));
  }
  // The pointer table's alignment on every architecture, one block in the configuration format's page.
  put(join('reference', 'config-format', 'container.md'), 'slot-maps', slotMapsTable());
  return files;
}

const BLOCK = /<!-- generated:([a-z0-9-]+) -->\n([\s\S]*?)<!-- \/generated -->/g;

/**
 * Rewrites the blocks of one document's text, and reports what differed or was missing or unknown.
 * Pure, so the test can run it on the committed files without writing anything.
 */
export function regenerate(file: string, text: string, blocks: ReadonlyMap<string, string>):
  { text: string; problems: string[] } {
  const problems: string[] = [];
  const seen = new Set<string>();
  const out = text.replace(BLOCK, (whole, name: string, body: string) => {
    const want = blocks.get(name);
    if (want === undefined) {
      problems.push(`${file}: a block named ${name} that nothing generates`);
      return whole;
    }
    seen.add(name);
    if (body !== `${want}\n`) problems.push(`${file}: block ${name} differs from the code`);
    return `<!-- generated:${name} -->\n${want}\n<!-- /generated -->`;
  });
  for (const name of blocks.keys()) {
    if (!seen.has(name)) problems.push(`${file}: block ${name} is missing, add the two markers where it belongs`);
  }
  return { text: out, problems };
}

/** Checks, or with `write` rewrites, every document. Returns the problems found before any rewrite. */
export function run(write: boolean): string[] {
  const problems: string[] = [];
  for (const [file, blocks] of expectedBlocks()) {
    const path = join(REPO, file);
    let text: string;
    try {
      text = readFileSync(path, 'utf8');
    } catch {
      problems.push(`${file}: missing`);
      continue;
    }
    const result = regenerate(file, text, blocks);
    problems.push(...result.problems);
    if (write && result.text !== text) writeFileSync(path, result.text);
  }
  return problems;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cli = commandLine({
    usage: 'usage: node packages/silhouettes/bin/remotes.ts [--write]',
    flags: ['write'],
  });
  const write = cli.flag('write');
  const problems = run(write);
  for (const p of problems) console.log(p);
  if (write) {
    const left = run(false);
    console.log(left.length === 0 ? 'every generated block matches the code' : `${left.length} problems left`);
    process.exit(left.length === 0 ? 0 : 1);
  }
  if (problems.length > 0) {
    console.log(`${problems.length} problems; make remote-reference-write rewrites the blocks`);
    process.exit(1);
  }
  console.log('every generated block matches the code');
}
