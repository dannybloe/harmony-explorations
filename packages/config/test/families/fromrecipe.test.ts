/**
 * One build from a recipe, `buildFromRecipe` on the main entry.
 *
 * **What is held here, with no lab and no archive**: a recipe with no device and no activity gives, for every model a
 * compiled family builds, exactly the empty configuration that family's own builder gives, so the function adds a
 * choice of route and no byte of its own; and the refusals an application meets, each naming what is wrong. The
 * setups themselves are held by the references, one test per recipe.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

// Our letters and pictures are drawn from the font and icon files the Node resources supply.
import '../../src/support/resources.node.ts';
import { readFileSync } from 'node:fs';

import { buildFromRecipe, ComposeError, NotBuiltError, parse, recipe, RecipeError, unstatedChoices, type Recipe } from '../../src/node.ts';
import { characterMap, screenStrings } from '../../src/screens/text.ts';
import { slow } from '@freeharmony-sdk/lab';
import { carriedCatalogue } from '../../src/catalogue/carried.ts';
import { buildTouchDocuments, ourBackground, readTouchDocument } from '../../src/families/harmony-touch/fromnothing.ts';
import { touchSetupOfDocument } from '../../src/families/harmony-touch/recipemaps.ts';
import { HARMONY_TOUCH_FAMILY } from '../../src/families/harmony-touch/family.ts';
import { buildEmptyFourSlotConfiguration, buildEmptyNoScreenConfiguration, buildEmptyOneConfiguration, fourSlotChoices } from '../../src/build.ts';
import { OUR_FOUR_SLOT_CHOICES } from '../../src/families/harmony-600-650-700/choices.ts';
import { ONE_CHOICES } from '../../src/families/harmony-one/choices.ts';
import { referenceBuilt, referenceCutTo, sharedBuilt, sharedDocument } from '../references/shared.ts';
import { CONFIG_REGION_BASE, WRITABLE_CEILING } from '@freeharmony-sdk/usb/rails';

const BUILT_AT = '2026-11-09T12:00:00';

const empty = (name: string, skin: number): unknown => ({ model: { name, skin }, devices: [], activities: [] });

/**
 * The configuration as the family builds it, our record left out: the record carries the document whole, so it differs
 * wherever two documents differ, even two that build the same configuration, as a document with every choice stated at
 * its default and one stating none. What the record adds is held by `ourrecord.test.ts` beside this file.
 */
function bytesOf(json: unknown): Uint8Array {
  const built = buildFromRecipe(json, { builtAt: BUILT_AT, record: false });
  assert.equal(built.kind, 'configuration');
  return (built as { bytes: Uint8Array }).bytes;
}

test('an empty recipe gives each compiled family\'s own empty configuration, byte for byte', () => {
  assert.deepEqual(bytesOf(empty('Harmony One', 54)), buildEmptyOneConfiguration({ skin: 54, builtAt: BUILT_AT }).bytes, 'Harmony One');
  // A build from nothing takes our look, `OUR_FOUR_SLOT_CHOICES`, on the three models of the family.
  for (const [name, skin] of [['Harmony 650', 72], ['Harmony 600', 71], ['Harmony 700', 66]] as const) {
    const own = buildEmptyFourSlotConfiguration({ skin, builtAt: BUILT_AT, choices: OUR_FOUR_SLOT_CHOICES }).bytes;
    assert.deepEqual(bytesOf(empty(name, skin)), own, name);
  }
  for (const [name, skin] of [['Harmony 350', 104], ['Harmony 300', 79]] as const) {
    assert.deepEqual(bytesOf(empty(name, skin)), buildEmptyNoScreenConfiguration({ skin, builtAt: BUILT_AT }).bytes, name);
  }
});

test('the control: the stamp and a choice in the recipe reach the bytes', () => {
  const plain = bytesOf(empty('Harmony 650', 72));
  assert.notDeepEqual(buildFromRecipe(empty('Harmony 650', 72), { builtAt: '2026-11-10T12:00:00' }), plain);
  const unblended = bytesOf({ ...(empty('Harmony 650', 72) as object), choices: { blendLetters: false } });
  assert.notDeepEqual(unblended, plain);
  const own = buildEmptyFourSlotConfiguration({ skin: 72, builtAt: BUILT_AT, choices: fourSlotChoices({ blendLetters: false }, OUR_FOUR_SLOT_CHOICES) }).bytes;
  assert.deepEqual(unblended, own);
});

test('what an application is refused, each naming what is wrong', () => {
  const refused = (json: unknown, sources: Parameters<typeof buildFromRecipe>[1], message: RegExp): void => {
    assert.throws(() => buildFromRecipe(json, sources), (error: unknown) => error instanceof Error && message.test(error.message));
  };
  const at = { builtAt: BUILT_AT };
  refused({ devices: [], activities: [] }, at, /names no model/);
  refused(empty('Harmony 9000', 1), at, /no model has skin 1/);
  // The Touch's devices come from the catalogue, and its documents carry the account's identifiers. An empty document
  // names no device and needs no catalogue, the reset's among them, so it stops at the account.
  refused({ ...(empty('Harmony Touch', 99) as object), devices: [{ name: 'TV', device: 'LG/OLED65G26LA' }] }, at, /no archive was given/);
  refused(empty('Harmony Touch', 99), at, /no account was given/);
  // A Touch's own block, the earlier form, in a recipe for any model: the reader refuses it, naming the converter.
  refused({ ...(empty('Harmony One', 54) as object), touch: {} }, at, /a Harmony Touch's own block, touch, the earlier form .*describeTouchDocument/);
  // A device on a Harmony 300 or 350 needs its device key, and a key is checked as the recipe is read.
  refused({ ...(empty('Harmony 350', 104) as object), devices: [{ name: 'TV', device: 'LG/OLED65G26LA', key: { place: -1 } }] }, at, /no place/);
});

/**
 * Where two configurations differ, by blob offset, and where the first states its skin and its trailer checksum: what a
 * build of one printing and a build of the other are held to.
 */
function differences(a: Uint8Array, b: Uint8Array): { readonly at: number[]; readonly skinAt: number; readonly trailer: number[] } {

  assert.equal(a.length, b.length, 'the same length');

  const c = parse(a);
  const record = c.sections[c.architectureSlot!]!;
  const skinAt = c.blobOffset + c.blobOffsetOf(record.address)! + 2;
  const end = c.blobOffset + c.blob.length;
  // The trailer word sits before the four bytes of the end marker.
  const trailer = [end - 6, end - 5];
  const at = [...a.keys()].filter((k) => a[k] !== b[k]);

  return { at, skinAt, trailer };

}

/** The European printing of each model with its own, by Logitech's names and skins, and the reference of each. */
const PRINTINGS = [
  { own: ['Harmony One', 54], twin: ['Harmony One EMEA', 59], reference: 'one-test' },
  { own: ['Harmony 600', 71], twin: ['Harmony 600 EMEA', 73], reference: 'h600-five' },
  { own: ['Harmony 650', 72], twin: ['Harmony 650 EMEA', 74], reference: 'h650-test' },
  { own: ['Harmony 700', 66], twin: ['Harmony 700 EMEA', 69], reference: 'h700-test-bright' },
] as const;

/**
 * A reference recipe cut to its first activity and the devices that uses, for the model given. The claim it is built
 * for is that a document with something in it is laid out for a printing as for its twin, and a setup of one activity
 * and three devices holds every kind of thing a whole test setup does, at a third of the build.
 */
function referenceAs(reference: string, name: string, skin: number): unknown {
  const json = JSON.parse(readFileSync(new URL(`../references/${reference}.json`, import.meta.url), 'utf8')) as Recipe;
  const cut = referenceCutTo(json, [json.activities[0]!.name]);
  assert.deepEqual([cut.devices.length, cut.activities.length], [3, 1], reference);
  return { ...cut, model: { name, skin } };
}

/**
 * The two printings of a remote are one remote whose keys carry other words, `reference/remotes/README.md`, so a
 * document of either builds the same configuration but for the number it states: the European One, skin 59, is laid
 * out as skin 54, the one layout of ours, and the European 700, 69, and 650, 74, as their models' 66 and 72,
 * `laidOutAs`. The Harmony 600's two were both laid out before, and are held here to the same rule. Until the twins were
 * laid out so, skin 59 and 69 were refused outright and skin 74 built empty but refused a device.
 */
function heldToItsTwin(own: readonly [string, number], twin: readonly [string, number], json: (name: string, skin: number) => unknown): void {
  const a = bytesOf(json(...own));
  const b = bytesOf(json(...twin));
  const { at, skinAt, trailer } = differences(a, b);
  // The skin differs, and nothing else does but the trailer checksum that the skin moves.
  assert.ok(at.includes(skinAt), `${twin[0]} states its own skin`);
  assert.deepEqual(at.filter((k) => k !== skinAt && !trailer.includes(k)), [], `${twin[0]} differs from the ${own[0]} in its skin alone`);
  assert.deepEqual([a[skinAt], b[skinAt]], [own[1], twin[1]]);
  assert.equal((parse(b).versionWord ?? 0) & 0xff, twin[1]);
}

test('a regional printing\'s empty document builds its twin\'s configuration with its own skin stated, for the Harmony One, 600, 650 and 700', () => {
  for (const one of PRINTINGS) heldToItsTwin(one.own, one.twin, empty);
});

test('a regional printing\'s setup builds its twin\'s configuration with its own skin stated, each model\'s reference setup cut to its first activity', slow(), () => {
  for (const one of PRINTINGS) heldToItsTwin(one.own, one.twin, (name, skin) => referenceAs(one.reference, name, skin));
});

test('a build states the skin the remote reports, either printing of the document\'s model, and refuses another model\'s', () => {
  // A configuration states the number the remote reports, which a sync gives as `BuildSources.skin`. A
  // Harmony One document built for a remote of the European printing is that printing's build, our record apart, and
  // a European 600's document built for a 600 that reports 71 is the 600's.
  const stated = (json: unknown, skin: number): Uint8Array => {
    const built = buildFromRecipe(json, { builtAt: BUILT_AT, record: false, skin });
    assert.equal(built.kind === 'configuration' ? built.skin : undefined, skin);
    return (built as { bytes: Uint8Array }).bytes;
  };
  assert.deepEqual(stated(empty('Harmony One', 54), 59), bytesOf(empty('Harmony One EMEA', 59)));
  assert.deepEqual(stated(empty('Harmony 600 EMEA', 73), 71), bytesOf(empty('Harmony 600', 71)));
  assert.deepEqual(stated(empty('Harmony 700', 66), 66), bytesOf(empty('Harmony 700', 66)));
  // The control: a skin that is no printing of the document's model, and a model with one printing asked for another.
  for (const [json, skin] of [[empty('Harmony One', 54), 72], [empty('Harmony 650', 72), 73], [empty('Harmony 350', 104), 79]] as const) {
    assert.throws(() => buildFromRecipe(json, { builtAt: BUILT_AT, skin }), (error: unknown) => error instanceof RecipeError
      && /states skin \d+( or \d+)?, and skin \d+ was asked for/.test(error.message));
  }
});

test('a recipe\'s choices reach the Harmony One, and a reference recipe can say it states them all', () => {
  // Every choice and every setting stated at its default builds as none stated; one changed changes the bytes. The
  // One's screen light, Assistant at start and after an activity starts, tour, screen sounds, screen sensitivity and clock's hours are settings, named as the settings
  // name them, so the choices that carry them in the family's builders are no choices of a document's. So is the
  // screens' background, the setting BackgroundColour, which has no row and so is never listed as left to its default.
  const settingChoices = ['screenLightSeconds', 'startupAssistant', 'activityAssistant', 'welcomeTour', 'screenSounds', 'screenSensitivity', 'twelveHourClock', 'background'];
  const look = Object.fromEntries(Object.entries(ONE_CHOICES).filter(([name]) => !settingChoices.includes(name)));
  const atDefaults = {
    GlowTime: ONE_CHOICES.screenLightSeconds,
    startupAssistant: ONE_CHOICES.startupAssistant,
    activityAssistant: ONE_CHOICES.activityAssistant,
    welcomeTour: ONE_CHOICES.welcomeTour,
    screenSounds: ONE_CHOICES.screenSounds,
    screenSensitivity: ONE_CHOICES.screenSensitivity,
    TwelveHourClock: ONE_CHOICES.twelveHourClock,
  };
  const plain = bytesOf(empty('Harmony One', 54));
  const one = { ...(empty('Harmony One', 54) as object), version: 2, choices: look, settings: { ...atDefaults, BackgroundColour: ONE_CHOICES.background } };
  assert.deepEqual(bytesOf(one), plain);
  assert.notDeepEqual(bytesOf({ ...(empty('Harmony One', 54) as object), version: 2, settings: { GlowTime: 30 } }), plain);
  assert.throws(() => bytesOf({ ...(empty('Harmony One', 54) as object), choices: { screenLight: 30 } }), /makes no choice called screenLight/);
  assert.throws(() => bytesOf({ ...(empty('Harmony One', 54) as object), choices: { otherDeviceIcon: 'no-such-icon' } }), /has no icon of that name/);
  // A setting stated among the choices is a choice the family does not make, whatever its value: the settings' value
  // would otherwise win over it unseen. On the 650 it sits inside the choices' settings, refused as a member it lacks.
  const refusedWith = (message: string) => (error: unknown): boolean => error instanceof ComposeError && error.message === message;
  for (const name of settingChoices) {
    const stated = { ...(empty('Harmony One', 54) as object), choices: { [name]: ONE_CHOICES[name as keyof typeof ONE_CHOICES] } };
    assert.throws(() => bytesOf(stated), refusedWith(`the Harmony One makes no choice called ${name}`));
  }
  for (const name of ['glowTime', 'tiltSensor', 'remoteAssistant']) {
    const stated = { ...(empty('Harmony 650', 72) as object), choices: { settings: { [name]: false } } };
    assert.throws(() => bytesOf(stated), refusedWith(`settings has no ${name}`));
  }
  // What a recipe leaves to the defaults, by name: all of them, then none; a family that makes no choice names its
  // settings alone, the Touch's seven.
  assert.deepEqual(unstatedChoices(empty('Harmony One', 54)), [...Object.keys(look), ...Object.keys(atDefaults)].sort());
  assert.deepEqual(unstatedChoices({ ...(one as object), settings: {} }), Object.keys(atDefaults).sort());
  assert.deepEqual(unstatedChoices(one), []);
  // The 650 family's three in its settings and the rest in its choices' settings, as the references state them.
  const own: Record<string, unknown> = { ...OUR_FOUR_SLOT_CHOICES.settings };
  for (const name of ['glowTime', 'tiltSensor', 'remoteAssistant']) delete own[name];

  const now = { ...(empty('Harmony 650', 72) as object), version: 2, choices: { ...OUR_FOUR_SLOT_CHOICES, settings: own } };
  assert.deepEqual(unstatedChoices(now), ['GlowTime', 'RemoteAssistant', 'TiltSensor']);

  const stated = {
    ...now,
    settings: {
      GlowTime: 20,
      TiltSensor: true,
      RemoteAssistant: false,
    },
  };
  assert.deepEqual(unstatedChoices(stated), []);
  assert.deepEqual(unstatedChoices(empty('Harmony Touch', 99)), [
    'AccelFlag', 'EditLock', 'KeyBrightness', 'ScreenBrightness', 'ScreenLockFlag', 'ScreenTimeout', 'TwelveHourClock',
  ]);
});

/**
 * A made up account, John Doe's: the seven fields of Context a Harmony Touch reads, in the forms its checks take, and a
 * favourites address on a domain that resolves nowhere. Never a real account's, which stay in the lab.
 */
const JOHN_DOE = {
  context: {
    'AccountId-': '1000001', CountryCode: 'NL', Email: 'john.doe@example.com', HouseholdUserProfileUri: null,
    InstallerId: null, Language: 'en-GB', SetupSession: { Type: 0, SetupType: null },
  },
  tuning: { DeviceProfileUri: 'https://example.invalid/john-doe/favourites', ContentProfileKey: 1 },
} as const;

test('the Harmony Touch through the one build: its family\'s six documents of a document of version 2 and our background, with a made up account', () => {
  // The reference document, which carries every device's definition, so no archive is read.
  const json = JSON.parse(readFileSync(new URL('../references/touch-test.json', import.meta.url), 'utf8')) as unknown;
  const built = buildFromRecipe(json, { builtAt: BUILT_AT, account: JOHN_DOE as never });
  assert.equal(built.kind, 'documents');
  if (built.kind !== 'documents') return;
  const document = readTouchDocument(json);
  assert.deepEqual(built.documents, buildTouchDocuments(document, { archive: carriedCatalogue(document)!, account: JOHN_DOE as never }));
  const background = ourBackground();
  assert.deepEqual(built.pictures.map((p) => p.uri), [background.addresses.picture, background.addresses.twin]);
  assert.deepEqual(built.pictures[0]!.png, background.picture);
  // The account's own identifiers reach Context, and nothing builds without an account.
  assert.equal((built.documents.Context as unknown as Record<string, unknown>)['Email'], 'john.doe@example.com');
  assert.throws(() => buildFromRecipe(json, { builtAt: BUILT_AT }), /no account was given/);
});

test('a Harmony Touch\'s document of the earlier form, with a block of its own, is refused by the one build, naming the converter', () => {
  const earlier = JSON.parse(readFileSync(new URL('harmony-touch/touch-test-earlier-form.json', import.meta.url), 'utf8')) as unknown;
  assert.throws(() => buildFromRecipe(earlier, { builtAt: BUILT_AT, account: JOHN_DOE as never }),
    (error: unknown) => error instanceof RecipeError && /a Harmony Touch's own block, touch, the earlier form/.test(error.message) && /harmonyTouch\.describeTouchDocument/.test(error.message));
  // The control: the same document without its block reads, and stops only where an account is missing.
  const { touch: _touch, ...plain } = earlier as Record<string, unknown>;
  assert.throws(() => buildFromRecipe(plain, { builtAt: BUILT_AT }), /no account was given/);
});

test('a document that reached a Harmony Touch\'s build without the reader, carrying the earlier form\'s block, is refused by each of the three builds, naming the converter', () => {
  // A document of version 2 read as an application reads one, then given the block in code, as a cast would: the
  // reader never sees it, so the refusal has to sit where every build of a Touch passes, `touchSetupOfDocument`.
  const document = readTouchDocument(JSON.parse(readFileSync(new URL('../references/touch-test.json', import.meta.url), 'utf8')));
  const carried = { ...document, touch: { devices: [], activities: [], settings: {} } } as typeof document;
  const sources = { archive: carriedCatalogue(document)!, account: JOHN_DOE as never };
  const named = (error: unknown): boolean =>
    error instanceof RecipeError && /a Harmony Touch's own block, touch, the earlier form/.test(error.message) && /harmonyTouch\.describeTouchDocument/.test(error.message);
  assert.throws(() => touchSetupOfDocument(carried, sources.archive), named);
  assert.throws(() => buildTouchDocuments(carried, sources), named);
  assert.throws(() => HARMONY_TOUCH_FAMILY.build(carried, sources), named);
  // The control: the same document without the block goes through all three, the two builds to the same six.
  assert.equal(touchSetupOfDocument(document, sources.archive).setup.devices.length, 7);
  assert.deepEqual(HARMONY_TOUCH_FAMILY.build(document, sources), buildTouchDocuments(document, sources));
});

test('a build that says no throws ComposeError, the main entry\'s one refusal class, from a Harmony Touch\'s build and from every compiled family\'s', () => {
  // Each refusal below is thrown by a class of its family's own, which is why the test catches it by the one class an
  // application has, the main entry's `ComposeError`, and names the class it came as, so a family that went back to a
  // class of its own outside it fails here by name.
  const caught = (build: () => unknown): string => {
    try {
      build();
    } catch (error) {
      assert.ok(error instanceof ComposeError, `${String(error)} is no ComposeError`);
      assert.ok(!(error instanceof RecipeError) && !(error instanceof NotBuiltError), String(error));
      return `${error.constructor.name}: ${error.message}`;
    }
    return assert.fail('the build did not refuse');
  };
  const reference = (name: string): Record<string, unknown> =>
    JSON.parse(readFileSync(new URL(`../references/${name}.json`, import.meta.url), 'utf8')) as Record<string, unknown>;
  // The Harmony Touch's composer: a timeout of no seconds, which the remote's sleep timer does not hold.
  const touch = reference('touch-test');
  touch.settings = { ...(touch.settings as object), ScreenTimeout: 0 };
  assert.match(caught(() => buildFromRecipe(touch, { builtAt: BUILT_AT, account: JOHN_DOE as never })), /^ComposeRefusal: ScreenTimeout: 0 is outside 1 to 30/);
  // The Harmony One's shared assembly: a key no map of the One binds.
  const one = reference('one-test');
  (one.activities as { name: string; keys?: unknown }[]).find((activity) => activity.name === 'Muziek')!.keys = [{ key: 'Activities', action: { nothing: true } }];
  assert.match(caught(() => buildFromRecipe(one, { builtAt: BUILT_AT })), /^AssemblyError: .*Activities is no key the Harmony One's maps bind/);
  // A name the build cannot draw: a device's holding a letter our faces lack, W with a circumflex, which the build
  // judges before anything is composed and refuses in the words `check` lists it with, on the Harmony One and the
  // Harmony 650. A name only too wide is no refusal: the build cuts it short, the test below.
  for (const name of ['one-test', 'h650-test']) {
    const lacking = recipe.open(reference(name));
    const renamed = recipe.setDevice(lacking, lacking.devices[0]!.id!, { name: '\u0174ow' }).document;
    assert.equal(caught(() => buildFromRecipe(renamed, { builtAt: BUILT_AT })),
      'ComposeError: the build cannot draw the device \u0174ow\'s name: the letters its screens draw hold no \'\u0174\'', name);
  }
  // The Harmony One's own choices, and the Harmony 600, 650 and 700's, each a choice the family does not make.
  assert.match(caught(() => buildFromRecipe({ ...(empty('Harmony One', 54) as object), choices: { screenLight: 30 } }, { builtAt: BUILT_AT })), /^ComposeError: .*no choice called screenLight/);
  assert.match(caught(() => buildFromRecipe({ ...(empty('Harmony 650', 72) as object), choices: { screenLight: 30 } }, { builtAt: BUILT_AT })), /^ChoiceError: .*no choice called screenLight/);
  // The Harmony 300 and 350's: a device given no device key, which these remotes need for every device.
  const noScreen = reference('h350-test');
  const [first, ...rest] = noScreen.devices as { name: string; key?: unknown }[];
  const { key: _key, ...keyless } = first!;
  assert.match(caught(() => buildFromRecipe({ ...noScreen, devices: [keyless, ...rest] }, { builtAt: BUILT_AT })),
    new RegExp(`^ComposeError: device ${first!.name} states no device key`));
  // The control: a document that is not one, and a function not built, are the two other answers and no refusal of a
  // build, so an application tells the three apart by class.
  assert.throws(() => buildFromRecipe({ devices: [], activities: [] }, { builtAt: BUILT_AT }), (error: unknown) => error instanceof RecipeError && !(error instanceof ComposeError));
  assert.ok(!(new NotBuiltError('recipe.setLook') instanceof ComposeError));
});

test('a name too wide for its place is drawn cut short with two dots and reported where, the document keeping the whole name, on the Harmony 650 and the Harmony One', () => {
  const reference = (name: string): Record<string, unknown> =>
    JSON.parse(readFileSync(new URL(`../references/${name}.json`, import.meta.url), 'utf8')) as Record<string, unknown>;
  const named = (name: string, device: string, activity?: string): Recipe => {
    let document = recipe.open(reference(name));
    document = recipe.setDevice(document, document.devices[0]!.id!, { name: device }).document;
    if (activity !== undefined) document = recipe.setActivity(document, document.activities[0]!.id!, { name: activity }).document;
    return document;
  };
  // What a screen of the configuration draws, every text through its character map.
  const drawn = (bytes: Uint8Array): string[] => {
    const c = parse(bytes);
    return screenStrings(c, characterMap(c)).map((one) => one.text);
  };
  // What a Harmony One draws at a screen's title place, (6, 4): the device page's, the working screen's and the menus'.
  const titles = (bytes: Uint8Array): string[] => {
    const c = parse(bytes);
    return screenStrings(c, characterMap(c))
      .filter((one) => one.x === 6 && one.y === 4)
      .map((one) => one.text);
  };

  // The Harmony 650: Television is 71 pixels in the label font, wider than a corner's 59, and a device list's row is one
  // line in one font, so the row draws the longest start of it that fits, `Televis..`, on the idle list and on every
  // activity's own list. Its device page's title, which holds 103, draws it whole. The check lists nothing.
  // Read off the Harmony 650's shared document of names, `shared/h650-names.json`, whose television is named so, as
  // the toolkit names a device, and which holds one activity's name too wide beside it.
  const television = recipe.open(sharedDocument('h650-names'));
  assert.deepEqual(
    television.devices.map((one) => one.name)[0],
    named('h650-test', 'Television').devices.map((one) => one.name)[0],
  );
  assert.deepEqual(recipe.check(television).filter((one) => one.severity === 'error'), []);
  const four = sharedBuilt('h650-names');
  assert.deepEqual(four.cutNames.filter((one) => one.owner === 'device'), [
    { owner: 'device', id: 'd1', name: 'Television', place: 'device-list-row', drawn: ['Televis..'] },
    // Help's question about the device, which leaves the name less room than a row does.
    { owner: 'device', id: 'd1', name: 'Television', place: 'help-question', drawn: ['Televi..'] },
  ]);
  const fourTexts = drawn(four.bytes);
  assert.ok(fourTexts.includes('Televis..'), 'the row draws the name cut short');
  assert.ok(fourTexts.includes('Television'), 'the device page\'s title draws it whole');
  // The document keeps the whole name, and so does our record in the configuration.
  assert.equal(television.devices[0]!.name, 'Television');
  assert.equal(four.record?.devices[0]?.name, 'Television');

  // The Harmony One: twenty A's are a device's name wider than its device list row, than its device page's title and
  // than a line of its help's questions, and an activity's name wider than its start up screen with "Starting" before
  // it, its working screen's title and its menu row. The device page's title holds 120 pixels from its place, where the
  // strip along the top begins, so it draws fourteen A's and the dots. The activity's name is drawn as one text on its
  // start up screen, its working screen's title, its menu row and the titles of its own help, which take the working
  // screen's, cut where any of them cuts it, here the menu row's line of 101 pixels, so a reader still finds the
  // activity by the text its screens agree on, and no place draws the twenty A's whole.
  const long = 'A'.repeat(20);
  const one = buildFromRecipe(named('one-test', long, long), { builtAt: BUILT_AT });
  assert.equal(one.kind, 'configuration');
  if (one.kind !== 'configuration') return;
  const title = 'A'.repeat(14) + '..';
  const activity = 'A'.repeat(10) + '..';
  assert.deepEqual(one.cutNames, [
    { owner: 'device', id: 'd1', name: long, place: 'device-page-title', drawn: [title] },
    { owner: 'device', id: 'd1', name: long, place: 'device-list-row', drawn: ['A'.repeat(10) + '..'] },
    { owner: 'activity', id: 'a1', name: long, place: 'start-up-screen', drawn: [`Starting ${activity}`] },
    { owner: 'activity', id: 'a1', name: long, place: 'working-screen-title', drawn: [activity] },
    { owner: 'activity', id: 'a1', name: long, place: 'activity-menu-row', drawn: [activity] },
    { owner: 'device', id: 'd1', name: long, place: 'help-question', drawn: ['Is the', 'A'.repeat(18) + '..', 'off?'] },
  ]);
  const oneTexts = drawn(one.bytes);
  for (const text of [title, 'A'.repeat(10) + '..', `Starting ${activity}`, activity, 'A'.repeat(18) + '..']) {
    assert.ok(oneTexts.includes(text), text);
  }
  assert.ok(!oneTexts.includes(long), 'no place draws the twenty A\'s whole');
  assert.ok(titles(one.bytes).includes(title), 'the device page\'s title draws them cut short');
  assert.deepEqual(one.record?.activities.map((each) => each.name).slice(0, 1), [long]);

  // The Harmony One's names a person gives, off its shared document of names, `shared/one-names.json`: the
  // television, Woonkamertelevisie beneden, is wider than its device page's title and its device list row, and drawn
  // cut short at both; the plasma, Slaapkamertelevisie, fits its page's title and is wider than a row, so the title
  // draws it whole and only its row is reported, which is the control on the title; and the films activity, Films in
  // de woonkamer boven, is cut where its screens draw it. No name a person gives reaches Help's question, which the
  // twenty A's above do, so they stay a build of their own.
  const names = sharedBuilt('one-names');
  const films = 'Films in de woonk..';
  assert.deepEqual(names.cutNames, [
    { owner: 'device', id: 'd1', name: 'Woonkamertelevisie beneden', place: 'device-page-title', drawn: ['Woonkamertelevisie be..'] },
    { owner: 'device', id: 'd1', name: 'Woonkamertelevisie beneden', place: 'device-list-row', drawn: ['Woonkamertelevi..'] },
    { owner: 'device', id: 'd2', name: 'Slaapkamertelevisie', place: 'device-list-row', drawn: ['Slaapkamertelevi..'] },
    { owner: 'activity', id: 'a2', name: 'Films in de woonkamer boven', place: 'start-up-screen', drawn: [`Starting ${films}`] },
    { owner: 'activity', id: 'a2', name: 'Films in de woonkamer boven', place: 'working-screen-title', drawn: [films] },
    { owner: 'activity', id: 'a2', name: 'Films in de woonkamer boven', place: 'activity-menu-row', drawn: [films] },
  ]);
  assert.ok(titles(names.bytes).includes('Woonkamertelevisie be..'), 'the television\'s page title draws its name cut short');
  assert.ok(titles(names.bytes).includes('Slaapkamertelevisie'), 'the plasma\'s page title draws its name whole');
  assert.ok(!drawn(names.bytes).includes('Woonkamertelevisie beneden'), 'no place draws the television\'s name whole');
  assert.equal(names.record?.devices[0]?.name, 'Woonkamertelevisie beneden');

  // The control: a name that fits every place is drawn whole and reported nowhere, on the test setup as its
  // reference builds it; and in the shared document every name but its two too wide ones.
  assert.deepEqual(referenceBuilt('h650-test').cutNames, []);
  assert.deepEqual([...new Set(four.cutNames.map((one) => one.name))], ['Television', 'Films in de woonkamer boven']);
});

test('what is missing answers in one of two classes on every model: a build not built yet, or a source the caller did not give', () => {
  // Not built: the Harmony 885's family builds nothing from a recipe yet; a key a recipe chooses for an activity is
  // not built on the Harmony 300 and 350, whose activity has no map, where a device's key is; and a held press is
  // built on no compiled family, the Harmony 650 standing for the families that do build a chosen key.
  assert.throws(() => buildFromRecipe(empty('Harmony 885', 17), { builtAt: BUILT_AT }),
    (error: unknown) => error instanceof NotBuiltError && error.contract === 'buildFromRecipe for the Harmony 880 and 885');
  for (const [name, owner, press] of [['h650-test', 'devices', 'held'], ['h350-test', 'activities', 'short']] as const) {
    const keyed = JSON.parse(readFileSync(new URL(`../references/${name}.json`, import.meta.url), 'utf8')) as Record<typeof owner, { keys?: unknown }[]>;
    keyed[owner][0]!.keys = [{ key: 'VolumeUp', press, action: { nothing: true } }];
    assert.throws(() => buildFromRecipe(keyed, { builtAt: BUILT_AT }), (error: unknown) => error instanceof NotBuiltError, name);
  }
  // A missing source: a device that carries no definition, built with no archive, on a model of every kind. The class
  // is the one "no account was given" answers with, and the message names the device and what to give.
  for (const name of ['one-test', 'h650-test', 'h350-test', 'touch-test']) {
    const bare = JSON.parse(readFileSync(new URL(`../references/${name}.json`, import.meta.url), 'utf8')) as { devices: { name: string; device: string; definition?: unknown }[] };
    const first = bare.devices[0]!;
    delete first.definition;
    assert.throws(() => buildFromRecipe(bare, { builtAt: BUILT_AT, account: JOHN_DOE as never }),
      (error: unknown) => error instanceof RecipeError && !(error instanceof ComposeError)
        && error.message === `${first.name} carries no definition of ${first.device}, and no archive was given to build it from`, name);
  }
  // The Touch's account is the other source, and it answers in the same class.
  const touch = JSON.parse(readFileSync(new URL('../references/touch-test.json', import.meta.url), 'utf8')) as unknown;
  assert.throws(() => buildFromRecipe(touch, { builtAt: BUILT_AT }), (error: unknown) => error instanceof RecipeError && /no account was given/.test(error.message));
});

/**
 * **A build its remote has no room for is refused, and the check lists it in the same words where it is asked to
 * build.** On the Harmony 600, 650, 665 and 700 each subscreen is drawn in a colour of its own, and each colour costs a
 * whole screen picture and its parts, about 53000 bytes, so the test setup with twenty four subscreens on the Denon,
 * each in a colour stated apart, builds past the 650's room, measured at 1954729 bytes with our record left out
 * against 1900544. Before the build judged its size it handed those bytes on, and only the write rail at the remote
 * refused them. The room is the rail's own, `CONFIG_REGION_BASE` and `WRITABLE_CEILING`, imported here rather than
 * typed. **The control**: the check given no sources to build with lists no problem at all, so the document passes
 * every other judgement and the size is the one thing wrong with it, and the check builds only when it is asked to.
 */
test('a document its remote has no room for is refused by the build and listed by the check in the same words, naming the size built and the room, on the Harmony 650', slow(), () => {
  const json = JSON.parse(readFileSync(new URL('../references/h650-test.json', import.meta.url), 'utf8')) as {
    version: number; devices: { name: string; screen?: unknown[]; subscreens?: unknown[] }[];
  };
  const denon = json.devices.find((device) => device.name === 'Denon')!;
  const commands = ['InputCbl/Sat', 'InputGame1', 'InputMediaPlayer', 'InputBluetooth', 'InputBlu-ray', 'InputAux1', 'InputTuner', 'ModeMovie', 'ModeMusic', 'ModeStereo'];
  // Twenty four colours, each dark enough for the white text the screens draw on it and each its own.
  const subscreens = Array.from({ length: 24 }, (_, k) => ({
    name: `S${k}`,
    screen: [{ device: 'Denon', command: commands[k % commands.length] }],
    colour: `#${(0x101010 + k * 0x050301).toString(16).padStart(6, '0')}`,
  }));
  denon.subscreens = subscreens;
  denon.screen = [{ device: 'Denon', command: 'Mute' }, ...subscreens.map((one) => ({ subscreen: one.name }))];
  json.version = 2;
  const document = recipe.open(json);
  const room = (WRITABLE_CEILING[14] as number) - (CONFIG_REGION_BASE[14] as number);
  const words = /^the document builds to (\d+) bytes for the Harmony 650, which has room for (\d+) bytes of configuration$/;

  // The control: nothing else is wrong, and without the sources to build with the size is not judged.
  assert.deepEqual(recipe.check(document), []);

  const listed = recipe.check(document, { build: { builtAt: BUILT_AT } });
  assert.equal(listed.length, 1, JSON.stringify(listed));
  assert.equal(listed[0]!.severity, 'error');
  assert.equal(listed[0]!.code, 'over-limit');
  assert.deepEqual(listed[0]!.place, { kind: 'document' });
  const said = words.exec(listed[0]!.message);
  assert.ok(said !== null, listed[0]!.message);
  assert.ok(Number(said[1]) > room, said[1]);
  assert.equal(Number(said[2]), room);

  assert.throws(
    () => buildFromRecipe(document, { builtAt: BUILT_AT }),
    (error: unknown) => error instanceof ComposeError && error.message === listed[0]!.message,
  );
});
