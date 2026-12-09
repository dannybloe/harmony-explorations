/**
 * The model index of `reference/remotes/README.md` in executable form; that page's generated table is
 * `MODELS_BY_SKIN`, and its prose says where each column comes from and what it is worth.
 *
 * The capability data is third party and unconfirmed, so what these tests pin is not that the data is
 * right. It is the three things this project has checked independently, plus the internal consistency
 * that would break silently if somebody edited a row: a skin's model, the touch claim against the
 * firmware's own behaviour, and the alias pairs.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BENCH_MODELS,
  benchModel,
  MODELS_BY_SKIN,
  MODELS_WITHOUT_A_SKIN,
  SKINS_WITHOUT_A_MODEL_RECORD,
  OUT_OF_TRANSPORT_REACH,
  SKINS_WITH_A_LONG_PRESS,
  NEWEST_FIRMWARE_BY_SKIN,
  architectureHasTouch,
  firmwareAgainstNewest,
  hasLongPress,
  modelForSkin,
} from '../src/index.ts';
import { regionalTwin } from '../src/models.ts';

test('the six confirmed skins name the models they were confirmed as', () => {
  // From firmware literals and live remotes, none of which consulted Logitech's client table.
  // `reference/remotes/README.md`, "What each field is worth". These are the calibration for every
  // other row.
  assert.equal(modelForSkin(54)?.name, 'One');
  assert.equal(modelForSkin(71)?.name, '600');
  assert.equal(modelForSkin(72)?.name, '650');
  assert.equal(modelForSkin(66)?.name, '700');
  assert.equal(modelForSkin(22)?.name, '525');
  assert.equal(modelForSkin(15)?.name, '880');
  // And their architectures, which our own container reads confirm.
  assert.equal(modelForSkin(54)?.architecture, 12);
  assert.equal(modelForSkin(71)?.architecture, 14);
  assert.equal(modelForSkin(22)?.architecture, 9);
  assert.equal(modelForSkin(15)?.architecture, 8);
});

test('the One is the only touch panel, which is what the firmware says too', () => {
  // The one capability field confirmed here, and by a negative: base slot 17 is a touch hit map on
  // arch 12 and names the picture bank everywhere else, sections 45 and 62. So the only architecture
  // with a touch model must be 12, and no other may have one.
  //
  // The assertion is that **every** touch model is arch 12, not that there is one of them: since
  // section 131 there are two, the Harmony One and its European variant, and listing names here would
  // have to be edited again the next time a regional pair is recognised. What cannot change without
  // the finding changing is the architecture.
  const touch = Object.values(MODELS_BY_SKIN).filter((m) => m.touch);
  assert.deepEqual(touch.map((m) => m.name).sort(), ['One', 'One EMEA']);
  for (const m of touch) {
    assert.equal(m.architecture, 12, `${m.name} is a touch panel and must be arch 12`);
  }
  assert.ok(architectureHasTouch(12));
  for (const architecture of [2, 3, 7, 8, 9, 10, 14]) {
    assert.ok(!architectureHasTouch(architecture), `arch ${architecture} has no touch model`);
  }
});

test('one architecture spans both panels, which is why a config cannot state one', () => {
  // The 600 and the 650 are both arch 14 and their screens differ. The 600's is monochrome, which its
  // owner confirmed by looking at it, and its config carries two byte pixels regardless. So a
  // renderer that reads the panel out of the file gets it wrong on this exact pair.
  assert.equal(modelForSkin(71)?.architecture, 14);
  assert.equal(modelForSkin(72)?.architecture, 14);
  assert.equal(modelForSkin(71)?.panel, 'monochrome');
  assert.equal(modelForSkin(72)?.panel, 'colour');
});

test('an alias pair shares a specification row and is not the same hardware', () => {
  // The comparison table's own Eur# column: the 525 is the European 520, and five more pairs like it.
  // Every field in this record has to match, or a remote's stated capabilities would depend on which
  // region it was sold in.
  //
  // **What must not be read into that is identical hardware**, which is how this test was first
  // named. The keypads differ: the 525 carries four colour keys where the 520 has none, and the 885
  // carries them where the 880 has a pair of chevrons. Two pairs, same difference, and colour keys
  // are teletext. Nothing in this record states a button count, which is why the assertion below is
  // still right and its old name was not.
  const pairs: [number, number][] = [[22, 18], [68, 67], [15, 17], [19, 23]];
  for (const [a, b] of pairs) {
    const first = modelForSkin(a);
    const second = modelForSkin(b);
    assert.ok(first && second, `skins ${a} and ${b} are both present`);
    assert.equal(first.alias, second.name);
    assert.equal(second.alias, first.name);
    const strip = (m: typeof first) => ({ ...m, name: '', alias: '' });
    assert.deepEqual(strip(first), strip(second), `skins ${a} and ${b} agree on everything else`);
  }
});

test('no model claims an architecture the transport cannot address', () => {
  // Arch 15 is a network class rather than HID, so a capability record for it would be a promise this
  // library cannot keep. The names are listed instead, which is a statement rather than a gap.
  const all = [...Object.values(MODELS_BY_SKIN), ...MODELS_WITHOUT_A_SKIN];
  for (const m of all) {
    assert.ok(m.architecture >= 2 && m.architecture <= 14, `${m.name} is arch ${m.architecture}`);
  }
  assert.deepEqual([...OUT_OF_TRANSPORT_REACH], ['900', '1000', '1000i', '1100', '1100i']);
  // And none of those appears as a model, which is the check that the two lists cannot drift.
  for (const name of OUT_OF_TRANSPORT_REACH) {
    assert.ok(!all.some((m) => m.name === name), `${name} has no capability record`);
  }
});

test('a skin nobody has recorded is undefined rather than a plausible wrong model', () => {
  // The failure this table must not have. A remote reporting an unknown skin has to come back as
  // unknown, because guessing its panel or its device limit is worse than saying nothing.
  assert.equal(modelForSkin(undefined), undefined);
  assert.equal(modelForSkin(0), undefined);
  assert.equal(modelForSkin(255), undefined);
  // A skin the vendor's catalogue names and this library will not describe still has to come back
  // undefined, which is the whole point of listing them separately from the models.
  for (const skin of Object.keys(SKINS_WITHOUT_A_MODEL_RECORD).map(Number)) {
    assert.equal(modelForSkin(skin), undefined, `skin ${skin} has no capability record`);
  }
});

test('a regional pair is two skins of one model, and both resolve', () => {
  // Section 131. 59 and 73 were the two numbers section 81 could not explain, and this test asserted
  // that both were undefined for as long as they were believed to be numbering artefacts. They are
  // the European Harmony One and the European Harmony 600, so a remote reporting one is a remote this
  // library must recognise. The pairs are the ones whose model is described here; the catalogue has
  // more, and those are in SKINS_WITHOUT_A_MODEL_RECORD.
  const pairs: readonly [number, number][] = [[54, 59], [66, 69], [71, 73], [72, 74]];
  for (const [home, emea] of pairs) {
    const a = modelForSkin(home);
    const b = modelForSkin(emea);
    assert.ok(a && b, `skins ${home} and ${emea} both resolve`);
    // Each names the other, so neither row can be renamed without the pairing being noticed.
    assert.equal(a.alias, b.name, `skin ${home} names skin ${emea}`);
    assert.equal(b.alias, a.name, `skin ${emea} names skin ${home}`);
    assert.equal(a.architecture, b.architecture, 'a regional pair is one architecture');
    assert.equal(b.name, `${a.name} EMEA`, 'the European member is named for it');
  }
});

test('a regional twin is the other printing of those four models alone, and no alias pair whose keypads differ', () => {
  // `regionalTwin` is what lets a document of either printing build and sync for a remote of the model, so it answers
  // for exactly the pairs above, both ways, and for nothing else in the table. The alias pairs of the test before
  // last name each other too and differ in their keypads: they are the cases the regional word tells apart, and the
  // control that a twin is not any alias.
  const twins = Object
    .keys(MODELS_BY_SKIN)
    .map(Number)
    .flatMap((skin) => {
      const twin = regionalTwin(skin);
      return twin === undefined ? [] : [[skin, twin]];
    });

  assert.deepEqual(twins, [[54, 59], [59, 54], [66, 69], [69, 66], [71, 73], [72, 74], [73, 71], [74, 72]]);

  for (const skin of [18, 22, 15, 17, 44, 45, 67, 68, 41, 48]) {
    assert.equal(modelForSkin(skin)?.alias !== undefined, true, `skin ${skin} has an alias`);
    assert.equal(regionalTwin(skin), undefined, `skin ${skin} is not a printing of its alias`);
  }

  // The Harmony 300's two printings have no record, and a skin nobody recorded has no twin.
  for (const skin of [78, 79, 0, 255]) assert.equal(regionalTwin(skin), undefined, `skin ${skin}`);
});

test('the two incompleteness lists are disjoint, and one of them is empty', () => {
  // **Renamed on 13 August 2026.** It was called `every model without a skin really has no skin`,
  // and the loop that would check that runs zero times because `MODELS_WITHOUT_A_SKIN` is `[]`, so
  // the title named the one thing the test could not be checking. The emptiness is now stated rather
  // than implied by a loop nobody notices is empty, and the loop is kept for the day it is not.
  assert.equal(MODELS_WITHOUT_A_SKIN.length, 0, 'empty since section 131; state it if it changes');
  const named = new Set(Object.values(MODELS_BY_SKIN).map((m) => m.name));
  for (const m of MODELS_WITHOUT_A_SKIN) {
    assert.ok(!named.has(m.name), `${m.name} is not also in the skin table`);
  }
  // This list is empty since section 131, and the statement of incompleteness moved to the skins the
  // vendor names that no model record covers. That list is what must stay non-empty, because it is
  // measured rather than being the residue of what nobody had looked up.
  assert.ok(
    Object.keys(SKINS_WITHOUT_A_MODEL_RECORD).length > 0,
    'the skin table is not complete and says so',
  );
  // And the two lists cannot overlap, which is what stops a skin being described and undescribed.
  for (const skin of Object.keys(SKINS_WITHOUT_A_MODEL_RECORD).map(Number)) {
    assert.ok(!(skin in MODELS_BY_SKIN), `skin ${skin} is in one list or the other`);
  }
});

test('no model this library describes offers a long press, and the list is why', () => {
  // **The claim FreeHarmony carried in a docstring, moved here so it can fail.** A long press is a
  // second action on one button chosen by how long it is held, and a binding read out of a config this
  // project can read never has one. That was written as a sentence in the application's own model file,
  // which makes it a fact with no test in the repository that owns the capability table.
  //
  // Stated as the positive list, from `ProductsManager/GetAllProducts` on 24 August 2026: 37 of 120
  // product records declare `LongPressAction`, 15 of them with a skin number, and every one of those 15
  // is outside `MODELS_BY_SKIN`. So the two sets being disjoint is the assertion, and it is what fails if
  // a model with the feature is ever added to the table with `hasLongPress` left saying no.
  assert.equal(SKINS_WITH_A_LONG_PRESS.length, 15);
  const described = Object.keys(MODELS_BY_SKIN).map(Number);
  const both = described.filter((skin) => SKINS_WITH_A_LONG_PRESS.includes(skin));
  assert.deepEqual(both, [], 'a described model with a long press needs a field, not a list');
  for (const skin of described) assert.equal(hasLongPress(skin), false, `skin ${skin}`);
  // And the positive half, so this cannot pass on a predicate that always says no. Skin 112 is the
  // record Logitech sold as the Harmony 950 and 104 is the Harmony 350, which is the model where the
  // feature is load bearing: four device buttons times two presses is its stated maximum of eight.
  for (const skin of [104, 112]) assert.equal(hasLongPress(skin), true, `skin ${skin}`);
  // Nor on a skin nobody has: the whole list is skins above every number this table holds.
  assert.ok(Math.min(...SKINS_WITH_A_LONG_PRESS) > Math.max(...described));
  assert.equal(hasLongPress(undefined), false);
});

test('whether a newer firmware exists is the version a remote runs against the newest Logitech names for its skin, and unknown where the list does not describe it', () => {

  // The table is the list's entries a remote or a package read here does not contradict, `NEWEST_FIRMWARE_BY_SKIN`.
  assert.deepEqual(Object.keys(NEWEST_FIRMWARE_BY_SKIN).map(Number), [54, 66, 71, 72, 75, 78, 79, 99, 104]);
  // The Touch's from the update service's production channel; its preview 4.15.250 is older.
  assert.equal(firmwareAgainstNewest(99, '4.15.330').kind, 'newest');
  assert.equal(firmwareAgainstNewest(99, '4.15.250').kind, 'newer exists');

  // A Harmony 650 on 0.2 has a newer one, 0.4; on 0.4 it has the newest; the 600's 0.3 is newer than its 0.2.
  assert.deepEqual(firmwareAgainstNewest(72, '0.2'), { kind: 'newer exists', running: '0.2', newest: '0.4' });
  assert.deepEqual(firmwareAgainstNewest(72, '0.4'), { kind: 'newest', running: '0.4', newest: '0.4' });
  assert.equal(firmwareAgainstNewest(71, '0.2').kind, 'newer exists');
  assert.equal(firmwareAgainstNewest(54, '3.4').kind, 'newest');
  assert.equal(firmwareAgainstNewest(66, '2.5').kind, 'newer exists');

  // Compared part by part as numbers: 0.10 is not older than 0.9, and a missing part is a zero.
  assert.equal(firmwareAgainstNewest(104, '1.4').kind, 'newest');
  assert.equal(firmwareAgainstNewest(104, '1.3.9').kind, 'newer exists');
  assert.equal(firmwareAgainstNewest(72, '0.10').kind, 'unknown');

  // The Harmony 515, skin 67, runs 3.4 where the list names 1.2: left out, so unknown and not "newest".
  assert.equal(firmwareAgainstNewest(67, '3.4').kind, 'unknown');
  // A regional twin the list does not name is not given its twin's version.
  assert.equal(firmwareAgainstNewest(69, '2.5').kind, 'unknown');
  // A remote ahead of the list says the list does not describe it.
  assert.match((firmwareAgainstNewest(54, '3.5') as { why: string }).why, /newer than the 3.4/);

});

test('the bench models are found by key and by every skin they report, and each skin by one model alone', () => {
  assert.deepEqual(BENCH_MODELS.map((model) => model.key), [
    'harmony-one', 'harmony-600', 'harmony-650', 'harmony-665', 'harmony-700', 'harmony-525', 'harmony-515', 'harmony-885',
    'harmony-785', 'harmony-300', 'harmony-350', 'harmony-touch', 'harmony-elite', 'harmony-hub',
  ]);
  const skins = BENCH_MODELS.flatMap((model) => model.skins);
  assert.equal(new Set(skins).size, skins.length, 'no skin is two models');
  for (const model of BENCH_MODELS) {
    assert.equal(benchModel(model.key), model);
    for (const skin of model.skins) assert.equal(benchModel(skin), model, `skin ${skin}`);
  }
  assert.equal(benchModel(18), undefined, 'the 520, not a bench model');
});

test('a skin the model table holds is that model there, or its European twin', () => {
  // The model table is the other list of skins to models; the two may not disagree about a bench model. The 300, 350
  // and Touch have no record there, by design, and the codec's registry holds their skins, its own test. The Elite and
  // the hub have none either and no family yet, so nothing but the bench list holds their skins.
  for (const model of BENCH_MODELS) {
    for (const skin of model.skins) {
      const record = MODELS_BY_SKIN[skin];
      if (record === undefined) continue;
      assert.ok([model.name, `${model.name} EMEA`].includes(`Harmony ${record.name}`), `skin ${skin} is the Harmony ${record.name}`);
    }
  }
  assert.deepEqual(BENCH_MODELS.flatMap((model) => model.skins).filter((skin) => MODELS_BY_SKIN[skin] === undefined), [79, 104, 99, 111, 106]);
});

test('a bench model\'s skins are its first skin and that skin\'s regional twin, where it has one', () => {
  // Two lists say which skins are one remote: these skins, which `capabilitiesOf` and the sync's compare of models read,
  // and the model table's twins, `regionalTwin`, which a build of a twin's document is laid out by. Held equal here so
  // that a printing the sync takes for a model is always one the build lays out as that model.
  for (const model of BENCH_MODELS) {
    const [first] = model.skins;
    const twin = regionalTwin(first!);
    assert.deepEqual(model.skins, twin === undefined ? [first] : [first, twin], model.name);
  }
});
