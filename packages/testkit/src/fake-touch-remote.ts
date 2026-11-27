/**
 * A pretend Harmony Touch on the far side of a transport, for the request channel's tests, in two modes, and with
 * the test switch and the file transfer as the lab's firmware reading has them.
 *
 * **The test switch**, `/tde/enable`: opened for reading it serves the text `1` while the switch is on and `0`
 * while it is off, and a write whose first byte is the character `1`, taken at the close, turns it on and any other
 * write turns it off, `switchOn`. **The file transfer**, the request `jsonfiletransfer?get` in its long spelling:
 * while the switch is off it answers the status 594, with the switch on it answers a file of `resources` by the
 * line's `file` argument, a `file` it holds not at all with 500 and an empty one with 598, and a line with no
 * `file` with 595, all in the long form's shape, the file's text in `result`. **How the answer carries a file whose
 * bytes are not text is not read**: the fake writes `result` as JSON writes a string, a byte as the character of
 * that number, and says nothing of what the remote does. The 500 for a file not held is the fake's own, not read.
 *
 * * **Answering**: it answers the way the recorded syncs show the remote does, `touch-sync.test.ts`. An
 *   open replies `0x80 | sequence`, a handle and a size; a write command counts itself and every packet
 *   after it, the done packet included, and replies `0xFE` after a done packet and `0x80` with the last
 *   data packet's sequence number otherwise; a read replies with its own header, the data packets and the
 *   terminator. What `/sys/hlapi` answers on reading is whatever `answer` makes of the last line written
 *   into it. `/sys/sysinfo` serves the identity file given, `/tde/powerstate` opened for reading serves the power
 *   source, `usb` and a newline unless `powerstate` states another text, and every other path is refused at open.
 *   Every open is kept in `opened`, path and mode, refused ones included, so a test can say what was never opened.
 * * **Replaying**: from the first open of `/sys/hlapi` on, every report that arrives is compared with the
 *   next one a recorded sync sent, and the recorded replies are served once a command's reports are all
 *   in. The first difference is kept in `mismatch` and refused, so a test can say where the bytes parted.
 *
 * **And, with `listener`, the remote's cable listener**, as `halhttpserverconnector.lua` `clientConnection`
 * reads, `reference/architectures/harmony-touch/answering-a-sync.md` "A long answer is announced first":
 * each write command's text is handed to it as the command completes; an announcement sets the number to
 * gather; while one is set and a chunk does not name a request other than a write of answers, the chunks are
 * added up, and the listener acts on what it holds once that is at least the announced number. Every line it
 * acts on is kept in `acted`, so a test sees whether a line was acted on whole or cut a chunk early. That the
 * remote's native program hands each command's text on as it arrives is read and not tried, so this models
 * the reading, not a remote.
 *
 * **And `PretendTouchEngine`**, the engine's store and queue behind `/sys/hlapi`, for a read back: what a put, a
 * request list and an answer do to them as the production build is read to, so a test reads the remote's state after a
 * run rather than a function's account of it. Hand its `answer` to this class.
 *
 * `operationsOf` turns a recording into what the replay needs. Not a test file itself, so the runner does
 * not pick it up; it is imported by `packages/usb/test/touch/touchsession.test.ts`, including from its
 * subprocesses, and by the answerer's tests in `packages/remote`. It lived in `packages/usb/test/` and was
 * exported from that package as `./test/fake-touch-remote` until it moved into this kit, plan 013 decision 6.
 */
import {
  DONE_PACKET,
  FILE_CLOSE,
  FILE_OPEN,
  FILE_READ,
  FILE_WRITE,
  READ_TERMINATOR,
  TransportError,
  requestedPath,
  type Transport,
} from '@freeharmony-sdk/usb/internal';
import { sameBytes } from '@freeharmony-sdk/base/bytes';
import {
  TOUCH_ANNOUNCEMENT,
  TOUCH_FILE_TRANSFER,
  TOUCH_READ_REQUESTS,
  TOUCH_SYNC_REQUESTS,
} from '@freeharmony-sdk/usb/rails';
import { commands, payload, strings, type Command } from '@freeharmony-sdk/usb/touchrecording';
import { records } from './touch-recording.ts';

const SERVICE = 0xff;
const REPORT = 64;

function padded(bytes: readonly number[]): Uint8Array {
  const report = new Uint8Array(REPORT);
  report.set(bytes);
  return report;
}

function be32(value: number): number[] {
  return [(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff];
}

export interface FakeTouchRemoteOptions {
  /** `/sys/sysinfo`'s text: name, a space, a value, a line each. */
  readonly sysinfo: string;
  /** What `/sys/hlapi` answers on reading, given the last line written into it. */
  readonly answer?: (line: string) => string;
  /** A recording's commands to replay from the first open of `/sys/hlapi`. */
  readonly replay?: readonly Command[];
  /** Model the remote's cable listener over the chunks written into `/sys/hlapi`, into `acted`. */
  readonly listener?: boolean;
  /**
   * The text `/tde/powerstate` serves when opened for reading: `usb` and a newline when absent, the one source a
   * Touch's screens take part in a sync on, with the line feed a unit's file ended in when it was read,
   * `packages/usb/test/touch/touch-power-read.test.ts`, which is why the reader trims. Any text, so a test can state another of the five
   * sources or something no driver names.
   */
  readonly powerstate?: string;
  /** Whether the test switch is on to begin with; off when absent. */
  readonly switchOn?: boolean;
  /** A remote whose switch does not take a write, for the test of a read back that says what was not written. */
  readonly switchIgnoresWrites?: boolean;
  /**
   * The files of the remote's resources folder, by name, each as the text the engine reads it as: a character per
   * byte. Absent means a remote with none.
   */
  readonly resources?: Readonly<Record<string, string>>;
  /**
   * The number byte of an answer's data packet, by its place in the answer from 0; the place modulo 64 when
   * absent. A unit was measured numbering one answer's packets upwards from `0x87`, so a long answer holds a data
   * packet whose number is the terminator's byte, `0xFE`.
   */
  readonly dataNumber?: (packet: number) => number;
}

export class FakeTouchRemote implements Transport {
  /** Every report that reached the remote, in order. */
  readonly sent: Uint8Array[] = [];
  /** Every line written into `/sys/hlapi`, in order, when answering. */
  readonly lines: string[] = [];
  /** Where a replay parted from the recording, if it did. */
  mismatch: string | undefined;
  /** How many recorded commands the replay served whole. */
  replayed = 0;
  /** With `listener`: every line the remote's cable listener acted on, in order. */
  readonly acted: string[] = [];
  /** Every open that arrived when answering, as the path, a space and the mode, refused ones included, in order. */
  readonly opened: string[] = [];

  /** Whether the test switch is on now: what a write to `/tde/enable` left, and what a read of it says. */
  switchOn: boolean;
  /** The values written to the switch, one per write that was closed, in order. */
  readonly switchWrites: string[] = [];

  /** The listener's announced number, and what it holds towards it. */
  private announced: number | undefined;
  private held = '';

  private readonly replies: Uint8Array[] = [];
  private nextHandle = 1;
  private open: { path: string; mode: string; handle: number; content: Uint8Array; written: number[] } | undefined;
  private chunk: { left: number; lastSequence: number; sawDone: boolean; text: number[] } | undefined;
  private replaying = false;
  private command = 0;
  private report = 0;

  private readonly options: FakeTouchRemoteOptions;

  constructor(options: FakeTouchRemoteOptions) {
    this.options = options;
    this.switchOn = options.switchOn ?? false;
  }

  async write(report: Uint8Array): Promise<void> {
    this.sent.push(Uint8Array.from(report));
    if (!this.replaying && this.options.replay !== undefined && report[0] === SERVICE && report[1] === FILE_OPEN
      && requestedPath(report) === '/sys/hlapi') {
      this.replaying = true;
    }
    if (this.replaying) {
      this.replayOne(report);
      return;
    }
    this.answerOne(report);
  }

  async read(): Promise<Uint8Array | undefined> {
    return this.replies.shift();
  }

  async close(): Promise<void> {}

  private replayOne(report: Uint8Array): void {
    const recorded = this.options.replay ?? [];
    const expected = recorded[this.command]?.request[this.report];
    if (expected === undefined || !sameBytes(expected, report)) {
      this.mismatch ??= `command ${this.command} report ${this.report}: sent `
        + `${Buffer.from(report.subarray(0, 12)).toString('hex')}, recorded `
        + `${expected === undefined ? 'nothing' : Buffer.from(expected.subarray(0, 12)).toString('hex')}`;
      throw new TransportError(`the replay parted from the recording at ${this.mismatch}`);
    }
    this.report += 1;
    const command = recorded[this.command]!;
    if (this.report === command.request.length) {
      this.replies.push(...command.reply);
      this.command += 1;
      this.report = 0;
      this.replayed += 1;
    }
  }

  private answerOne(report: Uint8Array): void {
    if (this.chunk !== undefined) {
      this.takePacket(report);
      return;
    }
    if (report[0] !== SERVICE) throw new TransportError('a data packet with no write command open');
    const command = report[1] as number;
    const sequence = report[2] as number;
    const echo = 0x80 | sequence;
    switch (command) {
      case 0x00:
        this.replies.push(padded([SERVICE, 0x00, echo, 0]));
        return;
      case FILE_OPEN: {
        const path = requestedPath(report) ?? '';
        const mode = strings(report)[1] ?? '';
        this.opened.push(`${path} ${mode}`);
        let content: Uint8Array;
        if (path === '/sys/sysinfo' && mode === 'R') content = Buffer.from(this.options.sysinfo, 'ascii');
        else if (path === '/tde/powerstate' && mode === 'R') content = Buffer.from(this.options.powerstate ?? 'usb\n', 'latin1');
        else if (path === '/tde/enable' && mode === 'R') content = Buffer.from(this.switchOn ? '1' : '0', 'ascii');
        else if ((path === '/sys/hlapi' || path === '/tde/enable') && mode === 'W') content = new Uint8Array(0);
        else if (path === '/sys/hlapi' && mode === 'R') {
          const line = this.lines.at(-1) ?? '';
          const text = line.startsWith(TOUCH_FILE_TRANSFER)
            ? this.transferAnswer(line)
            : (this.options.answer ?? ((): string => 'Response,{}'))(line);
          content = Buffer.from(text, 'utf8');
        } else {
          // The refusal every template checks: the sequence byte replaced by the error marker.
          this.replies.push(padded([SERVICE, FILE_OPEN, 0xff, 1, 1, 0x0b]));
          return;
        }
        const handle = this.nextHandle;
        this.nextHandle += 1;
        this.open = { path, mode, handle, content, written: [] };
        this.replies.push(padded([SERVICE, FILE_OPEN, echo, 2, 1, handle, 4, ...be32(content.length)]));
        return;
      }
      case FILE_WRITE: {
        const count = report[6] === 1 ? report[7] as number : ((report[7] as number) << 8) | (report[8] as number);
        this.chunk = { left: count - 1, lastSequence: -1, sawDone: false, text: [] };
        return;
      }
      case FILE_READ: {
        const open = this.open;
        if (open === undefined) throw new TransportError('a read with nothing open');
        this.replies.push(padded([SERVICE, FILE_READ, echo, 2, 1, open.handle, 1, 1]));
        let packet = 0;
        for (let at = 0; at < open.content.length; at += 62) {
          const part = open.content.subarray(at, Math.min(open.content.length, at + 62));
          this.replies.push(padded([this.options.dataNumber?.(packet) ?? packet % 64, part.length, ...part]));
          packet += 1;
        }
        this.replies.push(padded([READ_TERMINATOR]));
        return;
      }
      case FILE_CLOSE: {
        const open = this.open;
        if (open !== undefined && open.path === '/sys/hlapi' && open.mode === 'W') {
          // Through a buffer rather than a spread: a write of answers runs to hundreds of thousands of characters.
          this.lines.push(Buffer.from(open.written).toString('latin1'));
        }
        if (open !== undefined && open.path === '/tde/enable' && open.mode === 'W') {
          const value = Buffer.from(open.written).toString('latin1');
          this.switchWrites.push(value);
          if (this.options.switchIgnoresWrites !== true) this.switchOn = value.startsWith('1');
        }
        this.replies.push(padded([SERVICE, FILE_CLOSE, echo, 1, 1, open?.handle ?? 0]));
        this.open = undefined;
        return;
      }
      default:
        throw new TransportError(`the fake Touch does not answer command 0x${command.toString(16)}`);
    }
  }

  /** The answer to a file transfer line, in the long form's shape, as the class comment says. */
  private transferAnswer(line: string): string {
    const answer = (code: number, message: string, result: string | null): string =>
      `Response,${JSON.stringify({ errorMessage: message, mime: TOUCH_FILE_TRANSFER, result, errorCode: String(code) })}`;
    if (!this.switchOn) return answer(594, 'Cannot access this API in production mode', null);
    const file = /&file=([^&]*)/.exec(line)?.[1];
    if (file === undefined) return answer(595, 'file not specified', null);
    const held = this.options.resources?.[file];
    if (held === undefined) return answer(500, 'could not open the file', null);
    if (held.length === 0) return answer(598, 'Empty file', null);
    return answer(200, 'OK', held);
  }

  private takePacket(report: Uint8Array): void {
    const chunk = this.chunk!;
    if (report[0] === DONE_PACKET) {
      chunk.sawDone = true;
    } else {
      chunk.lastSequence = report[0] as number;
      this.open?.written.push(...report.subarray(2, 2 + (report[1] as number)));
      chunk.text.push(...report.subarray(2, 2 + (report[1] as number)));
    }
    chunk.left -= 1;
    if (chunk.left === 0) {
      if (this.options.listener === true && this.open?.path === '/sys/hlapi') this.listen(Buffer.from(chunk.text).toString('latin1'));
      const flag = chunk.sawDone ? 0xfe : 0x80 | chunk.lastSequence;
      this.replies.push(padded([SERVICE, FILE_WRITE, flag, 1, 1, this.open?.handle ?? 0]));
      this.chunk = undefined;
    }
  }

  /**
   * The cable listener's reading, one write command's text at a time, in the order its checks stand in
   * `clientConnection`: an announcement anywhere in the text sets the number and acts on nothing; a request
   * other than a write of answers clears a number left set; while a number is set and not reached the text is
   * added and nothing acts; once reached, what is held is acted on as one line; with no number set, the text
   * is a line of its own.
   */
  private listen(text: string): void {
    const announcement = /Content-Length: (\d+)/.exec(text);
    if (announcement !== null) {
      this.announced = Number(announcement[1]);
      this.held = '';
      return;
    }
    if (this.announced !== undefined && text.includes('vnd.logitech') && !text.includes('response?write')) {
      this.announced = undefined;
    }
    let line = text;
    if (this.announced !== undefined) {
      if (this.held.length < this.announced) {
        this.held += text;
        if (this.held.length < this.announced) return;
      }
      line = this.held;
      this.held = '';
      this.announced = undefined;
    }
    this.acted.push(line);
  }
}

/** One `/sys/hlapi` operation of a recording: the line written and every command it took. */
export interface RecordedOperation {
  readonly line: string;
  readonly commands: readonly Command[];
}

/**
 * The `/sys/hlapi` operations of a recording whose request the rail allows, and the announcements, in the
 * order they ran: from an open for writing of `/sys/hlapi` to the close after its answer was read. The
 * commands on other files in between, the identity file and the clock, are left out, which is what the
 * session does not send.
 */
export function operationsOf(fixture: string): RecordedOperation[] {
  const allowed = new Set([...TOUCH_READ_REQUESTS, ...TOUCH_SYNC_REQUESTS]);
  const out: { line: number[]; commands: Command[] }[] = [];
  let path: string | undefined;
  let current: { line: number[]; commands: Command[] } | undefined;
  for (const c of commands(records(fixture))) {
    const head = c.request[0]!;
    const command = head[1];
    if (command === FILE_OPEN) {
      path = requestedPath(head);
      if (path === '/sys/hlapi' && strings(head)[1] === 'W') {
        current = { line: [], commands: [] };
        out.push(current);
      }
    }
    if (path === '/sys/hlapi' && current !== undefined) {
      current.commands.push(c);
      if (command === FILE_WRITE) current.line.push(...payload(c.request.slice(1)));
    }
    // A close ends the file it closes; a ping or a reset after it belongs to no file.
    if (command === FILE_CLOSE) path = undefined;
  }
  return out
    .map((o) => ({ line: Buffer.from(o.line).toString('latin1'), commands: o.commands }))
    .filter((o) => TOUCH_ANNOUNCEMENT.test(o.line) || allowed.has(o.line.split('&')[0]!));
}

/** One entry of the pretend engine's queue, as the engine's queue holds one. */
export interface PretendQueued {
  readonly uri: string;
  readonly verb: string;
  readonly etag?: string;
  readonly resource?: string;
  pending: boolean;
}

/** One stored document of the pretend engine: its index entry's tag, and the document where the store holds a file. */
export interface PretendStored {
  etag?: string;
  document?: unknown;
}

export interface PretendTouchEngineOptions {
  /** The provisioning mode, 0 when absent. */
  readonly mode?: number;
  /** The account and remote numbers the provisioning read states. */
  readonly accountId?: string;
  readonly activeRemoteId?: number;
  /** The stored documents by the name the engine keeps them under: `ActivityList`, `ContentUser`, `CD_<key>`. */
  readonly stored?: Readonly<Record<string, PretendStored>>;
  /** What the queue holds to begin with. */
  readonly queued?: readonly Omit<PretendQueued, 'pending'>[];
  /** Whether a sync or a hand over is marked running. */
  readonly syncRunning?: boolean;
  /** The device list's devices, by id, and their profile keys, for a device favourites address. */
  readonly profileKeys?: Readonly<Record<string, string>>;
  /**
   * An answer to put in place of the engine's for a request, by the request's kind and how many of that kind came
   * before it: `put`, `request-list`, `response`, `confighash`, `provisioning`. A test of a failure point uses it.
   */
  readonly override?: (kind: string, nth: number, line: string) => string | undefined;
}

const PUT = 'vnd.logitech.proxy/vnd.logitech.resource?put';
const LIST = 'vnd.logitech.proxy/vnd.logitech.request?read';
const ANSWERS = 'vnd.logitech.proxy/vnd.logitech.response?write';
const HASH = 'vnd.logitech.harmony/vnd.logitech.harmony.engine?getconfighash';
const PROVISION = 'vnd.logitech.setup/vnd.logitech.account?getprovisioninfo';

/** An answer in the long form's shape. */
function response(mime: string, code: string, result: unknown = null, message = 'OK'): string {
  return `Response,${JSON.stringify({ errorMessage: message, mime, result, errorCode: code })}`;
}

/** The remote's URL encoder as its hand overs show it: a space as `+`, everything else as `encodeURIComponent`. */
function remoteUrlEncode(text: string): string {
  return encodeURIComponent(text).replace(/%20/g, '+');
}

/**
 * **A pretend Touch engine's store and queue**, the parts the read back reaches, answering as the production build
 * 4.15.330 is read to, `reference/architectures/harmony-touch/api/proxy.md`; hand its `answer` to `FakeTouchRemote`.
 * Each behaviour is the engine's function it stands for:
 *
 * * the parameters, `decodeParams`: split on `&`, the key the leading word, the value URL decoded, a key seen twice
 *   keeping the last value
 * * `getconfighash`, `createConfigHash`: 202 while a sync is marked running, else 200 with `result=` and the tags of
 *   the activity, device and protocol lists and the context, each where its file and tag exist, joined
 * * the provisioning read: the mode and the two numbers
 * * `proxy.resource?put` in modes 0 and 1, `processPutResource`: `requests` required, else 504; text decoded as JSON
 *   holding `requests`; each entry queued as a put first, replacing an entry of the same address; the stored name
 *   from the address as `getResourceName` gives it; the index entry given the entry's tag, a document saved only
 *   when the entry carries one; a configuration list's name kept in `reloads`; then the sync state reset; 204
 * * `proxy.request`, `processCommand`: a new session id unmarks every entry; every unmarked entry is marked and
 *   listed, a put with the stored document, JSON and then URL encoded as the remote's encoder writes it
 * * `proxy.response`: the answers walked from the last; a status of 400 to 599 but a user favourites 404 empties
 *   the queue; any other takes the entry of that address out of the queue and runs nothing for a put
 *
 * In modes 3 and 4 the put is a hub's and is not modelled: it answers 500.
 */
export class PretendTouchEngine {

  readonly stored: Map<string, PretendStored>;
  readonly queue: PretendQueued[];
  /** Every name a put reloaded, in order. */
  readonly reloads: string[] = [];
  /** Every request's kind, in order, for a test to read what was asked. */
  readonly asked: string[] = [];
  syncRunning: boolean;

  private readonly options: PretendTouchEngineOptions;
  private lastSessionId: string | undefined;
  private readonly counts = new Map<string, number>();

  constructor(options: PretendTouchEngineOptions = {}) {
    this.options = options;
    this.stored = new Map(Object.entries(options.stored ?? {}).map(([k, v]) => [k, { ...v }]));
    this.queue = (options.queued ?? []).map((q) => ({ ...q, pending: false }));
    this.syncRunning = options.syncRunning ?? false;
  }

  /** The engine's parameters of a line, `decodeParams`. */
  static params(line: string): Map<string, string> {
    const amp = line.indexOf('&');
    const out = new Map<string, string>();
    if (amp < 0) return out;
    for (const pair of line.slice(amp + 1).split('&').filter((p) => p.length > 0)) {
      const key = /^[A-Za-z0-9.]+/.exec(pair)?.[0];
      if (key !== undefined) out.set(key, decodeURIComponent(pair.slice(key.length + 1).replace(/\+/g, ' ')));
    }
    return out;
  }

  /** The stored name of an address, `getResourceName`, or the picture branch's for any other address. */
  nameOf(uri: string): string {
    if (uri.startsWith('harmony://')) return /.*\/([A-Za-z0-9]+)\?*.*/.exec(uri)?.[1] ?? '';
    if (uri.startsWith('content://1.0/user')) return 'ContentUser';
    if (uri.startsWith('content://1.0/device')) {
      const id = /\/([0-9]*)-/.exec(uri)?.[1] ?? '';
      return `CD_${this.options.profileKeys?.[id] ?? id}`;
    }
    if (uri.startsWith('content://1.0/service')) return `CS_${/service\/(.*)/.exec(uri)?.[1] ?? 'nil'}`;
    return `picture:${uri}`;
  }

  /** The answer to one line written into `/sys/hlapi`; hand it to `FakeTouchRemote`'s `answer`. */
  readonly answer = (line: string): string => {
    const name = line.split('&')[0] ?? '';
    const kind = name === PUT ? 'put'
      : name === LIST ? 'request-list'
        : name === ANSWERS ? 'response'
          : name === HASH ? 'confighash'
            : name === PROVISION ? 'provisioning'
              : line.startsWith('Content-Length: ') ? 'announcement' : 'other';
    const nth = this.counts.get(kind) ?? 0;
    this.counts.set(kind, nth + 1);
    this.asked.push(kind);
    const replaced = this.options.override?.(kind, nth, line);
    if (replaced !== undefined) return replaced;
    switch (kind) {
      case 'announcement':
        return 'Response,{"result":null,"errorCode":200}';
      case 'confighash':
        return this.syncRunning ? response(name, '202', null, 'sync in progress') : response(name, '200', `result=${this.hash()}`);
      case 'provisioning':
        return response(name, '200', {
          accountId: this.options.accountId ?? '1',
          activeRemoteId: this.options.activeRemoteId ?? 2,
          mode: this.options.mode ?? 0,
        });
      case 'put':
        return this.put(name, line);
      case 'request-list':
        return this.list(name, line);
      case 'response':
        return this.respond(name, line);
      default:
        return response(name, '500', null, 'Invalid command no handler');
    }
  };

  /** The tags `getconfighash` joins. */
  hash(): string {
    return ['ActivityList', 'DeviceList', 'ProtocolList', 'Context']
      .map((n) => this.stored.get(n))
      .filter((s) => s !== undefined && s.document !== undefined && s.etag !== undefined)
      .map((s) => (s!.etag as string).replace(/"/g, ''))
      .join('');
  }

  private put(name: string, line: string): string {
    const mode = this.options.mode ?? 0;
    if (mode === 3 || mode === 4) return response(name, '500', null, 'a hub\'s put, not modelled');
    const requests = PretendTouchEngine.params(line).get('requests');
    if (requests === undefined) return response(name, '504', null, 'Insufficient arguments');
    let entries: unknown;
    try {
      entries = (JSON.parse(requests) as { requests?: unknown }).requests;
    } catch {
      return response(name, '500', null, 'Server error: handler failed');
    }
    if (!Array.isArray(entries)) return response(name, '500', null, 'Server error: handler failed');
    for (const entry of entries as { uri: string; etag?: string; resource?: unknown }[]) {
      const at = this.queue.findIndex((q) => q.uri === entry.uri);
      if (at >= 0) this.queue.splice(at, 1);
      this.queue.push({ uri: entry.uri, verb: 'put', ...(entry.etag === undefined ? {} : { etag: entry.etag }), pending: false });
      const stored = this.nameOf(entry.uri);
      const held = this.stored.get(stored) ?? {};
      const next: PretendStored = { ...(entry.etag === undefined ? {} : { etag: entry.etag }) };
      if (entry.resource !== undefined) next.document = entry.resource;
      else if (held.document !== undefined) next.document = held.document;
      this.stored.set(stored, next);
      if (entry.uri.startsWith('harmony://')) this.reloads.push(stored);
    }
    this.syncRunning = false;
    return response(name, '204', null);
  }

  private list(name: string, line: string): string {
    const sessionId = PretendTouchEngine.params(line).get('sessionId');
    if (sessionId !== this.lastSessionId) {
      for (const q of this.queue) q.pending = false;
      this.lastSessionId = sessionId;
    }
    const requests = [];
    for (const q of this.queue) {
      if (q.pending) continue;
      q.pending = true;
      const resource = q.verb === 'put'
        ? remoteUrlEncode(JSON.stringify(this.stored.get(this.nameOf(q.uri))?.document ?? null))
        : q.resource;
      requests.push({
        uri: q.uri,
        verb: q.verb,
        ...(q.etag === undefined ? {} : { etag: q.etag }),
        ...(resource === undefined ? {} : { resource }),
      });
    }
    return response(name, '200', JSON.stringify({ requests }));
  }

  private respond(name: string, line: string): string {
    const text = PretendTouchEngine.params(line).get('responses');
    let answers: { uri: string; statusCode?: unknown }[];
    try {
      answers = (JSON.parse(text ?? '') as { responses: { uri: string; statusCode?: unknown }[] }).responses;
    } catch {
      return response(name, '598', null, 'Failed to decode json');
    }
    for (const answer of [...answers].reverse()) {
      const status = String(answer.statusCode);
      const refused = status >= '400' && status < '600' && !(status === '404' && answer.uri.includes('content://1.0/user'));
      if (refused) {
        this.queue.splice(0, this.queue.length);
        return response(name, '200', null);
      }
      const at = this.queue.findIndex((q) => q.uri === answer.uri);
      if (at >= 0) this.queue.splice(at, 1);
    }
    return response(name, '200', null);
  }

}
