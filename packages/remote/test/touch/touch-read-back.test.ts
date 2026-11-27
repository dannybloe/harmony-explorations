/**
 * `readBackTouchDocument`, one stored document read back off a Harmony Touch, decision 51, against a pretend engine.
 *
 * **What this holds.** The run in the order `touchreadback.ts` gives, read off what the pretend engine was asked
 * and what it holds afterwards rather than off the function's own words:
 *
 * 1. **Refused before anything is opened**: in the shipped state, with either flag alone, with the recovery flag
 *    beside both, for a label outside the library's list, and for an address or a tag the rail refuses.
 * 2. **Refused before anything acts**, the engine's store and queue as they were and no put asked: a power source
 *    but `usb`, before `/sys/hlapi` is opened; a sync marked running; a tag other than the one `getconfighash`
 *    reports for a document it reports; a mode the put is a hub's in; an address of another account or remote; and
 *    a queue that holds anything, a change made on the remote among it.
 * 3. **A read back that goes through**, for a document `getconfighash` reports and one it does not: the requests
 *    in their order, the document as stored given back, the tag the remote holds unchanged, the queue empty again,
 *    the document reloaded where it is a configuration list, and nothing stored changed but the reload.
 * 4. **Every failure point after the put** says the put may still be queued and names the clearing answer: the
 *    put answered other than 204, the request list failing, the clearing answer failing. The engine's queue is read
 *    to show which of them leave the put there. A list that hands over no entry for the address, an address that
 *    names no stored document and other tags afterwards are reported after the clearing answer, the queue empty.
 * 5. **The clearing answer alone** clears a queued put and touches no stored document.
 *
 * **Width.** The engine is a model of the production build 4.15.330's put, request list and answer handlers,
 * `reference/architectures/harmony-touch/api/proxy.md` "Can a stored document be read back"; the route's runs on a
 * unit are replayed through the same function in `touch-read-back-runs.test.ts`. Numbers, tags and serials here are
 * made up.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import type { ReadBackRunResult, ReadBackScenario } from './touch-read-back-run.ts';

const ACCOUNT = '12345678';
const REMOTE = 87654321;
const SETTINGS = `harmony://Account/${ACCOUNT}/Remote/${REMOTE}/Settings`;
const DEVICES = `harmony://Account/${ACCOUNT}/DeviceList`;
const TAGS = {
  ActivityList: 'tagoftst-0000-8000-8000-000000000001',
  DeviceList: 'tagoftst-0000-8000-8000-000000000002',
  ProtocolList: 'tagoftst-0000-8000-8000-000000000003',
  Context: 'tagoftst-0000-8000-8000-000000000004',
  Settings: 'tagoftst-0000-8000-8000-000000000005',
};
const STORED = {
  ActivityList: { etag: TAGS.ActivityList, document: { Activities: [] } },
  DeviceList: { etag: TAGS.DeviceList, document: { DevicesWithFeatures: [{ Device: { 'Id-': 1, Name: 'A TV' } }] } },
  ProtocolList: { etag: TAGS.ProtocolList, document: { Protocols: [] } },
  Context: { etag: TAGS.Context, document: { Language: 'en-US' } },
  Settings: { etag: TAGS.Settings, document: { RemoteName: 'Harmony Touch', Brightness: 80 } },
};

const BOTH = { HARMONY_ENABLE_WRITES: '1', HARMONY_TOUCH_REQUESTS: '1' };

function run(flags: Record<string, string>, scenario: Partial<ReadBackScenario> = {}): ReadBackRunResult {
  const script = fileURLToPath(new URL('./touch-read-back-run.ts', import.meta.url));
  const full: ReadBackScenario = {
    address: SETTINGS,
    tag: TAGS.Settings,
    accountId: ACCOUNT,
    activeRemoteId: REMOTE,
    stored: STORED,
    ...scenario,
  };
  const out = execFileSync(process.execPath, [script], {
    input: JSON.stringify(full),
    env: {
      ...process.env,
      HARMONY_ENABLE_WRITES: '',
      HARMONY_TOUCH_REQUESTS: '',
      HARMONY_TOUCH_RECOVERY: '',
      ...flags,
    },
    encoding: 'utf8',
  });
  return JSON.parse(out) as ReadBackRunResult;
}

/** The requests the engine was asked before anything acts: the hash, the provisioning and the list before the put. */
const BEFORE = ['confighash', 'provisioning', 'request-list'];

describe('refused before anything is opened', () => {
  it('in the shipped state, with either flag alone and with the recovery flag beside both', () => {
    for (const flags of [{}, { HARMONY_ENABLE_WRITES: '1' }, { HARMONY_TOUCH_REQUESTS: '1' }]) {
      const result = run(flags);
      assert.equal(result.error?.message, '--commit needs HARMONY_ENABLE_WRITES=1 and HARMONY_TOUCH_REQUESTS=1');
      assert.equal(result.opened, false);
    }
    const recovery = run({ ...BOTH, HARMONY_TOUCH_RECOVERY: '1' });
    assert.match(recovery.error?.message ?? '', /^--commit refuses with HARMONY_TOUCH_RECOVERY set/);
    assert.equal(recovery.opened, false);
  });

  it('for a label outside the library\'s list, and for an address or a tag the rail refuses', () => {
    assert.match(run(BOTH, { label: 'elite' }).error?.message ?? '', /is not a Harmony Touch this library may sync/);
    const picture = run(BOTH, { address: 'content-image://1.0/image/x.png' });
    assert.deepEqual([picture.error?.name, picture.opened], ['RailError', false]);
    assert.match(picture.error?.message ?? '', /take as a picture/);
    const untagged = run(BOTH, { tag: '' });
    assert.deepEqual([untagged.error?.name, untagged.opened], ['RailError', false]);
    assert.match(untagged.error?.message ?? '', /carries no tag/);
    // The control: the same scenario with the flags, the label, the address and the tag right opens the Touch.
    assert.equal(run(BOTH).opened, true);
  });
});

describe('refused before anything acts', () => {
  /** A refusal before acting: no put asked, the store and the queue as they were, the Touch closed. */
  function assertUntouched(result: ReadBackRunResult, queue: unknown[] = []): void {
    assert.equal(result.error?.name, 'TouchReadBackRefusal', result.error?.message);
    assert.ok(!result.asked.includes('put'), 'no put was asked');
    assert.deepEqual(result.stored, STORED);
    assert.deepEqual(result.queue.map((q) => q.uri), queue);
    assert.deepEqual(result.reloads, []);
    assert.ok(result.closed);
  }

  it('on a power source but usb, before /sys/hlapi is opened', () => {
    const result = run(BOTH, { powerstate: 'battery' });
    assertUntouched(result);
    assert.match(result.error?.message ?? '', /power source as battery/);
    assert.ok(!result.openedPaths.some((p) => p.startsWith('/sys/hlapi')), 'never /sys/hlapi');
  });

  it('while a sync is marked running, which the put would reset', () => {
    const result = run(BOTH, { syncRunning: true });
    assertUntouched(result);
    assert.match(result.error?.message ?? '', /getconfighash answered 202/);
    assert.deepEqual(result.asked, ['confighash']);
  });

  it('for a tag other than the one the remote reports for that document', () => {
    const result = run(BOTH, { address: DEVICES, tag: TAGS.ActivityList.replace('1', '9') });
    assertUntouched(result);
    assert.match(result.error?.message ?? '', /holds DeviceList under another tag/);
  });

  it('for another of the four documents\' tags, which only the record\'s tags catch, and for a record the remote no longer matches', () => {
    // Without the record: the activity list's tag is among the four, so it passes for the device list's.
    const loose = run(BOTH, { address: DEVICES, tag: TAGS.ActivityList, replace: [{ kind: 'put', nth: 0, text: 'stop' }] });
    assert.equal(loose.error?.name, 'TouchReadBackStopped', 'the control: without the record the put is sent');
    // With the record: refused before acting.
    const pinned = run(BOTH, { address: DEVICES, tag: TAGS.ActivityList, held: TAGS });
    assertUntouched(pinned);
    assert.match(pinned.error?.message ?? '', /the tag given for DeviceList is not the one the record holds/);
    const changed = run(BOTH, { held: { ...TAGS, Context: TAGS.Settings } });
    assertUntouched(changed);
    assert.match(changed.error?.message ?? '', /does not answer the tags the record holds/);
    // And the record that matches passes.
    assert.equal(run(BOTH, { held: TAGS }).error, undefined);
  });

  it('in a mode whose put is a hub\'s', () => {
    for (const mode of [2, 3, 4]) {
      const result = run(BOTH, { mode });
      assertUntouched(result);
      assert.match(result.error?.message ?? '', new RegExp(`provisioned in mode ${mode}`));
    }
  });

  it('for an address of another account or another remote than the remote states', () => {
    const account = run(BOTH, { address: SETTINGS.replace(ACCOUNT, '12345679') });
    assertUntouched(account);
    assert.match(account.error?.message ?? '', /another account/);
    const remote = run(BOTH, { address: SETTINGS.replace(String(REMOTE), '87654322') });
    assertUntouched(remote);
    assert.match(remote.error?.message ?? '', /another remote/);
  });

  it('when the queue holds anything, a change made on the remote among it, which is left queued', () => {
    const queued = [{ uri: SETTINGS, verb: 'put' }];
    const result = run(BOTH, { queued });
    assertUntouched(result, [SETTINGS]);
    assert.match(result.error?.message ?? '', /1 requests queued \(put\)/);
    assert.deepEqual(result.asked, BEFORE);
  });
});

describe('a read back that goes through', () => {
  it('gives back a document getconfighash does not report, the settings, with its tag and the remote as it was', () => {
    const result = run(BOTH);
    assert.equal(result.error, undefined, result.error?.message);
    assert.deepEqual(result.asked, [...BEFORE, 'put', 'request-list', 'announcement', 'response', 'confighash']);
    assert.deepEqual(result.result?.resource, STORED.Settings.document);
    assert.equal(result.result?.document, 'Settings');
    assert.equal(result.result?.tag, TAGS.Settings);
    assert.equal(result.result?.configHash, `${TAGS.ActivityList}${TAGS.DeviceList}${TAGS.ProtocolList}${TAGS.Context}`);
    // The remote afterwards: every document and tag as it was, the queue empty, the settings reloaded.
    assert.deepEqual(result.stored, STORED);
    assert.deepEqual(result.queue, []);
    assert.deepEqual(result.reloads, ['Settings']);
    assert.ok(result.closed);
    assert.deepEqual(result.kept, ['confighash', 'provisioning', 'request-list-before', 'put', 'request-list', 'clearing-answer', 'confighash-after']);
  });

  it('gives back a document getconfighash does report, the device list, against its tag', () => {
    const result = run(BOTH, { address: DEVICES, tag: TAGS.DeviceList });
    assert.equal(result.error, undefined, result.error?.message);
    assert.deepEqual(result.result?.resource, STORED.DeviceList.document);
    assert.deepEqual(result.stored, STORED);
    assert.deepEqual(result.queue, []);
  });

  it('gives back a device\'s favourites by an address that carries the device\'s id', () => {
    const address = 'content://1.0/device;svcs.example.com/res/device/1-Ab+Cd9/Ef9=';
    const stored = { ...STORED, CD_key1: { etag: 'cafe', document: { services: {} } } };
    const result = run(BOTH, { address, tag: 'cafe', stored, profileKeys: { 1: 'key1' } });
    assert.equal(result.error, undefined, result.error?.message);
    assert.deepEqual(result.result?.resource, { services: {} });
    assert.deepEqual(result.stored, stored);
    assert.deepEqual(result.reloads, [], 'a favourites document reloads nothing');
  });
});

describe('a failure after the put', () => {
  const FAIL = 'Response,{"errorMessage":"Server error: handler failed","result":null,"errorCode":"500"}';

  /** A stop after the put, naming the clearing answer as its recovery. */
  function assertStopped(result: ReadBackRunResult, words: RegExp): void {
    assert.equal(result.error?.name, 'TouchReadBackStopped', result.error?.message);
    assert.match(result.error?.message ?? '', words);
    assert.match(result.error?.message ?? '', /may still be queued on the remote, kept across a restart/);
    // By the document's name, so the words a script prints carry no account's numbers.
    assert.match(result.error?.recovery ?? '', /touch-read-back\.ts --clear --document Settings --commit/);
    assert.doesNotMatch(result.error?.message ?? '', /12345678|87654321/);
    assert.ok(result.closed);
  }

  it('the put answered other than 204', () => {
    const result = run(BOTH, { replace: [{ kind: 'put', nth: 0, text: FAIL }] });
    assertStopped(result, /the put answered status 500, not 204/);
  });

  it('the request list after the put failing, which leaves the put queued', () => {
    const result = run(BOTH, { replace: [{ kind: 'request-list', nth: 1, text: FAIL }] });
    assertStopped(result, /the request list answered status 500/);
    assert.deepEqual(result.queue.map((q) => [q.uri, q.verb, q.etag]), [[SETTINGS, 'put', TAGS.Settings]]);
  });

  it('the clearing answer failing, which leaves the put queued', () => {
    const result = run(BOTH, { replace: [{ kind: 'response', nth: 0, text: FAIL }] });
    assertStopped(result, /the clearing answer answered status 500/);
    assert.deepEqual(result.queue.map((q) => q.uri), [SETTINGS]);
  });

  it('the clearing answer taken as a chunk still being gathered, which leaves the put queued', () => {
    const result = run(BOTH, { replace: [{ kind: 'response', nth: 0, text: 'Response,{"result":null,"errorCode":200}' }] });
    assertStopped(result, /a reply that names no write/);
    assert.deepEqual(result.queue.map((q) => q.uri), [SETTINGS]);
  });

  it('a read back taken up after a stop puts nothing and gives the document its queued put hands over', () => {
    const queued = [{ uri: SETTINGS, verb: 'put', etag: TAGS.Settings }];
    const result = run(BOTH, { resume: true, queued });
    assert.equal(result.error, undefined);
    assert.deepEqual(result.result?.resource, STORED.Settings.document);
    assert.ok(!result.asked.includes('put'), 'nothing was put');
    assert.deepEqual(result.queue, []);
    assert.deepEqual(result.stored, STORED);
    // The control: with nothing queued there is no put to hand over, and it says so.
    const none = run(BOTH, { resume: true });
    assert.match(none.error?.message ?? '', /handed over 0 entries for the address/);
    assert.ok(!none.asked.includes('put'));
  });

  it('a list that hands over no entry for the address is reported after the clearing answer', () => {
    const empty = 'Response,{"errorMessage":"OK","mime":"vnd.logitech.proxy/vnd.logitech.request?read","result":"{\\"requests\\":[]}","errorCode":"200"}';
    const result = run(BOTH, { replace: [{ kind: 'request-list', nth: 1, text: empty }] });
    assert.equal(result.error?.name, 'TouchReadBackRefusal');
    assert.match(result.error?.message ?? '', /handed over 0 entries for the address.*the queued put was cleared/);
    assert.deepEqual(result.queue, []);
  });

  it('an address that names no stored document: the put cleared, and the index entry it leaves', () => {
    const address = 'content://1.0/service/0a1b2c3d';
    const result = run(BOTH, { address, tag: 'cafe' });
    assert.equal(result.error?.name, 'TouchReadBackRefusal');
    assert.match(result.error?.message ?? '', /handed over no document for the address/);
    assert.deepEqual(result.queue, []);
    // What the route costs there, as the reading says: an index entry naming a file the store does not hold.
    assert.deepEqual(result.stored['CS_0a1b2c3d'], { etag: 'cafe' });
  });

  it('other tags afterwards are reported, the put cleared', () => {
    const other = 'Response,{"errorMessage":"OK","mime":"x","result":"result=other","errorCode":"200"}';
    const result = run(BOTH, { replace: [{ kind: 'confighash', nth: 1, text: other }] });
    assert.equal(result.error?.name, 'TouchReadBackRefusal');
    assert.match(result.error?.message ?? '', /with other tags; the queued put was cleared/);
    assert.deepEqual(result.queue, []);
  });
});

describe('the clearing answer alone', () => {
  it('clears a queued put of the address and touches no stored document', () => {
    const result = run(BOTH, { clear: true, queued: [{ uri: SETTINGS, verb: 'put', etag: TAGS.Settings }] });
    assert.equal(result.error, undefined, result.error?.message);
    assert.deepEqual(result.asked, ['announcement', 'response']);
    assert.deepEqual(result.queue, []);
    assert.deepEqual(result.stored, STORED);
  });

  it('is refused for an address outside the read back\'s forms, before anything is opened', () => {
    const result = run(BOTH, { clear: true, address: 'proxy://Finished' });
    assert.deepEqual([result.error?.name, result.opened], ['RailError', false]);
  });
});
