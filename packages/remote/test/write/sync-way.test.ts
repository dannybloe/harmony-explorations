/**
 * How a model is written, `syncway.ts`: the one table from a model to its way, and what each way takes of a keeper.
 *
 * **What is claimed.** Three things the sync, the read of what a remote holds and the check of a remote against its
 * record lean on. Every model a record is taken of, `ADOPTABLE_MODELS`, is written the way its adoption reads it: a
 * region read out of flash is written into flash, a file is put back as a file, a Touch's documents are answered, so
 * `readHeld` and `holdsWhatItsRecordSays`, which ask the way, read each model as its adoption reads it. Every model a
 * write path keeps a list of has the way of that path, and a model on none has none. And a keeper of another way is
 * refused in exactly the words each way's sync refused it in before the three refusals became one table, eight on the
 * cable and three pretended, while the two keepers each way takes are not refused at all.
 *
 * **What is not claimed.** That a sync asks this at the right moment, before anything is opened: that is the sync's
 * own tests', `sync-attached.test.ts`, `sync-attached-file.test.ts` and `sync-attached-touch.test.ts`, which run a
 * keeper of another way through each path and see it refused at `identify` with nothing opened.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { FILE_FAMILY_UNITS } from '@freeharmony-sdk/usb/write';

import { ADOPTABLE_MODELS } from '../../src/adopt.ts';
import { ADOPTED_WRITE_MODELS, CONFIG_WRITE_MODELS } from '../../src/write.ts';
import { WAYS, keeperRefusal, wayOf, wayOfName, type SyncWay } from '../../src/syncway.ts';

test('every adoptable model is written the way its adoption reads it, so a read by the way reads it as its adoption does', () => {

  const models = Object.entries(ADOPTABLE_MODELS);

  // Eight, so a model added to the adoption without a way would show here rather than read as nothing.
  assert.equal(models.length, 8);

  for (const [model, adoptable] of models) {
    const way = wayOfName(model);

    assert.ok(way !== undefined, model);
    assert.equal(WAYS[way].holds, adoptable.read, model);
  }

});

test('each write path\'s models have its way, a European printing its model\'s, a model on no list none, and every model written through a record one', () => {

  for (const model of Object.keys(CONFIG_WRITE_MODELS)) {
    assert.equal(wayOfName(model), 'flash', model);
  }

  for (const unit of Object.values(FILE_FAMILY_UNITS)) {
    assert.equal(wayOfName(unit.model), 'file', unit.model);
  }

  assert.equal(wayOfName('Harmony Touch'), 'documents');
  // The control: a model no write path keeps.
  assert.equal(wayOfName('Harmony 525'), undefined);
  // A document of a European printing is written as the model it is a printing of.
  assert.equal(wayOf({ name: 'Harmony 600 EMEA', skin: 73 }), 'flash');

  // The models written through a record name the Touch by its name, which the API reference prints, so it is held to
  // the table here: every one of them has a way, and the answered one is the Touch alone.
  for (const model of ADOPTED_WRITE_MODELS) assert.ok(wayOfName(model) !== undefined, model);
  assert.deepEqual(ADOPTED_WRITE_MODELS.filter((model) => wayOfName(model) === 'documents'), ['Harmony Touch']);

});

test('a keeper of another way is refused in the words each way refused it in, and the two it takes are not', () => {

  const onTheCable = (way: SyncWay, keeper: Parameters<typeof keeperRefusal>[1]) => keeperRefusal(
    way,
    keeper,
    { model: 'Harmony X' },
  );

  // Each way takes its listed keeper and its adopted one.
  for (const way of ['flash', 'file', 'documents'] as const) {
    assert.equal(onTheCable(way, WAYS[way].listed), undefined, way);
    assert.equal(onTheCable(way, WAYS[way].adopted), undefined, way);
  }

  const intoFlash = 'the remote on the cable is a Harmony X, whose configuration is written into flash, and its keeper ';
  const asAFile = 'the remote on the cable is a Harmony X, whose configuration is put on it as a file, and its keeper '
    + 'holds what another way of writing a remote needs, not the unit record and the copy of the file a file put on a '
    + 'Harmony 300 or 350 compares with';
  const answered = 'the remote on the cable is a Harmony X, which asks for its documents and is answered, and its keeper ';
  const byDocuments = 'holds what a sync of a remote that asks for documents needs, not the region read and unit records '
    + 'a write into flash compares with';
  const byFile = 'holds what a file put on a Harmony 300 or 350 needs, not the region read a write into flash compares '
    + 'with';
  const fileToTouch = 'holds what a file put on a Harmony 300 or 350 needs, not the unit record, the account\'s addresses '
    + 'and the folder an answered sync keeps';

  assert.equal(onTheCable('flash', 'document'), intoFlash + byDocuments);
  assert.equal(onTheCable('flash', 'adopted-document'), intoFlash + byDocuments);
  assert.equal(onTheCable('flash', 'file'), intoFlash + byFile);
  assert.equal(onTheCable('flash', 'adopted-file'), intoFlash + byFile);

  for (const keeper of ['compiled', 'adopted', 'document', 'adopted-document'] as const) {
    assert.equal(onTheCable('file', keeper), asAFile, keeper);
  }

  assert.equal(onTheCable('documents', 'file'), answered + fileToTouch);
  assert.equal(onTheCable('documents', 'adopted-file'), answered + fileToTouch);
  assert.equal(onTheCable('documents', 'adopted'), `${answered}holds an adoption record for a write into flash, not one `
    + 'a sync that answers the remote takes');
  assert.equal(onTheCable('documents', 'compiled'), `${answered}holds what a write into flash needs, not the unit `
    + 'record, the account\'s addresses and the folder an answered sync keeps');

  // A pretend remote's keeper is always a user's own, and its refusal names both ways.
  const pretended = (way: SyncWay, keeper: Parameters<typeof keeperRefusal>[1]) => keeperRefusal(
    way,
    keeper,
    { model: 'Harmony X', pretend: true },
  );

  assert.equal(pretended('flash', 'adopted-document'), 'a Harmony X is synced by writing its configuration into flash, '
    + 'and its keeper holds an adoption record for a remote synced by answering it');
  assert.equal(pretended('file', 'adopted'), 'a Harmony X is synced by putting its configuration on it as a file, and '
    + 'its keeper holds an adoption record for a remote synced by writing its configuration into flash');
  assert.equal(pretended('documents', 'adopted-file'), 'a Harmony X is synced by answering it, and its keeper holds an '
    + 'adoption record for a remote synced by putting its configuration on it as a file');
  assert.equal(pretended('documents', 'adopted-document'), undefined);

});
