/**
 * `@freeharmony-sdk/remote/logitech`: **Logitech's service as a source of devices**, beside the archive's and the
 * person's own library, for `findDevices` and `fetchDevice`. Each result names the service as its source, and a device
 * fetched from it becomes a document's device, `recipe.addDevice`, and a shelf entry, `library.fromCatalogue`, whose
 * every code says it came from Logitech's service.
 *
 * **Optional, and the application's own way in.** It reaches the network and needs the person's own sign in, so it is
 * no part of the codec and on no main entry: an application that never hands it to a search works the same, decision
 * 11. The credentials are the application's, asked for through `LogitechServiceOptions.credentials` when the source
 * first signs in and not kept: the session keeps the service's cookie and nothing else, and nothing here prints or
 * logs a credential, a reply or an account's identity.
 *
 * **Reads only, two of them**, `reference/logitech/service.md`: a search is `SearchGlobalDevices`, a fetch is
 * `GetGlobalLanguageCommands` for the language of the device found, and the first request of a source signs in. Every
 * request goes through the repository's client, `MyHarmonySession`, which refuses a write by its operation's name and
 * keeps the least gap between two requests; a reply carrying `ErrorCode` 5 stops the source for good, since that is
 * the service's warning before it blocks.
 *
 * **What the service serves is symbolic**, a family's name and a value per command and no rhythm and no definition of
 * the family, which no name or verb tried has fetched. So a command is carried where our rhythm table rebuilds its
 * family, as a build then rebuilds it, and **a command whose family the table does not rebuild is left out and named
 * with the reason**, `CarriedDevice.notCarried`, never guessed. Over the archive's release of 10 November 2026 the
 * table rebuilds 1692037 of its 2087266 commands with no definition, and every command of 43869 of its 54610 code
 * sets.
 *
 * **Not built: a device's timing, power and inputs.** The service states them in a device's features and its
 * catalogue row, `CopyFeaturesFromGlobalDevice` and `GetGlobalDevices`, which this source does not read, and turning
 * the features into the archive's shape is a converter of its own. So a device from the service carries its record
 * and its commands, its record holds no timing, and a build refuses it until the device's driving is stated; the same
 * device fetched from the archive has all three. `notCarried` says so on every device fetched.
 *
 * @privateRemarks
 * R82 and R72; decisions 11 and 58.
 */
import {
  ArchiveError,
  DEVICE_TYPE_NAMES,
  type CarriedDevice,
  type DeviceQuery,
  type DeviceSource,
  type FoundDevice,
} from '@freeharmony-sdk/config';
import { composableKeycode } from '@freeharmony-sdk/config/build';
import { DEFAULT_ARCHIVE_LIMIT, LEAST_MATCH, matchOf } from '@freeharmony-sdk/config/internal';

import { DEVICE_MANAGER, MINIMUM_GAP_MS, MyHarmonySession, type Reply } from './myharmony.ts';

/** The name the service's results carry as their origin, `FoundDevice.source`, and its codes on the shelf. */
export const LOGITECH_SOURCE_NAME = 'logitech';

/** A person's sign in to Logitech's service, as the application holds it. */
export interface LogitechCredentials {
  readonly email: string;
  readonly password: string;
}

/** What the service's source is given. */
export interface LogitechServiceOptions {
  /**
   * The person's own sign in, asked for when the source first signs in and not kept: the application's to hold, to
   * ask the person for, or to refuse, which fails the search for this source alone.
   */
  readonly credentials: () => LogitechCredentials | Promise<LogitechCredentials>;
  /** The way a request goes out, the platform's `fetch` unless the application gives its own. */
  readonly fetch?: typeof fetch;
  /**
   * The least time between two requests, `MINIMUM_GAP_MS` unless given: Logitech's service is asked slowly, since a
   * quick run of requests is what got a remote's serial blocked. Lower only in a test whose `fetch` is not the service.
   */
  readonly gapMs?: number;
}

/** The part of a search match of the service this source reads, by the service's own field names. */
interface ServiceMatch {
  readonly Manufacturer?: unknown;
  readonly DeviceModel?: unknown;
  readonly DeviceType?: unknown;
  readonly Id?: { readonly Value?: unknown };
  readonly GlobalLanguageVersionId?: {
    readonly IsPersisted?: unknown;
    readonly Value?: unknown;
    readonly VersionId?: unknown;
  };
}

/** The part of a command of the service this source reads. */
interface ServiceCommand {
  readonly Name?: unknown;
  readonly KeyCode?: unknown;
}

/**
 * What the source answers a search naming the model alone. The service's search was asked once for a television's
 * model with no manufacturer and answered with no device, where the same search naming the manufacturer listed it, so
 * the source does not spend a request on it.
 */
const BY_MODEL_ALONE = 'a search of Logitech\'s service by the model alone is not built: its search answered no device '
  + 'for a model with no manufacturer when it was tried; name a manufacturer';

/** Why a device from the service carries no timing, power or inputs, said on every device fetched. */
const DRIVING_NOT_CARRIED = 'its timing, power and inputs: the service states them in the device\'s features, which '
  + 'this source does not read yet, so a build refuses the device until they are stated';

/**
 * **Logitech's service as a source**: `find` asks its search for what was typed and ranks each match by the same fit
 * the archive's results take, `matchOf`, dropping those under the least fit; `fetch` asks for the commands of the
 * device found and gives it as a document carries it. A result's entry is the device's manufacturer and model, each
 * with no `/`, and the service's own id for it after a `-`, `Sony/KDL-32W705B-12345`, so a fetch finds that one device
 * again; the record carries the id as the archive's does, `globalDeviceId`, so a device of the service and the same
 * device of the archive are told to be one.
 *
 * A query naming neither a manufacturer nor a model is refused before anything is asked, and so is one naming the
 * model alone, which the service's search was measured to answer with nothing. A reply that is not the
 * search's or the commands' fails the source in plain words, naming the status, and never quoting the reply.
 *
 * @privateRemarks
 * R82.
 */
export function logitechServiceSource(options: LogitechServiceOptions): DeviceSource {

  const session = new MyHarmonySession(
    () => {},
    options.gapMs ?? MINIMUM_GAP_MS,
    options.fetch,
  );

  /** The matches a search gave, by their entry, so a fetch of one of them asks for nothing but its commands. */
  const seen = new Map<string, ServiceMatch>();

  let signedIn: Promise<void> | undefined;
  let stopped: string | undefined;

  const signIn = async (): Promise<void> => {

    signedIn ??= (async () => {
      const given = await options.credentials();
      await session.login(given.email, given.password);
    })();

    try {
      await signedIn;
    } catch (error) {
      // A sign in that failed is tried again by the next request rather than kept as the answer.
      signedIn = undefined;
      throw error;
    }

  };

  /** One read of the device manager, its reply's result, or the refusal of a reply that is not one. */
  const read = async (operation: string, body: unknown): Promise<unknown> => {

    if (stopped !== undefined) throw new ArchiveError(stopped);

    await signIn();

    const reply = await session.call(operation, DEVICE_MANAGER, body);

    stopped = stopsAt(operation, reply);

    if (stopped !== undefined) throw new ArchiveError(stopped);

    const json = reply.json as Record<string, unknown> | undefined;

    if (reply.status !== 200 || typeof json !== 'object' || json === null || !(`${operation}Result` in json)) {
      throw new ArchiveError(`Logitech's service answered ${operation} with status ${reply.status} and no result`);
    }

    return json[`${operation}Result`];

  };

  const search = async (query: DeviceQuery): Promise<ServiceMatch[]> => {

    const result = await read('SearchGlobalDevices', {
      manufacturer: query.manufacturer?.trim() ?? '',
      modelNumber: query.model?.trim() ?? '',
      deviceType: 0,
      searchType: 3,
      maxResults: query.limit ?? DEFAULT_ARCHIVE_LIMIT,
    }) as { readonly Matches?: unknown } | null;

    return Array.isArray(result?.Matches) ? result.Matches as ServiceMatch[] : [];

  };

  return {
    name: LOGITECH_SOURCE_NAME,

    async find(query: DeviceQuery): Promise<FoundDevice[]> {

      const manufacturer = typed(query.manufacturer);
      const model = typed(query.model);

      if (manufacturer === undefined && model === undefined) {
        throw new ArchiveError('the query names neither a manufacturer nor a model of Logitech\'s service');
      }

      if (manufacturer === undefined) throw new ArchiveError(BY_MODEL_ALONE);

      const found: FoundDevice[] = [];

      for (const match of await search(query)) {

        const one = foundOf(match);

        if (one === undefined) continue;

        const maker = manufacturer === undefined ? 1 : matchOf(manufacturer, one.manufacturer);
        const fits = model === undefined ? 1 : matchOf(model, one.model);

        if (maker < LEAST_MATCH || fits < LEAST_MATCH) continue;
        if (query.type !== undefined && one.type !== query.type) continue;

        seen.set(one.entry, match);
        found.push({ ...one, match: maker * fits });

      }

      found.sort((a, b) => b.match - a.match
        || a.manufacturer.localeCompare(b.manufacturer)
        || a.model.localeCompare(b.model)
        || a.entry.localeCompare(b.entry));

      return query.limit === undefined ? found : found.slice(0, query.limit);

    },

    async fetch(found: FoundDevice, fetchOptions?: { readonly version?: string }): Promise<CarriedDevice> {

      if (fetchOptions?.version !== undefined) {
        throw new ArchiveError(
          `Logitech's service offers no versions of ${found.entry}, and version ${fetchOptions.version} was asked for`,
        );
      }

      const id = idOf(found.entry);

      if (id === undefined) throw new ArchiveError(`${found.entry} is no device of Logitech's service`);

      // A device this source found is fetched as found; any other, an entry's device asked for again, is searched for
      // by its manufacturer and model and taken by its id, since a search lists near namesakes too.
      let match = seen.get(found.entry);

      if (match === undefined) {
        match = (await search({ manufacturer: found.manufacturer, model: found.model }))
          .find((one) => foundOf(one)?.entry === found.entry);
      }

      const one = match === undefined ? undefined : foundOf(match);

      if (match === undefined || one === undefined) {
        throw new ArchiveError(`Logitech's service lists no device ${found.entry} any more`);
      }

      const language = match.GlobalLanguageVersionId!;
      const commands = await read('GetGlobalLanguageCommands', {
        globalLanguageVersionId: {
          IsPersisted: true,
          Value: language.Value,
          VersionId: language.VersionId,
        },
      });

      return carriedOf(one, match, Array.isArray(commands) ? commands as ServiceCommand[] : []);

    },
  };

}

/**
 * A search match as a result, before its fit, or undefined for a match that names no manufacturer, model, id or
 * language, which a fetch could not ask for.
 */
function foundOf(match: ServiceMatch): Omit<FoundDevice, 'match'> | undefined {

  const manufacturer = match.Manufacturer;
  const model = match.DeviceModel;
  const id = match.Id?.Value;
  const language = match.GlobalLanguageVersionId;

  if (typeof manufacturer !== 'string' || typeof model !== 'string' || !Number.isInteger(id)) return undefined;
  if (!Number.isInteger(language?.Value) || !Number.isInteger(language?.VersionId)) return undefined;

  // The service's device type is the archive's number, measured on twelve devices of one search.
  const type = typeof match.DeviceType === 'number' ? DEVICE_TYPE_NAMES.get(match.DeviceType) : undefined;

  return {
    source: LOGITECH_SOURCE_NAME,
    entry: `${part(manufacturer)}/${part(model)}-${String(id)}`,
    manufacturer: manufacturer.trim(),
    model: model.trim(),
    ...(type === undefined ? {} : { type }),
  };

}

/** What was typed in one field of a query, or undefined where nothing but spaces was. */
function typed(text: string | undefined): string | undefined {
  return text === undefined || text.trim() === '' ? undefined : text;
}

/** One part of an entry: the name with no `/`, which separates the manufacturer from the model. */
function part(name: string): string {
  return name.trim().replace(/\//g, '_');
}

/** The service's id of a device out of its entry, the number after the last `-`, or undefined for another entry. */
function idOf(entry: string): number | undefined {

  const id = /-([0-9]+)$/.exec(entry)?.[1];

  return id === undefined || !entry.includes('/') ? undefined : Number(id);

}

/**
 * **A device of the service as a document carries it**: a record of its manufacturer, model, kind and id, as the
 * archive's record names them, and a codeset named after its language, `logitech/<language>`; its commands whose codes
 * our rhythm table rebuilds, each a name and a keycode as the archive's codeset holds them; no protocol definition,
 * since the service serves none; and what was not carried, each command left with why and the driving rules.
 */
function carriedOf(
  one: Omit<FoundDevice, 'match'>,
  match: ServiceMatch,
  commands: readonly ServiceCommand[],
): CarriedDevice {

  const carried: { name: string; keycode: string }[] = [];
  const notCarried: { command?: string; reason: string }[] = [];

  for (const command of commands) {

    const name = typeof command.Name === 'string' ? command.Name : undefined;
    const keycode = command.KeyCode;

    if (name === undefined) {
      notCarried.push({ reason: 'a command with no name' });
    } else if (typeof keycode !== 'string') {
      notCarried.push({ command: name, reason: 'the service gives it no code' });
    } else if (!composableKeycode(keycode)) {
      const family = /^G:([^:]+):/.exec(keycode)?.[1];
      notCarried.push({
        command: name,
        reason: family === undefined
          ? 'its code is in no notation our rhythm table reads'
          : `its family, ${family}, is one our rhythm table does not rebuild, `
            + 'and the service serves no definition of it',
      });
    } else {
      carried.push({ name, keycode });
    }

  }

  notCarried.push({ reason: DRIVING_NOT_CARRIED });

  const record = {
    manufacturer: one.manufacturer,
    model: one.model,
    deviceType: match.DeviceType,
    globalDeviceId: match.Id!.Value,
    codeset: `${LOGITECH_SOURCE_NAME}/${String(match.GlobalLanguageVersionId!.Value)}`,
  };

  return {
    source: LOGITECH_SOURCE_NAME,
    entry: one.entry,
    definition: { record, commands: carried },
    protocols: [],
    notCarried,
  };

}

/**
 * The words a source stops with where a reply carries `ErrorCode` 5, the service's warning before it blocks, or
 * undefined for any other reply. Only the operation is named: the reply's message can quote an account.
 */
function stopsAt(operation: string, reply: Reply): string | undefined {

  const json = reply.json as { readonly ErrorCode?: unknown } | undefined;

  if (typeof json !== 'object' || json === null || json.ErrorCode !== 5) return undefined;

  return `Logitech's service answered ${operation} with ErrorCode 5, which means stop, `
    + 'so this source asks nothing more';

}
