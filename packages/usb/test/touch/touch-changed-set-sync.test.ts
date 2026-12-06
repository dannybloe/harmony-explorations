/**
 * The four writes of answers that each carried one changed document to a Harmony Touch, held against the chunk
 * a session cuts a write into and the two numbers a session can announce a write with.
 *
 * **What leans on it.** A session writes a line of answers in chunks of the template's 500 packets,
 * `TOUCH_REQUEST_SHAPES`, announced first by the whole line's length, `announcementFor(line, 'line')`. How a
 * unit takes a line of several chunks announced that way rests on the runs in which one went out: the own
 * set's, `touch-own-set-sync.test.ts`, and the two here. They are the second and third such lines, of another
 * length and another last chunk.
 *
 * **What was run.** Four sets, each the one before it with one value of one document changed: a sequence's
 * delay step in the button maps, 1 s to 3 s and back, then an activity's name in the activity list, changed
 * and back. Each went to the remote by `packages/remote/bin/touch-sync.ts --set <set> --commit`, and each
 * delivered that one document with 200 among nineteen answers of 304 and the finish. The lab keeps the line of
 * each write as written and the remote's reply to it.
 *
 * **What it measured.** The write that carried the button maps was 349539 characters both times, twelve
 * chunks with a last of 8539; the write that carried the activity list was one chunk, 10809 and 10816
 * characters. Each was replied 200 naming the write. Logitech's number for each line falls 104 characters
 * short of the whole line's, so the last chunk of the two long writes was 8435 characters outside the
 * shortfall: like the own set's write, these say the whole line's length is taken for a line of several
 * chunks and nothing about a last chunk inside the shortfall.
 *
 * What each sync asked and was answered, and the configuration hash around each, are held where the functions
 * deciding them are, `packages/remote/test/touch/touch-answer-rule-runs.test.ts` and `touch-confighash.test.ts`
 * there. The delay as it was heard at the infrared monitor is held against the engine's model in
 * `packages/bench/test/harmony-touch/touch-full-bench-predicted.test.ts`, and the figures of every run are in
 * `docs/test-notes/harmony-touch.md`.
 *
 * **Which architectures.** One Harmony Touch on firmware 4.15.330. A hub running the same engine is not
 * checked.
 *
 * The lines hold the account's documents, so this file asserts lengths and counts and prints nothing of
 * them. It skips without the lab.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import * as lab from '@freeharmony-sdk/lab';
import { DATA_PACKET_PAYLOAD } from '../../src/filepipe.ts';
import { TOUCH_REQUEST_SHAPES, announcedLength, announcementFor } from '../../src/touchsession.ts';
import { WRITE, reply, written } from '@freeharmony-sdk/testkit/touch-recording';

/** The four runs in the order they went, with the document each delivered and its write's size in characters. */
const RUNS = [
  { n: 1, set: 'delay', document: 'the button maps', characters: 349539 },
  { n: 2, set: 'delay back', document: 'the button maps', characters: 349539 },
  { n: 3, set: 'label', document: 'the activity list', characters: 10809 },
  { n: 4, set: 'label back', document: 'the activity list', characters: 10816 },
] as const;

for (const run of RUNS) {
  const line_ = `touch_changed_sync_${run.n}_answers_1`;
  const reply_ = `touch_changed_sync_${run.n}_reply_1`;

  test(`run ${run.n}, ${run.set}: ${run.document} went in a write of ${run.characters} characters, announced by the whole line's length, and replied 200 as a write`,
    lab.skipUnless(line_, reply_), () => {
      const line = new TextDecoder().decode(lab.require_(line_));
      const chunk = DATA_PACKET_PAYLOAD * TOUCH_REQUEST_SHAPES[WRITE]!.packetsPerChunk;
      const long = run.characters > chunk;

      assert.equal(chunk, 31000);
      assert.deepEqual(
        [line.length, Math.ceil(line.length / chunk), line.length % chunk],
        [run.characters, long ? 12 : 1, long ? 8539 : run.characters],
      );

      // The first list of a sync asks for the six, so the write that answers it holds six answers, one of
      // them the document and five a 304.
      assert.deepEqual(
        ['200', '304'].map((status) => written(line_).filter((one) => one.statusCode === status).length),
        [1, 5],
      );

      // The session's number is the whole line; Logitech's, the `responses` argument's, is 104 short of it.
      assert.deepEqual(
        [announcementFor(line, 'line'), announcementFor(line, 'line') - announcedLength(line)],
        [run.characters, 104],
      );

      const answered = reply(reply_);

      assert.deepEqual([answered.errorCode, answered.mime], ['200', WRITE]);
    });
}
