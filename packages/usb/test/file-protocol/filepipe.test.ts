/**
 * The file protocol, section 198. Read paths only, and the negatives carry the weight.
 *
 * Two kinds of test here and they answer different questions. The encoder and parser tests say the
 * bytes are what the specification says. The guard tests say a caller cannot send anything else,
 * which is the half section 188 was about: a rail on a convenient method is no rail while the
 * barrel exports the encoder.
 *
 * The last test is the one worth having: the file names this module carries are asserted against the
 * **firmware image**, not against Logitech's client, so the table cannot drift from the only
 * authority we hold for this family.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { load, skipUnless } from '@freeharmony-sdk/lab';

import {
  ARCH16_DIRECTORIES,
  ARCH16_FILES,
  FILE_CLOSE,
  FILE_CONTROL,
  FILE_DEVCTRL,
  FILE_FLUSH,
  FILE_OPEN,
  FILE_PING,
  FILE_READ,
  FILE_READ_ONLY_COMMANDS,
  FILE_REPORT_BYTES,
  FILE_SERVICE,
  FILE_WRITE,
  INERT_PATHS,
  OFFSET_HANDLE,
  OFFSET_PARAMETER_COUNT,
  OFFSET_SIZE,
  READ_TERMINATOR,
  REPLY_ERROR,
  STRING_PREFIX,
  SYSINFO_FIELDS,
  decodeFileReply,
  encodeFileRequest,
  expectFileReply,
  guardFileProtocol,
  modeLetters,
  openingPingWasResent,
  opensForReading,
  parseSysInfo,
  readFile,
  requestedPath,
} from '../../src/filepipe.ts';
import { TransportError, type Transport } from '../../src/transport.ts';
import { readSysInfo } from '../../src/index.ts';
import { proves } from '@freeharmony-sdk/testkit/proof';
import { FakeTouchRemote } from '@freeharmony-sdk/testkit/fake-touch-remote';
import { FakeFileRemote } from '@freeharmony-sdk/testkit/fake-file-remote';

interface Recording extends Transport {
  readonly sent: Uint8Array[];
}

/** A transport that records what was written and replays a queue of replies. */
function fakeTransport(replies: Uint8Array[]): Recording {
  const sent: Uint8Array[] = [];
  return {
    sent,
    async write(report: Uint8Array): Promise<void> {
      sent.push(Uint8Array.from(report));
    },
    async read(): Promise<Uint8Array | undefined> {
      return replies.shift();
    },
    async close(): Promise<void> {},
  };
}

function reply(command: number, fill: Record<number, number> = {}): Uint8Array {
  const r = new Uint8Array(FILE_REPORT_BYTES);
  r[0] = FILE_SERVICE;
  r[1] = command;
  r[2] = 0;
  for (const [at, value] of Object.entries(fill)) r[Number(at)] = value;
  return r;
}

describe('the request the file protocol sends', () => {
  it('prefixes a string with 0x80 and terminates it, per their own encoder', () => {
    const report = encodeFileRequest(FILE_OPEN, [
      { kind: 'string', value: '/sys/sysinfo' },
      { kind: 'string', value: 'R' },
    ]);
    assert.equal(report.length, FILE_REPORT_BYTES);
    assert.equal(report[0], FILE_SERVICE);
    assert.equal(report[1], FILE_OPEN);
    assert.equal(report[2], 0, 'the sequence number');
    assert.equal(report[3], 2, 'two parameters');
    assert.equal(report[4], STRING_PREFIX, 'a string states no length, only bit 7');
    assert.equal(Buffer.from(report.slice(5, 17)).toString('ascii'), '/sys/sysinfo');
    assert.equal(report[17], 0, 'and then its terminator');
    assert.equal(report[18], STRING_PREFIX, 'the mode is a string too');
    assert.equal(report[19], 0x52, 'R');
    assert.equal(report[20], 0);
  });

  it('states a width for every other type', () => {
    const report = encodeFileRequest(FILE_READ, [
      { kind: 'byte', value: 0x0b },
      { kind: 'dword', value: 0x01020304 },
    ]);
    assert.equal(report[4], 1, 'a byte parameter says one');
    assert.equal(report[5], 0x0b);
    assert.equal(report[6], 4, 'a dword parameter says four');
    assert.deepEqual(Array.from(report.slice(7, 11)), [0x01, 0x02, 0x03, 0x04]);
  });

  it('puts a reply handle at 5 and a size at 7, which is why the templates can be constant', () => {
    // The closure, and the reason to believe the framing beyond having read one function: an open's
    // reply is a byte parameter then a dword parameter, so the handle and the size land exactly
    // where Logitech's templates read them, and the size's stated width comes out too.
    assert.equal(OFFSET_HANDLE, 5);
    assert.equal(OFFSET_SIZE, 7);
    const asReply = encodeFileRequest(FILE_OPEN, [
      { kind: 'byte', value: 0x0b },
      { kind: 'dword', value: 0x000000ff },
    ]);
    assert.equal(asReply[OFFSET_HANDLE], 0x0b);
    assert.equal(asReply[OFFSET_SIZE + 3], 0xff);

    // And a real refusal from a Harmony Touch decodes as one byte parameter carrying 0x0b.
    const refusal = Uint8Array.from([FILE_SERVICE, FILE_OPEN, REPLY_ERROR, 0x01, 0x01, 0x0b]);
    assert.equal(decodeFileReply(refusal).sequence, REPLY_ERROR);
    assert.equal(refusal[4], 1);
    assert.equal(refusal[5], 0x0b);
  });

  it('writes a size big endian, which is the one byte order this protocol states', () => {
    const report = encodeFileRequest(FILE_READ, [{ kind: 'dword', value: 0x01020304 }]);
    assert.deepEqual(Array.from(report.slice(5, 9)), [0x01, 0x02, 0x03, 0x04]);
  });

  it('refuses parameters that do not fit rather than truncating them', () => {
    assert.throws(
      () => encodeFileRequest(FILE_OPEN, [{ kind: 'string', value: 'x'.repeat(70) }]),
      TransportError,
    );
  });
});

describe('a reply is checked on two fields, not one', () => {
  it('accepts the answer to the command that was sent', () => {
    const ok = expectFileReply(decodeFileReply(reply(FILE_OPEN)), FILE_OPEN);
    assert.equal(ok.command, FILE_OPEN);
  });

  it('treats the sequence byte set to 0xFF as the refusal it is', () => {
    const bad = reply(FILE_OPEN, { 2: REPLY_ERROR });
    assert.throws(() => expectFileReply(decodeFileReply(bad), FILE_OPEN), TransportError);
  });

  it('refuses a reply that answers a different command', () => {
    assert.throws(
      () => expectFileReply(decodeFileReply(reply(FILE_CLOSE)), FILE_OPEN),
      TransportError,
    );
  });
});

describe('the guard is the rail, and it refuses every command that writes', () => {
  const writes = [
    ['write', FILE_WRITE],
    ['flush, meaning commit', FILE_FLUSH],
    ['device control on a file', FILE_DEVCTRL],
    ['device control with no file', FILE_CONTROL],
  ] as const;

  for (const [name, command] of writes) {
    it(`refuses ${name}`, async () => {
      const inner = fakeTransport([]);
      const guarded = guardFileProtocol(inner);
      await assert.rejects(
        () => guarded.write(encodeFileRequest(command, [{ kind: 'byte', value: 1 }])),
        TransportError,
      );
      assert.equal(inner.sent.length, 0, 'nothing may reach the device');
    });
  }

  it('refuses an open for writing, by reading the mode off the bytes', async () => {
    const inner = fakeTransport([]);
    const guarded = guardFileProtocol(inner);
    const write = encodeFileRequest(FILE_OPEN, [
      { kind: 'string', value: '/cfg/usercfg' },
      { kind: 'string', value: 'W' },
      { kind: 'dword', value: 1024 },
    ]);
    await assert.rejects(() => guarded.write(write), TransportError);
    assert.equal(inner.sent.length, 0);
  });

  it('refuses a report that is not this protocol at all', async () => {
    const inner = fakeTransport([]);
    const guarded = guardFileProtocol(inner);
    const alien = new Uint8Array(FILE_REPORT_BYTES);
    alien[0] = 0x50; // READ_FLASH, which belongs to the other family
    await assert.rejects(() => guarded.write(alien), TransportError);
    assert.equal(inner.sent.length, 0);
  });

  it('passes the three reads', async () => {
    const inner = fakeTransport([]);
    const guarded = guardFileProtocol(inner);
    await guarded.write(
      encodeFileRequest(FILE_OPEN, [
        { kind: 'string', value: '/sys/sysinfo' },
        { kind: 'string', value: 'R' },
      ]),
    );
    await guarded.write(encodeFileRequest(FILE_READ, [{ kind: 'byte', value: 1 }]));
    await guarded.write(encodeFileRequest(FILE_CLOSE, [{ kind: 'byte', value: 1 }]));
    assert.equal(inner.sent.length, 3);
  });

  it('refuses a path that is not evidently inert, because a path can be an action', async () => {
    // The rail exists because on a Harmony Touch some names act on an open for reading, the vibration
    // test names /tde/haptic/diagnostic and /tde/haptic/calibrate. /sys/factoryreset and /sys/reboot,
    // opened here on the bench, turned out to act on a write instead. Section 200.
    const inner = fakeTransport([]);
    const guarded = guardFileProtocol(inner);
    for (const path of ['/sys/factoryreset', '/sys/reboot', '/fw/otaupdate', '/tde/enable']) {
      await assert.rejects(
        () =>
          guarded.write(
            encodeFileRequest(FILE_OPEN, [
              { kind: 'string', value: path },
              { kind: 'string', value: 'R' },
            ]),
          ),
        TransportError,
        `${path} must not be openable without the named door`,
      );
    }
    assert.equal(inner.sent.length, 0);
  });

  it('allows the paths that return contents and do nothing else', async () => {
    const inner = fakeTransport([]);
    const guarded = guardFileProtocol(inner);
    for (const path of INERT_PATHS) {
      await guarded.write(
        encodeFileRequest(FILE_OPEN, [
          { kind: 'string', value: path },
          { kind: 'string', value: 'R' },
        ]),
      );
    }
    assert.equal(inner.sent.length, INERT_PATHS.length);
    // Neither control is on the list, which is the claim rather than the count.
    assert.ok(!INERT_PATHS.includes('/sys/factoryreset'));
    assert.ok(!INERT_PATHS.includes('/sys/reboot'));
  });

  it('reads the path off the request rather than trusting a caller', () => {
    const report = encodeFileRequest(FILE_OPEN, [
      { kind: 'string', value: '/sys/sysinfo' },
      { kind: 'string', value: 'R' },
    ]);
    assert.equal(requestedPath(report), '/sys/sysinfo');
    assert.equal(requestedPath(new Uint8Array(FILE_REPORT_BYTES)), undefined);
  });

  it('states its allow list as exactly four commands, one of them conditional', () => {
    assert.deepEqual(
      [...FILE_READ_ONLY_COMMANDS].sort((a, b) => a - b),
      [FILE_PING, FILE_OPEN, FILE_READ, FILE_CLOSE].sort((a, b) => a - b),
    );
  });

  it('refuses the ping form that carries a parameter, since that one restarts the link', async () => {
    const inner = fakeTransport([]);
    const guarded = guardFileProtocol(inner);
    await assert.rejects(
      () => guarded.write(encodeFileRequest(FILE_PING, [{ kind: 'byte', value: 0 }])),
      TransportError,
    );
    assert.equal(inner.sent.length, 0);
    // And the bare form passes, so the check is on the parameter and not on the command.
    await guarded.write(encodeFileRequest(FILE_PING, []));
    assert.equal(inner.sent.length, 1);
  });
});

describe('reading a file', () => {
  it('opens, reassembles the data packets, stops at the terminator and closes', async () => {
    proves(1, ['harmony-350'], ['docs/test-notes/harmony-350.md#what-has-been-read-off-it']);
    proves(58, ['harmony-300'], ['docs/test-notes/harmony-300.md']);
    proves(58, ['harmony-350'], ['docs/test-notes/harmony-350.md#what-has-been-read-off-it']);
    const header = reply(FILE_READ);
    const first = new Uint8Array(FILE_REPORT_BYTES);
    first[0] = 0; // sequence
    first[1] = 4; // size
    first.set([0x61, 0x72, 0x63, 0x68], 2);
    const terminator = new Uint8Array(FILE_REPORT_BYTES);
    terminator[0] = READ_TERMINATOR;
    const transport = fakeTransport([
      reply(FILE_PING),
      reply(FILE_OPEN, { 5: 3, 7: 0, 8: 0, 9: 0, 10: 4 }),
      header,
      first,
      terminator,
      reply(FILE_CLOSE),
    ]);
    const bytes = await readFile(transport, '/sys/sysinfo');
    assert.equal(Buffer.from(bytes).toString('ascii'), 'arch');
    // Four commands went out, in order, and the last is the close, so no handle is left open. The
    // ping leads because a Harmony Touch refuses an open without one, which was measured and not
    // assumed: see section 198.
    assert.deepEqual(
      transport.sent.map((r) => r[1]),
      [FILE_PING, FILE_OPEN, FILE_READ, FILE_CLOSE],
    );
  });

  it('cuts a padded final packet to the size the open reply stated', async () => {
    // Section 201, measured on a Harmony Touch: the last data packet does not declare itself short.
    // It declares a full payload and pads with NUL, so the file's own stated size is the only place
    // its end is stated. Here the file is five bytes and the packet claims twelve.
    const payload = new Uint8Array(12);
    payload.set([0x61, 0x72, 0x63, 0x68, 0x0a], 0);
    const packet = new Uint8Array(FILE_REPORT_BYTES);
    packet[0] = 0; // sequence
    packet[1] = payload.length;
    packet.set(payload, 2);
    const terminator = new Uint8Array(FILE_REPORT_BYTES);
    terminator[0] = READ_TERMINATOR;
    const transport = fakeTransport([
      reply(FILE_PING),
      reply(FILE_OPEN, { 5: 3, 7: 0, 8: 0, 9: 0, 10: 5 }),
      reply(FILE_READ),
      packet,
      terminator,
      reply(FILE_CLOSE),
    ]);
    const bytes = await readFile(transport, '/sys/sysinfo');
    assert.equal(bytes.length, 5);
    assert.equal(Buffer.from(bytes).toString('ascii'), 'arch\n');
  });

  it('a short read is returned short rather than padded, so a caller can see it', async () => {
    // The other direction, and it must not be filled in: fewer bytes than the open stated is a
    // measurement about the transfer, and padding it to the stated size would hide that.
    const packet = new Uint8Array(FILE_REPORT_BYTES);
    packet[0] = 0;
    packet[1] = 2;
    packet.set([0x6f, 0x6b], 2);
    const terminator = new Uint8Array(FILE_REPORT_BYTES);
    terminator[0] = READ_TERMINATOR;
    const transport = fakeTransport([
      reply(FILE_PING),
      reply(FILE_OPEN, { 5: 3, 7: 0, 8: 0, 9: 0, 10: 40 }),
      reply(FILE_READ),
      packet,
      terminator,
      reply(FILE_CLOSE),
    ]);
    const bytes = await readFile(transport, '/sys/sysinfo');
    assert.equal(bytes.length, 2);
  });

  it('the padding parsed as a field, which is what the count in section 200 was', () => {
    // The consequence the truncation prevents, pinned without hardware. `trim()` strips whitespace
    // and NUL is not whitespace, so a run of padding becomes a line, and a line with no space
    // becomes a field with an empty value. That is the whole difference between the
    // `fifteen fields` <!--superseded--> section 200 first reported and the fourteen a Harmony Touch
    // actually states.
    const stated = 'arch 0x11\nskin 0x63\n';
    const padded = stated + '\u0000\u0000\u0000\u0000';
    assert.equal(parseSysInfo(stated).size, 2);
    assert.equal(parseSysInfo(padded).size, 3);
  });

  it('refuses a write mode under every framing, not only the believed one', () => {
    // Two framings are refuted and still read, because a guard must refuse a write under any
    // reading a remote might take. So a report that says W under any of the three is not a read.
    const write = encodeFileRequest(FILE_OPEN, [
      { kind: 'string', value: '/cfg/usercfg' },
      { kind: 'string', value: 'W' },
      { kind: 'dword', value: 1 },
    ]);
    assert.equal(opensForReading(write), false);
    assert.ok(modeLetters(write).includes('W'));
  });

  it('reads the mode off an open request the way the guard does', () => {
    const read = encodeFileRequest(FILE_OPEN, [
      { kind: 'string', value: '/sys/sysinfo' },
      { kind: 'string', value: 'R' },
    ]);
    const write = encodeFileRequest(FILE_OPEN, [
      { kind: 'string', value: '/sys/sysinfo' },
      { kind: 'string', value: 'W' },
      { kind: 'dword', value: 1 },
    ]);
    assert.equal(opensForReading(read), true);
    assert.equal(opensForReading(write), false);
    // A report it cannot parse counts as not a read, which is the safe direction.
    assert.equal(opensForReading(new Uint8Array(FILE_REPORT_BYTES)), false);
  });

  it('passes the mode R alone, and no longer mode that starts with it', () => {
    const withMode = (mode: string): Uint8Array => encodeFileRequest(FILE_OPEN, [
      { kind: 'string', value: '/sys/sysinfo' },
      { kind: 'string', value: mode },
    ]);
    for (const mode of ['RW', 'RC', 'RR', 'R+', 'R ', '']) {
      assert.equal(opensForReading(withMode(mode)), false, JSON.stringify(mode));
    }
    // The control: the same report with the mode R is a read.
    assert.equal(opensForReading(withMode('R')), true);
    assert.deepEqual(modeLetters(withMode('RW')), ['RW']);
  });
});

/**
 * The first report after the remote's USB layer starts, and the one resend of the ping that opens every read.
 *
 * **What the remote does**, read in the Harmony 350's 1.4.0 build, `h350_code` loaded at `0x9000`, and stated on
 * `reference/usb-protocol/transport.md`, "The first report after the USB layer starts". A received command report is
 * handed to the command layer only while a flag, `0x3C9`, is set: the routine for a finished transaction on endpoint 2,
 * `0x1667A`, returns without touching the report when the flag is clear. The flag is set by the USB task at `0x165C0`
 * when it hands the endpoint's buffer back to the hardware with its data toggle flipped, and only then; the set
 * configuration request, `0x17AB2`, hands the buffer to the hardware through `0x16342` without setting it; and the USB
 * start at `0x1631E` clears it, called once as the application starts, `0x15D06`, and again at `0x162F0` once a stay on
 * a host has ended. So after a USB start the first report the host sends is taken by the hardware and dropped with no
 * reply; the task then hands the buffer back and sets the flag, and the second report is answered. The same three
 * pieces sit in the Harmony One's 3.4 and in the 600's, 650's, 665's and 700's builds, at their own addresses.
 *
 * **What the bench met**, `docs/test-notes/harmony-300.md` and `harmony-350.md`: the first request after a Harmony 300
 * or 350 was put on the cable, or straight after its reboot, went unanswered again and again, "no reply to command 0x0
 * within 5000 ms", and a second run answered. On this family that first request is the ping `readFile` opens with.
 *
 * **What Logitech's client does**, for the record and not as evidence of the remote: MyHarmony's identify template for
 * skin 78 opens with five pings carrying a parameter, each waiting for no reply, before the first request whose answer
 * it reads. A ping with a parameter is refused by the guard, so this library resends the bare ping instead, a read.
 *
 * The bound is `getVersion`'s, `packages/usb/test/transport/remote.test.ts`: once, only on silence, only on a transport
 * no reply has come back on, and only the ping.
 */
describe('the opening ping is sent once more to a remote that has never answered', () => {
  /**
   * A remote whose USB layer has just started: the first report written to it is dropped unanswered and every later
   * one reaches the pretend remote behind, which answers as the 1.4.0 build does.
   */
  const justStarted = (behind: Transport): Recording => {
    const sent: Uint8Array[] = [];
    let dropped = false;

    return {
      sent,
      async write(report: Uint8Array): Promise<void> {

        sent.push(Uint8Array.from(report));

        if (!dropped) {
          dropped = true;

          return;
        }

        await behind.write(report);

      },
      read: (timeoutMs: number) => behind.read(timeoutMs),
      close: () => behind.close(),
    };
  };
  const sysinfo = 'arch 0x10\nskin 0x68\nfw_ver 1.4.0\n';
  const pretend = (): FakeFileRemote => new FakeFileRemote({
    sysinfo,
    guid: new Uint8Array(64),
    usercfg: new Uint8Array(0),
  });

  it('reads the file when the first ping is dropped, the ping sent twice and the same both times', async () => {

    const remote = justStarted(pretend());
    const bytes = await readFile(remote, '/sys/sysinfo');

    assert.equal(Buffer.from(bytes).toString('ascii'), sysinfo);
    assert.deepEqual(remote.sent.slice(0, 3).map((r) => r[1]), [FILE_PING, FILE_PING, FILE_OPEN]);
    assert.deepEqual(remote.sent[0], remote.sent[1], 'the second ping is the same request, not a variant');
    // The resend is the parameterless form, a read, and never the one their client sends, which the guard refuses.
    assert.equal((remote.sent[0] ?? [])[OFFSET_PARAMETER_COUNT], 0, 'a bare ping, the one the guard passes');
    assert.equal(openingPingWasResent(remote), true, 'the resend is on record for a caller to journal');

  });

  it('pings a remote that never answers twice and no more, so silence still ends in an error', async () => {

    const remote = fakeTransport([]);

    await assert.rejects(() => readFile(remote, '/sys/sysinfo'), /no reply to command 0x0 within 5000 ms/);
    assert.equal(remote.sent.length, 2, 'one ping and one resend');

  });

  it('sends no second ping on a transport the remote has answered on, so a later silence is reported', async () => {

    // A file of no bytes, so the read is a ping, an open and a close, each answered once.
    const remote = fakeTransport([
      reply(FILE_PING),
      reply(FILE_OPEN, { 5: 3, 7: 0, 8: 0, 9: 0, 10: 0 }),
      reply(FILE_CLOSE),
    ]);

    await readFile(remote, '/sys/sysinfo');
    assert.equal(openingPingWasResent(remote), false, 'a ping answered at the first try is not a resend');
    const before = remote.sent.length;

    await assert.rejects(() => readFile(remote, '/sys/sysinfo'), /no reply to command 0x0/);
    assert.equal(remote.sent.length - before, 1, 'the silent ping is sent once');

  });

  it('does not resend a ping the remote answered wrongly', async () => {

    const refused = reply(FILE_PING, { 2: REPLY_ERROR });
    const remote = fakeTransport([refused]);

    await assert.rejects(() => readFile(remote, '/sys/sysinfo'), /refused command 0x0/);
    assert.equal(remote.sent.length, 1);

  });
});

describe('the identity file is text, and the firmware states its field names', () => {
  it('parses a name and a value per line', () => {
    proves(64, ['harmony-300'], ['docs/test-notes/harmony-300.md#its-three-firmware-images-read-and-compared-with-the-350s']);
    proves(64, ['harmony-touch'], ['docs/test-notes/harmony-touch.md']);
    proves(64, ['harmony-350'], ['docs/test-notes/harmony-350.md#adopted-and-synced-through-its-record']);
    const text = ['arch 0x10', 'skin 0x68', 'link_type hid', 'link_packet_length 64', ''].join('\n');
    const fields = parseSysInfo(text);
    assert.equal(fields.get('arch'), '0x10');
    assert.equal(fields.get('link_packet_length'), '64');
    assert.equal(fields.size, 4);
  });

  it('is read off a remote through the main entry into every field it states, opening that file and no other', async () => {
    // What an application calls to name a file based remote it found: the identity file read whole and parsed. The
    // pretend Touch serves the text given, so every field is seen to arrive, not only the build a refusal reads.
    const text = 'arch 0x11\nskin 0x63\nusb_product_id 0xc12b\nfw_ver 4.15.330\n';
    const remote = new FakeTouchRemote({ sysinfo: text });
    const fields = await readSysInfo(guardFileProtocol(remote, 0xc12b));
    assert.deepEqual([...fields], [['arch', '0x11'], ['skin', '0x63'], ['usb_product_id', '0xc12b'], ['fw_ver', '4.15.330']]);
    assert.deepEqual(remote.opened, ['/sys/sysinfo R']);
  });

  it(
    'carries the file names and field names that are in the Harmony 350 firmware',
    skipUnless('h350_code'),
    () => {
      const image = load('h350_code');
      assert.ok(image !== undefined);
      const text = Buffer.from(image).toString('latin1');
      // Every path this module lists is a NUL terminated string in the image, and so is every
      // identity field name. That is what makes this table firmware derived rather than client
      // sourced, which is the distinction decision 2 turns on.
      const NUL = '\u0000';
      for (const path of [...ARCH16_FILES, ...ARCH16_DIRECTORIES]) {
        // With the terminator, so a name that is only a prefix of another cannot pass for it:
        // `/sys/flags0` sits beside `/sys/flags1`, and `/fw` beside `/fw/safemode`.
        assert.ok(text.includes(path + NUL), `${path} should be a string in the image`);
      }
      for (const field of SYSINFO_FIELDS) {
        // A field name is followed by a space and then its value, so the space is the
        // terminator here. The two shapes are deliberately not merged: they differ.
        assert.ok(text.includes(field + ' '), `${field} should be a field name in the image`);
      }
      // And the counts are exact, so a name added to this module without reading the image fails.
      assert.equal(ARCH16_FILES.length, 19);
      assert.equal(ARCH16_DIRECTORIES.length, 4);
      assert.equal(SYSINFO_FIELDS.length, 11);
    },
  );
});

describe('how far a read of a file is', () => {
  /**
   * A file of `length` bytes as a Harmony 300 or 350 stores its configuration: `end_addr` at offset 4 states where the
   * served bytes end, so the fake serves exactly `length`, as the remote serves its file four short of the container.
   */
  const stored = (length: number): Uint8Array => {
    const bytes = new Uint8Array(length + 4).fill(0x5a);
    new DataView(bytes.buffer).setUint32(4, 0x020000 + length, true);
    return bytes;
  };
  const remoteHolding = (usercfg: Uint8Array): FakeFileRemote => new FakeFileRemote({
    sysinfo: 'arch 0x10\nskin 0x68\nfw_ver 1.4.0\n',
    guid: new Uint8Array(64),
    usercfg,
  });
  const progressOf = async (remote: Transport, path = '/cfg/usercfg'): Promise<string[]> => {
    const told: string[] = [];
    await readFile(remote, path, { onProgress: (at) => told.push(`${at.done}/${at.total}`) });
    return told;
  };

  it('tells the bytes in hand of the size the open stated after each request that brought any', async () => {
    // A request asks for 32 packets of 62 bytes, 1984 bytes, so 4996 bytes arrive in three pieces, the last short.
    assert.deepEqual(await progressOf(remoteHolding(stored(4996))), ['1984/4996', '3968/4996', '4996/4996']);
    // A file that ends on a request's last packet: the request after it brings the terminator alone, and tells nothing.
    assert.deepEqual(await progressOf(remoteHolding(stored(3968))), ['1984/3968', '3968/3968']);
    // A file of no bytes is told nothing, since nothing arrives; the remote here holds an erased configuration.
    assert.deepEqual(await progressOf(remoteHolding(new Uint8Array(0))), []);
  });

  it('asks for as many packets a request as the caller names, and reads the same bytes in more or fewer pieces', async () => {
    // `FileReadOptions.packetsPerRequest`: an application that wants its progress told more often than every
    // 1984 bytes, or a slow link's requests kept short, names a smaller count. The file is the same whatever the
    // count; what moves is how many requests are sent, the count each one states, and how often progress is told.
    // 1000 bytes of a pattern, so that pieces joined out of order would show: 16 packets of 62 and one of 8.
    const file = stored(1000);
    for (let at = 8; at < 1000; at += 1) file[at] = (at * 7 + 3) & 0xff;

    const read = async (packetsPerRequest: number | undefined) => {
      const remote = remoteHolding(file);
      const told: string[] = [];
      const options = packetsPerRequest === undefined
        ? { onProgress: (at: { done: number; total: number }) => told.push(`${at.done}/${at.total}`) }
        : { packetsPerRequest, onProgress: (at: { done: number; total: number }) => told.push(`${at.done}/${at.total}`) };
      const bytes = await readFile(guardFileProtocol(remote), '/cfg/usercfg', options);
      // Byte 7 of a read request is the count of packets it asks for, after the handle at byte 5.
      const asked = remote.sent.filter((r) => r[0] === FILE_SERVICE && r[1] === FILE_READ).map((r) => r[7]);
      return { bytes, asked, told };
    };

    // Unnamed, a request asks for 32 packets, so the 17 the file takes arrive on one request.
    const plain = await read(undefined);
    assert.deepEqual(plain.asked, [32]);
    assert.deepEqual(plain.told, ['1000/1000']);
    assert.deepEqual([...plain.bytes], [...file.subarray(0, 1000)]);

    // Four packets a request: four full requests of 248 bytes and a fifth that brings the last 8 and the end.
    const four = await read(4);
    assert.deepEqual(four.asked, [4, 4, 4, 4, 4]);
    assert.deepEqual(four.told, ['248/1000', '496/1000', '744/1000', '992/1000', '1000/1000']);
    assert.deepEqual([...four.bytes], [...plain.bytes]);

    // One packet a request: a request a packet, 17 of them, and the size reached ends the read with no end packet.
    const one = await read(1);
    assert.deepEqual(one.asked, Array.from({ length: 17 }, () => 1));
    assert.equal(one.told.length, 17);
    assert.deepEqual([one.told[0], one.told[15], one.told[16]], ['62/1000', '992/1000', '1000/1000']);
    assert.deepEqual([...one.bytes], [...plain.bytes]);

    // More than the default, up to the 255 a byte can state: one request, stating the count named.
    for (const many of [64, 255]) {
      const wide = await read(many);
      assert.deepEqual(wide.asked, [many]);
      assert.deepEqual(wide.told, ['1000/1000']);
      assert.deepEqual([...wide.bytes], [...plain.bytes]);
    }
  });

  it('never tells more than the stated size, where the last packet is padded past it', async () => {
    // The padded packet of a Harmony Touch, section 201: five bytes stated, twelve claimed by the packet.
    const header = reply(FILE_READ);
    const packet = new Uint8Array(FILE_REPORT_BYTES);
    packet[1] = 12;
    packet.set([0x61, 0x72, 0x63, 0x68, 0x0a], 2);
    const terminator = new Uint8Array(FILE_REPORT_BYTES);
    terminator[0] = READ_TERMINATOR;
    const transport = fakeTransport([
      reply(FILE_PING),
      reply(FILE_OPEN, { 5: 3, 7: 0, 8: 0, 9: 0, 10: 5 }),
      header,
      packet,
      terminator,
      reply(FILE_CLOSE),
    ]);
    assert.deepEqual(await progressOf(transport, '/sys/sysinfo'), ['5/5']);
  });
});
