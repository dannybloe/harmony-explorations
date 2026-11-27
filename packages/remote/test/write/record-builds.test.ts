/**
 * **The configuration write reaches no firmware build our record is not read for**, decision 48. A build of ours
 * carries our record in base slot 0 for a skin whose family lists the firmware builds read and found never to reach
 * that slot, `Family.recordReadOn` in the codec; but a build cannot know which firmware build the remote it is written
 * to runs, since that is known only on the cable. The write knows it: it reads the remote's build and refuses any build
 * its model does not list, `CONFIG_WRITE_MODELS[model].sequenceReadOn`. So the record is safe on every remote it reaches
 * exactly when each model's write list sits inside the record lists of every skin of that model, and that is what this
 * file holds, for the bench units' door and the adoption door alike, since both take their builds from that one list.
 *
 * **The Harmony 300 and 350** are written by the file write in `@freeharmony-sdk/usb/write`, which reads the build from
 * the identity file and refuses a container carrying our record on a build its own list, `FILE_RECORD_READ_ON`, does
 * not hold. That package cannot import the codec, so its list is a copy, and the second test here holds the copy to
 * the codec's list and the write's way of seeing a record to the bytes a build of ours actually carries.
 *
 * **What it does not hold.** The Harmony 885 is written here but nothing builds a document for it, so its family has
 * no record list and its write reaches no record of ours.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { MODELS_BY_SKIN } from '@freeharmony-sdk/base/models';
import { buildFromRecipe, chooseByModel, modelName, ourRecord, parse } from '@freeharmony-sdk/config';
import { retiringOurRecord } from '@freeharmony-sdk/config/internal';
import { carriesOurRecord, FILE_RECORD_READ_ON } from '@freeharmony-sdk/usb/write';
import { CONFIG_WRITE_MODELS } from '../../src/writeconfig.ts';

/** Every skin of a model by its name: the model itself and its regional twin, `Harmony 650` and `Harmony 650 EMEA`. */
function skinsOf(name: string): number[] {
  return Object.entries(MODELS_BY_SKIN)
    .filter(([, model]) => modelName(model) === name || modelName(model) === `${name} EMEA`)
    .map(([skin]) => Number(skin));
}

test('every firmware build the configuration write accepts is one our record is read for, on every skin of its model', () => {
  const held: string[] = [];
  const unlisted: string[] = [];
  for (const [name, model] of Object.entries(CONFIG_WRITE_MODELS)) {
    const skins = skinsOf(name);
    assert.ok(skins.length > 0, `${name} has a skin in the model table`);
    for (const skin of skins) {
      const { family } = chooseByModel({ name: modelName(MODELS_BY_SKIN[skin]!), skin });
      if (family.kind !== 'compiled') assert.fail(`${name} is written as a configuration and its family builds documents`);
      if (family.recordReadOn === undefined) {
        unlisted.push(name);
        continue;
      }
      const read = family.recordReadOn[skin] ?? [];
      for (const build of model.sequenceReadOn) {
        assert.ok(
          read.includes(build),
          `${name}, skin ${skin}: the write accepts build ${build}, and our record is read on ${read.join(', ') || 'none'}`,
        );
      }
      held.push(`${skin} ${model.sequenceReadOn.join(',')}`);
    }
  }
  // The population, so a list emptied or a model dropped cannot pass by checking nothing.
  assert.deepEqual(held.sort(), ['54 3.4', '59 3.4', '66 2.5,2.8', '69 2.5,2.8', '71 0.2', '72 0.2,0.4', '73 0.2', '74 0.2,0.4', '75 0.5']);
  assert.deepEqual([...new Set(unlisted)], ['Harmony 885']);
});

test('the file write\'s builds for our record are the codec\'s, and it sees the record a build of ours carries', () => {
  // The codec states a build as its image does, `1.4`, and the identity file as `1.4.0`.
  const asStated = (build: string): string => `${build}.0`;
  // One family serves the Harmony 300 and 350, so its list is the codec's for all three skins; the model table
  // knows the Harmony 300 by its product, not by a skin a build can be asked for, so the 350's skin is the way in.
  const { family } = chooseByModel({ name: 'Harmony 350', skin: 104 });
  if (family.kind !== 'compiled' || family.recordReadOn === undefined) assert.fail('the Harmony 350 builds a record');
  const codec = Object.fromEntries(Object.entries(family.recordReadOn).map(([skin, builds]) => [skin, builds.map(asStated)]));
  assert.deepEqual(FILE_RECORD_READ_ON, codec);
  assert.deepEqual(Object.keys(codec).map(Number).sort((a, b) => a - b), [78, 79, 104]);

  // The write sees the record in a build of ours, and sees none in the same build with it left out.
  const document = { model: { name: 'Harmony 350', skin: 104 }, devices: [], activities: [] };
  const built = (record: boolean): Uint8Array => {
    const result = buildFromRecipe(document, { builtAt: '2026-11-18T12:00:00', record });
    assert.equal(result.kind, 'configuration');
    return (result as { bytes: Uint8Array }).bytes;
  };
  assert.equal(carriesOurRecord(built(true)), true);
  assert.equal(carriesOurRecord(built(false)), false);
  // And in one an edit has retired, whose bytes stay in base slot 0: the retired mark the codec writes, put where
  // an edit puts it, since the empty Harmony 350 has nothing an edit could change.
  const c = parse(built(true));
  const retiring = retiringOurRecord(c);
  assert.ok(retiring !== undefined);
  const retired = c.blob.slice();
  retired.set(retiring.bytes, retiring.start);
  assert.equal(carriesOurRecord(retired), true);
  assert.equal(ourRecord(parse(retired)), undefined, 'the codec reads the retired record as none');
});
