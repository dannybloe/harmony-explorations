/**
 * The Harmony Touch's file transfer rail: the test switch `/tde/enable` and the long spelled `get` of
 * `jsonfiletransfer`, behind `HARMONY_TOUCH_FILE_TRANSFER` on top of the two request flags.
 *
 * **Nothing here touches a device.** `fake-touch-remote.ts` models the switch and the get as the firmware reading
 * has them, a 594 while the switch is off. **The flag is read once when `rails.ts` loads**, so a test that needs it
 * runs a process of its own, as `touchsession.test.ts` does.
 *
 * **What it holds.**
 *
 * 1. **The line, and every refusal by a case of its own**, each a variant of a line the rail takes: the short
 *    spelling, the verb `put` and a case variant, a folder other than `resources`, a file that starts with `/`,
 *    holds `..`, a separator or an escape, an argument besides the two, the two out of order or twice, and
 *    `Content-Length:`. Each is refused on the whole line and, with the flag set, by the transport with nothing of
 *    the line sent.
 * 2. **The switch's write**: exactly `1` or exactly `0`, refused for any other text, for another unit, for a Harmony
 *    Elite and without any one of the three flags, and **the write of `0` needs exactly what the write of `1`
 *    does**. On the transport it is one open of `/tde/enable` with the size 1, one write command of one packet and
 *    that packet, and nothing after it; a request line cannot follow it, and it cannot follow a request's open.
 * 3. **The session**: the write of `1` and of `0`, the get answered 594 with the switch off and with a file when on,
 *    and a failed step followed by the write of `0`.
 * 4. **The read of the switch** through the read only route, on the Touch's product id and on the build its
 *    handler is read in, and no other.
 * 5. **The surface**: the name is on the Touch's inert list for reading and not on the never opened list.
 *
 * **Sources checked first.** The lab's firmware reading of the file transfer route, `api/names.md` and
 * `api/connect.md`: the handler of `/tde/enable`, the gate of the get and its two spellings.
 *
 * **Width.** One build, 4.15.330, one model, the Harmony Touch. Serials here are made up.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { FakeTouchRemote } from '@freeharmony-sdk/testkit/fake-touch-remote';

import { authoriseReport } from '../../src/authorise.ts';
import {
  INERT_PATHS_OF_PRODUCT,
  NEVER_OPENED_PATHS,
  encodeFileRequest,
  FILE_OPEN,
  guardFileProtocol,
  onTheTouchRequestRoute,
  onTheTouchSwitchRoute,
  parseSysInfo,
  readTouchSwitch,
} from '../../src/filepipe.ts';
import { closeReport, dataPacket } from '../../src/filewrite.ts';
import { unitIdentityFromSerial } from '../../src/identity.ts';
import {
  RailError,
  TOUCH_FILE_TRANSFER_DOOR,
  TOUCH_FILE_TRANSFER_REQUESTS,
  TOUCH_SWITCH_PATH,
  TOUCH_SWITCH_VALUES,
  assertTouchRequestAllowed,
  assertTouchRequestTarget,
  assertTouchSwitchTarget,
  assertTouchSwitchWriteAllowed,
  touchFileTransferLine,
  touchFileTransferOfLine,
  touchRequestOfLine,
  touchRequestOfLineStart,
} from '../../src/rails.ts';
import {
  TOUCH_REQUEST_SHAPES,
  openTouchRequestSession,
  requestWriteChunkReport,
  switchOpenForWritingReport,
} from '../../src/touchsession.ts';
import { TransportError } from '../../src/transport.ts';

const SERIAL = '20000101000000-424242';
const OTHER_SERIAL = '20000101000000-424243';

function sysinfoText(changes: Record<string, string | undefined> = {}): string {
  const fields: Record<string, string | undefined> = {
    arch: '0x11', skin: '0x63', usb_vendor_id: '0x046d', usb_product_id: '0xc12b', fw_ver: '4.15.330',
    fw_type: '0x00', hw_ver: '01.00', link_hw: 'usb', link_type: 'hid', link_packet_length: '64',
    serial_number: SERIAL, status: 'normal', ram_size: '64MB', feature: 'Infrared', ...changes,
  };
  return Object.entries(fields).filter(([, v]) => v !== undefined).map(([k, v]) => `${k} ${v}`).join('\n');
}

const THIS_UNIT = unitIdentityFromSerial(SERIAL);
const NAME = 'vnd.logitech.connect/vnd.logitech.jsonfiletransfer?get';
const LINE = `${NAME}&path=resources&file=index.json`;

/**
 * Run a script in a fresh process with these flags set, the flags being read once when `rails.ts` and
 * `filepipe.ts` load, and return what it printed.
 */
function withEnv(extra: Record<string, string>, script: string): string {
  const here = fileURLToPath(new URL('.', import.meta.url));
  const path = (relative: string): string => join(here, relative).replaceAll('\\', '/');
  const kit = fileURLToPath(import.meta.resolve('@freeharmony-sdk/testkit/fake-touch-remote')).replaceAll('\\', '/');
  return execFileSync(
    process.execPath,
    ['--input-type=module', '--eval', `
      import * as session from '${path('../../src/touchsession.ts')}';
      import * as pipe from '${path('../../src/filepipe.ts')}';
      import * as rails from '${path('../../src/rails.ts')}';
      import * as write from '${path('../../src/filewrite.ts')}';
      import { unitIdentityFromSerial } from '${path('../../src/identity.ts')}';
      import { authoriseReport } from '${path('../../src/authorise.ts')}';
      import { FakeTouchRemote } from '${kit}';
      const SYSINFO = ${JSON.stringify(sysinfoText())};
      const ELITE = ${JSON.stringify(sysinfoText({ skin: '0x6f' }))};
      const UNIT = unitIdentityFromSerial(${JSON.stringify(SERIAL)});
      const NAME = ${JSON.stringify(NAME)};
      const outcome = async (f) => { try { await f(); return 'sent'; } catch (e) { return e.constructor.name; } };
      // A rail's refusal told by its class, with instanceof, and not by the name its constructor carries.
      const refusedBy = (e) => (e instanceof rails.RailError ? 'RailError' : e.constructor.name);
      ${script}
    `],
    { env: { ...process.env, ...extra }, encoding: 'utf8', maxBuffer: 1 << 24 },
  ).trim();
}

const REQUEST_FLAGS = { HARMONY_ENABLE_WRITES: '1', HARMONY_TOUCH_REQUESTS: '1' };
const ALL_THREE = { ...REQUEST_FLAGS, HARMONY_TOUCH_FILE_TRANSFER: '1' };

describe('the file transfer line', () => {
  it('is the long spelled get, path resources and one file, and is this tier\'s only name', () => {
    assert.deepEqual(TOUCH_FILE_TRANSFER_REQUESTS, [NAME]);
    assert.equal(touchFileTransferLine('index.json'), LINE);
    assert.deepEqual(touchFileTransferOfLine(LINE), { file: 'index.json' });
    assert.equal(touchRequestOfLine(LINE).tier, 'file transfer');
    // A picture's name in the form the rail takes: letters, digits, underscore, dash and dots.
    assert.equal(touchFileTransferLine('Some_Picture-1.small.png'), `${NAME}&path=resources&file=Some_Picture-1.small.png`);
  });

  it('has a shape of its own, and its name fits one packet so the transport can decode it', () => {
    assert.ok(TOUCH_REQUEST_SHAPES[NAME] !== undefined);
    assert.ok(NAME.length <= 62);
  });

  /**
   * Every refusal, each a variant of the line above with the words it is refused in: a case fails when its check
   * is removed, since the line around it is one the control takes.
   */
  const REFUSED: readonly [string, string, RegExp][] = [
    ['the short spelling', 'connect.jsonfiletransfer?get&path=resources&file=index.json', /long spelling/],
    ['the verb put', LINE.replace('?get', '?put'), /long spelling/],
    ['the verb put with a content', `${NAME.replace('?get', '?put')}&path=resources&file=a.json&content=%7B%7D`, /long spelling/],
    ['a case variant of the verb', LINE.replace('?get', '?GET'), /long spelling/],
    ['a case variant of the name', LINE.replace('jsonfiletransfer', 'JsonFileTransfer'), /long spelling/],
    ['no arguments', NAME, /long spelling/],
    ['a bare ampersand', `${NAME}&`, /first argument is path/],
    ['the file before the path', `${NAME}&file=index.json&path=resources`, /first argument is path/],
    ['another folder', LINE.replace('path=resources', 'path=tmp'), /path is resources/],
    ['a folder under resources', LINE.replace('path=resources', 'path=resources/x'), /path is resources/],
    ['the data folder', LINE.replace('path=resources', 'path=/data'), /path is resources/],
    ['a parent folder', LINE.replace('path=resources', 'path=..'), /path is resources/],
    ['a path that only starts like resources', LINE.replace('path=resources', 'path=resources2'), /path is resources/],
    ['a file that starts with a slash', LINE.replace('file=index.json', 'file=/etc/passwd'), /letters, digits/],
    ['a file with a parent folder', LINE.replace('file=index.json', 'file=../index.json'), /letters, digits/],
    ['a file with a slash inside', LINE.replace('file=index.json', 'file=a/b.png'), /letters, digits/],
    ['a file with a backslash', LINE.replace('file=index.json', 'file=a%5Cb.png'), /letters, digits/],
    ['a file with an escaped slash', LINE.replace('file=index.json', 'file=a%2Fb.png'), /letters, digits/],
    ['a file with an escaped dot', LINE.replace('file=index.json', 'file=%2E%2E'), /letters, digits/],
    ['a file with two dots in a row', LINE.replace('file=index.json', 'file=a..png'), /holds "\.\."/],
    ['a file that starts with a dot', LINE.replace('file=index.json', 'file=.hidden'), /letters, digits/],
    ['a file that is one dot', LINE.replace('file=index.json', 'file=.'), /letters, digits/],
    ['a file that is two dots', LINE.replace('file=index.json', 'file=..'), /letters, digits/],
    ['an empty file', `${NAME}&path=resources&file=`, /letters, digits/],
    ['a file of 129 characters', `${NAME}&path=resources&file=${'a'.repeat(129)}`, /letters, digits/],
    ['a file with a space', LINE.replace('file=index.json', 'file=a b.png'), /letters, digits/],
    ['a file with a plus', LINE.replace('file=index.json', 'file=a+b.png'), /letters, digits/],
    ['a file with a line feed', LINE.replace('file=index.json', 'file=a\nb.png'), /letters, digits/],
    ['a third argument', `${LINE}&content=%7B%7D`, /argument besides path and file/],
    ['a second file', `${LINE}&file=other.json`, /argument besides path and file/],
    ['an equals sign in the file', LINE.replace('file=index.json', 'file==x'), /argument besides path and file/],
    ['an announcement\'s text', `${LINE}&x=Content-Length: 5`, /announcement/],
  ];

  for (const [what, line, words] of REFUSED) {
    it(`refuses ${what}`, () => {
      assert.throws(() => touchFileTransferOfLine(line), (e: unknown) => e instanceof RailError && words.test(e.message));
      // The whole line check asks it too, but for the names that are not this tier's at all, which are refused as
      // unknown names; for the verb put and the short spelling that is the same refusal by another sentence.
      assert.throws(() => touchRequestOfLine(line), RailError);
    });
  }

  it('refuses to write a line for a file it would refuse', () => {
    assert.throws(() => touchFileTransferLine('../x'), RailError);
    assert.throws(() => touchFileTransferLine('/x'), RailError);
    assert.throws(() => touchFileTransferLine(''), RailError);
  });
});

describe('the rail, with the flags off', () => {
  const sysinfo = parseSysInfo(sysinfoText());
  const permission = { path: '/sys/hlapi', line: LINE, sysinfo, permittedUnit: THIS_UNIT };

  it('is this build: the tests run with the file transfer door shut', () => {
    assert.equal(TOUCH_FILE_TRANSFER_DOOR, false);
  });

  it('does not decode the name off the bytes with the flag unset', () => {
    assert.equal(touchRequestOfLineStart(Buffer.from(LINE.slice(0, 62), 'ascii')), undefined);
  });

  it('passes the target check for the line on the Touch, and refuses it to a Harmony Elite', () => {
    assert.equal(assertTouchRequestTarget(permission).tier, 'file transfer');
    const elite = { ...permission, sysinfo: parseSysInfo(sysinfoText({ skin: '0x6f' })) };
    assert.throws(() => assertTouchRequestTarget(elite), /carries the two reads and nothing else/);
  });

  it('refuses the line in every case here: writes disabled', () => {
    assert.throws(() => assertTouchRequestAllowed(permission), /HARMONY_ENABLE_WRITES=1/);
  });

  it('names the file transfer flag for the line when the two request flags are set and it is not', () => {
    const output = withEnv(REQUEST_FLAGS, `
      let message = 'allowed';
      try {
        rails.assertTouchRequestAllowed({ path: '/sys/hlapi', line: ${JSON.stringify(LINE)}, sysinfo: pipe.parseSysInfo(SYSINFO), permittedUnit: UNIT });
      } catch (e) { message = e.message; }
      process.stdout.write(message);
    `);
    assert.match(output, /HARMONY_TOUCH_FILE_TRANSFER=1/);
  });

  it('writes nothing to the switch: every flag missing is named, and the write of 0 asks what the write of 1 asks', () => {
    for (const value of TOUCH_SWITCH_VALUES) {
      assert.throws(() => assertTouchSwitchWriteAllowed({ value, sysinfo, permittedUnit: THIS_UNIT }), /HARMONY_ENABLE_WRITES=1/);
    }
    const script = (value: string): string => `
      let message = 'allowed';
      try { rails.assertTouchSwitchWriteAllowed({ value: ${JSON.stringify(value)}, sysinfo: pipe.parseSysInfo(SYSINFO), permittedUnit: UNIT }); }
      catch (e) { message = e.message; }
      process.stdout.write(message);
    `;
    for (const value of ['1', '0']) {
      assert.match(withEnv({ HARMONY_TOUCH_REQUESTS: '1', HARMONY_TOUCH_FILE_TRANSFER: '1' }, script(value)), /HARMONY_ENABLE_WRITES=1/);
      assert.match(withEnv({ HARMONY_ENABLE_WRITES: '1', HARMONY_TOUCH_FILE_TRANSFER: '1' }, script(value)), /HARMONY_TOUCH_REQUESTS=1/);
      assert.match(withEnv(REQUEST_FLAGS, script(value)), /HARMONY_TOUCH_FILE_TRANSFER=1/);
      // The control: with all three, both values pass the same check.
      assert.equal(withEnv(ALL_THREE, script(value)), 'allowed');
    }
  });
});

describe('the switch\'s value and unit', () => {
  const sysinfo = parseSysInfo(sysinfoText());

  it('takes 1 and 0 and nothing else', () => {
    for (const value of TOUCH_SWITCH_VALUES) assert.doesNotThrow(() => assertTouchSwitchTarget({ value, sysinfo, permittedUnit: THIS_UNIT }));
    assert.deepEqual([...TOUCH_SWITCH_VALUES].sort(), ['0', '1']);
    for (const value of ['', '2', '10', '01', '1\n', ' 1', 'on', 'off', 'true', '\u0000', '11']) {
      assert.throws(() => assertTouchSwitchTarget({ value, sysinfo, permittedUnit: THIS_UNIT }), /the character 1/, JSON.stringify(value));
    }
  });

  it('refuses another unit, an empty serial, another build and a Harmony Elite', () => {
    const facts = (changes: Record<string, string | undefined>): { value: string; sysinfo: ReadonlyMap<string, string>; permittedUnit: Uint8Array } =>
      ({ value: '1', sysinfo: parseSysInfo(sysinfoText(changes)), permittedUnit: THIS_UNIT });
    assert.throws(() => assertTouchSwitchTarget(facts({ serial_number: OTHER_SERIAL })), /not the unit/);
    assert.throws(() => assertTouchSwitchTarget(facts({ serial_number: '' })), /cannot be identified/);
    assert.throws(() => assertTouchSwitchTarget(facts({ fw_ver: '4.15.250' })), /read on 4\.15\.330 only/);
    assert.throws(() => assertTouchSwitchTarget(facts({ skin: '0x6f' })), /carries the two reads and nothing else/);
  });
});

describe('the switch\'s route on the transport, as a state machine', () => {
  const open = switchOpenForWritingReport();
  const chunk = requestWriteChunkReport(TOUCH_REQUEST_SHAPES[NAME]!, 1, 2, 2);
  const packet = (text: string): Uint8Array => dataPacket(3, Buffer.from(text, 'latin1'));

  it('passes the open, the one write command and the one data packet of 1 or 0, and then nothing', () => {
    assert.equal(onTheTouchSwitchRoute(open, 'idle'), 'open');
    assert.equal(onTheTouchSwitchRoute(chunk, 'open'), 'open');
    assert.equal(onTheTouchSwitchRoute(packet('1'), 'open'), 'ended');
    assert.equal(onTheTouchSwitchRoute(packet('0'), 'open'), 'ended');
    assert.equal(onTheTouchSwitchRoute(packet('1'), 'ended'), undefined);
    assert.equal(onTheTouchSwitchRoute(chunk, 'ended'), undefined);
  });

  it('refuses every other byte, a longer packet, a done packet and a data packet with nothing open', () => {
    for (const text of ['2', ' ', 'x', '\u0000', '11', '10']) {
      assert.equal(onTheTouchSwitchRoute(packet(text), 'open'), undefined, JSON.stringify(text));
    }
    // A data packet that states no bytes, which `dataPacket` will not build.
    const empty = new Uint8Array(64);
    empty[0] = 3;
    assert.equal(onTheTouchSwitchRoute(empty, 'open'), undefined);
    assert.equal(onTheTouchSwitchRoute(packet('1'), 'idle'), undefined);
    assert.equal(onTheTouchSwitchRoute(packet('1'), 'line'), undefined);
    const done = new Uint8Array(64);
    done[0] = 0x7e;
    assert.equal(onTheTouchSwitchRoute(done, 'open'), undefined);
    // A data packet whose padding is not zero.
    const dirty = Uint8Array.from(packet('1'));
    dirty[5] = 1;
    assert.equal(onTheTouchSwitchRoute(dirty, 'open'), undefined);
  });

  it('opens /tde/enable for writing with the size 1, and no other path, mode or size', () => {
    const openOf = (path: string, mode: string, size: number): Uint8Array => {
      const report = encodeFileRequest(FILE_OPEN, [
        { kind: 'string', value: path }, { kind: 'string', value: mode }, { kind: 'dword', value: size },
      ]);
      report[3] = 2;
      return report;
    };
    assert.equal(onTheTouchSwitchRoute(openOf(TOUCH_SWITCH_PATH, 'W', 1), 'idle'), 'open');
    assert.equal(onTheTouchSwitchRoute(openOf(TOUCH_SWITCH_PATH, 'W', 2), 'idle'), undefined);
    assert.equal(onTheTouchSwitchRoute(openOf(TOUCH_SWITCH_PATH, 'W', 0), 'idle'), undefined);
    assert.equal(onTheTouchSwitchRoute(openOf(TOUCH_SWITCH_PATH, 'R', 1), 'idle'), undefined);
    assert.equal(onTheTouchSwitchRoute(openOf(TOUCH_SWITCH_PATH, 'WC', 1), 'idle'), undefined);
    for (const other of ['/tde/enabl', '/tde/enable2', '/tde/enable/', '/sys/hlapi', '/sys/reboot', '/cfg/usercfg', '/tde/shipmode']) {
      assert.equal(onTheTouchSwitchRoute(openOf(other, 'W', 1), 'idle'), undefined, other);
    }
    assert.equal(onTheTouchSwitchRoute(open, 'open'), undefined);
    // And the request route still refuses the switch's open, whatever it holds.
    assert.equal(onTheTouchRequestRoute(open, 'idle'), undefined);
  });
});

describe('the transport, with the flags set', () => {
  /** The helpers a script uses to send the switch's reports. */
  const HELPERS = `
    const shape = session.TOUCH_REQUEST_SHAPES[NAME];
    const make = (sysinfo = SYSINFO) => {
      const remote = new FakeTouchRemote({ sysinfo, switchOn: false });
      const guarded = pipe.guardFileProtocol(remote);
      const send = async (report, authorise = true) => {
        if (authorise) authoriseReport(guarded, report);
        return outcome(() => guarded.write(report));
      };
      return { remote, guarded, send };
    };
    const writeSwitch = async (values, extra = []) => {
      const { remote, send } = make();
      const steps = [await send(session.switchOpenForWritingReport())];
      steps.push(await send(session.requestWriteChunkReport(shape, 1, 2, 2)));
      for (const [i, text] of values.entries()) steps.push(await send(write.dataPacket(3 + i, Buffer.from(text, 'latin1'))));
      for (const report of extra) steps.push(await send(report));
      return { steps: steps.join(','), switchWrites: remote.switchWrites, sent: remote.sent.length };
    };
  `;

  it('sends the switch\'s open only with all three flags, each of the two request flags and the transfer flag alone refusing it', () => {
    const script = `${HELPERS}
      const { remote, send } = make();
      process.stdout.write(await send(session.switchOpenForWritingReport()) + ',' + remote.sent.length);
    `;
    assert.equal(withEnv({ HARMONY_ENABLE_WRITES: '1', HARMONY_TOUCH_FILE_TRANSFER: '1' }, script), 'TransportError,0');
    assert.equal(withEnv({ HARMONY_TOUCH_REQUESTS: '1', HARMONY_TOUCH_FILE_TRANSFER: '1' }, script), 'TransportError,0');
    assert.equal(withEnv(REQUEST_FLAGS, script), 'TransportError,0');
    assert.equal(withEnv(ALL_THREE, script), 'sent,1');
  });

  it('writes 1 and 0, and refuses every other byte, a second packet and a request line after it', () => {
    const output = withEnv(ALL_THREE, `${HELPERS}
      const results = {
        one: await writeSwitch(['1']),
        zero: await writeSwitch(['0']),
        two: await writeSwitch(['2']),
        word: await writeSwitch(['10']),
        twice: await writeSwitch(['1', '0']),
        close: await writeSwitch(['1'], [write.closeReport(1, 9)]),
        request: await writeSwitch(['1'], [write.dataPacket(9, Buffer.from(rails.TOUCH_READ_REQUESTS[0], 'ascii'))]),
      };
      process.stdout.write(JSON.stringify(results));
    `);
    const result = JSON.parse(output) as Record<string, { steps: string; switchWrites: string[]; sent: number }>;
    assert.equal(result['one']!.steps, 'sent,sent,sent');
    assert.equal(result['zero']!.steps, 'sent,sent,sent');
    assert.equal(result['two']!.steps, 'sent,sent,TransportError');
    assert.equal(result['word']!.steps, 'sent,sent,TransportError');
    assert.equal(result['twice']!.steps, 'sent,sent,sent,TransportError');
    assert.equal(result['close']!.steps, 'sent,sent,sent,sent');
    assert.equal(result['request']!.steps, 'sent,sent,sent,TransportError');
    // Only the close writes the switch, and only a refused byte never reached the remote.
    assert.deepEqual(result['close']!.switchWrites, ['1']);
    assert.equal(result['two']!.sent, 2);
  });

  it('refuses the same reports unauthorised, and the data packet by the file write route while the switch is open', () => {
    const output = withEnv({ ...ALL_THREE, HARMONY_FILE_WRITE: '1' }, `${HELPERS}
      const { remote, send } = make();
      const steps = [await send(session.switchOpenForWritingReport())];
      steps.push(await send(session.requestWriteChunkReport(shape, 1, 2, 2)));
      steps.push(await send(write.dataPacket(3, Buffer.from('1')), false));
      process.stdout.write(JSON.stringify({ steps, data: remote.sent.filter((r) => r[0] < 64).length }));
    `);
    assert.deepEqual(JSON.parse(output), { steps: ['sent', 'sent', 'TransportError'], data: 0 });
  });

  it('cannot reach /tde/enable for writing through a request\'s open, nor a request line through the switch\'s', () => {
    const output = withEnv(ALL_THREE, `${HELPERS}
      // The request route's open for writing of /sys/hlapi, then the switch's data packet: not a line the rail takes.
      const a = make();
      const steps = [await a.send(session.requestOpenForWritingReport(shape, 1))];
      steps.push(await a.send(session.requestWriteChunkReport(shape, 1, 2, 2)));
      steps.push(await a.send(write.dataPacket(3, Buffer.from('1'))));
      process.stdout.write(JSON.stringify({ steps }));
    `);
    assert.deepEqual(JSON.parse(output), { steps: ['sent', 'sent', 'TransportError'] });
  });

  it('refuses a never opened path with the transfer flag set, as it does with every flag', () => {
    const output = withEnv(ALL_THREE, `${HELPERS}
      const results = [];
      for (const path of pipe.NEVER_OPENED_PATHS) {
        const { remote, send } = make();
        const report = pipe.encodeFileRequest(pipe.FILE_OPEN, [
          { kind: 'string', value: path }, { kind: 'string', value: 'W' }, { kind: 'dword', value: 1 },
        ]);
        report[3] = 2;
        results.push(await send(report) + ',' + remote.sent.length);
      }
      process.stdout.write(JSON.stringify(results));
    `);
    assert.deepEqual(JSON.parse(output), NEVER_OPENED_PATHS.map(() => 'TransportError,0'));
  });

  /** A file transfer line cut into packets of 62 and written in one chunk, as the session writes it. */
  const LINE_HELPERS = `${HELPERS}
    const packetsOf = (text) => {
      const out = [];
      for (let at = 0; at < text.length; at += 62) out.push(Buffer.from(text.slice(at, at + 62), 'ascii'));
      return out;
    };
    const runLine = async (text, extra = []) => {
      const { remote, send } = make();
      const packets = packetsOf(text);
      const steps = [await send(session.requestOpenForWritingReport(shape, text.length))];
      steps.push(await send(session.requestWriteChunkReport(shape, 1, 1 + packets.length, 2)));
      const after = [];
      for (const [i, p] of packets.entries()) {
        steps.push(await send(write.dataPacket(3 + i, p)));
        after.push(remote.sent.length);
      }
      for (const report of extra) steps.push(await send(report));
      const data = remote.sent.filter((r) => r[0] < 64).map((r) => Buffer.from(r.subarray(2, 2 + r[1])).toString('latin1')).join('');
      return { steps: steps.join(','), after, data };
    };
  `;

  it('holds a file transfer line until its chunk is whole, then sends it whole; refuses a variant with nothing of it sent', () => {
    const good = LINE;
    const variants: Record<string, string> = {
      // The last packet holds the second argument that makes the verb act, or turns the folder.
      content: `${LINE}&content=%7B%7D`,
      folder: LINE.replace('path=resources', 'path=resources%2F..'),
      file: LINE.replace('file=index.json', 'file=../../etc/passwd'),
      put: LINE.replace('?get', '?put'),
    };
    const output = withEnv(ALL_THREE, `${LINE_HELPERS}
      const out = { good: await runLine(${JSON.stringify(good)}) };
      for (const [name, text] of Object.entries(${JSON.stringify(variants)})) out[name] = await runLine(text);
      process.stdout.write(JSON.stringify(out));
    `);
    const result = JSON.parse(output) as Record<string, { steps: string; after: number[]; data: string }>;
    const packets = Math.ceil(good.length / 62);
    assert.equal(packets, 2);
    assert.equal(result['good']!.steps, Array(2 + packets).fill('sent').join(','));
    // The open and the write command went out; nothing of the line reached the remote before its last packet, then all of it.
    assert.deepEqual(result['good']!.after, [2, 2 + packets]);
    assert.equal(result['good']!.data, good);
    for (const name of Object.keys(variants)) {
      const got = result[name]!;
      assert.match(got.steps, /TransportError/, name);
      assert.equal(got.data, '', `no packet of the ${name} variant reached the remote`);
    }
  });

  it('refuses the line at the first packet with the transfer flag unset, and the short spelling with it set', () => {
    const script = (text: string): string => `${LINE_HELPERS}
      const r = await runLine(${JSON.stringify(text)});
      process.stdout.write(JSON.stringify({ steps: r.steps, data: r.data }));
    `;
    const off = JSON.parse(withEnv(REQUEST_FLAGS, script(LINE))) as { steps: string; data: string };
    assert.match(off.steps, /TransportError/);
    assert.equal(off.data, '');
    const short = JSON.parse(withEnv(ALL_THREE, script('connect.jsonfiletransfer?get&path=resources&file=index.json'))) as { steps: string; data: string };
    assert.match(short.steps, /TransportError/);
    assert.equal(short.data, '');
  });

  it('reads the switch through the read only route with no flag', async () => {
    const remote = new FakeTouchRemote({ sysinfo: sysinfoText(), switchOn: false });
    const guarded = guardFileProtocol(remote, 0xc12b);
    assert.equal(await readTouchSwitch(guarded), '0');
    const on = new FakeTouchRemote({ sysinfo: sysinfoText(), switchOn: true });
    assert.equal(await readTouchSwitch(guardFileProtocol(on, 0xc12b)), '1');
    assert.deepEqual(on.opened.slice(-1), ['/tde/enable R']);
  });

  it('refuses to read the switch on another product and on another build, before opening it', async () => {
    const other = new FakeTouchRemote({ sysinfo: sysinfoText() });
    await assert.rejects(() => readTouchSwitch(guardFileProtocol(other, 0xc129)), /Harmony Touch's name/);
    await assert.rejects(() => readTouchSwitch(guardFileProtocol(new FakeTouchRemote({ sysinfo: sysinfoText() }))), /not opened on a known product/);
    const build = new FakeTouchRemote({ sysinfo: sysinfoText({ fw_ver: '4.15.250' }) });
    await assert.rejects(() => readTouchSwitch(guardFileProtocol(build, 0xc12b)), /read on 4\.15\.330 only/);
    assert.ok(!build.opened.includes('/tde/enable R'));
  });

  it('opens /tde/enable for reading on the Touch\'s product id alone', async () => {
    assert.deepEqual(INERT_PATHS_OF_PRODUCT.get(0xc12b), ['/tde/powerstate', '/tde/enable']);
    const openR = encodeFileRequest(FILE_OPEN, [{ kind: 'string', value: '/tde/enable' }, { kind: 'string', value: 'R' }]);
    const touch = new FakeTouchRemote({ sysinfo: sysinfoText() });
    await guardFileProtocol(touch, 0xc12b).write(openR);
    assert.equal(touch.sent.length, 1);
    for (const productId of [0xc129, undefined]) {
      const remote = new FakeTouchRemote({ sysinfo: sysinfoText() });
      await assert.rejects(() => guardFileProtocol(remote, productId).write(openR), TransportError);
      assert.equal(remote.sent.length, 0);
    }
    // For writing, with no authorisation and no flag, the read route refuses it whatever the product.
    const openW = encodeFileRequest(FILE_OPEN, [
      { kind: 'string', value: '/tde/enable' }, { kind: 'string', value: 'W' }, { kind: 'dword', value: 1 },
    ]);
    openW[3] = 2;
    const writer = new FakeTouchRemote({ sysinfo: sysinfoText() });
    await assert.rejects(() => guardFileProtocol(writer, 0xc12b).write(openW), TransportError);
    assert.equal(writer.sent.length, 0);
    assert.ok(!NEVER_OPENED_PATHS.includes('/tde/enable'));
  });
});

describe('the session, with the flags set', () => {
  /** The session's script: a pretend Touch with the switch and the files given, and what a step leaves. */
  const script = (sysinfo: string, body: string, remote = '{}'): string => `
    const remote = new FakeTouchRemote({ sysinfo: ${JSON.stringify(sysinfo)}, ...${remote} });
    const s = await session.openTouchRequestSession(pipe.guardFileProtocol(remote, 0xc12b), { permittedUnit: UNIT });
    const attempt = async (f) => { try { return await f(); } catch (e) { return refusedBy(e) + ': ' + e.message; } };
    ${body}
  `;

  it('writes 1 and then 0 through the session, each as one write into /tde/enable, and the remote reads what was written', () => {
    const output = withEnv(ALL_THREE, script(sysinfoText(), `
      await s.writeSwitch('1');
      const on = remote.switchOn;
      await s.writeSwitch('0');
      process.stdout.write(JSON.stringify({ on, off: remote.switchOn, writes: remote.switchWrites, lines: remote.lines }));
    `));
    assert.deepEqual(JSON.parse(output), { on: true, off: false, writes: ['1', '0'], lines: [] });
  });

  it('refuses a value that is not 1 or 0, another flag set, a Harmony Elite and a missing flag, sending nothing', () => {
    const value = JSON.parse(withEnv(ALL_THREE, script(sysinfoText(), `
      const results = [];
      for (const v of ['2', '', '10', 'on']) results.push(await attempt(() => s.writeSwitch(v)));
      process.stdout.write(JSON.stringify({ results, sent: remote.sent.length, opened: remote.opened }));
    `))) as { results: string[]; opened: string[] };
    for (const message of value.results) assert.match(message, /^RailError: refusing to write/);
    assert.ok(!value.opened.includes('/tde/enable W'));

    const elite = JSON.parse(withEnv(ALL_THREE, script(sysinfoText({ skin: '0x6f' }), `
      process.stdout.write(JSON.stringify({ message: await attempt(() => s.writeSwitch('1')), opened: remote.opened }));
    `))) as { message: string; opened: string[] };
    assert.match(elite.message, /^RailError: refusing to write \/tde\/enable to skin 0x6f/);
    assert.ok(!elite.opened.includes('/tde/enable W'));

    for (const flags of [REQUEST_FLAGS, { HARMONY_ENABLE_WRITES: '1', HARMONY_TOUCH_FILE_TRANSFER: '1' }]) {
      const missing = JSON.parse(withEnv(flags, script(sysinfoText(), `
        process.stdout.write(JSON.stringify({ message: await attempt(() => s.writeSwitch('0')), opened: remote.opened }));
      `))) as { message: string; opened: string[] };
      assert.match(missing.message, /^RailError: /);
      assert.ok(!missing.opened.includes('/tde/enable W'));
    }
  });

  it('answers the get 594 with the switch off and the file with it on, and keeps the bytes as they arrived', () => {
    const output = withEnv(ALL_THREE, script(sysinfoText(), `
      const line = rails.touchFileTransferLine('index.json');
      const off = await s.request(line);
      await s.writeSwitch('1');
      const on = await s.request(line);
      process.stdout.write(JSON.stringify({
        off: off.text, on: on.text, tier: on.tier,
        same: Buffer.from(on.bytes).toString('utf8') === on.text, length: on.bytes.length,
      }));
    `, `{ resources: { 'index.json': '{"a":"b"}' } }`));
    const result = JSON.parse(output) as { off: string; on: string; tier: string; same: boolean; length: number };
    assert.match(result.off, /"errorCode":"594"/);
    assert.match(result.on, /"errorCode":"200"/);
    assert.match(result.on, /"result":"\{\\"a\\":\\"b\\"\}"/);
    assert.equal(result.tier, 'file transfer');
    assert.ok(result.same);
  });

  it('sends the get for a file the remote does not hold, an empty one and then writes 0, as a try that failed ends', () => {
    const output = withEnv(ALL_THREE, script(sysinfoText(), `
      await s.writeSwitch('1');
      const missing = await s.request(rails.touchFileTransferLine('absent.png'));
      const empty = await s.request(rails.touchFileTransferLine('empty.png'));
      const refused = await attempt(() => s.request(NAME + '&path=resources&file=../x'));
      await s.writeSwitch('0');
      process.stdout.write(JSON.stringify({ missing: missing.text, empty: empty.text, refused, switchOn: remote.switchOn }));
    `, `{ resources: { 'empty.png': '' } }`));
    const result = JSON.parse(output) as { missing: string; empty: string; refused: string; switchOn: boolean };
    assert.match(result.missing, /"errorCode":"500"/);
    assert.match(result.empty, /"errorCode":"598"/);
    assert.match(result.refused, /^RailError: refusing the file transfer/);
    assert.equal(result.switchOn, false);
  });

  it('refuses the get to a Harmony Elite and without the transfer flag, before any report of it goes out', () => {
    const elite = JSON.parse(withEnv(ALL_THREE, script(sysinfoText({ skin: '0x6f' }), `
      const before = remote.sent.length;
      const message = await attempt(() => s.request(rails.touchFileTransferLine('index.json')));
      process.stdout.write(JSON.stringify({ message, sent: remote.sent.length - before }));
    `))) as { message: string; sent: number };
    assert.match(elite.message, /^RailError: refusing vnd\.logitech\.connect\/vnd\.logitech\.jsonfiletransfer\?get to skin 0x6f/);
    assert.equal(elite.sent, 0);
    const noFlag = JSON.parse(withEnv(REQUEST_FLAGS, script(sysinfoText(), `
      const before = remote.sent.length;
      const message = await attempt(() => s.request(${JSON.stringify(LINE)}));
      process.stdout.write(JSON.stringify({ message, sent: remote.sent.length - before }));
    `))) as { message: string; sent: number };
    assert.match(noFlag.message, /HARMONY_TOUCH_FILE_TRANSFER=1/);
    assert.equal(noFlag.sent, 0);
  });

  it('opens a session for another unit never: the unit is the identity file\'s', () => {
    const output = withEnv(ALL_THREE, `
      const remote = new FakeTouchRemote({ sysinfo: ${JSON.stringify(sysinfoText({ serial_number: OTHER_SERIAL }))} });
      let message = 'opened';
      try { await session.openTouchRequestSession(pipe.guardFileProtocol(remote, 0xc12b), { permittedUnit: UNIT }); } catch (e) { message = e.message; }
      process.stdout.write(message);
    `);
    assert.match(output, /not the unit/);
  });
});
