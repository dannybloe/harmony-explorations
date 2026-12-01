/**
 * Learning an infrared code over the file protocol, the Harmony 300 and 350's: the four requests of the session and
 * how their answers are told, as a `LearnDialect` that `runLearnSession` runs. The session in between, its waiting,
 * its stop and a channel that fails, is `learn.ts`'s and is not written again here.
 *
 * **What the remote does**, read in the Harmony 350's application 1.4 and in the Harmony 300's build of it, whose
 * routines here sit at the same addresses below `0x11356` and ten bytes lower above `0x11A90`,
 * `reference/usb-protocol/file-protocol.md`, "Learning a code", and held by `test/write/filelearn.test.ts`, whose
 * header carries the addresses:
 *
 * 1. **The open of `/ir/ir_cap` starts nothing.** It opens a handle on the one row of the file table stored as a
 *    stream, and its answer is an ordinary open's, the handle at offset 5.
 * 2. **The first read of that handle starts the session**, after its reply has been queued: the reply carries the
 *    protocol's own sequence byte at offset 2, and the session's counter is then set from that byte so that the first
 *    learn report carries its high nibble plus one, `firstFileLearnSequence`. From then on the remote sends the
 *    command protocol's `0x90` learn reports of its own accord, from the same capture and the same report builder as
 *    the Harmony 650's 0.2 with their data moved.
 * 3. **Device control `0x06` with the parameter `0x06` on that handle stops it**, answered `0xF0 0x70` and nothing
 *    else, the stop's answer of the command protocol.
 * 4. **The close** is an ordinary close.
 *
 * **Why a dialect and not a session of its own.** The session's rules, judging a request before it is written, the
 * wait for a press, the listen after it, the stop sent whatever happened and nothing sent after a channel fails, are
 * the same rules over other bytes, and two copies of them would drift. So this module says which bytes and nothing
 * else.
 *
 * **The dialect is not permission to send.** The open of `/ir/ir_cap` is not on `INERT_PATHS` and device control is
 * not a read, so the transport `openFileBasedRemote` returns refuses both as reads. They pass only by the guard's
 * learn route, `onTheFileLearnRoute`, once `runFileLearnSession` below has judged each by `assertFileLearnAllowed` and
 * authorised exactly its bytes, with both of the learn's switches set; a session run over that transport any other
 * way ends at the guard's refusal of the open, before the remote is sent anything. Against a fake transport the
 * dialect runs with no rail, which is how it is tested.
 */
import {
  FILE_CLOSE,
  FILE_DEVCTRL,
  FILE_OPEN,
  FILE_READ,
  FILE_SERVICE,
  OFFSET_COMMAND,
  OFFSET_HANDLE,
  OFFSET_SEQUENCE,
  OFFSET_SERVICE,
  REPLY_ERROR,
  encodeFileRequest,
} from './filepipe.ts';
import { authoriseReport } from './authorise.ts';
import { readFile, readSysInfo } from './filepipe.ts';
import { LearnError, runLearnSession } from './learn.ts';
import type { LearnChannel, LearnDialect, LearnOptions, LearnSession } from './learn.ts';
import { assertFileLearnAllowed, type FileLearnPermission } from './rails.ts';
import type { Transport } from './transport.ts';

/** The capture file, the one row of the Harmony 300 and 350's file table stored as a stream. */
export const LEARN_FILE_PATH = '/ir/ir_cap';

/**
 * The device control parameter that ends a session on the capture file's handle, which Logitech's client sends and
 * the firmware answers `0xF0 0x70` on that row alone.
 */
export const LEARN_FILE_STOP = 0x06;

/**
 * The sequence the first learn report carries after a read whose reply carried `readReplySequence` at offset 2.
 *
 * **The counter is the protocol's own**, the byte every reply carries at offset 2. When the read starts the session
 * the firmware keeps that byte's high nibble and sets its low nibble, the missed count, to `0xF`; then, as after any
 * first read, it adds one, which carries into the high nibble and leaves the missed count at 0, and a result past
 * `0xBF` becomes `0x80`. Every report after the first adds `0x10`. So a reply carrying `0x80` puts 9 on the first
 * report, and one carrying `0xB0` to `0xBF` puts 8 on it.
 */
export function firstFileLearnSequence(readReplySequence: number): number {

  let next = ((readReplySequence & 0xf0) + 0x10) & 0xff;

  if (next > 0xbf) next = 0x80;

  return next >> 4;

}

/** Whether a report is the file protocol's reply to `command`, and not its error marker. */
function isReplyTo(report: Uint8Array, command: number): boolean {
  return report[OFFSET_SERVICE] === FILE_SERVICE
    && report[OFFSET_COMMAND] === command
    && report[OFFSET_SEQUENCE] !== REPLY_ERROR;
}

/**
 * The file protocol's learn session as a `LearnDialect`, one for each session, since it keeps the handle the open
 * answered and the sequence the read's reply gave.
 *
 * * start learn is the open of `/ir/ir_cap` with mode `R`, answered by an open's reply that is not the error marker;
 *   its handle goes into every later request.
 * * the start is a read of the handle asking for no packets, as Logitech's client asks; the read's reply is taken
 *   aside and gives the first report's sequence, and the learn reports follow it.
 * * the stop is device control `0x06` with `0x06` on the handle, answered `0xF0 0x70`.
 * * stop learn is the close of the handle, answered by a close's reply.
 *
 * A request that needs the handle before the open has answered throws `LearnError`; the session never asks for one
 * then, since an open unanswered ends it.
 */
export function fileLearnDialect(): LearnDialect & { handle(): number | undefined } {

  let handle: number | undefined;
  let firstSequence: number | undefined;

  const onHandle = (request: (open: number) => Uint8Array) => (): Uint8Array => {
    if (handle === undefined) throw new LearnError('the capture file has no handle: its open was not answered');

    return request(handle);
  };

  return {
    enter: {
      request: () => encodeFileRequest(FILE_OPEN, [
        { kind: 'string', value: LEARN_FILE_PATH },
        { kind: 'string', value: 'R' },
      ]),
      answers: (report) => {
        if (!isReplyTo(report, FILE_OPEN)) return false;

        handle = report[OFFSET_HANDLE] as number;

        return true;
      },
    },
    start: onHandle((open) => encodeFileRequest(FILE_READ, [
      { kind: 'byte', value: open },
      { kind: 'byte', value: 0 },
    ])),
    stop: onHandle((open) => encodeFileRequest(FILE_DEVCTRL, [
      { kind: 'byte', value: open },
      { kind: 'byte', value: LEARN_FILE_STOP },
    ])),
    leave: {
      request: onHandle((open) => encodeFileRequest(FILE_CLOSE, [{ kind: 'byte', value: open }])),
      answers: (report) => isReplyTo(report, FILE_CLOSE),
    },
    // The read's reply, the first report after the start: it carries the sequence the learn reports run on from. A
    // read refused is not taken aside, so it is kept with the reports nobody expected and no report follows it.
    aside: (report) => {
      if (!isReplyTo(report, FILE_READ)) return false;

      firstSequence ??= firstFileLearnSequence(report[OFFSET_SEQUENCE] as number);

      return true;
    },
    firstSequence: () => firstSequence,
    handle: () => handle,
  };

}

/**
 * What a learn over the file protocol is judged on, read off the remote behind `transport`: the identity file and
 * `/sys/guid`, both reads, with the unit the caller names beside them. A learn of several sessions reads them once,
 * before the first, and judges every session's reports against them, as `learnAgreedCode` reads and judges a remote
 * once.
 */
export async function readFileLearnFacts(
  transport: Transport,
  permittedUnit: Uint8Array,
): Promise<FileLearnPermission> {

  const sysinfo = await readSysInfo(transport);
  const guid = await readFile(transport, '/sys/guid');

  return {
    sysinfo,
    guid,
    permittedUnit,
  };

}

/**
 * One session over the file protocol on the remote behind `transport`, judged against `facts` as read by
 * `readFileLearnFacts`: each of its four reports judged by `assertFileLearnAllowed` and authorised for the guard
 * before it is written. A refusal of the open is thrown as it came, nothing having been sent that is not a read.
 */
export async function runFileLearnSession(
  transport: Transport,
  facts: FileLearnPermission,
  options: Omit<LearnOptions, 'dialect' | 'learnEntries'> = {},
): Promise<LearnSession> {

  const dialect = fileLearnDialect();

  const channel: LearnChannel = {
    check: (report) => assertFileLearnAllowed(facts, report, dialect.handle()),
    write: async (report) => {
      authoriseReport(transport, report);
      await transport.write(report);
    },
    read: (timeoutMs) => transport.read(timeoutMs),
  };

  return runLearnSession(channel, { ...options, dialect });

}

/**
 * One learn over the file protocol on the remote behind `transport`, the transport `openFileBasedRemote` returned: the
 * identity file and `/sys/guid` read, then the session, each of its four reports judged by `assertFileLearnAllowed`
 * and authorised for the guard before it is written. A refusal of the open is thrown as it came, nothing having been
 * sent that is not a read.
 */
export async function learnOverFile(
  transport: Transport,
  permittedUnit: Uint8Array,
  options: Omit<LearnOptions, 'dialect' | 'learnEntries'> = {},
): Promise<LearnSession> {

  const facts = await readFileLearnFacts(transport, permittedUnit);

  return runFileLearnSession(transport, facts, options);

}
