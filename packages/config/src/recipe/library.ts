/**
 * **A person's own device library, a shelf of copies.** On the main entry as the namespace `library`.
 *
 * **An entry is a whole device definition**: the catalogue device it is, its definition with where it came from, the
 * protocol definitions its codes are written in, its driving rules, a person's own timing, power, inputs, states and
 * channel tuning over the definition's, and the commands a person changed. That is the part of a document's device that
 * describes the device itself. What describes its place in one setup stays with the document and is never on the
 * shelf: its name there, its device key, the keys and screen of its own map, whether it stays on between activities and
 * whether its input is sent every time, and everything activities, sequences and favourites say of it.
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
 * R96; decision 58, which this module follows; decision 41, a document complete on its own; decision 11, provenance
 * never added in hindsight.
 */
import { catalogueProtocol } from '../compose/cataloguecodes.ts';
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
import { canonicalJson } from '../container/ourrecord.ts';
import { sha256Hex } from '../support/bytes.ts';
import {
  catalogueEntryOf,
  CODE_FROM_A_CONFIGURATION,
  readRecipe,
  RecipeError,
  type Recipe,
  type RecipeCommand,
  type RecipeCopiedFrom,
  type RecipeDefinition,
  type RecipeDevice,
} from './recipe.ts';
import {
  addDevice,
  ChangeRefused,
  check as checkDocument,
  type DeviceId,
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
 * **One entry of a person's device library.**
 *
 * * `id`, the entry's own, made when the entry is made and kept through every version.
 * * `name`, what the person calls the entry; `manufacturer` and `model`, as they read, each possibly empty where
 *   nothing states one, as for a device kept on a configuration's own codes.
 * * `version`, the fingerprint of `device` and `protocols`, which `check` holds to the content.
 * * `device`, the device itself, `EntryDevice`, and `protocols`, the protocol definitions its codes are written in, as
 *   the archive's protocol files hold them.
 * * `madeFrom`, for a duplicate: the entry and version it was made from, as information only. It follows nothing.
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

/** The members of an entry, the optional one last. */
const ENTRY_MEMBERS = ['id', 'name', 'manufacturer', 'model', 'version', 'device', 'protocols', 'madeFrom'];

/** The name a model is given in the one device document an entry's content is read through; nothing builds it. */
const READ_AS = { name: 'library entry' };

/**
 * **The problems of an entry, every one, as a list**, empty where it is a valid entry: as a document's check lists a
 * document's, each in plain words. What is checked: the members of an entry and nothing else; an id, a name and a
 * version that are texts, the name not empty, a manufacturer and a model that are texts; the device as the document's
 * own reader reads a device, so an entry holds nothing a document could not; a definition carried; every keycode
 * naming a protocol definition the entry carries; the version being the fingerprint of the content; and what it was
 * made from, an entry and a version. Where each code came from is not judged, since it limits nothing.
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
      say('device', `an entry's device has no member ${member}: it is the document's, or no member of a device`);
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

  for (const [command, keycode] of keycodesOf(content)) {
    if (catalogueProtocol(keycode, byName) === undefined) {
      say(`command ${command}`, `its code ${keycode} names no protocol definition the entry carries`);
    }
  }

  if (problems.length === 0 && one['version'] !== fingerprint(content, protocolsOf(content, protocols))) {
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

  return plain(json as Entry);

}

// ---------------------------------------------------------------------------------------------------
// Between an entry and a document
// ---------------------------------------------------------------------------------------------------

/** What copying an entry onto a document gives: the new document, and the id of the device it now holds. */
export interface Copied {
  readonly document: Recipe;
  readonly device: DeviceId;
}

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
  const device: RecipeDevice = {
    id: fresh.id!,
    name: fresh.name,
    ...content,
    copiedFrom: { entry: entry.id, version: entry.version },
  };

  const next: Recipe = { ...added, devices: [...added.devices.slice(0, -1), device] };

  return { document: finished(next, whole), device: fresh.id! };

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
 * given. A new version keeps the entry's id, name, manufacturer, model and what it was made from, but for what
 * `options` states. **The document's device then notes the entry and the version**, since it now equals it.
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
  const version = fingerprint(content, protocols);
  const record = content.definition.record;
  const kept = isKept(content);
  const stated = (key: 'manufacturer' | 'model'): string => {
    const value = record[key];
    return kept || typeof value !== 'string' ? '' : value;
  };

  const base = options.entry;
  const entry: Entry = {
    id: base?.id ?? newEntryId(),
    name: options.name ?? base?.name ?? now.name,
    manufacturer: options.manufacturer ?? base?.manufacturer ?? stated('manufacturer'),
    model: options.model ?? base?.model ?? stated('model'),
    version,
    device: content,
    protocols,
    ...(base?.madeFrom === undefined ? {} : { madeFrom: base.madeFrom }),
  };

  const noted: RecipeDevice = {
    ...now,
    copiedFrom: { entry: entry.id, version },
  };

  const next: Recipe = { ...document, devices: document.devices.map((one) => (one.id === device ? noted : one)) };

  return { entry: plain(entry), document: finished(next, place) };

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
 *
 * @privateRemarks
 * Decision 15.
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
    definition: definitionFrom(carried),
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

  return plain(entry);

}

/** The definition an entry keeps of a device a catalogue fetched: its record, commands, source and release. */
function definitionFrom(carried: CarriedDevice): RecipeDefinition {
  return {
    record: carried.definition.record,
    commands: carried.definition.commands,
    source: carried.source,
    ...(carried.release === undefined ? {} : { release: carried.release }),
  };
}

/**
 * **What the source an entry came from holds now**, `AtSource`: `not-from-a-catalogue` for an entry whose definition
 * names no source or one kept on a configuration's own codes; otherwise the catalogue device the entry is, fetched again
 * from the source among `sources` its definition names, and `same` where its record and commands are the entry's,
 * whatever release it was fetched at, or `different`, with what taking it would change, `Difference`, and the device
 * fetched, for `takeFromSource`. Refused as `fetchDevice` refuses, for a source not among those given, and by the
 * source's own refusal where it does not answer.
 */
export async function atSource(entry: Entry, sources: readonly DeviceSource[]): Promise<AtSource> {

  validEntry(entry);

  const definition = entry.device.definition;

  if (definition.source === undefined || isKept(entry.device)) return { outcome: 'not-from-a-catalogue', differences: [] };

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

  const content: EntryDevice = { ...entry.device, definition: definitionFrom(carried) };
  const protocols = protocolsOf(content, [...carried.protocols, ...entry.protocols]
    .filter((one, at, all) => all.findIndex((other) => other['name'] === one['name']) === at));

  return plain({
    ...entry,
    version: fingerprint(content, protocols),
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
 * the archive, which is laid out by manufacturer, says it cannot. Each result names the shelf as its source and the
 * entry by its id, with the entry's name. `fetch` gives the entry's definition as a catalogue device, for a caller that
 * adds it as one; `copyOnto` is the route that carries the whole entry and its note, and the one to take.
 */
export function shelfSource(entries: readonly Entry[]): DeviceSource {

  const held = entries.map((entry) => plain(entry));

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

  return plain({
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

  return plain({ ...entry, name: named(name) });

}

// ---------------------------------------------------------------------------------------------------
// Replacing a device by an entry
// ---------------------------------------------------------------------------------------------------

/** What replacing a device by an entry gives: the changed document, and what the entry cannot serve in it. */
export interface Replacement {
  readonly document: Recipe;
  readonly lacks: readonly Problem[];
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

  const content = placed(document, entry.device, device);
  const replaced: RecipeDevice = {
    ...placeOf(now),
    ...content,
    copiedFrom: { entry: entry.id, version: entry.version },
  } as RecipeDevice;

  const devices = document.devices.map((one) => (one.id === device ? replaced : one));
  const protocols = protocolsNamedBy(devices, [...(document.protocols ?? []), ...entry.protocols]);
  const { protocols: _protocols, ...rest } = document;
  const next = finished({ ...rest, devices, ...(protocols.length === 0 ? {} : { protocols }) }, place);

  const before = new Set(checkDocument(document).map((one) => canonicalJson(one)));
  const lacks = checkDocument(next).filter((one) => !before.has(canonicalJson(one)));

  return { document: next, lacks };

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
// Comparing
// ---------------------------------------------------------------------------------------------------

/**
 * **A document's device held against an entry.**
 *
 * * `equal`: the device's content is the entry's.
 * * `behind`: the device notes this entry, is as it was copied, and the entry has moved on, so the person may take the
 *   newer version.
 * * `changed-here`: the device notes this entry, the entry is as it was, and the device was changed in the document.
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
 * and at which release, its timing, power, inputs, states and channel tuning, and the protocol definitions its codes
 * are written in where the codes agree and the definitions do not.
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
      | 'protocols';
  };

/**
 * **Hold a document's device against an entry**, `Comparison`: equal, behind, changed here, changed on both sides,
 * or different, with what differs. Judged by content and by the note the device carries, `RecipeDevice.copiedFrom`:
 * a device follows the entry it notes and no other, so a device copied from an entry that was duplicated is not behind
 * when the duplicate changes. Refused, `ChangeRefused`, for a device the document does not hold.
 */
export function compare(
  document: Recipe,
  device: DeviceId,
  entry: Entry,
): Comparison {

  const now = deviceOf(document, device);
  const mine = sideOf(now, document.protocols ?? []);
  const theirs = sideOfEntry(entry);

  const differences = mine === undefined ? [{ part: 'record' as const }] : differencesBetween(mine, theirs);

  if (mine !== undefined && mine.version === theirs.version) return { outcome: 'equal', differences: [] };

  const note = now.copiedFrom;

  if (note === undefined || note.entry !== entry.id || mine === undefined) return { outcome: 'different', differences };

  const unchangedHere = mine.version === note.version;
  const unchangedThere = theirs.version === note.version;

  if (unchangedHere && !unchangedThere) return { outcome: 'behind', differences };
  if (!unchangedHere && unchangedThere) return { outcome: 'changed-here', differences };

  return { outcome: 'changed-on-both-sides', differences };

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

  const mine = sideOf(deviceOf(document, device), document.protocols ?? []);

  if (mine === undefined) return [];

  return shelf
    .filter((entry) => sideOfEntry(entry).version === mine.version)
    .map((entry) => entry.id);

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

  const sides = shelf.map((entry) => ({ entry, side: sideOfEntry(entry) }));
  const out: NotOnShelf[] = [];

  for (const device of document.devices) {

    if (device.id === undefined) continue;

    const mine = sideOf(device, document.protocols ?? []);

    if (mine === undefined) {
      out.push({ device: device.id });
      continue;
    }

    if (sides.some((one) => one.side.version === mine.version)) continue;

    const near = sides
      .filter((one) => device.copiedFrom?.entry === one.entry.id
        || (!isKept(mine.content) && !isKept(one.side.content) && mine.content.device === one.side.content.device)
        || sharesCodes(mine, one.side))
      .map((one) => ({ entry: one.entry, differences: differencesBetween(mine, one.side) }))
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

/** One side of a comparison: the content, the protocol definitions its codes are written in, and its fingerprint. */
interface Side {
  readonly content: EntryDevice;
  readonly protocols: readonly Readonly<Record<string, unknown>>[];
  readonly version: string;
}

/** A document's device as one side, or undefined for one carrying no definition. */
function sideOf(device: RecipeDevice, held: readonly Readonly<Record<string, unknown>>[]): Side | undefined {

  if (device.definition === undefined) return undefined;

  const content = contentOf(device);
  const protocols = protocolsOf(content, held);

  return { content, protocols, version: fingerprint(content, protocols) };

}

/** An entry as one side, its fingerprint computed from its content rather than read off its version. */
function sideOfEntry(entry: Entry): Side {

  const protocols = protocolsOf(entry.device, entry.protocols);

  return { content: entry.device, protocols, version: fingerprint(entry.device, protocols) };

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
 * **The fingerprint of a device's content**: the SHA-256 of the canonical JSON of the content and the protocol
 * definitions its codes are written in, sorted by name, as 64 hexadecimal digits. A device kept on a configuration's
 * own codes is named by its place in that configuration, which says nothing about the device, so its catalogue device
 * and its record's codeset are left out of what is hashed.
 */
function fingerprint(content: EntryDevice, protocols: readonly Readonly<Record<string, unknown>>[]): string {

  const hashed = {
    device: hashedContent(content),
    protocols: sortedByName(protocols),
  };

  return sha256Hex(new TextEncoder().encode(canonicalJson(hashed)));

}

/** The content as it is hashed and compared: a kept device without the names of its place. */
function hashedContent(content: EntryDevice): Record<string, unknown> {

  if (!isKept(content)) return { ...content };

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

  if (!(isKept(a) && isKept(b)) && a.device !== b.device) out.push({ part: 'catalogue-device' });
  if (!same(recordOf(a), recordOf(b))) out.push({ part: 'record' });
  if (a.definition.source !== b.definition.source) out.push({ part: 'source' });
  if (a.definition.release !== b.definition.release) out.push({ part: 'release' });

  for (const part of ['timing', 'power', 'inputs', 'states', 'channelTuning'] as const) {
    if (!same(a[part], b[part])) out.push({ part });
  }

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

/** A document's device by its id, or the refusal naming the id. */
function deviceOf(document: Recipe, device: DeviceId): RecipeDevice {

  const found = document.devices.find((one) => one.id === device);

  if (found === undefined) throw new ChangeRefused('unknown', { kind: 'device', device }, `the document holds no device ${String(device)}`);

  return found;

}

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

/** A changed document read as the toolkit reads one, refused at `place` in the reader's words where it does not read. */
function finished(next: Recipe, place: Place): Recipe {

  try {
    readRecipe(next);
  } catch (error) {
    if (error instanceof RecipeError) throw new ChangeRefused('invalid', place, error.message);
    throw error;
  }

  return plain(next);

}

/** A copy of plain data, sharing nothing with the value given. */
function plain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * **A new entry's id**: 32 hexadecimal digits, the random bits of a UUID from the host's own source of randomness,
 * written without its hyphens, as a document's id is made, so two entries made on two computers never share one.
 */
function newEntryId(): string {
  return globalThis.crypto.randomUUID().replaceAll('-', '');
}
