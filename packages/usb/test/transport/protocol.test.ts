/**
 * The command encoding, against the firmware's own tables.
 *
 * These check the two things that fail silently on a real device. A wrong length nibble is not
 * rejected, it makes the firmware read the wrong number of argument bytes, so a READ_FLASH becomes
 * a read of somewhere else. And a wrong byte order in the address is not rejected either, because
 * every 24-bit value is a valid address.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { exportedNames } from '../package/entries.ts';

import { ProtocolError, architectureFromVersion, firmwareState, firmwareStateOfIdentity, firmwareStateOfProduct, readVersion, VERSION_FIELD_NAMES } from '../../src/index.ts';
import {
  COMMAND_NAMES,
  encodeVersionBlock,
  COMMAND_STATES,
  ERASE_FLASH,
  GET_VERSION,
  MAX_PAYLOAD,
  MISC_RAM,
  MISC_REPLY,
  MISC_REPLY_CODE,
  READ_FLASH,
  READ_MISC,
  READ_MISC_SELECTORS,
  REPORT_SIZE,
  START_IRCAP,
  STOP_IRCAP,
  WRITE_FLASH,
  WRITE_MISC,
  WRITE_MISC_SELECTORS,
  SOFTWARE_TYPE_NAMES,
  SOFTWARE_TYPE_SAFE_MODE,
  VERSION_FIELD_COUNT,
  softwareTypeFromVersion,
  decodeReply,
  encodeRequest,
  getVersionRequest,
  nibbleForPayloadLength,
  payloadLengthForNibble,
  readFlashRequest,
  readMiscRequest,
  readRamRequest,
  regionOf,
  ARCH8_FLASH_TOP,
  ARCH9_WINDOWS,
  FLASH_TOP_BYTE_BOUND,
  validateRegionByte,
} from '../../src/internal.ts';
import { ARCHITECTURES_WITH_A_WRITE_TARGET, CONFIG_REGION_BASE, WRITABLE_CEILING } from '../../src/rails.ts';
// By path, because the barrel deliberately does not carry these: `writes.ts` is the rail.
import { eraseFlashRequest, ramWriteRequest, writeFlashRequest, writeMiscRequest } from '../../src/writes.ts';
import { load, skipUnless } from '@freeharmony-sdk/lab';
import { parseSysInfo } from '../../src/filepipe.ts';

test('the length nibble mapping is the one the firmware implements', () => {
  for (let n = 0; n <= 7; n += 1) assert.equal(payloadLengthForNibble(n), n);
  assert.equal(payloadLengthForNibble(0x8), 15);
  assert.equal(payloadLengthForNibble(0x9), 31);
  assert.equal(payloadLengthForNibble(0xa), 63);
});

test('63 payload bytes plus the command byte is exactly one report', () => {
  // The closure that makes the mapping believable: a misreading of the comparison chain would not
  // land on the report size the descriptors declare.
  assert.equal(payloadLengthForNibble(0xa) + 1, REPORT_SIZE);
  assert.equal(MAX_PAYLOAD, 63);
  // And the three values are 2^4-1, 2^5-1, 2^6-1, which is not what an off by one reading gives.
  assert.deepEqual([0x8, 0x9, 0xa].map(payloadLengthForNibble), [15, 31, 63]);
});

test('a payload length no nibble encodes is refused rather than rounded up', () => {
  // Rounding up would be the tempting fix and it would be wrong: the firmware takes the nibble as
  // the number of bytes present, so padding a five byte request to fifteen is a different request.
  assert.equal(nibbleForPayloadLength(5), 5);
  assert.equal(nibbleForPayloadLength(15), 0x8);
  assert.equal(nibbleForPayloadLength(63), 0xa);
  for (const length of [8, 9, 14, 16, 30, 32, 62]) {
    assert.throws(() => nibbleForPayloadLength(length), ProtocolError, `${length} bytes`);
  }
});

test('every request is a full report, zero padded', () => {
  for (const request of [getVersionRequest(), readFlashRequest(0x030000, 63), eraseFlashRequest(0x030000)]) {
    assert.equal(request.length, REPORT_SIZE);
  }
  const request = readMiscRequest(MISC_RAM, 0x0ec9);
  assert.deepEqual([...request.subarray(4)], new Array(REPORT_SIZE - 4).fill(0));
});

test('READ_FLASH is a 24-bit address and a 16-bit count, most significant first', () => {
  // The byte order is fixed by the firmware copying the three variables into TBLPTRL, TBLPTRH and
  // TBLPTRU, so it is not a convention this side gets to choose.
  const request = readFlashRequest(0x031234, 0x0140);
  assert.equal(request[0], READ_FLASH | 5, 'command with a length nibble of 5');
  assert.deepEqual([...request.subarray(1, 6)], [0x03, 0x12, 0x34, 0x01, 0x40]);
});

test('WRITE_FLASH takes exactly the same five bytes as READ_FLASH', () => {
  // Same variables in the firmware, same validator, so the encoder is shared. Worth pinning: it
  // means a bug in one is a bug in both, and it means the region rules apply to writes too.
  const read = readFlashRequest(0x031234, 0x0140);
  const write = writeFlashRequest(0x031234, 0x0140);
  assert.deepEqual([...write.subarray(1, 6)], [...read.subarray(1, 6)]);
  assert.equal(write[0], WRITE_FLASH | 5);
});

test('ERASE_FLASH carries an address and no count at all', () => {
  // Which is why an erase cannot be scoped by the caller, only refused. The length nibble is the
  // evidence: three, not five.
  const request = eraseFlashRequest(0x030000);
  assert.equal(request[0], ERASE_FLASH | 3);
  assert.deepEqual([...request.subarray(1, 4)], [0x03, 0x00, 0x00]);
  assert.equal(request[4], 0, 'nothing where a count would be');
});

test('a RAM read is READ_MISC selector 0x07, not 0x06', () => {
  // libconcord's header names MISC_RAM as 0x06, and 0x06 on this architecture is a different
  // accessor that returns a plausible byte from somewhere else. This is the one place the
  // difference between deriving and adopting is a wrong number rather than a missing one.
  const request = readRamRequest(0x0ec9);
  assert.equal(request[0], READ_MISC | 3);
  assert.deepEqual([...request.subarray(1, 4)], [0x07, 0x0e, 0xc9]);
  assert.equal(MISC_RAM, 0x07);
});

test('a command with bits in its low nibble is refused', () => {
  // 0xE1 RESET is really 0xE0 with a length nibble of 1 and one payload byte, so accepting a
  // command byte that already has a nibble set would encode a length twice.
  assert.throws(() => encodeRequest(0xe1), ProtocolError);
  assert.throws(() => encodeRequest(0x51, [1]), ProtocolError);
});

test('the region byte rule is the firmware validator, and it rejects', () => {
  // A rule that accepts everything is not a rule. The middle range is the interesting part: it is
  // rejected by the device, so a host that sends it gets nothing back and looks broken.
  assert.equal(validateRegionByte(0x00), 'config-flash');
  assert.equal(validateRegionByte(0x1f), 'config-flash');
  assert.equal(validateRegionByte(0xfe), 'internal-program-memory');
  assert.equal(validateRegionByte(0xff), 'internal-program-memory');
  for (const byte of [0x40, 0x41, 0x80, 0xfd]) {
    assert.throws(() => validateRegionByte(byte), ProtocolError, `0x${byte.toString(16)}`);
  }
});

test('the two bench architectures bound the address differently, at their flash size', () => {
  // Arch 14's bound of 0x20 does not apply to arch 12. Each firmware's validator stops at exactly the capacity
  // of that model's flash part, so the pair measures the flash size and not only the protocol.
  assert.equal(FLASH_TOP_BYTE_BOUND[12], 0x40, 'the One, 4 MiB');
  assert.equal(FLASH_TOP_BYTE_BOUND[14], 0x20, 'the 600, 2 MiB');

  // The address that separates them, which is the one worth naming: legal on a One, refused by a
  // 600. Measured on both bench remotes on 9 August 2026.
  assert.equal(validateRegionByte(0x20, 12), 'config-flash');
  assert.throws(() => validateRegionByte(0x20, 14), ProtocolError);
  assert.equal(validateRegionByte(0x3f, 12), 'config-flash');
  assert.throws(() => validateRegionByte(0x40, 12), ProtocolError);

  // Both still reach internal program memory, which is tested before the bound and by masking bit
  // 0 off, so 0xFE and 0xFF are one case rather than two.
  for (const architecture of [12, 14]) {
    assert.equal(validateRegionByte(0xfe, architecture), 'internal-program-memory');
    assert.equal(validateRegionByte(0xff, architecture), 'internal-program-memory');
  }
});

test('an architecture with no recorded bound is refused rather than given a neighbour', () => {
  // The mistake the table exists to prevent, stated as a test: adding a read profile for a new
  // architecture must not silently inherit arch 12's range. The subject was arch 8 (Harmony 880
  // and 885) until it gained a rule of its own, below; arch 10 (Harmony 890) has none.
  assert.equal(FLASH_TOP_BYTE_BOUND[10], undefined);
  assert.throws(() => validateRegionByte(0x00, 10), ProtocolError);
});

test('arch 8 reads one program memory space below 2 MiB, and has no internal window', () => {
  // **The firmware has no address check on a read at all**, which is what makes this row unlike the
  // others. Read in the Harmony 885's 4.4 application: the command dispatch at 0x15854 sends
  // READ_FLASH to 0x15886, which parses the address into 0x25B to 0x25D and the count into 0x25E and
  // 0x25F and calls nothing that tests them; the read state at 0x15D0C chunks the count at 63, 31,
  // 15 and 7 like the later Harmonys, then fetches byte by byte through 0x1908E, whose primitive at
  // 0x1A29C is one TBLRD* off a 24 bit pointer. Only the erase handler calls a checker, 0x19B5C.
  //
  // Two consequences, both pinned here. The bound is the program memory space, 2 MiB on a PIC18,
  // which the log area every arch 8 configuration declares fits by ending at 0x1FE000, so
  // 0x1F is the top byte that reads and 0x20 is refused. And 0xFE and 0xFF are refused rather than
  // routed to an internal window this ROMless part does not have: on arch 12 and 14 they are the
  // processor's own flash, and here they select no memory of their own.
  //
  // Each chunk's fetch counts down by one, so the odd count hang of arch 12 (Harmony One), which
  // comes from a word fetch that counts down by two, has no counterpart in that loop.
  assert.equal(ARCH8_FLASH_TOP, 0x20);
  assert.equal(FLASH_TOP_BYTE_BOUND[8], ARCH8_FLASH_TOP);
  assert.equal(validateRegionByte(0x00, 8), 'config-flash');
  assert.equal(validateRegionByte(0x1f, 8), 'config-flash');
  assert.equal(regionOf(0x000110, 8), 'config-flash');
  for (const byte of [0x20, 0x40, 0x80, 0xfe, 0xff]) {
    assert.throws(() => validateRegionByte(byte, 8), ProtocolError, `0x${byte.toString(16)}`);
  }
});

test('arch 9 puts its flash a megabyte up, and the two rules disagree everywhere', () => {
  // Measured on a Harmony 525: silent at 0x010000, 0x020000 and 0x030000, and
  // answering at 0x800000, 0x810000, 0x820000 and 0x870000.
  assert.equal(validateRegionByte(0x82, 9), 'config-flash');
  assert.equal(validateRegionByte(0x80, 9), 'config-flash');
  assert.equal(validateRegionByte(0x87, 9), 'config-flash');
  // Internal program memory is at plain low addresses on a PIC18LF4550, with no 0xFE window. It is
  // still reported as internal, which is what keeps the **odd count** refusal over it. Called a one
  // chunk cap here until 29 August 2026, which was the bound tried before the mechanism was read:
  // 124 bytes is two chunks and is fine, and the source beside this was corrected and its test was not.
  assert.equal(validateRegionByte(0x00, 9), 'internal-program-memory');
  // And 0xFE is not a window here at all, so the arch 12 route into program memory is refused.
  assert.throws(() => validateRegionByte(0xfe, 9), ProtocolError);
});

test('arch 9 serves four windows below its flash, and three of them are not flash at all', () => {
  // Read out of the validator's own XORLW chain at 0x02E14 in the application and 0x01836 in the
  // safe mode image, identically. The bound at 0x02E30 is the default arm: the four cases are tested
  // above it, so a rule built on that bound alone refuses three regions the firmware serves and
  // describes only what an unmatched top byte gets.
  assert.equal(validateRegionByte(0x20, 9), 'eeprom');
  assert.equal(validateRegionByte(0x30, 9), 'arch9-tag-30');
  assert.equal(validateRegionByte(0x40, 9), 'data-memory');
  assert.equal(validateRegionByte(0x00, 9), 'internal-program-memory');
  // The bounds, which are the closure: each is a documented size of the PIC18F4550, so the chain
  // and the datasheet agree without either being fitted to the other.
  assert.equal(ARCH9_WINDOWS[0x20]?.bound, 0x0100); // 256 bytes of EEPROM
  assert.equal(ARCH9_WINDOWS[0x40]?.bound, 0x0800); // 2048 bytes of RAM
  assert.equal(ARCH9_WINDOWS[0x00]?.bound, 0x8000); // 32 KiB of program flash
  // And they are enforced, because the firmware enforces them: a read past a window's end is
  // refused here rather than sent and answered with whatever the device does about it.
  assert.equal(regionOf(0x2000ff, 9), 'eeprom');
  assert.throws(() => regionOf(0x200100, 9), ProtocolError, 'one past the EEPROM');
  assert.throws(() => regionOf(0x400800, 9), ProtocolError, 'one past data memory');
  assert.throws(() => regionOf(0x008000, 9), ProtocolError, 'one past program flash');
  // Still nothing between 0x41 and 0x7F, which is the negative that keeps this a window table
  // rather than a widening.
  for (const byte of [0x10, 0x21, 0x41, 0x50, 0x7f, 0x88, 0xfe]) {
    assert.throws(() => validateRegionByte(byte, 9), ProtocolError, `0x${byte.toString(16)}`);
  }
});

test('the arch 9 windows are readable and none of them becomes writable', () => {
  // The rail that matters about the change above. Reading a region and writing it are decided by
  // different tables on purpose: the write path goes through CONFIG_REGION_BASE and
  // ARCHITECTURES_WITH_A_WRITE_TARGET, neither of which knows what regionOf answers. So naming the
  // EEPROM did not make the EEPROM a write target.
  //
  // **The title's claim got stronger on 6 September 2026, not weaker.** This used to rest on arch 9
  // having no write target at all, which made it a claim about the architecture: it asserted
  // `!includes(9)` and the list being `[12]`. Arch 9 (Harmony 525) is a write target now, so the
  // separation between the two tables is the only thing left holding the title up, which is what it
  // was always supposed to be testing. The window addresses are still outside the writable range,
  // and that is now measured rather than implied by a refusal upstream.
  assert.equal(regionOf(0x200000, 9), 'eeprom');
  assert.ok(ARCHITECTURES_WITH_A_WRITE_TARGET.includes(9));
  const start = CONFIG_REGION_BASE[9] as number;
  const ceiling = WRITABLE_CEILING[9] as number;
  // Every window arch 9 serves except the external flash the configuration lives on. The EEPROM
  // holds the bootloader's image select byte, so a stray write there is what picks safe
  // mode on the one architecture where entering safe mode destroys the application firmware.
  for (const address of [0x000000, 0x004000, 0x200000, 0x200010, 0x300000, 0x400000]) {
    assert.ok(address < start || address >= ceiling,
      `0x${address.toString(16)} is outside the arch 9 writable range`);
  }
  // And the configuration's own region is inside it, so the loop above is not passing by being empty
  // of the case that matters.
  assert.ok(start >= 0x800000 && start < ceiling);
});

test('each architecture refuses the other one is allowed', () => {
  // The negative, and it is the whole reason the rule takes an architecture. Every address that
  // works on a 525 is refused by the arch 12 rule, and the arch 12 config base is refused by the
  // arch 9 one, so a default applied to the wrong remote fails before a byte is sent.
  assert.throws(() => validateRegionByte(0x82), ProtocolError, 'arch 12 rule on an arch 9 address');
  assert.throws(() => validateRegionByte(0x04, 9), ProtocolError, 'arch 9 rule on an arch 12 base');
  assert.throws(() => validateRegionByte(0x03, 9), ProtocolError, 'the 525 is silent here');
  assert.equal(regionOf(0x820000, 9), 'config-flash');
  assert.throws(() => regionOf(0x820000), ProtocolError);
});

test('the config regions of both architectures are in the accepted range', () => {
  // The check that this rule is compatible with reading the remotes on the bench at all.
  assert.equal(regionOf(0x040000), 'config-flash'); // arch 12, Harmony One
  assert.equal(regionOf(0x030000), 'config-flash'); // arch 14, Harmony 600 and 700
});

test('an acknowledgement names the command it acknowledges', () => {
  // 0xF0 followed by the command byte, from two samples built the same way in the firmware. So a
  // host needs no per command table for "done, no payload".
  const reply = decodeReply(new Uint8Array([0xf1, ERASE_FLASH]));
  assert.deepEqual(reply, { kind: 'ack', command: 0xd0, commandName: 'ERASE_FLASH' });
});

test('a READ_MISC reply echoes the selector alongside its byte', () => {
  const reply = decodeReply(new Uint8Array([0xc2, MISC_RAM, 0x5a]));
  assert.deepEqual(reply, {
    kind: 'misc',
    selector: 0x07,
    value: 0x5a,
    bytes: Uint8Array.of(0x5a, 0),
    word: 0x5a00,
  });
});

test('a READ_MISC reply keeps the byte after the value, because arch 9 puts the answer there', () => {
  // The header nibble claims two payload bytes on every architecture and the arch 9
  // firmware sends three: the echoed selector and then a sixteen bit result, **high byte first**.
  // `value` is the byte a Harmony One or a 600 answers with and the high half of what a 525 answers
  // with, so a caller that wants the 525's number reads `word` or the second of `bytes`.
  const reply = decodeReply(new Uint8Array([0xc2, 0x01, 0x00, 0x0d]));
  assert.equal(reply.kind, 'misc');
  if (reply.kind !== 'misc') return;
  assert.equal(reply.value, 0x00, 'the old reading, which is the high byte on arch 9');
  assert.equal(reply.word, 0x000d);
  assert.deepEqual(reply.bytes, Uint8Array.of(0x00, 0x0d));
});

test('a two byte misc reply reads its missing low byte as zero rather than as undefined', () => {
  // A remote that answers in two bytes leaves the third at whatever the report was filled with, and
  // the transport zero fills. So `word` is defined on every architecture and means something on
  // exactly one, which is why nothing here picks between them.
  const reply = decodeReply(new Uint8Array([0xc2, MISC_RAM, 0xff]));
  assert.equal(reply.kind === 'misc' && reply.word, 0xff00);
});

test('a version reply is cut to twelve fields by the count the firmware copies', () => {
  // Not by the length nibble, at 0x28. Its nibble would mean 15 payload bytes under the request
  // mapping while the executor copies 12, and that discrepancy is unresolved, so the count that is
  // actually established wins.
  const report = new Uint8Array(REPORT_SIZE);
  report[0] = 0x28;
  for (let i = 0; i < 15; i += 1) report[1 + i] = i + 1;
  const reply = decodeReply(report);
  assert.equal(reply.kind, 'version');
  if (reply.kind !== 'version') return;
  assert.deepEqual([...reply.fields], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
});

test('a Harmony 525 answers 0x27 and seven fields, which used to decode as anonymous data', () => {
  // The exact reply measured on the bench on 8 August 2026, every byte of it identified: firmware
  // 3.0, board 2.5.0, flash 0xFF:0x12, architecture 9, skin 22, and 0x09 where arch 12 and arch 14
  // carry a compiled in 0x0C. Matching the whole byte 0x28 instead of the high nibble is what made
  // a working remote's correct answer look like a device fault.
  const report = new Uint8Array(REPORT_SIZE);
  report.set([0x27, 0x30, 0x25, 0x12, 0xff, 0x90, 0x16, 0x09], 0);
  const reply = decodeReply(report);
  assert.equal(reply.kind, 'version');
  if (reply.kind !== 'version') return;
  assert.deepEqual([...reply.fields], [0x30, 0x25, 0x12, 0xff, 0x90, 0x16, 0x09]);
  // The architecture in the high nibble of field 4, derived from two architectures, and this is the
  // third test of it.
  assert.equal((reply.fields[4] as number) >> 4, 9);
});

test('the command states are the ones the firmware sets', () => {
  // The state numbering is identical in all three images while the state variable sits at a
  // different address in each, across two architectures. Same implementation, different maps.
  assert.deepEqual(COMMAND_STATES, {
    [GET_VERSION]: 1,
    [WRITE_FLASH]: 2,
    [READ_FLASH]: 4,
    0x70: 5,
    [ERASE_FLASH]: 8,
    0xa0: 9,
    [READ_MISC]: 10,
  });
});

/**
 * Consistency with a client sourced account of the learn session, `reference/usb-protocol/commands.md`.
 *
 * These do **not** assert the client is right, which rule 2 of that document forbids. They assert
 * that what this project derived from firmware is consistent with it, which is a different claim
 * and the one worth having: if a future firmware reading moved one of these, the disagreement
 * should surface here rather than in an implementation that half believes both.
 */
test('the learn session uses only command bytes the firmware dispatches', () => {
  // A second client describes the session as four commands. Three distinct command bytes appear in
  // it, and every one is in the table this project read out of the dispatcher.
  for (const code of [START_IRCAP, STOP_IRCAP, WRITE_MISC]) {
    assert.ok(code in COMMAND_NAMES, `0x${code.toString(16)} is not a command we found`);
  }
  // And the capture opens into the state whose chain accepts only the stop.
  assert.equal(COMMAND_STATES[START_IRCAP], 5);
});

test('the selector that brackets a learn session is one the firmware services', () => {
  // The client describes entering and leaving learning as a WRITE_MISC with selector 0x0A carrying
  // an entry point. That selector is in the list this project derived from the arch 14 command
  // chain, independently and before the client was read, which is the corroboration.
  assert.ok(WRITE_MISC_SELECTORS.includes(0x0a));
  // It is a write, so no read path may reach it. Nothing in the read selector list should let it
  // through, and `readMiscRequest` is the only way a read path builds a misc command.
  assert.ok(!READ_MISC_SELECTORS.includes(0x0a));
});

test('nothing in the library can send a misc write with any selector but RAM', () => {
  // The rail behind the rail. `writeRam` is the only misc write this library exposes and it pins
  // the selector itself, so implementing the learn bracket means adding a method and a refusal
  // rather than passing a different number to something that already exists.
  const request = writeMiscRequest(MISC_RAM, 0x0300, 0x00);
  assert.equal((request[0] as number) >> 4, 0xa, 'a WRITE_MISC command');
  assert.equal(request[1], MISC_RAM);
  assert.notEqual(request[1], 0x0a);
});

test('a data memory write puts its byte where the firmware stores it, the fourth of the five', () => {
  // Every build read stores the fourth byte of the request at the address the second and third make, the Harmony One's
  // 3.4 at `0x266E8` and the Harmony 600 family's at `0x0C380` on 0.2 and `0x0C41C` on 0.4, 0.5 and 2.8. The control is
  // the shape the value had before, in the fifth byte, where those builds store nothing.
  const request = ramWriteRequest(0x0108, 26);

  assert.equal((request[0] as number) >> 4, 0xa, 'a WRITE_MISC command');
  assert.deepEqual([...request.slice(1, 6)], [MISC_RAM, 0x01, 0x08, 26, 0x00]);
  assert.notDeepEqual([...request.slice(1, 6)], [...writeMiscRequest(MISC_RAM, 0x0108, 26).slice(1, 6)]);

  // One byte and no more: a value the fourth byte cannot carry is refused, not cut.
  for (const value of [256, -1, 1.5]) assert.throws(() => ramWriteRequest(0x0108, value), ProtocolError);
});

/**
 * More consistency checks against the same client, `reference/usb-protocol/version-block.md`. Again these assert what
 * this project derived, not what the client says, and the interesting one is the disagreement.
 */
test('the version fields we derived are the ones the client reads, in order', () => {
  // Its identify operation names six fields at six positions. Ours are the same six in the same
  // order, so the reading derived from disassembly and a written prediction is corroborated by a
  // source that never saw either. Field 4's nibbles are the part worth pinning.
  //
  // **Through the library, which it was not until 13 August 2026**: the assertions were `one[4] >> 4`
  // and `one[4] & 0x0f`, so the test restated the nibble split in its own arithmetic and would have
  // passed with the decoders broken or absent. The literal stays, because it is the corroborating
  // datum, and what reads it is now the code under test.
  const one = Uint8Array.from([0x34, 0x05, 0xc8, 0x1f, 0xc0, 0x36, 0x0c]);
  assert.equal(architectureFromVersion(one), 12, 'architecture in the high nibble');
  assert.equal(softwareTypeFromVersion(one), 0, 'software type in the low nibble, application');
  // Field 5 is the skin, read through `readVersion` now that something needed it. It was
  // `one[5]` under a comment saying no accessor existed, which is the same defect the paragraph
  // above corrects one line up: a test restating the reading in its own arithmetic.
  assert.equal(readVersion(one).skin, 0x36, 'skin 54, which the client calls SKIN54');
});

test('the whole block reads back as four bench remotes reported it', () => {
  /**
   * The reading of `reference/usb-protocol/version-block.md`, as one assertion per architecture.
   *
   * Four literals, and each is a **measurement**: the Harmony 600 was read live, the Harmony One's
   * first six bytes were written down as a prediction from it and then confirmed, and the Harmony 525
   * was read on the bench on 8 August 2026 with seven fields where the other two have twelve. So this
   * spans three architectures and two block lengths, which is what the verification standard asks of a
   * derivation before it is believed. The Harmony 665 was read on the bench too, on the 600's
   * architecture with a firmware, hardware and skin of its own.
   *
   * Every value asserted for the first three is stated in that document's own table, and the 665's in
   * its model's pages, `reference/remotes/harmony-665/`, so a change to `readVersion` that happens to be
   * self consistent still fails.
   */
  const h600 = Uint8Array.from([0x02, 0x11, 0x1c, 0x15, 0xe0, 0x47, 0x0c, 0x02, 0x00, 0x00, 0x02, 0x02]);
  const one = Uint8Array.from([0x34, 0x05, 0xc8, 0x1f, 0xc0, 0x36, 0x0c, 0x34, 0x34, 0x16, 0x34, 0x34]);
  const h525 = Uint8Array.from([0x30, 0x25, 0x12, 0xff, 0x90, 0x16, 0x09]);
  const h665 = Uint8Array.from([0x05, 0x14, 0x1c, 0x15, 0xe0, 0x4b, 0x0c, 0x05, 0x00, 0x00, 0x05, 0x05]);

  assert.deepEqual(
    { ...readVersion(h600), fields: h600.length },
    { fields: 12, firmware: '0.2', hardware: '1.1', flash: '15:1C', architecture: 14,
      softwareType: 0, softwareTypeName: 'application', skin: 71, platform: 0x0c },
  );
  assert.deepEqual(
    { ...readVersion(one), fields: one.length },
    { fields: 12, firmware: '3.4', hardware: '0.5', flash: '1F:C8', architecture: 12,
      softwareType: 0, softwareTypeName: 'application', skin: 54, platform: 0x0c },
  );
  assert.deepEqual(
    { ...readVersion(h525), fields: h525.length },
    { fields: 7, firmware: '3.0', hardware: '2.5', flash: 'FF:12', architecture: 9,
      softwareType: 0, softwareTypeName: 'application', skin: 22, platform: 0x09 },
  );
  assert.deepEqual(
    { ...readVersion(h665), fields: h665.length },
    { fields: 12, firmware: '0.5', hardware: '1.4', flash: '15:1C', architecture: 14,
      softwareType: 0, softwareTypeName: 'application', skin: 75, platform: 0x0c },
  );

  // Safe mode, measured on two architectures, and the contrast is the finding.
  //
  // A Harmony One in safe mode differs from the same unit running normally in **one** of its twelve
  // fields, field 4's low nibble. A Harmony 525 differs in **three**, adding the firmware version and
  // the platform. That is not two remotes disagreeing: arch 9 copies its safe mode image over the
  // application, so a different firmware generation is answering and says so twice over, where arch 12
  // hands control to an image resident beside the application and of the same generation. That
  // structural difference is read out of the firmware and this is what it predicts.
  const oneSafe = Uint8Array.from([0x34, 0x05, 0xc8, 0x1f, 0xc4, 0x36, 0x0c, 0x34, 0x34, 0x16, 0x34, 0x34]);
  const h525Safe = Uint8Array.from([0x20, 0x25, 0x12, 0xff, 0x94, 0x16, 0x00]);

  assert.deepEqual(
    { ...readVersion(oneSafe), fields: oneSafe.length },
    { fields: 12, firmware: '3.4', hardware: '0.5', flash: '1F:C8', architecture: 12,
      softwareType: 4, softwareTypeName: 'safe mode', skin: 54, platform: 0x0c },
  );
  assert.deepEqual(
    { ...readVersion(h525Safe), fields: h525Safe.length },
    { fields: 7, firmware: '2.0', hardware: '2.5', flash: 'FF:12', architecture: 9,
      softwareType: 4, softwareTypeName: 'safe mode', skin: 22, platform: 0x00 },
  );

  // The counts, exactly, because "one field" and "three fields" is the whole claim and a bound would
  // hide either of them moving.
  const differing = (a: Uint8Array, b: Uint8Array): number[] =>
    [...a].flatMap((byte, index) => (byte === b[index] ? [] : [index]));
  assert.deepEqual(differing(one, oneSafe), [4], 'a Harmony One changes only its software type');
  assert.deepEqual(differing(h525, h525Safe), [0, 4, 6], 'a Harmony 525 also changes version and platform');

  // And zero here does not mean safe mode: both remotes are in safe mode and they disagree about it.
  assert.equal(readVersion(oneSafe).platform, readVersion(one).platform);
  assert.notEqual(readVersion(h525Safe).platform, readVersion(h525).platform);
  assert.equal(readVersion(oneSafe).softwareType, readVersion(h525Safe).softwareType);

  // The platform is not the architecture, and these three are what says so: two
  // architectures share `0x0c` and the third differs. A reading that returned the architecture twice
  // would pass every other assertion in this test.
  assert.equal(readVersion(h600).platform, readVersion(one).platform);
  assert.notEqual(readVersion(h600).architecture, readVersion(one).architecture);
});

test('safe mode is the one software type a remote here has ever reported besides application', () => {
  // Predicted before anyone tried it, `0xC4` for a Harmony One and `0xE4` for a Harmony 600, and then
  // met on a stranded Harmony 525. The names are Logitech's
  // own, from their firmware packages and their client, which agree on all five.
  const stranded = Uint8Array.from([0x30, 0x25, 0x12, 0xff, 0x94, 0x16, 0x00]);
  const reading = readVersion(stranded);
  assert.equal(reading.softwareType, SOFTWARE_TYPE_SAFE_MODE);
  assert.equal(reading.softwareTypeName, 'safe mode');
  assert.equal(reading.architecture, 9, 'and the architecture is unaffected by the low nibble');
  // A bootloader and a Harmony 525 in safe mode both report platform 0, which is why the
  // platform cannot be used to tell what is running.
  assert.equal(reading.platform, 0);

  // All five of Logitech's own values are named, which is the claim `reference/usb-protocol/version-block.md` makes:
  // their firmware packages and their client name the same five and agree on every one. Two of the
  // five have been seen on a remote here and the other three are their word alone, which is why they
  // are a table of names and nothing here branches on them.
  assert.deepEqual(Object.keys(SOFTWARE_TYPE_NAMES).map(Number).sort((a, b) => a - b), [0, 1, 2, 3, 4]);
  assert.equal(SOFTWARE_TYPE_NAMES[1], 'test mode');
  assert.equal(SOFTWARE_TYPE_NAMES[3], 'bootloader');
});

test('a block too short to carry an architecture is refused rather than read', () => {
  // Five is what concordance accepts, and a block that short has neither the architecture nor the
  // skin, so a reading of it would be an identity missing the two fields worth having. The refusal
  // names the reason, since a caller seeing it has a remote in front of them.
  assert.throws(() => readVersion(Uint8Array.from([0x34, 0x05, 0xc8, 0x1f, 0xc0])),
                /carries no architecture and no skin/);
  assert.throws(() => readVersion(new Uint8Array(0)), /0 bytes/);
  // And seven is accepted, which is the control: without it the refusal could be off by any amount.
  assert.equal(readVersion(Uint8Array.from([0x30, 0x25, 0x12, 0xff, 0x90, 0x16, 0x09])).architecture, 9);
});

test('every named field has a name and every unnamed one does not, which is the honest rendering', () => {
  // The table moved here from `packages/bench` on 21 August 2026, where it was the only place the
  // block was labelled and had carried a wrong claim about field 6 for a month. Exact counts, not a
  // floor: nine named and three not, out of twelve. The three are fields 7, 10 and 11, which
  // `reference/usb-protocol/version-block.md` places and this table deliberately does not label, because a value that
  // names an **image inside a remote** is not a fact about the remote and a screen would read it as
  // one. Nine was measured rather than counted by eye, which is the house rule and the reason this
  // said seven for a minute.
  assert.equal(VERSION_FIELD_NAMES.length, VERSION_FIELD_COUNT);
  const named = VERSION_FIELD_NAMES.filter((name) => name !== undefined);
  assert.equal(named.length, 9, `named: ${named.join(', ')}`);
  for (const index of [7, 10, 11]) {
    assert.equal(VERSION_FIELD_NAMES[index], undefined,
                 `field ${index} is placed in the document and deliberately not labelled here`);
  }
  assert.equal(new Set(named).size, named.length, 'and no two fields share a name');
});

test('a flash id comes from the remote, because the client table disagrees with our hardware', async () => {
  // The arch 9 skin declares 0x12 and 0xFF and the bench 525 reports exactly that, which is the
  // agreement. The arch 12 skin declares 0xF9 and 0x01 and the bench One reports 0xC8 and 0x1F,
  // which is not. So the table is a hypothesis and the remote is the fact, and this test exists to
  // fail if anyone ever hard codes the former.
  const h525 = [0x30, 0x25, 0x12, 0xff, 0x90, 0x16, 0x09];
  assert.deepEqual([h525[2], h525[3]], [0x12, 0xff], 'arch 9 agrees with the client');

  const one = [0x34, 0x05, 0xc8, 0x1f, 0xc0, 0x36, 0x0c];
  assert.notDeepEqual([one[2], one[3]], [0xf9, 0x01], 'arch 12 does not, and that is the point');

  // **And the regression this test says it exists for, which it did not check until 13 August 2026.**
  // Both halves above are literals declared here, so they record the disagreement and cannot notice
  // anybody hard coding the client's figures. What can: the library exporting no flash id at all, so a
  // table smuggled in has a name to find. The reading has to come off the remote, per skin, and this
  // is what says so in a way that fails. Every entry of the package, since most of it is
  // under subpaths, `entries.ts`.
  const exported = [...(await exportedNames()).keys()];
  assert.deepEqual(exported.filter((n) => /flash.*id/i.test(n)), [],
    'the library grew a flash id table, and a flash id is a property of the unit');
});

test('the misc branch matches on the reply code, not on the whole first byte', () => {
  // Every other branch of `decodeReply` masks the low nibble off before comparing, because the nibble
  // is the payload length rather than part of the identity. This one tested `first === MISC_REPLY`,
  // whose `0xC2` includes a declared length of two, so a misc reply declaring any other length fell
  // past the branch entirely and out of the decoder. Nothing else in the protocol occupies `0xC0`, so
  // masking cannot swallow another reply.
  //
  // The corpus of real replies all declare two, which is why nothing failed. That is the reason to
  // pin it rather than to leave it: a length nobody has seen is exactly what a new architecture sends.
  assert.equal(MISC_REPLY_CODE, 0xc0);
  const three = new Uint8Array(REPORT_SIZE);
  three[0] = MISC_REPLY_CODE | 0x03;
  three[1] = MISC_RAM;
  three[2] = 0x12;
  three[3] = 0x34;
  const reply = decodeReply(three);
  assert.equal(reply.kind, 'misc', 'a misc reply declaring three bytes is still a misc reply');
  if (reply.kind !== 'misc') return;
  assert.equal(reply.selector, MISC_RAM);
  assert.equal(reply.value, 0x12);
  assert.equal(reply.word, 0x1234);
  // And the declared two is unchanged, which is what says the fix widened nothing else.
  const two = new Uint8Array(REPORT_SIZE);
  two[0] = MISC_REPLY;
  two[1] = MISC_RAM;
  two[2] = 0x5a;
  const usual = decodeReply(two);
  assert.equal(usual.kind === 'misc' && usual.word, 0x5a00);
});

test('the battery read is READ_MISC selector 0x0C with its detail, a read the transport passes, and a detail without an arm is refused', async () => {
  const { hardwareFeatureRequest, isReadOnlyReport, HARDWARE_FEATURE_BATTERY, HARDWARE_FEATURE_FLAG, ProtocolError } =
    await import('../../src/internal.ts');
  // The parameter's low byte picks the arm, 0 the flag byte and 1 the battery level.
  const battery = hardwareFeatureRequest(HARDWARE_FEATURE_BATTERY);
  assert.deepEqual([...battery.subarray(0, 4)], [...readMiscRequest(0x0c, 1).subarray(0, 4)]);
  assert.deepEqual([...battery.subarray(1, 4)], [0x0c, 0x00, 0x01]);
  assert.ok(isReadOnlyReport(battery));
  assert.ok(isReadOnlyReport(hardwareFeatureRequest(HARDWARE_FEATURE_FLAG)));
  // A detail above 1 answers whatever the previous command left, so it is never built.
  assert.throws(() => hardwareFeatureRequest(2), ProtocolError);
});

test('a hardware feature reply carries its value high byte first, as the Harmony 650 sends it', () => {
  // The 650's 0.2 build emits 0xD64 and then 0xD63, PRODH and then PRODL; the bytes are the first
  // battery reading taken, on the bench 650.
  const report = new Uint8Array(REPORT_SIZE);
  report.set([MISC_REPLY, 0x0c, 0x0b, 0x2c]);
  const reply = decodeReply(report);
  assert.equal(reply.kind, 'misc');
  if (reply.kind === 'misc') {
    assert.equal(reply.selector, 0x0c);
    assert.deepEqual([...reply.bytes], [0x0b, 0x2c]);
    assert.equal(reply.word, 2860);
  }
});

test('a version block states its firmware state: the mode by the software type, and whether a newer firmware exists by its version against the newest Logitech names for its skin', () => {

  // A Harmony 650, skin 72, running its application 0.2: Logitech names 0.4.
  const h650 = firmwareState(readVersion(encodeVersionBlock({ firmware: 0x02, architecture: 14, skin: 72 })));
  assert.deepEqual(h650, { mode: 'application', running: true, againstNewest: { kind: 'newer exists', running: '0.2', newest: '0.4' } });
  // A Harmony One, skin 54, on 3.4, the newest.
  assert.equal(firmwareState(readVersion(encodeVersionBlock({ firmware: 0x34, architecture: 12, skin: 54 }))).againstNewest.kind, 'newest');

  // The control: the same Harmony One block in safe mode, software type 4, is not compared, since what answers in
  // safe mode is not the application.
  const safe = firmwareState(readVersion(encodeVersionBlock({ firmware: 0x34, architecture: 12, softwareType: 4, skin: 54 })));
  assert.equal(safe.mode, 'safe mode');
  assert.equal(safe.running, false);
  assert.equal(safe.againstNewest.kind, 'unknown');
  // A Harmony 700 in safe mode, skin 66: a remote there reports its safe mode image's version, 2.3, and not its
  // application's, which on the unit measured was 2.8. Compared, 2.3 would read as a newer firmware existing, so
  // nothing is compared, `reference/usb-protocol/version-block.md`.
  const h700 = firmwareState(readVersion(encodeVersionBlock({ firmware: 0x23, architecture: 14, softwareType: 4, skin: 66 })));
  assert.deepEqual(h700, {
    mode: 'safe mode',
    running: false,
    againstNewest: { kind: 'unknown', running: '2.3', why: 'the remote is in safe mode, so its version is not the application\'s' },
  });
  // A software type nobody has seen is named by its number.
  assert.equal(firmwareState(readVersion(encodeVersionBlock({ firmware: 0x34, architecture: 12, softwareType: 9, skin: 54 }))).mode, 'software type 9');

});

test('a product string states the firmware state off the bus: the software type before the dash, the version after it against the newest for the skin bcdDevice carries, and the two recovery strings with no version', () => {

  // A Harmony 350 running 1.4.0, bcdDevice 0x1104, skin 104: the newest Logitech names.
  assert.deepEqual(firmwareStateOfProduct({ product: 'Harmony Remote 0-1.4.0', release: 0x1104 }),
    { mode: 'application', running: true, againstNewest: { kind: 'newest', running: '1.4.0', newest: '1.4.0' } });
  // A Harmony 300 whose bcdDevice names the family's base skin 78: the same version the list names for both.
  assert.equal(firmwareStateOfProduct({ product: 'Harmony Remote 0-1.4.0', release: 0x1078 })?.againstNewest.kind, 'newest');
  // A Harmony 600 on 0.2.0: the list names 0.3.
  assert.equal(firmwareStateOfProduct({ product: 'Harmony Remote 0-0.2.0', release: 0x1071 })?.againstNewest.kind, 'newer exists');

  // The controls: the 350 in safe mode, software type 4, is not compared; the two strings with no version name
  // their role; a string of no Harmony's form, or none, is no state.
  const safe = firmwareStateOfProduct({ product: 'Harmony Remote 4-1.4.0', release: 0x1104 });
  assert.equal(safe?.mode, 'safe mode');
  assert.equal(safe?.running, false);
  assert.equal(safe?.againstNewest.kind, 'unknown');
  assert.equal(firmwareStateOfProduct({ product: 'Harmony Safe Mode!', release: 0x0916 })?.mode, 'safe mode');
  assert.equal(firmwareStateOfProduct({ product: 'Harmony Bootloader', release: undefined })?.mode, 'bootloader');
  assert.equal(firmwareStateOfProduct({ product: 'Harmony Keyboard', release: 0x1104 }), undefined);
  assert.equal(firmwareStateOfProduct({ product: undefined, release: 0x1104 }), undefined);

});

test('an identity file states the firmware state where the product string states none: fw_type, fw_ver and skin, a Touch against its newest and the file family\'s safe mode not compared', () => {

  const identity = (lines: string): Map<string, string> => new Map(lines.split('\n').map((line) => {

    const at = line.indexOf(' ');

    return [line.slice(0, at), line.slice(at + 1)] as [string, string];

  }));

  // A Harmony Touch on 4.15.330, the newest the update service names for skin 99; on the preview's 4.15.250 a newer
  // one exists.
  assert.deepEqual(firmwareStateOfIdentity(identity('arch 0x11\nskin 0x63\nfw_ver 4.15.330\nfw_type 0x00')),
    { mode: 'application', running: true, againstNewest: { kind: 'newest', running: '4.15.330', newest: '4.15.330' } });
  assert.equal(firmwareStateOfIdentity(identity('skin 0x63\nfw_ver 4.15.250\nfw_type 0x00'))?.againstNewest.kind, 'newer exists');

  // A Harmony 300 on its application, skin 79, and in safe mode, where the version is safe mode's own and not compared.
  assert.equal(firmwareStateOfIdentity(identity('arch 0x10\nskin 0x4F\nfw_ver 1.4.0\nfw_type 0x00'))?.againstNewest.kind, 'newest');
  const safe = firmwareStateOfIdentity(identity('arch 0x10\nskin 0x4E\nfw_ver 1.2.0\nfw_type 0x04'));
  assert.equal(safe?.mode, 'safe mode');
  assert.equal(safe?.running, false);
  assert.equal(safe?.againstNewest.kind, 'unknown');

  // The controls: no type or no version is no state, and a skin missing leaves the comparison unknown.
  assert.equal(firmwareStateOfIdentity(identity('skin 0x63\nfw_ver 4.15.330')), undefined);
  assert.equal(firmwareStateOfIdentity(identity('skin 0x63\nfw_type 0x00')), undefined);
  assert.equal(firmwareStateOfIdentity(identity('fw_ver 4.15.330\nfw_type 0x00'))?.againstNewest.kind, 'unknown');

});

test('the bench Harmony Touch\'s identity file states its firmware running and the newest for its skin', skipUnless('touch_sysinfo'), () => {

  // The identity file as the unit served it on arrival, read through the read only route; a Touch has no safe mode, so
  // running is its whole state, and its version is set against the update service's newest for skin 99.
  const sysinfo = parseSysInfo(new TextDecoder().decode(load('touch_sysinfo')));
  assert.deepEqual(firmwareStateOfIdentity(sysinfo),
    { mode: 'application', running: true, againstNewest: { kind: 'newest', running: '4.15.330', newest: '4.15.330' } });

});
