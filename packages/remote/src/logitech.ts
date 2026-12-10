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
 * **Reads only**, `reference/logitech/service.md`: a search is `SearchGlobalDevices`; a fetch is three,
 * `GetGlobalLanguageCommands` for the language of the device found, `CopyFeaturesFromGlobalDevice` for its features
 * and `GetGlobalDevices` for the catalogue row of the version the features name; and the first request of a source
 * signs in. Every request goes through the repository's client, `MyHarmonySession`, which refuses a write by its
 * operation's name and keeps the least gap between two requests; a reply carrying `ErrorCode` 5 stops the source for
 * good, since that is the service's warning before it blocks.
 *
 * **What the service serves is symbolic**, a family's name and a value per command and no rhythm and no definition of
 * the family, which no name or verb tried has fetched. So a command is carried where our rhythm table rebuilds its
 * family, as a build then rebuilds it, and **a command whose family the table does not rebuild is left out and named
 * with the reason**, `CarriedDevice.notCarried`, never guessed. Over the archive's release of 10 November 2026 the
 * table rebuilds 1692037 of its 2087266 commands with no definition, and every command of 43869 of its 54610 code
 * sets.
 *
 * **A device's timing, power, inputs, channel entry and states** are its features and its catalogue row, turned into
 * the blocks the archive's record of the same device holds by the one projection of the service's features onto the
 * archive's, `serviceDriving`, so a device from the service builds as the archive's does. What the replies do not hold
 * is named in `notCarried` and the device is still given: a features or row read that answers with no result, a
 * feature of a kind the archive has no place for. `GetInputInfo`, which states a device's kind of inputs and their
 * names, is not asked, since the input feature holds both.
 *
 * @privateRemarks
 * The service is an optional import, and a device taken from it is a copy that says where it came from.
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
import { DEFAULT_ARCHIVE_LIMIT, LEAST_MATCH, matchOf, serviceDriving } from '@freeharmony-sdk/config/internal';

import {
  DEVICE_MANAGER,
  GLOBAL_DEVICE_MANAGER,
  MINIMUM_GAP_MS,
  MyHarmonySession,
  USER_FEATURE_MANAGER,
  type Reply,
} from './myharmony.ts';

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

/** The version of a catalogue device the service's features name, by the service's own field names. */
interface ServiceVersion {
  readonly IsPersisted?: unknown;
  readonly Value?: unknown;
  readonly IsDefault?: unknown;
  readonly VersionId?: unknown;
}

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

  /**
   * One read, its reply's result, or the refusal of a reply that is not one. `base` is the manager the operation is
   * on, the device manager unless given.
   */
  const read = async (
    operation: string,
    body: unknown,
    base = DEVICE_MANAGER,
  ): Promise<unknown> => {

    if (stopped !== undefined) throw new ArchiveError(stopped);

    await signIn();

    const reply = await session.call(operation, base, body);

    stopped = stopsAt(operation, reply);

    if (stopped !== undefined) throw new ArchiveError(stopped);

    const json = reply.json as Record<string, unknown> | undefined;

    if (reply.status !== 200 || typeof json !== 'object' || json === null || !(`${operation}Result` in json)) {
      throw new ArchiveError(`Logitech's service answered ${operation} with status ${reply.status} and no result`);
    }

    return json[`${operation}Result`];

  };

  /**
   * A read a fetched device can do without: its result, or why there is none, said in the words of the refusal. A stop
   * at `ErrorCode` 5 and a request that did not go out are thrown as any read's are.
   */
  const readOrWhy = async (
    operation: string,
    body: unknown,
    base: string,
  ): Promise<{ readonly result: unknown } | { readonly why: string }> => {

    try {
      return { result: await read(operation, body, base) };
    } catch (error) {
      if (!(error instanceof ArchiveError) || stopped !== undefined) throw error;
      return { why: error.message };
    }

  };

  /**
   * **The features and the catalogue row of a device**, the two reads its driving is made of: the features asked for
   * as MyHarmony's add device flow asks, device 0 and the catalogue device's own id, and the row of the version the
   * features name. Each that does not come is left out with why.
   */
  const drivingOf = async (id: number): Promise<{
    readonly features?: readonly Record<string, unknown>[];
    readonly row?: Record<string, unknown>;
    readonly why: readonly string[];
  }> => {

    const why: string[] = [];
    const copied = await readOrWhy(
      'CopyFeaturesFromGlobalDevice',
      {
        deviceId: { IsPersisted: false, Value: 0 },
        globalDeviceVersionId: { IsPersisted: true, Value: id },
      },
      USER_FEATURE_MANAGER,
    );

    if ('why' in copied) return { why: [`its power, inputs, channel entry, states and timing: ${copied.why}`] };

    if (!Array.isArray(copied.result)) {
      return { why: ['its power, inputs, channel entry, states and timing: the service\'s features are no list'] };
    }

    const features = copied.result as Record<string, unknown>[];
    const version = features
      .map((one) => one['GlobalDeviceVersionId'] as ServiceVersion | undefined)
      .find((one) => Number.isInteger(one?.Value) && Number.isInteger(one?.VersionId));

    if (version === undefined) {
      return { features, why: ['its timing: the service\'s features name no version of the device'] };
    }


    const rows = await readOrWhy(
      'GetGlobalDevices',
      { deviceVersionIds: [version] },
      GLOBAL_DEVICE_MANAGER,
    );

    if ('why' in rows) return { features, why: [`its timing: ${rows.why}`] };

    const row = (Array.isArray(rows.result) ? rows.result as Record<string, unknown>[] : [])
      .find((one) => (one['GlobalDeviceVersionId'] as ServiceVersion | undefined)?.Value === version.Value);

    if (row === undefined) {
      return { features, why: ['its timing: the service gave no catalogue row of the version its features name'] };
    }


    return { features, row, why };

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

      const driving = await drivingOf(match.Id!.Value as number);

      return carriedOf(
        one,
        match,
        Array.isArray(commands) ? commands as ServiceCommand[] : [],
        driving,
      );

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
 * archive's record names them, a codeset named after its language, `logitech/<language>`, and its driving, the blocks
 * `serviceDriving` makes of its features and its catalogue row; its commands whose codes our rhythm table rebuilds,
 * each a name and a keycode as the archive's codeset holds them; no protocol definition, since the service serves
 * none; and what was not carried, each command left with why and each part of its driving the replies did not hold.
 */
function carriedOf(
  one: Omit<FoundDevice, 'match'>,
  match: ServiceMatch,
  commands: readonly ServiceCommand[],
  driving: {
    readonly features?: readonly Record<string, unknown>[];
    readonly row?: Record<string, unknown>;
    readonly why: readonly string[];
  },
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

  // What the reads that did not come leave out, and what the replies hold that the archive's record has no place for.
  const { blocks, notCarried: left } = driving.features === undefined
    ? { blocks: {}, notCarried: [] }
    : serviceDriving({
      features: driving.features,
      ...(driving.row === undefined ? {} : { row: driving.row }),
    });

  for (const reason of [...driving.why, ...left]) notCarried.push({ reason });

  const record = {
    manufacturer: one.manufacturer,
    model: one.model,
    deviceType: match.DeviceType,
    globalDeviceId: match.Id!.Value,
    codeset: `${LOGITECH_SOURCE_NAME}/${String(match.GlobalLanguageVersionId!.Value)}`,
    ...blocks,
  };

  return {
    source: LOGITECH_SOURCE_NAME,
    entry: one.entry,
    definition: { record, commands: carried },
    protocols: [],
    ...(notCarried.length === 0 ? {} : { notCarried }),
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
