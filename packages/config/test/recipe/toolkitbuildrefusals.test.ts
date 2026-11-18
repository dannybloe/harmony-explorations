/**
 * **The check and the build agree on what only the person can settle**: a document the toolkit's `check` lists no
 * error for is one `buildFromRecipe` takes, and a document the build refuses is one the check lists an error for in the
 * build's own words. Each case is a reference recipe changed the way a person or a change would change it, held both
 * ways, and each has a control: the family's rule taken off the family for the length of one call, after which the same
 * document passes the check and is refused by the build, so the comparison is shown to fail when the two part.
 *
 * **One derivation per rule.** The check asks the family, `Family.buildRefusals` and `Family.nameRefusal`, and the
 * build refuses by the same functions before anything is composed: `unwrittenFavourites` and `screenCommandRefusals`
 * on the Harmony One, 600, 650 and 700, `touchFavouritesRefusals` on the Harmony Touch, `noScreenBuildRefusals` on the
 * Harmony 300 and 350, and `fourSlotNameRefusal` for an activity's name on the 600, 650 and 700. Taking the member off
 * the family leaves the build refusing and the check silent, which is what the controls show.
 *
 * **Why each is listed rather than settled by a change**, decision 44: which device goes on a key's short press, which
 * device's channels Watch TV changes, which command an activity's screen was meant to show, a name that wraps
 * otherwise and favourite channels on a model whose build writes none are each the person's to choose, so the check
 * lists them and the build refuses them until they do. **The one a change settles itself** is an activity opening on
 * the favourites of a device removed: the removal gives it its default opening screen, as it gives a key that sent the
 * device's commands its default, decision 46, so the Harmony Touch's document left by removing its LG TV builds; the
 * check lists only such a screen stated otherwise.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import '../../src/support/resources.node.ts';
import { buildFromRecipe, chooseByModel, ComposeError, recipe, type Recipe } from '../../src/node.ts';

const FOLDER = fileURLToPath(new URL('../references/', import.meta.url));
const ACCOUNT = JSON.parse(readFileSync(join(FOLDER, 'john-doe-account.json'), 'utf8')) as never;
const BUILT_AT = '2026-11-18T09:00:00';

/** A reference recipe as written, the JSON a document is opened from. */
function written(name: string): Recipe {
  return JSON.parse(readFileSync(join(FOLDER, `${name}.json`), 'utf8')) as Recipe;
}

/** What the check lists as errors and what the build refuses with, of one document. */
interface Verdicts {
  readonly errors: readonly string[];
  readonly refusal: string | undefined;
}

function verdicts(json: Recipe): Verdicts {
  const document = recipe.open(json);
  const errors = recipe
    .check(document)
    .filter((problem) => problem.severity === 'error')
    .map((problem) => problem.message);

  try {
    buildFromRecipe(document, { builtAt: BUILT_AT, account: ACCOUNT });
    return { errors, refusal: undefined };
  } catch (error) {
    if (error instanceof ComposeError) return { errors, refusal: error.message };
    throw error;
  }

}

/**
 * Whether the two agree: no error where the build takes the document, and where it refuses, an error whose words the
 * build's refusal ends with, since a build names where it was when it refused.
 */
function agree(found: Verdicts): boolean {
  const refusal = found.refusal;
  if (refusal === undefined) return found.errors.length === 0;
  return found.errors.some((one) => refusal.endsWith(one));
}

/** `run` with the family member `member` taken off the family that builds for `model`, put back afterwards. */
function withoutMember<T>(
  model: string,
  member: 'buildRefusals' | 'nameRefusal',
  run: () => T,
): T {

  const family = chooseByModel({ name: model }).family;
  const kept: unknown = Reflect.get(family, member);
  assert.ok(kept !== undefined, `${model}'s family states ${member}`);
  assert.ok(Reflect.set(family, member, undefined), `${model}'s family lets ${member} be taken off`);
  try {
    return run();
  } finally {
    Reflect.set(family, member, kept);
  }

}

test('a removal on a Harmony 350 the build refuses is one the check lists, the four short press devices', () => {
  const json = written('h350-test');
  const document = recipe.open(json);
  const refused: string[] = [];
  for (const device of document.devices) {
    const removed = recipe.remove(document, { device: device.id! }).document;
    const found = verdicts(removed);
    assert.ok(agree(found), `removing ${device.name}: ${JSON.stringify(found)}`);
    if (found.refusal !== undefined) refused.push(device.name);
  }

  // Each short press device leaves the long press device of its key alone, and KPN also leaves Watch TV with no
  // device changing channels; removing a long press device leaves nothing to settle.
  assert.deepEqual(refused, ['LG TV', 'Plasma', 'Denon', 'KPN']);
  const kpn = verdicts(recipe.remove(document, { device: document.devices[3]!.id! }).document);
  assert.ok(kpn.errors.some((one) => one.includes('ChannelChanging role')), JSON.stringify(kpn.errors));

  // The control: without the family's rules the check passes what the build refuses.
  const lgTv = recipe.remove(document, { device: document.devices[0]!.id! }).document;
  withoutMember('Harmony 350', 'buildRefusals', () => {
    assert.equal(agree(verdicts(lgTv)), false);
  });
});

test('removing the Harmony Touch\'s LG TV leaves Watch TV showing no favourites and opening on its default screen, which the check passes and the build takes', () => {
  const document = recipe.open(written('touch-test'));
  const removed = recipe.remove(document, { device: document.devices[0]!.id! }).document;
  const found = verdicts(removed);
  assert.deepEqual(found, { errors: [], refusal: undefined });

  // Stated otherwise, Watch TV opening on favourites it no longer shows, the check lists what the build refuses.
  const stated: Recipe = {
    ...removed,
    activities: removed.activities.map((one, k) => (k === 0 ? { ...one, opensOn: 'Favorites' } : one)),
  };
  const refused = verdicts(stated);
  assert.ok(agree(refused), JSON.stringify(refused));
  assert.match(refused.refusal ?? '', /opens on Favorites: only the activity the favourite channels belong to opens on them/);
  withoutMember('Harmony Touch', 'buildRefusals', () => {
    assert.equal(agree(verdicts(stated)), false);
  });
});

test('Watch TV on a Harmony 350 with no device changing channels is listed and refused alike', () => {
  const json = written('h350-test');
  const watchTv = json.activities[0]!;
  const changed: Recipe = {
    ...json,
    activities: [{
      ...watchTv,
      devices: watchTv.devices.map((one) => ({ ...one, roles: one.roles.filter((role) => role !== 'ChannelChanging') })),
    }],
  };

  const found = verdicts(changed);
  assert.ok(agree(found), JSON.stringify(found));
  assert.match(found.refusal ?? '', /gives 0 devices the ChannelChanging role/);
  assert.ok(agree(verdicts(json)), 'the reference as it is');

  withoutMember('Harmony 350', 'buildRefusals', () => {
    assert.equal(agree(verdicts(changed)), false);
  });
});

test('a Harmony 650 activity whose start up title wraps onto an activity menu row is listed and refused alike', () => {
  const json = written('h650-test');
  const named = (name: string): Recipe => ({
    ...json,
    activities: json.activities.map((one, k) => (k === 1 ? { ...one, name } : one)),
  });

  // Refused: a name alone on the title's second line, its own row's letters, and a last word that is another
  // activity's whole name, Muziek. Taken: names whose second line holds other text, or that fit one line.
  const refused = ['WWWWWWWW', 'Muziekzender', 'Klassiek Muziek'];
  const taken = ['Abcdefghijkl', 'Radio luisteren'];
  for (const name of [...refused, ...taken]) {
    const found = verdicts(named(name));
    assert.ok(agree(found), `${name}: ${JSON.stringify(found)}`);
    assert.equal(found.refusal !== undefined, refused.includes(name), name);
  }

  withoutMember('Harmony 650', 'nameRefusal', () => {
    assert.equal(agree(verdicts(named('WWWWWWWW'))), false);
  });
});

/** A reference with `command` of `device` added to the first activity's screen, the device used by it. */
function onScreen(name: string, device: string, command: string): Recipe {
  const json = written(name);
  const first = json.activities[0]!;
  const uses = first.devices.some((one) => one.device === device);
  return {
    ...json,
    activities: [
      {
        ...first,
        devices: uses ? first.devices : [...first.devices, { device, roles: [] }],
        screen: [...(first.screen ?? []), { device, command }],
      },
      ...json.activities.slice(1),
    ],
  };

}

test('an activity screen command its device\'s own screen does not show is listed and refused alike', () => {
  // Pause is on a key of the Plasma on both models, so not on its own screen; Caption is on the LG TV's screen, and
  // PowerToggle too, which a Harmony 650 page draws on two lines, Power and Toggle, and an activity's screen shows.
  for (const [model, reference] of [['Harmony One', 'one-test'], ['Harmony 650', 'h650-test']] as const) {
    const pause = verdicts(onScreen(reference, 'Plasma', 'Pause'));
    assert.ok(agree(pause), `${reference} Pause: ${JSON.stringify(pause)}`);
    assert.match(pause.refusal ?? '', /screen shows Plasma's Pause, which Plasma's own screen/);
    for (const command of ['Caption', 'PowerToggle']) {
      const found = verdicts(onScreen(reference, 'LG TV', command));
      assert.ok(agree(found), `${reference} ${command}: ${JSON.stringify(found)}`);
      assert.equal(found.refusal, undefined, `${reference} ${command}`);
    }

    withoutMember(model, 'buildRefusals', () => {
      assert.equal(agree(verdicts(onScreen(reference, 'Plasma', 'Pause'))), false);
    });
  }

  // On the Harmony 650 a command its device's screen shows, broken at a word boundary there, whose name an activity's
  // screen draws whole and cannot fit in a corner.
  const subtitle = onScreen('h650-test', 'Plasma', 'TeletextSubtitle');
  const found = verdicts(subtitle);
  assert.ok(agree(found), JSON.stringify(found));
  assert.match(found.refusal ?? '', /screen shows Plasma's TeletextSubtitle, whose label it cannot draw/);
  withoutMember('Harmony 650', 'buildRefusals', () => {
    assert.equal(agree(verdicts(subtitle)), false);
  });
});

test('favourite channels are listed and refused alike where the build writes none, and built on the Harmony 350', () => {
  for (const [model, reference] of [['Harmony One', 'one-test'], ['Harmony 650', 'h650-test'], ['Harmony Touch', 'touch-test']] as const) {
    const json = written(reference);
    const stated: Recipe = {
      ...json,
      favourites: [{ device: json.devices[0]!.name, channels: ['1', '07'] }],
    };

    const found = verdicts(stated);
    assert.ok(agree(found), `${reference}: ${JSON.stringify(found)}`);
    assert.notEqual(found.refusal, undefined, reference);
    withoutMember(model, 'buildRefusals', () => {
      assert.equal(agree(verdicts(stated)), false, `${reference} without the rule`);
    });
  }

  // The Harmony 350's reference states favourite channels for KPN, which its build writes.
  const h350 = verdicts(written('h350-test'));
  assert.deepEqual(h350, { errors: [], refusal: undefined });
});
