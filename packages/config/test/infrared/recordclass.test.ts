/**
 * A record's class byte, and why the record builder writes class 1 and nothing else.
 *
 * **What is claimed.** `irBuildRecord` writes the class byte 1 where it is given none or 1, and refuses every other
 * value with `IrEncodeError`, before any byte is built. The builder's callers write duration words, a code held as
 * pulses among them, and only the class 1 player reads a block as duration words.
 *
 * **The reading behind it**, in the Harmony 700's 2.8 image, the reference for the Harmony 600, 650 and 700. The
 * record loader at `0x17EEE` seeks base slot 5, follows the group and the record, reads the class byte and switches on
 * it at `0x17F32`, an `XORLW` chain over exactly 1 to 4; any other value falls through and stores nothing. Each arm
 * writes the selector at `0x08B` (`0x17F4C`, `0x18006`, `0x1809E`, `0x180F0`, the values 1 to 4) and reads the
 * header below the class byte its own way:
 *
 * * class 1 keeps the carrier period and on time, nanoseconds, the first clamped at 256000 and divided by four into
 *   Timer 2's prescaler above sixteen bits, for the hardware carrier;
 * * class 2 divides both by 100 through the divide at `0x1BA8A`, keeping a `u16` period and a `u8` on time in tenths
 *   of a microsecond, the software carrier's parameter block at `0x193CE`;
 * * class 3 keeps the period alone, divided by 100;
 * * class 4 reads eleven bytes from the record's start, its own start among them, into scratch and keeps none.
 *
 * Classes 3 and 4 set bit 2 of `0x08A`, which keeps the players from enabling Timer 0's interrupt at their start.
 * The block reader at `0x181A0` then takes class 1's blocks as `u16` words streamed into the ring at `0x0500`, and a
 * block of any other class as a `u16` byte count, read at `0x17EDC`, followed by that many bytes streamed into the
 * ring one or two at a time. The send dispatcher at `0x12F08` hands the ring to a player per class: class 1
 * `0x1AF2C`, class 2 `0x193CE`, class 3 `0x1973C`, class 4 `0x1A8A6`. The players of classes 2 to 4 read the ring as
 * commands, not durations: a byte below `0x80` opens a run (class 2: that many pattern bytes after a `u16` time,
 * each byte eight carrier half cycles masked, `0x19560`), and `0x80` to `0x84` are stops, waits of a `u16` time and,
 * as `0x84` in classes 3 and 4, a `u24` program address, with a `u16` count before it in class 3. Class 3's `0x84`
 * plays that many bytes' bits, read with `TBLRD` from that address, straight onto the lamp, one bit per period,
 * `0x197B2`; class 4's `0x84` calls that address, `0x1A8C0` loading `PCLATU`, `PCLATH` and `PCL` from `TBLPTR`. So a
 * duration block written under class 2, 3 or 4 is read as a count and commands, and under class 4 three of its bytes
 * can become an address the remote calls.
 *
 * **How wide.** The same dispatch at the send, the stop and the loader is in the Harmony 600's 0.2 and the Harmony
 * One's 3.4 images, `docs/findings.md` section 42, and the class 4 call through `PCLATU` in the 600's 0.2 at
 * `0x18FFE`, the 650's 0.4 at `0x01A414` and the 665's 0.5 at `0x1A5C4`. On the Harmony One 3.4 class 4's `0x84`
 * calls `0x2D380`, which is a bare `RETURN`, so there it moves nothing but the address. Class 5 is the Harmony 525's
 * platform's dictionary, whose player is that platform's and whose bodies are not duration words either,
 * `reference/config-format/infrared-records.md`. The Harmony 880 and 885's and the Harmony 300 and 350's
 * dispatches on classes 2 to 4 are not read.
 *
 * **What is not claimed**: anything about a record of class 2, 3 or 4 in a configuration, since none holds one, and
 * nothing about what the program addresses class 3 and 4 name were meant to hold. The reference page is
 * `reference/config-format/infrared-records.md`, "Classes".
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { IR_CLASS_STREAM, IR_RECORD_POINTER_BIAS, IrEncodeError, irBuildRecord } from '../../src/internal.ts';

/** One record's fields but its class: a 38 kHz carrier, one group of three pointers, the held and tail empty. */
const FIELDS = {
  periodNs: 26_315,
  start: 0x1000,
  pointers: [0x0f00, 0, 0],
};

test('a record is built class 1 where its class is left out or given as 1, the class byte below its own start', () => {

  const unstated = irBuildRecord(FIELDS);
  const stated = irBuildRecord({
    ...FIELDS,
    encoding: IR_CLASS_STREAM,
  });

  for (const built of [unstated, stated]) {
    assert.equal(built.bytes[IR_RECORD_POINTER_BIAS], 1);
    assert.equal(built.pointer, FIELDS.start + IR_RECORD_POINTER_BIAS);
  }

  assert.deepEqual(stated.bytes, unstated.bytes);

});

test('a record is refused in every class but 1, classes 2 to 4 among them, whose players read a count and commands', () => {

  for (const encoding of [0, 2, 3, 4, 5, 6, 0xff]) {
    assert.throws(
      () => irBuildRecord({
        ...FIELDS,
        encoding,
      }),
      (error: unknown) => error instanceof IrEncodeError && error.message.startsWith(`class ${encoding} is not written`),
      String(encoding),
    );
  }

});
