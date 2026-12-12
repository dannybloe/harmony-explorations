/**
 * **Every field of version 2 the table says a Harmony Touch's build reads changes what it builds**.
 *
 * **Why.** `VERSION_TWO` in `recipe/recipe.ts` says per field, and per part of a field, which kind of family's build
 * reads it, and the guard lets through what it says the Touch reads. A row marked read that the Touch's composer in fact
 * passes over would be a person's choice dropped without a word, which is what the guard exists to stop, and nothing
 * else would see it: the guard passes it, the check lists nothing and the documents build.
 *
 * **The instrument.** The reference document, `test/references/touch-test.json`, built through the one build an
 * application calls, against itself with one field or one member changed. Each case says which row of the table it
 * states and what the table says of the part it states, and the test asks the table, `versionTwoFields`, rather than
 * believing the case:
 *
 * * **read**: the part is read by the Touch's kind of family, and the six documents differ from the reference's;
 * * **not read**: the part is read by no kind the Touch is, and the build refuses as not built, naming the part; this is the control, that a change the table does not mark read is stopped rather
 *   than built and found equal;
 * * **none**: the table marks the part one no build reads, `highestIds`, the document's id and where a device's definition came
 *   from, and the documents are the reference's.
 *
 * Two rows every build reads: an activity switched off is a read part whose documents differ, the activity
 * left out; and an activity's attention mark is a read part whose documents are the reference's, since a mark is a
 * note to a person and changes nothing built, `sameDocuments`. A device's input sent every time is the one other read
 * part whose documents are the reference's: the reference's inputs are sent on every start already.
 *
 * What an activity's screen entry shows in place of its text, an icon or nothing, and a colour circle behind it, decision
 * 53, are parts no build of a Harmony Touch reads, its screens being its documents' matter: each is refused as not built.
 * So are a button's own colour, an activity's, a device's and a screen entry's, and a subscreen's own colour.
 *
 * **Walked from the table.** Every row of `VERSION_TWO` has a case, and every case names a row, so a row added to the
 * table fails here until it has one. A device's timing and power are read member by member, so the members the table
 * marks read are found by asking the table of each member alone and must be exactly the members with a read case; a
 * channel tuning is read whole, so each of its five members has a case of its own.
 *
 * **Five cases take care**, each because a rule of the build stands in front of the field: a hold on the favourites
 * given to a second activity alone is refused by the rule that one activity holds them, so the case moves the hold and
 * the opening screens with it; a sequence needs an id, the toolkit's form; a double press exists only on a gesture, so
 * the activity's case is a swipe; and a favourite channel's name exists only on a channel, so that case states the
 * channel without the name in the reference it compares with, `base`, and the name in its own; and a command's hold is
 * built only where the device's own lists alone send the command, so that case states the device's own screen empty in
 * the reference it compares with. The account names a
 * household, without which the remote is asked for no favourites and the build refuses favourite channels.
 *
 * **What it does not settle.** That the change reaches the remote as the person meant: this says the documents differ,
 * not how. Which documents and fields each change moves is the composer's tests'. **Width**: the Harmony Touch alone,
 * whose firmware reports architecture 17 and Logitech's templates file it under 18; no compiled family reads a field of
 * version 2, which `unbuilt-fields.test.ts` holds.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { buildFromRecipe, NotBuiltError } from '../../../src/node.ts';
import { readRecipe, VERSION_TWO, versionTwoFields } from '../../../src/recipe/recipe.ts';

type Json = any;

const REFERENCES = new URL('../../references/', import.meta.url);
const BUILT_AT = '2026-11-09T12:00:00';
/** The invented account with a household address of nobody's put in, which favourite channels are asked for by. */
const ACCOUNT = ((): unknown => {
  const account = JSON.parse(readFileSync(new URL('john-doe-account.json', REFERENCES), 'utf8')) as { context: Record<string, unknown> };
  return { ...account, context: { ...account.context, HouseholdUserProfileUri: 'household-of-nobody' } };
})();
const reference = (): Json => JSON.parse(readFileSync(new URL('touch-test.json', REFERENCES), 'utf8'));

/** A row of the table by its owner, its member and, for a form, the form: `device timing`, `activity keys double`. */
const rowKey = (row: { owner: string; member: string; form?: string }): string => [row.owner, row.member, ...(row.form === undefined ? [] : [row.form])].join(' ');

/** What a case expects the table to say of the part it states. */
type Expect = 'read' | 'not read' | 'none';

interface Case {
  /** The row of `VERSION_TWO` the case states. */
  readonly row: string;
  /** For a member read member by member, the member. */
  readonly member?: string;
  readonly label: string;
  readonly expect: Expect;
  /** Where the part the case states is, as `versionTwoFields` says it. */
  readonly where: string;
  /**
   * The part the build names in its refusal, where another part of the same field is refused before the one the case
   * states: a subscreen's colour comes with subscreens, which the Touch's build refuses first.
   */
  readonly refusedAs?: string;
  /**
   * A part read that changes nothing built: by design, an activity's attention mark, a note to a person
   * that every build passes over; or on this reference, a device's input sent every time. Its documents are the
   * reference's.
   */
  readonly sameDocuments?: true;
  /** What the case's own reference states besides the reference's, where the part it states lives in it. */
  readonly base?: (document: Json) => void;
  readonly change: (document: Json) => void;
}

const device = (document: Json, name: string): Json => document.devices.find((one: Json) => one.name === name);
const activity = (document: Json, name: string): Json => document.activities.find((one: Json) => one.name === name);
const send = (command: string): Json => ({ kind: 'send', command });

/** The members of a device's timing the catalogue states, `DeviceTiming`, each with a value no reference device has. */
const TIMING: Readonly<Record<string, unknown>> = {
  interKeyDelay: 1234, interDeviceDelay: 1234, holdInterDeviceDelay: 1234, powerOnDelay: 1234, inputDelay: 1234,
  connectedAppPowerOnDelay: 1234, pressMinRepeats: 7, minRepeats: 7, isInterKeyDelayOptimized: true,
};
/** The members of a device's power, `RecipeDevicePower`. */
const POWER: Readonly<Record<string, unknown>> = {
  alwaysOn: true, type: 'toggle', on: [send('Stop')], off: [send('Stop')], toggle: [send('Stop')], onReset: [send('Stop')],
};
/** The members of a channel tuning, `DeviceChannelTuning`, each a value the KPN's catalogue entry does not state. */
const TUNING: Readonly<Record<string, unknown>> = {
  fixedDigits: 2, start: [send('Info')], finish: [send('Guide')], greaterTen: [send('Info')], greaterHundred: [send('Info')],
};

/** What the table says of one member of a device's timing or power, stated alone on the Blu-ray. */
function memberRead(member: 'timing' | 'power', name: string, value: unknown): Expect {
  const document = reference();
  device(document, 'Blu-ray')[member] = { [name]: value };
  const parts = versionTwoFields(readRecipe(document)).filter((one) => one.field === member && 'device' in one.owner && one.owner.device === 'Blu-ray');
  assert.equal(parts.length, 1, `${member} ${name}`);
  return parts[0]!.readBy.includes('document') ? 'read' : 'not read';
}

const CASES: Case[] = [
  // The remote's settings: one row's value changed.
  { row: 'document settings', label: 'the screen brightness', expect: 'read', where: 'the remote\'s settings', change: (d) => { d.settings.ScreenBrightness = 50; } },
  { row: 'document language', label: 'a language other than English', expect: 'read', where: 'the remote\'s language', change: (d) => { d.language = 'nl'; } },
  { row: 'document highestIds', label: 'the highest ids given', expect: 'none', where: 'the remote\'s highest ids given', change: (d) => { d.highestIds = { device: 99, activity: 99, sequence: 99 }; } },
  { row: 'document id', label: 'the document\'s own id', expect: 'none', where: 'the remote\'s id', change: (d) => { d.id = '6f1c2b2e3d4a4b5c8d6e7f8091a2b3c4'; } },
  {
    // A name lives on a channel: the case's reference states the channel, and the case gives it a name, which the
    // Touch's build writes into the tuning device's dial position.
    row: 'document favourites name',
    label: 'a favourite channel\'s name',
    expect: 'read',
    where: 'the remote\'s favourite channel 7 of LG TV\'s name',
    base: (d) => {
      d.favourites = [{ device: 'LG TV', channels: ['7'] }];
    },
    change: (d) => {
      d.favourites = [{ device: 'LG TV', channels: [{ channel: '7', name: 'News' }] }];
    },
  },
  // A device's timing and power, member by member, each stated alone on the Blu-ray, which states neither.
  ...Object.entries(TIMING).map(([name, value]): Case => {
    const expect = memberRead('timing', name, value);
    const repeat = name === 'pressMinRepeats' || name === 'minRepeats';
    return {
      row: 'device timing', member: name, label: `the timing member ${name}`, expect,
      where: `the device Blu-ray's ${expect === 'read' ? (repeat ? 'repeat count' : 'delays') : name}`,
      change: (d) => { device(d, 'Blu-ray').timing = { [name]: value }; },
    };
  }),
  ...Object.entries(POWER).map(([name, value]): Case => {
    const expect = memberRead('power', name, value);
    return {
      row: 'device power', member: name, label: `the power member ${name}`, expect,
      where: `the device Blu-ray's ${expect === 'read' ? 'power' : `power ${name}`}`,
      change: (d) => { device(d, 'Blu-ray').power = { [name]: value }; },
    };
  }),
  // A channel tuning is read whole: each member on the KPN, which states none, over its catalogue entry's.
  ...Object.entries(TUNING).map(([name, value]): Case => ({
    row: 'device channelTuning', member: name, label: `the channel tuning member ${name}`, expect: 'read',
    where: 'the device KPN\'s channel tuning', change: (d) => { device(d, 'KPN').channelTuning = { [name]: value }; },
  })),
  { row: 'device screen', label: 'a device screen of one entry', expect: 'read', where: 'the device Blu-ray\'s screen', change: (d) => { device(d, 'Blu-ray').screen = [{ device: 'Blu-ray', command: 'Stop' }]; } },
  { row: 'device commands', label: 'a command\'s own sending', expect: 'not read', where: 'the device Blu-ray\'s command Stop\'s copies', change: (d) => { device(d, 'Blu-ray').commands = { Stop: { sending: { copies: 5 } } }; } },
  {
    // A command's hold, read where the device's own lists alone send the command: its own screen, which lists every
    // command, stated empty in the case's reference, so the power off list is the one place PowerOff is sent.
    row: 'device commands',
    label: 'a command\'s hold',
    expect: 'read',
    where: 'the device Blu-ray\'s command PowerOff\'s holdMs',
    base: (d) => { device(d, 'Blu-ray').screen = []; },
    change: (d) => { device(d, 'Blu-ray').commands = { PowerOff: { sending: { holdMs: 1500 } } }; },
  },
  {
    // A command of the definition taken away: no build reads the mark yet, so a build that took no notice of it would
    // still send the command the person took away.
    row: 'device commands',
    label: 'a command of the definition taken away',
    expect: 'not read',
    where: 'the device Blu-ray\'s command Audio, taken away',
    change: (d) => { device(d, 'Blu-ray').commands = { Audio: { removed: true } }; },
  },
  {
    // A person's inputs: no build reads them yet, so a build that took no notice would choose the definition's.
    row: 'device inputs',
    label: 'a person\'s inputs',
    expect: 'not read',
    where: 'the device Blu-ray\'s inputs',
    change: (d) => { device(d, 'Blu-ray').inputs = { list: [] }; },
  },
  {
    // A person's states, written into the device's record over its definition's.
    row: 'device states',
    label: 'a person\'s states',
    expect: 'read',
    where: 'the device Blu-ray\'s states',
    change: (d) => { device(d, 'Blu-ray').states = { Picture: { values: [{ name: 'Aerial' }] } }; },
  },
  {
    // Where a definition came from changes no byte a remote receives.
    row: 'device definition source',
    label: 'where a definition came from',
    expect: 'none',
    where: 'the device Blu-ray\'s definition\'s source',
    change: (d) => { device(d, 'Blu-ray').definition.source = 'archive'; },
  },
  {
    // Nor the release of the catalogue it was fetched at.
    row: 'device definition release',
    label: 'the release a definition was fetched at',
    expect: 'none',
    where: 'the device Blu-ray\'s definition\'s release',
    change: (d) => { device(d, 'Blu-ray').definition.release = '20261201'; },
  },
  {
    // Nor the library entry a device was copied from.
    row: 'device copiedFrom',
    label: 'the library entry a device was copied from',
    expect: 'none',
    where: 'the device Blu-ray\'s library entry it was copied from',
    change: (d) => { device(d, 'Blu-ray').copiedFrom = { entry: 'my-blu-ray', version: '1' }; },
  },
  {
    // Read by the Touch's build, and the same documents on this reference: every input of its devices is sent on every
    // start already, so stating it changes nothing here. A device whose input sets states, where it does, is
    // `alwayssend.test.ts`'s in `test/compose`.
    row: 'device alwaysSendInput',
    label: 'a device\'s input sent every time',
    expect: 'read',
    sameDocuments: true,
    where: 'the device Blu-ray\'s input sent every time',
    change: (d) => { device(d, 'Blu-ray').alwaysSendInput = true; },
  },
  { row: 'device keys double', label: 'a double press in a device\'s own map', expect: 'not read', where: 'the device Blu-ray\'s Menu key, pressed twice', change: (d) => { device(d, 'Blu-ray').keys = [{ key: 'Menu', press: 'double', action: { device: 'Blu-ray', command: 'Stop' } }]; } },
  // Which activity key starts an activity: a Harmony Touch has no activity keys, so its build refuses one stated.
  { row: 'activity activityKey', label: 'an activity\'s activity key', expect: 'not read', where: 'the activity Watch TV\'s activity key', change: (d) => { activity(d, 'Watch TV').activityKey = 0; } },
  { row: 'activity icon', label: 'an activity\'s own icon', expect: 'read', where: 'the activity Listen to Music\'s icon', change: (d) => { activity(d, 'Listen to Music').icon = 'music'; } },
  { row: 'activity opensOn', label: 'the screen an activity opens on', expect: 'read', where: 'the activity Listen to Music\'s opening screen', change: (d) => { activity(d, 'Listen to Music').opensOn = 'Gesturepad'; } },
  {
    // The rule that one activity holds the favourites stands in front: the hold moves, and the two opening screens with it.
    row: 'activity favourites', label: 'the hold on the favourites moved', expect: 'read', where: 'the activity Switch Box\'s hold on the favourites',
    change: (d) => {
      const to = activity(d, 'Switch Box'), from = activity(d, 'Watch TV');
      to.favourites = true; from.favourites = false; from.opensOn = 'Gesturepad'; to.opensOn = 'Favorites';
    },
  },
  { row: 'activity powerOrder', label: 'the power order reversed', expect: 'read', where: 'the activity Watch a Blu-ray\'s power order', change: (d) => { activity(d, 'Watch a Blu-ray').powerOrder = ['Denon AV Receiver', 'Blu-ray', 'LG TV']; } },
  { row: 'activity start', label: 'a step at an activity\'s start', expect: 'read', where: 'the activity Listen to Music\'s steps at its start', change: (d) => { activity(d, 'Listen to Music').start = [{ device: 'Plex', command: 'Info' }]; } },
  {
    row: 'activity start', label: 'a step at an activity\'s start running a sequence', expect: 'read', where: 'the activity Listen to Music\'s step 1 at its start, running the sequence Q',
    change: (d) => { const a = activity(d, 'Listen to Music'); a.sequences = [{ id: 's9', name: 'Q', steps: [{ device: 'Plex', command: 'Info' }] }]; a.start = [{ sequence: 'Q' }]; },
  },
  { row: 'activity end', label: 'a step at an activity\'s end', expect: 'read', where: 'the activity Listen to Music\'s steps at its end', change: (d) => { activity(d, 'Listen to Music').end = [{ device: 'Plex', command: 'Info' }]; } },
  {
    // A sequence needs an id, the toolkit's form.
    row: 'activity sequences', label: 'a sequence added', expect: 'read', where: 'the activity Listen to Music\'s sequences',
    change: (d) => { activity(d, 'Listen to Music').sequences = [{ id: 's9', name: 'Q', steps: [{ device: 'Plex', command: 'Info' }] }]; },
  },
  { row: 'activity screen label', label: 'a label on a screen entry', expect: 'read', where: 'the activity Watch TV\'s screen item 1\'s label', change: (d) => { activity(d, 'Watch TV').screen[0].label = 'Zzz'; } },
  // What an entry shows in place of its text and the circle behind it: a Harmony Touch's screens are its documents'
  // matter, so its build draws neither and refuses each as not built.
  { row: 'activity screen shows', label: 'an icon in place of a screen entry\'s text', expect: 'not read', where: 'the activity Watch TV\'s screen item 1\'s icon', change: (d) => { activity(d, 'Watch TV').screen[0].icon = 'home'; } },
  { row: 'activity screen shows', label: 'a screen entry showing nothing', expect: 'not read', where: 'the activity Watch TV\'s screen item 1 showing nothing', change: (d) => { activity(d, 'Watch TV').screen[0].blank = true; } },
  { row: 'activity screen circle', label: 'a colour circle behind a screen entry', expect: 'not read', where: 'the activity Watch TV\'s screen item 1\'s circle', change: (d) => { activity(d, 'Watch TV').screen[0].circle = 'red'; } },
  {
    row: 'activity screen sequence', label: 'a screen entry running a sequence', expect: 'read', where: 'the activity Listen to Music\'s screen item 1, the sequence Q',
    change: (d) => { const a = activity(d, 'Listen to Music'); a.sequences = [{ id: 's9', name: 'Q', steps: [{ device: 'Plex', command: 'Info' }] }]; a.screen = [{ sequence: 'Q' }]; },
  },
  {
    // A double press exists on a gesture alone.
    row: 'activity keys double', label: 'a double press on an activity\'s gesture', expect: 'read', where: 'the activity Watch TV\'s SwipeUp key, pressed twice',
    // The press replaced where the activity's whole map states it, since a key is stated once.
    change: (d) => {
      const watch = activity(d, 'Watch TV');
      watch.keys = [...watch.keys.filter((one: Json) => !(one.key === 'SwipeUp' && one.press === 'double')), { key: 'SwipeUp', press: 'double', action: { device: 'LG TV', command: 'Mute' } }];
    },
  },
  { row: 'activity enabled', label: 'an activity switched off', expect: 'read', where: 'the activity Listen to Music\'s switch', change: (d) => { activity(d, 'Listen to Music').enabled = false; } },
  {
    row: 'activity attention', label: 'an activity marked as needing attention', expect: 'read', sameDocuments: true, where: 'the activity Listen to Music\'s attention mark',
    change: (d) => { activity(d, 'Listen to Music').attention = [{ happened: 'marked', message: 'the receiver is new' }]; },
  },
  {
    // Subscreens are drawn by the families whose screens a configuration draws; the Touch draws its own. Stated with
    // no entry opening them, so the subscreens are the first part the build meets.
    row: 'activity subscreens', label: 'an activity\'s subscreens', expect: 'not read', where: 'the activity Listen to Music\'s subscreens',
    change: (d) => { activity(d, 'Listen to Music').subscreens = [{ name: 'Extra', screen: [{ device: 'Plex', command: 'Info' }] }]; },
  },
  {
    row: 'activity screen subscreen', label: 'an entry of an activity\'s screen opening a subscreen', expect: 'not read',
    where: 'the activity Listen to Music\'s screen item 1, opening the subscreen Extra',
    change: (d) => { const a = activity(d, 'Listen to Music'); a.subscreens = [{ name: 'Extra', screen: [{ device: 'Plex', command: 'Info' }] }]; a.screen = [{ subscreen: 'Extra' }]; },
  },
  {
    row: 'device subscreens', label: 'a device\'s subscreens', expect: 'not read', where: 'the device Plex\'s subscreens',
    change: (d) => { device(d, 'Plex').subscreens = [{ name: 'More', screen: [{ device: 'Plex', command: 'Info' }] }]; },
  },
  {
    // A subscreen's own colour is a part of the subscreens row: refused with them, and named on its own, so a family
    // that came to draw subscreens and not their colours would still say so.
    row: 'activity subscreens', label: 'a subscreen\'s own colour', expect: 'not read',
    where: 'the activity Listen to Music\'s subscreen Extra\'s colour',
    refusedAs: 'the activity Listen to Music\'s subscreens',
    change: (d) => { activity(d, 'Listen to Music').subscreens = [{ name: 'Extra', colour: '#204060', screen: [{ device: 'Plex', command: 'Info' }] }]; },
  },
  // A button in a colour of its own, an activity's row, a device's row and a screen entry's box: drawn by the Harmony
  // One's family alone, so the Touch's build refuses each as not built rather than drop the colour unseen.
  {
    row: 'activity colour', label: 'an activity\'s button colour', expect: 'not read', where: 'the activity Watch TV\'s colour',
    change: (d) => { activity(d, 'Watch TV').colour = '#204060'; },
  },
  {
    row: 'device colour', label: 'a device\'s button colour', expect: 'not read', where: 'the device Blu-ray\'s colour',
    change: (d) => { device(d, 'Blu-ray').colour = '#204060'; },
  },
  {
    row: 'activity screen channel', label: 'a screen entry tuning a channel', expect: 'not read', where: 'the activity Watch TV\'s screen item 1, tuning the channel 12 through LG TV',
    change: (d) => { activity(d, 'Watch TV').screen[0] = { device: 'LG TV', channel: '12' }; },
  },
  {
    row: 'activity screen colour', label: 'a screen entry\'s button colour', expect: 'not read', where: 'the activity Watch TV\'s screen item 1\'s colour',
    change: (d) => { activity(d, 'Watch TV').screen[0].colour = '#204060'; },
  },
];

const build = (document: Json): string => {
  const built = buildFromRecipe(document, { builtAt: BUILT_AT, account: ACCOUNT as never });
  assert.equal(built.kind, 'documents');
  return JSON.stringify((built as { documents: unknown }).documents);
};

test('every row of the table has a case and every case names a row, and the members read are exactly the table\'s', () => {
  assert.deepEqual([...new Set(CASES.map((one) => one.row))].sort(), VERSION_TWO.map(rowKey).sort());
  // The members of timing and power the table marks read, asked of the table one by one above, and the cases' count.
  const readMembers = (row: string): string[] => CASES.filter((one) => one.row === row && one.expect === 'read').map((one) => one.member!);
  assert.deepEqual(readMembers('device timing'), ['interKeyDelay', 'interDeviceDelay', 'powerOnDelay', 'inputDelay', 'pressMinRepeats']);
  assert.deepEqual(readMembers('device power'), ['alwaysOn']);
  const counts = ['read', 'not read', 'none']
    .map((expect) => CASES.filter((one) => one.expect === expect).length);
  assert.deepEqual(counts, [31, 25, 5]);
});

test('each case states the part it says, and the table says of it what the case expects', () => {
  for (const one of CASES) {
    const document = reference();
    one.change(document);
    const part = versionTwoFields(readRecipe(document)).find((stated) => stated.where === one.where);
    assert.ok(part !== undefined, `${one.label}: no part ${one.where}`);
    const said: Expect = part.inert === true ? 'none' : part.readBy.includes('document') ? 'read' : 'not read';
    assert.equal(said, one.expect, one.label);
  }
});

test('a field the table says the Harmony Touch reads changes its documents, but an attention mark, which changes nothing by design, one marked unread is refused as not built, and a part waiting on nothing, highestIds, the document\'s id or a definition\'s source, changes nothing', () => {
  const plainest = build(reference());
  const outcomes: Record<Expect, string[]> = { read: [], 'not read': [], none: [] };
  for (const one of CASES) {
    const document = reference();
    let plain = plainest;
    if (one.base !== undefined) {
      one.base(document);
      plain = build(document);
    }
    one.change(document);
    if (one.expect === 'not read') {
      assert.throws(() => build(document), (error: unknown) => error instanceof NotBuiltError
        && error.message.includes(one.refusedAs ?? one.where), one.label);
    } else {
      assert.equal(build(document) !== plain, one.expect === 'read' && one.sameDocuments !== true, one.label);
    }
    outcomes[one.expect].push(one.label);
  }
  assert.deepEqual([outcomes.read.length, outcomes['not read'].length, outcomes.none.length], [31, 25, 5]);
});
