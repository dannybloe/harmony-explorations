# `@freeharmony-sdk/remote/logitech`

<!-- introduction -->
Logitech's service as a source of devices, beside the archive's and a person's own library, for `findDevices` and
`fetchDevice`. It is optional: it reaches the network and needs the person's own sign in, so an application that never
hands it to a search works the same.
<!-- /introduction -->

<!-- Generated from the source comments by `make api-reference-write`: change the source, not this page, apart from the introduction above. -->

### `LOGITECH_SOURCE_NAME`

```ts
const LOGITECH_SOURCE_NAME = 'logitech'
```

The name the service's results carry as their origin, [`FoundDevice.source`](config.md#founddevice), and its codes on the shelf.

### `LogitechCredentials`

```ts
interface LogitechCredentials {
  readonly email: string;
  readonly password: string;
}
```

A person's sign in to Logitech's service, as the application holds it.

### `LogitechServiceOptions`

```ts
interface LogitechServiceOptions {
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
```

What the service's source is given.

Uses [`LogitechCredentials`](#logitechcredentials).

### `logitechServiceSource`

```ts
function logitechServiceSource(options: LogitechServiceOptions): DeviceSource
```

**Logitech's service as a source**: `find` asks its search for what was typed and ranks each match by the same fit
the archive's results take, `matchOf`, dropping those under the least fit; `fetch` asks for the commands of the
device found and gives it as a document carries it. A result's entry is the device's manufacturer and model, each
with no `/`, and the service's own id for it after a `-`, `Sony/KDL-32W705B-12345`, so a fetch finds that one device
again; the record carries the id as the archive's does, `globalDeviceId`, so a device of the service and the same
device of the archive are told to be one.

A query naming neither a manufacturer nor a model is refused before anything is asked, and so is one naming the
model alone, which the service's search was measured to answer with nothing. A reply that is not the
search's or the commands' fails the source in plain words, naming the status, and never quoting the reply.

Uses [`LogitechServiceOptions`](#logitechserviceoptions), [`DeviceSource`](config.md#devicesource).
