/**
 * **A recipe's own codes as a catalogue**, plan 014: a recipe device may carry its definition,
 * the catalogue's record of it and its codeset's commands, and a recipe the protocol definitions those commands are
 * written in, so a build needs no archive. That is what a code learned off a remote needs, which no archive holds, and
 * what lets a test of a whole setup run on a checkout with nothing beside it.
 *
 * **The same readers as the archive's**, `deviceOfRecord`, `deviceDriving` and `commandsOfCodeset`'s shape, so a
 * carried device builds exactly as the archive's file of it does; the test of 7.3.11.1 holds a setup built both ways to
 * the same bytes. A carried command is a name and a keycode, the two fields a builder reads: the rendered waveform the
 * archive holds beside them is never carried, and is refused if asked for, since nothing that builds asks for it.
 *
 * **Carried first, then the archive**: a device the recipe carries is served from the recipe, any other from the
 * archive given, and a device neither holds is refused naming it. The protocols are the recipe's and then those of the
 * archive the recipe does not carry, by name.
 *
 * **One definition per name.** A build asks for a device by its entry and for its commands by the codeset its record
 * names, so two devices of a recipe carrying different definitions under one entry would both be served one of them.
 * A recipe holding such a pair is refused by the build and listed by the toolkit's check, `carriedClash`; a second
 * definition of one catalogue device is carried under a name of its own instead, `RecipeDevice.device`.
 */
import { catalogueProtocol } from '../compose/cataloguecodes.ts';
import { ArchiveError, type ArchiveProtocol } from './archive.ts';
import { deviceOfRecord, type CatalogueCommand, type CatalogueSource } from './catalogue.ts';
import { deviceDriving } from './driving.ts';
import { canonicalJson } from '../container/ourrecord.ts';
import { CODE_LEARNED } from '../recipe/learning.ts';
import {
  CODE_FROM_A_CONFIGURATION,
  VARIANT_MARK,
  type Recipe,
  type RecipeDefinition,
  type RecipeDevice,
} from '../recipe/recipe.ts';

/** A catalogue entry as a recipe and the archive's readers name it, `<manufacturer>/<file>`, with no `.json`. */
function entry(slug: string, file: string): string {
  return `${slug}/${file.endsWith('.json') ? file.slice(0, -5) : file}`;
}

/**
 * The catalogue a build of `recipe` reads: what the recipe carries, over `archive` where one is given. Undefined where
 * the recipe carries nothing and no archive is given, so a build that needs no catalogue is not handed an empty one.
 */
export function carriedCatalogue(recipe: Recipe, archive?: CatalogueSource): CatalogueSource | undefined {
  const carried = recipe.devices.filter((d) => d.definition !== undefined);
  if (carried.length === 0 && recipe.protocols === undefined) return archive;
  const byEntry = new Map(carried.map((d) => [d.device, d.definition!]));
  const byCodeset = new Map<string, readonly CatalogueCommand[]>();
  for (const d of carried) {
    const codeset = d.definition!.record['codeset'];
    if (typeof codeset === 'string') byCodeset.set(codeset, d.definition!.commands);
  }
  const ownProtocols = (recipe.protocols ?? []) as unknown as readonly ArchiveProtocol[];
  const missing = (what: string): never => {
    throw new ArchiveError(`the recipe carries no ${what}, and no archive was given`);
  };
  return {
    protocols: () => {
      if (archive === undefined) return [...ownProtocols];
      const named = new Set(ownProtocols.map((p) => p.name));
      return [...ownProtocols, ...archive.protocols().filter((p) => !named.has(p.name))];
    },
    device: (slug, file) => {
      const definition = byEntry.get(entry(slug, file));
      if (definition !== undefined) return deviceOfRecord(definition.record);
      return archive?.device(slug, file) ?? missing(`definition of ${entry(slug, file)}`);
    },
    commands: (codeset, options) => {
      const commands = byCodeset.get(codeset);
      if (commands !== undefined) {
        if (options?.pronto === true) throw new ArchiveError(`a carried codeset holds no rendered waveforms, and ${codeset}'s were asked for`);
        return commands.map((one) => ({ name: one.name, keycode: one.keycode }));
      }
      return archive?.commands(codeset, options) ?? missing(`codeset ${codeset}`);
    },
    driving: (slug, file) => {
      const definition = byEntry.get(entry(slug, file));
      if (definition !== undefined) return deviceDriving(definition.record);
      return archive?.driving(slug, file) ?? missing(`definition of ${entry(slug, file)}`);
    },
  };
}

/**
 * **One device as a recipe carries it, out of the archive's own files of it**: its record as given, every command of
 * its codeset as a name and a keycode, and the protocol definitions those keycodes name, by name. `record` and
 * `codeset` are the device's file and its codeset's file as parsed JSON, and `protocols` the definitions to choose
 * among, by name. The one reading of "what a device's definition is", which the archive on disk and the archive over
 * the network both go through. A keycode naming no definition among them is refused, since a build would refuse it
 * too.
 */
export function carriedOf(
  entry: string,
  record: Record<string, unknown>,
  codeset: unknown,
  protocols: ReadonlyMap<string, ArchiveProtocol>,
): {
  readonly record: Record<string, unknown>;
  readonly commands: { name: string; keycode: string }[];
  readonly protocols: Map<string, unknown>;
} {

  const parsed = codeset as { commands?: { name: string; keycode: string }[] };
  const commands = (parsed.commands ?? []).map((one) => ({ name: one.name, keycode: one.keycode }));
  const used = new Map<string, unknown>();

  for (const { keycode } of commands) {
    const protocol = catalogueProtocol(keycode, protocols);
    if (protocol === undefined) throw new ArchiveError(`${entry}'s keycode ${keycode} names no protocol definition`);
    used.set(protocol.name, protocol);
  }

  return { record, commands, protocols: used };

}

/**
 * **Whether two carried definitions serve a build alike**: the same record and the same commands, which are all a build
 * reads of a definition. Where each came from and at which release are the person's information and serve nothing.
 */
export function servedAlike(a: RecipeDefinition, b: RecipeDefinition): boolean {
  return canonicalJson([a.record, a.commands]) === canonicalJson([b.record, b.commands]);
}

/**
 * **The first device of a recipe carrying a definition a build cannot serve it beside an earlier device's**, with that
 * earlier device: the same entry with a definition that serves otherwise, `servedAlike`, or the same codeset with other
 * commands, since two catalogue devices may share a codeset and then hold the same commands. Undefined where every name
 * serves one definition. A build would serve both devices one of the two, so the build refuses such a recipe and the
 * check lists it.
 */
export function carriedClash(recipe: Recipe): { readonly device: RecipeDevice; readonly earlier: RecipeDevice } | undefined {

  const carried = recipe.devices.filter((one) => one.definition !== undefined);
  const commands = (one: RecipeDevice): string => canonicalJson(one.definition!.commands);

  for (const [at, device] of carried.entries()) {

    const codeset = device.definition!.record['codeset'];
    const earlier = carried
      .slice(0, at)
      .find((one) => (one.device === device.device && !servedAlike(one.definition!, device.definition!))
        || (typeof codeset === 'string' && one.definition!.record['codeset'] === codeset && commands(one) !== commands(device)));

    if (earlier !== undefined) return { device, earlier };

  }

  return undefined;

}

/** What the build's refusal and the check say of a clash, `carriedClash`, in plain words. */
export function carriedClashMessage(clash: { readonly device: RecipeDevice; readonly earlier: RecipeDevice }): string {
  return `${clash.device.name} carries another definition of ${clash.device.device} than ${clash.earlier.name} under the same name, `
    + 'and a build would serve both the same one: a second definition of one catalogue device is carried under a number of its own, as copying it from the library names it';
}

/**
 * **The name a device's definition is carried under beside `others`**, so a build serves it its own, `carriedClash`.
 * Where no other device carries the same name or codeset with a definition that serves otherwise, the device keeps its
 * own names. Otherwise a device kept on a configuration's own codes is given the next free place name,
 * `configuration/<n>`, with its codeset to match; and a second definition of a catalogue device, a variant a person
 * keeps beside the first, is carried under the catalogue device with the first number after `VARIANT_MARK` that no
 * other definition holds otherwise, `LG/OLED65G26LA#2`, its codeset numbered alike. A device already carrying the same
 * definition under a name is no clash, and the name is shared. A device made of learned commands, whose source is
 * `learned`, is always given the next free place name, `learned/<n>`, with its codeset to match, clash or not. Either
 * name says nothing about the device:
 * `catalogueEntryOf` reads the catalogue device back.
 */
export function carriedName(
  others: readonly RecipeDevice[],
  device: string,
  definition: RecipeDefinition,
): { readonly device: string; readonly definition: RecipeDefinition } {

  const codeset = definition.record['codeset'];
  const commands = canonicalJson(definition.commands);
  const named = (name: string, set: unknown) => ({
    device: name,
    definition: typeof set === 'string' ? { ...definition, record: { ...definition.record, codeset: set } } : definition,
  });

  // Whether a name and a codeset serve this definition beside every other device's, as a build asks by them.
  const fits = (name: string, set: unknown): boolean => {

    const candidate = named(name, set).definition;

    return !others.some((one) => one.definition !== undefined
      && ((one.device === name && !servedAlike(one.definition, candidate))
        || (typeof set === 'string' && one.definition.record['codeset'] === set && canonicalJson(one.definition.commands) !== commands)));

  };

  // A device made of learned commands always takes a place name of its own, `learned/<n>`, the first no other device
  // holds: its definition holds no command, so two of them with the same maker, model and power would otherwise read as
  // one definition and share a codeset, where each sends codes of its own.
  if (definition.source === CODE_LEARNED) {

    const prefix = `${CODE_LEARNED}/`;
    const taken = new Set(others.map((one) => one.device));
    let n = 0;

    while (taken.has(`${prefix}${n}`)) n++;

    return named(`${prefix}${n}`, `${CODE_LEARNED} ${n}`);

  }

  if (fits(device, codeset) || typeof codeset !== 'string') return { device, definition };

  if (definition.source === CODE_FROM_A_CONFIGURATION) {

    const prefix = `${CODE_FROM_A_CONFIGURATION}/`;
    const taken = new Set(others.map((one) => one.device));
    let n = 0;

    while (taken.has(`${prefix}${n}`)) n++;

    return named(`${prefix}${n}`, `${CODE_FROM_A_CONFIGURATION} ${n}`);

  }

  let n = 2;

  while (!fits(`${device}${VARIANT_MARK}${n}`, `${codeset}${VARIANT_MARK}${n}`)) n++;

  return named(`${device}${VARIANT_MARK}${n}`, `${codeset}${VARIANT_MARK}${n}`);

}
