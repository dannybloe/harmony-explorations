/**
 * The read pipeline, against a fake remote serving a real config.
 *
 * The fake is not a stub that returns what the code wants: it holds an actual config out of the lab
 * corpus, mapped at the address the real remote would map it at, and answers `readFlash` out of
 * that. So the test exercises the arithmetic that matters, which is working out how much to read
 * before reading it, and it can assert the thing hardware cannot easily be asked: exactly which
 * addresses were requested.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  buildFromRecipe,
  decodePayload,
  matchRecord,
  parse,
  readRecipe,
  SDK_VERSION,
  type OurRecord,
} from '@freeharmony-sdk/config/node';
import { ourRecordExtent, TRAILER_CHECKSUM_OFFSET, trailerChecksum } from '@freeharmony-sdk/config/internal';
import { load, skipUnless } from '@freeharmony-sdk/lab';

import { PROFILES, profileFor, ReadError, readConfig, type ConfigReader, type RemoteProfile } from '../../src/index.ts';
import { DEFAULT_CHUNK_BYTES, HEADER_PROBE, MAX_WINDOW_RETRIES, parseHeader } from '../../src/read.ts';
import { proves } from '@freeharmony-sdk/testkit/proof';
import { modelForSkin } from '@freeharmony-sdk/base/models';
import { BENCH_MODELS } from '@freeharmony-sdk/base/requirements';

const ONE = 0xc121;
const H600 = 0xc122;
const H525 = 0xc111;

/** A remote whose config flash holds `config` at `profile.configBase`, and nothing else. */
function fakeRemote(config: Uint8Array, profile: RemoteProfile, versionBlock = new Uint8Array(12)) {
  const asked: Array<{ address: number; count: number }> = [];
  const reader: ConfigReader = {
    async getVersion() {
      return versionBlock;
    },
    async readFlash(address, count) {
      asked.push({ address, count });
      const at = address - profile.configBase;
      if (at < 0) throw new Error(`read below the config base: 0x${address.toString(16)}`);
      // Erased flash past the end of the container, which is what a real remote returns.
      const out = new Uint8Array(count).fill(0xff);
      out.set(config.subarray(at, Math.min(at + count, config.length)));
      return out;
    },
  };
  return { reader, asked, total: () => asked.reduce((sum, a) => sum + a.count, 0) };
}

function configOf(name: string): Uint8Array {
  return decodePayload(load(name) as Uint8Array).payload;
}

test('the known models have a config base and everything else is refused', () => {
  assert.equal(profileFor(ONE).configBase, 0x040000);
  assert.equal(profileFor(ONE).architecture, 12);
  assert.equal(profileFor(H600).configBase, 0x030000);
  assert.equal(profileFor(H600).architecture, 14);

  // A model nobody here owns is the expected case, not a fault, so the refusal says where to look: at the opener a
  // remote takes, and never at a file of this repository, which a person shown the sentence does not have.
  assert.throws(() => profileFor(0xc11f), (err: Error) => {
    assert.ok(err instanceof ReadError);
    assert.match(err.message, /listAttached says which opener/);
    assert.doesNotMatch(err.message, /\.md\b|docs\//);
    return true;
  });
});

test('the 525 reads at 0x820000 and its container counts from 0x020000', () => {
  proves(1, ['harmony-525'], ['docs/test-notes/harmony-525.md#the-first-session-8-august-2026']);
  // Two address spaces a megabyte apart, measured on the bench on 8 August 2026. This test used to
  // assert the opposite of every line of it: that the base was `0x020000`, that the entry was
  // `unverified`, and that no profile may ever carry `0x820000` because bit 23 was a flag. The
  // remote settled it in one command, being silent at `0x020000` and answering `AHCM` at
  // `0x820000`. `docs/findings.md` section 76.
  assert.equal(profileFor(H525).architecture, 9);
  assert.equal(profileFor(H525).configBase, 0x820000);
  assert.equal(profileFor(H525).containerBase, 0x020000);
  // Not the 4 MiB ceiling: the 525's flash is 512 KiB.
  assert.equal(profileFor(H525).configEnd, 0x880000);
  // **The three ceilings are three different numbers and this comment said two of them matched.**
  // The Harmony One's part really is 4 MiB, so `0x400000` is right there. The arch 14 part is
  // 2 MiB: the firmware refuses every flash address at or above `0x200000`, section 88, agreed by
  // the validator's bound, the `FLASH` capacity byte, the part number and the bench remote. This
  // entry carried `0x400000` until 29 August 2026, inherited from concordance's refuted 3904 KiB,
  // which made the plausibility check below about twice as loose as it should be on a Harmony 600.
  assert.equal(profileFor(ONE).configEnd, 0x400000);
  assert.equal(profileFor(H600).configEnd, 0x200000);
  assert.equal(profileFor(H600).configEnd - profileFor(H600).configBase, 1856 * 1024,
    'the region the arch 14 firmware permits, not concordance 3904 KiB');
  // No entry is unverified any more, because a remote of every model in the table has now been
  // connected here. The field stays, because the next architecture will need it.
  for (const profile of PROFILES) assert.equal(profile.unverified, undefined, profile.model);
  // The two bench architectures have one space, not two, and must not grow a second by accident.
  assert.equal(profileFor(ONE).containerBase, undefined);
  assert.equal(profileFor(H600).containerBase, undefined);
});

test('the profile of product id 0xC122 names every bench model that enumerates with it', () => {
  // The Harmony 600, 650, 665 and 700 share the product id, so the profile a read prints is the product id's and
  // names all four; which one is on the cable is the skin's answer, read off the release word or the version block.
  const label = profileFor(H600).model;
  const sharing = BENCH_MODELS
    .filter((model) => modelForSkin(model.skins[0])?.architecture === 14)
    .map((model) => model.name.replace('Harmony ', ''));
  assert.deepEqual(sharing, ['600', '650', '665', '700']);
  for (const number of sharing) assert.match(label, new RegExp(`\\b${number}\\b`), number);
});

const H885 = 0xc110;
const ARCH8_CONFIGS = [
  ['arch8_config_a', 444256],
  ['arch8_config_b', 470619],
  ['arch8_config_c', 490704],
  ['arch8_config_d', 492150],
  ['arch8_config_885', 529924],
  ['arch8_config_880', 393040],
] as const;

test('the 880 and 885 read at 0x020000 in one address space, below the staging region', () => {
  const profile = profileFor(H885);
  assert.equal(profile.architecture, 8);
  assert.equal(profile.configBase, 0x020000);
  // One space, unlike the 525: the container's pointers count from where the read starts.
  assert.equal(profile.containerBase, undefined);
  // The staging source, so a region read stops short of the device window at 0x1FE000.
  assert.equal(profile.configEnd, 0x1d0000);
  assert.ok(profile.configEnd <= 0x1fe000, 'never into the device window');
});

test('every arch 8 configuration in the lab gets its exact length from the 880 and 885 profile',
  skipUnless(...ARCH8_CONFIGS.map(([name]) => name)), () => {
    proves(1, ['harmony-885'], ['docs/test-notes/harmony-885.md#5-november-2026-each-units-configuration-and-region-and-unit-as-clock']);
    proves(58, ['harmony-885'], ['docs/test-notes/harmony-885.md#7-november-2026-unit-as-whole-flash-and-the-first-write-to-a-harmony-885']);
    // The independent check on the base: a wrong base turns `end_addr` into a wrong length, and the
    // file's own length is known without the header. Exact on all six, the 880's, the 885's and
    // four contributed ones.
    const profile = profileFor(H885);
    for (const [name, expected] of ARCH8_CONFIGS) {
      const config = configOf(name);
      const header = parseHeader(config.subarray(0, HEADER_PROBE), profile);
      assert.equal(header.family.magic, 'TPTP', name);
      assert.equal(header.length, expected, name);
      assert.equal(header.length, config.length, `${name}: and that is the whole file`);
    }
    // The negative: the same header against the 525's profile is refused, since 444256 bytes from
    // 0x820000 run past that part's end, so the check is not one any profile passes.
    const first = configOf(ARCH8_CONFIGS[0][0]);
    assert.throws(() => parseHeader(first.subarray(0, HEADER_PROBE), profileFor(H525)), ReadError);
  });

test('a container base is used for the length and never for the read address', () => {
  // The negative that makes the pair worth having. Reading the 525's length against `configBase`
  // is what produced minus 8337413, so this pins that `parseHeader` uses the other one, with a
  // hand built header rather than a sample so it needs no lab.
  const head = new Uint8Array(HEADER_PROBE);
  head.set([0x41, 0x48, 0x43, 0x4d], 0); // AHCM
  head.set([0xf7, 0xc7, 0x02, 0x00], 4); // end_addr 0x0002c7f7, the bench unit's own
  const header = parseHeader(head, profileFor(H525));
  assert.equal(header.length, 0x0002c7f7 - 0x020000 + 4);
  assert.equal(header.length, 51195, 'the config read off the bench 525');
});

test('end_addr in the header gives the exact length, on both architectures', skipUnless('one_config', 'h600_config'), () => {
  // The arithmetic this whole pipeline rests on: length = end_addr - configBase + 4. Asserted
  // against the two real configs, whose lengths are known independently from the files themselves.
  for (const [name, productId, expected] of [
    ['one_config', ONE, 1672832],
    ['h600_config', H600, 738149],
  ] as const) {
    const config = configOf(name);
    const profile = profileFor(productId);
    const header = parseHeader(config.subarray(0, HEADER_PROBE), profile);
    assert.equal(header.length, expected, name);
    assert.equal(header.length, config.length, `${name}: and that is the whole file`);
  }
});

test('the read is bounded by the config, not by the config region', skipUnless('one_config'), async () => {
  proves(58, ['harmony-one'], ['docs/test-notes/harmony-one.md#every-bench-remote-checked-against-its-own-backups']);
  proves(58, ['harmony-650'], ['docs/test-notes/harmony-650.md#memory-as-read']);
  proves(58, ['harmony-665'], ['docs/test-notes/harmony-665.md#the-first-session-25-november-2026']);
  const config = configOf('one_config');
  const profile = profileFor(ONE);
  const { reader, asked, total } = fakeRemote(config, profile);

  const read = await readConfig(reader, profile);

  assert.deepEqual([...read.bytes], [...config], 'the bytes are the config, exactly');
  assert.equal(total(), config.length, 'and not one byte more was requested');

  // The region is 3840 KiB. Reading it whole would be more than twice the work, which at the
  // measured 30 KB/s is minutes rather than seconds.
  const region = profile.configEnd - profile.configBase;
  assert.ok(total() < region / 2, `read ${total()} of a ${region} byte region`);

  assert.equal(asked[0]?.address, profile.configBase);
  assert.equal(asked[0]?.count, HEADER_PROBE, 'the header probe comes first');
  assert.ok(asked.slice(1).every((a) => a.count <= DEFAULT_CHUNK_BYTES));
});

test('progress runs from the header probe to the whole length, and never past it', skipUnless('h600_config'), async () => {
  const config = configOf('h600_config');
  const profile = profileFor(H600);
  const { reader } = fakeRemote(config, profile);

  const seen: number[] = [];
  const read = await readConfig(reader, profile, {
    chunkBytes: 4096,
    onProgress: ({ done, total }) => {
      assert.equal(total, config.length);
      assert.ok(done <= total, 'progress overshot the total');
      seen.push(done);
    },
  });

  assert.equal(seen[0], HEADER_PROBE);
  assert.equal(seen.at(-1), config.length);
  assert.deepEqual(seen, [...seen].sort((a, b) => a - b), 'progress went backwards');
  assert.equal(read.bytes.length, config.length);
});

test('a base address with no container behind it is refused, not read', async () => {
  const profile = profileFor(ONE);
  const { reader, total } = fakeRemote(new Uint8Array(64), profile);
  await assert.rejects(readConfig(reader, profile), (err: Error) => {
    assert.ok(err instanceof ReadError);
    assert.match(err.message, /no container magic/);
    return true;
  });
  assert.equal(total(), HEADER_PROBE, 'it stopped after the probe rather than reading a region of nothing');
});

test('a config whose end marker is missing is not filed', skipUnless('h600_config'), async () => {
  proves(1, ['harmony-600'], ['docs/test-notes/harmony-600.md#the-bench-600s-memory-as-read']);
  const config = Uint8Array.from(configOf('h600_config'));
  const profile = profileFor(H600);
  // Damage the marker the header promises is there. Everything else about the read still works,
  // which is the point: this is the check that catches a read that drifted rather than one that
  // failed loudly.
  config[config.length - 2] = 0x00;

  const { reader } = fakeRemote(config, profile);
  await assert.rejects(readConfig(reader, profile), (err: Error) => {
    assert.ok(err instanceof ReadError);
    assert.match(err.message, /PTYY at end_addr/);
    assert.match(err.message, /has not been filed/);
    return true;
  });
});

test('a config whose trailer checksum does not recompute is not filed', skipUnless('h600_config'), async () => {
  proves(1, ['harmony-650'], ['docs/test-notes/harmony-650.md#memory-as-read']);
  proves(1, ['harmony-665'], ['docs/test-notes/harmony-665.md#the-first-session-25-november-2026']);
  const config = Uint8Array.from(configOf('h600_config'));
  const profile = profileFor(H600);
  // Two transposed words would be invisible, so damage one word instead. The point of this check is
  // the Harmony 890 case, section 122: a transfer duplicated whole 54 byte chunks and every other
  // check the read makes passed. That damage cannot be staged here, because a duplicate moves the
  // end marker and the check above would fire first, so this stages the narrower case.
  config[128] = config[128]! ^ 0x40;

  const { reader } = fakeRemote(config, profile);
  await assert.rejects(readConfig(reader, profile), (err: Error) => {
    assert.ok(err instanceof ReadError);
    assert.match(err.message, /trailer checksum 0x[0-9a-f]{4} does not recompute/);
    assert.match(err.message, /has not been filed/);
    return true;
  });
});

test('an undamaged read passes both closures', skipUnless('one_config', 'h600_config'), async () => {
  proves(1, ['harmony-one'], ['docs/test-notes/harmony-one.md#every-bench-remote-checked-against-its-own-backups']);
  // The negative of the two tests above: a check that cannot pass is as useless as one that cannot
  // fail, and this one runs on every read of a real config on both bench architectures.
  for (const [sample, product] of [['one_config', ONE], ['h600_config', H600]] as const) {
    const profile = profileFor(product);
    const { reader } = fakeRemote(configOf(sample), profile);
    const read = await readConfig(reader, profile);
    assert.equal(read.bytes.length, configOf(sample).length);
  }
});

test('an implausible end_addr is refused before any bulk read happens', () => {
  const profile = profileFor(ONE);
  const head = new Uint8Array(HEADER_PROBE);
  head.set([0x47, 0x53, 0x50, 0x4d]); // GSPM
  // end_addr below the base, which would give a negative length.
  head.set([0x00, 0x00, 0x01, 0x00], 4);
  assert.throws(() => parseHeader(head, profile), /implausible length/);
});

test('the first command is sent twice when it is met with silence, and only then', skipUnless('h600_config'), async () => {
  const config = configOf('h600_config');
  const profile = profileFor(H600);
  const base = fakeRemote(config, profile);

  // Both shapes the command layer uses for "no reply", since the two layers word it differently.
  for (const message of ['no reply to command 0x10 within 3 polls of 2000 ms', 'flash read returned 0 of 256 bytes']) {
    let attempts = 0;
    const reader: ConfigReader = {
      ...base.reader,
      async getVersion() {
        attempts += 1;
        if (attempts === 1) throw new Error(message);
        return new Uint8Array(12);
      },
    };
    const read = await readConfig(reader, profile);
    assert.equal(attempts, 2, message);
    assert.equal(read.bytes.length, config.length, 'and the read then completes normally');
  }
});

test('a first command that fails for any other reason is not retried', async () => {
  const profile = profileFor(H600);
  let attempts = 0;
  const reader: ConfigReader = {
    async getVersion() {
      attempts += 1;
      throw new Error('a version block is 12 bytes, got 7');
    },
    async readFlash() {
      throw new Error('should never get here');
    },
  };
  await assert.rejects(readConfig(reader, profile), /got 7/);
  assert.equal(attempts, 1, 'a wrong answer is not a missing one');
});

test('silence twice in a row is reported rather than retried forever', async () => {
  const profile = profileFor(H600);
  let attempts = 0;
  const reader: ConfigReader = {
    async getVersion() {
      attempts += 1;
      throw new Error('no reply to command 0x10 within 3 polls of 2000 ms');
    },
    async readFlash() {
      throw new Error('should never get here');
    },
  };
  await assert.rejects(readConfig(reader, profile), /no reply to command/);
  assert.equal(attempts, 2, 'one retry, not a loop');
});

test('what came off the fake remote parses as the same container as the file', skipUnless('one_config'), async () => {
  const config = configOf('one_config');
  const profile = profileFor(ONE);
  const { reader } = fakeRemote(config, profile);
  const read = await readConfig(reader, profile);

  const fromRead = parse(read.bytes);
  const fromFile = parse(config);
  assert.equal(fromRead.flashBase, profile.configBase, 'the recovered base agrees with where we read');
  assert.equal(fromRead.endAddr, fromFile.endAddr);
  assert.deepEqual(
    fromRead.sections.map((s) => s.address),
    fromFile.sections.map((s) => s.address),
  );
});

/**
 * A remote whose flash reads are fine except that the window starting at `failAt` refuses the first
 * `failures` times it is asked for. Which is what a lost chunk looks like from up here: the sequence
 * check in `readFlash` throws, the same request afterwards is answered normally, and nothing about
 * the remote's contents has changed. Section 223.
 */
function flakyRemote(config: Uint8Array, profile: RemoteProfile, failAt: number, failures: number) {
  const good = fakeRemote(config, profile);
  // Its own list rather than the good remote's, because an attempt that throws never reaches that
  // one and the point of counting is to see the attempts that failed.
  const asked: Array<{ address: number; count: number }> = [];
  let left = failures;
  const reader: ConfigReader = {
    getVersion: () => good.reader.getVersion(),
    async readFlash(address, count) {
      asked.push({ address, count });
      if (address === failAt && left > 0) {
        left -= 1;
        throw new Error('flash chunk out of sequence: expected 0xbf, got 0x14 after 13764 bytes');
      }
      return good.reader.readFlash(address, count);
    },
  };
  return { reader, asked };
}

test('a window that fails once is asked for again, and the read is whole', skipUnless('one_config'),
  async () => {
    const config = configOf('one_config');
    const profile = profileFor(ONE);
    const failAt = profile.configBase + HEADER_PROBE;
    const flaky = flakyRemote(config, profile, failAt, 1);
    const retries: number[] = [];
    const read = await readConfig(flaky.reader, profile, {
      onRetry: ({ attempt }) => retries.push(attempt),
    });
    // The bytes are the bytes: a retried window is not a degraded one, since every window is checked
    // by the sequence and the whole file by the end marker and the trailer checksum.
    assert.deepEqual(read.bytes, config.subarray(0, read.bytes.length));
    assert.equal(read.retries, 1, 'and the read says it needed one, rather than hiding it');
    assert.deepEqual(retries, [1], 'the caller was told at the moment it happened');
    assert.equal(flaky.asked.filter((a) => a.address === failAt).length, 2, 'asked twice, no more');
  });

test('a window that never answers fails the read rather than being retried forever',
  skipUnless('one_config'), async () => {
    const config = configOf('one_config');
    const profile = profileFor(ONE);
    const failAt = profile.configBase + HEADER_PROBE;
    // One more failure than the budget allows, so the last attempt is the one that gives up.
    const flaky = flakyRemote(config, profile, failAt, MAX_WINDOW_RETRIES + 1);
    await assert.rejects(
      () => readConfig(flaky.reader, profile, {}),
      /out of sequence/,
      'and the error is the transport failure, not a wrapper that loses what went wrong');
    assert.equal(flaky.asked.filter((a) => a.address === failAt).length, MAX_WINDOW_RETRIES + 1,
      'the budget is attempts in total, not retries after an unlimited first go');
  });

/**
 * **Our record, read off the remote with the configuration**, decision 52: a build of ours read back gives the record
 * of the document it was built from, which that document matches, a configuration without one gives none, a record of
 * a version this build does not read is answered as one, and a record marked as ours that does not read is said beside
 * a read that is otherwise good, never read as none. The fake serves each model's build as the one build gives it, at
 * the address the remote maps it at, so the read finds the record by the same route it would on the cable: the Harmony
 * One by its own product id, the 600, 650, 665 and 700 by the one they share.
 */
test('a configuration of ours read off a remote gives the record of the document it was built from', async () => {
  proves(3, ['harmony-one', 'harmony-600', 'harmony-650', 'harmony-665', 'harmony-700']);
  // The read here is the one an adoption makes of a 700 on the cable, whole and checked, twice.
  proves(1, ['harmony-700'], ['docs/test-notes/harmony-700.md#adopted-and-written-through-its-record']);
  const models = [
    ['Harmony One', 54, ONE],
    ['Harmony 600', 71, H600],
    ['Harmony 650', 72, H600],
    ['Harmony 665', 75, H600],
    ['Harmony 700', 66, H600],
  ] as const;
  for (const [name, skin, product] of models) {
    const json = { model: { name, skin }, devices: [], activities: [] };
    const profile = profileFor(product);
    const built = buildFromRecipe(json, { builtAt: '2026-11-18T12:00:00' });
    assert.equal(built.kind, 'configuration');
    const bytes = (built as { bytes: Uint8Array }).bytes;
    const read = await readConfig(fakeRemote(bytes, profile).reader, profile);
    assert.equal(read.record?.kind, 'record', name);
    assert.equal(matchRecord(read.record as OurRecord, readRecipe(json)), 'same-document', name);
    assert.equal(read.recordUnreadable, undefined, name);
  }

  // The control: the same build with the record left out reads as carrying none.
  const json = { model: { name: 'Harmony 600', skin: 71 }, devices: [], activities: [] };
  const profile = profileFor(H600);
  const plain = buildFromRecipe(json, { builtAt: '2026-11-18T12:00:00', record: false }) as { bytes: Uint8Array };
  const none = await readConfig(fakeRemote(plain.bytes, profile).reader, profile);
  assert.equal(none.record, undefined);
  assert.equal(none.recordUnreadable, undefined);

  // The trailer summed again over a changed configuration, so the read itself is good.
  const summed = (bytes: Uint8Array): Uint8Array => {
    const sum = trailerChecksum(bytes);
    bytes[bytes.length - TRAILER_CHECKSUM_OFFSET] = sum & 0xff;
    bytes[bytes.length - TRAILER_CHECKSUM_OFFSET + 1] = sum >> 8;
    return bytes;
  };

  // A record whose text no longer matches its CRC-32: the read goes through and says why the record does not read.
  const damaged = (buildFromRecipe(json, { builtAt: '2026-11-18T12:00:00' }) as { bytes: Uint8Array }).bytes.slice();
  const c = parse(damaged);
  const at = c.blobOffset + ourRecordExtent(c)!.start;
  // A letter of the text, which follows the mark, the version, the length, the FHSDK's version and the text's length.
  damaged[at + 8 + 1 + 3 + 1 + SDK_VERSION.length + 2 + 4]! ^= 0x01;
  const unreadable = await readConfig(fakeRemote(summed(damaged), profile).reader, profile);
  assert.equal(unreadable.record, undefined);
  assert.match(unreadable.recordUnreadable ?? '', /does not match its CRC-32/);

  // A record of another version, its version byte made 1 as an earlier build's: the read answers it as one, not damaged.
  const earlier = (buildFromRecipe(json, { builtAt: '2026-11-18T12:00:00' }) as { bytes: Uint8Array }).bytes.slice();
  earlier[at + 8] = 1;
  const other = await readConfig(fakeRemote(summed(earlier), profile).reader, profile);
  assert.deepEqual(other.record, { kind: 'another-version', version: 1, size: ourRecordExtent(c)!.length });
  assert.equal(other.recordUnreadable, undefined);
});
