/**
 * The one write of answers longer than a chunk that this project has announced to a Harmony Touch by the whole
 * line's length, held against the two functions a session announces with and the chunk a session cuts a write
 * into.
 *
 * **What leans on it.** A write of answers is announced first, and the remote's cable listener acts once the
 * chunks it holds reach the announced number. `announcementFor(line, 'line')`, the session's default, states
 * the whole line, the one number the listener reaches exactly when the last chunk arrives; Logitech's client
 * states the `responses` argument's length, `announcedLength`, which is shorter. `touchsession.test.ts` holds
 * both against a fake listener built from the reading of the remote's own program. This file is the other end:
 * a unit, a line of nineteen chunks, the whole line announced, and the remote acting on it once and whole.
 *
 * **What was run.** `packages/remote/bin/touch-sync.ts --set <lab set> --commit`, the remote's own six
 * documents delivered back to it under tags of ours, through the request rail. The six went in one write, and
 * the lab keeps the line as written, the remote's answer to the announcement and its reply to the write.
 *
 * **What it measured.** The line is 571577 characters, one byte a character. At the session's chunk, the
 * template's 500 packets of 62 characters, that is 19 chunks with a last of 13577. The number the session
 * announced is the line's whole length; the file of the run does not keep the announcement's own line, so that
 * number is the session's rule applied to the line kept and not a read. Logitech's number for the same line
 * falls 104 characters short of it, the upper end of the 101 to 104 the recorded syncs show, `touch-host.test.ts`. The
 * announcement was answered 200 and the write was replied 200 naming the write, and it carried six answers.
 *
 * **What it does not show.** A last chunk no longer than the shortfall, the case in which the two numbers
 * part: 13577 characters is far outside it, so this run says the whole line's length is taken for a line of
 * several chunks and nothing about the hazard `announcedLength` describes.
 *
 * What the sync asked and was answered, the configuration hash after it and the run that followed are held
 * where the functions deciding them are, in `packages/remote/test/touch/touch-answer-rule-runs.test.ts` and
 * `touch-confighash.test.ts` there.
 *
 * **Which architectures.** One Harmony Touch on firmware 4.15.330. A hub running the same engine is not
 * checked.
 *
 * The line holds the account's documents, so this file asserts lengths and counts and prints nothing of it.
 * It skips without the lab.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import * as lab from '@freeharmony-sdk/lab';
import { DATA_PACKET_PAYLOAD } from '../../src/filepipe.ts';
import { TOUCH_REQUEST_SHAPES, announcedLength, announcementFor } from '../../src/touchsession.ts';
import { WRITE, reply, written } from '@freeharmony-sdk/testkit/touch-recording';

const LINE = 'touch_own_set_sync_answers_1';
const ANNOUNCEMENT = 'touch_own_set_sync_announcement_1';
const REPLY = 'touch_own_set_sync_reply_1';

test('the six went in one write of 571577 characters, 19 chunks with a last of 13577, announced by the whole line\'s length, 104 more than Logitech\'s number, and replied 200',
  lab.skipUnless(LINE, ANNOUNCEMENT, REPLY), () => {
    const line = new TextDecoder().decode(lab.require_(LINE));
    const chunk = DATA_PACKET_PAYLOAD * TOUCH_REQUEST_SHAPES[WRITE]!.packetsPerChunk;

    assert.equal(chunk, 31000);
    assert.deepEqual([line.length, Math.ceil(line.length / chunk), line.length % chunk], [571577, 19, 13577]);

    // One character a byte, so the characters the listener counts are the bytes that went out.
    assert.equal(lab.require_(LINE).length, line.length);
    assert.equal(written(LINE).length, 6);

    // The two numbers a session can announce this line with: the whole line, which it did, and the client's.
    assert.deepEqual(
      [announcementFor(line, 'line'), announcementFor(line, 'responses'), announcedLength(line)],
      [571577, 571473, 571473],
    );

    // So the last chunk was 13473 characters longer than the shortfall, and the hazard was not met.
    assert.equal(line.length % chunk - (line.length - announcedLength(line)), 13473);

    const announced = JSON.parse(new TextDecoder().decode(lab.require_(ANNOUNCEMENT)).slice('Response,'.length)) as { errorCode: unknown };

    assert.equal(announced.errorCode, 200);

    const answered = reply(REPLY);

    assert.deepEqual([answered.errorCode, answered.mime], ['200', WRITE]);
  });
