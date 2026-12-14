/**
 * The capability table against the corpus, which is the only cross check available without hardware.
 *
 * This is in `packages/remote` because it is the one package that composes the codec and the USB
 * layer, and the check is a join: a model's stated device maximum against what a config of that model
 * actually holds. Putting it either side would mean copying one table into the other package's tests,
 * which is the two diverging derivations state `CLAUDE.md` warns about.
 *
 * The capability data is third party. What this pins is our own agreement with it, per model, so a
 * later sample that exceeds a stated maximum fails here instead of being noticed by nobody.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse, deviceCount, activityCount } from '@freeharmony-sdk/config/node';
import { modelForSkin } from '@freeharmony-sdk/base/models';
import { imagePath, skipUnless } from '@freeharmony-sdk/lab';

/** Sample to the skin of the remote it came off, where that is known. */
const SAMPLES: readonly [string, number][] = [
  ['h700_config', 66],
  ['h700_config_2', 66],
  ['h600_config', 71],
  ['one_config', 54],
  ['one_config_unprogrammed', 54],
  ['h525_config', 22],
  ['h525_config_2', 22],
];

// Listed once, so the guard and the loop cannot drift apart. `CLAUDE.md` on why that matters: a skip
// raised inside a loop lets the loop finish and a corpus wide assertion afterwards runs against
// nothing at all.
const NAMES = SAMPLES.map(([name]) => name);

test('no config holds more devices than its model is stated to take', skipUnless(...NAMES), () => {
  for (const [name, skin] of SAMPLES) {
    const model = modelForSkin(skin);
    assert.ok(model, `skin ${skin} is in the table`);
    const c = parse(new Uint8Array(readFileSync(imagePath(name)!)));
    const devices = deviceCount(c);
    assert.ok(devices !== undefined, `${name} states a device count`);
    assert.ok(
      devices <= model.maxDevices,
      `${name} on a ${model.name}: ${devices} devices against a stated maximum of ${model.maxDevices}`,
    );
    // The architecture has to agree too, since the sample and the skin are two independent statements
    // of the same remote and a mislabelled sample would show up here first.
    assert.equal(c.architecture, model.architecture, `${name} is arch ${model.architecture}`);
  }
});

test('no sample reaches a stated maximum, so the column is bounded below only',
  skipUnless(...NAMES), () => {
  // A config holding six devices bounds the maximum **below**: nothing about it forbids a seventh, so
  // asserting that the configs sit at the maximum would be the assumption restated. And a title about
  // every sample needs a body that reads every sample, so the body is the corpus.
  //
  // The claim is strict inequality, per sample: every count any config reaches is **below** the
  // maximum stated for its model, which is what "no number in this column is confirmed from a config"
  // means concretely. The whole column rests on two vendor tables that happen to agree.
  let checked = 0;
  for (const [name, skin] of SAMPLES) {
    const model = modelForSkin(skin)!;
    const c = parse(new Uint8Array(readFileSync(imagePath(name)!)));
    const devices = deviceCount(c)!;
    assert.ok(
      devices < model.maxDevices,
      `${name} reaches ${devices} of a stated ${model.maxDevices} on a ${model.name}, so that ` +
        'maximum would now be confirmed from a config and this comment is wrong',
    );
    checked += 1;
  }
  assert.equal(checked, SAMPLES.length, 'a sample went unread');
  assert.equal(modelForSkin(66)?.maxDevices, 8, 'the vendor figure');
});

test('both Harmony 700 configs hold six devices', skipUnless('h700_config', 'h700_config_2'), () => {
  // The concrete figure behind the claim above, kept separate so that a future 700 config with seven
  // devices fails here rather than quietly widening the gap the other test measures.
  for (const name of ['h700_config', 'h700_config_2']) {
    const c = parse(new Uint8Array(readFileSync(imagePath(name)!)));
    assert.equal(deviceCount(c)!, 6, `${name} holds six devices`);
  }
});

test('the Harmony 600 is a colour model of the 650\'s architecture, with fewer devices', skipUnless('h600_config'), () => {
  // The device count and the architecture are independent: the 600 states five devices where the 650 states eight, and
  // both are arch 14 with a colour panel, though the 600's manual calls its screen monochrome.
  const model = modelForSkin(71);
  assert.equal(model?.panel, 'colour');
  assert.equal(model?.maxDevices, 5);
  const c = parse(new Uint8Array(readFileSync(imagePath('h600_config')!)));
  assert.equal(c.architecture, 14);
  // And the 650 is the same architecture with eight, so a device limit cannot be keyed on it.
  assert.equal(modelForSkin(72)?.architecture, 14);
  assert.equal(modelForSkin(72)?.maxDevices, 8);
  // The activity count is read from the same container, which is what an interface shows next to a
  // rendered screen, so it is asserted here as the thing the join is ultimately for.
  assert.ok((activityCount(c) ?? 0) >= 1, 'the 600 config names at least one activity');
});
