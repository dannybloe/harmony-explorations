/**
 * **A person's own device library, a shelf of copies.** On the main entry as the namespace `library`.
 *
 * **An entry is a whole device definition**: the catalogue device it is, its definition with where it came from, the
 * protocol definitions its codes are written in, its driving rules, a person's own timing, power, inputs, states and
 * channel tuning over the definition's, and the commands a person changed. That is the part of a document's device that
 * describes the device itself. What describes its place in one setup stays with the document and is never on the
 * shelf: its name there, its device key, whether it stays on between activities and whether its input is sent every
 * time, and everything activities, sequences and favourites say of it.
 *
 * **The keys and screen of the device's own map travel as a start**, `Entry.layouts`: per model a document arranged
 * them on, laid on a copy where the copy's model has those keys and a screen, the model's default elsewhere, for the
 * person to review, and never a refusal. A device's map says nothing about activities, `reference/how-a-harmony-works.md`,
 * so no activity's keys go with it. The layout is content: changing it is a new version, and a comparison names it apart
 * from the codes.
 *
 * **Copies, never pointers.** Copying an entry onto a document puts the whole of it into the document's device, so the
 * document stays complete on its own: nothing in a document is looked up in the library when it is built
 * or synced. The device notes the entry and the version it was copied from, `RecipeDevice.copiedFrom`, which no build
 * reads, and changing an entry changes no document. FreeHarmony's earlier library, where a document named a definition
 * by its id, is the model this replaces.
 *
 * **A version is a fingerprint of the content**, the SHA-256 of its canonical JSON, as our record's checksum of a
 * document is written, `canonicalJson`: two shelves agree on a version without a clock, and the same content is the
 * same version wherever it was made. An entry's id, name, manufacturer and model and the entry it was made from are not
 * its content, so a rename is no new version and a duplicate starts at its original's version. **A device kept on the
 * codes a configuration stored** is named in the document by its place in that configuration, `configuration/<n>`,
 * which says nothing about the device, so the fingerprint leaves that name and its codeset's out.
 *
 * **Where each code came from is information and limits nothing.** It is stored where the code is: a definition's
 * source for every code of the definition, `RecipeDefinition.source`, and a source on each code a person's command
 * holds, `RecipeCommandCode`. Nothing here judges what may be done with a device because of where its codes came from,
 * and an origin never recorded stays unrecorded rather than guessed.
 *
 * **Recognising equal content is an offer, never a block.** A device whose content equals an entry's is that entry's
 * content wherever the document came from, so an application can offer it as already on the shelf; nothing refuses to
 * put it on again, since a person may keep several entries of one model on purpose.
 *
 * **The application keeps the shelf.** Every function here takes entries and documents as values and gives new ones
 * back; none reads or writes a file. Loads anywhere, like the rest of the main entry.
 *
 * @privateRemarks
 * A document is complete on its own, and provenance is never added in hindsight.
 */
import { catalogueProtocol } from '../compose/cataloguecodes.ts';
import { composableKeycode } from '../compose/devicemode.ts';
import { ArchiveError, type ArchiveProtocol } from '../catalogue/archive.ts';
import { DEVICE_TYPE_NAMES } from '../catalogue/catalogue.ts';
import {
  fetchDevice,
  LEAST_MATCH,
  matchOf,
  type CarriedDevice,
  type DeviceQuery,
  type DeviceSource,
  type FoundDevice,
} from '../catalogue/search.ts';
import { carriedName } from '../catalogue/carried.ts';
import { CODE_LEARNED } from './learning.ts';
import { canonicalJson } from '../container/ourrecord.ts';
import { familyOfModel } from '../families/registry.ts';
import { sha256Hex } from '../support/bytes.ts';
import { NotBuiltError } from '../support/contract.ts';
import { copyOf } from '../support/copy.ts';
// What the toolkit's changes and these share, one copy of each: a device by its id, a changed document checked and
// of its own, and the definition kept of a device fetched.
import { deviceOf, finished, keptDefinition } from './changes.ts';
import {
  catalogueEntryOf,
  CODE_FROM_A_CONFIGURATION,
  isSubscreenEntry,
  readRecipe,
  RecipeError,
  type Recipe,
  type RecipeCommand,
  type RecipeCopiedFrom,
  type RecipeDefinition,
  type RecipeDevice,
  type RecipeKey,
  type RecipePress,
  type RecipeScreenCommand,
} from './recipe.ts';
import {
  addDevice,
  ChangeRefused,
  check as checkDocument,
  keyNames,
  keys as keyAnswers,
  resetKeys,
  setKey,
  setScreen,
  type DeviceId,
  type KeyPlaceSummary,
  type Place,
  type Problem,
} from './toolkit.ts';

// ---------------------------------------------------------------------------------------------------
// The entry
// ---------------------------------------------------------------------------------------------------

/**
 * **What an entry holds of a device**: the members of a document's device that describe the device itself, as the
 * document states them. `device` is the catalogue device it is, `<manufacturer>/<file>`; `definition` its record and
 * commands with where they came from, always present on the shelf; the rest a person's own statements over the
 * definition, each as `RecipeDevice` describes it.
 */
export interface EntryDevice {
  readonly device: string;
  readonly definition: RecipeDefinition;
  readonly timing?: NonNullable<RecipeDevice['timing']>;
  readonly power?: NonNullable<RecipeDevice['power']>;
  readonly inputs?: NonNullable<RecipeDevice['inputs']>;
  readonly states?: NonNullable<RecipeDevice['states']>;
  readonly channelTuning?: NonNullable<RecipeDevice['channelTuning']>;
  readonly commands?: NonNullable<RecipeDevice['commands']>;
}

/**
 * **One key of a device's own map as an entry keeps it**: the key by Logitech's word for it, as `recipe.setKey` takes
 * one, its press where it is not the short one, and what it does, one of the device's own commands by its name or
 * nothing. A key a document gives another device's command is the document's, not the device's, and is not kept.
 */
export interface LayoutKey {
  readonly key: string;
  readonly press?: RecipePress;
  readonly action: { readonly command: string } | { readonly nothing: true };
}

/** One entry of a device's own screen as an entry keeps it: one of the device's commands, with what it shows. */
export interface LayoutScreenEntry {
  readonly command: string;
  readonly label?: string;
  readonly icon?: string;
  readonly blank?: true;
  readonly circle?: string | false;
}

/**
 * **A device's own layout in device mode on one model**, as a document of that model states it: the keys a person chose
 * otherwise, and the screen stated whole. A member left out is the model's default, so an empty layout is the default
 * map of the device on that model, which an entry keeps where a person gave it back.
 */
export interface Layout {
  readonly keys?: readonly LayoutKey[];
  readonly screen?: readonly LayoutScreenEntry[];
}

/**
 * **One entry of a person's device library.**
 *
 * * `id`, the entry's own, made when the entry is made and kept through every version.
 * * `name`, what the person calls the entry; `manufacturer` and `model`, as they read, each possibly empty where
 *   nothing states one, as for a device kept on a configuration's own codes.
 * * `version`, the fingerprint of `device` and `protocols`, which `check` holds to the content.
 * * `device`, the device itself, `EntryDevice`, and `protocols`, the protocol definitions its codes are written in, as
 *   the archive's protocol files hold them.
 * * `madeFrom`, for a duplicate: the entry and version it was made from, as information only. It follows nothing.
 * * `layouts`, the device's own layout in device mode, `Layout`, per model it was arranged on, by Logitech's name for
 *   the model: content, so a change of it is a new version. Absent where no document put a layout on the shelf, and
 *   then the entry says nothing about the device's keys and screen.
 */
export interface Entry {
  readonly id: string;
  readonly name: string;
  readonly manufacturer: string;
  readonly model: string;
  readonly version: string;
  readonly device: EntryDevice;
  readonly protocols: readonly Readonly<Record<string, unknown>>[];
  readonly madeFrom?: RecipeCopiedFrom;
  readonly layouts?: Readonly<Record<string, Layout>>;
}

/** One problem `check` finds in an entry: where, in plain words, and what is wrong there. */
export interface EntryProblem {
  readonly where: string;
  readonly message: string;
}

/** The members of a document's device that are an entry's, `EntryDevice`, in the order a document states them. */
const CONTENT_MEMBERS = [
  'device',
  'definition',
  'timing',
  'power',
  'inputs',
  'states',
  'channelTuning',
  'commands',
] as const;

/** The members of an entry, the optional ones last. */
const ENTRY_MEMBERS = ['id', 'name', 'manufacturer', 'model', 'version', 'device', 'protocols', 'madeFrom', 'layouts'];

/** The name a model is given in the one device document an entry's content is read through; nothing builds it. */
const READ_AS = { name: 'library entry' };

/**
 * **The problems of an entry, every one, as a list**, empty where it is a valid entry: as a document's check lists a
 * document's, each in plain words. What is checked: the members of an entry and nothing else; an id, a name and a
 * version that are texts, the name not empty, a manufacturer and a model that are texts; the device as the document's
 * own reader reads a device, so an entry holds nothing a document could not; a definition carried; every keycode
 * naming a protocol definition the entry carries or one our rhythm table rebuilds, as a code of Logitech's service is;
 * each layout a model's name over keys and a screen of the device's
 * own commands, `Layout`; the version being the fingerprint of the content; and what it was made from, an entry and a
 * version. Where each code came from is not judged, since it limits nothing, and whether a model has a layout's keys
 * is not judged either, since a layout is a start a model takes what it can of.
 */
export function check(entry: unknown): EntryProblem[] {

  const problems: EntryProblem[] = [];
  const say = (where: string, message: string): void => {
    problems.push({ where, message });
  };

  if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
    say('the entry', 'it is not an entry: an object with an id, a name, a manufacturer, a model, a version, a device and its protocols');
    return problems;
  }

  const one = entry as Record<string, unknown>;

  for (const member of Object.keys(one)) {
    if (!ENTRY_MEMBERS.includes(member)) say(member, `an entry has no member ${member}`);
  }

  for (const member of ['id', 'name', 'version'] as const) {
    if (typeof one[member] !== 'string' || one[member] === '') say(member, `the entry's ${member} is not a text`);
  }

  for (const member of ['manufacturer', 'model'] as const) {
    if (typeof one[member] !== 'string') say(member, `the entry's ${member} is not a text, an empty one where none is known`);
  }

  if (one['madeFrom'] !== undefined) {
    const from = one['madeFrom'] as Record<string, unknown> | null;
    const shaped = typeof from === 'object' && from !== null && Object.keys(from).every((key) => key === 'entry' || key === 'version')
      && typeof from['entry'] === 'string' && from['entry'] !== ''
      && typeof from['version'] === 'string' && from['version'] !== '';
    if (!shaped) say('madeFrom', 'what the entry was made from is not an entry\'s id and a version');
  }

  if (!Array.isArray(one['protocols'])) {
    say('protocols', 'the entry\'s protocols are not a list of protocol definitions');
    return problems;
  }

  const device = one['device'];

  if (typeof device !== 'object' || device === null || Array.isArray(device)) {
    say('device', 'the entry holds no device');
    return problems;
  }

  for (const member of Object.keys(device)) {
    if (!(CONTENT_MEMBERS as readonly string[]).includes(member)) {
      say('device', `an entry's device has no member ${member}: its place in a setup is the document's, its own keys and screen are the entry's layouts, and anything else is no member of a device`);
    }
  }

  if ((device as Record<string, unknown>)['definition'] === undefined) {
    say('device', 'the entry\'s device carries no definition, and an entry is a whole definition');
    return problems;
  }

  // The device read as the document's own reader reads one, so an entry holds nothing a document could not.
  let read: RecipeDevice;

  try {
    read = readRecipe({
      version: 2,
      model: READ_AS,
      devices: [{ name: typeof one['name'] === 'string' && one['name'] !== '' ? one['name'] : 'entry', ...device }],
      activities: [],
      protocols: one['protocols'],
    }).devices[0]!;
  } catch (error) {
    if (!(error instanceof RecipeError)) throw error;
    say('device', error.message.replace(/^device 1('s)?/, 'the entry\'s device$1'));
    return problems;
  }

  const content = contentOf(read);
  const protocols = one['protocols'] as readonly Readonly<Record<string, unknown>>[];
  const byName = protocolsByName(protocols);

  // A code with no definition carried is built from our rhythm table where the table rebuilds its family, as a code
  // Logitech's service gives is, the service serving no definitions; only a code neither serves is a problem.
  for (const [command, keycode] of keycodesOf(content)) {
    if (catalogueProtocol(keycode, byName) === undefined && !composableKeycode(keycode)) {
      say(`command ${command}`, `its code ${keycode} names no protocol definition the entry carries, and our rhythm table does not rebuild it`);
    }
  }

  for (const problem of layoutProblems(one['layouts'], content)) say('layouts', problem);

  const layouts = one['layouts'] as Entry['layouts'];

  if (problems.length === 0 && one['version'] !== fingerprint(content, protocolsOf(content, protocols), layouts)) {
    say('version', 'the version is not the fingerprint of the entry\'s content, so the content changed without a new version');
  }

  return problems;

}

/**
 * **An entry out of parsed JSON**, as an application reads one off its own file: checked, `check`, and refused as a
 * `RecipeError` naming the first problem where it has one; a copy, sharing nothing with the value given.
 */
export function open(json: unknown): Entry {

  validEntry(json as Entry);

  return copyOf(json as Entry);

}

// ---------------------------------------------------------------------------------------------------
// Between an entry and a document
// ---------------------------------------------------------------------------------------------------

/**
 * What copying an entry onto a document gives: the new document, the id of the device it now holds, and where the entry
 * carries a layout of the device's own map, what of it was laid, `Laid`.
 */
export interface Copied {
  readonly document: Recipe;
  readonly device: DeviceId;
  readonly laid?: Laid;
}

/**
 * **What of an entry's layout was laid on a document's device**: the model the layout was arranged on, the document's
 * own or the nearest the entry holds, the keys of it the document's model did not take, each left to the model's
 * default, and whether its screen was left to the default too, as on a model with no screen. A start the person
 * reviews: nothing of it is refused.
 *
 * `kept`, on a replacement alone: what the document arranged for the device itself and kept instead of the entry's,
 * its own keys, its screen or both, `replace`. Nothing of the entry's layout is laid where the document's is kept, so
 * `keysLeft` holds no key the document kept. Absent where the whole layout was laid.
 */
export interface Laid {
  readonly from: string;
  readonly keysLeft: readonly LayoutKey[];
  readonly screenLeft: boolean;
  readonly kept?: readonly ('keys' | 'screen')[];
}

/** A part of a device's own map a replacement kept as the document arranged it: its keys, or its screen. */
type LaidKept = NonNullable<Laid['kept']>[number];

/**
 * **Copy an entry onto a document**: a device added last, under the entry's name or `options.name`, holding the
 * whole of the entry, its definition and every code's origin as the entry states them, with the protocol definitions
 * its codes are written in, and noting the entry and the version it was copied from. Nothing else in the document
 * changes, and the entry is not read again by anything the document does.
 *
 * **Several entries of one catalogue device in one document**, variants a person keeps on purpose, each keep their own
 * definition: where another device of the document carries the same catalogue device with a definition that serves a
 * build otherwise, the copy is carried under a name of its own, `placed`, and is built and synced as a device of its
 * own. A device kept on a configuration's own codes is given the next free place name the same way.
 *
 * **The device's own layout in device mode, where the entry carries one**, `Entry.layouts`, is laid as a start the
 * person reviews: the layout arranged on the document's model, or else the nearest the entry holds, `layoutFor`, each
 * key where the model has that key for a device's own map and that press, `recipe.setKey`, and its screen where the
 * model has one, `recipe.setScreen`; everything else is the model's default, and what was not taken is `Copied.laid`.
 * The note then also holds the fingerprint of the device as laid, `RecipeCopiedFrom.asCopied`. An entry carrying no
 * layout leaves the model's default, as a device added any other way.
 *
 * Refused as `addDevice` refuses a device, with its reasons: a name another device has, a device past the model's
 * count, a model no family builds for. Refused too for an entry that does not check, naming its first problem.
 */
export function copyOnto(
  document: Recipe,
  entry: Entry,
  options: { readonly name?: string } = {},
): Copied {

  const whole: Place = { kind: 'document' };

  valid(entry, whole);

  const content = placed(document, entry.device, undefined);

  // The toolkit's own addition, for its refusals and the id it gives; the definition it was handed for that is then
  // replaced whole by the entry's, so a definition whose source was never recorded stays unrecorded.
  const added = addDevice(document, {
    name: options.name ?? entry.name,
    device: {
      source: content.definition.source ?? 'library',
      entry: content.device,
      definition: content.definition,
      protocols: entry.protocols,
    },
  }).document;

  const fresh = added.devices[added.devices.length - 1]!;
  // The whole map `addDevice` worked out stays, as a device added gets it; the entry's layout is laid over it.
  const device: RecipeDevice = {
    id: fresh.id!,
    name: fresh.name,
    ...content,
    ...(fresh.keys === undefined ? {} : { keys: fresh.keys }),
  };

  const next = finished({ ...added, devices: [...added.devices.slice(0, -1), device] }, whole);
  const { document: laidOut, laid } = layingOut(next, device.id!, entry);

  return {
    document: noting(laidOut, device.id!, entry),
    device: fresh.id!,
    ...(laid === undefined ? {} : { laid }),
  };

}

/** What putting a document's device on the shelf gives: the entry, and the document whose device now notes it. */
export interface Put {
  readonly entry: Entry;
  readonly document: Recipe;
}

/**
 * **Put a document's device on the shelf**, as a new entry or, given `options.entry`, as a new version of that entry:
 * the device's content as the document states it, `EntryDevice`, with the protocol definitions its codes are written
 * in, and its version the fingerprint of that content. **Any device of any document**, whoever made the document and
 * wherever its codes came from: the origin of each code goes onto the shelf as the document states it.
 *
 * A new entry gets an id of its own, the device's name in the document or `options.name`, and the manufacturer and
 * model its definition's record states or `options.manufacturer` and `options.model`; a device kept on a
 * configuration's own codes states neither, its record naming the configuration instead, so both are empty unless
 * given. A new version keeps the entry's id, name, manufacturer, model, what it was made from and its layouts, but for
 * what `options` states. **The document's device then notes the entry and the version**, since it now equals it.
 *
 * **The device's own layout in device mode goes with it**, `Entry.layouts`, under the document's model: the keys the
 * document chose otherwise for the device's own commands and for nothing, and its screen where the document states
 * one, `Layout`. A new version keeps the layouts of the other models and replaces this model's, an empty one where the
 * document leaves the device's map to the model's default. A device whose map the document leaves to the default goes
 * on a new entry, or on a version of an entry with no layout, with none, so the entry says nothing about its keys.
 *
 * Nothing is refused for being on the shelf already: whether a device's content equals an entry's is `onShelf`'s
 * answer, an offer an application makes before asking. Refused, `ChangeRefused`, for a device the document does not
 * hold and for one carrying no definition, which has nothing to put on a shelf until a definition is fetched for it.
 */
export function putOnShelf(
  document: Recipe,
  device: DeviceId,
  options: PutOptions = {},
): Put {

  const now = deviceOf(document, device);
  const place: Place = { kind: 'device', device };

  if (now.definition === undefined) {
    throw new ChangeRefused('invalid', place, `${now.name} carries no definition, so there is nothing to put on the shelf until one is fetched for it`);
  }

  if (options.entry !== undefined) valid(options.entry, place);

  const content = contentOf(now);
  const protocols = protocolsOf(content, document.protocols ?? []);
  const base = options.entry;
  const own = ownLayout(document, now);
  const layouts = base?.layouts === undefined && own.keys === undefined && own.screen === undefined
    ? undefined
    : { ...base?.layouts, [document.model.name]: own };
  const version = fingerprint(content, protocols, layouts);
  const record = content.definition.record;
  const kept = isKept(content);
  const stated = (key: 'manufacturer' | 'model'): string => {
    const value = record[key];
    return kept || typeof value !== 'string' ? '' : value;
  };

  const entry: Entry = {
    id: base?.id ?? newEntryId(),
    name: options.name ?? base?.name ?? now.name,
    manufacturer: options.manufacturer ?? base?.manufacturer ?? stated('manufacturer'),
    model: options.model ?? base?.model ?? stated('model'),
    version,
    device: content,
    protocols,
    ...(base?.madeFrom === undefined ? {} : { madeFrom: base.madeFrom }),
    ...(layouts === undefined ? {} : { layouts }),
  };

  return { entry: copyOf(entry), document: noting(document, device, entry) };

}

/**
 * What `putOnShelf` is given beyond the device: the entry it is a new version of, where it is one, and the name,
 * manufacturer and model the entry is given, where the person states them.
 */
export interface PutOptions {
  readonly entry?: Entry;
  readonly name?: string;
  readonly manufacturer?: string;
  readonly model?: string;
}

// ---------------------------------------------------------------------------------------------------
// Where each code came from
// ---------------------------------------------------------------------------------------------------

/**
 * The origins that are Logitech's own statement of a code: their device archive, their service, and a configuration
 * their software compiled. A code of one of these is stated and not verified on a unit, which is what
 * `CodeOrigin.stated` says; a code learned from hardware or typed by hand is neither.
 */
const STATED_ORIGINS: readonly string[] = ['archive', 'logitech', CODE_FROM_A_CONFIGURATION];

/**
 * Where one command's code came from: the command, its origin as the entry states it, absent where it was never
 * recorded, and whether that origin is Logitech's own statement, so the code is stated and unverified. Information
 * that limits nothing.
 */
export interface CodeOrigin {
  readonly command: string;
  readonly origin?: string;
  readonly stated: boolean;
}

/**
 * **Where each code of an entry came from**, by command in the order of their names: every command of its definition
 * with the definition's source, and over them each command a person gave a code of its own with that code's source. A
 * command taken away has no code and is not listed.
 */
export function codeOrigins(entry: Entry): CodeOrigin[] {

  return [...commandViews(entry.device).entries()]
    .filter((one) => !one[1].removed && one[1].code !== undefined)
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([command, view]) => ({
      command,
      ...(view.origin === undefined ? {} : { origin: view.origin }),
      stated: view.origin !== undefined && STATED_ORIGINS.includes(view.origin),
    }));

}

// ---------------------------------------------------------------------------------------------------
// From a catalogue
// ---------------------------------------------------------------------------------------------------

/**
 * **One of a catalogue's devices as an entry**, as a source fetched it, `CarriedDevice`, the archive's record converted
 * as a document's device carries it: its record and its codeset's commands, the source it came from and the release it
 * was fetched at where the source states one, so the entry says which catalogue device of which release it is, and the
 * protocol definitions its codes are written in. Every code's origin is that source, `codeOrigins`, which for the
 * archive and Logitech's service is stated and unverified. The name is `options.name`, or the record's model; the
 * manufacturer and model are the record's. Refused, as a `RecipeError`, for what is no device with a definition.
 */
export function fromCatalogue(carried: CarriedDevice, options: { readonly name?: string } = {}): Entry {

  const record = carried?.definition?.record;

  if (typeof carried?.entry !== 'string' || carried.entry === '' || typeof carried.source !== 'string' || carried.source === ''
    || typeof record !== 'object' || record === null || !Array.isArray(carried.protocols)) {
    throw new RecipeError('what was given is not a device a catalogue fetched: a source, an entry, a definition and its protocols');
  }

  const content: EntryDevice = {
    device: carried.entry,
    definition: keptDefinition(carried),
  };
  const protocols = protocolsOf(content, carried.protocols);
  const stated = (key: 'manufacturer' | 'model'): string => (typeof record[key] === 'string' ? record[key] : '');

  const entry: Entry = {
    id: newEntryId(),
    name: named(options.name ?? (stated('model') === '' ? carried.entry : stated('model'))),
    manufacturer: stated('manufacturer'),
    model: stated('model'),
    version: fingerprint(content, protocols),
    device: content,
    protocols,
  };

  validEntry(entry);

  return copyOf(entry);

}

/**
 * **What the source an entry came from holds now**, `AtSource`: `not-from-a-catalogue` for an entry whose definition
 * names no source, one kept on a configuration's own codes or one made of learned commands; otherwise the catalogue device the entry is, fetched again
 * from the source among `sources` its definition names, and `same` where its record and commands are the entry's,
 * whatever release it was fetched at, or `different`, with what taking it would change, `Difference`, and the device
 * fetched, for `takeFromSource`. Refused as `fetchDevice` refuses, for a source not among those given, and by the
 * source's own refusal where it does not answer.
 */
export async function atSource(entry: Entry, sources: readonly DeviceSource[]): Promise<AtSource> {

  validEntry(entry);

  const definition = entry.device.definition;

  if (definition.source === undefined || isPlaced(entry.device)) return { outcome: 'not-from-a-catalogue', differences: [] };

  const found: FoundDevice = {
    source: definition.source,
    entry: entry.device.device,
    manufacturer: entry.manufacturer,
    model: entry.model,
    match: 1,
  };
  const carried = await fetchDevice(sources, found);
  const taken = takeFromSource(entry, carried);
  const differences = differencesBetween(sideOfEntry(entry), sideOfEntry(taken));
  const same = canonicalJson([carried.definition.record, carried.definition.commands])
    === canonicalJson([definition.record, definition.commands]);

  return {
    outcome: same ? 'same' : 'different',
    differences,
    carried,
    ...(carried.release === undefined ? {} : { release: carried.release }),
  };

}

/**
 * What the source an entry came from holds now: the outcome, what taking it would change, the device fetched, and the
 * release it was fetched at where the source states one.
 */
export interface AtSource {
  readonly outcome:
    | 'same'
    | 'different'
    | 'not-from-a-catalogue';
  readonly differences: readonly Difference[];
  readonly carried?: CarriedDevice;
  readonly release?: string;
}

/**
 * **A new version of an entry from the catalogue device it is, as fetched again**: the definition, its source and its
 * release replaced by what was fetched, the protocol definitions following its codes, and everything a person stated
 * over the definition kept, so each code a person's command holds, learned, typed or of any other origin, stays on top
 * of the catalogue's. The entry's id, name, manufacturer, model and what it was made from stay. Refused, as a
 * `RecipeError`, for an entry that does not check and for a device of another catalogue device, which is another
 * device and replaces this one in a document through `replace`.
 */
export function takeFromSource(entry: Entry, carried: CarriedDevice): Entry {

  validEntry(entry);

  if (carried?.entry !== entry.device.device) {
    throw new RecipeError(`${entry.name} is ${entry.device.device} in the catalogue, and what was fetched is ${String(carried?.entry)}: another catalogue device is another entry`);
  }

  const content: EntryDevice = { ...entry.device, definition: keptDefinition(carried) };
  const protocols = protocolsOf(content, [...carried.protocols, ...entry.protocols]
    .filter((one, at, all) => all.findIndex((other) => other['name'] === one['name']) === at));

  return copyOf({
    ...entry,
    version: fingerprint(content, protocols, entry.layouts),
    device: content,
    protocols,
  });

}

// ---------------------------------------------------------------------------------------------------
// The shelf as a source of a search
// ---------------------------------------------------------------------------------------------------

/** The name results of the shelf carry as their origin, `FoundDevice.source`. */
export const SOURCE_NAME = 'library';

/**
 * **The shelf as a source `findDevices` asks beside the catalogue's**, over the entries an application hands in; it
 * reads no file. `find` fits what was typed against each entry's manufacturer, and its model and the name the person
 * gave it, with the same forgiveness of typing errors as the catalogue's, `matchOf`, and the kind of device its record
 * states; **it needs no manufacturer**, so a search naming only a model or a name finds the person's own devices while
 * the archive over the network, which is laid out by manufacturer, says it cannot. Each result names the shelf as its
 * source and the entry by its id, with the entry's name. `fetch` gives the entry's definition as a catalogue device, for a caller that
 * adds it as one; `copyOnto` is the route that carries the whole entry and its note, and the one to take.
 */
export function shelfSource(entries: readonly Entry[]): DeviceSource {

  const held = entries.map((entry) => copyOf(entry));

  return {
    name: SOURCE_NAME,

    async find(query: DeviceQuery): Promise<FoundDevice[]> {

      const found = held
        .map((entry) => ({ entry, match: fitOf(query, entry) }))
        .filter((one) => one.match >= LEAST_MATCH)
        .filter((one) => query.type === undefined || typeOf(one.entry) === query.type)
        .sort((a, b) => b.match - a.match || a.entry.name.localeCompare(b.entry.name) || a.entry.id.localeCompare(b.entry.id))
        .map((one): FoundDevice => {
          const type = typeOf(one.entry);
          return {
            source: SOURCE_NAME,
            entry: one.entry.id,
            manufacturer: one.entry.manufacturer,
            model: one.entry.model,
            ...(type === undefined ? {} : { type }),
            match: one.match,
            name: one.entry.name,
          };
        });

      return query.limit === undefined ? found : found.slice(0, query.limit);

    },

    async fetch(found: FoundDevice, options?: { readonly version?: string }): Promise<CarriedDevice> {

      const entry = held.find((one) => one.id === found.entry);

      if (entry === undefined) throw new ArchiveError(`the shelf holds no entry ${found.entry}`);
      if (options?.version !== undefined) throw new ArchiveError(`the shelf offers no versions of ${entry.name}, and version ${options.version} was asked for`);

      const definition = entry.device.definition;

      // A definition whose source was never recorded is not handed on under another: copying the entry keeps it as it is.
      if (definition.source === undefined) {
        throw new ArchiveError(`${entry.name}'s definition says nowhere where it came from, so it is copied whole with library.copyOnto rather than fetched`);
      }

      return {
        source: definition.source,
        entry: entry.device.device,
        definition: { record: definition.record, commands: definition.commands },
        protocols: entry.protocols,
        ...(definition.release === undefined ? {} : { release: definition.release }),
      };

    },
  };

}

/**
 * How well an entry fits what was typed, from 0 to 1: the manufacturer's fit and the better of the model's and the
 * name's, multiplied where both were typed, as the catalogue multiplies two doubts. Nothing typed fits nothing.
 */
function fitOf(query: DeviceQuery, entry: Entry): number {

  const typed = (text: string | undefined): string | undefined => (text === undefined || text.trim() === '' ? undefined : text);
  const manufacturer = typed(query.manufacturer);
  const model = typed(query.model);

  if (manufacturer === undefined && model === undefined) return 0;

  const maker = manufacturer === undefined ? 1 : matchOf(manufacturer, entry.manufacturer);
  const named = model === undefined ? 1 : Math.max(matchOf(model, entry.model), matchOf(model, entry.name));

  if (maker < LEAST_MATCH || named < LEAST_MATCH) return 0;

  return maker * named;

}

/** The kind of device an entry's record states, by the catalogue's own name for it, or undefined where it states none. */
function typeOf(entry: Entry): string | undefined {

  const type = entry.device.definition.record['deviceType'];

  return typeof type === 'number' ? DEVICE_TYPE_NAMES.get(type) : undefined;

}

// ---------------------------------------------------------------------------------------------------
// Variants of an entry
// ---------------------------------------------------------------------------------------------------

/**
 * **A new entry made from an entry**: the same content and so the same version, an id of its own and `name`, noting
 * the entry and the version it was made from as information only. From then on the two change apart, and a document's
 * device follows the one it notes and no other. Refused, as a `RecipeError`, for an entry that does not check and for
 * a name that is not a text.
 */
export function duplicate(entry: Entry, name: string): Entry {

  validEntry(entry);

  return copyOf({
    ...entry,
    id: newEntryId(),
    name: named(name),
    madeFrom: { entry: entry.id, version: entry.version },
  });

}

/**
 * **An entry under another name**: the name is the person's and no part of the content, so the version stays and every
 * document holding a copy of the entry is as it was. Refused, as a `RecipeError`, for an entry that does not check and
 * for a name that is not a text.
 */
export function rename(entry: Entry, name: string): Entry {

  validEntry(entry);

  return copyOf({ ...entry, name: named(name) });

}

// ---------------------------------------------------------------------------------------------------
// Replacing a device by an entry
// ---------------------------------------------------------------------------------------------------

/**
 * What replacing a device by an entry gives: the changed document, what the entry cannot serve in it, and where the
 * entry carries a layout of the device's own map, what of it was laid, `Laid`.
 */
export interface Replacement {
  readonly document: Recipe;
  readonly lacks: readonly Problem[];
  readonly laid?: Laid;
}

/**
 * **Replace a document's device by any entry of the shelf**: a newer version of the entry it notes, another variant,
 * the original a variant was made from, a device freshly fetched from a catalogue. The device keeps its place in the
 * document: its id and its name there, its device key, the keys and screen of its own map, whether it stays on between
 * activities and whether its input is sent every time, and everything activities, sequences and favourites say of it,
 * all of which name its commands and inputs by name and so are matched by name. What describes the device itself is
 * the entry's, `EntryDevice`, and the device then notes the entry and its version. The protocol definitions follow, the
 * entry's added and those no device names any more taken out.
 *
 * **The arrangement the document made stays.** Where the document states keys of the device's own map, one of its
 * commands or nothing, those keys stay, and where it states the device's screen, the screen stays: each names a command
 * by name, so it is matched against the entry's, and a command the entry has not is among `lacks`. **The entry's layout
 * is laid only where the document stated none**, `Entry.layouts`, its keys where the document states no key of the
 * device's own and its screen where it states no screen, as `copyOnto` lays them, a start the person reviews; what was
 * kept instead is `Laid.kept`. A key the document gives another device's command stays whatever is laid, being the
 * document's. An entry carrying no layout leaves the keys and screen as the document has them.
 *
 * **What the entry cannot serve** is `lacks`: every problem the ordinary check finds in the changed document that it did
 * not find before, a command a key, a screen entry or a step sends that the entry lacks, an input an activity puts the
 * device on that it does not have, each at its place. Nothing is dropped: each stays in the document as the person
 * left it, and the check lists it until they choose again. `replacing` gives the same list without the document, to
 * show before anything changes.
 *
 * Refused, `ChangeRefused`, for a device the document does not hold and an entry that does not check. An entry of a
 * catalogue device another device of the document carries with another definition is carried under a name of its own,
 * as `copyOnto` carries it.
 */
export function replace(
  document: Recipe,
  device: DeviceId,
  entry: Entry,
): Replacement {

  const now = deviceOf(document, device);
  const place: Place = { kind: 'device', device };

  valid(entry, place);

  const kept = arrangedIn(document, now, entry);
  const swapped = swappedIn(document, now, entry, kept);
  const next = noting(swapped.document, device, entry, kept);

  const before = new Set(checkDocument(document).map((one) => canonicalJson(one)));
  const lacks = checkDocument(next).filter((one) => !before.has(canonicalJson(one)));

  return {
    document: next,
    lacks,
    ...(swapped.laid === undefined ? {} : { laid: swapped.laid }),
  };

}

/**
 * **A document's device with an entry's content in its place**, as `replace` leaves it but for the note: the entry's
 * content under a name a build serves it by, the device's place kept, the protocol definitions following, and the
 * entry's layout laid where it carries one, `layingOut`, but for the parts of the device's own map in `kept`, which
 * stay as the document has them. With nothing kept it is what a comparison holds a device against, so an entry is compared
 * with a device as copying it would lay it on the device's document.
 */
function swappedIn(
  document: Recipe,
  now: RecipeDevice,
  entry: Entry,
  kept: readonly LaidKept[] = [],
): { readonly document: Recipe; readonly laid?: Laid } {

  const device = now.id!;
  const content = placed(document, entry.device, device);
  // Of the device's own map, the keys the person arranged go across, each stated otherwise than the old device's rules
  // work it out; the rest is worked out for the new content when the layout is laid, `layingOut`.
  const worked = workedOutPresses(document, now);
  const arranged = (now.keys ?? []).filter((one) => !worked.has(`${one.key}/${one.press ?? 'short'}`));
  const { keys: _keys, ...placeKept } = placeOf(now);
  const replaced = {
    ...placeKept,
    ...content,
    ...(arranged.length === 0 ? {} : { keys: arranged }),
  } as RecipeDevice;

  const devices = document.devices.map((one) => (one.id === device ? replaced : one));
  const protocols = protocolsNamedBy(devices, [...(document.protocols ?? []), ...entry.protocols]);
  const { protocols: _protocols, ...rest } = document;
  const next = finished({ ...rest, devices, ...(protocols.length === 0 ? {} : { protocols }) }, { kind: 'device', device });

  // An entry with no layout lays none: the map is the new content's worked out, the person's arrangement over it.
  if (entry.layouts === undefined) return { document: withWorkedOutMap(next, device, arranged) };

  return layingOut(next, device, entry, kept);

}

/**
 * `document` with its device's own map worked out by the model's rules, `kept` standing over it where it states a key
 * and after it where the rules have no such press; as it was where the map cannot be worked out.
 */
function withWorkedOutMap(document: Recipe, device: DeviceId, kept: readonly RecipeKey[]): Recipe {

  const now = deviceOf(document, device);
  const worked = workedOutKeysOf(document, now);
  if (worked === undefined) return document;

  const same = (a: RecipeKey, b: RecipeKey): boolean => a.key === b.key && (a.press ?? 'short') === (b.press ?? 'short');
  const keys = [
    ...worked.map((one) => kept.find((each) => same(each, one)) ?? one),
    ...kept.filter((each) => !worked.some((one) => same(each, one))),
  ];
  const { keys: _keys, ...rest } = now;
  const changed: RecipeDevice = { ...rest, ...(keys.length === 0 ? {} : { keys }) };

  return finished({ ...document, devices: document.devices.map((one) => (one.id === device ? changed : one)) }, { kind: 'device', device });

}

/**
 * **The parts of a device's own map the document arranged**, which a replacement by `entry` keeps: its keys where it
 * states a key of the device's own map, one of its commands or nothing, and its screen where it states one. A key
 * giving another device's command is no arrangement of this device's map; it stays whatever is laid.
 *
 * **But for a newer version of the entry the device notes, taken onto a device as that entry laid it**: a device whose
 * own map is as it stood when the note was taken, `RecipeCopiedFrom.asCopied`, holds the entry's layout and no
 * arrangement of the document's, so it follows the entry and the newer layout is laid. Taken onto a device of another
 * entry, the same keys are the arrangement this setup holds and stay.
 */
function arrangedIn(document: Recipe, device: RecipeDevice, entry: Entry): LaidKept[] {

  const note = device.copiedFrom;
  const asCopied = note?.asCopied !== undefined
    && note.entry === entry.id
    && sideOf(device, document.protocols ?? [], ownLayout(document, device))?.version === note.asCopied;

  if (asCopied) return [];

  const keys = ownLayout(document, device).keys !== undefined;

  return [
    ...(keys ? ['keys' as const] : []),
    ...(device.screen === undefined ? [] : ['screen' as const]),
  ];

}

/**
 * **What replacing a document's device by an entry would leave unserved**, `Replacement.lacks`, with nothing changed:
 * the dry answer an application shows before the person chooses.
 */
export function replacing(
  document: Recipe,
  device: DeviceId,
  entry: Entry,
): Problem[] {
  return [...replace(document, device, entry).lacks];
}

/** The members of a document's device that describe its place in the setup: every member but the entry's and its note. */
function placeOf(device: RecipeDevice): Partial<RecipeDevice> {
  return Object.fromEntries(Object
    .entries(device)
    .filter((one) => !(CONTENT_MEMBERS as readonly string[]).includes(one[0]) && one[0] !== 'copiedFrom'));
}

/**
 * **The protocol definitions among `held` some device's codes are written in**, each once by name, the first of a
 * name kept, in the order `held` lists them.
 */
function protocolsNamedBy(
  devices: readonly RecipeDevice[],
  held: readonly Readonly<Record<string, unknown>>[],
): Readonly<Record<string, unknown>>[] {

  const unique = held.filter((one, at) => held.findIndex((other) => other['name'] === one['name']) === at);
  const used = new Set<unknown>();

  for (const device of devices) {
    if (device.definition === undefined) continue;
    for (const one of protocolsOf(contentOf(device), unique)) used.add(one['name']);
  }

  return unique.filter((one) => used.has(one['name']));

}

// ---------------------------------------------------------------------------------------------------
// The device's own layout in device mode
// ---------------------------------------------------------------------------------------------------

/**
 * **A document's device's own layout in device mode**, `Layout`, as the document states it: each key its own map gives
 * one of the device's commands or nothing **otherwise than its model's rules work it out**, the person's arrangement,
 * in the order of the keys' words and presses, so two documents stating the same choices state the same layout; and its
 * screen where the document states one, the entries of its own commands. A key stating what the rules work out is the
 * rules' to give again on whichever document the layout is laid, as a device added there gets it, so it is no part of
 * the layout; where the document's keys cannot be asked, a device without its definition, every key is. A key or a
 * screen entry naming another device of the document is the document's and left out. A device's map says nothing about
 * activities, `reference/how-a-harmony-works.md`, and none of an activity's keys is read.
 */
function ownLayout(document: Recipe, device: RecipeDevice): Layout {

  const worked = workedOutPresses(document, device);
  const keys = (device.keys ?? [])
    .filter((one) => !worked.has(`${one.key}/${one.press ?? 'short'}`))
    .flatMap((one): LayoutKey[] => {
      const action = layoutAction(one, device.name);
      return action === undefined ? [] : [{ key: one.key, ...(one.press === undefined || one.press === 'short' ? {} : { press: one.press }), action }];
    })
    .sort((a, b) => byText(a.key, b.key) || byText(a.press ?? 'short', b.press ?? 'short'));

  // A subscreen is the document's and not the device's layout, so an entry opening one is left out.
  const screen = device.screen
    ?.filter((one): one is RecipeScreenCommand => !isSubscreenEntry(one) && one.device === device.name)
    .map((one): LayoutScreenEntry => {
      const { device: _device, ...rest } = one;
      return rest;
    });

  return {
    ...(keys.length === 0 ? {} : { keys }),
    ...(screen === undefined ? {} : { screen }),
  };

}

/**
 * The keys of a document's device as its model's rules work them out, a reset of its map, `resetKeys`, or undefined
 * where they cannot be, a model whose family works out none or a device whose commands cannot be read.
 */
function workedOutKeysOf(document: Recipe, device: RecipeDevice): readonly RecipeKey[] | undefined {

  if (device.id === undefined) return undefined;
  const id = device.id;

  try {
    return deviceOf(resetKeys(document, { device: id }).document, id).keys ?? [];
  } catch (error) {
    if (error instanceof RecipeError || error instanceof ArchiveError || error instanceof NotBuiltError) return undefined;
    throw error;
  }

}

/**
 * The presses of a document's device, by `key/press`, that state what its model's rules work out, the questions' mark,
 * `KeyAnswer`: none where they cannot be asked, a device with no id or no definition, or a model whose family works out
 * no key.
 */
function workedOutPresses(document: Recipe, device: RecipeDevice): Set<string> {

  if (device.id === undefined) return new Set();

  try {
    return new Set(keyAnswers(document, { device: device.id }).flatMap((one) => one.presses
      .filter((press) => press.isDefault)
      .map((press) => `${one.key}/${press.press}`)));
  } catch (error) {
    if (error instanceof RecipeError || error instanceof ArchiveError || error instanceof ChangeRefused || error instanceof NotBuiltError) return new Set();
    throw error;
  }

}

/** What a key of a device's own map does as a layout keeps it, or undefined for another device's command. */
function layoutAction(key: RecipeKey, name: string): LayoutKey['action'] | undefined {

  const action = key.action;

  if ('nothing' in action) return { nothing: true };
  if ('device' in action && action.device === name) return { command: action.command };

  return undefined;

}

/** Two texts in the order of their code units, the same on every computer. */
function byText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * **The layout of an entry a document's model is given**, and the model it was arranged on: the one arranged on the
 * document's model; else the nearest the entry holds, the one arranged on a model of the same family first, then the
 * one with the most keys the document's model has for a device's own map with that press, `recipe.keyNames`, then by
 * the model's name, since the keys are named alike on every model and a family's models share most of them. Undefined
 * for an entry carrying no layout, which says nothing about the device's keys and screen.
 */
function layoutFor(document: Recipe, entry: Entry): { readonly from: string; readonly layout: Layout } | undefined {

  const layouts = entry.layouts;

  if (layouts === undefined) return undefined;

  const model = document.model.name;
  const own = layouts[model];

  if (own !== undefined) return { from: model, layout: own };

  const places = placesOf(document);
  const takes = (key: LayoutKey): boolean => places.some((one) => one.key === key.key
    && one.built
    && (one.boundBy === 'device' || one.boundBy === 'both')
    && one.presses.includes(key.press ?? 'short'));
  const family = familyOf(document.model);

  const nearest = Object
    .entries(layouts)
    .map(([from, layout]) => ({
      from,
      layout,
      same: family !== undefined && familyOf({ name: from }) === family ? 1 : 0,
      taken: (layout.keys ?? []).filter(takes).length,
    }))
    .sort((a, b) => b.same - a.same || b.taken - a.taken || byText(a.from, b.from))[0];

  return nearest === undefined ? undefined : { from: nearest.from, layout: nearest.layout };

}

/** The places of a document's model, or none where its family states none yet. */
function placesOf(document: Recipe): KeyPlaceSummary[] {

  try {
    return keyNames(document);
  } catch (error) {
    if (error instanceof NotBuiltError || error instanceof RecipeError) return [];
    throw error;
  }

}

/** The family that builds for a model, or undefined for a model none serves. */
function familyOf(model: { readonly name: string; readonly skin?: number }): unknown {

  try {
    return familyOfModel(model);
  } catch (error) {
    if (error instanceof Error) return undefined;
    throw error;
  }

}

/**
 * **An entry's layout laid on a document's device**, `layoutFor`, where the entry carries one: the device's own keys
 * for its commands and for nothing and its screen given back to the model's default, then each key of the layout chosen
 * as `recipe.setKey` chooses it and the screen as `recipe.setScreen` states it, each where the model takes it and left
 * at the default where it is refused or not built, which is what `Laid` reports. A key giving another device's command
 * is the document's and stays. **A part named in `kept`**, the device's own keys or its screen, is neither given back
 * nor laid and stays as the document has it, `Laid.kept`. The document as it was, and no `Laid`, for an entry carrying
 * no layout.
 */
function layingOut(
  document: Recipe,
  device: DeviceId,
  entry: Entry,
  kept: readonly LaidKept[] = [],
): { readonly document: Recipe; readonly laid?: Laid } {

  if (entry.layouts === undefined) return { document };

  const chosen = layoutFor(document, entry);
  const layout = chosen?.layout ?? {};
  const keepKeys = kept.includes('keys');
  const keepScreen = kept.includes('screen');
  const now = deviceOf(document, device);
  const others = (now.keys ?? []).filter((one) => keepKeys || layoutAction(one, now.name) === undefined);
  const { keys: _keys, screen: _screen, ...rest } = now;
  // The device's map starts from what its model's rules work out, as a device added gets it, with the keys the document
  // keeps over it: every key it states where its keys are kept, and otherwise a key giving another device's command;
  // where the map cannot be worked out, from those alone.
  const cleared: RecipeDevice = {
    ...rest,
    ...(others.length === 0 ? {} : { keys: others }),
    ...(keepScreen && now.screen !== undefined ? { screen: now.screen } : {}),
  };

  let next = withWorkedOutMap(
    finished({ ...document, devices: document.devices.map((one) => (one.id === device ? cleared : one)) }, { kind: 'device', device }),
    device,
    others,
  );
  const keysLeft: LayoutKey[] = [];

  for (const key of keepKeys ? [] : layout.keys ?? []) {

    const action = 'nothing' in key.action ? { nothing: true as const } : { device, command: key.action.command };
    const place = {
      owner: { device },
      key: key.key,
      ...(key.press === undefined ? {} : { press: key.press }),
    };

    try {
      next = setKey(next, place, action).document;
    } catch (error) {
      if (!(error instanceof ChangeRefused) && !(error instanceof NotBuiltError)) throw error;
      keysLeft.push(key);
    }

  }

  let screenLeft = false;

  if (layout.screen !== undefined && !keepScreen) {

    try {
      next = setScreen(next, { device }, layout.screen.map((one) => ({ ...one, device }))).document;
    } catch (error) {
      if (!(error instanceof ChangeRefused) && !(error instanceof NotBuiltError)) throw error;
      screenLeft = true;
    }

  }

  const laid: Laid | undefined = chosen === undefined ? undefined : {
    from: chosen.from,
    keysLeft,
    screenLeft,
    ...(kept.length === 0 ? {} : { kept: [...kept] }),
  };

  return {
    document: next,
    ...(laid === undefined ? {} : { laid }),
  };

}

/**
 * **A document whose device notes the entry it now holds**: its id and version, and where the entry carries a layout
 * and its own map holds the entry's, the fingerprint of the device as it now stands, its content and its own layout,
 * `RecipeCopiedFrom.asCopied`. A device that kept the arrangement the document made, `kept`, holds no layout of the
 * entry's to follow, so its note is taken of its content alone, as for an entry carrying no layout.
 */
function noting(
  document: Recipe,
  device: DeviceId,
  entry: Entry,
  kept: readonly LaidKept[] = [],
): Recipe {

  const now = deviceOf(document, device);
  const asCopied = entry.layouts === undefined || kept.length > 0
    ? undefined
    : sideOf(now, document.protocols ?? [], ownLayout(document, now))?.version;
  const noted: RecipeDevice = {
    ...now,
    copiedFrom: {
      entry: entry.id,
      version: entry.version,
      ...(asCopied === undefined ? {} : { asCopied }),
    },
  };

  return finished({ ...document, devices: document.devices.map((one) => (one.id === device ? noted : one)) }, { kind: 'device', device });

}

/**
 * The problems of an entry's layouts, `Layout`, each in plain words: what is not an object of models' names, a layout
 * holding another member, a key without a word or with a press there is none of, an action that is neither a command
 * nor nothing, a screen that is not a list, and a key or a screen entry naming a command the entry's device does not
 * have. Empty where there are none, as for an entry carrying no layout.
 */
function layoutProblems(value: unknown, content: EntryDevice): string[] {

  if (value === undefined) return [];
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return ['the layouts are not an object of models\' names'];

  const problems: string[] = [];
  const commands = new Set([
    ...content.definition.commands.map((one) => one.name),
    ...Object.entries(content.commands ?? {}).filter((one) => one[1].removed !== true).map((one) => one[0]),
  ]);
  const command = (name: unknown, where: string): void => {
    if (typeof name !== 'string' || !commands.has(name)) problems.push(`${where} names ${String(name)}, which is no command of the device`);
  };

  for (const [model, layout] of Object.entries(value)) {

    const one = layout as Record<string, unknown> | null;

    if (typeof one !== 'object' || one === null || Array.isArray(one)) {
      problems.push(`the layout on the ${model} is not an object of keys and a screen`);
      continue;
    }

    for (const member of Object.keys(one)) {
      if (member !== 'keys' && member !== 'screen') problems.push(`the layout on the ${model} has no member ${member}`);
    }

    const keys = one['keys'];

    if (keys !== undefined && !Array.isArray(keys)) problems.push(`the layout on the ${model} has keys that are not a list`);

    for (const key of Array.isArray(keys) ? keys as Record<string, unknown>[] : []) {

      const where = `the ${model}'s ${String(key?.['key'])} key`;
      const action = key?.['action'] as Record<string, unknown> | undefined;

      if (typeof key?.['key'] !== 'string' || key['key'] === '') problems.push(`a key of the layout on the ${model} has no word`);
      if (key?.['press'] !== undefined && !['short', 'held', 'double'].includes(key['press'] as string)) problems.push(`${where} has no press ${String(key['press'])}`);

      if (action?.['nothing'] === true) continue;
      if (typeof action !== 'object' || action === null || !('command' in action)) problems.push(`${where} does neither a command nor nothing`);
      else command(action['command'], where);

    }

    const screen = one['screen'];

    if (screen !== undefined && !Array.isArray(screen)) problems.push(`the layout on the ${model} has a screen that is not a list`);

    for (const [at, entry] of (Array.isArray(screen) ? screen as Record<string, unknown>[] : []).entries()) {
      command(entry?.['command'], `entry ${at + 1} of the ${model}'s screen`);
    }

  }

  return problems;

}

// ---------------------------------------------------------------------------------------------------
// Comparing
// ---------------------------------------------------------------------------------------------------

/**
 * **A document's device held against an entry.**
 *
 * * `equal`: the device's content is the entry's, and where the entry carries a layout of the device's own map, its
 *   keys and screen are what copying the entry onto this document lays.
 * * `behind`: the device notes this entry, is as it was copied, and the entry has moved on, so the person may take the
 *   newer version. A change of the entry's layout on another model that lays nothing else on this one is no move, and
 *   neither is a change of its layout where taking it, `replace`, keeps the arrangement the document made.
 * * `changed-here`: the device notes this entry, the entry is as it was, and the device was changed in the document;
 *   or the device differs from the entry in the arrangement of its own map alone, which the document made and taking
 *   the entry keeps.
 * * `changed-on-both-sides`: the device notes this entry, and both moved on since the copy.
 * * `different`: the device notes another entry or none, and its content is not this entry's.
 *
 * `differences` names what differs, by command where a command is what differs, empty where the two are equal.
 */
export interface Comparison {
  readonly outcome:
    | 'equal'
    | 'behind'
    | 'changed-here'
    | 'changed-on-both-sides'
    | 'different';
  readonly differences: readonly Difference[];
}

/**
 * **One thing that differs between a device and an entry**, said from the document's side: a command the document's
 * device has and the entry does not, `only-in-document`, or the other way round, `only-on-the-shelf`; a command both
 * have whose code differs, whose code came from somewhere else, whose sending differs, or that one of them takes away;
 * or a part of the device that is no command: which catalogue device it is, its record, where its definition came from
 * and at which release, its timing, power, inputs, states and channel tuning, the protocol definitions its codes are
 * written in where the codes agree and the definitions do not, and the device's own keys and screen in device mode,
 * `layout`, where the entry carries a layout and the document's differ from what copying it would lay.
 */
export type Difference =
  | {
    readonly part: 'command';
    readonly command: string;
    readonly change:
      | 'only-in-document'
      | 'only-on-the-shelf'
      | 'code'
      | 'origin'
      | 'sending'
      | 'taken-away';
  }
  | {
    readonly part:
      | 'catalogue-device'
      | 'record'
      | 'source'
      | 'release'
      | 'timing'
      | 'power'
      | 'inputs'
      | 'states'
      | 'channelTuning'
      | 'protocols'
      | 'layout';
  };

/**
 * **Hold a document's device against an entry**, `Comparison`: equal, behind, changed here, changed on both sides,
 * or different, with what differs. Judged by content and by the note the device carries, `RecipeDevice.copiedFrom`:
 * a device follows the entry it notes and no other, so a device copied from an entry that was duplicated is not behind
 * when the duplicate changes. **Where the entry carries a layout**, the device's own keys and screen are held against
 * what copying the entry onto this document lays, `copyOnto`, and whether the device changed since its copy against
 * the fingerprint the note took of it then, `RecipeCopiedFrom.asCopied`. Refused, `ChangeRefused`, for a device the
 * document does not hold.
 */
export function compare(
  document: Recipe,
  device: DeviceId,
  entry: Entry,
): Comparison {

  const now = deviceOf(document, device);
  const { mine, theirs } = heldAgainst(document, now, entry);

  const differences = mine === undefined ? [{ part: 'record' as const }] : differencesBetween(mine, theirs);

  if (mine !== undefined && mine.version === theirs.version) return { outcome: 'equal', differences: [] };

  const note = now.copiedFrom;

  if (note === undefined || note.entry !== entry.id || mine === undefined) return { outcome: 'different', differences };

  const held = document.protocols ?? [];

  // As copied: where the copy laid a layout, the device with its own layout against the fingerprint the note took of
  // it; otherwise its content against the version, which said it all.
  const unchangedHere = note.asCopied === undefined
    ? sideOf(now, held)!.version === note.version
    : sideOf(now, held, ownLayout(document, now))!.version === note.asCopied;
  const unchangedThere = entry.version === note.version
    || (note.asCopied !== undefined && entry.layouts !== undefined && theirs.version === note.asCopied);

  if (!unchangedHere && unchangedThere) return { outcome: 'changed-here', differences };

  // As it was copied, and the entry moved on or would lay something else: behind, unless taking the entry again as
  // `replace` takes it keeps the device as it is, which is a difference in the arrangement the document made alone.
  if (unchangedHere) {

    const outcome = changedByTaking(document, now, entry) ? 'behind' : 'changed-here';

    return { outcome, differences };

  }

  return { outcome: 'changed-on-both-sides', differences };

}

/**
 * Whether taking an entry onto a document's device again, as `replace` takes it, keeping the arrangement the document
 * made for the device's own map, would change the device: its content, or its own keys and screen.
 */
function changedByTaking(document: Recipe, now: RecipeDevice, entry: Entry): boolean {

  if (entry.layouts === undefined || now.id === undefined) return true;

  const swapped = swappedIn(document, now, entry, arrangedIn(document, now, entry)).document;
  const taken = deviceOf(swapped, now.id);
  const after = sideOf(taken, swapped.protocols ?? [], ownLayout(swapped, taken));
  const before = sideOf(now, document.protocols ?? [], ownLayout(document, now));

  return after?.version !== before?.version;

}

/**
 * **A document's device and an entry as the two sides of a comparison**: the device's content, and the entry's; where
 * the entry carries a layout, each with the device's own layout, the device's as the document states it and the
 * entry's as copying it onto this document would lay it, `swappedIn`. `mine` is undefined for a device carrying no
 * definition.
 */
function heldAgainst(document: Recipe, now: RecipeDevice, entry: Entry): { readonly mine?: Side; readonly theirs: Side } {

  const held = document.protocols ?? [];

  if (entry.layouts === undefined || now.id === undefined) {
    const mine = sideOf(now, held);
    return { ...(mine === undefined ? {} : { mine }), theirs: sideOfEntry(entry) };
  }

  const swapped = swappedIn(document, now, entry).document;
  const laid = deviceOf(swapped, now.id);
  const mine = sideOf(now, held, ownLayout(document, now));
  const theirs = sideOfEntry(entry, ownLayout(swapped, laid));

  return { ...(mine === undefined ? {} : { mine }), theirs };

}

/**
 * One device of one document that holds a copy of an earlier version of the entry it notes: the document by its place
 * in the list given and its id where it has one, the device by its id, the entry's id, and whether the device was
 * also changed in the document since, `changed-on-both-sides`, or not, `behind`.
 */
export interface BehindDevice {
  readonly document: number;
  readonly documentId?: string;
  readonly device: DeviceId;
  readonly entry: string;
  readonly outcome: 'behind' | 'changed-on-both-sides';
}

/**
 * **Which devices in which documents hold a copy of an earlier version of the entry they note**, over the documents
 * and the shelf an application holds, in the documents' order and each document's device order. A device noting an
 * entry the shelf no longer holds is not listed: deleting an entry changes no document, and there is nothing newer.
 */
export function behind(documents: readonly Recipe[], shelf: readonly Entry[]): BehindDevice[] {

  const byId = new Map(shelf.map((entry) => [entry.id, entry]));
  const out: BehindDevice[] = [];

  documents.forEach((document, at) => {

    for (const device of document.devices) {

      const entry = device.copiedFrom === undefined ? undefined : byId.get(device.copiedFrom.entry);
      if (entry === undefined || device.id === undefined) continue;

      const { outcome } = compare(document, device.id, entry);
      if (outcome !== 'behind' && outcome !== 'changed-on-both-sides') continue;

      out.push({
        document: at,
        ...(document.id === undefined ? {} : { documentId: document.id }),
        device: device.id,
        entry: entry.id,
        outcome,
      });

    }

  });

  return out;

}

/**
 * **The entries whose content equals a document's device**, by their ids in the shelf's order: what an application
 * offers as already on the shelf, whether or not the device notes one of them, so the same device arriving in
 * somebody else's document is recognised. Empty for a device carrying no definition. An offer, never a block.
 */
export function onShelf(
  document: Recipe,
  device: DeviceId,
  shelf: readonly Entry[],
): string[] {

  const now = deviceOf(document, device);

  if (now.definition === undefined) return [];

  return shelf
    .filter((entry) => {
      const { mine, theirs } = heldAgainst(document, now, entry);
      return mine?.version === theirs.version;
    })
    .map((entry) => entry.id);

}

/**
 * **The version a device of a document would have as an entry of the shelf**: the fingerprint of its content, as an
 * entry's version is written, with no layout, or undefined for a device carrying no definition, which has no content
 * to hold against another. Two devices of the same version are the same device, whatever they are named and wherever
 * each was placed in its document, so an application, or an import into another document, recognises the same device
 * arriving from elsewhere as the shelf does, `onShelf`.
 */
export function deviceVersion(document: Recipe, device: DeviceId): string | undefined {
  return sideOf(deviceOf(document, device), document.protocols ?? [])?.version;
}

/**
 * One device of a document with no entry of equal content on the shelf, and the entry nearest to it where one is near:
 * its id and what differs, `Difference`.
 */
export interface NotOnShelf {
  readonly device: DeviceId;
  readonly nearest?: {
    readonly entry: string;
    readonly differences: readonly Difference[];
  };
}

/**
 * **Each device of a document that has no entry of equal content on the shelf**, in the document's order, with the
 * entry nearest to it where one is near. An entry is near where the device notes it, where it is the same catalogue
 * device, or where at least half of the device's codes are among the entry's; the nearest of those is the one with
 * the fewest differences, then by name and id. A device carrying no definition is listed with none near, since it has
 * no content to hold against an entry.
 */
export function notOnShelf(document: Recipe, shelf: readonly Entry[]): NotOnShelf[] {

  const out: NotOnShelf[] = [];

  for (const device of document.devices) {

    if (device.id === undefined) continue;

    if (device.definition === undefined) {
      out.push({ device: device.id });
      continue;
    }

    // Each entry held against the device as `compare` holds it, its layout counted where the entry carries one.
    const sides = shelf.map((entry) => ({ entry, ...heldAgainst(document, device, entry) }));

    if (sides.some((one) => one.mine?.version === one.theirs.version)) continue;

    const near = sides
      .filter((one) => device.copiedFrom?.entry === one.entry.id
        || (!isPlaced(one.mine!.content) && !isPlaced(one.theirs.content) && one.mine!.content.device === one.theirs.content.device)
        || sharesCodes(one.mine!, one.theirs))
      .map((one) => ({ entry: one.entry, differences: differencesBetween(one.mine!, one.theirs) }))
      .sort((a, b) => a.differences.length - b.differences.length
        || a.entry.name.localeCompare(b.entry.name)
        || a.entry.id.localeCompare(b.entry.id));

    const nearest = near[0];

    out.push({
      device: device.id,
      ...(nearest === undefined ? {} : { nearest: { entry: nearest.entry.id, differences: nearest.differences } }),
    });

  }

  return out;

}

// ---------------------------------------------------------------------------------------------------
// The content and its fingerprint
// ---------------------------------------------------------------------------------------------------

/**
 * One side of a comparison: the content, the protocol definitions its codes are written in, the device's own layout on
 * the document's model where it is counted, and its fingerprint.
 */
interface Side {
  readonly content: EntryDevice;
  readonly protocols: readonly Readonly<Record<string, unknown>>[];
  readonly layout?: Layout;
  readonly version: string;
}

/**
 * A document's device as one side, with its own layout where `layout` is given, or undefined for one carrying no
 * definition.
 */
function sideOf(
  device: RecipeDevice,
  held: readonly Readonly<Record<string, unknown>>[],
  layout?: Layout,
): Side | undefined {

  if (device.definition === undefined) return undefined;

  const content = contentOf(device);
  const protocols = protocolsOf(content, held);

  return sideWith(content, protocols, layout);

}

/**
 * An entry as one side, its content's fingerprint computed rather than read off its version, with the layout copying it
 * lays where `layout` is given.
 */
function sideOfEntry(entry: Entry, layout?: Layout): Side {
  return sideWith(entry.device, protocolsOf(entry.device, entry.protocols), layout);
}

/** One side of its parts, its fingerprint over the content and the protocols, and the layout where one is given. */
function sideWith(
  content: EntryDevice,
  protocols: readonly Readonly<Record<string, unknown>>[],
  layout: Layout | undefined,
): Side {

  const version = layout === undefined
    ? fingerprint(content, protocols)
    : hashOf({
      device: hashedContent(content),
      protocols: sortedByName(protocols),
      layout,
    });

  return {
    content,
    protocols,
    ...(layout === undefined ? {} : { layout }),
    version,
  };

}

/**
 * The members of a document's device that are an entry's, `EntryDevice`, each as the document states it, but for the
 * name a second definition of a catalogue device is carried under in one document, `placed`: its catalogue device and
 * codeset are read back as the catalogue names them, since the number says nothing about the device.
 */
function contentOf(device: RecipeDevice): EntryDevice {

  const out: Record<string, unknown> = {};

  for (const member of CONTENT_MEMBERS) {
    if (device[member] !== undefined) out[member] = device[member];
  }

  const content = out as unknown as EntryDevice;
  const codeset = content.definition?.record['codeset'];

  if (content.definition === undefined || catalogueEntryOf(device.device) === device.device || typeof codeset !== 'string') {
    return content;
  }

  return numbered(content, catalogueEntryOf(device.device), catalogueEntryOf(codeset));

}

/** Whether a device is kept on the codes a configuration stored, which its definition's source says. */
function isKept(content: EntryDevice): boolean {
  return content.definition.source === CODE_FROM_A_CONFIGURATION;
}

/**
 * Whether a device's catalogue device and codeset are only a place name, which says nothing about the device: one kept
 * on a configuration's own codes, `configuration/<n>`, or one made of learned commands, `learned/<n>`, `carriedName`.
 * Neither is a catalogue device, so neither is fetched again from a source, and neither name is hashed or compared.
 */
function isPlaced(content: EntryDevice): boolean {
  return isKept(content) || content.definition.source === CODE_LEARNED;
}

/**
 * **The fingerprint of a device's content**: the SHA-256 of the canonical JSON of the content and the protocol
 * definitions its codes are written in, sorted by name, and the layouts of its own map where an entry carries any, as
 * 64 hexadecimal digits. A device kept on a configuration's own codes is named by its place in that configuration,
 * and one made of learned commands by its place among the document's learned devices, neither of which says anything
 * about the device, so its catalogue device and its record's codeset are left out of what is hashed.
 * An entry carrying no layout is hashed as it was before layouts were kept, so its version stays.
 */
function fingerprint(
  content: EntryDevice,
  protocols: readonly Readonly<Record<string, unknown>>[],
  layouts?: Entry['layouts'],
): string {

  return hashOf({
    device: hashedContent(content),
    protocols: sortedByName(protocols),
    ...(layouts === undefined ? {} : { layouts }),
  });

}

/** The SHA-256 of a value's canonical JSON, as 64 hexadecimal digits. */
function hashOf(value: unknown): string {
  return sha256Hex(new TextEncoder().encode(canonicalJson(value)));
}

/** The content as it is hashed and compared: a kept or learned device without the names of its place. */
function hashedContent(content: EntryDevice): Record<string, unknown> {

  if (!isPlaced(content)) return { ...content };

  const { device: _device, ...rest } = content;
  const { codeset: _codeset, ...record } = content.definition.record;

  return { ...rest, definition: { ...content.definition, record } };

}

/** Protocol definitions by name, as the one reading of a keycode's family takes them. */
function protocolsByName(protocols: readonly Readonly<Record<string, unknown>>[]): Map<string, ArchiveProtocol> {
  return new Map(protocols.map((one) => [String(one['name']), one as unknown as ArchiveProtocol]));
}

/** Every keycode a device's content sends, by command: its definition's and a person's own, in that order. */
function keycodesOf(content: EntryDevice): [string, string][] {

  const out: [string, string][] = content.definition.commands.map((one) => [one.name, one.keycode]);

  for (const [name, command] of Object.entries(content.commands ?? {})) {
    if (command.code !== undefined && 'keycode' in command.code) out.push([name, command.code.keycode]);
  }

  return out;

}

/**
 * **The protocol definitions among `held` that a device's codes are written in**, by the one reading of a keycode's
 * family, `catalogueProtocol`, in the order `held` lists them, each once.
 */
function protocolsOf(
  content: EntryDevice,
  held: readonly Readonly<Record<string, unknown>>[],
): Readonly<Record<string, unknown>>[] {

  const byName = protocolsByName(held);
  const used = new Set<string>();

  for (const [, keycode] of keycodesOf(content)) {
    const found = catalogueProtocol(keycode, byName);
    if (found !== undefined) used.add(found.name);
  }

  return held.filter((one) => used.has(String(one['name'])));

}

/** One command of a device as a comparison sees it: its code, where the code came from, its sending, whether taken away. */
interface CommandView {
  readonly code?: string;
  readonly origin?: string;
  readonly sending?: string;
  readonly removed: boolean;
}

/**
 * **A device's commands as a comparison sees them**, by name: each of its definition with its keycode and the
 * definition's source, and over them each command a person changed, its own code with that code's source, its
 * sending, or the mark that it is taken away.
 */
function commandViews(content: EntryDevice): Map<string, CommandView> {

  const out = new Map<string, CommandView>();
  const source = content.definition.source;

  for (const one of content.definition.commands) {
    out.set(one.name, {
      code: canonicalJson({ keycode: one.keycode }),
      ...(source === undefined ? {} : { origin: source }),
      removed: false,
    });
  }

  for (const [name, command] of Object.entries(content.commands ?? {})) {
    out.set(name, viewOver(out.get(name), command));
  }

  return out;

}

/** A command a person changed, over what the definition says of it. */
function viewOver(defined: CommandView | undefined, command: RecipeCommand): CommandView {

  if (command.removed === true) return { ...defined, removed: true };

  const own = command.code === undefined ? undefined : withoutSource(command.code);
  const origin = command.code === undefined ? defined?.origin : command.code.source;

  return {
    ...(own === undefined ? (defined?.code === undefined ? {} : { code: defined.code }) : { code: own }),
    ...(origin === undefined ? {} : { origin }),
    ...(command.sending === undefined ? {} : { sending: canonicalJson(command.sending) }),
    removed: false,
  };

}

/** A code as it sends, without where it came from. */
function withoutSource(code: NonNullable<RecipeCommand['code']>): string {

  const { source: _source, ...rest } = code;

  return canonicalJson(rest);

}

/** What differs between two sides, `Difference`: the parts that are no command first, then the commands by name. */
function differencesBetween(mine: Side, theirs: Side): Difference[] {

  const out: Difference[] = [];
  const a = mine.content;
  const b = theirs.content;
  const same = (x: unknown, y: unknown): boolean => canonicalJson(x ?? null) === canonicalJson(y ?? null);

  if (!(isPlaced(a) && isPlaced(b)) && a.device !== b.device) out.push({ part: 'catalogue-device' });
  if (!same(recordOf(a), recordOf(b))) out.push({ part: 'record' });
  if (a.definition.source !== b.definition.source) out.push({ part: 'source' });
  if (a.definition.release !== b.definition.release) out.push({ part: 'release' });

  for (const part of ['timing', 'power', 'inputs', 'states', 'channelTuning'] as const) {
    if (!same(a[part], b[part])) out.push({ part });
  }

  // The device's own keys and screen, where both sides count them: apart from the codes, since a layout sends nothing.
  if ((mine.layout !== undefined || theirs.layout !== undefined) && !same(mine.layout, theirs.layout)) out.push({ part: 'layout' });

  const views = [commandViews(a), commandViews(b)] as const;
  const names = [...new Set([...views[0].keys(), ...views[1].keys()])].sort();
  const commands: Difference[] = [];

  for (const command of names) {

    const here = views[0].get(command);
    const there = views[1].get(command);

    if (there === undefined) {
      commands.push({ part: 'command', command, change: 'only-in-document' });
    } else if (here === undefined) {
      commands.push({ part: 'command', command, change: 'only-on-the-shelf' });
    } else if (here.removed !== there.removed) {
      commands.push({ part: 'command', command, change: 'taken-away' });
    } else if (here.code !== there.code) {
      commands.push({ part: 'command', command, change: 'code' });
    } else if (here.origin !== there.origin) {
      commands.push({ part: 'command', command, change: 'origin' });
    } else if (here.sending !== there.sending) {
      commands.push({ part: 'command', command, change: 'sending' });
    }

  }

  // The protocol definitions are named by the codes, so they differ on their own only where the codes agree.
  if (commands.length === 0 && !same(sortedByName(mine.protocols), sortedByName(theirs.protocols))) {
    out.push({ part: 'protocols' });
  }

  return [...out, ...commands];

}

/** A definition's record as it is compared: a kept device's without its codeset, which names its place. */
function recordOf(content: EntryDevice): Readonly<Record<string, unknown>> {
  return (hashedContent(content)['definition'] as RecipeDefinition).record;
}

/**
 * Protocol definitions in the order of their names, by code unit and not by a locale's collation, so the order and the
 * fingerprint it goes into are the same on every computer.
 */
function sortedByName(protocols: readonly Readonly<Record<string, unknown>>[]): Readonly<Record<string, unknown>>[] {

  const nameOf = (one: Readonly<Record<string, unknown>>): string => String(one['name']);

  return [...protocols].sort((a, b) => (nameOf(a) < nameOf(b) ? -1 : nameOf(a) > nameOf(b) ? 1 : 0));

}

/** Whether at least half of a device's codes are among another's, by what they send. */
function sharesCodes(mine: Side, theirs: Side): boolean {

  const codes = (side: Side): string[] => [...commandViews(side.content).values()]
    .filter((one) => !one.removed && one.code !== undefined)
    .map((one) => one.code!);

  const own = codes(mine);
  const other = new Set(codes(theirs));

  if (own.length === 0) return false;

  return own.filter((code) => other.has(code)).length * 2 >= own.length;

}

// ---------------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------------

/** Refuse an entry that does not check, naming its first problem, at `place`. */
function valid(entry: Entry, place: Place): void {

  const problems = check(entry);

  if (problems.length > 0) {
    throw new ChangeRefused('invalid', place, `the entry's ${problems[0]!.where}: ${problems[0]!.message}`);
  }

}

/**
 * **An entry's device as it is placed in a document**, beside the devices `document` holds but `replacing`, under a
 * name a build serves its own definition by, `carriedName`: its own, or for a second definition of one catalogue device
 * a number of its own, and for a device kept on a configuration's own codes the next free place name. Either says
 * nothing about the device, so the content read back off the document, `contentOf`, is the entry's again.
 */
function placed(
  document: Recipe,
  content: EntryDevice,
  replacing: DeviceId | undefined,
): EntryDevice {

  const others = document.devices.filter((one) => one.id !== replacing);

  return { ...content, ...carriedName(others, content.device, content.definition) };

}

/** A device's content under another name and its record's codeset under another. */
function numbered(content: EntryDevice, name: string, codeset: string): EntryDevice {
  return {
    ...content,
    device: name,
    definition: {
      ...content.definition,
      record: { ...content.definition.record, codeset },
    },
  };
}

/** Refuse an entry that does not check, as a `RecipeError` naming its first problem. */
function validEntry(entry: Entry): void {

  const problems = check(entry);

  if (problems.length > 0) throw new RecipeError(`the entry's ${problems[0]!.where}: ${problems[0]!.message}`);

}

/** A name an entry is given: a text with something in it, or the refusal. */
function named(name: string): string {

  if (typeof name !== 'string' || name.trim() === '') throw new RecipeError('an entry\'s name is a text with something in it');

  return name;

}

/**
 * **A new entry's id**: 32 hexadecimal digits, the random bits of a UUID from the host's own source of randomness,
 * written without its hyphens, as a document's id is made, so two entries made on two computers never share one.
 */
function newEntryId(): string {
  return globalThis.crypto.randomUUID().replaceAll('-', '');
}
