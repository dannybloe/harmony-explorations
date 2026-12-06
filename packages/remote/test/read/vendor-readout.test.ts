/**
 * Our config reader against Logitech's, on the same remote, byte for byte.
 *
 * Every other test of `read.ts` checks it against itself or against a file this project produced, so
 * a reader that read one byte too few everywhere would agree with its own fixtures perfectly. This
 * file is the one place that is not true. The bytes on one side came off the spare Harmony One
 * through **Logitech's own client**, whose flash read, packet encoder and chunking have nothing to do
 * with ours, and the bytes on the other side came off the same unit through `readConfig`.
 *
 * **How each side is reached.** The vendor's region is served to `readConfig` by a stand in reader, as a
 * Harmony One would serve it from `0x040000`, so the reader under test is the one that decides how much of the
 * region is a configuration: it reads the header, takes the length the header states, reads that far and
 * checks the end marker and the trailer checksum. The literals stay as the second end, 1232237 bytes and the
 * counts of what lies past them. The embedded configuration goes through the codec's `parse`, which states
 * where the container sits and how long it is.
 *
 * Nothing here touches hardware. Both sides are files, and it skips without a lab.
 *
 * Section 215. The instrument that produced the vendor side is section 214.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parse } from '@freeharmony-sdk/config/node';
import { TRAILER_CHECKSUM_OFFSET, trailerChecksum } from '@freeharmony-sdk/config/internal';
import * as lab from '@freeharmony-sdk/lab';

import { profileFor, readConfig, type ConfigReader } from '../../src/read.ts';

const VENDOR = 'vendor_region_user_config';
const VENDOR_EMBEDDED = 'vendor_region_embedded_config';
const OURS = 'one_spare_before_sync';

/** The Harmony One's product id, whose profile reads a configuration from `0x040000`. */
const ONE = 0xc121;

/** Where our own reader stopped, which is the length the container declares. */
const OUR_LENGTH = 1232237;

/** The whole region, as the client's own table sizes it: `0x3C0000`. */
const REGION_BYTES = 3932160;

/**
 * A Harmony One whose configuration region holds `region`, the bytes Logitech's client read, and which keeps
 * what it was asked for. A read outside the region throws, so a reader that ran past it fails as that.
 */
function servingTheRegion(region: Uint8Array) {

  const profile = profileFor(ONE);
  const asked: { at: number; count: number }[] = [];

  const reader: ConfigReader = {
    async getVersion() {
      return new Uint8Array(12);
    },
    async readFlash(address, count) {

      const at = address - profile.configBase;

      if (at < 0 || at + count > region.length) {
        throw new Error(`a read outside the region: 0x${address.toString(16)}, ${count} bytes`);
      }

      asked.push({ at, count });

      return region.slice(at, at + count);

    },
  };

  /** The highest offset into the region any read reached, one past its last byte. */
  const reached = (): number => Math.max(...asked.map((one) => one.at + one.count));

  return { profile, reader, reached };

}

test('our reader takes the configuration out of the region Logitech\'s client read, the bytes it read off the same remote itself',
  lab.skipUnless(VENDOR, OURS), async () => {

    const vendor = lab.require_(VENDOR);
    const ours = lab.require_(OURS);

    // Assert the lengths first, so a truncated fixture fails as a length rather than as a mismatch
    // three hundred kilobytes in.
    assert.equal(vendor.length, REGION_BYTES);
    assert.equal(ours.length, OUR_LENGTH);

    const remote = servingTheRegion(vendor);
    const read = await readConfig(remote.reader, remote.profile);

    // The length is the header's, read by `parseHeader`, and the literal is what our read off the unit gave.
    assert.equal(read.header.length, OUR_LENGTH);
    assert.equal(read.bytes.length, OUR_LENGTH);

    // The comparison. `deepEqual` on two megabyte arrays reports uselessly, so find the first
    // difference and say where it is: an offset is what makes a failure diagnosable.
    const firstDiff = read.bytes.findIndex((b, i) => b !== ours[i]);

    assert.equal(
      firstDiff,
      -1,
      firstDiff < 0
        ? ''
        : `first difference at offset ${firstDiff}: ours 0x${ours[firstDiff]!.toString(16)}, `
          + `theirs 0x${read.bytes[firstDiff]!.toString(16)}`,
    );
  });

test('our reader stops on the end marker and asks for nothing past it, where the region carries on',
  lab.skipUnless(VENDOR), async () => {

    const vendor = lab.require_(VENDOR);
    const remote = servingTheRegion(vendor);
    const read = await readConfig(remote.reader, remote.profile);

    // Why our length is right rather than merely agreed: the four bytes before it are the end
    // marker, so the trim lands on a structure and not on a byte count somebody chose.
    assert.equal(read.header.family.endMarker, 'PTYY');
    assert.equal(new TextDecoder('latin1').decode(read.bytes.subarray(OUR_LENGTH - 4)), 'PTYY');

    // The last byte asked for is the configuration's last, of a region three times as long.
    assert.equal(remote.reached(), OUR_LENGTH);
    assert.equal(vendor[OUR_LENGTH], 0xff);
  });

test('the space past a config is not erased, which a writer may not assume, and a read hands none of it back',
  lab.skipUnless(VENDOR), async () => {

    const vendor = lab.require_(VENDOR);
    const remote = servingTheRegion(vendor);
    const read = await readConfig(remote.reader, remote.profile);

    // What the reader left in the region: everything past the length its header gave.
    const tail = vendor.subarray(read.bytes.length);
    assert.equal(tail.length, 2699923);

    let erased = 0;
    for (const b of tail) if (b === 0xff) erased++;

    // Assert the count rather than a bound under it: the interesting number is how much is **not**
    // erased, and a bound like "some of it is data" would pass on a single stray byte.
    assert.equal(erased, 2291889);
    assert.equal(tail.length - erased, 408034);

    // And where the remnant starts says what it is. The erased run after the config ends **exactly**
    // on a 64 KiB boundary, and old data runs from there to the last byte of the region. That is the
    // erase geometry showing through: the blocks the current config needed were erased and rewritten,
    // and every block past it was never touched. So this is a previous configuration, not noise.
    const firstRemnant = tail.findIndex((b) => b !== 0xff);
    assert.equal(read.bytes.length + firstRemnant, 0x130000);
    assert.equal((read.bytes.length + firstRemnant) % 0x10000, 0);
    assert.equal(tail[tail.length - 1] !== 0xff, true,
      'the remnant reaches the last byte of the region');

    // The read is the configuration alone: it never reached the block the remnant starts in.
    assert.ok(remote.reached() < 0x130000);
  });

test('the embedded config parses as the container we cut out of a firmware image, on a different unit',
  lab.skipUnless(VENDOR, VENDOR_EMBEDDED, 'one_safemode'), () => {

    // **This test was titled "the lab has no other copy" and that was wrong**, section 215: the copy
    // is `one_safemode`. So the title is a claim, and the claim it makes now is the stronger one.
    // Two physical Harmony Ones, two implementations, no shared code: one container cut by us out of
    // the programmed unit's firmware image, one read by Logitech's client off the spare.
    const embedded = lab.require_(VENDOR_EMBEDDED);
    assert.equal(embedded.length, 122880);

    // The container is at offset 0 here and at 0x2000 of the firmware chunk there, because the region
    // read starts at flash 0x002000 and that is exactly where the container lives. The codec's parser
    // states both: the base the container's pointers count from and the length its end address gives.
    const AT = 0x2000;
    const BODY = 8902;
    const theirs = parse(embedded);
    const cut = lab.require_('one_safemode');
    const mine = parse(cut.subarray(AT));

    for (const c of [theirs, mine]) {
      assert.deepEqual([c.family.magic, c.flashBase, c.length], ['GSPM', AT, BODY]);
    }

    assert.deepEqual(
      Array.from(embedded.subarray(0, theirs.length)),
      Array.from(cut.subarray(AT, AT + mine.length)),
    );

    // The trailer checksum the parser read is the one the bytes recompute to, so the container is whole
    // and not merely as long as the other.
    const body = embedded.subarray(0, theirs.length);
    const stored = body[body.length - TRAILER_CHECKSUM_OFFSET]! | (body[body.length - TRAILER_CHECKSUM_OFFSET + 1]! << 8);

    assert.equal(trailerChecksum(body), stored);

    // And it is not the user config, which is why both were kept.
    assert.notDeepEqual(
      [theirs.flashBase, theirs.length],
      [parse(lab.require_(VENDOR)).flashBase, parse(lab.require_(VENDOR)).length],
    );
  });
