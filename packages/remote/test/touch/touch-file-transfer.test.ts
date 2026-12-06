/**
 * `runTouchFileTransferStep`, one step of a staged try of a Harmony Touch's file transfer, against the pretend Touch
 * with its test switch and its resources folder.
 *
 * **What this holds.**
 *
 * 1. **Refused before anything is opened**: every step but `state` with no flag, with the two request flags and not
 *    the transfer flag, and with the recovery flag beside all three; a label outside the library's list for every
 *    step; `file` with no name and with a name the rail refuses.
 * 2. **`state` reads and sends nothing that acts**, with no flag, and the pretend remote is never opened for writing.
 * 3. **`on` and `off`** write `1` and `0`, read the switch back and fail unless it says what was written. `off` is
 *    possible whenever `on` is, from the same flags, and after a failed file step.
 * 4. **`index` and `file` refuse while the switch reads 0**, before any request is sent, and with it on measure the
 *    answer: the status, the raw bytes, the text of `result`, that text as bytes where every character allows it, and
 *    the signature and stated size of a PNG or a JPEG; a file the remote does not hold, an empty one and a text
 *    holding characters above 255 each answer as measured, not as a picture.
 * 5. **The transport is closed after every step**, whether it returned or failed.
 * 6. **The picture reading**, `lookAtPicture`, on its own: PNG and JPEG signatures and sizes, and what is neither.
 *
 * **Width.** The pretend Touch models the firmware reading of the switch and the get, `touch-file-transfer` in
 * `packages/usb/test`; **how a picture's bytes come back is not read**, so nothing here claims that a picture
 * survives the answer. Serials and files here are made up.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { lookAtPicture } from '../../src/touchfiletransfer.ts';
import type { FileTransferRunResult, FileTransferScenario } from './touch-file-transfer-run.ts';

const REQUEST = { HARMONY_ENABLE_WRITES: '1', HARMONY_TOUCH_REQUESTS: '1' };
const ALL_THREE = { ...REQUEST, HARMONY_TOUCH_FILE_TRANSFER: '1' };

function run(flags: Record<string, string>, scenario: FileTransferScenario): FileTransferRunResult {
  const script = fileURLToPath(new URL('./touch-file-transfer-run.ts', import.meta.url));
  const out = execFileSync(process.execPath, [script], {
    input: JSON.stringify(scenario),
    env: {
      ...process.env,
      HARMONY_ENABLE_WRITES: '',
      HARMONY_TOUCH_REQUESTS: '',
      HARMONY_TOUCH_RECOVERY: '',
      HARMONY_TOUCH_FILE_TRANSFER: '',
      ...flags,
    },
    encoding: 'utf8',
    maxBuffer: 1 << 24,
  });
  return JSON.parse(out) as FileTransferRunResult;
}

/** A PNG's first 24 bytes with the stated size, and a tail, one character per byte as the pretend remote holds files. */
function png(width: number, height: number): string {
  const head = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52];
  const size = [width >>> 24, width >>> 16, width >>> 8, width, height >>> 24, height >>> 16, height >>> 8, height].map((b) => b & 0xff);
  return Buffer.from([...head, ...size, 8, 6, 0, 0, 0, 1, 2, 3, 4]).toString('latin1');
}

/** A JPEG's start of image, one comment segment and a start of frame stating the size. */
function jpeg(width: number, height: number): string {
  const bytes = [
    0xff, 0xd8, 0xff, 0xfe, 0x00, 0x04, 0x41, 0x42,
    0xff, 0xc0, 0x00, 0x0b, 0x08, height >> 8, height & 0xff, width >> 8, width & 0xff, 0x01, 0x01, 0x11, 0x00,
  ];
  return Buffer.from(bytes).toString('latin1');
}

const FILES = {
  'index.json': '{"a_small.png":"{}"}',
  'a_small.png': png(54, 30),
  'b.jpg': jpeg(300, 200),
  'note.txt': 'plain text, no picture',
  'empty.png': '',
  'wide.png': `${png(1, 1)}•`,
};

describe('refused before anything is opened', () => {
  it('every step but state in the shipped state, with the request flags alone and with the recovery flag beside all three', () => {
    for (const flags of [{}, { HARMONY_ENABLE_WRITES: '1' }, REQUEST, { ...ALL_THREE, HARMONY_TOUCH_RECOVERY: '1' }]) {
      for (const step of ['on', 'off', 'index', 'file'] as const) {
        const result = run(flags, { steps: [{ step, file: 'a_small.png' }], resources: FILES, switchOn: true });
        const outcome = result.outcomes[0]!;
        assert.ok(outcome.error !== undefined, `${step} ${JSON.stringify(flags)}`);
        assert.equal(outcome.opened, 0, `${step} ${JSON.stringify(flags)}`);
        assert.deepEqual(result.openedPaths, []);
        assert.equal(result.switchOn, true);
      }
    }
    // The words: the request flags name themselves, and the transfer flag names itself with the two set.
    const none = run({}, { steps: [{ step: 'on' }] }).outcomes[0]!;
    assert.match(none.error!.message, /HARMONY_ENABLE_WRITES=1 and HARMONY_TOUCH_REQUESTS=1/);
    const two = run(REQUEST, { steps: [{ step: 'off' }] }).outcomes[0]!;
    assert.match(two.error!.message, /HARMONY_TOUCH_FILE_TRANSFER=1/);
  });

  it('a label outside the library\'s list, for every step, and a file with no name or a name the rail refuses', () => {
    for (const step of ['state', 'on', 'off', 'index', 'file'] as const) {
      const outcome = run(ALL_THREE, { steps: [{ step, file: 'a_small.png' }], label: 'another' }).outcomes[0]!;
      assert.match(outcome.error!.message, /another/, step);
      assert.equal(outcome.opened, 0, step);
    }
    const none = run(ALL_THREE, { steps: [{ step: 'file' }], switchOn: true }).outcomes[0]!;
    assert.match(none.error!.message, /needs a file name/);
    assert.equal(none.opened, 0);
    for (const file of ['../x', '/etc/passwd', 'a/b.png', '.', '', 'a..png']) {
      const refused = run(ALL_THREE, { steps: [{ step: 'file', file }], switchOn: true }).outcomes[0]!;
      assert.equal(refused.error?.rail, true, JSON.stringify(file));
      assert.equal(refused.opened, 0, JSON.stringify(file));
    }
  });
});

describe('state', () => {
  it('reads the switch with no flag, off and on, and never opens it for writing', () => {
    const off = run({}, { steps: [{ step: 'state' }] });
    assert.equal(off.outcomes[0]!.result!.switch, '0');
    const on = run({}, { steps: [{ step: 'state' }], switchOn: true });
    assert.equal(on.outcomes[0]!.result!.switch, '1');
    for (const result of [off, on]) {
      assert.ok(result.openedPaths.includes('/tde/enable R'));
      assert.ok(!result.openedPaths.some((p) => p.endsWith(' W')));
      assert.deepEqual(result.switchWrites, []);
      assert.equal(result.outcomes[0]!.closed, 1);
    }
  });
});

describe('on and off', () => {
  it('write 1 and 0 and read the switch back, each from the same three flags', () => {
    const result = run(ALL_THREE, { steps: [{ step: 'on' }, { step: 'off' }] });
    assert.equal(result.outcomes[0]!.result!.switch, '1');
    assert.equal(result.outcomes[1]!.result!.switch, '0');
    assert.deepEqual(result.switchWrites, ['1', '0']);
    assert.equal(result.switchOn, false);
    assert.deepEqual(result.outcomes.map((o) => [o.opened, o.closed]), [[1, 1], [2, 2]]);
  });

  it('fail loudly when the switch reads something else after the write, and say what to do after off', () => {
    const stuckOn = run(ALL_THREE, { steps: [{ step: 'off' }], switchOn: true, switchIgnoresWrites: true });
    assert.equal(stuckOn.outcomes[0]!.error?.name, 'TouchFileTransferFailure');
    assert.match(stuckOn.outcomes[0]!.error!.message, /may still be in test mode.*run the step off again/);
    assert.equal(stuckOn.outcomes[0]!.closed, 1);
    const stuckOff = run(ALL_THREE, { steps: [{ step: 'on' }], switchIgnoresWrites: true });
    assert.equal(stuckOff.outcomes[0]!.error?.name, 'TouchFileTransferFailure');
    assert.match(stuckOff.outcomes[0]!.error!.message, /the remote is as it was/);
  });

  it('off with the switch already off writes 0 and reads 0', () => {
    const result = run(ALL_THREE, { steps: [{ step: 'off' }] });
    assert.equal(result.outcomes[0]!.result!.switch, '0');
    assert.deepEqual(result.switchWrites, ['0']);
  });
});

describe('index and file', () => {
  it('refuse while the switch reads 0, before any request is sent, and ask for the step on', () => {
    for (const step of ['index', 'file'] as const) {
      const result = run(ALL_THREE, { steps: [{ step, file: 'a_small.png' }], resources: FILES });
      const outcome = result.outcomes[0]!;
      assert.equal(outcome.error?.name, 'TouchFileTransferRefusal', step);
      assert.match(outcome.error!.message, /run the step on first/, step);
      assert.deepEqual(result.lines, [], step);
      assert.equal(outcome.closed, 1, step);
    }
  });

  it('measure the index as text: the status, the lengths, and what was kept', () => {
    const result = run(ALL_THREE, { steps: [{ step: 'on' }, { step: 'index' }], resources: FILES });
    const file = result.outcomes[1]!.result!.file!;
    assert.equal(file.file, 'index.json');
    assert.equal(file.status, '200');
    assert.ok(file.parsed);
    assert.equal(file.decodedLength, FILES['index.json'].length);
    assert.equal(file.look?.kind, 'neither');
    assert.deepEqual(result.outcomes[1]!.kept, [`index:${file.rawLength}`]);
    assert.equal(result.lines.length, 1);
    assert.match(result.lines[0]!, /&path=resources&file=index\.json$/);
  });

  it('measure a PNG and a JPEG by their signatures and stated sizes, and keep the raw answer', () => {
    const steps = [{ step: 'on' as const }, { step: 'file' as const, file: 'a_small.png' }, { step: 'file' as const, file: 'b.jpg' }];
    const result = run(ALL_THREE, { steps, resources: FILES });
    const pictureFile = result.outcomes[1]!.result!.file!;
    assert.deepEqual(pictureFile.look, { kind: 'png', width: 54, height: 30 });
    assert.equal(pictureFile.decodedBytesHex, Buffer.from(FILES['a_small.png'], 'latin1').toString('hex'));
    assert.equal(pictureFile.decodedLength, FILES['a_small.png'].length);
    assert.equal(pictureFile.rawText.startsWith('Response,'), true);
    assert.deepEqual(result.outcomes[1]!.kept, [`file:${pictureFile.rawLength}`]);
    const photo = result.outcomes[2]!.result!.file!;
    assert.deepEqual(photo.look, { kind: 'jpeg', width: 300, height: 200 });
  });

  it('measure a text that is not a picture, a text above 255, a file not held and an empty one, each as it came', () => {
    const steps = [
      { step: 'on' as const },
      { step: 'file' as const, file: 'note.txt' },
      { step: 'file' as const, file: 'wide.png' },
      { step: 'file' as const, file: 'absent.png' },
      { step: 'file' as const, file: 'empty.png' },
    ];
    const result = run(ALL_THREE, { steps, resources: FILES });
    const [, note, wide, absent, empty] = result.outcomes.map((o) => o.result!.file);
    assert.equal(note!.look?.kind, 'neither');
    assert.equal(note!.status, '200');
    // One character above 255: the text is kept, and is not read as bytes.
    assert.equal(wide!.decodedLength, png(1, 1).length + 1);
    assert.equal(wide!.decodedBytesHex, undefined);
    assert.equal(wide!.look, undefined);
    assert.equal(absent!.status, '500');
    assert.equal(absent!.decodedLength, undefined);
    assert.equal(empty!.status, '598');
  });

  it('can be followed by off after a failed file step, and leave the switch off with the transport closed each time', () => {
    const steps = [
      { step: 'on' as const },
      { step: 'file' as const, file: 'absent.png' },
      { step: 'file' as const, file: '../x' },
      { step: 'off' as const },
    ];
    const result = run(ALL_THREE, { steps, resources: FILES });
    assert.equal(result.outcomes[1]!.result!.file!.status, '500');
    assert.equal(result.outcomes[2]!.error?.rail, true, 'a RailError, by its class');
    assert.equal(result.outcomes[3]!.result!.switch, '0');
    assert.equal(result.switchOn, false);
    assert.deepEqual(result.switchWrites, ['1', '0']);
    // The refused name opened nothing, so three of the four steps opened the transport, and each that did closed it.
    const last = result.outcomes.at(-1)!;
    assert.equal(last.opened, 3);
    assert.equal(last.closed, 3);
    // Only the one get went to the remote.
    assert.equal(result.lines.length, 1);
  });
});

describe('lookAtPicture', () => {
  const bytes = (text: string): Uint8Array => Buffer.from(text, 'latin1');

  it('reads a PNG\'s size and a JPEG\'s, and says neither for anything else', () => {
    assert.deepEqual(lookAtPicture(bytes(png(54, 30))), { kind: 'png', width: 54, height: 30 });
    assert.deepEqual(lookAtPicture(bytes(png(65536, 70000))), { kind: 'png', width: 65536, height: 70000 });
    assert.deepEqual(lookAtPicture(bytes(jpeg(300, 200))), { kind: 'jpeg', width: 300, height: 200 });
    assert.deepEqual(lookAtPicture(bytes('{"a":1}')), { kind: 'neither' });
    assert.deepEqual(lookAtPicture(new Uint8Array(0)), { kind: 'neither' });
  });

  it('states no size where the bytes stop before it', () => {
    assert.deepEqual(lookAtPicture(bytes(png(54, 30)).subarray(0, 12)), { kind: 'png' });
    assert.deepEqual(lookAtPicture(Uint8Array.of(0xff, 0xd8, 0xff)), { kind: 'jpeg' });
    // Seven of the eight signature bytes is not a PNG.
    assert.equal(lookAtPicture(bytes(png(54, 30)).subarray(0, 7)).kind, 'neither');
    // The signature with its last byte changed is not one either.
    const wrong = Uint8Array.from(bytes(png(54, 30)));
    wrong[7] = 0x0b;
    assert.equal(lookAtPicture(wrong).kind, 'neither');
  });
});
