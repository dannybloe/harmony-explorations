/**
 * The codec's ZIP archive, `src/support/zip.ts`, read and written, held against Python's own `zipfile` both ways:
 * an archive written here is opened by it member for member, and a deflated archive it writes is read here. Our
 * reader reading our writer would agree with itself whatever either got wrong, so the other end of each check is a
 * ZIP implementation this project did not write. Logitech's packages, read through the same reader by
 * `container/firmwarepackage.test.ts`, are the third.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { readZip, writeZip, ZipError } from '../../src/support/zip.ts';

/** Run Python with a script and return what it prints. */
function python(script: string, ...args: string[]): string {
  return execFileSync('python3', ['-I', '-c', script, ...args], { encoding: 'utf8' });
}

const members = [
  { name: 'harmony-600-0.2-8cf8422a.bin', bytes: Uint8Array.from({ length: 7000 }, (_, i) => (i * 37) & 0xff) },
  { name: 'harmony-600-0.2-8cf8422a.json', bytes: new TextEncoder().encode('{"version": "0.2"}\n') },
];

describe('a ZIP archive', () => {

  it('written here is opened by Python member for member, names, sizes and bytes', () => {

    const folder = mkdtempSync(join(tmpdir(), 'zip-'));

    try {
      const path = join(folder, 'a.zip');
      writeFileSync(path, writeZip(members));

      const listed = python(
        'import sys, zipfile, hashlib\n'
        + 'z = zipfile.ZipFile(sys.argv[1])\n'
        + 'assert z.testzip() is None\n'
        + 'for i in z.infolist(): print(i.filename, i.file_size, i.compress_type, hashlib.sha256(z.read(i)).hexdigest())\n',
        path,
      );

      // Python's line per member: its name, its size, method 0 for stored, and the SHA-256 of what it read.
      const expected = members.map((member) => {
        const digest = createHash('sha256').update(member.bytes).digest('hex');
        return `${member.name} ${member.bytes.length} 0 ${digest}`;
      });

      assert.deepEqual(listed.trim().split('\n'), expected);
    } finally {
      rmSync(folder, { recursive: true });
    }

  });

  it('written by Python with deflate is read here, byte for byte', () => {

    const folder = mkdtempSync(join(tmpdir(), 'zip-'));

    try {
      const path = join(folder, 'b.zip');
      const source = join(folder, 'member.bin');
      writeFileSync(source, members[0]!.bytes);

      python(
        'import sys, zipfile\n'
        + 'with zipfile.ZipFile(sys.argv[1], "w", zipfile.ZIP_DEFLATED) as z:\n'
        + '  z.write(sys.argv[2], "member.bin")\n'
        + '  z.writestr("note.txt", "hello")\n',
        path,
        source,
      );

      const read = readZip(new Uint8Array(readFileSync(path)));
      assert.deepEqual(read.map((member) => member.name), ['member.bin', 'note.txt']);
      assert.deepEqual(read[0]!.bytes, members[0]!.bytes);
      assert.equal(new TextDecoder().decode(read[1]!.bytes), 'hello');
    } finally {
      rmSync(folder, { recursive: true });
    }

  });

  it('read back here gives the members it was written with', () => {
    const read = readZip(writeZip(members));
    assert.deepEqual(read, members.map((member) => ({ name: member.name, bytes: member.bytes })));
  });

  it('is the same bytes every time it is written from the same members', () => {
    assert.deepEqual(writeZip(members), writeZip(members));
  });

  it('leaves a member it is told to skip unread', () => {
    const read = readZip(writeZip(members), { skip: (name) => name.endsWith('.json') });
    assert.equal(read[1]!.bytes.length, 0);
    assert.deepEqual(read[0]!.bytes, members[0]!.bytes);
  });

  it('is refused when a member is not the bytes its CRC-32 states', () => {

    const archive = writeZip(members);
    // The first member's bytes start 30 bytes and its name into the archive.
    archive[30 + members[0]!.name.length + 5]! ^= 0xff;

    assert.throws(() => readZip(archive), (err: unknown) => err instanceof ZipError && /CRC-32/.test(err.message));

  });

  it('is refused when it is not an archive at all', () => {
    assert.throws(() => readZip(new Uint8Array(64)), ZipError);
  });

  it('is not written with a name twice or an empty name', () => {
    assert.throws(() => writeZip([members[0]!, members[0]!]), ZipError);
    assert.throws(() => writeZip([{ name: '', bytes: new Uint8Array(1) }]), ZipError);
  });

});
