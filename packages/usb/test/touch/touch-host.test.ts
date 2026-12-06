/**
 * What Logitech's client did on the cable around a write of answers, in the three recorded syncs of a Harmony
 * Touch, held against the three things in the session that were shaped by it: the number a write is announced
 * with, the chunk a write is cut into, and how long a session waits for a chunk to be acknowledged.
 *
 * **The announcement.** Before every write of answers their client wrote a `Content-Length` line, and the
 * number in it is the length of the write's `responses` argument as written, URL encoded: `announcedLength`,
 * and `announcementFor(line, 'responses')`. It is not the line's length, which `announcementFor(line, 'line')`
 * gives and a session of ours sends: the line is longer by its name, 46 characters, `&sessionId=`, the session
 * id and `&responses=`. The remote's cable listener counts the line from the name on and acts once the chunks
 * it holds reach the announced number, `reference/architectures/harmony-touch/answering-a-sync.md` "A long
 * answer is announced first", so a line written in more than one chunk is complete for the listener one chunk
 * early when its last chunk is no longer than that shortfall.
 *
 * Over the three recordings: **twelve** writes of answers, three, six and three, each with its announcement
 * immediately before it, each announcement the number `announcedLength` gives for its line, and each short of
 * the line by 68 characters and the session id, 101 to 104. Four writes went in more than one chunk, of the
 * session's own chunk, 31000 characters, each but the last, and the shortest last chunk was 2276 characters:
 * no recorded write came near the hazard. The longest line was 571560 characters. Two reviews of the request
 * rail counted 12 and 9 announcements; the 9 left out the sync the other way, whose three are all one chunk,
 * and named the shortfall as 102 to 104, which misses the full sync's largest write, whose session id is 33
 * characters.
 *
 * **The slow acknowledgement.** The remote acknowledges every chunk of a write. The last chunk of the write
 * that completes the six documents is acknowledged only after the remote has stored the set and reloaded: 4.6
 * s in the trial, 7.6 s in the full sync, 4.8 s in the sync the other way, where the write is one chunk and
 * still slow, so it follows what the write sets off and not its size. Every other chunk is acknowledged
 * within half a second and every other last chunk in under half the slow one's time. The full sync's is longer
 * than the five seconds the file transport waits for a reply to a command, which is why a session has a window
 * of its own for a chunk, `TOUCH_TIMEOUT_MS.write`, and each of the three is inside it.
 *
 * What the remote asked for in these syncs and what their client answered are held where the answerer is,
 * `packages/remote/test/touch/touch-recorded-syncs.test.ts` and the replays in `touch-sync.test.ts` there;
 * how the recordings decode is `touch-recording-decoder.test.ts` beside this file.
 *
 * **Which architectures.** One Harmony Touch on firmware 4.15.330, one account, one client, Harmony Desktop.
 * A hub running the same engine is not checked.
 *
 * The recordings hold the account's data, an auth token and the unit's serial, so this file asserts lengths,
 * counts and times and prints no value out of them. It skips without the lab.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import * as lab from '@freeharmony-sdk/lab';
import { SIX, answersWritten, commands, records, requestName, resource, sessions, text } from '@freeharmony-sdk/testkit/touch-recording';
import type { Session } from '@freeharmony-sdk/testkit/touch-recording';

import { DATA_PACKET_PAYLOAD } from '../../src/filepipe.ts';
import { TOUCH_REQUEST_SHAPES, TOUCH_TIMEOUT_MS, announcedLength, announcementFor } from '../../src/touchsession.ts';

const FIXTURES = ['touch_sync_recording', 'touch_full_sync_recording', 'touch_reverse_sync_recording'] as const;

const WRITE = 'vnd.logitech.proxy/vnd.logitech.response?write';

const hlapi = (fixture: string): Session[] => sessions(commands(records(fixture))).filter((s) => s.path === '/sys/hlapi');

test('every write of answers in the three recordings follows its announcement, twelve in all, each stating the number announcedLength gives its line, 101 to 104 short of the line, and no last chunk came near the shortfall',
  lab.skipUnless(...FIXTURES), () => {
    const chunk = DATA_PACKET_PAYLOAD * TOUCH_REQUEST_SHAPES[WRITE]!.packetsPerChunk;
    const per: Record<string, number> = {};
    const shortfalls = new Set<number>();
    const lastChunks: number[] = [];
    const lines: number[] = [];

    assert.equal(chunk, 31000);

    for (const fixture of FIXTURES) {
      const written = hlapi(fixture).filter((s) => s.mode === 'W');
      const names = written.map((s) => requestName(text(s.written)));

      per[fixture] = 0;

      // Each write of answers has an announcement immediately before it, and no announcement stands alone.
      assert.deepEqual(
        names.map((name, at) => name === 'Content-Length' && names[at + 1] === 'proxy/response?write'),
        names.map((name) => name === 'Content-Length'),
        `${fixture}: an announcement is followed by its write`,
      );
      assert.equal(
        names.filter((name) => name === 'proxy/response?write').length,
        names.filter((name) => name === 'Content-Length').length,
        `${fixture}: as many writes as announcements`,
      );

      for (const [i, session] of written.entries()) {
        const announcement = text(session.written);

        if (requestName(announcement) !== 'Content-Length') continue;

        per[fixture] += 1;

        const stated = Number(announcement.slice('Content-Length: '.length));
        const write = written[i + 1]!;
        const line = text(write.written);

        // Their number is the one the session gives when asked for the client's, and not the session's own.
        assert.deepEqual([announcedLength(line), announcementFor(line, 'responses')], [stated, stated], 'the announcement is the responses argument as written');
        assert.equal(announcementFor(line, 'line'), line.length);

        const name = line.split('&')[0]!;
        const sessionId = /&sessionId=([^&]*)/.exec(line)![1]!;
        const shortfall = announcementFor(line, 'line') - stated;

        // The closure: the shortfall is exactly the name, the two argument names and the session id.
        assert.equal(shortfall, name.length + '&sessionId='.length + sessionId.length + '&responses='.length);
        assert.deepEqual([name, name.length], [WRITE, 46]);

        shortfalls.add(shortfall);
        lines.push(line.length);

        // Their client cut a long line where a session of ours does: whole chunks of the shape's size, then the rest.
        assert.equal(write.writeChunks.reduce((a, b) => a + b, 0), line.length, 'the chunks are the line');
        assert.equal(write.writeChunks.length, Math.ceil(line.length / chunk), 'as many chunks as the session would cut');

        if (write.writeChunks.length > 1) {
          assert.deepEqual(write.writeChunks.slice(0, -1), Array(write.writeChunks.length - 1).fill(chunk), 'whole chunks but the last');
          lastChunks.push(write.writeChunks.at(-1)!);
        }
      }
    }

    assert.deepEqual(per, {
      touch_sync_recording: 3,
      touch_full_sync_recording: 6,
      touch_reverse_sync_recording: 3,
    });
    assert.deepEqual([...shortfalls].sort((a, b) => a - b), [101, 102, 103, 104]);
    assert.deepEqual(lastChunks.sort((a, b) => a - b), [2276, 13560, 25446, 29312]);
    assert.equal(Math.max(...lines), 571560, 'the longest line, the full sync\'s six documents');

    // So every recorded write of several chunks ended in a chunk far longer than the shortfall: the shortest
    // was 2172 characters outside the largest shortfall, and the hazard was not met.
    assert.equal(Math.min(...lastChunks) - Math.max(...shortfalls), 2172);
  });

/** The file transport's wait for a reply to a command, `REPLY_TIMEOUT_MS` in `filepipe.ts`, which is not exported. */
const TRANSPORT_REPLY_WINDOW_MS = 5000;

/** The slow acknowledgement of each recording, in seconds to a tenth, as `docs/test-notes/harmony-touch.md` quotes them. */
const SLOW_ACK_SECONDS: Record<string, number> = {
  touch_sync_recording: 4.6,
  touch_full_sync_recording: 7.6,
  touch_reverse_sync_recording: 4.8,
};

for (const fixture of FIXTURES) {
  test(`in ${fixture} the slow acknowledgement is the last chunk of the write that completes the core documents, ${SLOW_ACK_SECONDS[fixture]} s, inside the window a session gives a chunk`,
    lab.skipUnless(fixture), () => {
      // Times and sizes only. Each answer write is chunked, and the remote acknowledges each chunk; the
      // final chunk of the write holding the last core document waits for the remote to store the set and
      // reload, so it is the slow one, whatever the write's size.
      const writes = hlapi(fixture).filter((s) => s.mode === 'W' && requestName(text(s.written)) === 'proxy/response?write');
      const finals = writes.map((s) => s.writeAcksMs.at(-1));

      assert.ok(finals.every((ms) => typeof ms === 'number'), 'every write is timed');

      for (const s of writes) for (const ms of s.writeAcksMs.slice(0, -1)) assert.ok(ms! < 500, 'a chunk before the last is acknowledged at once');

      const carriesCore = (s: (typeof writes)[number]): boolean =>
        answersWritten([s]).some((a) => a.uri.startsWith('harmony://') && SIX.includes(resource(a.uri)));
      const completing = writes.findLastIndex(carriesCore);

      assert.ok(completing >= 0, 'a write carries a core document');

      const slow = finals[completing]!;

      finals.forEach((ms, i) => { if (i !== completing) assert.ok(ms! < slow / 2, 'every other final chunk is quicker by half'); });

      // The reload takes seconds, to the tenth of a second the test notes quote it at.
      assert.equal(Math.round(slow / 100) / 10, SLOW_ACK_SECONDS[fixture]);

      // Only the full sync's is longer than the transport's own wait, and all three are inside the session's.
      assert.equal(slow > TRANSPORT_REPLY_WINDOW_MS, fixture === 'touch_full_sync_recording', 'only the full sync passes the transport window');
      assert.ok(slow < TOUCH_TIMEOUT_MS.write, 'inside the window a session waits for a chunk');
      assert.ok(TOUCH_TIMEOUT_MS.write > TRANSPORT_REPLY_WINDOW_MS, 'the session\'s window is the longer one');

      if (fixture === 'touch_reverse_sync_recording') assert.equal(writes[completing]!.writeAcksMs.length, 1, 'one chunk, and still slow');
    });
}
