/**
 * The fields of the recipe's version 2: one document shape for every model, where a Harmony Touch's own
 * block held what a person chose about a device or an activity. Each field read as strictly as the fields of version
 * 1: one test per field, a value it takes and the values it refuses, with the reason the refusal names.
 *
 * **Why every field has its refusals listed rather than one sample**: the reader is the only thing between a document
 * written by an application and a build, and a field read loosely is a field whose misspelling becomes a default.
 * **And why a field of version 2 is refused in a document of version 1**: the reader of version 1 refused every field
 * it did not know, so that refusal is what "a document of version 1 reads as before" means, and the last test holds
 * it for every field. The references state those their builds read and no other, the last test holds that too, and
 * their fingerprints are held by `references.test.ts`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { readRecipe, RecipeError, unbuiltFields, VERSION_TWO, versionTwoFields, type Recipe } from '../../src/recipe/recipe.ts';

type Json = Record<string, unknown>;

/**
 * A document of version 2 with two devices and one activity that uses both, and the fields given placed on the
 * document, the first device or the activity.
 */
function document(on: { readonly top?: Json; readonly device?: Json; readonly activity?: Json; readonly version?: number | null } = {}): Json {
  return {
    ...(on.version === null ? {} : { version: on.version ?? 2 }),
    model: { name: 'Harmony One', skin: 54 },
    devices: [{ name: 'Television', device: 'Sony/KDL-32W705B', ...on.device }, { name: 'Receiver', device: 'Denon/AVR-1912' }],
    activities: [{
      name: 'Watch TV', type: 'WatchTV',
      devices: [{ device: 'Television', roles: ['Display'] }, { device: 'Receiver', roles: ['Volume'] }],
      ...on.activity,
    }],
    ...on.top,
  };
}

/** The value a field reads as, after a round trip through JSON, which a document makes on every save. */
function readBack(json: Json): Recipe {
  const read = readRecipe(json);
  assert.deepEqual(readRecipe(JSON.parse(JSON.stringify(read))), read, 'a document read and written reads the same');
  return read;
}

/** Each refusal of a field, as `[value, what the refusal says]`. */
function refuses(place: 'top' | 'device' | 'activity', field: string, cases: readonly (readonly [unknown, RegExp])[]): void {
  for (const [value, said] of cases) {
    assert.throws(() => readRecipe(document({ [place]: { [field]: value } })),
      (error: unknown) => error instanceof RecipeError && said.test(error.message), `${field} ${JSON.stringify(value)} refused as ${String(said)}`);
  }
}

test('a device\'s timing takes the catalogue\'s own members, each a whole number but the one flag, and refuses anything else', () => {
  const timing = { interKeyDelay: 300, interDeviceDelay: 500, powerOnDelay: 8000, pressMinRepeats: 2, isInterKeyDelayOptimized: false };
  assert.deepEqual(readBack(document({ device: { timing } })).devices[0]!.timing, timing);
  refuses('device', 'timing', [
    [{ interKeyDelay: -1 }, /interKeyDelay is not a whole number from 0/],
    [{ interKeyDelay: 2.5 }, /interKeyDelay is not a whole number from 0/],
    [{ delay: 300 }, /has a field delay no recipe has/],
    [{ isInterKeyDelayOptimized: 1 }, /isInterKeyDelayOptimized is not true or false/],
    [{}, /timing states nothing/],
    [300, /timing is not an object/],
  ]);
});

test('a device\'s power takes the catalogue\'s members as steps, and always on, and refuses a type or a step it does not know', () => {
  const power = { type: 'toggle', toggle: [{ kind: 'send', command: 'PowerToggle', holdMs: 1000 }], onReset: [{ kind: 'state', state: 'Input', value: 'HDMI 1' }], alwaysOn: true };
  assert.deepEqual(readBack(document({ device: { power } })).devices[0]!.power, power);
  assert.deepEqual(readBack(document({ device: { power: { alwaysOn: true } } })).devices[0]!.power, { alwaysOn: true });
  refuses('device', 'power', [
    [{ type: 'sometimes' }, /type is none of discrete, toggle, none, unknown/],
    [{ on: [{ kind: 'blink' }] }, /on's step 1 is of no kind a step has/],
    [{ on: [{ kind: 'send' }] }, /on's step 1 has no command/],
    [{ on: [{ kind: 'wait', ms: 200, command: 'PowerOn' }] }, /has a field command no recipe has/],
    [{ alwaysOn: 'yes' }, /alwaysOn is not true or false/],
    [{ keptOn: true }, /has a field keptOn no recipe has/],
    [{}, /power states nothing/],
  ]);
});

test('a device\'s input sent every time is true or false, and refuses anything else', () => {
  assert.equal(readBack(document({ device: { alwaysSendInput: true } })).devices[0]!.alwaysSendInput, true);
  assert.equal(readBack(document({ device: { alwaysSendInput: false } })).devices[0]!.alwaysSendInput, false);
  refuses('device', 'alwaysSendInput', [['yes', /alwaysSendInput is not true or false/], [1, /alwaysSendInput is not true or false/]]);
});

test('a device\'s channel tuning takes the catalogue\'s shape, its steps naming commands, and refuses digits below one', () => {
  const channelTuning = { fixedDigits: 2, start: [{ kind: 'wait', ms: 200 }], finish: [{ kind: 'send', command: 'Enter' }], greaterTen: [{ kind: 'hold', command: 'Dash' }] };
  assert.deepEqual(readBack(document({ device: { channelTuning } })).devices[0]!.channelTuning, channelTuning);
  refuses('device', 'channelTuning', [
    [{ fixedDigits: 0 }, /fixedDigits is not a whole number from 1/],
    [{ start: 'Enter' }, /start is not a list/],
    [{ finish: ['Enter'] }, /finish's step 1 is not an object/],
    [{ digits: 2 }, /has a field digits no recipe has/],
    [{}, /channel tuning states nothing/],
  ]);
});

test('a device\'s screen is stated whole, an empty list for none, each entry a command with its label', () => {
  assert.deepEqual(readBack(document({ device: { screen: [] } })).devices[0]!.screen, []);
  const screen = [{ device: 'Television', command: 'Netflix', label: 'Films' }, { device: 'Receiver', command: 'ModeMovie' }];
  assert.deepEqual(readBack(document({ device: { screen } })).devices[0]!.screen, screen);
  refuses('device', 'screen', [
    [[{ device: 'Television' }], /screen item 1 has no command/],
    [[{ device: 'Television', command: 'Netflix', colour: 'red' }], /colour is not a colour written #rrggbb/],
    [[{ device: 'Television', command: 'Netflix', tint: 'red' }], /has a field tint no recipe has/],
    [[{ device: 'Television', command: 'Netflix', label: '' }], /label is not a name/],
    [[{ sequence: 'Films' }], /screen item 1 has a field sequence no recipe has/],
    [{ device: 'Television', command: 'Netflix' }, /screen is not a list/],
  ]);
});

test('a device\'s commands take a code of either kind and a sending part, by command name, and refuse an entry stating nothing', () => {
  const commands = {
    Netflix: { code: { keycode: 'NEC1:4:0:12' } },
    PowerToggle: { code: { learned: [9000, 4500], periodNs: 26315 } },
    // A run opening on a pause, and two pauses side by side, each spelt with a 0.
    Eject: { code: { learned: [0, 50000, 9000, 4500, 0, 560], held: [560, 560], periodNs: 26315 } },
    // A held key's wait and pace beside a count and a lead in; a hold is on a command of its own, since a command held
    // for a time does not repeat and so takes neither a wait nor a pace.
    VolumeUp: { sending: { copies: 2, heldDelayMs: 300, heldPaceMs: 108.5, leadInMs: 0 } },
    Mute: { sending: { copies: 2, holdMs: 500, leadInMs: 0 } },
  };
  assert.deepEqual(readBack(document({ device: { commands } })).devices[0]!.commands, commands);
  refuses('device', 'commands', [
    // A hold excludes the wait and the pace, each named in a person's words; the control is the two commands above,
    // which state the same values apart and read back.
    [{ VolumeUp: { sending: { holdMs: 500, heldDelayMs: 300 } } }, /command VolumeUp's sending states a hold beside a wait before a held key repeats/],
    [{ VolumeUp: { sending: { holdMs: 500, heldPaceMs: 108.5 } } }, /command VolumeUp's sending states a hold beside a pace for a held key/],
    [{ Netflix: {} }, /command Netflix states nothing/],
    [{ Netflix: { code: { keycode: '' } } }, /keycode is not a name/],
    [{ Netflix: { code: { keycode: 'NEC1:4:0:12', learned: [] } } }, /has a field keycode no recipe has/],
    [{ Netflix: { code: { learned: [], periodNs: 26315 } } }, /command Netflix's code's run is empty/],
    // A run is whole numbers of microseconds from 0: a negative, a fraction and anything but a number are refused at
    // their place, in the first run and the others alike.
    [{ Netflix: { code: { learned: [9000, -4500], periodNs: 26315 } } }, /code's run's entry 2 is not a whole number from 0/],
    [{ Netflix: { code: { learned: [9000, 4500.5], periodNs: 26315 } } }, /code's run's entry 2 is not a whole number from 0/],
    [{ Netflix: { code: { learned: ['9000'], periodNs: 26315 } } }, /code's run's entry 1 is not a whole number from 0/],
    [{ Netflix: { code: { learned: [{ mark: true, us: 560 }], periodNs: 26315 } } }, /code's run's entry 1 is not a whole number from 0/],
    [{ Netflix: { code: { learned: [9000], held: [560, null], periodNs: 26315 } } }, /code's held run's entry 2 is not a whole number from 0/],
    [{ Netflix: { code: { learned: [9000], toggled: { learned: [560, 1.5] }, periodNs: 26315 } } }, /toggled group's run's entry 2 is not a whole number from 0/],
    // A 0 is a duration of no length that marks the turn: first, or between two durations, and nowhere else.
    [{ Netflix: { code: { learned: [9000, 4500, 0], periodNs: 26315 } } }, /run's entry 3 is a 0 last/],
    [{ Netflix: { code: { learned: [0], periodNs: 26315 } } }, /run's entry 1 is a 0 last/],
    [{ Netflix: { code: { learned: [9000, 0, 0, 4500], periodNs: 26315 } } }, /run's entries 2 and 3 are two 0s together/],
    [{ VolumeUp: { sending: { copies: 0 } } }, /copies is not a whole number from 1/],
    [{ VolumeUp: { sending: { heldPaceMs: -1 } } }, /heldPaceMs is not a number of milliseconds from 0/],
    [{ VolumeUp: { sending: { holdMs: -1 } } }, /holdMs is not a number of milliseconds from 0/],
    [{ VolumeUp: { sending: { heldDelayMs: 'long' } } }, /heldDelayMs is not a number of milliseconds from 0/],
    [{ VolumeUp: { sending: { repeatMs: 100 } } }, /has a field repeatMs no recipe has/],
    [{ VolumeUp: { sending: {} } }, /sending states nothing/],
    [{ VolumeUp: { tuning: {} } }, /has a field tuning no recipe has/],
    [{}, /commands states nothing/],
  ]);
});

test('a command of the definition is taken away by the mark alone, true, with no code and no sending beside it', () => {
  const commands = {
    Netflix: { removed: true },
    VolumeUp: { sending: { copies: 2 } },
  };
  const onlyTrue = /command Netflix is taken away only as true/;
  const beside = /command Netflix is taken away and states a code or a sending beside it/;
  const code = { keycode: 'NEC1:4:0:12' };

  assert.deepEqual(readBack(document({ device: { commands } })).devices[0]!.commands, commands);
  refuses('device', 'commands', [
    [{ Netflix: { removed: false } }, onlyTrue],
    [{ Netflix: { removed: 'yes' } }, onlyTrue],
    [{ Netflix: { removed: true, code } }, beside],
    [{ Netflix: { removed: true, sending: { copies: 2 } } }, beside],
  ]);
});

test('a device\'s inputs take the catalogue\'s shape member by member, each input named once, and keep an empty list', () => {
  const inputs = {
    type: 2,
    list: [
      {
        name: 'HDMI 1',
        commands: [{ kind: 'send', command: 'InputHdmi1' }],
        ports: ['HDMI'],
      },
      { name: 'TV' },
    ],
    next: [{ kind: 'send', command: 'InputNext' }],
    start: [{ kind: 'wait', ms: 300 }],
    canSkip: false,
  };
  assert.deepEqual(readBack(document({ device: { inputs } })).devices[0]!.inputs, inputs);
  // A list of none is a person's statement that the device has no input to choose, and stays.
  assert.deepEqual(readBack(document({ device: { inputs: { list: [] } } })).devices[0]!.inputs, { list: [] });
  refuses('device', 'inputs', [
    [{ type: -1 }, /inputs's type is not a whole number from 0/],
    [{ list: 'HDMI 1' }, /inputs's list is not a list/],
    [{ list: [{ commands: [] }] }, /input 1 has no name/],
    [{ list: [{ name: 'HDMI 1' }, { name: 'HDMI 1' }] }, /inputs name one input twice/],
    [
      { list: [{ name: 'HDMI 1', commands: [{ kind: 'blink' }] }] },
      /input 1's commands's step 1 is of no kind a step has/,
    ],
    [{ list: [{ name: 'HDMI 1', socket: 'HDMI' }] }, /has a field socket no recipe has/],
    [{ list: [{ name: 'HDMI 1', ports: [''] }] }, /port 1 is not a name/],
    [{ next: 'InputNext' }, /next is not a list/],
    [{ canSkip: 1 }, /canSkip is not true or false/],
    [{ cycle: true }, /has a field cycle no recipe has/],
    [{}, /inputs states nothing/],
  ]);
});

test('a device\'s states take the catalogue\'s shape by state name, each state whole and each value named once', () => {

  const states = {
    Picture: {
      values: [
        { name: 'Aerial', select: [{ setType: 2, steps: [{ kind: 'send', command: 'InputTv' }, { kind: 'wait', ms: 2000 }] }] },
        { name: 'Box', select: [{ setType: 1, steps: [{ kind: 'send', command: 'InputHdmi1' }] }] },
        { name: 'Other' },
      ],
      previous: [{ kind: 'send', command: 'Back' }],
      valueDelay: 500,
    },
    Tuner: { values: [{ name: 'DTV' }, { name: 'Radio' }], next: [{ kind: 'send', command: 'InputTv' }] },
  };

  assert.deepEqual(readBack(document({ device: { states } })).devices[0]!.states, states);
  refuses('device', 'states', [
    [{ Picture: {} }, /state Picture has no values/],
    [{ Picture: { values: [] } }, /state Picture's values is empty/],
    [{ Picture: { values: [{ name: 'Box' }, { name: 'Box' }] } }, /state Picture names one value twice/],
    [{ Picture: { values: [{ select: [] }] } }, /state Picture's value 1 has no name/],
    [{ Picture: { values: [{ name: 'Box', select: [{ setType: -1, steps: [] }] }] } }, /way 1's setType is not a whole number from 0/],
    [{ Picture: { values: [{ name: 'Box', select: [{ setType: 1, commands: [] }] }] } }, /way 1 has a field commands no recipe has/],
    [{ Picture: { values: [{ name: 'Box', select: [{ setType: 1, steps: [{ kind: 'blink' }] }] }] } }, /steps's step 1 is of no kind a step has/],
    [{ Picture: { values: [{ name: 'Box' }], cycle: true } }, /has a field cycle no recipe has/],
    [{ Picture: { values: [{ name: 'Box' }], valueDelay: 1.5 } }, /valueDelay is not a whole number from 0/],
    [{ Picture: [] }, /state Picture is not an object/],
    [{}, /states states nothing/],
  ]);

});

test('a carried definition says where it came from by a name, and a definition without one reads as not known', () => {
  const definition = {
    record: { codeset: 'codesets/aa/bb.json' },
    commands: [{ name: 'Mute', keycode: 'G:NEC 32 Bit:()(0x1)():3' }],
  };
  const archived = {
    ...definition,
    source: 'archive',
  };
  const read = readBack(document({ device: { definition: archived } }));

  assert.equal(read.devices[0]!.definition!.source, 'archive');
  // Absent is not known, and nothing is put in its place.
  assert.deepEqual(readBack(document({ device: { definition } })).devices[0]!.definition, definition);
  refuses('device', 'definition', [
    [{ ...definition, source: '' }, /definition's source is not a name/],
    [{ ...definition, source: 1 }, /definition's source is not a name/],
    [{ ...definition, origin: 'archive' }, /has a field origin no recipe has/],
  ]);
});

test('a key takes a double press, of either owner, and refuses a press there is none of', () => {
  const keys = [{ key: 'Play', press: 'double', action: { nothing: true } }, { key: 'Play', action: { device: 'Television', command: 'Play' } }];
  assert.deepEqual(readBack(document({ device: { keys } })).devices[0]!.keys, keys);
  assert.deepEqual(readBack(document({ activity: { keys } })).activities[0]!.keys, keys);
  refuses('device', 'keys', [
    [[{ key: 'Play', press: 'triple', action: { nothing: true } }], /pressed neither short, held nor double/],
    [[{ key: 'Play', press: 'double', action: { nothing: true } }, { key: 'Play', press: 'double', action: { nothing: true } }], /states one key twice/],
  ]);
});

test('an activity\'s opening screen is a word its family names, which this reader does not judge', () => {
  assert.equal(readBack(document({ activity: { opensOn: 'Favorites' } })).activities[0]!.opensOn, 'Favorites');
  refuses('activity', 'opensOn', [[3, /opensOn is not a name/], ['', /opensOn is not a name/]]);
  assert.equal(readBack(document({ activity: { icon: 'television-play' } })).activities[0]!.icon, 'television-play');
  refuses('activity', 'icon', [[3, /icon is not a name/], ['', /icon is not a name/]]);
});

test('an activity\'s hold on the favourites is true or false, and two activities holding them are refused', () => {
  assert.equal(readBack(document({ activity: { favourites: true } })).activities[0]!.favourites, true);
  assert.equal(readBack(document({ activity: { favourites: false } })).activities[0]!.favourites, false);
  refuses('activity', 'favourites', [['yes', /favourites is not true or false/]]);
  const two = document({ activity: { favourites: true } });
  const activity = (two['activities'] as Json[])[0]!;
  two['activities'] = [activity, { ...activity, name: 'Watch a film' }];
  assert.throws(() => readRecipe(two), /two activities hold the favourites/);
});

test('an activity\'s activity key is a place counted from 0 or none, and two activities stating one key are refused', () => {

  assert.equal(readBack(document({ activity: { activityKey: 0 } })).activities[0]!.activityKey, 0);
  assert.equal(readBack(document({ activity: { activityKey: 'none' } })).activities[0]!.activityKey, 'none');
  // Which places a model has is the model's to say, so a place past every model's keys still reads.
  assert.equal(readBack(document({ activity: { activityKey: 9 } })).activities[0]!.activityKey, 9);
  refuses('activity', 'activityKey', [
    [-1, /activity key is neither a place counted from 0 nor none/],
    [1.5, /activity key is neither a place counted from 0 nor none/],
    ['Watch TV', /activity key is neither a place counted from 0 nor none/],
    [null, /activity key is neither a place counted from 0 nor none/],
  ]);

  const two = document({ activity: { activityKey: 2 } });
  const activity = (two['activities'] as Json[])[0]!;
  two['activities'] = [activity, { ...activity, name: 'Watch a film' }];
  assert.throws(() => readRecipe(two), /activities Watch TV and Watch a film are both on activity key 2/);

  // The control: two activities on no key, and two on two keys, are read.
  two['activities'] = [{ ...activity, activityKey: 'none' }, { ...activity, name: 'Watch a film', activityKey: 'none' }];
  assert.equal(readRecipe(two).activities.length, 2);
  two['activities'] = [activity, { ...activity, name: 'Watch a film', activityKey: 1 }];
  assert.deepEqual(readRecipe(two).activities.map((one) => one.activityKey), [2, 1]);

});

test('an activity\'s power order names each of its devices once, by name, and nothing else', () => {
  assert.deepEqual(readBack(document({ activity: { powerOrder: ['Receiver', 'Television'] } })).activities[0]!.powerOrder, ['Receiver', 'Television']);
  refuses('activity', 'powerOrder', [
    [['Television'], /power order does not name each of its devices once/],
    [['Television', 'Receiver', 'Television'], /power order does not name each of its devices once/],
    [['Television', 'Receiver', 'Player'], /power order does not name each of its devices once/],
    [['Television', ''], /power order 2 is not a name/],
    [{ Television: [1, 2] }, /power order is not a list/],
  ]);
});

test('an activity\'s sequences send commands by name and pause in tenths, each named once with a step that sends', () => {
  const sequences = [{ id: 's1', name: 'Films', steps: [{ device: 'Television', command: 'Netflix' }, { pause: 10 }, { device: 'Receiver', command: 'ModeMovie' }] }];
  assert.deepEqual(readBack(document({ activity: { sequences } })).activities[0]!.sequences, sequences);
  refuses('activity', 'sequences', [
    [[{ name: 'Films', steps: [{ pause: 3 }] }], /sequence 1 sends nothing: it has pauses alone/],
    [[{ name: 'Films', steps: [] }], /sequence 1's steps is empty/],
    // A scan code is one family's number, so a step names its command.
    [[{ name: 'Films', steps: [{ device: 'Television', scan: 3 }] }], /has a field scan no recipe has/],
    [[{ name: 'Films', steps: [{ pause: 0 }, { device: 'Television', command: 'Netflix' }] }], /pauses for no whole number of tenths/],
    [[{ name: 'Films', steps: [{ device: 'Television', command: 'Netflix' }] }, { name: 'Films', steps: [{ device: 'Television', command: 'Play' }] }], /names one sequence twice/],
    [[], /sequences is empty/],
  ]);
  // A sequence's id is the document's: two activities' sequences under one id are refused, as two devices are.
  const two = document({ activity: { sequences } });
  const activity = (two['activities'] as Json[])[0]!;
  two['activities'] = [activity, { ...activity, name: 'Watch a film' }];
  assert.throws(() => readRecipe(two), /two of the sequences have one id/);
});

test('an activity\'s extra steps at its start and end send, pause, run one of its own sequences or tune a channel', () => {
  const sequences = [{ name: 'Films', steps: [{ device: 'Television', command: 'Netflix' }] }];
  // A channel's digits are text, so the leading zero of 07 survives as it does in a favourite channel.
  const steps = [{ device: 'Television', command: 'InputHdmi1' }, { pause: 5 }, { sequence: 'Films' }, { device: 'Television', channel: '07' }];
  for (const field of ['start', 'end'] as const) {
    assert.deepEqual(readBack(document({ activity: { sequences, [field]: steps } })).activities[0]![field], steps);
    refuses('activity', field, [
      [[], new RegExp(`${field} is empty`)],
      [[{ sequence: 'Films' }], /runs the sequence Films, which is not one of the activity's/],
      [[{ pause: 0 }], /pauses for no whole number of tenths/],
      [[{ device: 'Television', scan: 3 }], /has a field scan no recipe has/],
      [[{ device: 'Television', channel: 7 }], /tunes no channel of digits written as text/],
      [[{ device: 'Television', channel: '7-1' }], /tunes no channel of digits written as text/],
      [[{ device: 'Television', channel: '' }], /tunes no channel of digits written as text/],
      [[{ device: 'Television', channel: '7', command: 'Enter' }], /has a field command no recipe has/],
      [[{ channel: '7' }], /has no device/],
    ]);
  }
  // A channel step tunes through a device of the document, as a command step sends to one; whether a model takes one
  // the activity does not use is its family's to say, so the reader takes it.
  const json = document({ activity: { end: [{ device: 'Player', channel: '7' }] } });
  assert.throws(() => readRecipe(json), /end step 1 sends to Player, which is no device of the recipe/);
  (json['devices'] as Json[]).push({ name: 'Player', device: 'Sony/BDP-S1500' });
  assert.deepEqual(readBack(json).activities[0]!.end, [{ device: 'Player', channel: '7' }]);
  // A channel step is the activity's own and never a sequence's, whose steps send a command or pause.
  refuses('activity', 'sequences', [[[{ name: 'Films', steps: [{ device: 'Television', channel: '7' }] }], /has a field channel no recipe has/]]);
});

test('an activity\'s screen takes a label on a command and one of its sequences by name, and refuses a sequence written out with steps by key scans in any version', () => {
  const sequences = [{ name: 'Films', steps: [{ device: 'Television', command: 'Netflix' }] }];
  const screen = [{ device: 'Television', command: 'Netflix', label: 'Films' }, { sequence: 'Films' }];
  assert.deepEqual(readBack(document({ activity: { sequences, screen } })).activities[0]!.screen, screen);
  refuses('activity', 'screen', [
    [[{ sequence: 'Films' }], /names the sequence Films, which is not one of the activity's/],
    [[{ device: 'Television', command: 'Netflix', label: 3 }], /label is not a name/],
  ]);
  // A sequence is written by its commands and in no other form: an entry stating its steps where it sits, each a
  // device's key by its scan code, is a shape the reader does not know, in a document of version 1 as of version 2,
  // and beside a sequence of the activity's own of the same name too.
  const written = [{ sequence: 'Old', steps: [{ device: 'Television', scan: 3 }, { pause: 20 }] }];
  for (const version of [1, 2]) {
    assert.throws(() => readRecipe(document({ version, activity: { screen: written } })),
      (error: unknown) => error instanceof RecipeError && /screen item 1 has a field steps no recipe has/.test(error.message), `version ${version}`);
  }
  assert.throws(() => readRecipe(document({ activity: { sequences, screen: [{ sequence: 'Films', steps: [{ device: 'Television', scan: 3 }] }] } })),
    /screen item 1 has a field steps no recipe has/);
  // The control: the same entry by its name alone, with the sequence of the activity's own, reads.
  readBack(document({ activity: { sequences: [{ name: 'Old', steps: [{ device: 'Television', command: 'Netflix' }, { pause: 20 }] }], screen: [{ sequence: 'Old' }] } }));
});

test('the settings take a text, a number or true or false by name, and the highest ids given whole numbers by kind', () => {
  const settings = { TouchSound: true, Brightness: 20, Language: 'en' };
  assert.deepEqual(readBack(document({ top: { settings } })).settings, settings);
  refuses('top', 'settings', [
    [{ Brightness: null }, /setting Brightness is neither a text, a number nor true or false/],
    [{ Brightness: [20] }, /setting Brightness is neither/],
    [{}, /settings states nothing/],
  ]);
  assert.deepEqual(readBack(document({ top: { highestIds: { device: 5, sequence: 0 } } })).highestIds, { device: 5, sequence: 0 });
  refuses('top', 'highestIds', [
    [{ device: -1 }, /highest device id is not a whole number from 0/],
    [{ remote: 1 }, /has a field remote no recipe has/],
    [{}, /highest ids states nothing/],
  ]);
  // An id past the highest the document says was given contradicts it: the next id given could be one in use.
  const past = document({ top: { highestIds: { device: 1 } }, device: { id: 'd2' } });
  assert.throws(() => readRecipe(past), /the device d2 has a number past 1/);
  // An id written by hand, not of the toolkit's form, is no number and is not judged.
  readBack(document({ top: { highestIds: { device: 1 } }, device: { id: 'television' } }));
});

test('a name a record is keyed by is never __proto__ nor empty, so no command or setting stated can vanish from the document', () => {
  // Parsed from text, as a file arrives: JSON.parse makes __proto__ an own member, where an object literal would not,
  // and a record built by assignment would take it as its prototype and drop the entry.
  const commands = JSON.parse('{"version":2,"model":{"name":"Harmony One","skin":54},"activities":[],'
    + '"devices":[{"name":"Television","device":"Sony/KDL-32W705B","commands":{"__proto__":{"code":{"keycode":"NEC1:1:0:1"}}}}]}') as unknown;
  assert.throws(() => readRecipe(commands), /commands has an entry named __proto__/);
  const settings = JSON.parse('{"__proto__":true}') as Json;
  assert.throws(() => readRecipe(document({ top: { settings } })), /settings has an entry named __proto__/);
  refuses('device', 'commands', [[{ '': { code: { keycode: 'NEC1:1:0:1' } } }, /commands has an entry with no name/]]);
  refuses('top', 'settings', [[{ '': 20 }, /settings has an entry with no name/]]);
  // The control: the same command under an ordinary name is kept, and the guard sees it.
  const kept = readBack(document({ device: { commands: { Netflix: { code: { keycode: 'NEC1:1:0:1' } } } } }));
  assert.deepEqual(unbuiltFields(kept).map((one) => one.where), ['the device Television\'s command Netflix\'s code']);
});

test('numbers past the safe whole numbers are refused, in the highest ids and the timing', () => {
  refuses('top', 'highestIds', [[{ device: 2 ** 53 }, /highest device id is not a whole number from 0/]]);
  refuses('device', 'timing', [[{ interKeyDelay: 2 ** 53 }, /interKeyDelay is not a whole number from 0/]]);
  readBack(document({ top: { highestIds: { device: 2 ** 53 - 1 } } }));
});

test('the steps, screens and keys of version 2 name what the document holds: the document\'s devices and the activity\'s sequences', () => {
  const three = (on: Parameters<typeof document>[0]): Json => {
    const json = document(on);
    (json['devices'] as Json[]).push({ name: 'Player', device: 'Sony/BDP-S1500' });
    return json;
  };
  const refused = (json: Json, said: RegExp): void => {
    assert.throws(() => readRecipe(json), (error: unknown) => error instanceof RecipeError && said.test(error.message), String(said));
  };
  // A step sending to a device the document does not hold: in a sequence, at the start, at the end.
  const toPlayer = [{ device: 'Player', command: 'Play' }];
  refused(document({ activity: { sequences: [{ name: 'Films', steps: toPlayer }] } }), /sequence Films's step 1 sends to Player, which is no device of the recipe/);
  refused(document({ activity: { start: toPlayer } }), /start step 1 sends to Player, which is no device of the recipe/);
  refused(document({ activity: { end: toPlayer } }), /end step 1 sends to Player, which is no device of the recipe/);
  // A step sending to a device of the document the activity does not use reads, as a screen's entry sending to one
  // does: whether the remote takes it is the model's, and its family's check and build refuse it where it does not.
  const read = readBack(three({ activity: { sequences: [{ name: 'Films', steps: toPlayer }], start: toPlayer, end: toPlayer } })).activities[0]!;
  assert.deepEqual([read.sequences![0]!.steps, read.start, read.end], [toPlayer, toPlayer, toPlayer]);
  // A screen naming a device the document does not hold, a device's own and an activity's in version 2.
  refused(document({ device: { screen: [{ device: 'Amplifier', command: 'Up' }] } }), /device Television's screen item 1 names Amplifier, which is no device of the recipe/);
  refused(document({ activity: { screen: [{ device: 'Amplifier', command: 'Up' }] } }), /activity Watch TV's screen item 1 names Amplifier, which is no device of the recipe/);
  // A device's own screen may send to any device of the document, as device mode does.
  readBack(three({ device: { screen: [{ device: 'Player', command: 'Play' }] } }));
  // A key running a sequence the activity does not name, and a device's key running one at all.
  refused(document({ activity: { keys: [{ key: 'Play', action: { sequence: 'Films' } }] } }), /Play key runs the sequence Films, which is not one of the activity's/);
  refused(document({ device: { keys: [{ key: 'Play', action: { sequence: 'Films' } }] } }), /device Television's Play key runs the sequence Films, and a device has no sequences/);
  // One of the activity's sequences is one a key may run.
  readBack(document({ activity: { sequences: FILMS, keys: [{ key: 'Play', action: { sequence: 'Films' } }] } }));
  // A sequence's id of no form the toolkit gives.
  refused(document({ activity: { sequences: [{ id: 'films', ...FILMS[0]! }] } }), /sequence 1's id films is not of the toolkit's form/);
  // What version 1 allowed it still does: an activity's screen naming a device the document lacks, and a key
  // running a sequence the activity does not name, are the check's to list and the build's to refuse.
  for (const on of [{ activity: { screen: [{ device: 'Amplifier', command: 'Up' }] } }, { activity: { keys: [{ key: 'Play', action: { sequence: 'Films' } }] } }, { device: { keys: [{ key: 'Play', action: { sequence: 'Films' } }] } }]) {
    readRecipe(document({ ...on, version: 1 }));
  }
});

/**
 * **One sample per entry of `VERSION_TWO`**, the table the reader takes its members of version 2 from and the guard
 * of every build walks, keyed as `owner.member` or `owner.member.form`. Each states that field alone, apart from what
 * it needs beside it to read, `parts` is how many parts the table must list for it and `inert` whether the table marks
 * it as a field no build reads. `alone`, where given, is the
 * document of version 1 to refuse instead, for a form whose neighbour would be refused first.
 */
const FILMS = [{ name: 'Films', steps: [{ device: 'Television', command: 'Netflix' }] }];
/** A model whose family's build reads neither the remote's settings nor an activity's own sequences. */
const H350 = { name: 'Harmony 350', skin: 104 } as const;
/** A model with a screen no page says could show an activity's icon, whose build stops on one. */
const H600 = { name: 'Harmony 600 EMEA', skin: 73 } as const;
/** A model whose family builds nothing from a document yet, so its build reads no device's input sent every time. */
const H885 = { name: 'Harmony 885', skin: 17 } as const;
const SAMPLES: Readonly<Record<string, { readonly on: Parameters<typeof document>[0]; readonly parts: number; readonly inert?: true; readonly alone?: Parameters<typeof document>[0]; readonly everyBuild?: true }>> = {
  // On the Harmony 350, whose family states no settings, so its build reads none: who reads the settings is told by the
  // model's family, `unbuilt-fields.test.ts`, and on the Harmony One they are read by its compiled build.
  'document.settings': { on: { top: { model: H350, settings: { Brightness: 20 } } }, parts: 1 },
  'document.highestIds': { on: { top: { highestIds: { device: 2 } } }, parts: 1, inert: true },
  // The document's own id, which no build reads but into our record, so nothing waits on it.
  'document.id': { on: { top: { id: '6f1c2b2e3d4a4b5c8d6e7f8091a2b3c4' } }, parts: 1, inert: true },
  // A favourite channel's name, on the Harmony One, whose build writes no favourite channel: read by the build of a
  // model whose family builds them, the Harmony 300, 350 and Touch's, so it waits on favourite channels being built here.
  'document.favourites.name': {
    on: { top: { favourites: [{ device: 'Television', channels: ['1', { channel: '07', name: 'Sport' }] }] } },
    parts: 1,
  },
  // A language the Harmony One has no words in, which is the one that waits: English and Dutch stated wait on nothing.
  'document.language': { on: { top: { language: 'fr' } }, parts: 1 },
  // On the Harmony 350, whose family keeps no place for an input delay and whose build reads no second repeat count: who
  // reads each member is told by the model's family, `unbuilt-fields.test.ts`, and on the Harmony One most are read by its
  // compiled build.
  'device.timing': { on: { top: { model: H350 }, device: { timing: { inputDelay: 300, minRepeats: 2 } } }, parts: 2 },
  // On the Harmony 350, whose family keeps no device always on: who reads it is told by the model's family,
  // `buildsAlwaysOn`, and on the Harmony One it is read by its compiled build.
  'device.power': { on: { top: { model: H350 }, device: { power: { alwaysOn: true } } }, parts: 1 },
  // On the Harmony 350, whose family composes no person's inputs: who reads them is told by the model's family,
  // `buildsStatedInputs`, and on the Harmony One they are read by its compiled build.
  'device.inputs': { on: { top: { model: H350 }, device: { inputs: { list: [{ name: 'HDMI 1' }] } } }, parts: 1 },
  // A device's states, on the Harmony 350 for the same reason: the builds that read a person's inputs read
  // the states they set beside them.
  'device.states': { on: { top: { model: H350 }, device: { states: { Picture: { values: [{ name: 'Aerial' }] } } } }, parts: 1 },
  // On the Harmony 885, whose family builds nothing from a document yet: who reads it is told by the model's family,
  // `buildsAlwaysSentInput`, and on the Harmony One it is read by its compiled build.
  'device.alwaysSendInput': { on: { top: { model: H885 }, device: { alwaysSendInput: true } }, parts: 1 },
  // On the Harmony 350, whose family sends no channel through a number sender of a device's own: who reads a channel
  // tuning is told by the model's family, `unbuilt-fields.test.ts`, and on the Harmony One its compiled build reads it.
  'device.channelTuning': { on: { top: { model: H350 }, device: { channelTuning: { fixedDigits: 2 } } }, parts: 1 },
  // On the Harmony 350, whose remotes show no screen: who reads a device's own screen is told by the model's family,
  // `buildsDeviceScreens`, and on the Harmony One it is read by its compiled build.
  'device.screen': { on: { top: { model: H350 }, device: { screen: [] } }, parts: 1 },
  // A device's subscreen, on the Harmony 350, whose remotes show no screen: who reads one is told by the model's family,
  // `buildsSubscreens`. Its one entry sends another device's command, the part of a device's screen no compiled family
  // builds, so the subscreen's entries are listed as the device's own screen's are.
  'device.subscreens': {
    on: {
      top: { model: H350 },
      device: {
        screen: [{ subscreen: 'Inputs' }],
        subscreens: [{ name: 'Inputs', screen: [{ device: 'Receiver', command: 'InputTuner' }] }],
      },
    },
    parts: 2,
  },
  // On the Harmony 350, whose family builds no lead in, since it sends digits and inputs as copies that carry none: who
  // reads each value of how a command is sent is told by the model's family, `unbuilt-fields.test.ts`, and on the
  // Harmony One every value is read by its compiled build.
  'device.commands': { on: { top: { model: H350 }, device: { commands: { Netflix: { code: { keycode: 'NEC1:4:0:12' }, sending: { leadInMs: 40 } } } } }, parts: 2 },
  'device.keys.double': { on: { device: { keys: [{ key: 'Play', press: 'double', action: { nothing: true } }] } }, parts: 1 },
  // Where a definition came from changes no byte a remote receives, so no build has anything to refuse in it.
  'device.definition.source': {
    on: {
      device: {
        definition: {
          record: { codeset: 'codesets/aa/bb.json' },
          commands: [],
          source: 'archive',
        },
      },
    },
    parts: 1, inert: true,
  },
  // Nor the release of the catalogue it was fetched at.
  'device.definition.release': {
    on: {
      device: {
        definition: {
          record: { codeset: 'codesets/aa/bb.json' },
          commands: [],
          release: '20261110',
        },
      },
    },
    parts: 1, inert: true,
  },
  // Nor the entry of a person's device library a device was copied from.
  'device.copiedFrom': { on: { device: { copiedFrom: { entry: 'e1', version: 'v1' } } }, parts: 1, inert: true },
  'activity.opensOn': { on: { activity: { opensOn: 'Favorites' } }, parts: 1 },
  // On the Harmony One, which has no activity keys, so its build reads none: who reads it is told by the model's family,
  // `buildsActivityKeys`, and on the Harmony 600, 650 and 700 it is read by their compiled build, `statedactivitykeys.test.ts`.
  'activity.activityKey': { on: { activity: { activityKey: 1 } }, parts: 1 },
  // On the Harmony 600, whose family draws no icon and of whose screen no page says whether it could show one: who reads
  // an activity's own icon is told by the model's family, `buildsActivityIcons`, the Harmony One's and the Touch's, and by
  // the model having no place for one, the Harmony 650's, 300's and 350's, `unbuilt-fields.test.ts`.
  'activity.icon': { on: { top: { model: H600 }, activity: { icon: 'television-play' } }, parts: 1 },
  'activity.favourites': { on: { activity: { favourites: true } }, parts: 1 },
  // On the Harmony 350, whose family switches an activity's devices in the document's order of devices: who reads a
  // power order is told by the model's family, `unbuilt-fields.test.ts`, and on the Harmony One it is read by its build.
  'activity.powerOrder': { on: { top: { model: H350 }, activity: { powerOrder: ['Television', 'Receiver'] } }, parts: 1 },
  // On the Harmony 350, whose family builds no extra step, as the sequences are: who reads an activity's steps is told
  // by the model's family, `unbuilt-fields.test.ts`, and on the Harmony One its commands and pauses are read by its
  // compiled build.
  'activity.start': { on: { top: { model: H350 }, activity: { start: [{ pause: 5 }] } }, parts: 1 },
  'activity.end': { on: { top: { model: H350 }, activity: { end: [{ pause: 5 }] } }, parts: 1 },
  // On the Harmony 350, whose family builds no sequence, as the settings are: who reads an activity's sequences is told
  // by the model's family, `unbuilt-fields.test.ts`, and on the Harmony One they are read by its compiled build.
  'activity.sequences': { on: { top: { model: H350 }, activity: { sequences: FILMS } }, parts: 1 },
  // On the Harmony 350, whose family draws no screen, as the sequences are: who reads an entry's label of its own is told
  // by the model's family, `unbuilt-fields.test.ts`, and on the Harmony One it is drawn by its compiled build.
  'activity.screen.label': { on: { top: { model: H350 }, activity: { screen: [{ device: 'Television', command: 'Netflix', label: 'Films' }] } }, parts: 1 },
  // What an entry shows and the circle behind it, on the Harmony 350, whose family draws no screen: who
  // reads them is told by the model's family, `buildsScreenIcons` and `buildsScreenCircles`.
  'activity.screen.shows': { on: { top: { model: H350 }, activity: { screen: [{ device: 'Television', command: 'Netflix', icon: 'filmstrip' }] } }, parts: 1 },
  'activity.screen.circle': { on: { top: { model: H350 }, activity: { screen: [{ device: 'Television', command: 'Netflix', circle: 'red' }] } }, parts: 1 },
  // A button in a colour of its own, on the Harmony 350, whose family draws no screen: who reads it is told by the
  // model's family, `buildsButtonColours`, the Harmony One's, `onebuttoncolours.test.ts`.
  'activity.screen.colour': { on: { top: { model: H350 }, activity: { screen: [{ device: 'Television', command: 'Netflix', colour: '#7a2e8a' }] } }, parts: 1 },
  'activity.colour': { on: { top: { model: H350 }, activity: { colour: '#7a2e8a' } }, parts: 1 },
  'device.colour': { on: { top: { model: H350 }, device: { colour: '#a0522d' } }, parts: 1 },
  'activity.screen.sequence': {
    on: { top: { model: H350 }, activity: { sequences: FILMS, screen: [{ sequence: 'Films' }] } }, parts: 1,
    alone: { top: { model: H350 }, activity: { screen: [{ sequence: 'Films' }] } },
  },
  // An activity's screen entry opening a subscreen, and the subscreen, on the Harmony 350 for the same reason: who reads
  // either is told by the model's family, `buildsSubscreens`. The subscreen's entries are listed as the activity's own
  // screen's are, a label of the person's own and one of its sequences among them.
  'activity.screen.subscreen': {
    on: {
      top: { model: H350 },
      activity: {
        screen: [{ subscreen: 'Extra' }],
        subscreens: [{ name: 'Extra', screen: [{ device: 'Television', command: 'Netflix' }] }],
      },
    },
    parts: 1,
  },
  'activity.subscreens': {
    on: {
      top: { model: H350 },
      activity: {
        sequences: FILMS,
        screen: [{ subscreen: 'Extra' }],
        subscreens: [{ name: 'Extra', screen: [{ device: 'Television', command: 'Netflix', label: 'Films' }, { sequence: 'Films' }] }],
      },
    },
    parts: 3,
  },
  // An entry tuning a channel, on the Harmony 350, whose family draws no screen: who reads one is told by the model's
  // family, a compiled family sending a channel through the device's number sender, `takeoverfavourites.test.ts`.
  'activity.screen.channel': { on: { top: { model: H350 }, activity: { screen: [{ device: 'Television', channel: '07', label: 'BBC' }] } }, parts: 1 },
  'activity.keys.double': { on: { activity: { keys: [{ key: 'Play', press: 'double', action: { nothing: true } }] } }, parts: 1 },
  // Read by every build: a switched off activity is left out, and a mark changes nothing built.
  'activity.enabled': { on: { activity: { enabled: false } }, parts: 1, everyBuild: true },
  'activity.attention': { on: { activity: { attention: [{ happened: 'marked', message: 'the receiver is new' }] } }, parts: 1, everyBuild: true },
};

test('every entry of the table of version 2 has a sample, reads in version 2, is listed with its parts and is refused in version 1', () => {
  const keyOf = (one: (typeof VERSION_TWO)[number]): string => [one.owner, one.member, ...(one.form === undefined ? [] : [one.form])].join('.');
  // Both ways: a member added to the table without a sample here fails, and so does a sample of a member gone.
  assert.deepEqual(Object.keys(SAMPLES).sort(), VERSION_TWO.map(keyOf).sort());
  for (const entry of VERSION_TWO) {
    const key = keyOf(entry);
    const sample = SAMPLES[key]!;
    // The table's own statement of whether the entry is a field no build reads, which the guard never refuses.
    assert.equal(entry.inert === true, sample.inert === true, `${key}: the table's inert mark`);
    const read = readBack(document(sample.on));
    const stated = versionTwoFields(read).filter((one) => one.field === entry.member);
    assert.deepEqual(stated.map((one) => one.inert === true), Array.from({ length: sample.parts }, () => sample.inert === true), `${key}: what versionTwoFields lists`);
    // What no build reads is no reason to refuse a build, nor what every build reads; everything else is.
    assert.equal(unbuiltFields(read).filter((one) => one.field === entry.member).length,
      sample.everyBuild === true || sample.inert === true ? 0 : sample.parts, key);
    assert.deepEqual(stated.map((one) => one.readBy.includes('compiled')), stated.map(() => sample.everyBuild === true), `${key}: read by a compiled build`);
    for (const version of [1, null]) {
      assert.throws(() => readRecipe(document({ ...(sample.alone ?? sample.on), version })), /is of version 2, and the recipe is of version 1/, `${key}, version ${String(version)}`);
    }
  }
});

test('every version 2 field stated at once is listed in the table\'s order, the highest ids not refused, and the references state what their builds read', () => {
  const all = readRecipe(document({
    top: { settings: { Brightness: 20 }, highestIds: { device: 2 } },
    device: {
      timing: { interKeyDelay: 300, pressMinRepeats: 2 }, power: { alwaysOn: true }, inputs: { list: [] },
      states: { Picture: { values: [{ name: 'Aerial' }] } },
      channelTuning: { fixedDigits: 2 }, screen: [],
      commands: { Netflix: { code: { keycode: 'NEC1:4:0:12' }, sending: { heldPaceMs: 110 } }, Guide: { removed: true } },
      keys: [{ key: 'Play', press: 'double', action: { nothing: true } }],
      definition: { record: { codeset: 'codesets/aa/bb.json' }, commands: [], source: 'archive' },
    },
    activity: {
      opensOn: 'Favorites', favourites: true, powerOrder: ['Television', 'Receiver'], start: [{ pause: 5 }], end: [{ pause: 5 }], sequences: FILMS,
      screen: [{ device: 'Television', command: 'Netflix', label: 'Films' }, { sequence: 'Films' }],
      keys: [{ key: 'Play', press: 'double', action: { nothing: true } }],
      enabled: false, attention: [{ happened: 'marked', message: 'the receiver is new' }],
    },
  }));
  assert.deepEqual(versionTwoFields(all).map((one) => [one.field, one.inert === true]), [
    ['settings', false], ['highestIds', true],
    ['timing', false], ['timing', false], ['power', false], ['inputs', false], ['states', false], ['channelTuning', false], ['screen', false],
    ['commands', false], ['commands', false],
    ['commands', false], ['keys', false], ['definition', true],
    ['opensOn', false], ['favourites', false], ['powerOrder', false], ['start', false], ['end', false], ['sequences', false], ['screen', false], ['screen', false], ['keys', false],
    ['enabled', false], ['attention', false],
  ]);
  // The highest ids and a definition's source change no byte a remote receives, so a build has nothing to refuse there,
  // the switch and the mark are read by every build, the settings by the Harmony One's, whose family states them, the
  // activity's sequences and its screen entry naming one by the Harmony One's, whose family builds them, and the pace
  // of a held key on the command by the Harmony One's, whose family builds every value of how a command is sent, and
  // the pauses at the activity's start and end by the Harmony One's, whose family builds an activity's extra steps, and
  // the device's own screen by the Harmony One's, whose family builds it as stated, the activity screen entry's
  // label by the Harmony One's, whose family draws it, the device's inputs and states by the Harmony One's, whose
  // family composes a person's inputs over the catalogue's and the states they set, its delay between commands and
  // repeat count by the Harmony One's, whose family writes both, the command taken away by the Harmony One's, whose
  // family leaves it out, the activity's power order by the Harmony One's, whose family switches the devices on in it,
  // the device's channel tuning by the Harmony One's, whose family sends a channel through the device's number sender,
  // and the device always on by the Harmony One's, whose family keeps it on.
  const passedOver = [
    'highestIds',
    'definition',
    'enabled',
    'attention',
    'settings',
    'sequences',
    'start',
    'end',
    'timing',
    'powerOrder',
    'channelTuning',
    'power',
  ];
  const refusedThere = unbuiltFields(all)
    .map((one) => one.field)
    .filter((one) => passedOver.includes(one));
  assert.deepEqual(refusedThere, []);
  // The sequences and the screens, of the device and of the activity, the held key's pace, and the inputs and states.
  assert.deepEqual(unbuiltFields(all).filter((one) => ['sequences', 'screen', 'inputs', 'states'].includes(one.field)), []);
  assert.deepEqual(unbuiltFields(all).filter((one) => one.where.endsWith('heldPaceMs')), []);
  assert.equal(unbuiltFields(all).length, versionTwoFields(all).length - 20);
  assert.deepEqual(unbuiltFields(all).filter((one) => one.where.endsWith('taken away')), []);
  assert.equal(versionTwoFields(all)[2]!.where, 'the device Television\'s delays');
  // A person's inputs and a command taken away are named where they are, as the guard of a build names them.
  const named = versionTwoFields(all)
    .filter((one) => one.field === 'inputs' || one.where.endsWith('taken away'))
    .map((one) => one.where);
  assert.deepEqual(named, [
    'the device Television\'s inputs',
    'the device Television\'s command Guide, taken away',
  ]);

  // The plain document states none. The references of the Harmony 300 and 350 state none; those of the
  // Harmony One and the Harmony 600, 650 and 700 are of version 2 for the remote's settings, which their builds read,
  // and their test setups for Plasma kijken's sequence too, one of its own shown on its screen, which their builds
  // read as well; the Harmony Touch's states fields its build reads and nothing else.
  assert.deepEqual(versionTwoFields(readRecipe(document())), []);
  const folder = new URL('../references/', import.meta.url).pathname;
  const recipes = readdirSync(folder).filter((f) => f.endsWith('.json') && f !== 'references.json' && f !== 'john-doe-account.json');
  // Every reference `references.json` lists, so a folder read wrong cannot pass by finding none.
  const listed = (JSON.parse(readFileSync(join(folder, 'references.json'), 'utf8')) as { name: string }[]).map((one) => `${one.name}.json`);
  assert.deepEqual([...recipes].sort(), [...new Set(listed)].sort());
  for (const file of recipes) {
    const read = readRecipe(JSON.parse(readFileSync(join(folder, file), 'utf8')));
    if (file === 'touch-test.json') {
      assert.equal(read.version, 2);
      // Exactly the thirteen parts of what the converter writes for the bench setup, each where it is stated: Watch TV's
      // hold on the favourites among them, since no rule gives them to an activity, and the channel the
      // Switch Box tunes at its start a part of its own beside its other steps there, since the families that build a
      // step tuning a channel and those that build its commands and pauses are told apart. Beside them the swipes and
      // the tap pressed twice of every activity, which the Touch's rules give them and their whole maps state.
      assert.deepEqual(versionTwoFields(read).map((one) => [one.field, one.where]), [
        ['settings', 'the remote\'s settings'], ['channelTuning', 'the device LG TV\'s channel tuning'],
        ['timing', 'the device Denon AV Receiver\'s delays'], ['timing', 'the device KPN\'s delays'],
        ['opensOn', 'the activity Watch TV\'s opening screen'], ['favourites', 'the activity Watch TV\'s hold on the favourites'],
        ['keys', 'the activity Watch TV\'s SwipeUp key, pressed twice'], ['keys', 'the activity Watch TV\'s SwipeDown key, pressed twice'], ['keys', 'the activity Watch TV\'s SwipeLeft key, pressed twice'], ['keys', 'the activity Watch TV\'s SwipeRight key, pressed twice'], ['keys', 'the activity Watch TV\'s Tap key, pressed twice'],
        ['opensOn', 'the activity Watch a Blu-ray\'s opening screen'],
        ['sequences', 'the activity Watch a Blu-ray\'s sequences'], ['screen', 'the activity Watch a Blu-ray\'s screen item 1\'s label'],
        ['screen', 'the activity Watch a Blu-ray\'s screen item 9, the sequence Test Sequence'],
        ['keys', 'the activity Watch a Blu-ray\'s SwipeUp key, pressed twice'], ['keys', 'the activity Watch a Blu-ray\'s SwipeDown key, pressed twice'], ['keys', 'the activity Watch a Blu-ray\'s SwipeLeft key, pressed twice'], ['keys', 'the activity Watch a Blu-ray\'s SwipeRight key, pressed twice'], ['keys', 'the activity Watch a Blu-ray\'s Tap key, pressed twice'],
        ['keys', 'the activity Listen to Music\'s SwipeUp key, pressed twice'], ['keys', 'the activity Listen to Music\'s SwipeDown key, pressed twice'], ['keys', 'the activity Listen to Music\'s SwipeLeft key, pressed twice'], ['keys', 'the activity Listen to Music\'s SwipeRight key, pressed twice'], ['keys', 'the activity Listen to Music\'s Tap key, pressed twice'],
        ['start', 'the activity Switch Box\'s steps at its start'],
        ['start', 'the activity Switch Box\'s step 3 at its start, tuning the channel 7 through KPN'],
        ['end', 'the activity Switch Box\'s steps at its end'],
        ['keys', 'the activity Switch Box\'s SwipeUp key, pressed twice'], ['keys', 'the activity Switch Box\'s SwipeDown key, pressed twice'], ['keys', 'the activity Switch Box\'s SwipeLeft key, pressed twice'], ['keys', 'the activity Switch Box\'s SwipeRight key, pressed twice'], ['keys', 'the activity Switch Box\'s Tap key, pressed twice'],
        ['keys', 'the activity Play a Game\'s SwipeUp key, pressed twice'], ['keys', 'the activity Play a Game\'s SwipeDown key, pressed twice'], ['keys', 'the activity Play a Game\'s SwipeLeft key, pressed twice'], ['keys', 'the activity Play a Game\'s SwipeRight key, pressed twice'], ['keys', 'the activity Play a Game\'s Tap key, pressed twice'],
      ], file);
      assert.deepEqual(unbuiltFields(read), [], file);
      continue;
    }
    if (file.startsWith('h350-') || file.startsWith('h300-')) {
      assert.deepEqual(versionTwoFields(read), [], file);
      continue;
    }

    assert.equal(read.version, 2, file);
    const sequenced = ['one-test.json', 'h650-test.json', 'h665-test.json', 'h600-five.json', 'h700-test-bright.json'].includes(file);
    assert.deepEqual(versionTwoFields(read).map((one) => [one.field, one.where, one.readBy]), [
      // The Harmony Touch's settings are read by its document family's build, every other model's by a compiled one.
      ['settings', 'the remote\'s settings', [file.startsWith('touch-') ? 'document' : 'compiled']],
      ...(sequenced ? [
        ['sequences', 'the activity Plasma kijken\'s sequences', ['compiled', 'document']],
        ['screen', 'the activity Plasma kijken\'s screen item 4, the sequence Radio', ['compiled', 'document']],
      ] : []),
    ], file);
    assert.deepEqual(unbuiltFields(read), [], file);
  }
});
