/**
 * **A device made of learned commands, built for every release model and taken over again**: a television the
 * catalogue does not know, `recipe.learnedDevice`, added to each model's test setup of the references and built for
 * it, its keys and screen as each family gives a device of its kind, and a takeover of the build reading it back as a
 * learned device. The toolkit's own half, the definition, the refusals, our record's content and the library, is
 * `test/recipe/learneddevice.test.ts`; what Logitech's client asks and names is that file's header.
 *
 * **The device**: Acme X1, Logitech's type 1, a television, switched by one button and with two inputs each reached by
 * a button of its own, as the client asks it, with the eight commands below, every code learned pulses at 36700 hertz,
 * a carrier no other record of the references holds, each a header and cells of its own so no two codes are alike. On
 * the Harmony 300 and 350, which hold eight devices and the test setup eight, the long press Knoll makes room and its
 * device key goes to the television.
 *
 * **What is claimed, per model**, each measured on its build and stated here as the count it is:
 *
 * 1. **Its codes**: every command the family builds is a class 1 record at the device's carrier in its own infrared
 *    group, and reads back off the build as the pulses given, `beginTakeover`. The Harmony One and the 600, 650, 665
 *    and 700 build all eight in nine records, the power command a second time as the code its power sends; the Harmony
 *    300 and 350 build the six a key or the power sends in six, since no activity uses the television and so nothing
 *    switches it to an input.
 * 2. **Its keys and screen in device mode**, as each family gives a device of its kind: on the screen families the
 *    volume, mute, channel and menu keys send their commands and the screen holds `Power Toggle` and the inputs, the
 *    power toggle first where the catalogue's power commands go, the client's name with its space listed beside the
 *    catalogue's, `SCREEN_FIRST` in `compose/devicemode.ts`; the One's screen draws an input's
 *    command name whole and the 600, 650, 665 and 700 split it at its word, `Input HDMI1`. On the Harmony 300 and 350
 *    the power key sends the power command too, and those remotes have no screen.
 * 3. **The takeover reads it back as a learned device**: the record of ours names it learned with its maker, model and
 *    kind, `TakeoverDevice.learned`, and offers no catalogue device; finished with no choice, the document's device is
 *    learned again, `learned/0` with the source `learned`, Acme X1 of type 1, and the toolkit's summary says so. Its
 *    codes are kept and marked as read off a configuration, since the record says where the device came from and
 *    nothing of each code. **The control**: the same document built without our record is taken over as a device kept
 *    on the remote's codes, `configuration/<n>`, with no maker, model or kind of its own.
 * 4. **A code kept from a configuration is not a learned one**: the toolkit's summary calls Old TV learned and none of
 *    the setup's other devices, all taken over on codes held as pulses; and in the control no device and no command of
 *    the television is learned. It called every one learned while it counted any code held as pulses, so a whole setup
 *    taken over from a remote read as learned devices.
 *
 * **On the Harmony Touch**, whose remote is given documents and carries no record of ours: the device's documents name
 * its maker, model and kind, its power with the client's power toggle, spelt `PowerToggle` as the catalogue spells it, its inputs with `InputHDMI1` and `InputHDMI2`,
 * and every command as a raw code with no key code, the form a Touch plays a learned code in. A takeover keeps all
 * eight as codes held as pulses and states the maker, model and kind, and **cannot say the device was learned**: the
 * documents carry nothing that says so, and a source is never guessed. **The control**: one raw code broken
 * so the remote's engine would not read it is the one code the takeover does not keep, and the button the family gives
 * that command the one field of the device it does not state.
 *
 * **The tiers**, by a measurement of one run of this file alone: a case took 9 seconds on the Harmony One, 16 on the
 * 600 and 32 to 36 on the 650, 665 and 700, and under a second on the 300, 350 and Touch. The 600, 665 and 700 run in
 * the slow tier, their family's case running every day on the 650, and so do the controls but the One's.
 *
 * **What a family refuses**: the Harmony 300 and 350 build a device of a kind no compile of theirs has shown only once
 * a compile shows whether Logitech stores the digit copies for it, `DIGIT_COPIES_BY_TYPE`, so a learned game console,
 * type 9, is not built yet, naming its type. The television of the claims above is the control.
 *
 * **On captures from the lab**, where the lab is present: the same device made of three codes the bench Harmony 650
 * learned off original remotes, filed as the lab's learns, built for the Harmony 650, the unit they were learned on, and
 * read back off the build as each capture's code. The names given them here are the test's; the captures are the
 * Mutes of the KPN box, the LG television and the Denon receiver, three whole captures, where the learns of other
 * commands filed beside them were refused and hold no capture.
 *
 * **What is not claimed**: that any remote sends the device's codes, switches it or shows its screen, which a run on a
 * unit shows and none has.
 *
 * **Which architectures**: the builds of the Harmony One's family, the 600, 650, 665 and 700's, the 300 and 350's and
 * the Harmony Touch's, each on its own models' test setups.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { require_, skipUnless, slow } from '@freeharmony-sdk/lab';

import '../../src/support/resources.node.ts';
import {
  beginTakeover,
  buildFromRecipe,
  finishTakeover,
  NotBuiltError,
  parse,
  recipe,
  type Container,
  type Recipe,
  type RecipeModel,
} from '../../src/node.ts';
import { irCarrier, irClass, irGroups } from '../../src/internal.ts';
import { pulsesOfRun, type RecipeLearnedCode } from '../../src/recipe/recipe.ts';
import type { LearnedCapture } from '../../src/recipe/learning.ts';
import type { Takeover, TakeoverDevice } from '../../src/recipe/takeover.ts';
import { onAnotherModel, referenceCutTo } from '../references/shared.ts';

const REFERENCES = new URL('../references/', import.meta.url);
const BUILT_AT = '2026-12-04T12:00:00';
const ACCOUNT = JSON.parse(readFileSync(new URL('john-doe-account.json', REFERENCES), 'utf8')) as never;

/** The carrier every code of the device is learned at, and the record's period at it, `floor(1e9 / 36700)`. */
const CARRIER_HZ = 36700;
const PERIOD_NS = 27247;

/** The device's commands in the order given: what the client asks first, then four a person teaches after. */
const COMMANDS = ['PowerToggle', 'InputHDMI1', 'InputHDMI2', 'Mute', 'VolumeUp', 'VolumeDown', 'ChannelUp', 'Menu'];

/** A code of its own for the command at `k`: a header and four cells, the second cell longer for each later command. */
function codeOf(k: number): RecipeLearnedCode {

  return recipe.codeOfCapture({
    carrierHz: CARRIER_HZ,
    durations: [9000, 4500, 560, 560 + 120 * (k + 1), 560, 1690, 560],
    cutInAFlash: false,
  });

}

/** The television, its commands given `codes`, by default the ones above. */
function television(codes: Readonly<Record<string, RecipeLearnedCode>> = Object.fromEntries(COMMANDS.map((name, k) => [name, codeOf(k)]))) {

  return recipe.learnedDevice({
    name: 'Old TV',
    manufacturer: 'Acme',
    model: 'X1',
    type: 1,
    power: 'toggle',
    inputs: { way: 'discrete', names: ['HDMI1', 'HDMI2'] },
    commands: codes,
  });

}

/** A model's test setup and what it takes to add one device to it. */
interface Setup {
  readonly name: string;
  readonly reference: string;
  readonly model?: RecipeModel;
  /** A device taken out first to make room, on a model whose test setup holds as many as it takes. */
  readonly makeRoom?: string;
  /**
   * The activities the setup is cut to before the television is added, with the devices those use. The claims are
   * about the one device added, beside devices of the catalogue, so a setup of one activity holds them as the whole
   * one does and builds in a third of the time.
   */
  readonly cutTo?: readonly string[];
  /** The commands its build holds, in the order given. */
  readonly built: readonly string[];
  /**
   * The records its build holds at the device's carrier: the screen families store the power command a second time, as
   * the code its power sends, `TakeoverDevice.power`, beside the one its screen sends.
   */
  readonly records: number;
  /** Whether its cases run in the slow tier only, a family whose case another model of it runs every day. */
  readonly slow?: boolean;
  /** The labels of the device's own screen, in its order; `none` on a remote with no screen. */
  readonly screen: readonly string[] | 'none';
  /** The commands its device mode keys send, sorted. */
  readonly keys: readonly string[];
}

const SCREEN_KEYS = ['ChannelUp', 'Menu', 'Mute', 'VolumeDown', 'VolumeUp'];
const FOUR_SLOT_SCREEN = ['Power Toggle', 'Input HDMI1', 'Input HDMI2'];

const SETUPS: readonly Setup[] = [
  { name: 'Harmony One', reference: 'one-test', built: COMMANDS, records: 9, screen: ['PowerToggle', 'InputHDMI1', 'InputHDMI2'], keys: SCREEN_KEYS },
  { name: 'Harmony 600', reference: 'h600-five', cutTo: ['TV kijken'], built: COMMANDS, records: 9, screen: FOUR_SLOT_SCREEN, keys: SCREEN_KEYS, slow: true },
  { name: 'Harmony 650', reference: 'h650-test', cutTo: ['TV kijken'], built: COMMANDS, records: 9, screen: FOUR_SLOT_SCREEN, keys: SCREEN_KEYS },
  { name: 'Harmony 665', reference: 'h665-test', cutTo: ['TV kijken'], built: COMMANDS, records: 9, screen: FOUR_SLOT_SCREEN, keys: SCREEN_KEYS, slow: true },
  { name: 'Harmony 700', reference: 'h700-test-bright', cutTo: ['TV kijken'], built: COMMANDS, records: 9, screen: FOUR_SLOT_SCREEN, keys: SCREEN_KEYS, slow: true },
  {
    name: 'Harmony 350',
    reference: 'h350-test',
    makeRoom: 'Knoll',
    built: ['PowerToggle', 'Mute', 'VolumeUp', 'VolumeDown', 'ChannelUp', 'Menu'],
    records: 6,
    screen: 'none',
    keys: ['ChannelUp', 'Menu', 'Mute', 'PowerToggle', 'VolumeDown', 'VolumeUp'],
  },
  {
    name: 'Harmony 300',
    reference: 'h350-test',
    model: { name: 'Harmony 300', skin: 79 },
    makeRoom: 'Knoll',
    built: ['PowerToggle', 'Mute', 'VolumeUp', 'VolumeDown', 'ChannelUp', 'Menu'],
    records: 6,
    screen: 'none',
    keys: ['ChannelUp', 'Menu', 'Mute', 'PowerToggle', 'VolumeDown', 'VolumeUp'],
  },
];

/** A model's test setup with the television added last, on the device key of the device that made room for it. */
function withTelevision(setup: Setup, device = television()): Recipe {

  let document = recipe.open(JSON.parse(readFileSync(new URL(`${setup.reference}.json`, REFERENCES), 'utf8')));

  // The Harmony 350's setup as a Harmony 300's, with the four favourite channels its European keypad has keys for, cut
  // first, since the 300's maps are worked out from a build, which refuses a fifth.
  if (setup.model?.name === 'Harmony 300') document = { ...document, favourites: [{ device: 'KPN', channels: ['1', '2', '3', '666'] }] };

  if (setup.model !== undefined) document = onAnotherModel(document, setup.model);

  if (setup.cutTo !== undefined) document = referenceCutTo(document, setup.cutTo);

  const room = setup.makeRoom === undefined ? undefined : document.devices.find((one) => one.name === setup.makeRoom)!;

  if (room !== undefined) document = recipe.remove(document, { device: room.id! }).document;

  document = recipe.addDevice(document, device).document;

  if (room?.key !== undefined) document = recipe.setDevice(document, document.devices.at(-1)!.id!, { deviceKey: room.key }).document;

  return document;

}

/** `document` built for its remote, with our record or without it, as a container. */
function built(document: Recipe, record = true): Container {

  const made = buildFromRecipe(document, {
    builtAt: BUILT_AT,
    account: ACCOUNT,
    record,
  });

  assert.equal(made.kind, 'configuration');

  return parse((made as { bytes: Uint8Array }).bytes);

}

/** A run of a code held as pulses as the lamp plays it, two of one kind side by side joined. */
function playedRun(run: readonly number[]): number[] {

  const durations: number[] = [];
  let mark: boolean | undefined;

  for (const pulse of pulsesOfRun(run)) {
    if (pulse.mark === mark) durations[durations.length - 1]! += pulse.us;
    else durations.push(pulse.us);

    mark = pulse.mark;
  }

  return durations;

}

/** The command among `codes` each stored code of `device` plays, by its place among the stored codes. */
function commandsOfStored(device: TakeoverDevice, codes: Readonly<Record<string, RecipeLearnedCode>>): Map<number, string> {

  const named = new Map<number, string>();

  for (const [at, stored] of device.stored.entries()) {

    if (stored.kept === undefined) continue;

    const played = JSON.stringify(playedRun(stored.kept.learned));
    const command = Object.keys(codes).find((name) => JSON.stringify(playedRun(codes[name]!.learned)) === played);

    if (command !== undefined) named.set(at, command);

  }

  return named;

}

/** The television in a takeover, by the name the remote shows. */
const televisionOf = (takeover: Takeover): TakeoverDevice => takeover.devices.find((one) => one.name === 'Old TV')!;

for (const setup of SETUPS) {

  test(`${setup.name}: a learned television builds its codes at their carrier, its keys and screen as the family gives a television, and is taken over as a learned device again`, setup.slow === true ? slow() : {}, () => {

    const document = withTelevision(setup);
    const c = built(document);

    // 1. Every record at the device's carrier is a class 1 record of the device's own group.
    const records = (irGroups(c) ?? []).flatMap((group, g) => group.addresses
      .filter((address) => irCarrier(c, address)?.periodNs === PERIOD_NS)
      .map((address) => ({ g, kind: irClass(c, address) })));

    assert.equal(records.length, setup.records);
    assert.equal(new Set(records.map((one) => one.g)).size, 1);
    assert.ok(records.every((one) => one.kind === 1));

    const takeover = beginTakeover(c);
    const tv = televisionOf(takeover);
    const codes = Object.fromEntries(COMMANDS.map((name, k) => [name, codeOf(k)]));
    const named = commandsOfStored(tv, codes);

    assert.deepEqual([...new Set(named.values())].sort(), [...setup.built].sort());

    // 2. Device mode: what its keys send and what its screen holds.
    assert.notEqual(tv.keys, 'not-read');

    const keys = (tv.keys as readonly { steps: readonly { code?: number }[] }[])
      .flatMap((key) => key.steps.flatMap((step) => (step.code === undefined ? [] : [named.get(step.code)])))
      .filter((command): command is string => command !== undefined);

    assert.deepEqual([...new Set(keys)].sort(), setup.keys);
    assert.deepEqual(tv.screen === 'none' ? 'none' : (tv.screen as readonly { label: string }[]).map((entry) => entry.label), setup.screen);

    // 3. Read back as learned: the record names it so and offers no catalogue device.
    assert.deepEqual(tv.learned, { manufacturer: 'Acme', model: 'X1', type: 1 });
    assert.equal(tv.catalogue, undefined);

    const done = finishTakeover(takeover, { model: document.model, devices: [] });
    const back = done.document.devices.find((one) => one.name === 'Old TV')!;

    assert.equal(back.device, 'learned/0');
    assert.equal(back.definition?.source, 'learned');
    assert.equal(back.definition?.record['manufacturer'], 'Acme');
    assert.equal(back.definition?.record['model'], 'X1');
    assert.equal(back.definition?.record['deviceType'], 1);
    // Old TV alone: the setup's other devices come back on codes kept from the build, which are not learned ones.
    assert.deepEqual(recipe.devices(done.document).filter((one) => one.learned).map((one) => one.name), ['Old TV']);
    assert.equal(Object.keys(back.commands ?? {}).length, setup.built.length);
    assert.ok(Object.values(back.commands ?? {}).every((command) => command.code?.source === 'configuration'));

  });

  test(`${setup.name}: the control, built without our record, the television is taken over as a device kept on the remote's codes`, setup.name === 'Harmony One' ? {} : slow(), () => {

    const document = withTelevision(setup);
    const takeover = beginTakeover(built(document, false));
    const tv = televisionOf(takeover);

    assert.equal(tv.learned, undefined);

    const done = finishTakeover(takeover, { model: document.model, devices: [] });
    const back = done.document.devices.find((one) => one.name === 'Old TV')!;

    assert.match(back.device, /^configuration\/\d+$/);
    assert.equal(back.definition?.source, 'configuration');
    assert.equal(back.definition?.record['deviceType'], 0);

    // 4. Codes kept from a configuration are not learned ones: every device taken over here holds its codes as pulses
    // read off the build, and the toolkit calls none of them learned, nor any command of the television.
    const summaries = recipe.devices(done.document);

    assert.deepEqual(summaries.filter((one) => one.learned).map((one) => one.name), []);
    assert.ok(Object.values(back.commands ?? {}).every((command) => command.code !== undefined && 'learned' in command.code));
    assert.deepEqual(recipe.commands(done.document, back.id!).filter((one) => one.learned).map((one) => one.name), []);

  });

}

test('Harmony 350: a learned game console, a kind no compile of the family shows, is not built yet, naming its type', () => {

  const console_ = recipe.learnedDevice({
    name: 'Old TV',
    manufacturer: 'Acme',
    model: 'G1',
    type: 9,
    power: 'toggle',
    commands: { 'PowerToggle': codeOf(0), Menu: codeOf(1) },
  });
  const document = withTelevision(SETUPS.find((one) => one.name === 'Harmony 350')!, console_);

  assert.throws(
    () => buildFromRecipe(document, { builtAt: BUILT_AT, account: ACCOUNT }),
    (error: unknown) => error instanceof NotBuiltError && /a device of Logitech's type 9/.test(error.message),
  );

});

test('Harmony Touch: the documents state the learned television\'s maker, model, kind, the client\'s power and input commands and raw codes; a takeover keeps every code, and one raw code broken is the one not kept', () => {

  let document = recipe.open(JSON.parse(readFileSync(new URL('touch-test.json', REFERENCES), 'utf8')));

  document = recipe.addDevice(document, television()).document;

  const made = buildFromRecipe(document, { builtAt: BUILT_AT, account: ACCOUNT });

  assert.equal(made.kind, 'documents');

  const documents = (made as { documents: Record<string, unknown> }).documents as {
    DeviceList: { DevicesWithFeatures: { Device: Record<string, unknown>; DeviceFeatures: Record<string, unknown>[]; Commands: Record<string, unknown>[] }[] };
  };
  const tv = documents.DeviceList.DevicesWithFeatures.find((one) => one.Device['Name'] === 'Old TV')!;
  const power = tv.DeviceFeatures.find((one) => one['__type'] === 'PowerFeature')!;
  const inputs = tv.DeviceFeatures.find((one) => one['__type'] === 'InputFeature')!;

  assert.equal(tv.Device['Manufacturer'], 'Acme');
  assert.equal(tv.Device['Model'], 'X1');
  assert.equal(tv.Device['DeviceType'], 1);
  assert.equal(power['PowerOnDelay'], 3500);
  assert.deepEqual((power['PowerToggleActions'] as { IRCommandName: string }[]).map((one) => one.IRCommandName), ['PowerToggle']);
  assert.deepEqual((inputs['Inputs'] as { Actions: { IRCommandName: string }[] }[]).map((one) => one.Actions[0]!.IRCommandName), ['InputHDMI1', 'InputHDMI2']);
  assert.deepEqual(tv.Commands.map((one) => one['Name']).sort(), [...COMMANDS].sort());
  assert.ok(tv.Commands.every((one) => one['KeyCode'] === null && typeof one['Raw'] === 'string' && (one['Raw'] as string).startsWith('F')));

  const takeover = beginTakeover({ kind: 'documents', model: document.model.name, documents });
  const taken = televisionOf(takeover);

  assert.deepEqual(taken.named, { manufacturer: 'Acme', model: 'X1', type: 'Television' });
  assert.equal(taken.learned, undefined);

  const done = finishTakeover(takeover, { model: document.model, devices: [] });
  const index = takeover.devices.indexOf(taken);
  const back = done.document.devices.find((one) => one.name === 'Old TV')!;

  assert.deepEqual(done.left.filter((one) => 'device' in one && one.device === index), []);
  assert.deepEqual(Object.keys(back.commands ?? {}).sort(), [...COMMANDS].sort());
  assert.equal(back.definition?.source, 'configuration');
  assert.equal(back.definition?.record['deviceType'], 1);

  // Each kept code plays what was given, its first run, which is all a Touch plays of a learned code.
  for (const [k, name] of COMMANDS.entries()) {
    const code = back.commands![name]!.code as RecipeLearnedCode;

    assert.deepEqual(playedRun(code.learned), playedRun(codeOf(k).learned), name);
  }

  // The control: Mute's raw code made one the engine stops reading at its start. Mute's is the one code not kept, and
  // the button the family puts Mute on, the key VolumeMute, is then the one field of the device not stated.
  const broken = structuredClone(documents);
  const brokenTv = broken.DeviceList.DevicesWithFeatures.find((one) => one.Device['Name'] === 'Old TV')!;
  const mute = brokenTv.Commands.findIndex((one) => one['Name'] === 'Mute');

  brokenTv.Commands[mute]!['Raw'] = 'X';

  const again = beginTakeover({ kind: 'documents', model: document.model.name, documents: broken });
  const notKept = finishTakeover(again, { model: document.model, devices: [] }).left.filter((one) => 'device' in one && one.device === index);

  assert.deepEqual(notKept, [
    { left: 'field-not-stated', device: index, field: 'button VolumeMute' },
    { left: 'code-not-kept', device: index, code: mute },
  ]);

});

/** A capture as the lab's learn page filed it. */
function filed(name: string): LearnedCapture {
  return (JSON.parse(new TextDecoder().decode(require_(name))) as { capture: LearnedCapture }).capture;
}

const FILED = {
  'PowerToggle': 'h650_learn_kpn_mute_1',
  Mute: 'h650_learn_lg_mute_1',
  VolumeUp: 'h650_learn_denon_mute_1',
} as const;

test('Harmony 650: the device made of three codes the bench unit learned off original remotes builds them and is read back as each capture\'s code', skipUnless(...Object.values(FILED)), () => {

  const codes = Object.fromEntries(Object.entries(FILED).map(([name, file]) => [name, recipe.codeOfCapture(filed(file))]));
  const device = recipe.learnedDevice({
    name: 'Old TV',
    manufacturer: 'Acme',
    model: 'X1',
    type: 1,
    power: 'toggle',
    commands: codes,
  });
  const document = withTelevision(SETUPS.find((one) => one.name === 'Harmony 650')!, device);
  const takeover = beginTakeover(built(document));
  const tv = televisionOf(takeover);

  assert.deepEqual([...new Set(commandsOfStored(tv, codes).values())].sort(), Object.keys(FILED).sort());
  assert.deepEqual(tv.learned, { manufacturer: 'Acme', model: 'X1', type: 1 });

});

/**
 * **A device whose own screen would show nothing**: an amplifier taught only its Mute and its two volume commands, no
 * power, each taken by a hard key on both screen families, so the device's page has no entry, which neither family's
 * build composes; it stopped in the middle of composing, "a device page has at least one row" on the Harmony One and "a
 * device mode needs at least one command on its screen" on the Harmony 650, while the check said nothing. The check
 * and the build now refuse it alike, naming the device, `devicePageLabelRefusals`. The control: the same amplifier
 * taught its power toggle too builds, the power toggle on its screen.
 */
function amplifier(power: 'none' | 'toggle') {

  const names = [...(power === 'toggle' ? ['PowerToggle'] : []), 'Mute', 'VolumeUp', 'VolumeDown'];

  return recipe.learnedDevice({
    name: 'Old Amp',
    manufacturer: 'Acme',
    model: 'A1',
    type: 4,
    power,
    commands: Object.fromEntries(names.map((name, k) => [name, codeOf(k)])),
  });

}

for (const reference of ['one-empty', 'h650-empty']) {
  test(`${reference}: a learned device whose every command a key takes is refused by the check and the build alike, naming it; taught its power toggle too, it builds`, () => {

    const empty = recipe.open(JSON.parse(readFileSync(new URL(`${reference}.json`, REFERENCES), 'utf8')));
    const bare = recipe.addDevice(empty, amplifier('none')).document;
    const problems = recipe.check(bare).filter((one) => one.severity === 'error');

    assert.deepEqual(problems.map((one) => [one.code, one.place]), [['not-on-this-model', { kind: 'device', device: bare.devices[0]!.id }]]);
    assert.match(problems[0]!.message, /^device Old Amp's own screen would show nothing/);
    assert.throws(() => built(bare), /device Old Amp's own screen would show nothing/);

    const powered = recipe.addDevice(empty, amplifier('toggle')).document;

    assert.deepEqual(recipe.check(powered).filter((one) => one.severity === 'error'), []);
    assert.ok(built(powered).length > 0);

  });
}
