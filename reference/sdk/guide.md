# A guide with examples

Each example on this page is a small program, kept as a file beside the libraries and run as a test whenever they
change, so the code here is the code that ran. Each states what it shows with `assert`: a line that asserts is a
fact about what the call gives, and the program stops on the first one that does not hold. In the code a document
is a `Recipe`, and `recipe` is the toolkit that makes and changes one.

Two things stand in for what an application brings itself. Two saved documents, a Harmony One's and a Harmony
Touch's in `packages/remote/examples/documents/`, stand in for documents an application would open of its own;
`library.ts` beside the examples holds the helpers that open them, shown under
[what the examples start from](#what-the-examples-start-from). And a pretend remote, which answers a sync or a read
exactly as a remote on the cable does, failures included, stands in for a remote, so nothing needs to be attached.
The folder runs as it is once the five packages are installed: each program with `node <file>.ts`, all but
`library.ts` and `read-attached.ts`, which are modules the others import.

Every name used here is in [the API reference](api/README.md), and every shape in [the documents](documents.md).

## A first program

The smallest complete program: a document for a Harmony One, one device added to it, the document checked and built
into the file the remote is sent. It needs one thing it cannot make itself: a device's definition, the commands the
device understands and how each is sent. An application gets that from a source of devices, shown further on; this
program takes it from the saved Harmony Touch document through `library.ts`, so it runs from the examples' folder, or
anywhere with `library.ts` and `documents/` copied beside it.

<!-- example:packages/remote/examples/first.ts -->
```ts
// A first program: a document for a Harmony One, one device added to it, the
// document checked and built into the file the remote is sent. Nothing needs
// to be attached.
import assert from 'node:assert/strict';

// On Node, the config package's Node entry. It carries the main entry whole
// and supplies the fonts the check and the build draw the remote's screens
// with.
import {
  buildFromRecipe,
  localTimestamp,
  recipe,
} from '@freeharmony-sdk/config/node';

// A device's definition, taken from the saved document in `documents/`
// beside these examples. A definition is the device's and not the remote's,
// so a television a Harmony Touch's document carries goes into a Harmony
// One's as it is.
import { carried } from './library.ts';

// 1. A document for one remote, created empty for its model, which is named
// as Logitech names it. In the code a document is a `Recipe`, and `recipe` is
// the toolkit that makes and changes one.
let document = recipe.create({
  name: 'Harmony One',
});

// 2. A device added. The change returns a new document, which is the one
// kept.
const change = recipe.addDevice(document, {
  name: 'Television',
  device: carried('LG TV'),
});

document = change.document;

// 3. The document checked: no problems, so it can be built.
assert.deepEqual(recipe.check(document), []);

// 4. Built into what a Harmony One is sent: one configuration file, stamped
// with the moment it is built at.
const built = buildFromRecipe(document, {
  builtAt: localTimestamp(new Date()),
});

assert.equal(built.kind, 'configuration');

// The bytes are what a sync writes to the remote, later in the guide.
if (built.kind === 'configuration') {

  const size = built.bytes.length;

  console.log(`a configuration for the ${built.model}, ${size} bytes`);
}
```
<!-- /example -->

What just happened: `recipe.create` made an empty document for the model, a `Recipe`, plain data that goes to disk
and back as JSON. `recipe.addDevice` returned a new document holding the television and its definition, so the
document builds with no source of devices at hand. `recipe.check` found no problem, and
`buildFromRecipe` turned the document into the configuration file a Harmony One is sent, which is what a sync writes
to the remote. [How it fits together](overview.md) shows where each of these steps sits; the sections below take
each of them further.

## Installing and importing

Before any of this, an application adds the packages and imports from each the names it needs.

Add the five packages to an application as [the opening page](README.md#licence-version-and-how-to-get-it) says,
then import each by its name. The config package's main entry loads anywhere, a browser and an Electron renderer
included; on Node, import its Node entry, `@freeharmony-sdk/config/node`, which carries the main entry whole and
supplies the fonts a build draws with. A write is a subpath of its own, `@freeharmony-sdk/remote/write`, so that an
application that writes says so in its imports.

<!-- example:packages/remote/examples/imports.ts -->
```ts
// What an application imports: each package by its name, and a write subpath
// only where it writes.
import assert from 'node:assert/strict';

import { MODELS_BY_SKIN } from '@freeharmony-sdk/base';
import {
  buildFromRecipe,
  capabilitiesOf,
  recipe,
} from '@freeharmony-sdk/config';
import { readConfig } from '@freeharmony-sdk/remote';
import { pretendRemote, syncDocument } from '@freeharmony-sdk/remote/write';
import { listHarmony } from '@freeharmony-sdk/usb';

// Every one of them is an ordinary function or value, loaded with nothing
// attached: importing a package opens no remote.
const loaded = [
  buildFromRecipe,
  capabilitiesOf,
  recipe.create,
  readConfig,
  pretendRemote,
  syncDocument,
  listHarmony,
];

for (const one of loaded) {
  assert.equal(typeof one, 'function');
}

// The table of models is plain data, keyed by the number each model reports
// for itself.
assert.equal(MODELS_BY_SKIN[54]?.name, 'One');
```
<!-- /example -->

## What the examples start from

`library.ts` is a module the other examples import, so each can start from something to work on: a saved document
opened again, a device's definition taken from one, a small document with a television, a receiver and an activity
that uses both, and the invented account identifiers a Harmony Touch's build needs. An application starts from a
document of its own instead, created or opened, and takes its devices from a source of devices, as the next sections
show.

<!-- example:packages/remote/examples/library.ts -->
```ts
// What the other examples start from.
//
// `saved` opens a document saved earlier, as an application opens one of its
// own: the two in `documents/` beside this file, a Harmony One's and a Harmony
// Touch's, are copies of the SDK's own test setups. `carried` takes a device's
// definition from one of them, the way a source of devices hands one over.
// `livingRoom` is a small document made with the toolkit: a television, a
// receiver and one activity. `inventedAccount` stands in for the account a
// Harmony Touch's build needs.
import { readFileSync } from 'node:fs';

import {
  recipe,
  type CarriedDevice,
  type Recipe,
  type RecipeModel,
  type TouchAccount,
} from '@freeharmony-sdk/config';

/** The names of the two saved documents in `documents/`. */
export type SavedName =
  | 'one-test'
  | 'touch-test';

/** The devices the Harmony Touch's saved document carries, by name. */
export type CarriedName =
  | 'LG TV'
  | 'Denon AV Receiver'
  | 'Blu-ray'
  | 'Xbox';

/** A document saved earlier: the Harmony One's or the Harmony Touch's. */
export function saved(name: SavedName): Recipe {

  const file = new URL(`documents/${name}.json`, import.meta.url);

  // `open` checks the shape of what it is given, so a file edited by hand or
  // saved by an older application is read or refused, never misread.
  return recipe.open(JSON.parse(readFileSync(file, 'utf8')));

}

/**
 * One device with its definition, as `recipe.addDevice` takes it, from the
 * devices the Harmony Touch's saved document carries.
 */
export function carried(name: CarriedName): CarriedDevice {

  const library = saved('touch-test');
  const device = library.devices.find((one) => one.name === name)!;

  // The definition is what the device understands: its commands and how each
  // is sent. A document carries it, so it builds with no source attached.
  return {
    source: 'library',
    entry: device.device,
    definition: device.definition!,
    protocols: library.protocols ?? [],
  };

}

/** A television, a receiver and an activity that uses both, for any model. */
export function livingRoom(model: RecipeModel): Recipe {

  let document = recipe.create(model);

  // Every change returns a new document; `.document` is the one to keep.
  document = recipe.addDevice(document, {
    name: 'Television',
    device: carried('LG TV'),
  }).document;

  document = recipe.addDevice(document, {
    name: 'Receiver',
    device: carried('Denon AV Receiver'),
  }).document;

  const [television, receiver] = recipe.devices(document);

  // An activity names its devices by id, with the input each is switched to
  // and the roles it plays: the television shows the picture, the receiver
  // sets the volume.
  return recipe.addActivity(document, {
    name: 'Watch TV',
    type: 'WatchTV',
    devices: [
      {
        device: television!.id,
        input: 'HDMI 1',
        roles: ['Display'],
      },
      {
        device: receiver!.id,
        input: 'CBL/SAT',
        roles: ['Volume'],
      },
    ],
  }).document;

}

/**
 * A Harmony Touch's account: the identifiers its documents carry, which its
 * build needs. An application keeps them with its user's own data, never in
 * the document. A sync through a Touch's adoption record takes them from the
 * documents the record holds, so it needs none; a build with no record is
 * handed them. These are invented.
 */
export const inventedAccount: TouchAccount = {
  context: {
    'AccountId-': '1000001',
    CountryCode: 'NL',
    Email: 'someone@example.com',
    HouseholdUserProfileUri: 'https://example.invalid/household',
    InstallerId: null,
    Language: 'en-GB',
    SetupSession: {
      Type: 0,
      SetupType: null,
    },
  },
  tuning: {
    DeviceProfileUri: 'https://example.invalid/favourites',
    ContentProfileKey: 1,
  },
};
```
<!-- /example -->

## A document for a model

A document is the one thing an application holds per remote, so it is the first thing made.

A document is created empty for a model, named as Logitech names it, and is valid as it stands. What the SDK can do
for that model is a question of its own, which `capabilitiesOf` answers before a document is started, asked of the
model's name, of a document, or of the number a remote reports,
[below](#from-the-remote-on-the-cable-to-its-model). Its `builds` says whether a document of the model builds at all,
so an application offers a build only where it is true, rather than finding out from `NotBuiltError`.

<!-- example:packages/remote/examples/create.ts -->
```ts
// A document for one remote: created empty for a model, kept as JSON and
// opened again; and what the SDK can do for a model, asked before a document
// is started.
import assert from 'node:assert/strict';

import {
  buildFromRecipe,
  capabilitiesOf,
  localTimestamp,
  NotBuiltError,
  recipe,
  RecipeError,
} from '@freeharmony-sdk/config';

// The model is named as Logitech names it. A new document holds no device and
// no activity, and is valid as it is.
const one = recipe.create({
  name: 'Harmony One',
});

const touch = recipe.create({
  name: 'Harmony Touch',
});

assert.deepEqual(recipe.devices(one), []);
assert.deepEqual(recipe.check(touch), []);

// The document is plain data. It goes to disk, across a process boundary or
// onto an undo stack as it is, and `open` reads it back, checking its shape
// and giving an id to anything that arrives without one.
const saved = JSON.stringify(one);

assert.deepEqual(recipe.open(JSON.parse(saved)), one);

// A name that is no Harmony is refused, `RecipeError`.
const noHarmony = {
  name: 'Harmony 9000',
};

assert.throws(() => recipe.create(noHarmony), RecipeError);

// How far the SDK serves a model differs per model and per step. A Harmony
// 515's document cannot be started yet: `create` throws `NotBuiltError`, as it
// does for the Harmony Elite and Hub.
const notYet = {
  name: 'Harmony 515',
};

assert.throws(() => recipe.create(notYet), NotBuiltError);

// A Harmony 885's document can be started and changed, and its build is what
// is not built yet. So a model's `create` succeeding does not mean its
// document builds. `NotBuiltError` says what is not built yet.
const later = recipe.create({
  name: 'Harmony 885',
});

let refused: NotBuiltError | undefined;

try {
  buildFromRecipe(later, {
    builtAt: localTimestamp(new Date()),
  });
} catch (error) {
  assert.ok(error instanceof NotBuiltError);
  refused = error;
}

// Its message is a sentence an application may show a person.
assert.match(refused!.message, /is not built yet/);

// So an application asks first, of the document itself or of the model's
// name. `capabilitiesOf` says whether a document of the model builds at all,
// `builds`, which decides whether to offer a build, and it gives the model's
// own properties.
const capabilities = capabilitiesOf(one)!;

assert.equal(capabilities.builds, true);
assert.equal(capabilitiesOf(later)!.builds, false);
assert.equal(capabilities.name, 'Harmony One');
assert.equal(capabilities.properties.maxDevices, 16);
```
<!-- /example -->

## From the remote on the cable to its model

An application usually starts from a remote a person has plugged in, so the model a document is made for comes from
what that remote says about itself.

Every remote reports a number for itself, its skin, which names its model and, for a model also sold in Europe under
a name of its own, which of the two it is. `listAttached`, on `@freeharmony-sdk/remote/adopt`, lists every Harmony on
the cable without opening any of them: for each its model, its skin, its firmware where the remote states it, which
function of the USB package opens it, `openHarmony` or `openFileBasedRemote`, and whether the SDK adopts it and writes
it. The model it gives is `remoteModel`'s answer, which takes a skin, a document or a model's name: what
`capabilitiesOf` says of the model, among it `recipeModel`, the name and skin `recipe.create` takes, and `silhouette`,
the id of the drawing of the remote's face; and `adoption`, whether the SDK adopts the remote and writes it through a
record, and if not why. An application without the remote package asks `capabilitiesOf` on the config package's main
entry the same way, by a skin, a name or a document, and gets the same answer without `adoption`.

Two things are worth knowing. A model sold in Europe has a name of its own: a Harmony One that reports 59 is the
"Harmony One EMEA", and a document for it is created with that name and that skin. A name and a skin of two different
models are refused as `ModelMismatchError`, which names both. And a Harmony 300 reports the number of its US printing
whichever printing it is, so before it is read it is listed with its name, no model and a sentence saying so: adopting
it reads which printing it is, and the skin its record states gives the model.

<!-- example:packages/remote/examples/model.ts -->
```ts
// From what a remote reports to the model a document is made for: a skin, as
// a remote on the cable states it, to its model, a document created for that
// model, and the document back to the same answer. Nothing needs to be
// attached.
import assert from 'node:assert/strict';

import {
  ModelMismatchError,
  recipe,
} from '@freeharmony-sdk/config';
import { remoteModel } from '@freeharmony-sdk/remote/adopt';

// 1. A skin is the number a remote reports for itself. 59 is a Harmony One
// sold in Europe. The answer names the model a document for it is made for,
// as `recipe.create` takes it: Logitech's name for that printing, with "EMEA"
// added, and the skin.
const model = remoteModel(59)!;

assert.equal(model.name, 'Harmony One');
assert.deepEqual(model.recipeModel, {
  name: 'Harmony One EMEA',
  skin: 59,
});

// 2. The same answer says what the SDK does for that remote: a document of it
// builds, the remote is adopted and written through a record, and its face
// has a drawing, by the drawing's id.
assert.equal(model.builds, true);
assert.equal(model.adoption.adopt, true);
assert.equal(model.adoption.write, true);
assert.equal(model.silhouette, 'one');

// 3. A document created for that model, and the document asked again: the
// same answer, so an application holding only the document finds everything
// above from it.
const document = recipe.create(model.recipeModel);

assert.deepEqual(remoteModel(document), model);

// 4. A document created by a model's name alone states no skin; asked about,
// it is answered with the skin its build is chosen by.
const byName = recipe.create({
  name: 'Harmony 350',
});

assert.deepEqual(remoteModel(byName)?.recipeModel, {
  name: 'Harmony 350',
  skin: 104,
});

// 5. A skin of no model the SDK serves is answered nothing.
assert.equal(remoteModel(9999), undefined);

// 6. A name and a skin of two different models are refused as such, naming
// both: skin 59 is the Harmony One EMEA, and the Harmony One is skin 54.
const twoModels = {
  name: 'Harmony One',
  skin: 59,
};

assert.throws(() => recipe.create(twoModels), ModelMismatchError);
```
<!-- /example -->

On the cable the route is the list and then the document. The step is a function of its own, called by the examples'
test with a pretend list in place of the cable:

<!-- example:packages/remote/examples/attached.ts -->
```ts
// The remote on the cable, to a document for it: listed without opening it,
// its model answered from the number it reports, and a document created for
// that model. A module and not a program, since running it would list what is
// attached: the examples' test calls `documentForAttached` with a pretend list
// in place of `listAttached`.
import { recipe, type Recipe } from '@freeharmony-sdk/config';
import {
  listAttached,
  type ListedRemote,
} from '@freeharmony-sdk/remote/adopt';

/** The remote found, and the empty document made for its model. */
export interface Started {
  readonly listed: ListedRemote;
  readonly document: Recipe;
}

/**
 * A document for the one remote on the cable. `listAttached` opens nothing:
 * each remote it lists comes with its model, the number it reports, its
 * firmware, and which function of the USB package opens it.
 */
export async function documentForAttached(
  list: () => Promise<ListedRemote[]> = listAttached,
): Promise<Started> {

  const attached = await list();

  if (attached.length !== 1) {

    const message = `${attached.length} remotes are attached; attach one`;

    throw new Error(message);
  }

  const listed = attached[0]!;

  // A remote whose model is not known yet says why, in a sentence for the
  // person: a Harmony 300 before it is adopted, a remote of another protocol,
  // a number no model has.
  if (listed.model === undefined) {
    throw new Error(listed.message);
  }

  // `opener` names the function that opens the remote, given its path,
  // `found.path`, for a read or an adoption. A document needs neither: its
  // model is the one the listing answered.
  const document = recipe.create(listed.model.recipeModel);

  return { listed, document };

}
```
<!-- /example -->

## Adding a device from the catalogue

A device has to be in the document before an activity or a key can use it.

A device is found by asking every source of devices at once, then fetched, and its definition goes into the document,
so the document builds and stays editable when no source answers any more. A source is any object that can find and
fetch: on Node, `archiveSourceAt` of the config package's Node entry reads Logitech's device archive from a folder
that holds one in its published layout, and `networkArchiveSource` reads the same archive over the network a device
at a time: the application gives its own way to fetch a URL and its own cache, and the source asks for the archive's
indexes and one device's files, each fetched once and kept; on Node, `folderCache` of the Node entry is that cache
as a folder on disk. It reads the newest release the publisher lists unless it is given one, and `archiveReleases`
gives the list. The SDK ships no archive. A person's own library of devices is a source too, `library.shelfSource`
over the entries the application keeps, below; any other place devices are kept is a source an application writes
itself, as this example does.

A person who types a model number and no manufacturer, `55POS9002` or `avr x2700`, is answered by the library and by
the archive read from a folder, which reads every manufacturer's list of models for it, once per source. The archive
over the network holds no list of models across manufacturers, so that search needs every manufacturer's list, some
eight thousand small files and about 14 MB, and it never fetches them behind a search. It is a
download the person asks for: `modelIndex` on the source answers whether the lists of its release are in the cache
and how large they are, and `fetchModelIndex` fetches them into the cache a few at a time, reporting how many of how
many and their bytes as it goes, stopping when its `signal` is aborted and taking up where it stopped when called
again. Until they are all there, the source says in `failed` what is missing and what the download is, while the
other sources' results stand; once they are, it answers a model typed alone as the archive read from a folder does.
A search naming a manufacturer is answered by every source.

Logitech's service is a source too, while it still answers, and only when the person asks for it:
`logitechServiceSource` on `@freeharmony-sdk/remote/logitech` signs in with the person's own Logitech account, which
the application asks them for through the `credentials` it hands in, and keeps nothing of it but the session. Its
results name `logitech` as their source, and a device fetched from it goes into a document and onto the shelf with
every code saying it came from Logitech's service. The service gives each code as a family and a value, with no
definition of the family, so a command whose family the SDK's own table of infrared rhythms does not rebuild is left
out, and `notCarried` on what was fetched names each such command with why. A device fetched from the service
carries its timing, power, inputs, channel entry and states too, read from the device's features and its catalogue
row and written as the archive writes them, so it builds as the archive's copy of the same device does; where the
service does not answer one of those reads, the device is still fetched and `notCarried` says what it lacks, and a
document holding it does not build until its timing is stated. A search by the model alone the service does not
answer, so it needs the manufacturer. The application works the same without it.

<!-- example:packages/remote/examples/add-device.ts -->
```ts
// A device found in a source of devices, fetched, and added to a document with
// its definition.
import assert from 'node:assert/strict';

import {
  fetchDevice,
  findDevices,
  recipe,
  type CarriedDevice,
  type DeviceSource,
  type FoundDevice,
} from '@freeharmony-sdk/config';

import { saved as open } from './library.ts';

// A source is anything that can find a device and fetch its definition. On
// Node, `archiveSourceAt` of `@freeharmony-sdk/config/node` reads the device
// archive from a folder that holds one, and `networkArchiveSource` reads it
// over the network a device at a time, through a fetch and a cache the
// application gives. This one is a small library of devices an application
// kept: the definitions a saved document carries, here the Harmony Touch's
// document beside these examples.
const saved = open('touch-test');

const library: CarriedDevice[] = saved.devices.map((device) => ({
  source: 'library',
  entry: device.device,
  definition: device.definition!,
  protocols: saved.protocols ?? [],
}));

// What a search lists for one of them: its maker and model, read off its
// catalogue entry, `<manufacturer>/<model>`, and how well it matched.
function found(device: CarriedDevice): FoundDevice {

  const [manufacturer = '', model = ''] = device.entry.split('/');

  return {
    source: 'library',
    entry: device.entry,
    manufacturer,
    model,
    match: 1,
  };

}

// A search by maker, ignoring case, and a fetch by catalogue entry.
const source: DeviceSource = {
  name: 'library',
  find: async (query) => {

    const wanted = query.manufacturer?.toLowerCase();
    const all = library.map(found);

    if (wanted === undefined) {
      return all;
    }

    return all.filter((one) => one.manufacturer.toLowerCase() === wanted);
  },
  fetch: async (result) => {
    return library.find((device) => device.entry === result.entry)!;
  },
};

// One search asks every source at once and lists what they found, best first;
// a source that fails is named in `failed` and the others still answer.
const search = await findDevices([source], {
  manufacturer: 'denon',
});

assert.deepEqual(search.failed, []);

const receiver = search.found[0]!;

assert.equal(receiver.manufacturer, 'Denon');

// Fetching brings the definition, which the document then carries, so it
// builds and stays editable when no source answers any more.
const carried = await fetchDevice([source], receiver);

const empty = recipe.create({
  name: 'Harmony One',
});

const change = recipe.addDevice(empty, {
  name: 'Receiver',
  device: carried,
});

const [device] = recipe.devices(change.document);

assert.equal(device!.name, 'Receiver');
assert.equal(device!.manufacturer, 'Denon');

// Its commands, by name, as a key or a screen entry names them.
const commands = recipe.commands(change.document, device!.id);

assert.ok(commands.some((command) => command.name === 'Mute'));
```
<!-- /example -->

## The person's own device library

Beside the catalogue a person keeps a library of their own devices, a shelf of copies. An entry on the shelf is a whole device definition: its record, its
commands and codes, its driving rules, and where each code came from. Adding an entry to a document copies it in, so a
document stays complete on its own and nothing in it is looked up in the library when it is built or synced; the
device notes which entry and which version it was copied from. Changing an entry changes no document, and from the
note an application shows which documents hold a device copied from an earlier version, for the person to take the
newer one or not.

The other direction is there too: any device of any document can be put on the shelf, as a new entry or as a new
version of the entry it came from, whoever made the document. A device is recognised by its content, so the same
device arriving in somebody else's document is offered as one already on the shelf, never refused. A person may keep
several entries of one model on purpose, each with a name of their own, and use two of them in one document: each
keeps its own definition and is built as a device of its own, the second carried under the catalogue device with a
number, `LG/OLED65G26LA#2`, which says nothing about the device. An entry can be duplicated, renamed, and a device in
a document replaced by any entry, with what the new entry cannot serve reported before anything changes.

The keys and screen a person arranged for the device's own map in device mode go on the shelf with it, per model they
were arranged on, and come back as a start when the entry is copied or replaces a device: each key where the document's
model has that key, the screen where it has one, and the model's default for the rest, with what was not taken
reported in `laid` for the person to review. A Harmony One's arrangement carries whole to a Harmony 600, 650, 665 and
700, which have every key of its device mode; their colour keys go nowhere on a Harmony One; and a Harmony Touch has no
SkipBack, SkipForward or arrow keys. A replacement keeps what the setup arranged: where the document states the
device's own keys or its screen, those stay, matched by command name against the new entry, and the entry's are laid
only where the document states none, with what was kept named in `laid.kept`. A device as a copy of an entry laid it
follows a newer version of that same entry, since its keys are the entry's and not the setup's. The arrangement is part of the entry, so changing it makes a new version and a
comparison names it apart from the codes. The note on a document's device is no change to the setup: shelving a device from a setup
already synced, renaming its entry or taking the same content under another note leaves the remote holding the same
document, with nothing to write.
Where each code came from, the archive, Logitech's service, a configuration taken over, learned from hardware or
typed by hand, is kept per code as information and limits nothing. The application keeps the shelf's files; the SDK
defines the entry and the functions over it and reads no file.

The functions are in the namespace `library` of the config package's main entry: `library.putOnShelf` and
`library.copyOnto` for the two directions, `library.compare`, `library.behind` and `library.notOnShelf` for what
differs, `library.duplicate`, `library.rename` and `library.replace`, `library.fromCatalogue` for a device a catalogue
fetched, `library.atSource` and `library.takeFromSource` for a newer one there, and `library.shelfSource` for a search.
To add a device from the shelf to a document, an application uses `library.copyOnto`, which lays the entry's key layout
and notes the entry the device was copied from; `recipe.addDevice` given an entry's device adds the device alone,
without either, so `library.notOnShelf` then reports a layout difference.
[The API reference](api/config-library.md) has each of them.

## Changing a key, a screen and an activity

Changes are how a person's edits reach the document.

Every change returns a new document and a list of what else it touched, so an application can show the effects and
keep the new document or drop it. Things are addressed by id, never by name or position, so a rename changes nothing
else.

What a change answers at once and what it leaves to the check is one rule, and it turns on what the choice is about:

* **Whether the choice makes sense in the document** is answered at once, `ChangeRefused`: a device or a command the
  document does not hold, a name given twice, an activity of a type no activity has, more than the model takes.
* **Whether the remote has the place the choice is for** is answered at once. A place is a part of the remote itself:
  a key and each of its presses, the screen, an activity key, a setting, its language, its favourite channels. Where
  the model has no such place the change is refused as not on this model, `ChangeRefused` with the reason
  `not-on-this-model`. Where the model has the place and the build for it is not written yet, the change throws
  `NotBuiltError`.
* **What the choice says about a device, a command or an activity is written**, whatever the model: how a device is
  switched and timed, how one command is sent, an activity's steps and sequences, what a screen shows. A document is
  one shape for every remote, so a person's choice is kept while the build for their model catches up, and a document
  moved to another model keeps it. Whether the model's build reads the field yet is the check's to list, with the
  code `not-built`.

Not built yet and not on this model are two answers, and an application acts on them differently: what a model cannot
do it never offers on that model, and what is not built yet it may offer later. A `NotBuiltError` and a problem coded
`not-built` both carry the number of the requirement that waits, as `requirement`. An application never writes such a
number down: it looks the one it was given up in `capabilitiesOf(model).requirements`, which has the requirement's
sentence and where it stands on the model. Each function's description in the API reference says which of its parts
are not built yet.

An activity's type is one of Logitech's list, `ACTIVITY_TYPES`, the same for every model, and the screens an activity
may open on are `ACTIVITY_START_SCREENS`; both are on the config package's main entry for an application to offer a
choice from.

How one command is sent has five values a person may tune with `recipe.setDeviceCommand`: how many times a press
sends the code, how long a press holds it, how long a held key waits before it repeats, how fast it then repeats, and
the silence before the code. A hold excludes the wait and the pace, since a command held for a time is sent once and
does not repeat, and a change stating both is refused. Which of the five a model's build takes, and how far each goes,
is `capabilitiesOf(model).properties.commandTuning`: a value that is a member there is one to offer, with its range,
and a change refuses a value outside it, saying the range. Inside the range the code itself decides, a hold shorter
than one press of it cannot be sent, and the check lists that at the command.

<!-- example:packages/remote/examples/change.ts -->
```ts
// A Harmony One's document changed: a key and a screen chosen, an activity
// renamed, a device removed.
import assert from 'node:assert/strict';

import { recipe } from '@freeharmony-sdk/config';

import { livingRoom } from './library.ts';

// Every change takes the document and returns a new one, with what else it
// touched; the one given stays as it was.
let document = livingRoom({
  name: 'Harmony One',
});

const [television, receiver] = recipe.devices(document);
const [watch] = recipe.activities(document);

const activity = {
  activity: watch!.id,
};

// A key is named by Logitech's word for it, the name each model's drawing
// carries. By default Mute follows the receiver, the activity's volume device;
// now it mutes the television. A key's place says whose map it is in.
const muteKey = {
  owner: activity,
  key: 'VolumeMute',
};

const muteTelevision = {
  device: television!.id,
  command: 'Mute',
};

const mute = recipe.setKey(
  document,
  muteKey,
  muteTelevision,
);

assert.deepEqual(mute.effects, []);

document = mute.document;

// The activity's screen, the list whole and in order.
const screen = recipe.setScreen(document, activity, [
  {
    device: television!.id,
    command: 'Netflix',
  },
]);

document = screen.document;

// A rename follows the activity everywhere, since everything refers to it by
// id and never by name.
const renamed = recipe.setActivity(document, watch!.id, {
  name: 'Television',
});

document = renamed.document;

assert.equal(recipe.activities(document)[0]!.name, 'Television');

// What the model does not have is refused by name, and the document stays as
// it was: a Harmony One has no second command on a held key.
const heldInfo = {
  owner: activity,
  key: 'Info',
  press: 'held',
} as const;

const info = {
  device: television!.id,
  command: 'Info',
};

const refused = {
  name: 'ChangeRefused',
  reason: 'not-on-this-model',
};

assert.throws(() => {
  recipe.setKey(
    document,
    heldInfo,
    info,
  );
}, refused);

// Removing a device settles everything that used it and says so. A key that
// sent its commands stays in its map, sending nothing now. The activity is
// kept, and marked as needing attention with every key whose answer changed,
// until the application clears the mark.
const removal = recipe.remove(document, {
  device: receiver!.id,
});

const touched = removal.effects.map((effect) => effect.place.kind);

assert.deepEqual(touched, [
  'activity-device',
  'role',
  'key',
  'key',
  'attention',
]);

const [marked] = recipe.activities(removal.document);

const keys = marked!.attention[0]!.keys!.map((key) => {
  return `${key.key}: ${JSON.stringify(key.now)}`;
});

assert.deepEqual(keys, [
  'VolumeUp: {"nothing":true}',
  'VolumeDown: {"nothing":true}',
]);

document = recipe.clearAttention(removal.document, watch!.id).document;

assert.deepEqual(recipe.activities(document)[0]!.attention, []);
```
<!-- /example -->

## Screens of a person's own

A device with many commands is easier to use organised by kind than paged through.

A subscreen is a screen of entries a person chooses, opened by an entry on a device's or an activity's screen, with a
way back. A document states it the same way on every model, and the model's family says whether its build makes one:
the Harmony One, 600, 650, 665 and 700 do, the check lists it as not built on the Harmony Touch, and the Harmony 300
and 350 have no screen to hold one. The way back names the screen above: on the Harmony 600, 650, 665 and 700 it is
the key under the screen, labelled `<` and that screen's name, "< Denon", and on the Harmony One the left key below the
screen, labelled `<` and the name with no space between them, "<Denon", for the room on that key's line. The toolkit
adds, renames, reorders and removes subscreens and moves an entry from one to another, and refuses a subscreen with no
way back.

On the Harmony 600, 650, 665 and 700 each subscreen is drawn in a colour of its own, so a person sees at once that
they left the device's or the activity's screen. With nothing stated it is a shade of the screen it opens from, a
step in brightness alone: the Denon's red gives a darker red for Inputs and darker still for a subscreen inside
Inputs. A subscreen may state its own colour, `colour: '#2e7d32'` given to `addSubscreen` or `setSubscreen`, and
`setSubscreen(document, owner, name, { colour: null })` gives the choice back to the family. The check lists a colour
too light for the white text on it, and on the Harmony One, whose screens all draw one black fill, a colour stated as
not built.

<!-- example:packages/remote/examples/subscreens.ts -->
```ts
// A receiver's many commands organised by kind on a Harmony 650: a first
// screen with Mute and two entries, Inputs and Sound, each opening a screen of
// the person's own with a way back.
import assert from 'node:assert/strict';

import { recipe } from '@freeharmony-sdk/config';

import { livingRoom } from './library.ts';

let document = livingRoom({
  name: 'Harmony 650',
});

const [, receiver] = recipe.devices(document);

const owner = {
  device: receiver!.id,
};

const command = (name: string) => ({
  device: receiver!.id,
  command: name,
});

// A subscreen's entry goes on a screen the person stated, so the receiver's
// first screen is stated first: Mute alone.
document = recipe.setScreen(document, owner, [command('Mute')]).document;

// Each subscreen is added with its entries, and the entry opening it goes last
// on the screen: Inputs, then Sound.
document = recipe.addSubscreen(document, owner, {
  name: 'Inputs',
  screen: [command('InputCbl/Sat'), command('InputGame1'), command('InputTuner')],
}).document;

document = recipe.addSubscreen(document, owner, {
  name: 'Sound',
  screen: [command('ModeMovie'), command('ModeMusic'), command('ModeStereo')],
}).document;

const labels = recipe.screen(document, owner).items.map((item) => {
  if ('subscreen' in item) return `opens ${item.subscreen}`;

  return 'command' in item ? item.command : item.label;
});

assert.deepEqual(labels, ['Mute', 'opens Inputs', 'opens Sound']);

// A command moves from one subscreen to another by where it is and where it
// goes, counted from 0 on each list.
const tuner = {
  subscreen: 'Inputs',
  item: 2,
};

const firstOfSound = {
  subscreen: 'Sound',
  item: 0,
};

document = recipe.moveEntry(
  document,
  owner,
  tuner,
  firstOfSound,
).document;

// The Harmony 650's build makes each subscreen, so the check says nothing
// about them.
const subscreens = recipe.check(document).filter((problem) => {
  return problem.place.kind === 'subscreen' || problem.message.includes('subscreen');
});

assert.deepEqual(subscreens, []);

// A Harmony Touch's build makes none, and the check says so before anything
// is built.
const touch = livingRoom({
  name: 'Harmony Touch',
});

const [, touchReceiver] = recipe.devices(touch);

const touchOwner = {
  device: touchReceiver!.id,
};

let organised = recipe.setScreen(touch, touchOwner, [
  {
    device: touchReceiver!.id,
    command: 'Mute',
  },
]).document;

organised = recipe.addSubscreen(organised, touchOwner, {
  name: 'Inputs',
}).document;

const notBuilt = recipe.check(organised).filter((problem) => {
  return problem.message.includes('subscreen');
});

assert.ok(notBuilt.length > 0);
```
<!-- /example -->

## What every key does

An editor shows what each key will do, so a person sees the result of a change at once.

Before anything is built, a document answers what each key will do: every key of the model, every press it has, what
each press sends and whether that is the default or the person's choice. This is where the Harmony One and the
Harmony Touch differ most: the One has one command per key, the Touch a second one on a held key and gestures on its
screen.

A Harmony 300 or 350 answers the same questions for a device's keys, read off a build of the document, since there a
device's keys take commands of other devices: the Input of the device on the TV key and the volume of the receiver. Its
power key and a favourite key holding a channel answer in words rather than with a command, an activity has no keys of
its own, and the four device keys a device is put on are listed by `capabilitiesOf` and taken in order by
`recipe.addDevice`.

<!-- example:packages/remote/examples/keys.ts -->
```ts
// What every key does, asked of a document before anything is built: on a
// Harmony One and on a Harmony Touch.
import assert from 'node:assert/strict';

import { recipe } from '@freeharmony-sdk/config';

import { saved } from './library.ts';

// The keys of a document's model, in its own order: where each is, which
// presses it has, and whose map binds it, an activity's, a device's own, both,
// or the remote itself.
const one = saved('one-test');
const touch = saved('touch-test');
const onOne = recipe.keyNames(one).find((key) => key.key === 'Info')!;
const onTouch = recipe.keyNames(touch).find((key) => key.key === 'Info')!;

// The Harmony One has one command per key, the Harmony Touch a second one
// when the key is held.
assert.deepEqual(onOne.presses, ['short']);
assert.deepEqual(onTouch.presses, ['short', 'held']);

// Keys only the remote binds, such as Off, are listed with why a person
// cannot choose what they do. The Harmony Touch's gestures are keys too, an
// activity's only.
const touchKeys = recipe.keyNames(touch);
const off = touchKeys.find((key) => key.key === 'Off')!;
const swipeUp = touchKeys.find((key) => key.key === 'SwipeUp')!;

assert.equal(off.boundBy, 'remote');
assert.equal(swipeUp.surface, 'gesture');

// Every key an activity's map binds, bound or not, with what each press does
// and whether that is the default.
const [watch] = recipe.activities(touch);

const television = recipe
  .devices(touch)
  .find((device) => device.name === 'LG TV')!;

const activity = {
  activity: watch!.id,
};

const keys = recipe.keys(touch, activity);
const channelUp = keys.find((key) => key.key === 'ChannelUp')!;
const [short, held] = channelUp.presses;

const channelUpOnTelevision = {
  device: television.id,
  command: 'ChannelUp',
};

const nothing = {
  nothing: true,
};

assert.deepEqual(short!.action, channelUpOnTelevision);
assert.equal(short!.isDefault, true);
assert.deepEqual(held!.action, nothing);

// A press that sends a command says how it is sent: the device's settings,
// each the catalogue's or the person's.
if ('sending' in short!) {
  assert.equal(short.sending.settings.interKeyDelay.isDefault, true);
}

// The same question for one key. A person's choice is marked as theirs,
// `isDefault: false`.
const heldChannelUp = {
  owner: activity,
  key: 'ChannelUp',
  press: 'held',
} as const;

const guide = {
  device: television.id,
  command: 'Guide',
};

const changed = recipe.setKey(
  touch,
  heldChannelUp,
  guide,
);

const answer = recipe.key(changed.document, heldChannelUp);

const presses = answer.presses.map((press) => {
  return [press.press, press.action, press.isDefault];
});

assert.deepEqual(presses, [['held', guide, false]]);

// And for a screen: its items in order, each a command or a sequence.
const screen = recipe.screen(touch, activity);

const items = screen.items.map((item) => {
  return 'command' in item ? item.command : item.label;
});

assert.deepEqual(items, ['Home', 'SmartMenu', 'Sleep', 'Netflix']);
```
<!-- /example -->

## Checking a document

The check is what an application shows a person while they edit, so a problem is fixed before a build or a sync
meets it.

The check lists every problem at once, each with a code and the place it concerns, so an application can show it
beside the field. An error stops a build and a sync; a note stops nothing. A problem about one command of a device is
placed at that command. What the model cannot do at all is coded `not-on-this-model`, and what its build does not do
yet is coded `not-built` and carries the number of the requirement that waits, which the model's capabilities list
with its sentence.

<!-- example:packages/remote/examples/check.ts -->
```ts
// A document checked before it is built: every problem as a list, each at the
// place it concerns.
import assert from 'node:assert/strict';

// On Node the config package's Node entry supplies the fonts a check judges
// names with; in a browser or a renderer, `supplyResources` hands them over.
import { capabilitiesOf, recipe } from '@freeharmony-sdk/config/node';

import { livingRoom } from './library.ts';

let document = livingRoom({
  name: 'Harmony One',
});

const [television] = recipe.devices(document);

// An activity with no device yet is not wrong, only unfinished: a note, which
// stops nothing. A build and a sync leave it out until it has a device.
const later = recipe.addActivity(document, {
  name: 'Later',
  type: 'Custom',
  devices: [],
});

document = later.document;

// What a change says about a device is written whether or not the model's
// build reads that field yet. A Harmony One's build does not read a device's
// delay between devices after a held command, so the check says so as an
// error, coded `not-built`,
// and a build refuses until it is given back.
const timed = recipe.setDevice(document, television!.id, {
  timing: {
    holdInterDeviceDelay: 300,
  },
});

document = timed.document;
const problems = recipe.check(document);

const found = problems.map((problem) => {
  return [problem.severity, problem.code, problem.place.kind];
});

assert.deepEqual(found, [
  ['note', 'unfinished', 'activity'],
  ['error', 'not-built', 'device'],
]);

// `message` is a sentence for a person; `code` and `place` are what an
// application acts on.
for (const problem of problems) {
  assert.ok(problem.message.length > 0);
}

// Not built yet is a code of its own, apart from `not-on-this-model`, which
// is what the remote cannot do at all, so an application says "not yet" and
// not "never". Whether the model builds at all is asked of the document
// itself, by the model it states.
const [, waiting] = problems;
const capabilities = capabilitiesOf(document)!;

assert.equal(waiting!.code, 'not-built');
assert.equal(capabilities.builds, true);

// Given back to the catalogue's value, the error is gone; the note stays
// until the activity has a device.
const untimed = recipe.setDevice(document, television!.id, {
  timing: 'default',
});

document = untimed.document;
const left = recipe.check(document).map((problem) => problem.severity);

assert.deepEqual(left, ['note']);
```
<!-- /example -->

## Building

A sync builds the document itself; an application builds on its own where it wants what the remote is sent without
sending it, to compare it or to keep it.

A build turns a document into what the remote is sent: one configuration file for a Harmony One, documents for a
Harmony Touch. When it cannot, it answers in one of three classes: the document is refused, `ComposeError`; what the
document asks for is not built yet for its model, `NotBuiltError`; or a source the caller must give is missing,
`RecipeError`.

<!-- example:packages/remote/examples/build.ts -->
```ts
// A document built into what a remote is sent, and the three kinds of answer a
// build gives instead.
import assert from 'node:assert/strict';

// The Node entry, since a build draws the remote's screens and so needs the
// fonts it supplies.
import {
  buildFromRecipe,
  builtDigest,
  ComposeError,
  localTimestamp,
  NotBuiltError,
  recipe,
  RecipeError,
} from '@freeharmony-sdk/config/node';

import { inventedAccount, livingRoom, saved } from './library.ts';

// Every stamp a configuration carries is taken from the moment it is built at,
// so the same document built at the same moment gives the same bytes. A build
// that goes to a remote passes the current moment, since a Harmony One sets
// its clock from the stamp when it starts cold; this one keeps that moment to
// build twice from it.
const builtAt = localTimestamp(new Date());

// A Harmony One is sent one configuration file. `builtDigest` fingerprints
// what was built, so two builds can be compared without keeping both.
const one = livingRoom({
  name: 'Harmony One',
});

const configuration = buildFromRecipe(one, { builtAt });
const again = buildFromRecipe(one, { builtAt });

assert.equal(configuration.kind, 'configuration');
assert.match(builtDigest(configuration), /^[0-9a-f]{64}$/);
assert.equal(builtDigest(again), builtDigest(configuration));

// A Harmony Touch is sent documents. They carry its account's identifiers,
// which its build is given beside the document.
const touch = saved('touch-test');

const documents = buildFromRecipe(touch, {
  builtAt,
  account: inventedAccount,
});

assert.equal(documents.kind, 'documents');

if (documents.kind === 'documents') {
  assert.ok('ActivityList' in documents.documents);
}

// Both kinds say which activities they left out and why: switched off, or
// using no device. None here.
assert.deepEqual(documents.leftOut, []);

// Instead of a result, a build answers in one of three classes, which an
// application tells apart.

// 1. A source the caller must give is missing, `RecipeError`: here the
// Touch's account.
assert.throws(() => buildFromRecipe(touch, { builtAt }), RecipeError);

// 2. What the document asks for is not built yet for its model,
// `NotBuiltError`, naming what it waits on: here a device's delay between
// devices after a held command, which a Harmony One's build does not write yet.
const [television] = recipe.devices(one);

const timed = recipe.setDevice(one, television!.id, {
  timing: {
    holdInterDeviceDelay: 300,
  },
});

assert.throws(() => {
  buildFromRecipe(timed.document, { builtAt });
}, NotBuiltError);

// 3. The build refuses the document, `ComposeError`: here a screen timeout of
// no seconds, which the toolkit's own change refuses but a document written
// elsewhere can hold. The check lists the same problem without building.
const written = recipe.open({
  ...touch,
  settings: {
    ...touch.settings,
    ScreenTimeout: 0,
  },
});

const codes = recipe.check(written).map((problem) => problem.code);

assert.deepEqual(codes, ['invalid']);

assert.throws(() => {
  buildFromRecipe(written, {
    builtAt,
    account: inventedAccount,
  });
}, ComposeError);
```
<!-- /example -->

## Syncing to the pretend remote

A sync is how a document reaches a remote, and the pretend remote lets every screen of it be built and tried with
nothing attached.

A sync checks the document, builds it, writes it with the model's own write path and reports as it goes. It reports
twice: events for a screen, and the lines of a journal that is required, the record of what was sent to the remote.
Keep the journal where it outlives the process, such as a file: if the process is cut off part way through a write,
the journal is the only account of what reached the remote.

From the check on, every refusal and every failure is an outcome and not an exception: a document the check or the
build refuses, a remote that is not the document's model, a refusal by the write path or its checks, a stop, and a
failure of the remote or the cable, each saying what it left the remote as.

Whether a sync is there for a document's model at all is asked beforehand: `syncIsBuilt`, given the document's
model, is true where a write path takes the model and its document builds, so an application offers a sync only
there.

<!-- example:packages/remote/examples/sync.ts -->
```ts
// A document synced to a pretend Harmony One and a pretend Harmony Touch,
// following what the sync reports.
import assert from 'node:assert/strict';
import { appendFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  localTimestamp,
  NotBuiltError,
  recipe,
} from '@freeharmony-sdk/config/node';
import {
  pretendRemote,
  SYNC_STATES,
  syncDocument,
  syncIsBuilt,
  type SyncEvent,
} from '@freeharmony-sdk/remote/write';

import { inventedAccount, livingRoom, saved } from './library.ts';

// The phases each kind of sync reports, in order. A configuration written
// into a remote's memory is backed up first, then read back and the remote
// restarted; a Harmony Touch hands up the changes made on its own screens
// first, and commits what it is sent by itself.
const configurationPhases = [
  'identify',
  'check',
  'build',
  'backup',
  'write',
  'verify',
  'restart',
];

const documentPhases = [
  'identify',
  'check',
  'build',
  'hand-over',
  'write',
];

// A pretend remote answers a sync as a remote on the cable does, its events,
// outcomes and failures included, with nothing attached; it holds what was
// synced to it for as long as the object lives.
const harmonyOne = {
  name: 'Harmony One',
};

const one = pretendRemote({
  model: harmonyOne,
});

const document = livingRoom(harmonyOne);

// The journal is required: every line the write path reports, which is the
// record of what was sent to the remote. It is kept where it outlives the
// process, here a file in a folder of its own, so that a sync that is cut off
// part way still leaves its account behind. The events are for a person
// watching and are not that record.
const folder = mkdtempSync(join(tmpdir(), 'sync-journal-'));
const journalFile = join(folder, 'journal.txt');

function journal(line: string): void {
  appendFileSync(journalFile, `${line}\n`);
}

// A configuration is stamped with the moment it is built at, and a Harmony One
// sets its clock from that stamp when it starts cold, so a sync passes the
// current moment. The same moment is kept for a sync run again, since a remote
// that holds part of a build recognises its own blocks only against the same
// bytes.
const builtAt = localTimestamp(new Date());
const events: SyncEvent[] = [];

const outcome = await syncDocument({
  document,
  remote: one,
  sources: { builtAt },
  commit: true,
  onEvent: (event) => events.push(event),
  journal,
});

assert.deepEqual(outcome, {
  result: 'written',
  remote: 'new-configuration',
});

// The phases it went through, and what it asked of a person on the way.
const phases = events.flatMap((event) => {
  return event.kind === 'phase' ? [event.phase] : [];
});

const attention = events.flatMap((event) => {
  return event.kind === 'attention' ? [event.attention] : [];
});

assert.deepEqual(phases, configurationPhases);
assert.deepEqual(attention, ['do-not-unplug', 'restarting', 'safe-to-unplug']);

// The write reports how far it is, so a screen can show a bar.
const progress = events.flatMap((event) => {
  return event.kind === 'progress' && event.phase === 'write' ? [event] : [];
});

const last = progress.at(-1)!;

assert.equal(last.done, last.total);

// The outcome is also the last event, and the journal holds the account.
assert.deepEqual(events.at(-1), {
  kind: 'outcome',
  outcome,
});

assert.ok(readFileSync(journalFile, 'utf8').length > 0);

// What every sync below has in common: the moment, the commit and the journal,
// and no one watching its events.
const common = {
  sources: { builtAt },
  commit: true,
  onEvent: () => {},
  journal,
};

// The same document built at the same moment again: the same bytes, so the
// remote already holds it.
const again = await syncDocument({
  ...common,
  document,
  remote: one,
});

assert.equal(again.result, 'nothing-to-write');

// A failure is an outcome, not an exception, and leaves the remote in a state
// of a closed list, which says what is true of it, whether it may be
// unplugged and what puts it right: data to act on, beside a sentence to
// show.
const failing = pretendRemote({
  model: harmonyOne,
  failIn: 'write',
});

const failed = await syncDocument({
  ...common,
  document,
  remote: failing,
});

assert.equal(failed.result, 'failed');
assert.equal(failed.phase, 'write');
assert.equal(failed.state, 'write-unfinished');
assert.equal(SYNC_STATES[failed.state!].unplug, false);

// So is a refusal. A Harmony 885's document can be started, and its build is
// not built yet: the sync gets as far as the build and ends `refused`, with
// the remote as it was.
const harmony885 = {
  name: 'Harmony 885',
};

const later = await syncDocument({
  ...common,
  document: recipe.create(harmony885),
  remote: pretendRemote({
    model: harmony885,
  }),
});

assert.deepEqual([later.result, later.remote], ['refused', 'as-before']);

// A sync rejects in two cases only, both before anything is opened. One is a
// document of a model whose sync is not built, with `NotBuiltError`, such as a
// Harmony 785's: every model but the Harmony One, 600, 650, 665, 700, 885, 300
// and 350 and the Harmony Touch. The other is a pretend remote `pretendRemote`
// did not make, with a `TypeError`.
const harmony785 = {
  name: 'Harmony 785',
};

const notBuilt = syncDocument({
  ...common,
  document: recipe.create(harmony785),
  remote: pretendRemote({
    model: harmony785,
  }),
});

await assert.rejects(notBuilt, NotBuiltError);

// So an application asks before it offers a sync. `syncIsBuilt`, given the
// document's model, is false in both cases above and true where a sync is
// there.
assert.equal(syncIsBuilt(harmony885), false);
assert.equal(syncIsBuilt(harmony785), false);
assert.equal(syncIsBuilt(document.model), true);

// A Harmony 300 or 350 keeps its configuration as a file. Its sync goes
// through the same phases as a configuration written into memory, and the
// file is written whole every time, so the same document synced again is
// written again rather than ending with nothing to write. The document is a
// new one with no device: on these two every device needs a device key, which
// the living room's devices above do not state.
const harmony350 = {
  name: 'Harmony 350',
};

const file = pretendRemote({
  model: harmony350,
});

const fileDocument = recipe.create(harmony350);
const filePhases: string[] = [];

for (let time = 0; time < 2; time += 1) {

  filePhases.length = 0;

  const put = await syncDocument({
    ...common,
    document: fileDocument,
    remote: file,
    onEvent: (event) => {
      if (event.kind === 'phase') {
        filePhases.push(event.phase);
      }
    },
  });

  assert.equal(put.result, 'written');
  assert.deepEqual(filePhases, configurationPhases);

}

// A Harmony Touch asks for its documents and is answered: no backup, no read
// back and no restart, and a hand over of the changes made on its own screens
// first. Its build needs the account's identifiers, which an application
// holds already.
const touch = pretendRemote({
  model: {
    name: 'Harmony Touch',
  },
});

const touchPhases: string[] = [];

const synced = await syncDocument({
  document: saved('touch-test'),
  remote: touch,
  sources: {
    builtAt,
    account: inventedAccount,
  },
  commit: true,
  onEvent: (event) => {
    if (event.kind === 'phase') {
      touchPhases.push(event.phase);
    }
  },
  journal,
});

assert.equal(synced.result, 'written');
assert.deepEqual(touchPhases, documentPhases);
```
<!-- /example -->

### A delay the remote saved for itself

On the Harmony 600, 650, 665 and 700, holding Help opens a menu on the remote that changes a device's delays, and the
remote keeps the value in a small store of its own that a write does not touch. The configuration reads that store at
every start, so a delay saved on the remote wins over the document's, and it erases every value no device of the
configuration reads back. The same menu is opened from All Off: when a person's answers to Help showed that a device's
power or input needed sending again three or five times, All Off, pressed while an activity runs, offers "Fix it now"
for that device and opens its delay in the menu. A build leaves the offer out with `fixOffer` false. "Set to default"
in the menu saves the device's defaults rather than clearing anything, so those then win as any saved value does.

So a sync reads the store before it writes anything and reports, on its outcome, every saved delay that differs from
the document: by the document's device, kept where the new configuration reads it back and swept where it does not,
and in a sentence for a person. A document with no device and no activity builds a configuration with no restore,
which erases nothing, so a saved delay is left there, still saved and read by nothing, and the next setup whose device
is saved under its key uses it again. `recipe.takeSavedDelays` takes them into the document in one call. After a takeover,
hand the sync the identifiers the remote's earlier setup gave its devices, `formerIdentifiers` from the finished
takeover, so a value saved under one is named by the document's device before the remote sweeps it.

<!-- example:packages/remote/examples/saved-delays.ts -->
```ts
// A Harmony 650 whose owner changed a delay on the remote itself, with Help
// held: the sync reads it before it writes, reports it, and the toolkit takes
// it into the document.
import assert from 'node:assert/strict';

import { recipe, type Recipe } from '@freeharmony-sdk/config/node';
import { pretendRemote, syncDocument } from '@freeharmony-sdk/remote/write';

import { livingRoom } from './library.ts';

const model = { name: 'Harmony 650' };
const document = livingRoom(model);

// What the remote saved for itself: 9.9 seconds after switching on, for the
// document's first device, whose key is its number, 1; and a pause under a
// key no device of this document has, left by an earlier setup.
const remote = pretendRemote({
  model,
  savedDelays: [
    {
      key: 1,
      delay: 'power on',
      tenths: 99,
    },
    {
      key: 7,
      delay: 'inter device',
      tenths: 5,
    },
  ],
});

/** A committed sync of `setup` to the remote. */
async function sync(setup: Recipe) {

  return syncDocument({
    document: setup,
    remote,
    sources: { builtAt: '2026-11-29T10:00:00' },
    commit: true,
    onEvent: () => {},
    journal: () => {},
  });

}

const first = await sync(document);
assert.equal(first.result, 'written');

// The report: the television's delay, which the remote keeps using over the
// document's, and the pause no device reads, which the remote erases at its
// next start. A sentence for a person says the same.
const report = first.savedDelays;
assert.ok(report !== undefined && 'found' in report);

const [kept, swept] = report.found;
assert.equal(kept?.device?.name, 'Television');
assert.equal(kept?.fate, 'kept');
assert.equal(kept?.savedMs, 9900);
assert.equal(swept?.device, undefined);
assert.equal(swept?.fate, 'swept');
assert.match(report.message ?? '', /the remote erases at its next start/);

// Taken into the document, the television's own delay is the one the remote
// saved, and the next sync has nothing to report.
const taken = recipe.takeSavedDelays(document, report.found).document;
assert.equal(taken.devices[0]?.timing?.powerOnDelay, 9900);

const second = await sync(taken);
assert.deepEqual(second.savedDelays, { found: [] });
```
<!-- /example -->

## Reading a remote

Reading is how an application finds out what a remote holds before it changes anything.

A read takes a remote's configuration whole and checks it before it hands anything back. On the cable,
`listHarmony` finds a remote without opening it, `openHarmony` opens it to read, and a `HarmonyRemote` over the
transport it gives is what `readConfig` reads through, with the profile `profileFor` gives for the remote's product
id. That step is a function of its own, called here with a pretend remote in place of the cable:

<!-- example:packages/remote/examples/read-attached.ts -->
```ts
// Reading the remote on the cable: found without opening it, opened to read,
// read whole and let go. A module and not a program, since running it would
// claim a remote: `read.ts` and the examples' test call `readRemote` with a
// pretend remote in place of `openAttached`.
import {
  profileFor,
  readConfig,
  type ConfigRead,
  type ConfigReader,
  type ReadProgress,
  type RemoteProfile,
} from '@freeharmony-sdk/remote';
import { HarmonyRemote, listHarmony, openHarmony } from '@freeharmony-sdk/usb';

/**
 * What a read needs of a remote: something to read through, the profile of
 * its model, and a way to let go.
 */
export interface Opened {
  readonly reader: ConfigReader;
  readonly profile: RemoteProfile;
  readonly close: () => Promise<void>;
}

/**
 * The one Harmony on the cable, opened to read. `listHarmony` only asks what
 * is attached; `openHarmony` claims the remote, and the transport it gives
 * passes reads alone. `HarmonyRemote` speaks the remote's commands over that
 * transport, and is what `readConfig` reads through; it is told the model's
 * address rule by the profile.
 */
export async function openAttached(): Promise<Opened> {

  const attached = await listHarmony();

  if (attached.length !== 1) {

    const message = `${attached.length} remotes are attached; attach one, `
      + 'or open the one wanted by its path';

    throw new Error(message);
  }

  const profile = profileFor(attached[0]!.productId);

  const transport = await openHarmony({
    productId: profile.productId,
  });

  const remote = new HarmonyRemote(transport, {
    architecture: profile.architecture,
  });

  return {
    reader: remote,
    profile,
    close: () => remote.close(),
  };

}

/**
 * Read a remote's configuration whole, reporting progress, and let go of the
 * remote whatever happens.
 */
export async function readRemote(
  open: () => Promise<Opened> = openAttached,
  onProgress?: (progress: ReadProgress) => void,
): Promise<ConfigRead> {

  const {
    reader,
    profile,
    close,
  } = await open();

  // Progress is passed on only when it was asked for, so a read with no
  // watcher reports to no one.
  const options = onProgress === undefined ? {} : { onProgress };

  try {
    return await readConfig(
      reader,
      profile,
      options,
    );
  } finally {
    await close();
  }

}
```
<!-- /example -->

For an application the one call to read what a remote holds is `readHeld`, which chooses the read by how the model
keeps its configuration and gives the whole container for the Harmony One, 600, 650, 665, 700, 300 and 350; the steps above
are what it does, shown one at a time. What the configuration holds is then read with the config package. The pretend remote is on the write subpath,
`@freeharmony-sdk/remote/write`, so an application that only reads still imports that subpath to try its reading
screens with nothing attached. A Harmony Touch keeps documents rather than a configuration, which no read gives
back: they are read back into its adoption record by `adoptTouch`, which is a write, and `readHeld` given that record,
`{ record }`, answers with the six documents, `HeldDocuments`, a Touch on the cable first held to the record's unit by
a read of its identity file. A sync through that record takes the account's identifiers its build needs from the
documents the record holds. Those documents are taken over into a document as a configuration is, through the same
two calls: `beginTakeover` given `{ kind: 'documents', model, documents }`, `TakeoverDocuments`, lists each device by
the maker and model the documents name, for a person to choose or keep on the codes the documents hold, and
`finishTakeover` makes the document and says what it left, the favourites and the pictures always among it.

A Harmony One's own settings come back with a takeover of its configuration: `Takeover.settings` holds them by the
names a document gives them, and `finishTakeover` states each where it differs from what a build of the document
makes with nothing stated, so the setup taken over builds again to the same settings. A value the document's build
does not write yet, such as the Remote Assistant at start that Logitech's compiles keep, is left out and reported as
`setting-not-stated`, with the setting's name.

<!-- example:packages/remote/examples/read.ts -->
```ts
// A remote's configuration read, with progress, and what it holds read out of
// it.
import assert from 'node:assert/strict';

import { activities, devices, parse } from '@freeharmony-sdk/config';
import { type ReadProgress } from '@freeharmony-sdk/remote';

// The pretend remote lives on the write subpath, beside the sync it also
// answers, so even a read only application imports that subpath to try its
// reading screens with nothing attached.
import { pretendReader, pretendRemote } from '@freeharmony-sdk/remote/write';

import { livingRoom } from './library.ts';
import { readRemote, type Opened } from './read-attached.ts';

// On the cable, `readRemote()` opens the one attached remote with
// `openAttached` in `read-attached.ts`. Here a pretend Harmony One stands in,
// holding a configuration built from a document: `pretendReader` gives what
// `openAttached` gives, something to read through and the profile of the
// remote's model.
const harmonyOne = {
  name: 'Harmony One',
};

const remote = pretendRemote({
  model: harmonyOne,
  holds: livingRoom(harmonyOne),
});

async function pretend(): Promise<Opened> {
  return {
    ...pretendReader(remote),
    close: async () => {},
  };
}

// The read takes what the configuration states its own length to be, and
// checks its end marker and its checksum before it hands anything back.
const seen: ReadProgress[] = [];
const read = await readRemote(pretend, (progress) => seen.push(progress));

assert.equal(seen.at(-1)!.done, read.bytes.length);
assert.equal(read.retries, 0);

// What the configuration holds, read by the config package: the devices and
// the activities as the remote has them.
const container = parse(read.bytes);
const deviceNames = devices(container).map((device) => device.name);
const activityNames = activities(container).map((activity) => activity.name);

assert.deepEqual(deviceNames, ['Television', 'Receiver']);
assert.deepEqual(activityNames, ['Watch TV']);
```
<!-- /example -->

### What a running Harmony One holds of its settings

A Harmony One's document states how the remote starts, among its settings: `screenSounds`, whether its screen's
sounds are on, `screenSensitivity`, the touch panel's level from 1 for Very Low to 5 for Very High or 0 to leave the
panel as it is, and `TwelveHourClock`, false for a clock of twenty four hours along the top of the screen and in Date
and Time, as Logitech's European remotes have it. `recipe.settings` lists each with what it takes, its default, and
a label and a unit an interface can show, and `recipe.setSetting` changes one.

A Harmony One keeps what a person changes on its Options screen in its working memory until the next start, and
nothing of it in flash: whether its screen's sounds are on, the touch panel's level and whether the Remote Assistant
greets it at its next start. `readOneLiveSettings` reads them off a running One, one byte of its data memory each, and
reads nothing else. It takes the configuration the remote holds, which says where the Assistant's switch is kept, and
answers the panel's level as a document's `screenSensitivity` counts it, so the two can be compared. A remote that is
not a Harmony One, or a One on a firmware build other than 3.4, is refused with `LiveSettingsRefusal` before any of its
memory is read. The pretend Harmony One answers the read as the remote holds it right after it started.

<!-- example:packages/remote/examples/live-settings.ts -->
```ts
// What a running Harmony One holds of the settings a person changes on the
// remote itself, read off its data memory, beside what its configuration
// starts it with.
import assert from 'node:assert/strict';

import { parse, recipe } from '@freeharmony-sdk/config';
import { readConfig, readOneLiveSettings } from '@freeharmony-sdk/remote';
import { pretendReader, pretendRemote } from '@freeharmony-sdk/remote/write';

import { livingRoom } from './library.ts';

// A Harmony One whose document starts it with its screen's sounds off and its
// touch panel at Very Low, the first of Options' five levels.
const harmonyOne = {
  name: 'Harmony One',
};

let document = livingRoom(harmonyOne);
document = recipe.setSetting(document, 'screenSounds', false).document;
document = recipe.setSetting(document, 'screenSensitivity', 1).document;

// The pretend remote answers a read of its data memory as a Harmony One
// holds it right after it started on what it holds.
const remote = pretendRemote({
  model: harmonyOne,
  holds: document,
});
const { reader, profile } = pretendReader(remote);

// The read of the settings takes the configuration the remote holds, which
// says where the Remote Assistant's switch is kept.
const read = await readConfig(reader, profile);
const live = await readOneLiveSettings(reader, parse(read.bytes));

assert.equal(live.firmware, '3.4');
assert.equal(live.screenSounds, false);
assert.equal(live.screenSensitivity, 1);

// A build of a document holds no Remote Assistant, so there is no switch to
// read.
assert.equal(live.startupAssistant, undefined);

// The clock, as the seven numbers the remote keeps: the second, the minute,
// the hour, the day from 0, the weekday, the month from 0 and the year less
// 2000.
assert.equal(live.clock.length, 7);
```
<!-- /example -->

## Writing to a remote

What stands between a sync and a user's own remote, and what that means for an application.

A sync to a remote on the cable runs the same code as the pretend one, and every write in it passes the checks of
the USB package, which a caller cannot skip. Two things keep an application read only until it is deliberately
made otherwise:

* **The switches.** A write is refused unless the process was started with them in its environment: a write into a
  remote's flash needs `HARMONY_ENABLE_WRITES=1` and `HARMONY_FIRST_WRITE=1`, a file put on a Harmony 300 or 350
  `HARMONY_ENABLE_WRITES=1` and `HARMONY_FILE_WRITE=1`, a Harmony Touch's sync
  `HARMONY_ENABLE_WRITES=1` and `HARMONY_TOUCH_REQUESTS=1`. Without them a sync ends as refused with the remote as it
  was, and says that the switches did not let it change the remote.
* **The list of remotes.** Which remotes may be written is the libraries' own list, each by the label of its record.
  A label outside the list is refused before anything is opened; the remote on the cable is then opened to read and
  its own identity compared with the record, and a remote that does not match is refused before anything is written.
  The list holds the remotes the SDK's writes are proven on, and an application never adds to it. A user's own remote
  is written through its adoption record or with no record at all, below, and neither is on that list.

**A user's own remote is written through its adoption record.** Before the first sync the application adopts the
remote: `adoptRemote`, on its own subpath `@freeharmony-sdk/remote/adopt`, reads, with reads alone, which model it
is, which unit it is by its identity block, and the whole region a configuration may be written into, twice, and
refuses unless the two reads and the identity read after each are identical. Whole, so a later configuration of any
length the remote takes is written without adopting the remote again. What it gives is plain data the application
stores as JSON with its user's other data, the bytes as base64 beside a SHA-256 of each; the SDK stores nothing.
`readAdoptionRecord` reads a stored one back and refuses one that was damaged. The subpath is off the main entry,
since adopting needs the transport's identity read and a hash the main entry's read does without.

A sync is then handed the record in place of a label, `keeper: { kind: 'adopted', record, keep }`, and on top of
every check above it refuses unless:

* **the remote on the cable is the record's unit**, by the same comparison the libraries' list is held to;
* **the remote still holds what the record says**: the backup, or what the last sync through the record wrote,
  established before anything is erased. By default, `checks: 'fast'`, a sync reads the few bytes that say which
  configuration the remote holds, its header, its stamp, its checksum and the record of ours inside it, and compares
  them with the record, and of each block it erases it also compares the bytes past the configuration, which no
  checksum covers. A remote changed since, by Logitech's software or by another application, differs there, and **the
  sync takes no backup of its own**: by default, `whenTheRemoteDiffers: 'stop'`, it ends `differs` before anything is
  erased, with the remote as it was, so the application can offer the person a backup first, which is adopting the
  remote again, and decide; asked to write it all the same, `whenTheRemoteDiffers: 'write'`, it reads the blocks the
  write lands in as the remote holds them, writes, and puts back what lies past the new configuration in those blocks
  as the remote held it, and the record it returns keeps the adoption's backup and states what it wrote. A record
  that states too little to compare that way, or a write through it that is not yet whole, is compared block by
  block. Once it writes, a fast sync
  reads back each block it wrote and compares it, and stops at the first that does not read back as written, before
  the next is erased; it does not read the whole configuration back again after the last, so its `verify` phase reads
  nothing, and on a model, firmware build and flash part whose erases were measured staying inside their block it
  reads no block around an erase. `checks: 'full'` compares every block of the configuration the record holds and every block the
  write erases, refuses a remote changed since, reads around every erase and reads the whole configuration back;
* **its model is one the SDK writes through a record**: the Harmony One, 600, 650, 665 and 700 into flash, the Harmony
  300 and 350 as a file, below, and the Harmony Touch by an answered sync, below;
* **its firmware build is one whose write end was read**, checked against the record before the remote is opened
  and against the remote before anything is sent, with a refusal that says which builds are read.

**Every sync through a record ends with the record to keep from then on**, `outcome.record`, which states what the
remote was left holding; the application replaces the one it stored with it, whatever the outcome. A sync whose
write stopped part way returns the same record, and **only the same document with the same `builtAt` finishes it**:
that build is the bytes the stopped write was sending, so the blocks it left part written are recognised as its own.
So the application keeps the `builtAt` of a sync beside the record until a sync through it ends written or with
nothing to write; with `checks: 'full'` a rerun at another moment is refused, with the remote as the stopped write
left it, wherever the stopped write had already sent bytes the two moments differ in, and with the default fast checks
it ends `differs`, unless it is asked to write it all the same.

**A record is large, and grows once.** It holds the whole of what was read, so its size is that of the remote's memory
and not of the setup it holds. Measured on the SDK's own test setups, each adopted from a pretend remote holding it, a
freshly adopted record comes to about 5 MB of JSON for a Harmony One and about 2.5 MB for a Harmony 600, 650, 665 or
700, the same for every setup; after the first sync through it, about twice that, since it then states what the remote
holds beside the backup. A Harmony 350's record holds its configuration file, 0.17 MB for its test setup, and a
Harmony Touch's the six documents, 0.35 MB. So an application keeps a record as a file of its own rather than inside a
settings store that is read whole at every start.

**Whether a remote still holds what its record says** is asked on its own, with reads alone:
`holdsWhatItsRecordSays`, on `@freeharmony-sdk/remote/adopt`, given the remote as a sync is given it and the record,
answers `holds`, `differs`, `not-the-unit` or `unfinished`, each with a sentence a screen can show. It reads what that
model's sync reads to decide the same: into flash the few bytes the fast sync compares, of a Harmony 300 or 350 its
configuration file whole, and of a Harmony Touch the tags it reports for its activity, device and protocol lists and
its context and the account it is provisioned on, which needs the Touch's two switches as its sync does. So an
application can tell before a sync whether a backup is worth making, and a pretend remote answers it too.

**A sync through a record is tried with nothing attached** by handing it a pretend remote in place of the remote on the
cable, `remote: { kind: 'adopted-pretend', pretend, keeper }`, the keeper the one its way takes: `adopted`,
`adopted-file` or `adopted-document`. The record comes from adopting the pretend remote the way a remote on the cable is
adopted: `adoptRemote` given `pretendReader(pretend)`, `adoptFileBasedRemote(pretendFileReader(pretend))` for a Harmony
300 or 350, and `adoptTouch(pretend)` for a Harmony Touch, which needs no switch since nothing is sent anywhere. The
sync then makes the record's checks against what the pretend remote holds: it refuses another unit, another model and a
keeper of another way with the remote as it was, ends `differs` where the remote holds something else than the record
says, hands the keeper what it keeps, never calls the keeper's `open` or `folder`, and ends with the record to keep from
then on; a write that stops part way returns the record with the build's moment, as on the cable, and the same
document synced through it again finishes it. The pretend remote remembers what it was given, so once another document
is synced to it, `holdsWhatItsRecordSays` answers `differs` against the record from before.

**An application asks before it offers any of this**: `adoptionAnswer`, given the skin a remote enumerates with,
says whether the SDK adopts it and writes it, and if not why, in a word for the code and a sentence for the person:
its model is not built, its sync is not built, its firmware build is not read, or its identity tells no unit apart.
`listAttached` gives that answer for each remote it lists, [above](#from-the-remote-on-the-cable-to-its-model).

<!-- example:packages/remote/examples/adopt-attached.ts -->
```ts
// Adopting the remote on the cable: asked first whether it can be adopted and
// written, then read whole twice into a record the application keeps as JSON,
// and that record handed to a sync. A module and not a program, since running
// it would claim a remote: the examples' test calls `adoptAttached` with a
// pretend remote in place of `openToAdopt`.
import {
  profileFor,
  type RemoteProfile,
} from '@freeharmony-sdk/remote';
import {
  adoptRemote,
  readAdoptionRecord,
  type AdoptionReader,
  type AdoptionRecord,
} from '@freeharmony-sdk/remote/adopt';
import {
  adoptionAnswer,
  type AttachedRemote,
} from '@freeharmony-sdk/remote/write';
import {
  HarmonyRemote,
  listHarmony,
  openHarmony,
  skinId,
  type FoundRemote,
} from '@freeharmony-sdk/usb';

/**
 * What an adoption needs of a remote: something to read through that also
 * reads the remote's identity block, the profile of its model, and a way to
 * let go.
 */
export interface OpenedToAdopt {
  readonly reader: AdoptionReader;
  readonly profile: RemoteProfile;
  readonly close: () => Promise<void>;
}

/**
 * The one Harmony on the cable, asked about before it is opened. The skin it
 * enumerates with names its model, and `adoptionAnswer` says whether the
 * libraries adopt and write that model, and if not, why, in a sentence for
 * the person whose remote it is.
 */
export async function findToAdopt(): Promise<FoundRemote> {

  const attached = await listHarmony();

  if (attached.length !== 1) {

    const message = `${attached.length} remotes are attached; attach one, `
      + 'or open the one wanted by its path';

    throw new Error(message);
  }

  const found = attached[0]!;

  // A remote whose enumeration states no release names no skin, and the
  // answer for no skin is that its model is not one the libraries adopt.
  const skin = found.release === undefined ? undefined : skinId(found.release);
  const answer = adoptionAnswer({ skin });

  if (!answer.adopt || !answer.write) {
    throw new Error(answer.message);
  }

  // A Harmony Touch is adopted and written too, and by a sync rather than by
  // the reads this example makes: `examples/adopt-touch.ts`.
  if (answer.model === 'Harmony Touch') {
    throw new Error('a Harmony Touch is adopted by a sync, adoptTouch');
  }

  return found;

}

/**
 * The remote found, opened to read. `HarmonyRemote` reads its configuration
 * and its identity block through a transport that passes reads alone.
 */
export async function openToAdopt(): Promise<OpenedToAdopt> {

  const found = await findToAdopt();
  const profile = profileFor(found.productId);

  const transport = await openHarmony({
    productId: profile.productId,
  });

  const remote = new HarmonyRemote(transport, {
    architecture: profile.architecture,
  });

  return {
    reader: remote,
    profile,
    close: () => remote.close(),
  };

}

/**
 * Adopt a remote: its model, which unit it is, and everything its
 * configuration region holds, read twice and refused unless the two reads are
 * identical. The record is plain data, its bytes as base64 with a SHA-256
 * each, so `JSON.stringify` stores it and `readAdoptionRecord` reads it back.
 */
export async function adoptAttached(
  open: () => Promise<OpenedToAdopt> = openToAdopt,
): Promise<string> {

  const {
    reader,
    profile,
    close,
  } = await open();

  try {
    const record = await adoptRemote(reader, profile);
    return JSON.stringify(record);
  } finally {
    await close();
  }

}

/**
 * The remote to hand a sync: the one found, with the record the application
 * kept for it. A sync through it ends with the record to keep from then on,
 * `outcome.record`, which the application stores in place of this one.
 */
export function adoptedRemote(
  found: FoundRemote,
  stored: string,
  keepConfiguration: (configuration: Uint8Array) => void,
): AttachedRemote {

  // Read back through the checks a sync makes itself, so a stored record that
  // was damaged is found here, before a sync is offered.
  const record: AdoptionRecord = readAdoptionRecord(JSON.parse(stored));

  return {
    kind: 'attached',
    found,
    keeper: {
      kind: 'adopted',
      record,
      keep: keepConfiguration,
    },
  };

}
```
<!-- /example -->

**A Harmony Touch is adopted by a sync that changes nothing, and then each document is read back.** No read hands
its documents back over the cable, so there is nothing to read twice: `adoptTouch`, on `@freeharmony-sdk/remote/write`
since it is a write, runs the sync a Touch is given when nothing is to change. Whatever was changed on the remote's
own screens it hands up, and is given back unchanged under a tag of ours; every document it then asks for is answered
as unchanged, against the tag it holds it under. Then each document that sync did not have in hand is read back on
the same session: a request that names its address with the tag the remote holds, after which the remote hands the
document over as it stores it and the request is cleared. That gives the document its own tag again and reloads the
remote's engine, so it is a write too. It needs the Touch's switches, `HARMONY_ENABLE_WRITES=1` and
`HARMONY_TOUCH_REQUESTS=1`, refuses a remote that is not a Touch, a build whose requests nobody has read and a serial
that tells no unit apart before anything acts, and gives a record of the same shape as any other: the unit is the
Touch's serial, as a digest, and the backup is of kind `documents`, each of the six configuration documents by its
address, the tag the remote holds it under and its body, so any of them can be put back. **What it does not hold**:
the remote's favourites documents and its pictures, which no request hands back with a tag known to ask by.

**A read back that does not finish** still gives the record, since the sync has run and the record is what says what
the remote holds; `unread` names the documents it holds no body of, and `reason` says why. Where a read stopped
after its request was taken, that request stays queued on the remote, across a restart too, and the record says so,
`readBackQueued`: a sync through it is refused, since the remote would hand the queued request up as a change made on
it, and the adoption is taken up with `adoptTouch({ open, folder, takeUp: record })`, which runs no sync, reads that
document back and every other the record holds no body of, and returns the record completed.

A sync is handed that record as `keeper: { kind: 'adopted-document', record, folder, keep }`, and on top of the
checks of any sync of a Touch it refuses unless the Touch on the cable is the record's unit, by its serial, before
anything acts, and **still holds what the record says**, judged in two ways: anything the remote hands up is a
change made on it since, so the sync stops after the hand over, before the sync itself, with nothing delivered; and
each document the remote asks for has to carry the tag the record has for it, so a remote synced by Logitech's
software since is answered as unchanged for the rest of that sync and nothing of the set reaches it. Both end
`differs` with the remote as it was. Asked to write it all the same, `whenTheRemoteDiffers: 'write'`, neither is
judged and the set is delivered, a change handed up then answered with the set's copy where the set holds that
document; no backup is taken. The record the sync returns states the documents delivered, with their bodies and
tags, and the next sync goes through it.

**A Harmony 300 or 350 keeps its configuration as a file**, and a sync puts the whole file on it. Neither model is
found by `listHarmony` or opened by `openHarmony`, which refuse the family; `listFileBasedRemotes` finds one and
`openFileBasedRemote` opens it, through a transport that opens a file for reading and nothing else. On the
libraries' list a sync is handed `keeper: { kind: 'file', unit, permittedUnit, backup, keep }`: the unit's label and
record, its identity, and the copy of the configuration file it holds now. A user's own is adopted by
`adoptFileBasedRemote`, on `@freeharmony-sdk/remote/adopt`, which reads its identity file, its identity and its
configuration file twice, and is synced through as `keeper: { kind: 'adopted-file', record, keep }`. Opening the
file for writing erases it before the remote answers, so **everything is checked before that open**: the unit, the
firmware build, and that the remote holds the backup, the record's configuration, this configuration already or no
configuration at all; anything else is refused with nothing written, and through a record ends `differs`, unless the
sync is asked to write it all the same, `whenTheRemoteDiffers: 'write'`, when the file is written with no copy kept. The file is written whole every time, so a
sync that stopped part way is finished by any later sync, at any moment, and a sync never ends with nothing to write.

<!-- example:packages/remote/examples/adopt-touch.ts -->
```ts
// Adopting a Harmony Touch: no read hands its documents back, so it is
// adopted by a sync that changes nothing and then each document is read back
// by a put on the request rail, and the record that gives is what a later
// sync goes through. A module and not a program, since running it
// would act on a remote: the examples' test calls both functions without the
// switches and with no remote, and the adoption is refused before it opens one.
import {
  readAdoptionRecord,
  type AdoptionRecord,
} from '@freeharmony-sdk/remote/adopt';
import {
  adoptTouch,
  type AttachedRemote,
  type TouchSet,
} from '@freeharmony-sdk/remote/write';
import {
  openFileBasedRemote,
  type FoundRemote,
  type Transport,
} from '@freeharmony-sdk/usb';

/** The Touch's product id, which the file protocol opens it by. */
const TOUCH = 0xc12b;

/** The Touch on the cable, opened through the file protocol's guard. */
function openTheTouch(): Promise<Transport> {
  return openFileBasedRemote({ productId: TOUCH });
}

/**
 * Adopt the Touch on the cable. **This is a write**: the remote hands up what
 * was changed on its own screens and is given it back unchanged, every other
 * document is answered as unchanged and then read back, which gives it its own
 * tag again and reloads its engine, so it needs the Touch's switches,
 * `HARMONY_ENABLE_WRITES=1` and `HARMONY_TOUCH_REQUESTS=1`, and refuses
 * without them before anything is opened. `folder` is new or empty: the sync
 * keeps every request and answer in it.
 */
export async function adoptTheTouch(
  folder: string,
  open: () => Promise<Transport> = openTheTouch,
): Promise<string> {

  const adopted = await adoptTouch({ open, folder });

  if (adopted.record === undefined) {

    const ending = `the adoption sync ended ${adopted.outcome?.ending}, `
      + (adopted.outcome?.reason ?? 'no reason given');

    throw new Error(adopted.reason ?? ending);
  }

  const record = adopted.record;

  // A record whose read back did not finish is kept all the same, since it
  // says what the remote holds; `unread` names the documents it holds no body
  // of, and where a put is still queued the record says so, and the adoption
  // is taken up with `takeUp` before any sync through it.
  if (adopted.unread !== undefined) {
    console.warn(`not backed up: ${adopted.unread.join(', ')}: ${adopted.reason}`);
  }

  // Plain data, as any record: the documents by address and tag with the
  // body of each, and a SHA-256 over them.
  return JSON.stringify(record);

}

/**
 * The Touch to hand a sync: the one found, with the record the application
 * kept for it. The sync refuses another Touch, by its serial, and a Touch that
 * no longer holds what the record says, by the tags it reports and by
 * anything it hands up, with nothing delivered.
 */
export function adoptedTouch(
  found: FoundRemote,
  stored: string,
  folder: () => string,
  keepSet: (set: TouchSet) => void,
): AttachedRemote {

  // Read back through the checks a sync makes itself, so a stored record that
  // was damaged is found here, before a sync is offered.
  const record: AdoptionRecord = readAdoptionRecord(JSON.parse(stored));

  return {
    kind: 'attached',
    found,
    keeper: {
      kind: 'adopted-document',
      record,
      folder,
      keep: keepSet,
    },
  };

}
```
<!-- /example -->

**A remote that was never adopted is written too.** A document is made for a model and not for one remote, so a sync
writes it to any remote of that model with no record at all: `keeper: { kind: 'unrecorded', keep }`. In place of a
record the sync checks the remote itself, before anything is sent: the model it reports by its skin must be the
document's, on the Harmony One, 600, 650, 665 and 700, its firmware build must be one whose write end was read, which a
dry run checks as well, it must not be in safe mode, and its identity block must tell a unit apart. Which unit it is, is
not asked. Then it writes as Logitech's software writes a remote newly attached to an account: nothing is read to
compare, every block of the new configuration is erased and written, with the bytes past it in its last block put back
as they were, and each block is read back. Asked with `record: true`, it reads the whole region a configuration may be
written into first and writes only the blocks that differ, and once the new configuration is whole the outcome carries an adoption record of what the remote then holds,
`outcome.record`, through which the next sync can go; without it no record is handed back. That record is not an
adoption's backup: what the remote held before the write is not in it. A Harmony 300, 350 or Touch with no record is
refused before anything is opened, as not built yet: the file write compares with a copy the keeper holds, and the
Touch's answered sync with its record's unit.

**What is still not possible.** A Harmony 885 is not adopted, since no configuration of it is built from a document yet, and no other model
is written at all. A remote on a firmware build nobody has read is adopted and not written, and `adoptionAnswer`
says so; a Harmony Touch on such a build is not adopted either, since adopting one is a sync. A sync through a
record has been run on a Harmony One, a Harmony 600, a Harmony 650, a Harmony 665, a Harmony 700, a Harmony 300, a
Harmony 350 and a Harmony Touch. Installing, repairing and resetting firmware do not reach a user's own remote yet: they
run only on the units the libraries list, [firmware, repair and reset](#firmware-repair-and-reset).

**The two printings of a model are one remote.** A document of either printing of a Harmony One, 600, 650 or 700, the
model sold in Europe under the same name with "EMEA" added, checks, builds and syncs for a remote of either: the
configuration is the same but for the model number it states, which is the number the remote reports, or its record
where the sync goes through one; a build with no remote in sight, `buildFromRecipe` without `skin` among its sources,
states the document's own. No remote reporting the European One's or the European 700's number has been read, so a
configuration stating either is not known to run on one. The US printing of the Harmony 300 is not built:
`capabilitiesOf` gives no answer for its number, `syncIsBuilt` answers false, and `adoptionAnswer` answers a remote
reporting its number adopted and not written. Every Harmony 300 reports that number until it is read, so a European one is told apart
once its record is taken, and is written.

The functions that write are on subpaths of their own, `@freeharmony-sdk/remote/write` and
`@freeharmony-sdk/usb/write`, and never on a main entry, so an application that only reads imports none of them. The
one exception is the class `HarmonyRemote` on the USB package's main entry, which also carries the members the write
path uses: they refuse unless the process was started with the switches, and an application never calls them
directly.

## Learning a code

How a command of a device gets a code learned off the device's own remote, for a device the catalogue does not have or
whose code from the catalogue it does not answer to.

A Harmony learns a code by listening. Told to, it watches its receiver while the person points the device's own remote
at it and presses the key, and it records what the remote's lamp did: how fast it flickered and how long each flash and
each gap lasted. `learnCode`, on `@freeharmony-sdk/remote/write` beside `syncDocument`, asks for the key twice and keeps
the code once two presses agree. It reports as it goes, as a sync does: events for a screen, which say what to press
and what was heard, and the lines of a journal that is required. It resolves with how the learn ended and, where two
presses agreed, the capture. `recipe.codeOfCapture` makes the capture a code a document holds, and
`recipe.setDeviceCommand` gives the code to a command of a device: a command the device has, whose code it replaces,
or a name the device has no command of, which adds one.

A pretend remote learns too, with nothing attached and no switch: it hears what it was made to hear, `heard` among
`pretendRemote`'s options, or a code of its own, so every screen of a learn can be built and tried.

<!-- example:packages/remote/examples/learn.ts -->
```ts
// A code learned off a device's own remote and given to a command of a device
// in a document: the learn on a pretend Harmony One, the capture made into a
// code, and a check that comes back clean.
import assert from 'node:assert/strict';
import { appendFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { recipe } from '@freeharmony-sdk/config/node';
import {
  learnCode,
  pretendRemote,
} from '@freeharmony-sdk/remote/write';
import type { AgreedLearnEvent } from '@freeharmony-sdk/usb/write';

import { livingRoom } from './library.ts';

const harmonyOne = {
  name: 'Harmony One',
};

let document = livingRoom(harmonyOne);

const [television] = recipe.devices(document);

// A pretend remote hears what it is told it hears, here one press of an
// original remote's key: a lamp blinking at 38 kHz, its durations the
// microseconds of light and dark in turn, ending on light. Told nothing, it
// hears a code of its own. A remote on the cable is handed to `learnCode` the
// same way, as `{ kind: 'attached', found, unit, permittedUnit }`.
const remote = pretendRemote({
  model: harmonyOne,
  heard: {
    carrierHz: 38000,
    durations: [9000, 4500, 560, 560, 560, 1690, 560, 1690, 560],
  },
});

// What the person is told to do, and told after each press. A learn asks for
// the key twice and keeps the code once two presses agree.
const said: string[] = [];

function tell(event: AgreedLearnEvent): void {
  if (event.kind === 'press' || event.kind === 'compared') {
    said.push(event.message);
  }
}

// The journal is required, as for a sync: every line of the learn, kept where
// it outlives the process.
const folder = mkdtempSync(join(tmpdir(), 'learn-journal-'));
const journal = join(folder, 'learn.log');

const learned = await learnCode({
  remote,
  commit: true,
  journal: (line) => appendFileSync(journal, `${line}\n`),
  onEvent: tell,
});

assert.equal(learned.outcome.result, 'agreed');

assert.deepEqual(said, [
  'Press 1 of 2.',
  'Press 1 heard.',
  'Press 2 of 2.',
  'Press 2 agrees with press 1.',
]);

// The capture becomes a code a document holds, and the code goes to a command
// of a device: here the television's power toggle, whose code from the
// catalogue the television did not answer to. A name the device has no
// command of adds a command to it.
const code = recipe.codeOfCapture(learned.capture!);

const change = recipe.setDeviceCommand(
  document,
  television!.id,
  'PowerToggle',
  { code },
);

document = change.document;

const toggle = recipe
  .commands(document, television!.id)
  .find((command) => command.name === 'PowerToggle');

assert.equal(toggle?.learned, true);

// Nothing to put right before a build: the check comes back empty.
assert.deepEqual(recipe.check(document), []);
```
<!-- /example -->

A remote on the cable is handed to `learnCode` as `{ kind: 'attached', found, unit, permittedUnit }`: the remote
`listHarmony` or `listFileBasedRemotes` found, and the unit it is, by the name of its record on the libraries' list and
the identity that record holds. How it is opened, and how the learn talks to it, follows from its model, so an
application does not choose either. Every session goes through the same checks as any learn of the libraries, which a
caller cannot skip.

**What is still not possible.** A learn on a remote on the cable runs only on the remotes of that list, the ones the
SDK's learn is proven on, a Harmony One, 600, 650, 665, 700, 300, 350 and Touch, and only in a process started with
`HARMONY_ENABLE_WRITES=1` and `HARMONY_LEARN=1`; without them it ends `refused` before any session starts, with the
check's own sentence in the journal. A user's own remote is not built yet: learning on one waits for a decision of its
own, as writing to one did for the adoption record.

## Firmware, repair and reset

What an application can do with the program a remote runs, its firmware, as opposed to the configuration a sync
writes: save it as a file, put the supported version on, have a stuck remote put its own copy back, start the remote
over, and know which program runs and whether a newer one exists.

**Installing, repairing and resetting firmware reach only the units the libraries list, and a person's own remote is
not built yet.** Saving the firmware, the firmware state and the supported firmware's fetch work on any remote of the models
below; the steps that change a remote's firmware refuse every unit outside the libraries' list before anything is
opened. A reset with neither a firmware step nor the saved delays step is a sync of a document, and reaches a person's
own remote through its adoption record as any sync does.

**What a model offers is asked first**: `capabilitiesOf(model).properties.firmwareSteps` answers five steps, always in
this order, `save`, `install`, `repair`, `reset` and `state`, each with the function that does it and the entry it is
on, whether it is offered, why where it is not, and for the four that are requirements the requirement and its status.
On a Harmony One, 600, 650, 665 and 700 all five are offered; on a Harmony 300 and 350 the firmware is saved as a file
and the rest waits; on a Harmony Touch the state alone. `properties.repairMode` describes the model's repair mode,
Logitech's safe mode: the keys a person holds while the batteries go in to start it, whether a restart leaves it, and
whether the remote keeps a copy of its firmware there to put back.

**Saving the firmware as a file.** `readFirmware`, given an opened `HarmonyRemote`, reads the application out of the
remote and keeps it only where its own checksum verifies, `SavedFirmware`; `readFileFamilyFirmware` does the same for a
Harmony 300 or 350 over the file protocol, and refuses one in safe mode; such a remote is found with `listAttached`, on
`@freeharmony-sdk/remote/adopt`, and opened with the opener it names, `openFileBasedRemote({ path: found.path })`. `packFirmware` keeps the image as a firmware
file, a zip of the image and a description of it, whose name carries the model, the version and the start of the
image's fingerprint, `firmwareFileName`; `unpackFirmware` reads one back. Only the image is trusted: the description is
reported and never acted on.

**The supported firmware.** One version per model is supported, `SUPPORTED_FIRMWARE`, known by its image's fingerprint
and never by its version string, since two builds can state the same version; `supportedFirmwareOf` gives a model's and
`isSupportedFirmware` judges an image. Each supported file is kept on archive.org, not on Logitech's servers,
and `fetchSupportedFirmware` fetches it on the application's say alone: **off by default**, it looks only
in the application's cache unless given `download`, asks twice before it gives up, and keeps a file, from the cache or
the download, only where its image's fingerprint is the list's. Nothing of the person or the remote is sent.
`adoptionAnswer` says the same of a remote it is asked about: `supportedFirmware`, whether the remote runs it,
`runsSupportedFirmware`, and on a firmware build nobody has read whether installing the supported one first would make
the remote written, `installFirst`.

**Installing.** `installFirmware`, on `@freeharmony-sdk/remote/write`, takes a firmware file of the supported version,
stages its image in the remote and has the remote's safe mode install it, then opens the remote again through `open`
once it is back and reads the firmware out of it, `installed` only where that is the image byte for byte. It is a dry
run unless given `commit`; its journal, `line`, is required; and a commit that stages needs `keepBackup`, which is
handed the staging region, read twice and identical, and awaited before anything is erased. **An install is never the
whole job**: firmware goes on only with a configuration written after it, the person's own document or an empty one,
and that write is the caller's, which `resetRemote` puts in order. **A Harmony 600, and a Harmony 650 on its 0.2 or
0.4, install from safe mode**, which a person enters by holding Play or OK while the batteries go in; a Harmony 665,
700 and One install from their application as well. It refuses a unit outside `FIRMWARE_INSTALL_UNITS`, the units a
firmware install has run on, before anything is opened.

**Repairing a stuck remote.** `repairRemote` goes through the remote's adoption record: it reads the copy the remote
keeps, has safe mode put it back, keeps the configuration where the copy is the version the record says the remote ran,
and writes the person's document after it otherwise. `readStoredFirmware` reads that copy first, read only, so an
application knows which version a repair would put back, or that there is none: **a Harmony 650 and 665 as they come
keep no copy**, and have one only once an install has staged one, so a reset with a firmware file is their way back.

**Resetting.** `resetRemote` puts three steps in order: the firmware where one is given, then every delay the remote
saved for itself cleared, `clearSavedDelays`, on the Harmony 600, 650, 665 and 700, whose saved delays [the sync
section](#a-delay-the-remote-saved-for-itself) describes, then a configuration, the model's empty document or the
person's own. The delays are cleared first since the remote reads its store only when it starts, and the
configuration write ends with a restart; **where the remote already holds the configuration nothing restarts it**,
and the result's `message` asks the person to take the batteries out and put them back. **Keep
`RemoteReset.document` until the reset ends**: a reset that stops part way is run again with the same document, since
an empty document made again takes a new identifier, built into the configuration, and builds other bytes. A reset never leaves firmware on without trying the configuration after it, and where the remote does not come
back from its install it stops there, saying the remote needs a configuration before it is used.

**Knowing the firmware state.** `firmwareState`, on `@freeharmony-sdk/usb`, reads a version block: the mode the remote
is in, whether it runs its application, and its version against the newest Logitech names for its skin,
`firmwareAgainstNewest`. `firmwareStateOfProduct` reads the same off the product string a Harmony 300 or 350 states on
the bus, without opening it, and `firmwareStateOfIdentity` off a Harmony Touch's identity file. **In safe mode the
comparison is unknown**: a remote there reports its safe mode image's version, 2.3 on a Harmony 700 whose application is
2.8, which says nothing of the application.

**A stop and the steps for a screen**, as a sync offers them. `stop` is honoured only before the first command that
changes the remote, and a reset never stops between a firmware and the configuration after it; an install stopped ends
with `FirmwareInstallStopped`, a repair or a reset with the outcome `stopped as asked`. `onStep` is told where it is,
`reading`, `reading-backup`, `keeping-backup`, `erasing`, `writing`, `reading-back`, `restarting`, `waiting` and
`reading-result` for an install, the four that move bytes with `done` of `total`, and a repair's and a reset's own steps
around them; it is never able to stop anything, and what it throws is dropped.

<!-- example:packages/remote/examples/firmware.ts -->
```ts
// What an application offers for a remote's firmware, asked before anything
// is opened: the steps the model offers, the firmware state off the bus, the
// supported firmware and where it is fetched from, and a reset of a pretend
// remote. The steps that change a remote's firmware run only on the units the
// libraries list.
import assert from 'node:assert/strict';
import { appendFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { firmwareAgainstNewest } from '@freeharmony-sdk/base';
import { capabilitiesOf, recipe } from '@freeharmony-sdk/config/node';
import {
  fetchSupportedFirmware,
  FirmwareFetchError,
  supportedFirmwareOf,
  type FirmwareCache,
} from '@freeharmony-sdk/remote';
import {
  adoptionAnswer,
  FirmwareInstallRefusal,
  installFirmware,
  pretendRemote,
  resetRemote,
  type RemoteResetStep,
} from '@freeharmony-sdk/remote/write';
import {
  firmwareStateOfIdentity,
  firmwareStateOfProduct,
} from '@freeharmony-sdk/usb';

// Five steps for every model that states them, always in this order, each
// with the function that does it and the entry it is on, or why it is not
// offered. On a Harmony 650 all five are offered.
const harmony650 = {
  name: 'Harmony 650',
};

const harmony300 = {
  name: 'Harmony 300',
};

const steps = capabilitiesOf(harmony650)!.properties.firmwareSteps!;

assert.deepEqual(
  steps.map((step) => step.step),
  ['save', 'install', 'repair', 'reset', 'state'],
);

assert.ok(steps.every((step) => step.offered));

const install = steps.find((step) => step.step === 'install')!;

assert.deepEqual(install.function, {
  name: 'installFirmware',
  entry: '@freeharmony-sdk/remote/write',
});

// A step not offered says why. A Harmony 300's firmware is saved as a file,
// and its install is not built.
const forThe300 = capabilitiesOf(harmony300)!.properties.firmwareSteps!;
const notYet = forThe300.find((step) => step.step === 'install')!;

assert.equal(notYet.offered, false);
assert.ok(notYet.why !== undefined && notYet.why.length > 0);

// The repair mode, Logitech's safe mode, and the keys a person holds while
// the batteries go in to start it: on a Harmony 600 and 650 that is also
// where an install starts.
const repairMode = capabilitiesOf(harmony650)!.properties.repairMode!;

assert.deepEqual(
  repairMode.enteredByHolding.map((key) => key.name),
  ['Play', 'OK'],
);

// The firmware state, from what a remote states on the bus before it is
// opened. A Harmony 700 on 2.5 is told a newer firmware exists.
const running = firmwareStateOfProduct({
  product: 'Harmony Remote 0-2.5.0',
  release: 0x1066,
});

assert.equal(running?.running, true);
assert.deepEqual(running?.againstNewest, {
  kind: 'newer exists',
  running: '2.5.0',
  newest: '2.8',
});

// In safe mode it reports the version of its safe mode image, 2.3 on a
// Harmony 700, which says nothing about its application, so nothing is
// compared.
const inSafeMode = firmwareStateOfProduct({
  product: 'Harmony Remote 4-2.3.0',
  release: 0x1066,
});

assert.equal(inSafeMode?.mode, 'safe mode');
assert.equal(inSafeMode?.running, false);
assert.equal(inSafeMode?.againstNewest.kind, 'unknown');

// A Harmony Touch states its version in its identity file alone, and the
// comparison is the same one, by skin.
const touch = firmwareStateOfIdentity(new Map([
  ['fw_type', '0'],
  ['fw_ver', '4.15.330'],
  ['skin', '99'],
]));

assert.equal(touch?.againstNewest.kind, 'newest');
assert.equal(firmwareAgainstNewest(99, '4.15.330').kind, 'newest');

// One firmware version per model is supported, known by its image's
// fingerprint. Asked about a remote, the adoption answer says which, whether
// the remote runs it and, on a build nobody has read, whether installing it
// first would make the remote written: a Harmony 600 on Logitech's 0.3.
assert.equal(supportedFirmwareOf('Harmony 650')?.version, '0.4');

const answer = adoptionAnswer({
  skin: 71,
  firmware: '0.3',
});

assert.equal(answer.write, false);
assert.equal(answer.reason, 'build-not-read');
assert.equal(answer.supportedFirmware, '0.2');
assert.equal(answer.runsSupportedFirmware, false);
assert.equal(answer.installFirst, true);

// The supported firmware is fetched on the application's say alone. Without
// `download` only the application's cache is looked in, and nothing goes out.
const empty: FirmwareCache = {
  read: async () => undefined,
  write: async () => {},
};

let requests = 0;

/** A network that answers every request with a 404. */
const nowhere = async (): Promise<Response> => {
  requests += 1;

  return new Response(null, {
    status: 404,
  });

};

const offline = await fetchSupportedFirmware('Harmony 650', {
  cache: empty,
  fetch: nowhere,
});

assert.equal(offline, undefined);
assert.equal(requests, 0);

// With `download` it is asked for twice before the fetch gives up, and a file
// is kept only where its image's fingerprint is the list's.
await assert.rejects(
  fetchSupportedFirmware('Harmony 650', {
    cache: empty,
    download: true,
    fetch: nowhere,
  }),
  FirmwareFetchError,
);

assert.equal(requests, 2);

// An install opens a remote only for a unit on the libraries' list, the units
// a firmware install has run on. Any other unit, a person's own remote
// among them, is refused before anything is opened.
let opened = 0;

await assert.rejects(
  installFirmware({
    unit: 'living-room-650',
    permittedUnit: new Uint8Array(16),
    open: async () => {
      opened += 1;
      throw new Error('never opened');
    },
    line: () => {},
  }),
  FirmwareInstallRefusal,
);

assert.equal(opened, 0);

// A reset with no firmware step is the configuration alone: the model's empty
// document written. Keep the document until the reset ends: a reset that
// stops part way is run again with the same one, since an empty document made
// again takes a new identifier and builds other bytes.
const model = {
  name: 'Harmony One',
};

const document = recipe.create(model);
const remote = pretendRemote({ model });

// The journal is required, as for a sync, and kept where it outlives the
// process. `onStep` is told where the reset is, the configuration step's own
// events among them, and can never stop it.
const folder = mkdtempSync(join(tmpdir(), 'reset-journal-'));
const journal = join(folder, 'reset.log');
const told: RemoteResetStep['step'][] = [];

const reset = await resetRemote({
  document,
  sync: {
    remote,
    sources: {
      builtAt: '2026-12-08T10:00:00',
    },
    onEvent: () => {},
  },
  line: (text) => appendFileSync(journal, `${text}\n`),
  onStep: (step) => {
    told.push(step.step);
  },
  commit: true,
});

assert.equal(reset.outcome, 'reset');
assert.equal(reset.configuration?.result, 'written');
assert.ok(told.includes('configuration'));
assert.ok(!told.includes('firmware'));
```
<!-- /example -->

**What is still not possible.** Installing, repairing and resetting firmware on a person's own remote: each waits on a
run of that path through the adoption record's door on a remote, so they reach only the units the libraries list. The
Harmony 300's and 350's install and repair are not built, and a Harmony Touch's firmware is neither saved nor
installed.
