/**
 * Learning a code over the command protocol: the reader of a learn report, the capture the reports make, the
 * session that sends the two requests, and the run a bench script calls, all against a fake transport.
 *
 * **Nothing here has met a remote.** The session's two requests are not reads: `assertLearnAllowed` judges each before
 * `HarmonyRemote` authorises it, and the transport `openHarmony` returns refuses any it did not authorise. The last
 * tests hold the refusal in the shipped state; `learnrail.test.ts` holds the rail with its switches set.
 *
 * ## The reading the code leans on
 *
 * Read in the Harmony 650's 0.2 build, `650-0.2-code-base0x9000-bench.bin` at base `0x9000`, which is the Harmony
 * 600's 0.2 byte for byte over every range below: the capture from `0x09010` to `0x094A4`, the command layer from
 * `0x0BC00` to `0x0D2A0`, the main loop and the session's loop from `0x14FB8` to `0x151B6`, the timed wait at
 * `0x14E22`, the report arm from `0x154DC`, the USB service from `0x15740` and the leading list's lookup from
 * `0x0F32C` to `0x0F3D0`. Near the action queue, `0x0E40A` to `0x0E776`, the two differ in three call targets, at
 * `0x0E702`, `0x0E716` and `0x0E72A`, of a routine the restart command's path does not take. The 0.4, 0.5, 2.5 and
 * 2.8 builds are not read for any of it but the restart command's arm. Checked before the work started: the reference's learning section and its sources,
 * Logitech's MyHarmony client (the learn template of skin 66 and its teach parser),
 * and the firmware. `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code", states the facts.
 *
 * * **The bracket.** The command entry at `0x0BC74` masks the command and takes the escape first, at `0x0BCC2`;
 *   then it gates on the command state `0x1C1` at `0x0BD16`. State 5 goes to `0x0C538`, one comparison with
 *   `0x80`, which sets state 6; anything else there, and any command in a state other than 0, 2 and 5, reaches
 *   `0x0C552`, which clears the state and sets the error byte `0x1CD` because the recognised flag `0xD02` is
 *   clear, and sends no answer. `0x70`'s handler, `0x0C21C`, sets state 5, clears the two buffers' status and
 *   length at `0x600`, `0x601`, `0x642` and `0x643`, sets the toggle `0x684` and answers nothing. States 6 and 7
 *   share the executor `0x0CA62`, which sets 7 and answers `0xF0 0x70`, and the routine run once an answer has
 *   gone, `0x0D1E8`, clears the state for 7. A `0x80` in the idle state is not in the idle table and is dropped at
 *   `0x0C552` with no answer, which is why `runLearnSession` treats an unanswered stop as a session already over.
 * * **The report.** The one appender, `0x0926E`, does nothing unless the state is 5; it opens a buffer with status
 *   1, `0x90` and the sequence from `0x1CC`, which it advances by `0x10`, appends each word high byte first, and
 *   counts a buffer full once its length reaches `0x3D`, thirty words. Finding no buffer free, `0x093E8`, it adds
 *   one to `0x1CC`'s low nibble, up to 15, and sets `0x0C3`, so the next word is dropped too. `0x1CC` is cleared by
 *   every command at `0x0C560`, so a session's first report carries sequence 0. The arm at `0x154DC` hands the
 *   endpoint any buffer with status 1 while the state is 5, and `0x1552E` writes the payload length into the
 *   report's last byte.
 * * **The words.** Timer3 is set at `0x1A024` to `0xAC`, the instruction clock over four, and is `CCP2`'s capture
 *   clock: the code at `0x09086` subtracts the capture register from `TMR3` directly. The first flash after the
 *   session opened is measured edge by edge in the interrupt at `0x09400` while `0x0C6` is clear, and at its end,
 *   `0x091C2`, three words go out: the second edge less the first, the last edge less the first, and the count of
 *   edges after the first, or `0x0CB` twice and 1 where that count is 0; then `0x0C6` is set, and only `0x090F4`,
 *   inside the arm the session's loop runs as it is entered, clears it, below. Every later flash pushes, as it starts, the 24 bit time since
 *   the start of the flash before, `0x09122` to `0x09170`, and as it ends, `0x09242`, its last edge less its first.
 *   A time's bits above sixteen are spelt at `0x09010` and `0x09138` as `0x8000`, `0x0000`, `0x8000`, `0x0000`
 *   per 65536, and `0x09010` also runs on every pass while no flash is under way, so the quiet after a code is
 *   sent as such pieces and its last part is never sent.
 * * **The end of a flash.** The start up calls `0x090C2`, which reads a byte at `0x01F480` through `0x1945A`, takes
 *   15 where it reads `0xFF`, and keeps four times it in `0x0CB`; a flash ends once the time since its last edge
 *   passes `0x0CB` microseconds, compared at `0x0905E` and in the interrupt at `0x09486`. So with the byte unset a
 *   carrier slower than one cycle in 60 microseconds has no flash longer than a cycle, which is
 *   `LONGEST_PERIOD_US`. What memory `0x01F480` names is not read.
 *
 * * **The session's own loop.** The main loop, `0x14FC6` to `0x150D8`, is the one that runs the configuration's
 *   interpreter, `0x0E73A`, called at `0x14FDA` and from nowhere else. At `0x15080` it sets the top level mode `0x740`
 *   to 1 whenever the command state is 5, so every `0x70` hands the remote to mode 1, `0x150EC`: it clears two
 *   flags, calls `0x11654`, drives port G's bit 3 low as an output, runs a hundred rounds of the timed wait `0x14E22`
 *   with ten in `0x741`, serving the host through `0x155F2` in each, and only then calls the arm `0x090EC`, which
 *   clears `0x0C6` among the capture's state and enables the capture. Every pass runs the capture's step `0x09108`
 *   and, when that returns 0, the USB service. It leaves through `0x0BC22`, which clears the command state, when port
 *   B's bit 1 reads low or `0x6E3` is set while `UCON`'s suspend bit is, and otherwise at `0x1515A` once the command
 *   state is 0; leaving, it disarms the capture, `0x09266`, sets bit 3 back high as an input and clears `0x740`. So
 *   the three opening words open every session, which the bench Harmony 650 showed before this was read, and a press
 *   before the hundred rounds are over is not heard from its start. The timed wait loads a software timer that the
 *   code reaches through an indirect address, so how long a round lasts is not read, and what the pin drives is not
 *   read either: it is driven elsewhere only by the `READ_MISC` path at `0x0CC16` and the averaging analogue read at
 *   `0x11810`.
 * * **The restart command around a session.** Logitech's client sends `WRITE_MISC` selector `0x0A` with entry point 7
 *   before `0x70`, checking one report of `0xF0 0xA0`, and with entry point 8 after `0xF0 0x70`, reading until
 *   `0xF0 0xA0`; its packet builder puts the payload's length in the first byte's low nibble, so the bytes on the
 *   wire are `A3 0A 07 00` and `A3 0A 08 00`, which `encodeRequest` builds too. The parse at `0x0C2CE` reads the
 *   selector into `0xD5D`, the entry point into `0xD5F` and the type into `0xD5E`, and sets state 9; the selector
 *   chain sends `0x0A` to the arm `0x0C3AC`, which acts for 7, 8, 5, 9 and 10, sets state `0x0B` and queues `3F B0xx`
 *   and `07 FFF4` through `0x0E650`. The interpreter, in the main loop alone, runs the first through the band at
 *   `0x0EE36` and `0x0F35C` into the leading list's lookup `0x0F32C`, bounded by the list's count, and the second
 *   moves `0x0B` to `0x0C`, which state 9's executor answers `0xF0 0xA0`; the routine run once an answer has gone,
 *   `0x0D1E8`, whose chain returns at once for states `0x0B`, 2, `0x20`, 5 and 6 and clears 7, 9 and `0x0C` among the
 *   rest, clears it and sets the error byte as for any answered command, so the `0x70` after it meets the idle state. The leading list of every
 *   build of ours, `buildWiring`'s `lead`, and of Logitech's compiles of skins 66, 71, 72 and 73 holds `7E` mode 10,
 *   "Ready to learn", at 7 and `7F` list 5, `learned`, at 8, which enters "Command Received" and starts the three
 *   second timer back to "USB Connected"; read off the configuration last written to the bench Harmony 650 and a
 *   Logitech compile of it, both eleven entries. **Nothing on that path touches the session**: of the variables a
 *   session depends on, every writer was enumerated. `0x740` is written only in the main loop, at `0x14FB8`,
 *   `0x1508C`, `0x15098`, `0x150D6` and `0x151B2`; `0x1C1` only in the command layer, `0x0BC24` to `0x0D264`, and
 *   `0x0BC22` is called only at start, `0x14E64`, and from mode 1's way out, `0x15152`; the restart flag `0x1FF` only
 *   by the escape, `0x0BD00`, and cleared at `0x19350`; `0x0C6` only at `0x090F4`; the arm `0x090EC` and the disarm
 *   `0x09266` only from mode 1. So start learn prepares nothing of the receiver.
 * * **Stop learn after `0xF0 0x70`, never before.** Mode 1 never runs the interpreter and leaves only at state 0, so a
 *   stop learn arriving while it ran would leave the state at `0x0B` with no answer, the remote held there until the
 *   cable or the escape's `0x01`. The answer to `0x80` is handed to the endpoint at `0x15774` and `0x0D1E8` clears
 *   the state right after it, at `0x15780`, inside the USB service mode 1 calls, and mode 1 tests the state at
 *   `0x1515A` as that call returns: a host's request comes a USB frame after the answer at the soonest. So the session
 *   sends stop learn only after it has read `0xF0 0x70`, or after the stop went unanswered, which by the reading means
 *   the session had ended some other way and the state is 0.
 *
 * Logitech's client reads the same words with two differences: it takes the first flash as the span less one
 * cycle, and it subtracts the flash before from every word that opens a flash, pieces included. The test of a
 * long pause below computes its reading beside ours as the control.
 *
 * ## The other builds, read for the same session
 *
 * **How they were read.** Every routine above was located in each other build by the shape of its instructions, the
 * mnemonic with every literal and bit number kept and every data address, branch target and bank select left out,
 * and then walked beside the 0.2 routine instruction by instruction, every data address paired with the one in the
 * same place. A build reads the same where the two walks run to the end in step and the pairing is one to one, no 0.2
 * address meeting two of the other build's. A shape alone could match a routine that does something else with other
 * variables; the one to one pairing over the whole capture, the bracket and the session's loop is what rules that out.
 *
 * * **The Harmony 700's 2.5**, the first 71552 bytes of the staging read: the capture at the same addresses,
 *   `0x09010` to `0x094A4`, its arm `0x090EC`, step `0x09108`, disarm `0x09266` and appender `0x0926E` too; `0x70`'s
 *   handler at `0x0C21C`, the state 5 chain at `0x0C538`, the stop's executor at `0x0CA64` and the routine run once an
 *   answer has gone at `0x0D1FA`; the session's loop at `0x153EE`, calling the arm at `0x1541E`; the report arm at
 *   `0x157DE`. Its command state is `0x1C1` and its sequence `0x1CC`, as on 0.2; the top level mode is `0x754`, the
 *   flag of the opening words `0x0CD` and the threshold `0x0D2`. The mode is written only in the main loop, `0x152C6`
 *   to `0x154B4`, the flag only at `0x090F4`, and the command state only in the command layer, `0x0BC24` to `0x0D276`.
 * * **The Harmony 700's 2.8**, the package's image: the capture at the same addresses again; `0x70`'s handler at
 *   `0x0C2B2`, the state 5 chain at `0x0C5D4`, the executor at `0x0CB20`, the routine after an answer at `0x0D384`;
 *   the session's loop at `0x1638C`, calling the arm at `0x163BC`; the report arm at `0x16E56`. Command state `0xEC9`,
 *   sequence `0xED4`, top level mode `0x3A5`, flag `0x321`, threshold `0x326`, the capture's state `0x0BE` to `0x0CE`
 *   of 0.2 moved to `0x319` to `0x329`. The mode is written only in the main loop, `0x16250` to `0x16454`, the flag
 *   only at `0x090F4`, the command state only in the command layer, `0x0BCAE` to `0x0D400`, and its clearer `0x0BCAC`
 *   is called only from the start, `0x160EA`, and from the session loop's way out, `0x163F2`.
 * * **The Harmony 665's 0.5 and the Harmony 650's 0.4**, which hold every routine here at the same addresses: the
 *   capture at the same addresses again; `0x70`'s handler at `0x0C2B2`, the state 5 chain at `0x0C5D4`, the executor
 *   at `0x0CB1E`, the routine after an answer at `0x0D372`; the session's loop at `0x1613A`, calling the arm at
 *   `0x1616A`; the report arm at `0x16C04`. Command state `0xEC9`, sequence `0xED4`, top level mode `0x399`, flag
 *   `0x1F2`, threshold `0x1F7`. On 0.5 the mode is written only in the main loop, `0x16006` to `0x16202`, the flag only
 *   at `0x090F4` and the command state only in the command layer, `0x0BCAE` to `0x0D3EE`.
 *
 * In all four the session's loop drives port G's bit 3 low, runs the hundred rounds of the timed wait with ten in its
 * count, arms the capture and leaves on port B's bit 1, the suspend, or the command state at 0, as 0.2's does; the
 * threshold is read from the same address, `0x01F480`, with 15 where it reads `0xFF`; Timer3 is set `0xEC` with bit 3
 * set and bit 6 cleared after it, `0xAC`, as on 0.2; and the stop is answered `0xF0 0x70`. **One routine differs in
 * its instructions and not in what it does**, on two of them: the 2.5 and 2.8 report arm clears the bytes past the payload one at a
 * time up to the 63rd where 0.2's counts down from 64, and writes the payload length into the report's last byte and
 * 64 into the endpoint's count as 0.2's does, from the same two buffers at `0x600` and `0x642` and the toggle `0x684`;
 * the 0.4 and 0.5 report arm is 0.2's instructions. Logitech's client gives the 700, skin 66, its template, and the
 * 600, 650 and 665 the same one, `reference/usb-protocol/commands.md`.
 *
 * ## The Harmony One's 3.4, the same session on another platform
 *
 * Read in `one-3.4-code-base0x20000.bin` at base `0x20000`, the same way, and by hand where the walk stops.
 *
 * * **The capture.** `0x2B430` to `0x2B68C` is 0.2's `0x09010` to `0x0926C` instruction for instruction, every data
 *   address paired one to one, the capture's state `0x0BE` to `0x0CE` at `0x238` to `0x248`: the pieces of a long
 *   time, the threshold, the arm, the step, the first flash's three words and every later flash's two. The arm,
 *   `0x2B50C`, clears the flag of the opening words, `0x240`, its only writer, and enables the capture at `0x2B46C`; the
 *   threshold, `0x2B4E2`, reads the byte at `0x01F480` through `0x2CA58`, takes 15 where it reads `0xFF` and keeps four
 *   times it. The appender, `0x2B68E`, returns unless the command state `0x284` is 5, opens a buffer with status 1,
 *   `0x90`, the sequence `0x28C` advanced by `0x10` and the word, its length 4, adds two per word and moves on once
 *   the length reaches `0x3D`; finding no buffer free, `0x2B802`, it adds one to the sequence's low nibble up to 15 and
 *   drops the next word too. So a report carries the payload length two more than twice its words, as on 0.2.
 *   Timer3 is set `0xEC` at `0x2E26C` and then bit 3 set and bit 6 cleared, `0xAC`, as on 0.2, and the One's core runs
 *   at the 4 MIPS its carrier arithmetic gives, `reference/remotes/harmony-one/hardware.md`, so a word is a microsecond.
 * * **The bracket.** The escape is taken first, at `0x2642E`, its `0x01` clearing the state with no answer; the
 *   state is dispatched at `0x26474`. `0x70`'s handler, `0x26556`, sets state 5 and clears the two buffers and sets
 *   the toggle as 0.2's does. The state 5 chain, `0x267CA`, takes `0x80` alone and sets state 6; anything else falls to
 *   `0x267E4`, which clears the state and sets the error byte `0x28B` with no answer. The executor's chain at `0x2693E`
 *   sends states 6 and 7 to `0x26C78`, which sets 7 and answers `0xF0 0x70`, and the routine run once an answer has
 *   gone, `0x26DC4`, clears state 7 and sets the error byte at `0x26E08`. The sequence is cleared for every command, at
 *   `0x267F2`. The command state is written only in the command layer, `0x26368` to `0x26C7C`, and its clearer
 *   `0x26366` is called only from the start, `0x28A26`, and from the session loop's way out, `0x28D0E`.
 * * **The session's own loop.** The main loop sets the top level mode `0x315` to 1 whenever the command state is 5,
 *   `0x28C26`, and the mode is written nowhere but the main loop. Mode 1, `0x28CAC`, drives port B's bit 6 low, runs a
 *   hundred rounds of the timed wait `0x289E6` with ten in its count, serving the host through `0x20072` in each, calls
 *   the arm, and then runs the capture's step `0x2B528` and the USB service; it leaves through the clearer when port A's
 *   bit 4 reads high or the USB module is suspended, and otherwise once the command state is 0, disarming the capture
 *   at `0x2B686` and letting port B's bit 6 go. So the three opening words open every session here too.
 * * **The restart command answers and does nothing.** `WRITE_MISC`, `0x26626`, sets state 9, whose executor at
 *   `0x26CC6` answers `0xF0 0xA0`; selector `0x0A`, `0x2670C`, sets the handled flag alone, so start learn and stop
 *   learn are answered at once and bring up no screen. Logitech's template for skin 54 sends them anyway and sends a
 *   two byte `0xB2 0x00` before stop learn, which this session does not send; nothing in the firmware read needs it.
 *
 * **What differs from 0.2 is the pins, the way out and the restart command**: port B's bit 6 for port G's bit 3, port
 * A's bit 4 reading high for port B's bit 1 reading low, the suspend without 0.2's second flag, and the restart command
 * that does nothing. The host's half is the same four requests and the same reports, so `runLearnSession` and
 * `captureOfReports` serve the One unchanged; what a learn run needs is to open the remote as architecture 12, which
 * `LEARN_UNITS` now states per unit.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { HarmonyRemote, RailError, TransportError } from '../../src/index.ts';
import {
  CALIBRATION_TOLERANCE,
  LearnError,
  captureOfReports,
  commandLearnDialect,
  decodeLearnReport,
  isLearnStopAnswer,
  runLearnSession,
} from '../../src/learn.ts';
import type { LearnReport } from '../../src/learn.ts';
import { ADOPTED_LEARN_MODELS, LEARN_UNITS, LearnRunRefused, learnOneCode } from '../../src/learnrun.ts';
import { guardMutations, payloadLengthForNibble } from '../../src/internal.ts';
import { readVersion } from '../../src/protocol.ts';
import {
  ARCHITECTURES_WITH_A_FILE_LEARN_TARGET,
  ARCHITECTURES_WITH_A_LEARN_TARGET,
  ARCHITECTURES_WITH_A_TOUCH_LEARN_TARGET,
  LEARN_READ_ON,
  TOUCH_LEARN_SKINS,
} from '../../src/rails.ts';
import {
  startCaptureRequest,
  startLearnEntryRequest,
  stopCaptureRequest,
  stopLearnEntryRequest,
} from '../../src/writes.ts';
import {
  EDGES,
  FIRST_CYCLE,
  GONE_ON_READ,
  GONE_ON_WRITE,
  NEC,
  OTHER_UNIT,
  PIECE,
  QUICK,
  UNIT,
  learnReport,
  learner,
  reportsOf,
  streamOf,
} from '@freeharmony-sdk/testkit/fake-learner';

const decoded = (reports: readonly Uint8Array[]): LearnReport[] => reports.map(decodeLearnReport);

// ---------------------------------------------------------------------------------------------------
// The report and the capture
// ---------------------------------------------------------------------------------------------------

test('a learn report is read by the length in its last byte, its words high byte first', () => {

  const report = learnReport(3, [0x001a, 0x2328, 0x0156], 2);
  const read = decodeLearnReport(report);

  assert.deepEqual(read, {
    sequence: 3,
    missed: 2,
    words: [26, 9000, 342],
  });

  // The first byte's length nibble is zero on every learn report, so a reader that took the length from it, as
  // every other reply's, would read no words at all.
  assert.equal(report[0]! & 0x0f, 0);
  assert.equal(payloadLengthForNibble(report[0]! & 0x0f), 0);

});

test('a report that is not a learn report, or whose last byte no report can hold, is refused', () => {

  const ack = new Uint8Array(64);
  ack.set([0xf0, 0x70]);

  assert.throws(() => decodeLearnReport(ack), LearnError);
  assert.equal(isLearnStopAnswer(ack), true);

  const odd = learnReport(0, [1, 2]);
  odd[63] = 7;
  assert.throws(() => decodeLearnReport(odd), /no report holds/);

  const long = learnReport(0, [1, 2]);
  long[63] = 64;
  assert.throws(() => decodeLearnReport(long), /no report holds/);

});

test('a pressed code comes back as the carrier and every flash and pause it was sent with', () => {

  const words = streamOf(FIRST_CYCLE, EDGES, NEC, 200_000);
  // Reports of any size: the remote hands over a buffer as soon as it holds anything and the endpoint is free.
  const capture = captureOfReports(decoded(reportsOf(words, [3, 1, 30, 7])));

  assert.deepEqual(capture.durations, NEC);
  assert.equal(capture.edges, EDGES);
  assert.equal(capture.periodUs, (9000 - 26) / 341);
  assert.equal(capture.carrierHz, 37999);
  // Three turns of the timer were sent as pieces after the last flash; the part of the fourth was never sent.
  assert.equal(capture.quietAfterUs, 3 * 65536 - 560);
  assert.equal(capture.cutInAFlash, false);

});

test('a pause past sixteen bits is the sum of its pieces less the flash before, taken off once', () => {

  // A flash, a pause of 100 milliseconds, a flash: the second flash opens with one quad of pieces and the rest.
  const durations = [9000, 100_000, 560];
  const words = streamOf(FIRST_CYCLE, EDGES, durations, 0);

  assert.deepEqual(words.slice(3), [PIECE, 0, PIECE, 0, (9000 + 100_000) % 65536, 560]);
  assert.deepEqual(captureOfReports(decoded(reportsOf(words))).durations, durations);

  // The control: Logitech's client takes the flash before off every non zero word in that place, so the same
  // words give it a pause short by that flash once for each piece.
  let client = 0;

  for (const word of [PIECE, PIECE, (9000 + 100_000) % 65536]) client += word - 9000;

  assert.equal(client, 100_000 - 2 * 9000);

});

test('a session stopped while a flash was under way keeps what came before and says so', () => {

  const words = [...streamOf(FIRST_CYCLE, EDGES, [9000, 4500, 560], 0), 9000 + 4500 + 560 + 40_000];
  const capture = captureOfReports(decoded(reportsOf(words)));

  assert.deepEqual(capture.durations, [9000, 4500, 560]);
  assert.equal(capture.cutInAFlash, true);
  assert.equal(capture.quietAfterUs, 0);

});

test('a stream that does not open on the carrier\'s three words is refused, with what to do about it', () => {

  // A second session in one stay on the cable: the carrier's words were spent on the first infrared heard, so the
  // stream opens on a flash's two words, the time since the flash before and its length.
  const later = streamOf(FIRST_CYCLE, EDGES, NEC, 0).slice(3);

  assert.throws(() => captureOfReports(decoded(reportsOf([4000, ...later]))), /does not open on the carrier/);
  assert.throws(() => captureOfReports(decoded(reportsOf(later))), /Learn again/);

  // The tolerance is a share of the cycle the whole flash gives, 26.3 here: a first word of 32 is inside a quarter
  // past it and believed, one of 36 is not.
  assert.equal(CALIBRATION_TOLERANCE, 0.25);
  assert.doesNotThrow(() => captureOfReports(decoded(reportsOf([32, 9000, 342]))));
  assert.throws(() => captureOfReports(decoded(reportsOf([36, 9000, 342]))), /does not open on the carrier/);

});

test('a first word shorter than a cycle, as the bench Harmony 650 reports it, is believed and the capture is the same', () => {

  // Measured on the bench Harmony 650, build 0.2, in five learns of an LG code: the first opening word read 9, 13 or
  // 14 where the cycle the flash's span over its edges gives is 26.2 microseconds at 38 kHz.
  for (const first of [9, 13, 14]) {
    const capture = captureOfReports(decoded(reportsOf(streamOf(first, EDGES, NEC, 0))));

    assert.deepEqual(capture.durations, NEC);
    assert.ok(Math.abs(capture.carrierHz - 38_000) < 380, `a carrier of ${capture.carrierHz} Hz is within 1% of 38 kHz`);
  }

  // The control: a first word longer than a cycle and its quarter is still refused.
  assert.throws(() => captureOfReports(decoded(reportsOf([36, 9000, 342]))), /does not open on the carrier/);

});

test('a first flash of fewer than three edges after its first is refused, as Logitech\'s client refuses it', () => {

  // The firmware's spelling of a single edge: its threshold twice and then 1.
  assert.throws(() => captureOfReports(decoded(reportsOf([60, 60, 1, 4000, 560]))), /fewer than the three/);

  // Two edges after the first, the cycle measured over one gap past the first cycle: the client asks for a third word
  // over 2, so it is refused too.
  assert.throws(() => captureOfReports(decoded(reportsOf([26, 52, 2, 4000, 560]))), /counted 2 edges/);

  // The control: the same cycle over three edges after the first is a carrier.
  assert.equal(captureOfReports(decoded(reportsOf([26, 78, 3, 4000, 560]))).carrierHz, 38462);

});

test('the carrier\'s three words are the first report\'s: a first report that holds fewer is refused, whatever follows it', () => {

  const words = streamOf(FIRST_CYCLE, EDGES, NEC, 0);

  assert.throws(() => captureOfReports(decoded(reportsOf(words, [2, 30]))), /first learn report brought 2 words/);

  // The control: the same words with the three in the first report make the code.
  assert.deepEqual(captureOfReports(decoded(reportsOf(words, [3, 30]))).durations, NEC);

});

test('without a sequence given, the first report\'s own is taken, as Logitech\'s client takes it, and every later one must follow', () => {

  // Reports numbered from 5, as a remote whose counter ran on would number them.
  const reports = reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0), [10]).map((report, at) => {
    const renumbered = Uint8Array.from(report);
    renumbered[1] = (((5 + at) % 16) << 4) | (renumbered[1]! & 0x0f);
    return renumbered;
  });

  assert.deepEqual(captureOfReports(decoded(reports)).durations, NEC);

  // Held to 0, the first is out of sequence; and a later one out of order is refused either way.
  assert.throws(() => captureOfReports(decoded(reports), { firstSequence: 0 }), /carries sequence 5 where 0 was due/);
  assert.throws(() => captureOfReports(decoded([reports[0]!, reports[2]!])), /a report is missing/);

});

test('a missing report or missing words refuse the capture rather than shift what follows', () => {

  const reports = reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0), [10]);

  assert.throws(() => captureOfReports(decoded([reports[0]!, reports[2]!])), /a report is missing/);

  // The first report lost cannot be seen by its sequence, which is taken as given; it is refused by the carrier's
  // words, which the second report does not open on.
  assert.throws(() => captureOfReports(decoded(reports.slice(1))), /does not open on the carrier/);

  const missed = Uint8Array.from(reports[1]!);
  missed[1] = (missed[1]! & 0xf0) | 1;

  assert.throws(() => captureOfReports(decoded([reports[0]!, missed, ...reports.slice(2)])), /words are missing/);
  assert.throws(() => captureOfReports([]), /nothing was heard/);

});

// ---------------------------------------------------------------------------------------------------
// The session, against a fake learner
// ---------------------------------------------------------------------------------------------------

test('a session sends start learn, 0x70, 0x80 and stop learn and nothing else, and reads every report until each answer', async () => {

  const heard = reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 70_000), [4]);
  const { transport, log } = learner({ heard });
  const sent: Uint8Array[] = [];
  const steps: string[] = [];

  const session = await runLearnSession({
    write: async (report) => {
      sent.push(report);
      await transport.write(report);
    },
    read: (ms) => transport.read(ms),
  }, {
    ...QUICK,
    onStep: (step) => steps.push(step),
  });

  assert.deepEqual(sent.map((r) => [...r]), [
    [...startLearnEntryRequest()],
    [...startCaptureRequest()],
    [...stopCaptureRequest()],
    [...stopLearnEntryRequest()],
  ]);
  assert.deepEqual([...sent[1]!.subarray(0, 2)], [0x70, 0x00]);
  assert.deepEqual([...sent[2]!.subarray(0, 2)], [0x80, 0x00]);
  assert.deepEqual(log, ['start learn', 'start', 'stop', 'stop learn']);
  assert.deepEqual(steps, [
    'start learn',
    'start learn answered',
    'started',
    'heard',
    'stopping',
    'stopped',
    'stop learn',
    'stop learn answered',
  ]);
  assert.equal(session.ending, 'heard');
  assert.equal(session.stopLearn, 'answered');
  assert.equal(session.reports.length, heard.length);
  // The reports, the stop's answer and the two answers of the learn entries.
  assert.equal(session.raw.length, heard.length + 3);
  assert.deepEqual(session.other, []);
  assert.deepEqual(captureOfReports(session.reports).durations, NEC);

});

test('start learn and stop learn are the restart command with entry points 7 and 8 as Logitech\'s client sends them, the length in the first byte', () => {

  // `A0 0A 07 00` as the template writes it, with the payload's length put in the low nibble as the client's packet
  // builder puts it: three bytes, so `A3`, and the rest of the report zero.
  const start = new Uint8Array(64);
  start.set([0xa3, 0x0a, 0x07, 0x00]);
  const stop = new Uint8Array(64);
  stop.set([0xa3, 0x0a, 0x08, 0x00]);

  assert.deepEqual([...startLearnEntryRequest()], [...start]);
  assert.deepEqual([...stopLearnEntryRequest()], [...stop]);
  assert.equal(payloadLengthForNibble(startLearnEntryRequest()[0]! & 0x0f), 3);

});

test('without the learn entries a session sends 0x70 and 0x80 alone, as before they were decided', async () => {

  const heard = reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0), [4]);
  const { transport, log } = learner({ heard });
  const session = await runLearnSession(transport, {
    ...QUICK,
    learnEntries: false,
  });

  assert.equal(session.ending, 'heard');
  assert.equal(session.stopLearn, undefined);
  assert.deepEqual(log, ['start', 'stop']);
  assert.deepEqual(captureOfReports(session.reports).durations, NEC);

});

test('start learn unanswered ends the session before it opens, and nothing more is sent', async () => {

  const { transport, log } = learner({
    heard: reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0)),
    answersStartLearn: false,
  });
  const steps: string[] = [];
  const session = await runLearnSession(transport, { ...QUICK, onStep: (step) => steps.push(step) });

  assert.equal(session.ending, 'start unanswered');
  assert.equal(session.stopLearn, undefined);
  assert.deepEqual(session.reports, []);
  assert.deepEqual(steps, ['start learn', 'start learn unanswered']);
  assert.deepEqual(log, ['start learn']);

});

test('start learn answered with anything but f0 a0 is unanswered too, the answer kept and nothing more sent', async () => {

  const { transport, log } = learner({ startLearnAnswer: [0xf0, 0x70] });
  const session = await runLearnSession(transport, QUICK);

  assert.equal(session.ending, 'start unanswered');
  assert.deepEqual(session.other.map((r) => [...r.subarray(0, 2)]), [[0xf0, 0x70]]);
  assert.deepEqual(log, ['start learn']);

});

test('stop learn unanswered or refused is recorded, and the session and its capture stand', async () => {

  const heard = reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0));
  const silent = learner({ heard, answersStopLearn: false });
  const unanswered = await runLearnSession(silent.transport, QUICK);

  assert.equal(unanswered.ending, 'heard');
  assert.equal(unanswered.stopLearn, 'unanswered');
  assert.deepEqual(captureOfReports(unanswered.reports).durations, NEC);
  assert.deepEqual(silent.log, ['start learn', 'start', 'stop', 'stop learn']);

  // A check that refuses stop learn alone: the request is never written, the refusal kept in its own words.
  const fake = learner({ heard });
  const refused = await runLearnSession({
    check: (report) => {
      if (report[0] === 0xa3 && report[2] === 0x08) throw new RailError('refused for the test');
    },
    write: (report) => fake.transport.write(report),
    read: (ms) => fake.transport.read(ms),
  }, QUICK);

  assert.equal(refused.ending, 'heard');
  assert.equal(refused.stopLearn, 'refused');
  assert.equal(refused.stopLearnRefusal, 'refused for the test');
  assert.deepEqual(captureOfReports(refused.reports).durations, NEC);
  assert.deepEqual(fake.log, ['start learn', 'start', 'stop']);

});

test('a session in which nothing is heard is stopped, by the stop and by nothing else', async () => {

  const { transport, log } = learner();
  const session = await runLearnSession(transport, QUICK);

  assert.equal(session.ending, 'nothing heard');
  assert.deepEqual(log, ['start learn', 'start', 'stop', 'stop learn']);

});

/**
 * The fake's transport, with the moment on a clock kept for each request written. The clock moves `step` milliseconds
 * a reading, or `after` once that many requests have been written, so a wait of hours can follow one of seconds.
 */
function clocked(fake: ReturnType<typeof learner>, step: number, after?: { writes: number; step: number }) {

  let clock = 0;
  const sentAt: number[] = [];

  const transport = {
    ...fake.transport,
    write: async (report: Uint8Array) => {
      await fake.transport.write(report);
      sentAt.push(clock);
    },
  };

  const now = (): number => {
    clock += after !== undefined && sentAt.length >= after.writes ? after.step : step;
    return clock;
  };

  return { transport, now, sentAt };

}

test('with no waits given a session keeps Logitech\'s client\'s: twenty seconds for start learn and for the stop, and the press until it is cancelled', async () => {

  // Start learn unanswered: given up after twenty seconds.
  const silent = learner({ answersStartLearn: false });
  const entry = clocked(silent, 1_000);
  const unanswered = await runLearnSession(entry.transport, { pollMs: 0, now: entry.now });

  assert.equal(unanswered.ending, 'start unanswered');
  assert.ok(entry.now() >= 20_000 && entry.now() < 25_000, 'start learn was waited for twenty seconds');

  // Nothing pressed: the stop goes after 10,000,000 milliseconds, the client's wait for the read, and not before.
  const idle = learner();
  const press = clocked(idle, 1_000, { writes: 2, step: 100_000 });
  await runLearnSession(press.transport, { pollMs: 0, now: press.now });

  assert.deepEqual(idle.log, ['start learn', 'start', 'stop', 'stop learn']);
  assert.ok(press.sentAt[2]! >= 10_000_000 && press.sentAt[2]! < 10_500_000, `the stop at ${press.sentAt[2]}`);

  // A stop left unanswered: stop learn follows twenty seconds after it.
  const deaf = learner({ heard: reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0)), answersStop: false });
  const stop = clocked(deaf, 1_000);
  await runLearnSession(stop.transport, { pollMs: 0, listenMs: 0, now: stop.now });

  const between = stop.sentAt[3]! - stop.sentAt[2]!;

  assert.deepEqual(deaf.log, ['start learn', 'start', 'stop', 'stop learn']);
  assert.ok(between >= 20_000 && between < 25_000, `stop learn ${between} ms after the stop`);

});

test('the command protocol\'s stop waits for the two packets the client\'s start takes, and no more', async () => {

  const atHeard = async (readsReports?: number): Promise<number> => {
    const fake = learner({ heard: reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0)) });
    const dialect = readsReports === undefined ? commandLearnDialect(true) : { ...commandLearnDialect(true), readsReports };
    let read = 0;
    let count = -1;

    await runLearnSession(fake.transport, {
      ...QUICK,
      listenMs: 0,
      dialect,
      onReport: (report: Uint8Array) => {
        if (report[0] === 0x90) read += 1;
      },
      onStep: (step: string) => {
        if (step === 'heard') count = read;
      },
    });

    return count;
  };

  assert.equal(commandLearnDialect(true).readsReports, 2);
  assert.equal(await atHeard(), 2);

  // The control: a dialect waiting for one report is heard after the first.
  assert.equal(await atHeard(1), 1);

});

test('a report that will not decode still leaves the remote out of the session before the error is passed on', async () => {

  const broken = learnReport(0, [26, 9000, 342]);
  broken[63] = 9;
  const { transport, log } = learner({ heard: [broken] });

  await assert.rejects(() => runLearnSession(transport, QUICK), /no report holds/);
  assert.deepEqual(log, ['start learn', 'start', 'stop', 'stop learn']);

});

test('an unanswered stop is reported, and stop learn alone follows it', async () => {

  const { transport, log } = learner({ heard: reportsOf([26, 9000, 342]), answersStop: false });
  const session = await runLearnSession(transport, QUICK);

  assert.equal(session.ending, 'stop unanswered');
  assert.equal(session.stopLearn, 'answered');
  assert.deepEqual(log, ['start learn', 'start', 'stop', 'stop learn']);

});

test('every report is kept with the milliseconds since the session started, in the order read', async () => {

  const heard = reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0), [4]);
  const { transport } = learner({ heard });
  let clock = 1000;
  const session = await runLearnSession(transport, {
    ...QUICK,
    // Ten milliseconds a call, so every moment differs and the order shows in the numbers.
    now: () => (clock += 10),
  });

  assert.equal(session.rawAtMs.length, session.raw.length);
  assert.ok(session.rawAtMs.every((ms, at) => ms > 0 && (at === 0 || ms > session.rawAtMs[at - 1]!)));

});

test('the caller\'s signal ends the wait with the session\'s own stop, and nothing else is sent', async () => {

  const { transport, log } = learner();
  const stop = new AbortController();
  stop.abort();

  const session = await runLearnSession(transport, {
    ...QUICK,
    waitMs: 60_000,
    signal: stop.signal,
  });

  assert.equal(session.ending, 'nothing heard');
  assert.equal(session.stoppedEarly, true);
  assert.deepEqual(log, ['start learn', 'start', 'stop', 'stop learn']);

});

// ---------------------------------------------------------------------------------------------------
// The builds the session is read in
// ---------------------------------------------------------------------------------------------------

/**
 * Every build whose learn session is read, by the model, the skin its version block states and the firmware byte, with
 * the build as `readVersion` spells it. The header above holds the reading of each: the 0.2 builds byte for byte, the
 * 700's 2.5 and 2.8, the 665's 0.5 and the 650's 0.4 the same instructions with their data moved.
 */
const READ_BUILDS: readonly {
  readonly model: string;
  readonly architecture: number;
  readonly skin: number;
  readonly firmware: number;
  readonly build: string;
}[] = [
  { model: 'Harmony 650', architecture: 14, skin: 72, firmware: 0x02, build: '0.2' },
  { model: 'Harmony 600', architecture: 14, skin: 71, firmware: 0x02, build: '0.2' },
  { model: 'Harmony 700', architecture: 14, skin: 66, firmware: 0x25, build: '2.5' },
  { model: 'Harmony 700', architecture: 14, skin: 66, firmware: 0x28, build: '2.8' },
  { model: 'Harmony 665', architecture: 14, skin: 75, firmware: 0x05, build: '0.5' },
  { model: 'Harmony 650', architecture: 14, skin: 72, firmware: 0x04, build: '0.4' },
  { model: 'Harmony One', architecture: 12, skin: 54, firmware: 0x34, build: '3.4' },
];

test('a session on every build the learn is read in sends the same four requests and brings back the same code', async () => {

  for (const build of READ_BUILDS) {
    const heard = reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 70_000), [4]);
    const { transport, log } = learner({
      heard,
      skin: build.skin,
      firmware: build.firmware,
      architecture: build.architecture,
    });

    // What the remote says it is: the version block alone tells the builds apart.
    const version = readVersion(await new HarmonyRemote(transport).getVersion());

    assert.equal(version.firmware, build.build, build.model);
    assert.equal(version.skin, build.skin, build.model);
    assert.equal(version.architecture, build.architecture, build.model);

    const session = await runLearnSession(transport, QUICK);

    assert.deepEqual(log, ['version', 'start learn', 'start', 'stop', 'stop learn'], build.model);
    assert.equal(session.ending, 'heard', build.model);
    assert.deepEqual(captureOfReports(session.reports).durations, NEC, build.model);
  }

});

test('the rail opens a session on no build the reading does not cover, and every unit is opened as an architecture it names', () => {

  // `LEARN_READ_ON` is what lets a session through; every build it names, on every architecture, has to be one whose
  // session is read above, so a build added to the rail without its reading fails here.
  const read = new Set(READ_BUILDS.map((build) => `${build.architecture} ${build.build}`));

  for (const [architecture, builds] of Object.entries(LEARN_READ_ON)) {
    for (const build of builds) {
      assert.ok(read.has(`${architecture} ${build}`), `the rail opens ${build} on ${architecture}, which is not read`);
    }
  }

  // A unit is opened as the architecture its record states, which the rail has to name, and its skin is one a read
  // build of that architecture states, so a unit of another platform cannot be added with the wrong one. A unit of the
  // file protocol is the file learn rail's, whose architectures are its own list, and its skin is held to the file
  // write's list in `filelearn.test.ts`. The Harmony Touch's is the Touch learn rail's, by its own list too.
  for (const [label, unit] of Object.entries(LEARN_UNITS)) {
    if (unit.protocol === 'touch') {
      assert.ok(ARCHITECTURES_WITH_A_TOUCH_LEARN_TARGET.includes(unit.architecture), `${label} is opened as ${unit.architecture}`);
      assert.ok(TOUCH_LEARN_SKINS.includes(unit.skin), `${label} states skin ${unit.skin}`);
      assert.ok(!ARCHITECTURES_WITH_A_LEARN_TARGET.includes(unit.architecture), `${label}'s architecture has a command learn`);
      continue;
    }

    if (unit.protocol === 'file') {
      assert.ok(ARCHITECTURES_WITH_A_FILE_LEARN_TARGET.includes(unit.architecture), `${label} is opened as ${unit.architecture}`);
      assert.ok(!ARCHITECTURES_WITH_A_LEARN_TARGET.includes(unit.architecture), `${label}'s architecture has a command learn`);
      continue;
    }

    assert.ok(ARCHITECTURES_WITH_A_LEARN_TARGET.includes(unit.architecture), `${label} is opened as ${unit.architecture}`);
    assert.ok(
      READ_BUILDS.some((build) => build.architecture === unit.architecture && build.skin === unit.skin),
      `${label} states skin ${unit.skin}, which no read build of architecture ${unit.architecture} states`,
    );
  }

});

// ---------------------------------------------------------------------------------------------------
// A remote that leaves the bus inside a session: an ending, never an error, and nothing sent after it
// ---------------------------------------------------------------------------------------------------

test('a disconnect at start learn ends the session there, with nothing sent and nothing thrown', async () => {

  const { transport, log } = learner({ gone: 'start learn' });
  const steps: string[] = [];
  const session = await runLearnSession(transport, { ...QUICK, onStep: (step) => steps.push(step) });

  assert.equal(session.ending, 'disconnected');
  assert.equal(session.disconnect?.during, 'start learn');
  assert.equal(session.disconnect?.operation, 'write');
  assert.equal(session.disconnect?.message, GONE_ON_WRITE);
  assert.equal(session.disconnect?.lastSent, undefined);
  assert.equal(session.disconnect?.lastRead, undefined);
  assert.equal(session.disconnect?.sinceLastReportMs, undefined);
  assert.deepEqual(steps, ['disconnected']);
  assert.deepEqual(log, ['0xa3, off the bus']);

});

test('a disconnect at the start ends the session there, start learn the last thing sent, and nothing thrown', async () => {

  const { transport, log } = learner({ gone: 'start' });
  const steps: string[] = [];
  const session = await runLearnSession(transport, { ...QUICK, onStep: (step) => steps.push(step) });

  assert.equal(session.ending, 'disconnected');
  assert.equal(session.disconnect?.during, 'start');
  assert.equal(session.disconnect?.operation, 'write');
  assert.equal(session.disconnect?.message, GONE_ON_WRITE);
  assert.deepEqual([...session.disconnect?.lastSent ?? []], [...startLearnEntryRequest()]);
  assert.deepEqual(steps, ['start learn', 'start learn answered', 'disconnected']);
  // No stop learn after a channel that failed: nothing is sent after it.
  assert.deepEqual(log, ['start learn', '0x70, off the bus']);

});

test('a disconnect at stop learn is an ending as the others are, the reports kept', async () => {

  const heard = reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0));
  const { transport, log } = learner({ heard, gone: 'stop learn' });
  const session = await runLearnSession(transport, { ...QUICK, listenMs: 100 });

  assert.equal(session.ending, 'disconnected');
  assert.equal(session.disconnect?.during, 'stop learn');
  assert.equal(session.disconnect?.operation, 'write');
  assert.equal(session.stopLearn, undefined);
  assert.equal(session.reports.length, heard.length);
  assert.deepEqual([...session.disconnect?.lastSent ?? []], [...stopCaptureRequest()]);
  assert.deepEqual(log, ['start learn', 'start', 'stop', '0xa3, off the bus']);

});

test('a disconnect while the session waits ends it with no stop, the start the last thing sent', async () => {

  const { transport, log } = learner({ gone: 'reading' });
  const session = await runLearnSession(transport, QUICK);

  assert.equal(session.ending, 'disconnected');
  assert.equal(session.disconnect?.during, 'waiting');
  assert.equal(session.disconnect?.operation, 'read');
  assert.equal(session.disconnect?.message, GONE_ON_READ);
  assert.deepEqual([...session.disconnect?.lastSent ?? []], [...startCaptureRequest()]);
  // The last report read is start learn's answer, and nothing of the session came.
  assert.deepEqual([...session.disconnect?.lastRead?.subarray(0, 2) ?? []], [0xf0, 0xa0]);
  assert.equal(session.raw.length, 1);
  assert.deepEqual(session.reports, []);
  // The start, and nothing after it: no stop, no stop learn, no second try.
  assert.deepEqual(log, ['start learn', 'start']);

});

test('a disconnect after a report keeps the reports, the moment since the last of them and the last one read', async () => {

  const heard = reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0));
  const { transport, log } = learner({ heard, gone: 'reading' });
  let clock = 0;
  // Listening long enough to read every report, so the fake leaves the bus once they are all read.
  const session = await runLearnSession(transport, {
    ...QUICK,
    listenMs: 1000,
    now: () => (clock += 1),
  });

  assert.equal(session.ending, 'disconnected');
  assert.equal(session.disconnect?.during, 'listening');
  assert.equal(session.disconnect?.operation, 'read');
  assert.equal(session.reports.length, heard.length);
  assert.deepEqual([...session.disconnect?.lastRead ?? []], [...heard.at(-1)!]);

  // The disconnect came after the last report, and the two moments are on the same clock.
  const lost = session.disconnect!;
  assert.ok(lost.sinceLastReportMs !== undefined && lost.sinceLastReportMs > 0);
  assert.equal(lost.atMs - lost.sinceLastReportMs, session.rawAtMs.at(-1));
  assert.deepEqual(log, ['start learn', 'start']);

});

test('a disconnect at the stop, as the bench Harmony 650 met it, comes back as the ending and is not thrown', async () => {

  const heard = reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0));
  const { transport, log } = learner({ heard, gone: 'stop' });
  // Listening long enough to read every report before the stop.
  const session = await runLearnSession(transport, { ...QUICK, listenMs: 100 });

  assert.equal(session.ending, 'disconnected');
  assert.equal(session.disconnect?.during, 'stopping');
  assert.equal(session.disconnect?.operation, 'write');
  assert.equal(session.disconnect?.message, GONE_ON_WRITE);
  // The stop did not go out whole, so the last thing sent is still the start.
  assert.deepEqual([...session.disconnect?.lastSent ?? []], [...startCaptureRequest()]);
  assert.equal(session.reports.length, heard.length);
  assert.deepEqual(log, ['start learn', 'start', '0x80, off the bus']);

});

test('a refusal by the channel\'s check is passed on as it came and nothing reaches the channel', async () => {

  const { transport, log } = learner();

  await assert.rejects(() => runLearnSession({
    check: () => {
      throw new RailError('refused for the test');
    },
    write: (report) => transport.write(report),
    read: (ms) => transport.read(ms),
  }, QUICK), RailError);
  assert.deepEqual(log, []);

});

// ---------------------------------------------------------------------------------------------------
// What reaches a remote in the shipped state: nothing but reads
// ---------------------------------------------------------------------------------------------------

test('on the transport openHarmony returns, the start is refused and the remote is never in a session', async () => {

  const { transport, log } = learner({ heard: reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0)) });
  const remote = new HarmonyRemote(guardMutations(transport), { timeoutMs: 1, architecture: 14 });

  // The rail refuses first, with writing disabled, before `send` authorises anything; the guard behind it is held
  // on its own below, on a session whose start no rail judged.
  await assert.rejects(() => remote.learnCode({ permittedUnit: UNIT }, QUICK), RailError);
  assert.deepEqual(log.filter((line) => line !== 'read'), ['version']);

  // The second line: the same start sent straight to the guarded transport, as a caller holding it could, is refused
  // there, so the rail is not the only thing between a caller and a session.
  const guarded = guardMutations(learner().transport);
  await assert.rejects(() => guarded.write(startCaptureRequest()), TransportError);

});

test('learnCode checks the unit before it sends anything that is not a read', async () => {

  const { transport, log } = learner({ unit: OTHER_UNIT });
  const remote = new HarmonyRemote(transport, { timeoutMs: 1, architecture: 14 });

  await assert.rejects(() => remote.learnCode({ permittedUnit: UNIT }, QUICK), /not the unit/);
  assert.ok(!log.includes('start'));

});

test('a learn run refuses a unit the library does not name before it opens anything', async () => {

  let opened = 0;

  await assert.rejects(() => learnOneCode({
    unit: 'h885',
    permittedUnit: UNIT,
    open: async () => {
      opened += 1;
      return learner().transport;
    },
    commit: true,
    line: () => {},
  }), LearnRunRefused);
  assert.equal(opened, 0);
  assert.deepEqual(Object.keys(LEARN_UNITS), ['h650', 'h600', 'h700', 'h665', 'one_spare', 'h300', 'h350', 'touch']);

});

test('a dry run reads the remote, says what a learn would send, and sends nothing that is not a read', async () => {

  const { transport, log } = learner();
  const lines: string[] = [];
  const result = await learnOneCode({
    unit: 'h650',
    permittedUnit: UNIT,
    open: async () => transport,
    commit: false,
    line: (text) => lines.push(text),
  });

  assert.deepEqual(log.filter((line) => line !== 'read'), ['version']);
  assert.equal(result.firmware, '0.2');
  assert.equal(result.session, undefined);
  assert.ok(lines.some((line) => line.startsWith('a learn sends a3 0a 07 00 and reads f0 a0, then sends 70')));
  assert.ok(lines.some((line) => line.includes('then sends a3 0a 08 00 and reads until f0 a0')));
  assert.equal(lines[lines.length - 1], 'nothing sent: a dry run sends only reads');

});

test('a learn run refuses another model and another unit before the session', async () => {

  const run = (fake: ReturnType<typeof learner>) => learnOneCode({
    unit: 'h650',
    permittedUnit: UNIT,
    open: async () => fake.transport,
    commit: true,
    line: () => {},
  });

  const six = learner({ skin: 71 });
  await assert.rejects(() => run(six), /skin 71/);
  assert.ok(!six.log.includes('start'));

  const other = learner({ unit: OTHER_UNIT });
  await assert.rejects(() => run(other), LearnRunRefused);
  assert.ok(!other.log.includes('start'));

});

test('a committed run on a remote opened the ordinary way is refused at the start, and says so', async () => {

  const { transport, log } = learner({ heard: reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0)) });
  const result = await learnOneCode({
    unit: 'h650',
    permittedUnit: UNIT,
    open: async () => guardMutations(transport),
    commit: true,
    line: () => {},
    session: QUICK,
  });

  assert.match(result.refusal ?? '', /^the learn rail refused the start, so the remote never entered a session: writing is disabled/);
  assert.equal(result.capture, undefined);
  assert.ok(!log.includes('start'));

});

test('a committed run against the fake learner is refused by the rail in the shipped state too', async () => {

  // The rail sits in `HarmonyRemote`, not on the transport, so an unguarded fake meets it as a remote would. The run
  // that comes back with the code it heard is `learnrail.test.ts`'s, with the switches set.
  const { transport, log } = learner({ heard: reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 70_000), [3, 9]) });
  const result = await learnOneCode({
    unit: 'h650',
    permittedUnit: UNIT,
    open: async () => transport,
    commit: true,
    line: () => {},
    session: QUICK,
  });

  assert.match(result.refusal ?? '', /^the learn rail refused the start/);
  assert.equal(result.capture, undefined);
  assert.deepEqual(log.filter((line) => line !== 'read'), ['version', 'version']);

});

test('every end of a learn is an outcome told to the caller: a label refused, a dry run, and the rail at the start', async () => {

  const outcomes = async (run: Omit<Parameters<typeof learnOneCode>[0], 'onEvent' | 'line'>): Promise<string[]> => {
    const seen: string[] = [];

    try {
      await learnOneCode({
        ...run,
        line: () => {},
        onEvent: (event) => {
          if (event.kind === 'outcome') seen.push(event.outcome.result);
        },
      });
    } catch (error: unknown) {
      if (!(error instanceof LearnRunRefused)) throw error;
    }

    return seen;
  };

  const base = {
    unit: 'h650',
    permittedUnit: UNIT,
    session: QUICK,
  };

  assert.deepEqual(await outcomes({ ...base, unit: 'h700', open: async () => learner().transport, commit: true }), ['refused']);
  assert.deepEqual(await outcomes({ ...base, open: async () => learner().transport, commit: false }), ['dry-run']);
  // In the shipped state the rail refuses the start, and that is the run's outcome too.
  assert.deepEqual(await outcomes({ ...base, open: async () => learner().transport, commit: true }), ['refused']);

});

// ---------------------------------------------------------------------------------------------------
// A person's own remote, through its adoption record
// ---------------------------------------------------------------------------------------------------

test('a person\'s own Harmony 650 is judged through its adoption record as a unit of the list is, either printing', async () => {

  for (const skin of [72, 74]) {

    const { transport, log } = learner({ skin });
    const lines: string[] = [];
    const result = await learnOneCode({
      adopted: { model: 'Harmony 650', firmware: '0.2' },
      permittedUnit: UNIT,
      open: async () => transport,
      commit: false,
      line: (text) => lines.push(text),
    });

    assert.equal(result.skin, skin);
    assert.ok(lines.includes('the unit on the cable is the adopted Harmony 650, by its identity block'), String(skin));
    assert.deepEqual(log.filter((line) => line !== 'read'), ['version']);

  }

});

test('an adoption record names the Harmony 600, 650, 665 and 700, each opened over the command protocol', () => {

  const models = Object.entries(ADOPTED_LEARN_MODELS).map(([model, facts]) => `${model} ${facts.architecture} ${facts.protocol}`);

  assert.deepEqual(models, [
    'Harmony 600 14 command',
    'Harmony 650 14 command',
    'Harmony 665 14 command',
    'Harmony 700 14 command',
  ]);

});

test('an adoption record is refused before anything opens: another model, a build nobody read, filler, both doors and none', async () => {

  const filler = new Uint8Array(UNIT.length).fill(0xee);
  let opened = 0;

  const refusal = async (door: Partial<Parameters<typeof learnOneCode>[0]>): Promise<string> => {

    try {
      await learnOneCode({
        permittedUnit: UNIT,
        ...door,
        open: async () => {
          opened += 1;
          return learner().transport;
        },
        commit: false,
        line: () => {},
      });
    } catch (error: unknown) {
      assert.ok(error instanceof LearnRunRefused, String(error));
      return error.message;
    }

    return 'not refused';

  };

  assert.match(await refusal({ adopted: { model: 'Harmony One', firmware: '3.4' } }), /^a Harmony One is not a model a person's own remote learns on/);
  // The Harmony 600's 0.3, newer than any build read.
  assert.match(await refusal({ adopted: { model: 'Harmony 600', firmware: '0.3' } }), /^the record says the Harmony 600 runs firmware 0\.3, and the learn session is read on/);
  assert.match(await refusal({ adopted: { model: 'Harmony 650', firmware: '0.2' }, permittedUnit: filler }), /^the record's unit identity carries no per unit value/);
  assert.match(await refusal({ unit: 'h650', adopted: { model: 'Harmony 650', firmware: '0.2' } }), /^a learn names one remote/);
  assert.match(await refusal({}), /^a learn names one remote/);
  assert.equal(opened, 0);

});

test('a remote on the cable that is not the record\'s model or unit is refused before the session', async () => {

  const run = (fake: ReturnType<typeof learner>) => learnOneCode({
    adopted: { model: 'Harmony 700', firmware: '2.8' },
    permittedUnit: UNIT,
    open: async () => fake.transport,
    commit: true,
    line: () => {},
  });

  // The fake states the Harmony 650's skin, 72, where a 700 states 66 or 69.
  const model = learner();
  await assert.rejects(() => run(model), /skin 72, and the adopted Harmony 700 is a Harmony 700, skin 66 or 69/);
  assert.ok(!model.log.includes('start'));

  const other = learner({ skin: 66, unit: OTHER_UNIT });
  await assert.rejects(() => run(other), LearnRunRefused);
  assert.ok(!other.log.includes('start'));

});
