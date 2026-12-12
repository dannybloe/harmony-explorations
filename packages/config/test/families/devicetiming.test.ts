/**
 * **A device's delays and its repeat count, stated in a document, built and read back**, `devices[].timing`.
 * A compiled family's build reads each member it keeps a place for, `Family.buildsTiming`,
 * over the catalogue's, and a takeover states the members the compile holds other values of.
 *
 * **What is claimed.**
 *
 * 1. **A stated delay reaches the configuration, and nothing else moves.** On the test setup of each compiled family a
 *    release builds, the Harmony 650's, the Harmony One's and the Harmony 350's, the plasma's delays are stated, and the
 *    configuration built is read back by the takeover's reader, `beginTakeover`: the plasma's members are the stated
 *    ones, and every other device reads back what the build stating nothing gives. The delay between devices is
 *    stated on the 650 alone, and the input delay on the One and on the 650 alone, on the device whose inputs are sent,
 *    the Denon, since those are the families keeping a place for them. **The Harmony 650's and the Harmony One's are
 *    read off a shared document**, `shared/h650-tuned-otherwise.json` and `shared/one-tuned-otherwise.json`, each
 *    stating the plasma's delays, the Denon's input delay and the Denon's repeat count at once, against the test setup
 *    as its reference builds it; the Harmony 350 builds its own setup with one device's timing stated.
 * 2. **A stated repeat count reaches every code the device's family states no count for**, read off each record as
 *    the copies of its held block that end its first block, `irSendsPerPress`: every one of the plasma's records that says
 *    sends 2 per press where the build stating nothing gives 3, on the Harmony 350, and no other device's record
 *    moves; on the Harmony 650 and the Harmony One every one of the Denon's, the device their shared documents state
 *    the count on, and no other device's record comes to say 2.
 * 3. **What a family cannot store is listed by the check and refused by the build, in the same words**: a delay not
 *    a whole number of tenths of a second, a delay past the family's range, a repeat count below one, an input delay
 *    below the key delay, and on the Harmony 350 a key delay other than 100 ms on a device an activity puts on an input
 *    by its own codes. A member a family keeps no place for is not built, held by `unbuilt-fields.test.ts`.
 * 4. **A delay a device with no power to switch keeps no place for is listed by the check and refused by the build, in
 *    the same words**, `TimingRange.withoutPower`: such a device is built with no power variable, so nothing runs its on
 *    list and it has no power steps. The power on delay on the Harmony One and the Harmony 350, the delay between
 *    devices on the One, and the delay between commands on all three where no code the device's inputs or states send
 *    waits it. **A member that still lands is
 *    listed by nothing**: on the Harmony 650 the power on delay and the delay between devices, its two delay variables
 *    being kept, and on the Harmony One the delay between commands of a device whose states send codes and the input
 *    delay of one whose inputs do. The control, independent of the refusal: the definition's own delay between commands
 *    changed builds the very same bytes for a device with nothing to wait it, on the One and the 650, and other bytes
 *    for one whose states send.
 * 5. **A compile taken over and built again waits the same**, over Logitech's compiles of a Harmony 650 and a Harmony
 *    350 in the lab, every device kept on its own codes: the takeover states the delays the compile holds on every
 *    device, the check lists nothing, and the configuration built reads back every member the compile's does, each
 *    the same. The control: with the stated delays taken out of the document, 20 of the 650's 24 members read back
 *    otherwise, and 6 of the 350's 6.
 * 6. **On the Harmony One a stated delay between devices opens every record the device's power steps send**, read off
 *    the records its power variable's transitions send through the lists they call, as Logitech's compiles of a One
 *    open them with the catalogue's: the plasma's 800 ms on the test setup cut to the activity using it, where the same
 *    document stating nothing opens them with none, and no list and no other record moves. The takeover's reader does
 *    not read this silence back, so claim 1 does not hold it.
 * 7. **A takeover states no delay the check then refuses**, on constructed takeovers whose read delays are changed
 *    before they are finished: a delay between commands above the input delay the definition keeps is left unstated on
 *    the Harmony One, while the same delay with the input delay read beside it is stated with it; a power on delay of a
 *    device with no power to switch is left unstated on the One, while the same delay of a device with power is stated;
 *    and a takeover of the Harmony 650's test setup finished for a Harmony 350 leaves unstated a key delay other than 100
 *    ms of a device its activity puts on an input by its own codes, while the same delay of a device it does not is
 *    stated. Each time the check lists no refusal of a delay.
 *
 * **What is not claimed.** What a remote does with any of it: nothing here has been written to a unit. Nor that a
 * device whose power the configuration switches by no code waits as the compile does, the takeover's KPN on
 * Logitech's compile of a Harmony One: the compile waits after a power list that sends nothing, and a build composes
 * such a device with no power, so its power on delay and its delay between commands have no place, claim 4, and the
 * takeover leaves them unstated, `test/recipe/takeover.test.ts`. A document stating no timing builds what it built before,
 * held by every reference's fingerprint, `test/recipe/references.test.ts`.
 *
 * The builds of a whole setup are in the slow tier; the refusals and the 350's round trip are not.
 *
 * **Which models**: the Harmony One, 650 and 350 built and read; the 600 and the 700 share the 650's family and are
 * not built here; the Harmony 300 shares the 350's.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

import { needing, require_, skipUnless, slow } from '@freeharmony-sdk/lab';

import '../../src/support/resources.node.ts';
import {
  beginTakeover, buildFromRecipe, devices, finishTakeover, parse, payloadOf, recipe, type Container, type Recipe,
  type Takeover, type TakeoverChoices,
} from '../../src/node.ts';
import { deviceVariables, irBlockWords, irGroups, irHeaderPointers, irSendsPerPress, stateVariables } from '../../src/internal.ts';
import { builtConfiguration } from '../references/built.ts';
import { referenceBuilt, referenceCutTo, sharedBuilt, sharedDocument } from '../references/shared.ts';

type Json = Record<string, any>;

const REFERENCES = new URL('../references/', import.meta.url);
const BUILT = JSON.parse(readFileSync(new URL('references.json', REFERENCES), 'utf8')) as Json[];
const builtAt = (name: string): string => BUILT.find((one) => one.name === name)!.builtAt as string;

/** A reference document, as version 2, with the named devices' timing stated. */
function stating(name: string, timing: Readonly<Record<string, Json>> = {}): Json {

  const json = structuredClone(JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8')) as Json);
  json.version = 2;
  for (const [device, members] of Object.entries(timing)) {
    (json.devices as Json[]).find((one) => one.name === device)!.timing = members;
  }

  return json;

}

/**
 * The configuration a document builds, our record left out, since it carries the document. Every build here is one
 * a test reads back, so each is made once and kept, `../references/built.ts`.
 */
function configuration(json: Json | Recipe, at: string): Container {
  return parse(builtConfiguration(json, { builtAt: at, record: false }).bytes);

}

/** Each device's delays as the takeover reads them off a configuration, by name. */
function timingsOf(c: Container): Map<string, Json> {
  return new Map(beginTakeover(c).devices.map((one) => [one.name ?? `#${one.index}`, { ...one.timing }]));
}

/** Each device's records by how many times a press sends the code, by the device list's name. */
function repeatsOf(c: Container): Map<string, Json> {

  const counts = new Map<string, Json>();
  for (const device of devices(c)) {
    if (device.group === undefined) continue;
    const tally: Json = {};
    for (const address of irGroups(c)![device.group]!.addresses) {
      const sends = String(irSendsPerPress(c, address) ?? 'unsaid');
      tally[sends] = (tally[sends] ?? 0) + 1;
    }
    counts.set((device.name ?? '').replaceAll('_', ' '), tally);
  }

  return counts;

}

/** Every device but one, as two maps hold them, for "nothing else moves". */
function others(map: Map<string, Json>, device: string): [string, Json][] {
  return [...map].filter(([name]) => name !== device);
}

const PLASMA = 'Plasma';

/** The Harmony 350's test setup, and the delays stated on its plasma: those its family keeps a place for. */
const STATED_350 = { name: 'h350-test', members: { powerOnDelay: 3200, interKeyDelay: 300 } } as const;

/**
 * The builds these tests read of a remote with a shared document of timed devices: its test setup as the reference
 * builds it, and the shared document, which states the plasma's delays, the Denon's input delay and the Denon's
 * repeat count, `shared/README.md`. The plasma's delays are those the remote's family keeps a place for: the Harmony
 * 650 keeps the delay between devices besides, the Harmony One does not.
 */
const SHARED_TIMED = [
  {
    model: 'Harmony 650',
    reference: 'h650-test',
    shared: 'h650-tuned-otherwise',
    plasma: { powerOnDelay: 3200, interDeviceDelay: 1100, interKeyDelay: 300 },
  },
  {
    model: 'Harmony One',
    reference: 'one-test',
    shared: 'one-tuned-otherwise',
    plasma: { powerOnDelay: 3200, interKeyDelay: 300 },
  },
] as const;

/** A remote's two builds, its test setup's and its shared document's, and the devices the document states. */
function timedBuilds(of: (typeof SHARED_TIMED)[number]) {
  return {
    stated: (sharedDocument(of.shared) as Json).devices as Json[],
    base: parse(referenceBuilt(of.reference).bytes),
    tuned: parse(sharedBuilt(of.shared).bytes),
  };
}

test('a device\'s stated delays reach the configuration of each compiled family, read back as stated, and no other device\'s move', slow(), () => {
  const { name, members } = STATED_350;
  const base350 = timingsOf(configuration(stating(name), builtAt(name)));
  const tuned350 = timingsOf(configuration(stating(name, { [PLASMA]: members }), builtAt(name)));
  // The control: the build stating nothing waits otherwise on every member stated.
  for (const [member, value] of Object.entries(members)) {
    assert.notEqual(base350.get(PLASMA)![member], value, `${name}: the plasma's ${member} without the document`);
  }
  assert.deepEqual(tuned350.get(PLASMA), { ...base350.get(PLASMA), ...members }, name);
  assert.deepEqual(others(tuned350, PLASMA), others(base350, PLASMA), name);

  // The Harmony 650 and the Harmony One, off their shared documents: the plasma's delays read back as stated.
  for (const remote of SHARED_TIMED) {
    const builds = timedBuilds(remote);
    const base = timingsOf(builds.base);
    const tuned = timingsOf(builds.tuned);
    assert.deepEqual(builds.stated.find((one) => one.name === PLASMA)!.timing, remote.plasma, remote.model);
    for (const [member, value] of Object.entries(remote.plasma)) {
      assert.notEqual(base.get(PLASMA)![member], value, `${remote.model}: the plasma's ${member} without the document`);
    }
    assert.deepEqual(tuned.get(PLASMA), { ...base.get(PLASMA), ...remote.plasma }, remote.model);
    // And no other device's move but the one the document states a delay for too, the Denon, by that delay alone.
    const moved = [...tuned].filter(([device, read]) => !isDeepStrictEqual(read, base.get(device))).map(([device]) => device);
    assert.deepEqual(moved, [PLASMA, 'Denon'], remote.model);
  }
});

/** A word of a record's block: bit 15 a mark, bits 14 to 0 microseconds; 0 ends the block. */
const MARK = 0x8000;

/**
 * **The silence each record a device's power transitions send opens with**, in microseconds, by the record's group and
 * index: every record a `0x7D` sends in the lists the device's power variable runs, through the lists those call, read
 * as the space words before the first mark of its first block.
 */
function powerOpenings(c: Container, device: string): Map<number, number> {

  const lists = c.actionLists() ?? [];
  const groups = irGroups(c) ?? [];
  const label = devices(c).find((one) => (one.name ?? '').replaceAll('_', ' ') === device)?.name;
  const power = deviceVariables(c).find((one) => one.device === label && one.property === 'Power');
  assert.ok(power !== undefined, `${device} has a power variable`);

  const seen = new Set<number>();
  const sends = (list: number): number[] => {
    if (seen.has(list)) return [];
    seen.add(list);
    return (lists[list] ?? []).flatMap((one) => (one.opcode === 0x7d ? [one.operand] : one.opcode === 0x7f ? sends(one.operand) : []));
  };
  const transitions = stateVariables(c).find((one) => one.index === power.index)?.record?.values ?? [];
  const operands = transitions.filter((one) => one.opcode === 0x7f).flatMap((one) => sends(one.operand));

  const out = new Map<number, number>();
  for (const operand of operands) {
    const address = groups[operand >> 8]?.addresses[operand & 0xff];
    assert.ok(address !== undefined, `${device}'s power sends record ${operand & 0xff} of group ${operand >> 8}`);
    let silence = 0;
    for (const word of irBlockWords(c, irHeaderPointers(c, address)[0]!) ?? []) {
      if (word === 0 || (word & MARK) !== 0) break;
      silence += word;
    }
    out.set(operand, silence);
  }

  return out;

}

test('on the Harmony One a stated delay between devices opens every record the device\'s power steps send, and no list and no other record moves', slow(), () => {

  // The test setup cut to the activity using the plasma, built with nothing stated and with its delay stated: 800 ms,
  // where its definition states 500.
  const cut = referenceCutTo(stating('one-test') as Recipe, ['Plasma kijken']);
  const timed = structuredClone(cut) as Json;
  (timed.devices as Json[]).find((one) => one.name === PLASMA)!.timing = { interDeviceDelay: 800 };

  const base = configuration(cut, builtAt('one-test'));
  const built = configuration(timed, builtAt('one-test'));

  // The control: with nothing stated every power record opens with no silence, as every build of the One gave.
  const before = powerOpenings(base, PLASMA);
  assert.ok(before.size > 0, 'the plasma\'s power sends records');
  assert.deepEqual([...new Set(before.values())], [0]);

  // Stated, every one of them opens with the 800 ms, the same records sent from the same lists.
  const after = powerOpenings(built, PLASMA);
  assert.deepEqual([...after.keys()], [...before.keys()]);
  assert.deepEqual([...new Set(after.values())], [800000]);

  // Nothing else moves: every list is the same, and every record but the plasma's power records holds the same words.
  assert.deepEqual(built.actionLists(), base.actionLists());
  const words = (c: Container): Map<number, string> => new Map((irGroups(c) ?? []).flatMap((group, g) => group.addresses
    .map((address, r) => [(g << 8) | r, irHeaderPointers(c, address).map((pointer) => (pointer === 0 ? '-' : (irBlockWords(c, pointer) ?? []).join())).join('|')] as const)));
  const [x, y] = [words(base), words(built)];
  const moved = [...x.keys()].filter((key) => x.get(key) !== y.get(key));
  assert.deepEqual(moved, [...before.keys()].sort((a, b) => a - b));

});

test('a device\'s stated input delay reaches the configuration of the Harmony One and the Harmony 650, on the device whose inputs are sent', slow(), () => {
  // Off each remote's shared document, which states the Denon's input delay beside the plasma's delays: the Denon's
  // input delay alone is the stated one, and the television, the box and the rest read back as with nothing stated.
  for (const remote of SHARED_TIMED) {
    const builds = timedBuilds(remote);
    const base = timingsOf(builds.base);
    const tuned = timingsOf(builds.tuned);
    assert.equal(builds.stated.find((one) => one.name === 'Denon')!.timing.inputDelay, 1500, remote.model);
    assert.equal(base.get('Denon')!.inputDelay, 1000, remote.model);
    assert.deepEqual(tuned.get('Denon'), { ...base.get('Denon'), inputDelay: 1500 }, remote.model);
    assert.deepEqual(
      others(tuned, 'Denon').filter(([name]) => name !== PLASMA),
      others(base, 'Denon').filter(([name]) => name !== PLASMA),
      remote.model,
    );
  }
});

test('a device\'s stated repeat count reaches every code of the device on each compiled family, and no other device\'s', slow(), () => {
  const name = 'h350-test';
  const base350 = repeatsOf(configuration(stating(name), builtAt(name)));
  const tuned350 = repeatsOf(configuration(stating(name, { [PLASMA]: { pressMinRepeats: 2 } }), builtAt(name)));
  const plasma = base350.get(PLASMA)!;
  const { unsaid: plasmaUnsaid, ...plasmaSaid } = plasma;
  assert.deepEqual(Object.keys(plasmaSaid), ['3'], `${name}: the plasma's codes send three a press without the document`);
  assert.deepEqual(tuned350.get(PLASMA), { 2: plasmaSaid['3'], ...(plasmaUnsaid === undefined ? {} : { unsaid: plasmaUnsaid }) }, name);
  assert.deepEqual(others(tuned350, PLASMA), others(base350, PLASMA), name);

  // The Harmony 650 and the Harmony One, off their shared documents, which state the count on the Denon, whose codes
  // send three a press as the plasma's do: every one of the Denon's records that says sends 2.
  for (const remote of SHARED_TIMED) {
    const builds = timedBuilds(remote);
    const base = repeatsOf(builds.base);
    const tuned = repeatsOf(builds.tuned);
    assert.equal(builds.stated.find((one) => one.name === 'Denon')!.timing.pressMinRepeats, 2, remote.model);
    const { unsaid, ...said } = base.get('Denon')!;
    assert.deepEqual(said, { 3: 118 }, `${remote.model}: the Denon's codes send three a press without the document`);
    assert.deepEqual(tuned.get('Denon'), { 2: said['3'], ...(unsaid === undefined ? {} : { unsaid }) }, remote.model);
    // No other device's record says two where it did not: the document's other devices keep their own counts.
    for (const [device, tally] of others(tuned, 'Denon')) assert.equal(tally['2'], base.get(device)!['2'], `${remote.model} ${device}`);
  }
});

test('a device\'s timing a family cannot store is listed by the check and refused by the build, in the same words', () => {
  const cases: readonly (readonly [string, string, Json, string])[] = [
    ['h650-test', PLASMA, { powerOnDelay: 1234 }, 'the device Plasma\'s power on delay of 1234 ms is not a whole number of tenths of a second, which is what a Harmony 650 stores'],
    ['h650-test', PLASMA, { interDeviceDelay: 2500 }, 'the device Plasma\'s delay between devices of 2500 ms is not 0 to 2000 ms, which is what a Harmony 650 takes'],
    ['h650-test', PLASMA, { pressMinRepeats: 0 }, 'the device Plasma\'s repeat count of 0 is not from 1, which is what a Harmony 650 takes'],
    ['one-test', PLASMA, { powerOnDelay: 30000 }, 'the device Plasma\'s power on delay of 30000 ms is not 100 to 25500 ms, which is what a Harmony One takes'],
    ['one-test', PLASMA, { interDeviceDelay: 25600 }, 'the device Plasma\'s delay between devices of 25600 ms is not 0 to 25500 ms, which is what a Harmony One takes'],
    ['one-test', PLASMA, { interDeviceDelay: 850 }, 'the device Plasma\'s delay between devices of 850 ms is not a whole number of tenths of a second, which is what a Harmony One stores'],
    ['h650-test', 'Denon', { inputDelay: 200, interKeyDelay: 500 }, 'the device Denon\'s delays cannot be built as stated: the input delay 200 ms is below the key delay 500 ms, and no compile shows which one an input\'s sends wait'],
    ['h350-test', 'Denon', { interKeyDelay: 200 }, 'Denon\'s key delay is 200 ms, and an input\'s send is measured only on devices whose key delay is 100 ms'],
  ];
  for (const [name, device, members, words] of cases) {
    const json = stating(name, { [device]: members });
    const listed = recipe.check(recipe.open(json as Recipe)).filter((one) => one.severity === 'error').map((one) => one.message);
    assert.deepEqual(listed, [words], `${name} ${JSON.stringify(members)}`);
    assert.throws(() => buildFromRecipe(json, { builtAt: builtAt(name), record: false }), { message: words });
  }
});

/** A document with the named device's definition stating it has no power to switch. */
function powerless(json: Json, device: string): Json {

  const definition = (json.devices as Json[]).find((one) => one.name === device)!.definition;
  definition.record = {
    ...definition.record,
    power: { type: 'none' },
  };

  return json;

}

/** A document with the named device's definition stating its own delays otherwise. */
function definitionTimed(json: Json, device: string, timing: Json): Json {

  const definition = (json.devices as Json[]).find((one) => one.name === device)!.definition;
  definition.record = {
    ...definition.record,
    timing: { ...definition.record.timing, ...timing },
  };

  return json;

}

/** The refusals the check lists of a document, by their words. */
function listed(json: Json): string[] {

  const problems = recipe.check(recipe.open(json as Recipe));

  return problems
    .filter((one) => one.severity === 'error')
    .map((one) => one.message);

}

test('a delay a device with no power to switch keeps no place for is listed by the check and refused by the build, in the same words', () => {

  const nowhere = (device: string, member: string, model: string): string =>
    `the device ${device}'s ${member} has no place on a ${model}, since the device has no power to switch`;
  const waitsNothing = (device: string, member: string, model: string): string =>
    `${nowhere(device, member, model)} and no code its inputs or states send waits it`;

  const cases: readonly (readonly [string, Json, string])[] = [
    ['one-test', { powerOnDelay: 3200 }, nowhere('Kodi', 'power on delay', 'Harmony One')],
    ['one-test', { interDeviceDelay: 800 }, nowhere('Kodi', 'delay between devices', 'Harmony One')],
    ['one-test', { interKeyDelay: 300 }, waitsNothing('Kodi', 'delay between commands', 'Harmony One')],
    ['h650-test', { interKeyDelay: 300 }, waitsNothing('Kodi', 'delay between commands', 'Harmony 650')],
    ['h350-test', { powerOnDelay: 3200 }, nowhere('Kodi', 'power on delay', 'Harmony 350')],
    ['h350-test', { interKeyDelay: 300 }, nowhere('Kodi', 'delay between commands', 'Harmony 350')],
  ];
  for (const [name, members, words] of cases) {
    const json = powerless(stating(name, { Kodi: members }), 'Kodi');
    assert.deepEqual(listed(json), [words], `${name} ${JSON.stringify(members)}`);
    assert.throws(() => buildFromRecipe(json, { builtAt: builtAt(name), record: false }), { message: words });
  }

  // A member that lands on a device with no power is listed by nothing.
  const kept: readonly (readonly [string, string, Json])[] = [
    ['h650-test', 'Kodi', { powerOnDelay: 3200, interDeviceDelay: 1100 }],
    ['one-test', 'LG TV', { interKeyDelay: 300 }],
    ['one-test', 'Denon', { inputDelay: 1500 }],
  ];
  for (const [name, device, members] of kept) {
    const json = powerless(stating(name, { [device]: members }), device);
    assert.deepEqual(listed(json), [], `${name} ${device} ${JSON.stringify(members)}`);
  }

});

test('the delay between commands of a device with no power to switch reaches the configuration only where its states send a code', slow(), () => {

  // The control, independent of the refusal: the definition's own delay changed, with no person stating one.
  // The Harmony 650's setup is cut to the one activity that plays music from the Kodi, and its two devices: the
  // claim is about one device's delay with nothing to wait it, which that holds as the whole test setup does.
  const bytesOf = (name: string, device: string, interKeyDelay: number): string => {
    const whole = stating(name);
    const setup = name === 'h650-test' ? referenceCutTo(whole as Recipe, ['Muziek']) as Json : whole;
    assert.ok((setup.devices as Json[]).some((one) => one.name === device), `${name} holds ${device}`);
    const json = definitionTimed(powerless(setup, device), device, { interKeyDelay });
    return Buffer.from(configuration(json, builtAt(name)).blob).toString('hex');
  };

  for (const name of ['one-test', 'h650-test']) {
    assert.equal(bytesOf(name, 'Kodi', 300), bytesOf(name, 'Kodi', 100), `${name}: Kodi`);
  }
  assert.notEqual(bytesOf('one-test', 'LG TV', 300), bytesOf('one-test', 'LG TV', 100), 'one-test: LG TV');

});

/** Each reference setup's document and the takeover begun from what it builds to, built once in this file. */
const TAKEN = new Map<string, { json: Json; takeover: Takeover }>();

function takenOver(name: string, change: (json: Json) => Json = (json) => json): { json: Json; takeover: Takeover } {

  const key = `${name} ${change.toString()}`;
  let held = TAKEN.get(key);
  if (held === undefined) {
    const json = change(stating(name));
    held = {
      json,
      takeover: beginTakeover(configuration(json, builtAt(name))),
    };
    TAKEN.set(key, held);
  }

  return held;

}

/** A takeover with the named devices' delays read otherwise, as a compile holding those would be read. */
function readAs(takeover: Takeover, timing: Readonly<Record<string, Json>>): Takeover {

  const devices = takeover.devices.map((one) => {
    const read = timing[one.name ?? ''];
    return read === undefined ? one : { ...one, timing: { ...one.timing, ...read } };
  });

  return { ...takeover, devices };

}

/** Every device of a document chosen as itself, as a source hands a device to be chosen. */
function chosenAsThemselves(json: Json): TakeoverChoices['devices'] {
  return (json.devices as Json[]).map((one, index) => ({
    device: index,
    chosen: {
      source: 'archive',
      entry: one.device,
      definition: one.definition,
      protocols: [],
    },
  }));
}

/** Each device's timing a finished document states, by name. */
function statedOf(document: Recipe): Map<string, Json | undefined> {
  return new Map(document.devices.map((one) => [one.name, one.timing === undefined ? undefined : { ...one.timing }]));
}

test('a takeover leaves unstated a delay between commands the check would refuse beside the input delay the definition keeps, and states it with the input delay read beside it', slow(), () => {

  const ONE = { name: 'Harmony One', skin: 54 };
  const { json, takeover } = takenOver('one-test');
  const finish = (read: Json): Recipe => finishTakeover(readAs(takeover, { Denon: read }), {
    model: ONE,
    devices: chosenAsThemselves(json),
  }).document;

  // The Denon's definition keeps an input delay of 1000 ms: a key delay of 1500 ms beside it is refused.
  const alone = finish({ interKeyDelay: 1500 });
  assert.equal(statedOf(alone).get('Denon')?.['interKeyDelay'], undefined);
  assert.deepEqual(recipe.check(alone).filter((one) => one.severity === 'error'), []);

  const beside = finish({ interKeyDelay: 1500, inputDelay: 1500 });
  assert.deepEqual(statedOf(beside).get('Denon'), { interKeyDelay: 1500, inputDelay: 1500 });
  assert.deepEqual(recipe.check(beside).filter((one) => one.severity === 'error'), []);

});

test('a takeover leaves unstated the power on delay of a device with no power to switch, and states that of a device with power', slow(), () => {

  const ONE = { name: 'Harmony One', skin: 54 };
  const { json, takeover } = takenOver('one-test', (one) => powerless(one, 'Kodi'));
  const read = { powerOnDelay: 3200 };
  const finished = finishTakeover(readAs(takeover, { Kodi: read, Plasma: read }), {
    model: ONE,
    devices: chosenAsThemselves(json),
  }).document;

  assert.equal(statedOf(finished).get('Kodi')?.['powerOnDelay'], undefined);
  assert.equal(statedOf(finished).get('Plasma')?.['powerOnDelay'], 3200);
  assert.deepEqual(recipe.check(finished).filter((one) => one.severity === 'error'), []);

});

test('a takeover finished for a Harmony 350 leaves unstated a key delay of a device its activity puts on an input by its own codes, and states that of one it does not', slow(), () => {

  const { json, takeover } = takenOver('h650-test');
  // The Harmony 350 holds one activity: the first, which puts the Denon on an input by its own codes.
  const one = {
    ...takeover,
    activities: takeover.activities.slice(0, 1),
  };
  const read = { interKeyDelay: 300 };
  const finished = finishTakeover(readAs(one, { Denon: read, Plasma: read }), {
    model: { name: 'Harmony 350', skin: 104 },
    devices: chosenAsThemselves(json),
  }).document;

  assert.equal(statedOf(finished).get('Denon')?.['interKeyDelay'], undefined);
  assert.equal(statedOf(finished).get('Plasma')?.['interKeyDelay'], 300);
  // A Harmony 650's devices state no device key, so each takes the first free one as it is added, `recipe.addDevice`,
  // the short presses in place order and then the long ones; the check lists nothing, no delay among it.
  const keys = finished.devices.map((one) => one.key);
  const presses = ['short', 'long'].flatMap((press) => [0, 1, 2, 3].map((place) => ({ place, press })));
  assert.deepEqual(keys, presses.slice(0, finished.devices.length));
  const errors = recipe
    .check(finished)
    .filter((one) => one.severity === 'error')
    .map((one) => one.message);
  assert.deepEqual(errors, []);

});

/**
 * Logitech's compile taken over with every device kept on its own codes, built, and taken over again: each device's
 * delays read off the compile and off the build, and the document's devices' timing, by name.
 */
function roundTrip(image: string, model: { name: string; skin: number }, without: boolean) {

  const original = beginTakeover(parse(payloadOf(require_(image))));
  const finished = finishTakeover(original, { model, devices: [] });
  const document = without
    ? recipe.open({ ...finished.document, devices: finished.document.devices.map(({ timing: _, ...rest }) => rest) })
    : finished.document;
  assert.deepEqual(recipe.check(document), []);
  const again = timingsOf(configuration(document, '2026-11-20T09:00:00'));

  let members = 0;
  let differ = 0;
  for (const device of original.devices) {
    const before: Json = device.timing ?? {};
    const after = again.get(device.name!) ?? {};
    for (const member of new Set([...Object.keys(before), ...Object.keys(after)])) {
      members += 1;
      if (before[member] !== after[member]) differ += 1;
    }
  }

  return {
    members,
    differ,
    stating: finished.document.devices.filter((one) => one.timing !== undefined).length,
    devices: finished.document.devices.length,
  };

}

test('Logitech\'s compile of a Harmony 650 taken over: every device\'s delays stated, and built and taken over again every member waits the same', needing(skipUnless('h650_steps_config'), slow()), () => {
  const model = { name: 'Harmony 650', skin: 72 };
  assert.deepEqual(roundTrip('h650_steps_config', model, false), { members: 24, differ: 0, stating: 7, devices: 7 });
  // The control: without the stated delays the build waits otherwise on 20 of the 24.
  assert.deepEqual(roundTrip('h650_steps_config', model, true), { members: 24, differ: 20, stating: 7, devices: 7 });
});

test('Logitech\'s compile of a Harmony 350 taken over: every device\'s delays stated, and built and taken over again every member waits the same', skipUnless('h350_config'), () => {
  const model = { name: 'Harmony 350', skin: 104 };
  assert.deepEqual(roundTrip('h350_config', model, false), { members: 6, differ: 0, stating: 3, devices: 3 });
  assert.deepEqual(roundTrip('h350_config', model, true), { members: 6, differ: 6, stating: 3, devices: 3 });
});
