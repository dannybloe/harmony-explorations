/**
 * The request encoders for the four commands that change a remote, kept out of the package's barrel.
 *
 * **`index.ts` deliberately does not re-export this file, and that is a rail rather than tidiness.**
 * `rails.ts` opens by saying that a rail enforced here is enforced for every caller. It was enforced
 * for every caller **of `HarmonyRemote`**: the barrel star-exported these encoders and `openHarmony`
 * hands back a `Transport` whose `write` is public, so two lines reached `ERASE_FLASH` with no
 * permission object, no `WRITES_ENABLED` and no architecture check. An erase takes an address and no
 * count and destroys 64 KiB of a Harmony One (arch 12).
 *
 * No gate can live in the encoders themselves, because `rails.ts` imports from `protocol.ts` and not
 * the other way round, and because a pure byte builder has to stay testable with the flag off. So the
 * boundary is a module: `remote.ts` and the tests import this file by path, and a consumer of
 * `@freeharmony-sdk/usb` gets no way to build a write request at all.
 *
 * It is a module rather than an explicit export list in the barrel for one reason: a list of fifty
 * names drifts, and a new write encoder added to `protocol.ts` would be exported by default. Here the
 * default is the safe one, and `rails.test.ts` asserts the barrel stays clean.
 *
 * None of this stops somebody assembling five bytes by hand. It stops the accident, and it makes the
 * deliberate act look deliberate, which is the same reasoning as the named door in `rails.ts`.
 */
import {
  ACK,
  ERASE_FLASH,
  ESCAPE,
  MAX_PAYLOAD,
  MISC_INVALIDATE,
  MISC_RAM,
  GET_VERSION,
  MISC_RESTART,
  MISC_UPDATE_STATUS,
  UPDATE_STATUS_NEW,
  UPDATE_STATUS_NONE,
  RESTART_START_LEARN,
  RESTART_STOP_LEARN,
  ProtocolError,
  SETTING_MAX,
  SETTINGS_WRITE,
  START_IRCAP,
  STOP_IRCAP,
  WRITE_FLASH,
  WRITE_FLASH_DATA,
  WRITE_MISC,
  address24,
  count16,
  encodeRequest,
} from './protocol.ts';

/**
 * `WRITE_FLASH`: **the same five bytes as `READ_FLASH`**, into the same firmware variables.
 *
 * Encoding it is not permission to send it. The rails in `rails.ts` decide that, and they are
 * where the region restriction lives, because the firmware's own validator accepts **every** top
 * address byte below `0x40` on arch 12 (Harmony One), which is the whole 4 MiB part including the
 * running firmware at `0x020000` and the stored copy at `0x3D0000`. Both commands call
 * it, which is why one classification serves reads and writes alike. The one guard the firmware
 * keeps for itself is an **interlock** rather than a bound: a write below `0x020000` needs bit 5 of
 * `0x1A4` clear, that bit is set at boot and on every main loop pass, and the only thing that clears
 * it is an ERASE_FLASH below `0x020000`. So the low region opens just after a low erase and is shut
 * otherwise. Nothing
 * here relies on it, and the refusal below is what actually keeps the region safe.
 */
export function writeFlashRequest(address: number, count: number): Uint8Array {
  return encodeRequest(WRITE_FLASH, [...address24(address), ...count16(count)]);
}

/**
 * `ERASE_FLASH`: a 24-bit address and **no count**.
 *
 * So the granularity is whatever the hardware sector size is, not something the host chooses.
 * An erase cannot be scoped by the caller, only refused, which is why `rails.ts` refuses.
 */
export function eraseFlashRequest(address: number): Uint8Array {
  return encodeRequest(ERASE_FLASH, address24(address));
}

/**
 * `WRITE_MISC` with a **one byte** payload: just the selector, no address and no value.
 *
 * The shape matters and it is not the one below. `writeMiscRequest` sends five payload bytes, which
 * is what the selectors that address something need; the invalidate takes an operand nowhere, and
 * concordance sends `COMMAND_WRITE_MISC | 0x01` with the selector alone. `MISC_INVALIDATE` carries
 * what the firmware does with it, read before this was ever sent.
 */
export function invalidateRequest(): Uint8Array {
  return encodeRequest(WRITE_MISC, [MISC_INVALIDATE]);
}

/**
 * `A3 06 00 <value>`: set the firmware update status byte, the shape Logitech's template sends.
 *
 * One byte of address and one of value, **not** `writeMiscRequest`'s two and two, because the safe
 * mode image takes the value from the packet's third byte; `MISC_UPDATE_STATUS` has the reading.
 *
 * **Only 0 and 2 are built**: 0, nothing to install, and 2, install the staged copy. Every other value is refused
 * here, where the bytes are made, so no caller can send one: the Harmony One's safe mode reads 6, and 7 as 6, as an
 * install from the application's own place, which it erases before copying, leaving no application,
 * `reference/architectures/harmony-one/firmware.md`, "Installing an application"; and 4 is the mark an install leaves
 * while it runs, never the host's to set.
 */
export function updateStatusWriteRequest(value: number): Uint8Array {
  if (value !== UPDATE_STATUS_NONE && value !== UPDATE_STATUS_NEW) {
    throw new ProtocolError(
      `update status ${value} is refused: only ${UPDATE_STATUS_NONE}, nothing to install, and ${UPDATE_STATUS_NEW}, `
        + 'install the staged copy, are sent; a 6 erases a Harmony One\'s application',
    );
  }
  return encodeRequest(WRITE_MISC, [MISC_UPDATE_STATUS, 0x00, value]);
}

/** `WRITE_MISC`: a selector, a 16-bit address and a 16-bit value. */
export function writeMiscRequest(selector: number, address: number, value: number): Uint8Array {
  return encodeRequest(WRITE_MISC, [selector, ...count16(address), ...count16(value)]);
}

/**
 * `WRITE_MISC` selector `0x07`: one byte of data memory, `A5 07 <address high> <address low> <value> 00`.
 *
 * **The byte the remote stores is the request's fourth, the high byte of `writeMiscRequest`'s value**, so the value
 * goes there and the fifth byte is 0. Every build read parses the five bytes in order into five variables and the
 * selector 7 arm stores the fourth through `INDF0`, at the address the second and third make, with no bound: the
 * Harmony One's 3.4 parses into `0xD23`, `0xD25`, `0xD24`, `0xD27` and `0xD26` from `0x26626` and stores `0xD27` at
 * `0x266E8`; the Harmony 600's and 650's 0.2 parse into `0xD5D`, `0xD5F`, `0xD5E`, `0xD61` and `0xD60` and store
 * `0xD61` at `0x0C380`, and the 650's 0.4, the 665's 0.5 and the 700's 2.8 the same at `0x0C41C`. A value in the
 * low byte, where `writeMiscRequest` puts a value, would store 0 whatever was asked.
 */
export function ramWriteRequest(dataAddress: number, value: number): Uint8Array {

  if (!Number.isInteger(value) || value < 0 || value > 0xff) {
    throw new ProtocolError(`a data memory write stores one byte, and ${value} is not one`);
  }

  return writeMiscRequest(MISC_RAM, dataAddress, value << 8);

}

/** `0xE0` with one payload byte, which is the byte the protocol is known by as `0xE1`. */
export function escapeRequest(subCommand: number): Uint8Array {
  if (!Number.isInteger(subCommand) || subCommand < 0 || subCommand > 0xff) {
    throw new ProtocolError(`escape sub-command ${subCommand} is not a byte`);
  }
  return encodeRequest(ESCAPE, [subCommand]);
}

/**
 * `0x40`: one packet of data for a write already announced.
 *
 * The payload is data and nothing else, no offset and no sequence byte, which is why
 * the announced address is the only thing that says where these bytes go and why a lost packet
 * cannot be detected from the wire: the remote advances its own pointer by whatever it received.
 */
export function writeFlashDataRequest(chunk: Uint8Array): Uint8Array {
  return encodeRequest(WRITE_FLASH_DATA, [...chunk]);
}

/**
 * `0xF0`: done with something, naming what. `0xF0 0x30` ends a flash write.
 *
 * The remote answers this one, and only this one, with `0xF0 0x30` of its own from state 3.
 */
export function doneRequest(subject: number): Uint8Array {
  if (!Number.isInteger(subject) || subject < 0 || subject > 0xff) {
    throw new ProtocolError(`done subject ${subject} is not a byte`);
  }
  return encodeRequest(ACK, [subject]);
}

/**
 * The lengths to split `total` data bytes into, largest first.
 *
 * **A chunk's length has to be exactly encodable, which bounds this more than the report size
 * does.** The length nibble encodes 0 to 7, 15, 31 and 63 and nothing else, and
 * `nibbleForPayloadLength` refuses the rest rather than rounding, because the firmware takes the
 * nibble as the number of bytes present. So a transfer of 71 bytes cannot be 63 and 8: it is 63, 7
 * and 1.
 *
 * Greedy from the largest works and cannot strand a remainder, since every length from 1 to 7 is
 * encodable, so whatever is left after the big steps is one packet. That is the whole argument for
 * greedy being safe here, and it is why the test asserts every total up to a few thousand rather
 * than a handful of cases.
 */
export function writeChunkLengths(total: number): number[] {
  if (!Number.isInteger(total) || total <= 0) {
    throw new ProtocolError(`a write of ${total} bytes is not a write`);
  }
  const out: number[] = [];
  let left = total;
  for (const step of [MAX_PAYLOAD, 31, 15]) {
    while (left >= step) {
      out.push(step);
      left -= step;
    }
  }
  if (left > 0) {
    while (left > 7) {
      out.push(7);
      left -= 7;
    }
    out.push(left);
  }
  return out;
}

/**
 * Every request of one flash write, in order: the announce, the data packets, the done.
 *
 * Pure, and separate from sending for two reasons. It is the derived protocol in executable form,
 * so it is worth testing byte for byte with no device present, which is what
 * `packages/usb/test/write/writes.test.ts` does. And a caller that wants to know what a write **would**
 * send, which is what the rehearsal script prints before it is allowed to send anything, must be
 * able to ask without a permission object.
 *
 * Building the packets is not permission to send them. `HarmonyRemote.writeFlash` decides that,
 * through `rails.ts`.
 */
export function writeFlashRequests(address: number, data: Uint8Array): Uint8Array[] {
  const out = [writeFlashRequest(address, data.length)];
  let offset = 0;
  for (const length of writeChunkLengths(data.length)) {
    out.push(writeFlashDataRequest(data.subarray(offset, offset + length)));
    offset += length;
  }
  if (offset !== data.length) {
    throw new ProtocolError(`chunking covered ${offset} of ${data.length} bytes`);
  }
  out.push(doneRequest(WRITE_FLASH));
  return out;
}

/** `0x14 0xB3 0x00 setting value`: append one record to the arch 14 settings store. */
export function settingsWriteRequest(setting: number, value: number): Uint8Array {
  if (!Number.isInteger(setting) || setting < 0 || setting > SETTING_MAX) {
    throw new ProtocolError(`setting ${setting} is outside 0 to 0x${SETTING_MAX.toString(16)}`);
  }
  if (!Number.isInteger(value) || value < 0 || value > 0xff) {
    throw new ProtocolError(`a setting holds one byte, and ${value} is not one`);
  }
  return encodeRequest(GET_VERSION, [SETTINGS_WRITE, 0x00, setting, value]);
}

/**
 * `0x70`, bare: open a learn session. Not a read, since it moves the remote into the learning state, in which any
 * command but the stop ends the session and is lost, `learn.ts`. No entry offers it, the reason this file exists,
 * and the transport `openHarmony` returns refuses it unless a rail authorised these exact bytes.
 */
export function startCaptureRequest(): Uint8Array {
  return encodeRequest(START_IRCAP);
}

/** `0x80`, bare: close a learn session, answered `0xF0 0x70`. Inside a session the one command the remote takes. */
export function stopCaptureRequest(): Uint8Array {
  return encodeRequest(STOP_IRCAP);
}

/**
 * `A3 0A 07 00`: the restart command's start learn, configuration type 0, sent before `0x70` and answered `0xF0 0xA0`.
 * It starts the leading list's entry 7, the "Ready to learn" screen, and touches nothing of the session, as far as
 * read. Logitech's template writes the first byte as `A0`; its packet builder puts the payload's length in the low
 * nibble, as `encodeRequest` does, so `A3` is what its client sends.
 */
export function startLearnEntryRequest(): Uint8Array {
  return encodeRequest(WRITE_MISC, [MISC_RESTART, RESTART_START_LEARN, 0x00]);
}

/**
 * `A3 0A 08 00`: the restart command's stop learn, sent once the stop's `0xF0 0x70` has been read and never before,
 * since the session's own loop never runs the configuration and so never answers it. It starts entry 8, "Command
 * Received" and the timer back to "USB Connected".
 */
export function stopLearnEntryRequest(): Uint8Array {
  return encodeRequest(WRITE_MISC, [MISC_RESTART, RESTART_STOP_LEARN, 0x00]);
}
