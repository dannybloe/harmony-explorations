/**
 * A file made anonymous blanks what the decision names, keeps everything else, still reads, and is refused when a
 * known value survives or when its kind is not known.
 *
 * **Every value here is made up for this test**: the serials, GUIDs, names, addresses, account numbers and tokens are
 * invented, and no file of a remote or an account is read, so the test needs nothing outside the repository. Each kind
 * of file is built here in the shape its reader expects: a compile's header around a configuration the codec builds,
 * a region read with an identity block in it, the service's answer to a compile, a Harmony Touch's documents, its
 * system information file and the print of one, the service's replies and a recorded exchange.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import '../../src/support/resources.node.ts';
import { parse, parseEzhex } from '../../src/index.ts';
import { buildEmptyNoScreenConfiguration } from '../../src/build.ts';
import {
  anonymise,
  AnonymiseError,
  knownValuesLeft,
  readKnownValues,
  readZip,
  writeZip,
} from '../../src/internal.ts';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** Made up values, none of them anybody's. */
const FAKE = {
  cookie: 'session=Zq81xVfakecookie; path=/',
  userId: '88123456',
  accountId: '71234567',
  householdId: '61234599',
  email: 'pat.example@example.invalid',
  firstName: 'Quillon',
  lastName: 'Fakesby',
  serial: 'FAKE20990101Q7',
  token: 'tok_9f8e7d6c5b4a3f2e1d0c',
  guidA: '0f1e2d3c4b5a69788796a5b4c3d2e1f0',
  guidB: 'a1b2c3d4e5f60718293a4b5c6d7e8f90',
};

/** The names a test expects to survive untouched. */
const DEVICE = 'Living Room Television';
const ACTIVITY = 'Watch a Film';

function bytesOfHex(hex: string): Uint8Array {
  return Uint8Array.from({ length: hex.length / 2 }, (_, i) => Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16));
}

/** A configuration the codec builds and reads, the payload every binary kind carries. */
const CONFIGURATION = buildEmptyNoScreenConfiguration({ skin: 104, builtAt: '2030-01-01T12:00:00' }).bytes;

/** A compile's file as Logitech's service writes one: its header with a cookie and a user id, then the configuration. */
function ezhex(payload: Uint8Array): Uint8Array {

  let checksum = 0x69;

  for (const byte of payload) checksum ^= byte;

  const header = [
    '<?xml version="1.0"?>',
    '<INFORMATION>',
    '    <INTENDEDVERSION>',
    '        <PROTOCOL>3</PROTOCOL>',
    '        <SKIN>104</SKIN>',
    '    </INTENDEDVERSION>',
    '    <CONFIGURATION>',
    '        <CONFIGOPTION>',
    '            <KEY>InstructionNoHarmony</KEY>',
    '            <TITLE>Instruction</TITLE>',
    '            <IMAGE>0</IMAGE>',
    `            <VALUE>Connect the ${DEVICE} remote.</VALUE>`,
    '        </CONFIGOPTION>',
    '    </CONFIGURATION>',
    '    <POSTOPTIONS>',
    '        <SERVER>service.example.invalid</SERVER>',
    '        <PATH>path/to/post.asp</PATH>',
    '        <HEADERS>',
    '            <HEADER>',
    '                <KEY>Cookie</KEY>',
    `                <VALUE>${FAKE.cookie}</VALUE>`,
    '            </HEADER>',
    '        </HEADERS>',
    '        <PARAMETERS>',
    '            <PARAMETER>',
    '                <KEY>UserId</KEY>',
    `                <VALUE>${FAKE.userId}</VALUE>`,
    '            </PARAMETER>',
    '        </PARAMETERS>',
    '    </POSTOPTIONS>',
    `    <BINARYDATASIZE>${payload.length}</BINARYDATASIZE>`,
    `    <CHECKSUM>${checksum}</CHECKSUM>`,
    '</INFORMATION>',
    '',
  ].join('\r\n');
  const head = encoder.encode(header);
  const out = new Uint8Array(head.length + payload.length);

  out.set(head);
  out.set(payload, head.length);

  return out;

}

/** An identity block as a remote holds one: the field named the serial, filled, then two GUIDs, then zeros. */
function identityBlock(): Uint8Array {

  const block = new Uint8Array(64);

  block.fill(0xee, 0, 16);
  block.set(bytesOfHex(FAKE.guidA), 16);
  block.set(bytesOfHex(FAKE.guidB), 32);

  return block;

}

/** A read of memory: erased flash, an identity block at a sixteen byte boundary, and a configuration further on. */
function regionRead(): Uint8Array {

  const out = new Uint8Array(0x2000 + CONFIGURATION.length + 0x100).fill(0xff);

  out.set(identityBlock(), 0x400);
  out.set(CONFIGURATION, 0x2000);

  return out;

}

/** The known values of these tests, a line each, with a comment and a blank line as a person writes the list. */
const KNOWN_TEXT = [
  '# made up values for the test',
  FAKE.email,
  FAKE.serial,
  '',
  FAKE.accountId,
  `${FAKE.firstName} ${FAKE.lastName}`,
  FAKE.guidA,
  FAKE.cookie,
  FAKE.token,
].join('\n');
const KNOWN = readKnownValues(KNOWN_TEXT);

/** A service reply, its person, account and devices, as the service's JSON writes them. */
function serviceReply(): string {
  return JSON.stringify({
    GetMyAccountResult: {
      FirstName: FAKE.firstName,
      LastName: FAKE.lastName,
      Email: FAKE.email,
      Password: null,
      IsNewUser: false,
      AccountId: { __type: 'AccountId:#Logitech', IsPersisted: true, Value: Number(FAKE.accountId) },
      HouseholdId: FAKE.householdId,
      AccountUri: `https://service.example.invalid/accounts/${FAKE.accountId}/profile`,
      AuthToken: FAKE.token,
      Remotes: [{ SerialNumber: FAKE.serial, RemoteName: 'Harmony One', SkinId: 104 }],
      Devices: [{ Name: DEVICE, DeviceId: 83000001 }],
      Activities: [{ Name: ACTIVITY, ActivityId: 9001 }],
    },
  });
}

test('a compile has its cookie and user id blanked, keeps its configuration byte for byte, and still reads', () => {

  const input = ezhex(CONFIGURATION);
  const made = anonymise(input, 'compile.EZHex');
  const text = decoder.decode(made.bytes.subarray(0, made.bytes.length - CONFIGURATION.length));
  const read = parseEzhex(made.bytes);

  assert.equal(made.kind, 'ezhex');
  assert.ok(!text.includes(FAKE.cookie) && !text.includes(FAKE.userId));
  assert.match(text, /<KEY>Cookie<\/KEY>\s*<VALUE><\/VALUE>/);
  assert.match(text, /<KEY>UserId<\/KEY>\s*<VALUE>0<\/VALUE>/);
  // The rest of the header, a device's name in an instruction included, is as it was.
  assert.ok(text.includes(`Connect the ${DEVICE} remote.`));
  assert.deepEqual([...made.blanked], [['Cookie', 1], ['UserId', 1]]);
  assert.deepEqual(read.payload, CONFIGURATION);
  assert.ok(Object.values(read.checks).every((held) => held));
  assert.equal(parse(read.payload).length, parse(CONFIGURATION).length);
  assert.deepEqual(knownValuesLeft(made.bytes, KNOWN), []);

});

test('a region read has its identity block\'s GUIDs blanked as erased, and the configuration in it kept', () => {

  const input = regionRead();
  const made = anonymise(input, 'region.bin');

  assert.equal(made.kind, 'region');
  assert.deepEqual([...made.blanked], [['identity block', 1]]);
  // The field named the serial keeps its fill, the two GUIDs are erased, and the trailer is as it was.
  assert.ok(made.bytes.subarray(0x400, 0x410).every((b) => b === 0xee));
  assert.ok(made.bytes.subarray(0x410, 0x430).every((b) => b === 0xff));
  assert.deepEqual(made.bytes.subarray(0x2000, 0x2000 + CONFIGURATION.length), CONFIGURATION);
  assert.equal(parse(made.bytes).length, CONFIGURATION.length);
  // Before, the GUID is found as the bytes it spells; after, it is not.
  assert.deepEqual(knownValuesLeft(input, KNOWN), [KNOWN.find((k) => k.value === FAKE.guidA)!.line]);
  assert.deepEqual(knownValuesLeft(made.bytes, KNOWN), []);

});

test('an identity block whose first GUID starts with the fill byte is still found', () => {

  const input = regionRead();

  input[0x410] = 0xee;

  const made = anonymise(input, 'region.bin');

  assert.ok(made.bytes.subarray(0x410, 0x430).every((b) => b === 0xff));

});

test('the service\'s answer to a compile has its archive\'s compile blanked and its stated length set to the new archive', () => {

  const zip = writeZip([
    { name: 'Description.xml', bytes: encoder.encode('<FILES><FILE NAME="Result.EzHex" SIZE="1"/></FILES>') },
    { name: 'Result.EzHex', bytes: ezhex(CONFIGURATION) },
  ]);
  const head = encoder.encode(`<RemoteConfiguration status='Successful' length='${zip.length}'/>`);
  const input = new Uint8Array(head.length + zip.length);

  input.set(head);
  input.set(zip, head.length);

  const made = anonymise(input, 'answer.json');
  const text = decoder.decode(made.bytes.subarray(0, 100));
  const at = text.indexOf('PK');
  const stated = Number(/length='(\d+)'/.exec(text)![1]);
  const members = readZip(made.bytes.subarray(at));

  assert.equal(made.kind, 'compile-answer');
  assert.equal(stated, made.bytes.length - at);
  assert.deepEqual(members.map((member) => member.name), ['Description.xml', 'Result.EzHex']);
  assert.deepEqual(parseEzhex(members[1]!.bytes).payload, CONFIGURATION);
  assert.deepEqual(knownValuesLeft(made.bytes, KNOWN), []);
  assert.deepEqual([...made.blanked], [['Cookie', 1], ['UserId', 1]]);

});

test('an answer while the compile runs, with no archive, is read and kept', () => {

  const input = encoder.encode('<RemoteConfiguration status=\'Compiling\' length=\'0\'/>');
  const made = anonymise(input, 'poll.json');

  assert.equal(made.kind, 'compile-answer');
  assert.deepEqual(made.bytes, input);

});

test('a service reply has its person, account, serial and token blanked, the same values elsewhere too, and keeps its devices and activities', () => {

  const made = anonymise(encoder.encode(serviceReply()), 'GetMyAccount.json');
  const read = JSON.parse(decoder.decode(made.bytes)) as { GetMyAccountResult: Record<string, unknown> };
  const result = read.GetMyAccountResult;

  assert.equal(made.kind, 'json');
  assert.equal(result['FirstName'], '');
  assert.equal(result['LastName'], '');
  assert.equal(result['Email'], '');
  assert.equal(result['AuthToken'], '');
  assert.equal(result['HouseholdId'], '0');
  // An account id as the service writes one keeps its type and its flag, and its number becomes 0.
  assert.deepEqual(result['AccountId'], { __type: 'AccountId:#Logitech', IsPersisted: true, Value: 0 });
  // The account number inside an address is blanked as well, with the same value, so the two still agree.
  assert.equal(result['AccountUri'], 'https://service.example.invalid/accounts/0/profile');
  assert.deepEqual(result['Remotes'], [{ SerialNumber: '', RemoteName: 'Harmony One', SkinId: 104 }]);
  assert.deepEqual(result['Devices'], [{ Name: DEVICE, DeviceId: 83000001 }]);
  assert.deepEqual(result['Activities'], [{ Name: ACTIVITY, ActivityId: 9001 }]);
  assert.equal(result['Password'], null);
  assert.deepEqual(knownValuesLeft(made.bytes, KNOWN), []);

});

test('a reply\'s session, postal code, birth date and the ids a remote is known by are blanked, its device names kept', () => {

  // Made up values in the real fields' shape: a session, a person's details and a remote's ids.
  const reply = {
    sessionId: 'S3ss10nAbcdef',
    qsid: 'Q5idXyz12345',
    ContentProfileKey: 'Pr0f1leKey99',
    ZipCode: '1234 AB',
    BirthDate: '1970-01-01',
    BTAddress: '00:11:22:33:44:55',
    RFID: 'RF77889900',
    RemoteId: 51234567,
    GlobalRemoteId: 61234567,
    Devices: [{ Name: DEVICE, DeviceId: 83000001 }],
  };

  const made = anonymise(encoder.encode(JSON.stringify(reply)), 'reply.json');
  const read = JSON.parse(decoder.decode(made.bytes)) as Record<string, unknown>;

  // Text becomes empty, a number keeps its type with its digits made 0.
  for (const field of ['sessionId', 'qsid', 'ContentProfileKey', 'ZipCode', 'BirthDate', 'BTAddress', 'RFID']) {
    assert.equal(read[field], '', field);
  }

  assert.equal(read['RemoteId'], 0);
  assert.equal(read['GlobalRemoteId'], 0);
  assert.deepEqual(read['Devices'], [{ Name: DEVICE, DeviceId: 83000001 }]);

});

test('JSON is blanked in place: a reply with nothing to blank is the same bytes, spacing and escapes kept', () => {

  const input = encoder.encode('{\r\n  "Devices": [ { "Name": "TV\\/Box", "Id": 7 } ]\r\n}');

  assert.deepEqual(anonymise(input, 'devices.json').bytes, input);

});

test('in an object that is plainly a person, the person\'s name and display name are blanked, and a device\'s name elsewhere is not', () => {

  const input = JSON.stringify({
    user: { given_name: FAKE.firstName, family_name: FAKE.lastName, name: `${FAKE.firstName} ${FAKE.lastName}`, email: FAKE.email },
    devices: [{ name: DEVICE }],
  });
  const read = JSON.parse(decoder.decode(anonymise(encoder.encode(input), 'userinfo.json').bytes)) as {
    user: Record<string, string>;
    devices: { name: string }[];
  };

  assert.deepEqual(read.user, { given_name: '', family_name: '', name: '', email: '' });
  assert.deepEqual(read.devices, [{ name: DEVICE }]);

});

test('an account\'s number is blanked as an account\'s id in a list of accounts, as a field of an exchange, and as a step of an address', () => {

  const input = JSON.stringify({
    GetMyHouseholdResult: {
      Accounts: [{ Id: { __type: 'AccountId:#Logitech', IsPersisted: true, Value: Number(FAKE.accountId) }, AccountTypeId: 1 }],
      Account: { Devices: [{ Name: DEVICE }] },
    },
    events: [{ account: FAKE.accountId, household: FAKE.householdId }],
    // An address with no field of its own stating the number, as a recording of the Touch's requests holds one.
    requests: [{ uri: `harmony://Account/${FAKE.householdId}0/DeviceList` }],
  });
  const made = anonymise(encoder.encode(input), 'household.json');
  const read = JSON.parse(decoder.decode(made.bytes)) as {
    GetMyHouseholdResult: { Accounts: { Id: { Value: number }; AccountTypeId: number }[]; Account: unknown };
    events: unknown[];
    requests: { uri: string }[];
  };

  assert.equal(read.GetMyHouseholdResult.Accounts[0]!.Id.Value, 0);
  assert.equal(read.GetMyHouseholdResult.Accounts[0]!.AccountTypeId, 1);
  // An account that is an object is walked as any other, and the device in it keeps its name.
  assert.deepEqual(read.GetMyHouseholdResult.Account, { Devices: [{ Name: DEVICE }] });
  assert.deepEqual(read.events, [{ account: '0', household: '0' }]);
  assert.equal(read.requests[0]!.uri, 'harmony://Account/0/DeviceList');
  assert.deepEqual(knownValuesLeft(made.bytes, KNOWN), []);

});

test('a Harmony Touch\'s Context document has its account, address and e-mail blanked and keeps its language', () => {

  const input = JSON.stringify({
    'AccountId-': FAKE.accountId,
    'HouseholdUserProfileUri': `https://service.example.invalid/UserProfile/${FAKE.accountId}`,
    'Email': FAKE.email,
    'Language': 'en-GB',
    'InstallerId': null,
  });
  const made = anonymise(encoder.encode(input), 'Context.json');
  const read = JSON.parse(decoder.decode(made.bytes)) as Record<string, unknown>;

  assert.deepEqual(read, {
    'AccountId-': '0',
    'HouseholdUserProfileUri': 'https://service.example.invalid/UserProfile/0',
    'Email': '',
    'Language': 'en-GB',
    'InstallerId': null,
  });
  assert.deepEqual(knownValuesLeft(made.bytes, KNOWN), []);

});

/** A Harmony Touch's system information file, as it answers `/sys/sysinfo`. */
const SYSINFO = `skin 0x63\nusb_product_id 0xc12b\nfw_ver 4.15.330\narch 0x11\nserial_number ${FAKE.serial}\nfeature Infrared\n`;

test('a Harmony Touch\'s system information file has its serial blanked and states the same names', () => {

  const made = anonymise(encoder.encode(SYSINFO), 'sysinfo');
  const text = decoder.decode(made.bytes);

  assert.equal(made.kind, 'sysinfo');
  assert.equal(text, SYSINFO.replace(FAKE.serial, ''));
  assert.deepEqual([...made.blanked], [['serial_number', 1]]);
  assert.deepEqual(knownValuesLeft(made.bytes, KNOWN), []);

});

/** A file printed as the read script prints it: path and length, the dump, and the text. */
function filePrint(path: string, bytes: Uint8Array): string {

  const lines = [`${path}: ${bytes.length} bytes`];

  for (let at = 0; at < bytes.length; at += 16) {
    const row = bytes.subarray(at, at + 16);
    const hex = [...row].map((b) => b.toString(16).padStart(2, '0')).join(' ');
    const text = [...row].map((b) => (b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : '.')).join('');
    lines.push(`  ${at.toString(16).padStart(4, '0')}  ${hex.padEnd(47)}  ${text}`);
  }

  return `${lines.join('\n')}\n\nas text:\n${decoder.decode(bytes)}\n`;

}

test('a printed system information file has its dump and its text blanked alike, and is printed again exactly', () => {

  const input = encoder.encode(filePrint('/sys/sysinfo', encoder.encode(SYSINFO)));
  const made = anonymise(input, 'sysinfo.txt');

  assert.equal(made.kind, 'file-print');
  assert.equal(decoder.decode(made.bytes), filePrint('/sys/sysinfo', encoder.encode(SYSINFO.replace(FAKE.serial, ''))));
  // Before, the serial is found in the dump's hex and its text; after, nowhere.
  assert.equal(knownValuesLeft(input, KNOWN).length, 1);
  assert.deepEqual(knownValuesLeft(made.bytes, KNOWN), []);

});

test('a recorded exchange has its documents, queries and headers blanked a line at a time, each line keeping its kind', () => {

  const provision = encodeURIComponent(JSON.stringify({ accountId: FAKE.accountId, email: FAKE.email, mode: 1 }));
  const lines = [
    `Response,{"code":200,"msg":"OK","data":${JSON.stringify(JSON.stringify({ Email: FAKE.email, DeviceList: [{ Name: DEVICE }] }))}}`,
    `vnd.logitech.setup/vnd.logitech.account?provision&provisionInfo=${provision}`,
    JSON.stringify({ kind: 'request', headers: { Authorization: `Bearer ${FAKE.token}`, Accept: 'application/json' } }),
    '',
  ];
  const made = anonymise(encoder.encode(lines.join('\n')), 'bridge.log');
  const out = decoder.decode(made.bytes).split('\n');

  assert.equal(made.kind, 'lines');
  assert.equal(out.length, lines.length);
  assert.ok(out[0]!.startsWith('Response,{'));
  assert.ok(out[0]!.includes(DEVICE));
  assert.deepEqual(
    JSON.parse(decodeURIComponent(out[1]!.split('provisionInfo=')[1]!)),
    { accountId: '0', email: '', mode: 1 },
  );
  assert.deepEqual(JSON.parse(out[2]!), { kind: 'request', headers: { Authorization: '', Accept: 'application/json' } });
  assert.deepEqual(knownValuesLeft(made.bytes, KNOWN), []);

});

test('a file of no known kind is refused, not passed through', () => {

  const noise = Uint8Array.from({ length: 4096 }, (_, i) => (i * 37 + 11) & 0xff);
  const refusals: Array<[string, Uint8Array]> = [
    ['bytes with no configuration and no identity block', noise],
    ['prose', encoder.encode(`Notes about ${DEVICE}\nIt was sent by somebody.\n`)],
    ['a web page', encoder.encode('<!DOCTYPE html><html><body>Error</body></html>')],
  ];

  for (const [what, bytes] of refusals) {
    assert.throws(() => anonymise(bytes, 'x'), AnonymiseError, what);
  }

});

test('the known values are found in every form a file holds them in, and only as a whole word for a name', () => {

  const line = (value: string): number => KNOWN.find((k) => k.value === value)!.line;
  const name = `${FAKE.firstName} ${FAKE.lastName}`;
  const utf16 = new Uint8Array(new Uint16Array([...FAKE.email].map((c) => c.charCodeAt(0))).buffer);
  const found = (text: string | Uint8Array): number[] => knownValuesLeft(typeof text === 'string' ? encoder.encode(text) : text, KNOWN);

  assert.deepEqual(found(`x ${FAKE.email.toUpperCase()} y`), [line(FAKE.email)]);
  assert.deepEqual(found(utf16), [line(FAKE.email)]);
  assert.deepEqual(found(`q=${encodeURIComponent(FAKE.email)}`), [line(FAKE.email)]);
  // A serial with separators put in, and as the hex of its text, as a dump writes it.
  assert.deepEqual(found(FAKE.serial.replace(/(.{4})/g, '$1-')), [line(FAKE.serial)]);
  assert.deepEqual(found([...encoder.encode(FAKE.serial)].map((b) => b.toString(16)).join(' ')), [line(FAKE.serial)]);
  // A GUID as the bytes it spells, and in a GUID's stored order.
  const stored = bytesOfHex(FAKE.guidA);
  stored.set([stored[3]!, stored[2]!, stored[1]!, stored[0]!, stored[5]!, stored[4]!, stored[7]!, stored[6]!], 0);
  assert.deepEqual(found(bytesOfHex(FAKE.guidA)), [line(FAKE.guidA)]);
  assert.deepEqual(found(stored), [line(FAKE.guidA)]);
  // A token inside base64, at an offset.
  assert.deepEqual(found(btoa(`{"x":"${FAKE.token}"}`)), [line(FAKE.token)]);
  // A name, standing apart, in a device's name; and not inside a longer word.
  assert.deepEqual(found(`"Name":"${name}'s TV"`), [line(name)]);
  assert.deepEqual(found(`${FAKE.firstName}${FAKE.lastName}x`), []);

});

test('a list of known values with a value too short to tell from chance is refused by its line', () => {
  assert.throws(() => readKnownValues('# list\nabc\n'), /line 2/);
});

/** The script, run as a person runs it, with its list in a folder of its own outside the repository. */
function runScript(input: Uint8Array, known: string): { status: number | null; out: string; written: boolean } {

  const folder = mkdtempSync(join(tmpdir(), 'anonymise-'));

  try {

    writeFileSync(join(folder, 'in.json'), input);
    writeFileSync(join(folder, 'known.txt'), known);

    const run = spawnSync(process.execPath, [
      new URL('../../bin/anonymise.ts', import.meta.url).pathname,
      '--in',
      join(folder, 'in.json'),
      '--out',
      join(folder, 'out.json'),
      '--known',
      join(folder, 'known.txt'),
    ], { encoding: 'utf8' });

    return {
      status: run.status,
      out: run.stdout + run.stderr,
      written: existsSync(join(folder, 'out.json')) && readFileSync(join(folder, 'out.json')).length > 0,
    };

  } finally {
    rmSync(folder, { recursive: true, force: true });
  }

}

test('the script writes a reply made anonymous and reports fields and counts, never a value', () => {

  const run = runScript(encoder.encode(serviceReply()), KNOWN_TEXT);

  assert.equal(run.status, 0, run.out);
  assert.ok(run.written);
  assert.match(run.out, /Email: 1 value blanked/);
  assert.ok(Object.values(FAKE).every((value) => !run.out.includes(value)));

});

test('the script refuses and deletes its output when a known value is left, naming the line and not the value', () => {

  // An address in a field the decision does not name, a device's notes, is not blanked, so the list catches it.
  const input = JSON.stringify({ Devices: [{ Name: DEVICE, Notes: `ask ${FAKE.email}` }] });
  const run = runScript(encoder.encode(input), KNOWN_TEXT);

  assert.equal(run.status, 1);
  assert.ok(!run.written);
  assert.match(run.out, /line 2 of known\.txt/);
  assert.ok(Object.values(FAKE).every((value) => !run.out.includes(value)));

});

test('a field quoted as JSON inside a log line, a serial named in prose, and a serial or account in an address are blanked', () => {

  const trace = [
    `2030-01-01 12:00:00.000 info: [x] :{"url":"https://service.example.invalid/res\\/account\\/${FAKE.accountId}\\/x",`,
    `"body":"{\\"Email\\":\\"${FAKE.email}\\",\\"AccountId\\":${FAKE.accountId}}","FirstName":"${FAKE.firstName}"}`,
    ` serial number: ${FAKE.serial} at https://service.example.invalid/product/5/unit/${FAKE.serial}/state`,
  ].join('');
  const input = JSON.stringify({ events: [{ trace: [trace], Name: DEVICE }] });
  const made = anonymise(encoder.encode(input), 'trace.json');
  const read = JSON.parse(decoder.decode(made.bytes)) as { events: { trace: string[]; Name: string }[] };

  assert.equal(read.events[0]!.Name, DEVICE);
  assert.ok(read.events[0]!.trace[0]!.includes('res\\/account\\/0\\/x'));
  assert.ok(read.events[0]!.trace[0]!.includes('\\"Email\\":\\"\\"'));
  assert.ok(read.events[0]!.trace[0]!.includes('"FirstName":""'));
  assert.ok(read.events[0]!.trace[0]!.includes('/unit//state'));
  assert.deepEqual(knownValuesLeft(made.bytes, KNOWN), []);

});
