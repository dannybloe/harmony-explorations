/**
 * The Harmony command protocol, encoding and decoding only.
 *
 * Everything here is derived from `reference/usb-protocol/`, which is derived from the firmware
 * images. No I/O: this module turns commands into 64 byte reports and reports back into replies,
 * so all of it is testable without a remote attached, which matters because the remotes are
 * irreplaceable and the interesting failure modes are in the encoding.
 *
 * Two properties of the protocol shape this module more than anything else:
 *
 *   * **The first byte is a command in the high nibble and a payload length in the low nibble**,
 *     and the length mapping is not linear. Getting the nibble wrong does not produce an error,
 *     it produces a command the firmware reads with the wrong number of arguments.
 *   * **Responses are asynchronous.** Every handler in the firmware parses its arguments, sets a
 *     state variable and returns; the work happens later when the main loop sees that state. So
 *     writing a command does not mean a reply is waiting, and a host that assumes otherwise will
 *     read an empty report and conclude the device is broken.
 */

import { firmwareAgainstNewest, type FirmwareAgainstNewest } from '@freeharmony-sdk/base/models';

/**
 * A reply that does not have the shape its command gives it, or a request that cannot be built: an argument that
 * does not fit its field, such as an address past 24 bits, a count past 16 bits, a payload too long, or a value that
 * is not a byte. A request refused that way is refused before anything is sent.
 */
export class ProtocolError extends Error {}

/** The seven commands every image dispatches. `reference/usb-protocol/commands.md`. */
export const GET_VERSION = 0x10;
export const WRITE_FLASH = 0x30;
export const WRITE_FLASH_DATA = 0x40;
export const READ_FLASH = 0x50;
export const START_IRCAP = 0x70;
export const STOP_IRCAP = 0x80;
export const WRITE_MISC = 0xa0;
export const READ_MISC = 0xb0;
export const ERASE_FLASH = 0xd0;
/** `0xE0` is an escape: the payload byte selects the kind of reset. `0xE1` is it with length 1. */
export const ESCAPE = 0xe0;

/**
 * The commands that only read, as an **allow list**.
 *
 * Stated this way round on purpose. A list of mutating commands has to be complete to be safe, and
 * the one thing this repository has learned twice is that a missing table entry gets treated as
 * permission: `WRITABLE_CEILING`'s hole read as "no ceiling" until section 139, and `0x0F`'s band
 * table answered for an architecture it had never been measured on. An allow list fails the other
 * way, so a command nobody has classified is refused rather than sent.
 *
 * `START_IRCAP` and `STOP_IRCAP` are deliberately absent: `0x70` changes a remote's state rather
 * than reporting it, so this list refuses it. **That refusal is this allow list and not the write
 * flag**, which is what the sentence here used to claim: no method on `HarmonyRemote` sends `0x70`,
 * no rail in `rails.ts` mentions it, and `HARMONY_ENABLE_WRITES=1` would not enable it, because
 * there is nothing to enable. Worth stating exactly, since whoever implements infrared learning will
 * come looking for a flag to lift and there is none; what they have to add is the command, its
 * classification and a rail.
 */
export const READ_ONLY_COMMANDS: ReadonlySet<number> = new Set([
  GET_VERSION,
  READ_FLASH,
  READ_MISC,
]);

/**
 * The one `GET_VERSION` sub-command classified as a read: `0x13 0xB2 hi lo`, read one setting of the
 * settings store, section 304. Its executor calls the store's lookup and answers; the lookup marks and
 * erases nothing, which is the start up read at `0xE1DE` and a different routine. Exactly three payload
 * bytes, so no longer report riding on `0xB2` is admitted.
 */
export const SETTINGS_READ = 0xb2;

/** The highest setting the store will look up: both of its routines refuse `0xFF` and above. */
export const SETTING_MAX = 0xfe;

/** `0x13 0xB2 0x00 setting`: read one setting of the arch 14 settings store. Section 304. */
export function settingsReadRequest(setting: number): Uint8Array {
  if (!Number.isInteger(setting) || setting < 0 || setting > SETTING_MAX) {
    // Refused rather than sent, because the remote answers a refused lookup with `0xFF`, which is
    // also what an empty slot holds: the reply could not say which one happened.
    throw new ProtocolError(`setting ${setting} is outside 0 to 0x${SETTING_MAX.toString(16)}`);
  }
  return encodeRequest(GET_VERSION, [SETTINGS_READ, 0x00, setting]);
}

/**
 * The reply to a settings read, section 304: `0xF0 0x11 0xB2 0x01 0x01 0x01 value`. Read off the 0.2
 * firmware and **seen on the Harmony 600** on 1 October 2026. Strict on purpose: a reply that differs
 * anywhere in its frame is an error carrying the bytes, rather than a value taken from whichever
 * position looked plausible. `decodeReply` would read it as a bare acknowledgement of a command
 * `0x11` and drop the rest, which is why it has its own reader.
 */
export const SETTINGS_REPLY_FRAME: readonly number[] = [0xf0, 0x11, SETTINGS_READ];
/**
 * The fourth byte of a settings read's reply, which is always 1.
 *
 * **This said 4, as the value when an error flag is clear, and the first read off a remote refused
 * on it.** The flag is `0xD4B`, which the execution path sets to 1 at `0xC65C` before it dispatches
 * on the state, and which the settings read never clears, so the byte the reply builder derives from
 * it is 1 on every settings read. The 4 is what a command that clears the flag answers. So it is not a
 * status of the read at all, and the reading that it was came from reading the builder without the code
 * in front of it.
 *
 * **This went on to say the settings write answers 4 on success, and that was wrong too**, found when
 * the write was read before it was ever sent: its executor at `0xCD04` clears the flag only when the
 * write routine returns nonzero, and the routine returns 0 on success, so a successful write answers 1
 * and a failed one 4. `decodeSettingsWriteReply` is built on the corrected reading.
 */
export const SETTINGS_READ_STATUS = 0x01;

export function decodeSettingsReply(report: Uint8Array): number {
  const head = [...report.subarray(0, 7)];
  const shown = head.map((b) => b.toString(16).padStart(2, '0')).join(' ');
  const framed = SETTINGS_REPLY_FRAME.every((b, i) => report[i] === b) && report[4] === 0x01 && report[5] === 0x01;
  if (!framed) throw new ProtocolError(`not a settings read reply: ${shown}`);
  if (report[3] !== SETTINGS_READ_STATUS) {
    throw new ProtocolError(`the settings read answers ${report[3]} where every read answers 1: ${shown}`);
  }
  return report[6] as number;
}

/**
 * The settings write, `0x14 0xB3 0x00 setting value`, section 304. **Not a read**, and nothing in
 * `isReadOnlyReport` lets it through: it reaches a remote only through `HarmonyRemote.writeSettings`,
 * behind `assertSettingsWriteAllowed`, and its encoder is `settingsWriteRequest` in `writes.ts`, which
 * the barrel does not export.
 *
 * Read on the 0.2 build before it was ever sent. The parser at `0xC13C` takes the setting high byte
 * first and then the value; the executor at `0xCD04` calls `0xDD16`, which calls the append at
 * `0xDB60`. That refuses a setting of `0xFF` or more with 5 and an absent active block with 6, returns
 * **0 without writing** when the setting already holds the value, finds the block's first free record
 * and programs the two bytes there as one word, `EECON1` `0x24` and the `0x55 0xAA` unlock at `0xD276`,
 * reads them back and returns 7 on a mismatch, and returns 4 when the block has no free record, which
 * `0xDD16` answers by copying the latest values to the other block, `0xD442`, and trying again, and
 * when that is still 4 by erasing both blocks and formatting block 0, which loses every saved setting,
 * and trying once more. **A write landing on the block's last record also starts the copy**, at
 * `0xDCF8`, so an erase of internal program memory can follow a write that answers success. Section 305.
 */
export const SETTINGS_WRITE = 0xb3;

/** What the write routine returns, by the number its reply carries. Read at `0xDB60`. */
export const SETTINGS_WRITE_CODES: Readonly<Record<number, string>> = {
  0: 'written, or already holding the value',
  4: 'the store has no free record, even after the firmware copied it and then erased and formatted both blocks',
  5: 'the setting is 0xFF or more',
  6: 'neither block of the store is active',
  7: 'the bytes read back differ from the bytes written',
};

/**
 * The reply to a settings write: `0xF0 0x11 0xB3`, then 1 when the routine returned 0 and 4 when it did
 * not, `0x01 0x01`, and the return code. Throws on anything but success, with the code's meaning.
 */
export function decodeSettingsWriteReply(report: Uint8Array): void {
  const shown = [...report.subarray(0, 7)].map((b) => b.toString(16).padStart(2, '0')).join(' ');
  const framed = report[0] === 0xf0 && report[1] === 0x11 && report[2] === SETTINGS_WRITE
    && report[4] === 0x01 && report[5] === 0x01;
  if (!framed) throw new ProtocolError(`not a settings write reply: ${shown}`);
  const code = report[6] as number;
  if (report[3] === SETTINGS_READ_STATUS && code === 0) return;
  throw new ProtocolError(
    `the settings write answered code ${code}, ${SETTINGS_WRITE_CODES[code] ?? 'which is unread'}: ${shown}`,
  );
}

/**
 * Whether a whole report only reads, which is narrower than its command being on the list above.
 *
 * **`GET_VERSION` reads only when it carries no payload**, section 304. On arch 14 (Harmony 600, 650
 * and 700) a `0x1N` report with a nonzero length nibble is not a version request at all: its first
 * payload byte becomes the command state, from `0x10` to `0x35` or `0xA0` to `0xC5`, among them
 * `0xB1`, which writes any byte of data memory while the report is still being parsed, `0xB3`, which
 * appends a record to the settings store in the remote's own program memory, and `0xBD`, which
 * programs a word of it with no argument at all. Keying on the high nibble alone let all three through
 * as reads. So the bare `0x10` passes, and so does the settings read `0x13 0xB2`, which is classified
 * by its second byte, and every other payload is refused. It is an allow list of one sub-command
 * rather than a refusal of the three writes found, for the reason `READ_ONLY_COMMANDS` gives: most of
 * the 76 states a payload can select are unread.
 */
export function isReadOnlyReport(report: Uint8Array): boolean {
  const first = report[0] ?? 0;
  const command = first & 0xf0;
  if (!READ_ONLY_COMMANDS.has(command)) return false;
  if (command !== GET_VERSION) return true;
  const length = first & 0x0f;
  return length === 0 || (length === 3 && report[1] === SETTINGS_READ);
}

export const COMMAND_NAMES: Readonly<Record<number, string>> = {
  [GET_VERSION]: 'GET_VERSION',
  [WRITE_FLASH]: 'WRITE_FLASH',
  [WRITE_FLASH_DATA]: 'WRITE_FLASH_DATA',
  [READ_FLASH]: 'READ_FLASH',
  [START_IRCAP]: 'START_IRCAP',
  [STOP_IRCAP]: 'STOP_IRCAP',
  [WRITE_MISC]: 'WRITE_MISC',
  [READ_MISC]: 'READ_MISC',
  [ERASE_FLASH]: 'ERASE_FLASH',
  [ESCAPE]: 'ESCAPE',
};

/** The state each command sets, which is what the main loop later dispatches on. */
export const COMMAND_STATES: Readonly<Record<number, number>> = {
  [GET_VERSION]: 1,
  [WRITE_FLASH]: 2,
  [READ_FLASH]: 4,
  [START_IRCAP]: 5,
  [ERASE_FLASH]: 8,
  [WRITE_MISC]: 9,
  [READ_MISC]: 10,
};

/** Both directions use 64 byte reports, so the largest payload is 63 bytes. */
export const REPORT_SIZE = 64;
export const MAX_PAYLOAD = REPORT_SIZE - 1;

/**
 * The low nibble to payload length mapping the firmware implements.
 *
 * Nibbles 0 to 7 pass through; `8`, `9` and `A` mean 15, 31 and 63. Those are 2^4-1, 2^5-1 and
 * 2^6-1, and 63 plus the command byte is exactly the 64 byte report the descriptors declare,
 * which is the closure that says this reading is right: a misreading would not land on the
 * report size. Nibbles `B` to `F` pass through as well, so 11 to 15, and are almost certainly
 * unused since 8 to 10 already cover those lengths and more.
 */
export function payloadLengthForNibble(nibble: number): number {
  if (nibble < 0 || nibble > 0xf) throw new ProtocolError(`not a nibble: ${nibble}`);
  if (nibble === 0x8) return 15;
  if (nibble === 0x9) return 31;
  if (nibble === 0xa) return 63;
  return nibble;
}

/**
 * The nibble to use for a payload of `length` bytes: the smallest one that encodes it exactly.
 *
 * Exactly, not "at least": the firmware reads its arguments from fixed offsets and takes the
 * length as the number of bytes present, so padding a five byte request out to a nibble that
 * says 15 is a different request, not a longer one.
 */
export function nibbleForPayloadLength(length: number): number {
  for (let nibble = 0; nibble <= 0xa; nibble += 1) {
    if (payloadLengthForNibble(nibble) === length) return nibble;
  }
  throw new ProtocolError(
    `no length nibble encodes ${length} payload bytes (0 to 7, 15, 31 and 63 are encodable)`,
  );
}

/**
 * One request, as the 64 byte report to write.
 *
 * Reports are always the full 64 bytes, zero padded. The firmware reads only as many argument
 * bytes as the command's parser asks for, so the padding is inert, but a short buffer is not:
 * `hid_write` sends what it is given.
 */
export function encodeRequest(command: number, payload: readonly number[] = []): Uint8Array {
  if ((command & 0x0f) !== 0) {
    throw new ProtocolError(
      `command 0x${command.toString(16)} has bits in its low nibble, which is the length field`,
    );
  }
  if (payload.length > MAX_PAYLOAD) {
    throw new ProtocolError(`payload of ${payload.length} bytes exceeds ${MAX_PAYLOAD}`);
  }
  for (const byte of payload) {
    if (!Number.isInteger(byte) || byte < 0 || byte > 0xff) {
      throw new ProtocolError(`payload byte ${byte} is not a byte`);
    }
  }
  const report = new Uint8Array(REPORT_SIZE);
  report[0] = command | nibbleForPayloadLength(payload.length);
  report.set(payload, 1);
  return report;
}

/** A 24-bit address, most significant byte first, which is the order every command uses. */
export function address24(address: number): number[] {
  if (!Number.isInteger(address) || address < 0 || address > 0xffffff) {
    throw new ProtocolError(`address 0x${address.toString(16)} does not fit in 24 bits`);
  }
  return [(address >>> 16) & 0xff, (address >>> 8) & 0xff, address & 0xff];
}

export function count16(count: number): number[] {
  if (!Number.isInteger(count) || count < 0 || count > 0xffff) {
    throw new ProtocolError(`count ${count} does not fit in 16 bits`);
  }
  return [(count >>> 8) & 0xff, count & 0xff];
}

/** `GET_VERSION`: no arguments established, parsed inline in the USB callback. */
export function getVersionRequest(): Uint8Array {
  return encodeRequest(GET_VERSION);
}

/**
 * `READ_FLASH`: a 24-bit address and a 16-bit count, both most significant byte first.
 *
 * The top address byte is also the region selector, which `validateRegionByte` explains.
 */
export function readFlashRequest(address: number, count: number): Uint8Array {
  return encodeRequest(READ_FLASH, [...address24(address), ...count16(count)]);
}



/** `READ_MISC`: a selector and a 16-bit parameter, high byte first. */
export function readMiscRequest(selector: number, parameter: number): Uint8Array {
  if (!Number.isInteger(selector) || selector < 0 || selector > 0xff) {
    throw new ProtocolError(`selector ${selector} is not a byte`);
  }
  return encodeRequest(READ_MISC, [selector, ...count16(parameter)]);
}


/**
 * The `READ_MISC` and `WRITE_MISC` selectors the arch 14 firmware actually services.
 *
 * **`RAM` is `0x07` here, not `0x06`.** libconcord's header names `MISC_RAM` as `0x06`, and
 * `0x06` on this architecture is a different accessor entirely, so taking the upstream number on
 * faith would have read the wrong thing and still returned a plausible byte. `0x03`, which
 * upstream calls `MISC_QUEUE_ACTION`, is not in the chain at all, and `0x09`,
 * `MISC_QUEUE_EVENT`, is accepted and does nothing. So there is no event injection. An action can be
 * queued all the same, by command state `0x34` of a version request with a payload, section 326,
 * which `isReadOnlyReport` refuses like every other payload state.
 */
export const MISC_RAM = 0x07;

/**
 * `WRITE_MISC` and `READ_MISC` selector `0x06` on arch 14: the **firmware update status byte**, data
 * memory `0x100`, which the safe mode image reads at start up to decide whether to install the
 * application staged in external flash. Section 295.
 *
 * Its **address is one byte and its value is one byte**, which is not the shape `writeMiscRequest`
 * sends. The safe mode image's `WRITE_MISC` parser reads the packet's bytes in order into
 * `0xD09`, `0xD0B`, `0xD0A`, `0xD0D` and `0xD0C`, and the selector 6 arm stores `0xD0B` as the
 * address and `0xD0A` as the value. So a sixteen bit address would put its low byte in the value.
 * Logitech's own firmware upgrade template for skin 66 sends `A3 06 00 02` and `B2 06 00`, and
 * `updateStatusWriteRequest` and `updateStatusReadRequest` build exactly those.
 */
export const MISC_UPDATE_STATUS = 0x06;

/**
 * The values of that byte the safe mode image acts on, from its install routine at `0x02B90` on the
 * Harmony 700's 2.3 safe mode image: 2 means an image is staged and waiting, 4 is read as 2, and the
 * routine writes 0 back when its copy is done. The classic client's `Protocol2.java` names 4
 * `CODE_UPDATE_INTERRUPTED`, which is client sourced and would make reading it as 2 a retry; the
 * firmware says only that the two take one path. 6, and 7 read as 6, take the same path and are unread beyond that.
 */
export const UPDATE_STATUS_NONE = 0x00;
export const UPDATE_STATUS_NEW = 0x02;

/** `B2 06 00`: read the update status byte, the shape Logitech's template sends. */
export function updateStatusReadRequest(): Uint8Array {
  return encodeRequest(READ_MISC, [MISC_UPDATE_STATUS, 0x00]);
}

/**
 * `WRITE_MISC` selector `0x02`, which concordance calls `invalidate_flash` and which touches no
 * flash at all on a Harmony One.
 *
 * **Read from the image before it was ever sent**, `docs/findings.md` section 246, because the
 * comment above about `MISC_RAM` is the standing warning that upstream's selector names have already
 * been wrong for one architecture. Arch 12's `WRITE_MISC` selector chain is at `0x26626` and
 * `chains.py` puts `0x02` at `0x266B2`, which calls `0x2A05E` and then clears bits 2 and 3 of the
 * flags byte at `0x1A4`. `0x2A05E` walks **three** five byte records in **data memory** at `0x0EE8`,
 * clearing bit 0 of each and zeroing its other four bytes, and calls a leaf at `0x27C62` that zeroes
 * a two byte entry per record in a second table at `0x0F24`. Nothing in that call graph reaches any
 * of the flash programmer's gates or wrappers, checked with a positive control from the erase
 * handler, which does reach them.
 *
 * So it drops **cached descriptors**, which is what makes it the right first step of a config write:
 * concordance's own comment says it exists "so that nothing will attempt to reference it while we're
 * working", and arch 12 executes its configuration in place out of the flash about to be erased. It
 * writes nothing persistent, so an aborted write leaves no marker behind and a power cycle would
 * clear it anyway.
 *
 * The name here says what it does rather than what upstream calls it, for the same reason `MISC_RAM`
 * carries its correction: a caller reading `invalidateFlash` would reasonably expect flash to be
 * involved.
 */
export const MISC_INVALIDATE = 0x02;

/**
 * `READ_MISC` selector `0x0C`, the hardware feature read, and the two details it services.
 *
 * Named by Logitech's classic client and then confirmed against all three firmware images, section
 * 212: the parameter's low byte picks an arm, `0` returns one byte of data memory zero extended and
 * `1` returns a sixteen bit value a routine computes. The client calls the first a hardware flag and
 * masks it to bit 0, and the second the battery level.
 *
 * **A detail above 1 is not an error and must not be sent.** The body writes its two reply bytes
 * only inside an arm, so an unimplemented detail returns whatever the previous command left there,
 * which on the wire looks exactly like an answer. That is why these are constants rather than a
 * free parameter.
 *
 * The client offers the battery reading on arch 12 (Harmony One) alone. Both arch 14 images
 * implement it identically, so that is a product decision of theirs rather than a capability. First
 * sent to a Harmony 650, section 340: detail 1 answered 2860 against 2.92 V on a multimeter across the
 * cells, so the battery level is millivolts, sent high byte first.
 */
export const MISC_HARDWARE_FEATURE = 0x0c;
/** One byte, of which the client reads bit 0. */
export const HARDWARE_FEATURE_FLAG = 0;
/** Sixteen bits, so a caller that keeps one byte loses half the value. */
export const HARDWARE_FEATURE_BATTERY = 1;
export const HARDWARE_FEATURE_DETAILS: readonly number[] = [
  HARDWARE_FEATURE_FLAG,
  HARDWARE_FEATURE_BATTERY,
];

/** The `READ_MISC` request for one hardware feature detail, refusing any detail without an arm. */
export function hardwareFeatureRequest(detail: number): Uint8Array {
  if (!HARDWARE_FEATURE_DETAILS.includes(detail)) {
    throw new ProtocolError(`hardware feature detail ${detail} has no arm and would answer stale bytes`);
  }
  return readMiscRequest(MISC_HARDWARE_FEATURE, detail);
}

export const READ_MISC_SELECTORS: readonly number[] = [0x01, 0x06, 0x07, MISC_HARDWARE_FEATURE];
export const WRITE_MISC_SELECTORS: readonly number[] = [
  0x01, 0x02, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b,
];

/**
 * `WRITE_MISC` selector `0x0A`, the restart command: the byte after it is an entry point of the configuration's
 * leading list and the one after that a configuration type. On the Harmony 600, 650, 665 and 700 the arm acts for
 * entry points 5, 7, 8, 9 and 10 and starts that entry, answering `0xF0 0xA0` once the configuration's interpreter has
 * run it; the Harmony One ignores the selector, `reference/usb-protocol/commands.md`.
 */
export const MISC_RESTART = 0x0a;

/**
 * The two entry points a learn session is bracketed with, as Logitech's client brackets it: 7 before `0x70`, whose
 * entry in every configuration read enters the "Ready to learn" screen, and 8 after the stop is answered, whose entry
 * enters "Command Received" and starts the three second timer back to "USB Connected". Neither touches the session as
 * far as read, `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code".
 */
export const RESTART_START_LEARN = 0x07;
export const RESTART_STOP_LEARN = 0x08;

/** Read one byte of the data memory of a running remote. Volatile, and read only. */
/**
 * The escape's sub-commands, `docs/findings.md` section 97, read from both bench architectures.
 *
 * `0x01` clears the command state variable and invalidates whatever address a half finished
 * command had parsed. It is **not** a reset, and it sends no reply at all: the arch 12 path returns
 * `0` directly rather than falling through the shared exit that appends an acknowledgement. So a
 * caller must not wait for one, which is a thing worth stating in code because every other command
 * here does wait.
 *
 * `0x02` and `0x03` set a flag whose single reader drives the top level mode to 3, and mode 3 waits
 * and then executes the PIC18 `RESET` instruction.
 *
 * **`0x02` is implemented since 3 September 2026**, as the last step of a config write: this said the
 * library implemented neither, which was true for as long as nothing here had read what a working
 * write actually does. concordance ends a config write with exactly this report and then waits for
 * the remote to come back on the bus, sections 245 and 246. It goes through `assertResetAllowed`, not
 * `assertSessionEndAllowed`, which still refuses both by number because it takes a lighter
 * permission. `0x03` remains unimplemented and has no caller.
 */
export const ESCAPE_END_SESSION = 0x01;
export const ESCAPE_RESET = 0x02;
export const ESCAPE_RESET_ALT = 0x03;

/**
 * The sub-commands each architecture's escape dispatches. Arch 9 has not been read.
 *
 * **Arch 8 (Harmony 880 and 885) since its write end, decision 30**, read in the 885's application 4.4
 * before anything was sent, `tests/harmony_880_885/test_harmony_885_write_end.py`: the packet parser at `0x157D4` takes
 * the escape before the command switch, `0x01` clears the command state and `0x02` and `0x03` set the
 * flag the main loop turns into a wait and a `RESET`; none replies and any other sub code does nothing.
 * **A row here is a fact about the firmware and not a permission**: the restart is `assertResetAllowed`'s,
 * behind the reset list, and the session end `assertSessionEndAllowed`'s, behind a list of its own that
 * leaves arch 8 out, so stating the dispatch truthfully opens neither by itself.
 */
export const ESCAPE_SUB_COMMANDS: Readonly<Record<number, readonly number[]>> = {
  8: [ESCAPE_END_SESSION, ESCAPE_RESET, ESCAPE_RESET_ALT],
  12: [ESCAPE_END_SESSION, ESCAPE_RESET, ESCAPE_RESET_ALT],
  14: [ESCAPE_END_SESSION, ESCAPE_RESET, ESCAPE_RESET_ALT, 0x05],
};


export function readRamRequest(dataAddress: number): Uint8Array {
  return readMiscRequest(MISC_RAM, dataAddress);
}

/**
 * What a firmware's validator makes of the top address byte of a flash command.
 *
 * Not a host side politeness: this is the device's own rule, so a host that gets it wrong is
 * refused rather than obeyed. `0xFE` and `0xFF` select the MCU's own program memory by table read,
 * an ordinary config flash address is below a per architecture bound, and everything else is
 * rejected.
 *
 * **The bound is that architecture's flash size, and it is not the same on the two bench
 * remotes.** This module used to apply arch 14's `0x20` to arch 12 as well, on the strength of
 * having read one validator and assumed the other matched. Arch 12's is at `0x2637A` in the One's
 * image and its bound is `0x40`, so a One accepts addresses up to `0x400000` and a 600 stops at
 * `0x200000`. Each bound is exactly the capacity of that model's flash part, which is what makes
 * the pair a measurement of the flash size rather than only of the protocol.
 * `docs/findings.md` section 88.
 *
 * The mistake never bit because a Harmony One config is 1.6 MB and ends below `0x200000`, so
 * nothing this project has ever read needed the range it was refusing.
 *
 * **The rule is per architecture, which cost a session's first config read.** A Harmony 525 is
 * silent at `0x010000`, `0x020000` and `0x030000` and answers at `0x820000`, so external flash
 * sits a whole megabyte up and the arch 12 rule refuses every address that works. Measured on the
 * bench on 8 August 2026; `docs/findings.md` section 76. The device says no by saying nothing,
 * which is why a wrong base looks like a broken cable rather than a rejected address.
 */
export type Region =
  | 'config-flash'
  | 'internal-program-memory'
  // The three arch 9 regions below the flash window. All read from its own firmware, section 119,
  // and none of them is flash: the address space the protocol calls "flash" is a set of tagged
  // windows onto different memories, and only one of them is the serial chip.
  | 'eeprom'
  | 'data-memory'
  | 'arch9-tag-30';

/** The architecture whose rule applies when a caller does not say. The two bench targets share it. */
export const DEFAULT_REGION_ARCHITECTURE = 12;

/**
 * The first top address byte this library refuses on arch 8 (Harmony 880 and 885).
 *
 * **Unlike every other row, this bound is not the firmware's, because the firmware has none.** The
 * 885's `READ_FLASH` handler at `0x15886` parses the three address bytes straight into a 24 bit
 * pointer, and the read state at `0x15D0C` fetches every byte through one `TBLRD*` at `0x1A2A8` with
 * no range test anywhere on the way; only `ERASE_FLASH` calls a checker. The processor is a ROMless
 * PIC18LC801 by concordance's table, so the firmware, the configuration and the serial are all
 * program memory reached by table read, and there is no internal window to select with `0xFE`.
 *
 * So the bound is the program memory space itself: a PIC18's table pointer reaches 2 MiB of program
 * memory below `0x200000` and the configuration words above it. The log area every configuration
 * declares ends at `0x1FE000`, section 47, which fits a 2 MiB part; which part the flash id the remote
 * reports, `0x01:0x49`, names is not checked. Nothing in the firmware refuses a read above the bound
 * either, and what it returns there is not checked, which is why the bound is a refusal of a question
 * with no known answer rather than a safety rail.
 *
 * **Reads only.** `ARCHITECTURES_WITH_A_WRITE_TARGET` in `rails.ts` is the write gate. Arch 8 joined it
 * under decision 30 with rows of its own in the erase tables, which is where a write is
 * bounded; this read bound grants nothing, and adding it added no write target. This said arch 8 "is not
 * in it" and that the erase tables "still have no row"<!--superseded--> until then.
 */
export const ARCH8_FLASH_TOP = 0x20;

/**
 * The first top address byte each firmware's validator rejects, per architecture.
 *
 * Read out of the validators themselves: `0x2637A` on the One and `0x13DFE` on the 700, both of
 * which build the bound as a literal and branch on the carry. An architecture that is not listed
 * has no reading and is refused rather than given a neighbour's bound, which is the mistake this
 * table exists to prevent. **Arch 8's row is the exception**: that firmware checks nothing on a read,
 * so its bound is the program memory space rather than a validator's literal, `ARCH8_FLASH_TOP`.
 */
export const FLASH_TOP_BYTE_BOUND: Readonly<Record<number, number>> = {
  8: ARCH8_FLASH_TOP, // 2 MiB, the PIC18's program memory space, and no validator
  12: 0x40, // 4 MiB, an Atmel AT49BV322A
  14: 0x20, // 2 MiB, an EON F16
};
/**
 * Arch 9 addresses its serial flash from here, one megabyte up, and it is the one architecture
 * whose rule is a window rather than a ceiling.
 *
 * Measured on a live 525 by trying addresses until one answered, section 76, and **confirmed from
 * its own firmware since**: the validator refuses below `0x80` and at or above `0x88`, which is
 * eight 64 KiB blocks and exactly the 512 KiB the part holds. Section 88.
 */
/**
 * The architecture whose `READ_MISC` executor has a body for selector `0x01` and for nothing else.
 *
 * Sections 90 and 137. Every other selector emits two bytes the firmware has just cleared, so a RAM
 * read there returns a zero indistinguishable from a real one. Named rather than written inline
 * because it is a property of the firmware and the refusal that uses it should say which.
 */
export const ARCH_WITHOUT_A_RAM_READ = 9;
export const ARCH9_FLASH_TOP_MIN = 0x80;
export const ARCH9_FLASH_TOP_MAX = 0x87;

/**
 * The four windows arch 9's validator accepts before it reaches the flash range test, with the
 * offset bound each one carries. Read out of the validator's own `XORLW` chain, section 119.
 *
 * **This table is why section 88's reading was incomplete rather than wrong.** That section read
 * from `0x02E30`, which is the *default arm*: four cases are tested above it at `0x02E14`, and the
 * bound test only applies to a top byte that matched none of them. So "arch 9's flash is 0x80 to
 * 0x87" describes what a top byte outside these four gets, and this library refused three regions
 * the firmware serves.
 *
 * Each bound is the literal the validator subtracts against, and each is exactly a documented size
 * of the PIC18F4550, which is the independent closure: 256 bytes of EEPROM, 2048 of RAM, 32 KiB of
 * program flash. The `0x30` window is 8 bytes and its read handler branches straight to the common
 * exit without fetching anything, so it is named for its tag and not for a memory.
 */
export const ARCH9_WINDOWS: Readonly<Record<number, { region: Region; bound: number }>> = {
  0x00: { region: 'internal-program-memory', bound: 0x8000 },
  0x20: { region: 'eeprom', bound: 0x0100 },
  0x30: { region: 'arch9-tag-30', bound: 0x0008 },
  0x40: { region: 'data-memory', bound: 0x0800 },
};


/**
 * The architectures whose address rule has been read, so whose flash this library can address.
 *
 * `models.ts` carries 2, 3, 7, 8 and 10 as well, and none of them is here, so a skin's architecture
 * is not necessarily one a caller can pass to `RemoteOptions`. Stated as a list rather than left as
 * "the keys of two tables" because a docstring in `models.ts` claimed the opposite and nothing could
 * contradict it. Section 139.
 */
export const ADDRESSABLE_ARCHITECTURES: readonly number[] = [
  ARCH_WITHOUT_A_RAM_READ,
  ...Object.keys(FLASH_TOP_BYTE_BOUND).map(Number),
];

export function validateRegionByte(
  topByte: number,
  architecture: number = DEFAULT_REGION_ARCHITECTURE,
  offset?: number,
): Region {
  if (architecture === 9) {
    // Internal program memory is at plain low addresses on this part, a PIC18LF4550 with 32 KiB
    // of it, so the top byte is `0x00` and there is no `0xFE` window. It is still reported as
    // internal, which is what keeps the **odd count** refusal over it: on arch 12 (Harmony One) an
    // odd internal read never terminates, section 94, and nothing establishes that arch 9 (Harmony
    // 525) does not. Called a one chunk cap here and in two other places, which was the bound tried
    // before the mechanism was read: 124 bytes is two chunks and is fine.
    const window = ARCH9_WINDOWS[topByte];
    if (window) {
      // The bound is the firmware's, so enforcing it here only ever agrees with the device. Checked
      // when the caller passes an offset, which `regionOf` always does: a top byte on its own is
      // still answerable, which is what keeps this callable from a test.
      if (offset !== undefined && offset >= window.bound) {
        throw new ProtocolError(
          `arch 9 window 0x${topByte.toString(16)} ends at 0x${window.bound.toString(16)}, ` +
            `and 0x${offset.toString(16)} is past it`,
        );
      }
      return window.region;
    }
    if (topByte >= ARCH9_FLASH_TOP_MIN && topByte <= ARCH9_FLASH_TOP_MAX) return 'config-flash';
    throw new ProtocolError(
      `arch 9 rejects 0x${topByte.toString(16)} as a top address byte; its flash is at 0x80 to ` +
        `0x87 and its other windows are 0x00, 0x20, 0x30 and 0x40`,
    );
  }
  if (architecture === 8) {
    // One address space and no internal window, so 0xFE and 0xFF are refused here rather than
    // reaching the arm below, which would call them internal program memory. On this part they
    // select no memory of their own. `ARCH8_FLASH_TOP` has the reading.
    if (topByte < ARCH8_FLASH_TOP) return 'config-flash';
    throw new ProtocolError(
      `architecture 8 has one program memory space below 0x${(ARCH8_FLASH_TOP << 16).toString(16)} `
        + `and no internal window, so 0x${topByte.toString(16)} is not an address on it`,
    );
  }
  // The internal window is tested first and by masking bit 0 off, which is why both 0xFE and 0xFF
  // select it: the One's validator does `BCF` then compares against 0xFE, so the two bytes are one
  // case rather than two.
  if (topByte === 0xfe || topByte === 0xff) return 'internal-program-memory';
  const bound = FLASH_TOP_BYTE_BOUND[architecture];
  if (bound === undefined) {
    throw new ProtocolError(
      `no flash address bound recorded for architecture ${architecture}: refusing to guess one`,
    );
  }
  if (topByte < bound) return 'config-flash';
  throw new ProtocolError(
    `architecture ${architecture} rejects 0x${topByte.toString(16)} as a top address byte; ` +
      `its flash ends below 0x${(bound << 16).toString(16)}`,
  );
}

export function regionOf(address: number, architecture?: number): Region {
  return validateRegionByte((address >>> 16) & 0xff, architecture, address & 0xffff);
}

/**
 * `0xF0 cmd` is a bare acknowledgement, naming the command it acknowledges.
 *
 * **Measured, and it corrects an assumption made here first.** The length nibble is `0`, and the
 * command byte follows anyway. So `0xF0` arrives as `f0 50` at the end of a `READ_FLASH`, not as
 * `f1 50`. This module used to compute the acknowledged command's position from the nibble, which
 * meant the real reply decoded as "acknowledgement with no command byte"; the test that passed was
 * asserting the assumption rather than the device. Responses reuse the request encoding for their
 * code, and for data chunks they use it for the length too, but an acknowledgement does not.
 */
export const ACK = 0xf0;

/**
 * The code a `READ_FLASH` data chunk carries, which was unestablished until it was measured.
 *
 * The reply is a series of `0x6A` reports: nibble `A`, so 63 payload bytes, of which **the first is
 * a sequence byte and 62 are data**. That resolves the firmware's 63 by arithmetic rather than by
 * proximity: the chunking code compares the remaining count against 63, and 63 is the payload the
 * largest length nibble can describe, and one of those bytes is the sequence. The final short chunk
 * carries a literal nibble, then `0xF0 0x50` ends the command.
 */
export const FLASH_DATA = 0x60;

/**
 * A chunk's sequence byte advances by `0x11` per chunk: `0x01`, `0x12`, `0x23`, `0x34` and so on.
 *
 * So the low nibble is this chunk's number and the high nibble is the previous one's, both wrapping
 * at 16. Checking it is what turns a dropped report from silent corruption into an error, and a
 * dropped report is the failure mode a chunked transfer over HID actually has.
 */
export const FLASH_SEQUENCE_STEP = 0x11;

export function nextFlashSequence(previous: number): number {
  return (previous + FLASH_SEQUENCE_STEP) & 0xff;
}

/** Data bytes in a full chunk: 63 payload bytes less the sequence byte. Measured. */
export const FLASH_CHUNK_DATA = 62;
/** `READ_MISC` replies with this: two payload bytes, the selector echoed and one data byte. */
export const MISC_REPLY = 0xc2;
/**
 * The reply code alone, without the length nibble.
 *
 * **Matched on the code like every other branch, not on the whole byte.** `decodeReply` tested
 * `first === MISC_REPLY`, so a reply declaring any payload length but two fell past the misc branch
 * entirely, while the acknowledgement, data and version branches all mask first. Nothing else in the
 * protocol occupies `0xC0`, so masking cannot swallow another reply, and the nibble still decides the
 * payload extent as it does everywhere else.
 */
export const MISC_REPLY_CODE = MISC_REPLY & 0xf0;
/** `GET_VERSION` replies with this high nibble, whatever the generation. */
export const VERSION_REPLY_CODE = 0x20;
/** What an arch 12 or arch 14 remote answers: this byte, then twelve fields. */
export const VERSION_REPLY = 0x28;
/**
 * The twelve fields of an arch 12 or arch 14 version block. Ten of them are not named yet.
 *
 * **Twelve is not universal and the nibble is what says so.** A Harmony 525 answers `0x27` and
 * seven fields, measured on the bench on 8 August 2026. On the two MyHarmony era remotes the byte
 * is `0x28` while the firmware copies twelve, so the nibble is a floor there rather than a count,
 * and concordance reads it the same way: it accepts 5, 7 or 8 and branches on which.
 * `docs/findings.md` section 76.
 */
export const VERSION_FIELD_COUNT = 12;
/** The nibble the MyHarmony era answers, where the block is longer than the nibble states. */
export const VERSION_NIBBLE_LONG = 8;
/**
 * The shortest block a caller may treat as an identity.
 *
 * Seven, because that is what a Harmony 525 answers and every field of it is identified. Five is
 * what concordance also accepts, and a block that short carries no architecture and no skin, so it
 * would be an identity with the two fields worth having missing.
 */
export const VERSION_FIELD_COUNT_MIN = 7;

/**
 * Field 4 carries the architecture in its high nibble and the software type in its low one.
 *
 * `docs/findings.md` sections 87 and 116. The software type is Logitech's own word and their own
 * values: 0 application, 1 test mode, 3 boot mode, 4 safe mode.
 */
export const VERSION_FIELD_ARCH_AND_TYPE = 4;
/** Software type 4, which a remote in safe mode reports. Measured on a 525, section 118. */
export const SOFTWARE_TYPE_SAFE_MODE = 4;

/**
 * The architecture a remote states in its own version block, or undefined if the block is too short.
 *
 * @privateRemarks
 * **This exists because the tools were reading the version block, printing the architecture, and
 * then throwing it away.** `read-window.ts` defaulted the region validator to arch 12 while holding
 * a reply that said 9, so a legitimate read of a 525's flash was refused with a message naming the
 * wrong architecture, and the only way through was to repeat by hand what the remote had just said.
 * Found on a Harmony 525 in safe mode, section 118. The refusal was in the safe direction, which is
 * why nothing caught it sooner.
 */
export function architectureFromVersion(fields: Uint8Array): number | undefined {
  const byte = fields[VERSION_FIELD_ARCH_AND_TYPE];
  return byte === undefined ? undefined : byte >> 4;
}

/**
 * The software type from the same field: 0 in normal operation, 4 in safe mode.
 *
 * Worth having separately from the architecture because a caller that reads flash needs the first
 * and a caller reporting on a remote's state needs the second, and one of them used to be a
 * hand written nibble shift at the call site.
 */
export function softwareTypeFromVersion(fields: Uint8Array): number | undefined {
  const byte = fields[VERSION_FIELD_ARCH_AND_TYPE];
  return byte === undefined ? undefined : byte & 0x0f;
}

/**
 * The version block, with the fields that have a known meaning named, and every byte kept.
 *
 * @privateRemarks
 * Written on 21 August 2026 for FreeHarmony, which needs a firmware version and a flash id to put in
 * a document and must not compute either itself: interpreting a protocol reply is this library's job,
 * and a second reading of these fields in the product is exactly the split the two repositories are
 * arranged to prevent. The names were already here, in `packages/bench`, and the **values** were
 * computed nowhere, so the labels and the arithmetic now sit together.
 *
 * Six fields, and no more, because six is what `reference/usb-protocol/version-block.md` establishes: the
 * reading was written down as a prediction from a Harmony 600 and then confirmed on a Harmony One
 * whose first six bytes came back exactly as predicted, with a third architecture, the Harmony 525,
 * agreeing on all of them. Fields 7 to 11 have placements in that document and are deliberately not
 * surfaced as named values, because they name **images inside a remote** rather than anything about
 * the remote, and a caller wanting them can read `fields`.
 *
 * `fields` is the whole block regardless, which is the point: nothing this function does not
 * understand is lost, and a caller can always show what it actually said.
 */
export interface VersionReading {
  /** Every byte the remote sent, so this reading never has to be the only record of it. */
  readonly fields: Uint8Array;
  /** Field 0 as two nibbles: `3.4` on a Harmony One, `0.2` on a Harmony 600. */
  readonly firmware: string;
  /** Field 1 the same way. `concordance -i` calls it the board version. */
  readonly hardware: string;
  /** Fields 3 and 2, manufacturer first, as `1F:C8`. One 16-bit SPI read with chip select low. */
  readonly flash: string;
  /** Field 4's high nibble. The remote's own statement of which architecture it is. */
  readonly architecture: number;
  /** Field 4's low nibble: 0 in normal operation, 4 in safe mode. Logitech's own values. */
  readonly softwareType: number;
  /** Logitech's own word for that value, or undefined for one nobody has seen. */
  readonly softwareTypeName: string | undefined;
  /** Field 5, which `bcdDevice` states independently, so the two are a check on each other. */
  readonly skin: number;
  /**
   * Field 6, which names a **platform** and not an architecture.
   *
   * `0x0C` on the Harmony One and the Harmony 600 and 700, which are one platform under it, `0x09` on
   * the Harmony 525 and `0x08` on the Harmony 880 and 885.
   *
   * @privateRemarks
   * **What a remote in a recovery role answers is per architecture**, and this said `0x00` for any
   * bootloader or remote in safe mode until section 190. It is zero from an arch 9 safe mode image
   * and from the arch 8 bootloaders, and a live Harmony One in safe mode answers `0x0C`, the same as
   * running normally. Arch 14 is unmeasured on hardware. So a caller must not read zero here as
   * meaning safe mode, nor a platform value as meaning a normal boot: field 4's low nibble is the
   * software type and is the field that actually says which, and on a Harmony One it is the **only**
   * one of the twelve that moves between the two states.
   *
   * The mechanism, section 189: arch 9 copies its safe mode image over the application so a
   * different firmware generation is answering, where arch 12 hands control to an image resident
   * beside the application and of the same generation.
   */
  readonly platform: number;
}

/**
 * The names of the fields, for a caller showing the block as it came.
 *
 * @privateRemarks
 * **Moved here from `packages/bench` on 21 August 2026**, where it had been the only place the block
 * was labelled at all. A second consumer arriving is what made that a problem rather than a location:
 * two tables of names drift, and this one had already carried a wrong claim for a month, that field 6
 * is a constant `0x0C`, which the bench Harmony 525 had contradicted since 8 August 2026.
 *
 * `undefined` where nothing is placed. Showing "field 7" is the honest rendering, and inventing a
 * label for a byte nobody has placed is what `reference/config-format/README.md` marks as unconfirmed elsewhere.
 *
 * Field 9 is named for what answers it rather than for a place: on a Harmony One its accessor reads
 * the bus decoder's register at external `0x020024`, not the stored image at internal `0xFF`
 * `+0x0000`, and the value equals that image's header version; the Harmony 600, 650 and 700 compile
 * a zero, `reference/usb-protocol/version-block.md`.
 */
export const VERSION_FIELD_NAMES: readonly (string | undefined)[] = [
  'firmware version',
  'hardware version',
  'flash device id',
  'flash manufacturer id',
  'architecture and software type',
  'skin',
  'platform',
  undefined,
  'version of the image at 0xFF +0xE000',
  'programmable logic version',
  undefined,
  undefined,
];

/**
 * Logitech's own names for the software type, from their firmware packages and their client.
 *
 * Both sources name all five and they agree: 0 application, 1 test, 2 minimal, 3 bootloader, 4 safe
 * mode. Only 0 and 4 have been seen on a remote here, sections 87 and 118.
 */
export const SOFTWARE_TYPE_NAMES: Readonly<Record<number, string>> = {
  0: 'application',
  1: 'test mode',
  2: 'minimal',
  3: 'bootloader',
  4: 'safe mode',
};

/** A byte as two decimal nibbles, which is how the firmware packs a version. `0x34` is `3.4`. */
function twoNibbles(byte: number): string {
  return `${byte >> 4}.${byte & 0x0f}`;
}

function hex(byte: number): string {
  return byte.toString(16).toUpperCase().padStart(2, '0');
}

/**
 * Read a version block. Throws on one too short to carry an identity.
 *
 * The refusal is `VERSION_FIELD_COUNT_MIN`, seven, and it is not caution: five is what concordance
 * also accepts and a block that short carries neither the architecture nor the skin, so it would be
 * an identity missing the two fields worth having. `HarmonyRemote.getVersion` already refuses the
 * same length, so a caller of both sees one rule.
 */
export function readVersion(fields: Uint8Array): VersionReading {
  if (fields.length < VERSION_FIELD_COUNT_MIN) {
    throw new Error(
      `a version block of ${fields.length} bytes carries no architecture and no skin, ` +
        `so it is not an identity; ${VERSION_FIELD_COUNT_MIN} is the minimum`,
    );
  }
  const at = (index: number): number => fields[index] as number;
  const softwareType = at(VERSION_FIELD_ARCH_AND_TYPE) & 0x0f;
  return {
    fields,
    firmware: twoNibbles(at(0)),
    hardware: twoNibbles(at(1)),
    flash: `${hex(at(3))}:${hex(at(2))}`,
    architecture: at(VERSION_FIELD_ARCH_AND_TYPE) >> 4,
    softwareType,
    softwareTypeName: SOFTWARE_TYPE_NAMES[softwareType],
    skin: at(5),
    platform: at(6),
  };
}

/** What a remote's version block says of its firmware, `firmwareState`. */
export interface FirmwareState {
  /** Logitech's name for the software type, `SOFTWARE_TYPE_NAMES`, or `software type N` for one nobody has seen. */
  readonly mode: string;
  /** Whether the remote runs its application, software type 0, rather than safe mode or another recovery role. */
  readonly running: boolean;
  /** The version it runs against the newest Logitech names for its skin, `firmwareAgainstNewest`. */
  readonly againstNewest: FirmwareAgainstNewest;
}

/**
 * **The firmware state a version block states**: the mode the remote is in, by field 4's low nibble, the one field that
 * says which on every architecture read, and whether a newer firmware exists for its skin, by the version it reports
 * against the newest Logitech names, `NEWEST_FIRMWARE_BY_SKIN` in the base package.
 *
 * In any mode but the application the comparison is unknown: a remote in safe mode reports the version of whatever is
 * answering, which on the Harmony 525 is the safe mode image's own generation, so it says nothing of the application.
 * A remote in its bootloader is not reached by this at all: the Harmony 880, 885 and 785 enumerate as another device
 * there, which `listHarmony` names and `openHarmony` refuses.
 *
 * @privateRemarks
 * R69.
 */
export function firmwareState(reading: VersionReading): FirmwareState {

  const mode = reading.softwareTypeName ?? `software type ${reading.softwareType}`;
  const running = reading.softwareType === 0;
  const againstNewest: FirmwareAgainstNewest = running
    ? firmwareAgainstNewest(reading.skin, reading.firmware)
    : { kind: 'unknown', running: reading.firmware, why: `the remote is in ${mode}, so its version is not the application's` };

  return { mode, running, againstNewest };

}

/**
 * **The firmware state an identity file states**, `/sys/sysinfo` of the file protocol, for the remotes whose product
 * string states no version: the Harmony Touch's names none, `reference/remotes/harmony-touch/usb.md`, and its version
 * is the identity file's alone. The same answer for a Harmony 300 or 350, whose identity file carries the same fields.
 *
 * * `fw_type` is the software type, `SOFTWARE_TYPE_NAMES`: 0 the application, 4 safe mode, 3 the bootloader, the
 *   numbers Logitech's client reads it by; a Touch has no safe mode, so it states 0 whenever it answers.
 * * `fw_ver` is the version and `skin` the skin, set against the newest Logitech names for that skin while the
 *   remote runs its application, `firmwareAgainstNewest`.
 *
 * Undefined for an identity file that states no `fw_type` or no `fw_ver`, which is no state rather than a guess.
 */
export function firmwareStateOfIdentity(sysinfo: ReadonlyMap<string, string>): FirmwareState | undefined {

  const typeText = sysinfo.get('fw_type');
  const version = sysinfo.get('fw_ver');
  if (typeText === undefined || version === undefined) return undefined;

  const type = Number(typeText);
  if (!Number.isInteger(type)) return undefined;

  const mode = SOFTWARE_TYPE_NAMES[type] ?? `software type ${type}`;
  if (type !== 0) {
    return {
      mode,
      running: false,
      againstNewest: { kind: 'unknown', running: version, why: `the remote is in ${mode}, so its version is not the application's` },
    };
  }

  const skin = Number(sysinfo.get('skin'));
  const againstNewest: FirmwareAgainstNewest = Number.isInteger(skin)
    ? firmwareAgainstNewest(skin, version)
    : { kind: 'unknown', running: version, why: 'the identity file states no skin' };

  return { mode, running: true, againstNewest };

}

/**
 * The inverse of `readVersion`: a version block stating these six values.
 *
 * **Written because the alternative was a second copy of the layout.** The compatibility gate,
 * section 225, made a version block an input to a write rail, so tests and the bench need to build
 * one, and every place that built its own would be encoding field 4's two nibbles and fields 3 and
 * 2 in flash order again. A field's encoder belongs beside its decoder, once, which is this
 * repository's oldest rule and the reason `clockRecordFields` sits beside `clockRecord`.
 *
 * `VERSION_FIELD_COUNT_MIN` bytes and no more, because the fields above it name images inside a
 * remote and nothing here knows what to put in them. A real reply is twelve bytes on arch 12
 * (Harmony One) and arch 14 (Harmony 600) and seven on arch 9 (Harmony 525), so this is the shape of
 * the shortest real one.
 *
 * Not for sending to a remote: nothing in this protocol has a host write a version block. It exists
 * so that a reading can be turned back into the bytes that produced it and checked.
 */
export function encodeVersionBlock(v: {
  readonly firmware?: number;
  readonly hardware?: number;
  readonly flash?: readonly [number, number];
  readonly architecture: number;
  readonly softwareType?: number;
  readonly skin?: number;
  readonly platform?: number;
}): Uint8Array {
  const [manufacturer, device] = v.flash ?? [0, 0];
  const fields = new Uint8Array(VERSION_FIELD_COUNT_MIN);
  fields[0] = v.firmware ?? 0;
  fields[1] = v.hardware ?? 0;
  // Fields 3 and 2, manufacturer first as `readVersion` reads them, so the pair is stored in the
  // order the remote sends rather than the order it is printed.
  fields[2] = device;
  fields[3] = manufacturer;
  fields[VERSION_FIELD_ARCH_AND_TYPE] = ((v.architecture & 0x0f) << 4) | ((v.softwareType ?? 0) & 0x0f);
  fields[5] = v.skin ?? 0;
  fields[6] = v.platform ?? 0;
  return fields;
}

export type Reply =
  | { kind: 'ack'; command: number; commandName: string | undefined }
  | {
      kind: 'misc';
      selector: number;
      /**
       * The byte directly after the selector, which is the value on arch 12 and arch 14.
       *
       * **It is the wrong byte on arch 9**, section 90: that firmware emits its result as two bytes,
       * high first, so this is the high half of a sixteen bit word. Read `word` or `low` there.
       */
      value: number;
      /** The two bytes after the selector, whatever they mean on the architecture that sent them. */
      bytes: Uint8Array;
      /** Those two bytes read big endian, which is arch 9's own order. */
      word: number;
    }
  | { kind: 'version'; fields: Uint8Array }
  | { kind: 'flash-data'; sequence: number; data: Uint8Array }
  | { kind: 'data'; code: number; payload: Uint8Array };

/**
 * Decode one 64 byte report from the remote.
 *
 * Responses reuse the request encoding for their code, in the high nibble, which is what lets this
 * be one function rather than a table of per command parsers. **They do not all reuse it for the
 * length**, and that is measured rather than assumed now: a data chunk's nibble is its payload
 * length, an acknowledgement's nibble is `0` with a command byte following it anyway, and
 * GET_VERSION's `0x28` would mean 15 under the request mapping while the firmware copies 12. So the
 * nibble is trusted for data and ignored for the other two.
 */
export function decodeReply(report: Uint8Array): Reply {
  const first = report[0];
  if (first === undefined) throw new ProtocolError('empty report');
  const code = first & 0xf0;
  const payload = report.subarray(1, 1 + payloadLengthForNibble(first & 0x0f));

  if (code === ACK) {
    // Read past the declared payload on purpose: the nibble says zero and the byte is there.
    const command = report[1];
    if (command === undefined) throw new ProtocolError('acknowledgement with no command byte');
    return { kind: 'ack', command, commandName: COMMAND_NAMES[command] };
  }
  if (code === FLASH_DATA) {
    const sequence = payload[0];
    if (sequence === undefined) throw new ProtocolError('flash data chunk with no sequence byte');
    return { kind: 'flash-data', sequence, data: payload.subarray(1) };
  }
  if (code === MISC_REPLY_CODE) {
    const selector = payload[0];
    const value = payload[1];
    if (selector === undefined || value === undefined) {
      throw new ProtocolError('READ_MISC reply is short');
    }
    // Read one byte past the declared payload, the way the acknowledgement above does. The header
    // nibble claims two bytes on every architecture, and arch 9 (Harmony 525) sends **three**: the
    // selector it echoes and then a sixteen bit result, high byte first. libconcord has carried a
    // comment about exactly this since 2007; the firmware reading is section 90.
    //
    // **The `?? 0` stays, and it is worth saying why rather than leaving it to be read as sloppiness.**
    // The review called it a default that makes an absent third byte indistinguishable from a zero
    // one, which is true of the expression and false of anything the transport produces: a HID report
    // is fixed length and zero filled, so `report[3]` is always there and the default is unreachable
    // outside a hand built array in a test. Refusing a short report instead was tried on 13 August
    // 2026 and reverted, because it would have overturned a decision two tests state outright, that a
    // remote answering in two bytes leaves `word` defined on every architecture and meaningful on one.
    // A remote that sent only two leaves this byte at whatever the report was zero filled with, which
    // is why `value` stays the arch 12 (Harmony One) and arch 14 (Harmony 600 and 700) answer and
    // nothing here guesses between them.
    const low = report[3] ?? 0;
    return {
      kind: 'misc',
      selector,
      value,
      bytes: Uint8Array.of(value, low),
      word: (value << 8) | low,
    };
  }
  if (code === VERSION_REPLY_CODE) {
    // The nibble is the field count, except where it is a floor. `0x28` means twelve, which the
    // arch 12 and arch 14 firmware settles by copying twelve bytes; anything else means itself,
    // which is how a Harmony 525's `0x27` yields seven. Matching the whole byte instead is what
    // made a 525's perfectly good answer decode as an anonymous data reply.
    const stated = first & 0x0f;
    const count = stated >= VERSION_NIBBLE_LONG ? VERSION_FIELD_COUNT : stated;
    if (report.length < 1 + count) throw new ProtocolError('version reply is short');
    return { kind: 'version', fields: report.subarray(1, 1 + count) };
  }
  return { kind: 'data', code, payload };
}
