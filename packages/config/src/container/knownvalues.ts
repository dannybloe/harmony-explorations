/**
 * The check after a file is made anonymous: does any value a person listed as one that must not survive still occur
 * in it, in any form a file could hold it in.
 *
 * **Why a list and not only the fields.** Blanking by field, `anonymisetext.ts`, finds a value where a format says it
 * is. It cannot find a serial a remote copied somewhere no reader names, an e-mail address inside free text, or a
 * person's name a device was called after. The person who sends a file knows their own serials, addresses and
 * names, so they list them in a file of their own, outside the repository, and this looks for each one in every
 * encoding a value of that kind has been seen in: so a value is found, never assumed gone.
 *
 * **It answers with line numbers only**, the line of the list each value was on, and never with a value, so what it
 * reports can be printed, logged and pasted without carrying what it found.
 *
 * The forms looked for, for each value:
 *
 * * the text itself, case folded, in the bytes read as single byte text, as UTF-8 and as UTF-16LE at both alignments,
 *   and with percent and `\u` escapes decoded, so `name%40example.org` is found as `name@example.org`;
 * * for a value with a digit in it, such as a serial, the same with every separator taken out of both the value and the
 *   file, so `AB-12-34` is found as `ab1234` and the other way round, in a hex dump's bytes too;
 * * for a value that is hex digits, the bytes those digits spell, as an identity block holds a remote's GUIDs, and for a
 *   GUID also its bytes in the mixed byte order a GUID is stored in;
 * * the value in base64, at each of the three alignments a value can start at, as a token carries an address;
 * * a value that is a word or words, such as a name, only where it stands apart from the letters around it, so a name
 *   is found in `Name's TV` and not inside another word.
 */

import { hexOf, latin1Of } from '../support/bytes.ts';

/** One value of the list, with the line it was on. */
export interface KnownValue {
  /** The line of the list, counted from 1, which is all a report says about it. */
  readonly line: number;
  readonly value: string;
}

/** A list of known values that cannot be used as it is. */
export class KnownValuesError extends Error {}

/**
 * The shortest value the list may hold. A shorter one occurs by chance in any file of some size, so every file would be
 * refused for it, which says nothing; a value that short is not an identity anyway.
 */
export const SHORTEST_KNOWN_VALUE = 4;

/**
 * The values of a list, one a line. A blank line and a line starting with `#` are skipped, so a person can say whose
 * each value is in the list itself. Refuses a value shorter than `SHORTEST_KNOWN_VALUE`, naming its line only.
 */
export function readKnownValues(text: string): KnownValue[] {

  const values: KnownValue[] = [];
  const lines = text.split('\n');

  for (const [index, raw] of lines.entries()) {

    const value = raw.replace(/\r$/, '').trim();

    if (value === '' || value.startsWith('#')) continue;

    if (value.length < SHORTEST_KNOWN_VALUE) {
      throw new KnownValuesError(
        `line ${index + 1} of the known values is shorter than ${SHORTEST_KNOWN_VALUE} characters, `
          + 'too short to tell from chance',
      );
    }

    values.push({ line: index + 1, value });

  }

  return values;

}

/** A text's UTF-8 bytes as single byte text, the form a UTF-8 value takes in `latin1Of`'s view of a file. */
function utf8AsLatin1(text: string): string {
  return latin1Of(new TextEncoder().encode(text));
}

/** Percent escapes, `\u` escapes and JSON's escaped slash decoded, each where it is well formed. */
function unescaped(text: string): string {

  return text
    .replace(/%([0-9A-Fa-f]{2})/g, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/\\u([0-9A-Fa-f]{4})/g, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/\\\//g, '/');

}

/** Only the letters and digits of a case folded text, the form a value is compared in with its separators gone. */
function alphanumeric(text: string): string {
  return text.toLowerCase().replace(/[^0-9a-z]/g, '');
}

/** The bytes a run of hex digits spells. */
function bytesOfHex(hex: string): Uint8Array {
  return Uint8Array.from({ length: hex.length / 2 }, (_, i) => Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16));
}

/**
 * A GUID's sixteen bytes in the mixed order it is stored in, its first three groups little endian, from the order its
 * text is written in.
 */
function mixedEndian(bytes: Uint8Array): Uint8Array {
  return Uint8Array.from([
    bytes[3]!, bytes[2]!, bytes[1]!, bytes[0]!,
    bytes[5]!, bytes[4]!,
    bytes[7]!, bytes[6]!,
    ...bytes.subarray(8),
  ]);
}

/**
 * A value's bytes in base64 at each alignment, each cut to the characters that depend on the value alone, since the
 * characters at either end also carry bits of whatever stands beside it. Standard and URL safe alphabets both.
 */
function base64Forms(bytes: Uint8Array): string[] {

  const forms: string[] = [];

  for (let pad = 0; pad < 3; pad += 1) {

    const padded = new Uint8Array(pad + bytes.length);

    padded.set(bytes, pad);

    const encoded = btoa(latin1Of(padded));
    const form = encoded.slice(Math.ceil((8 * pad) / 6), Math.floor((8 * padded.length) / 6));

    if (form.length >= 8) forms.push(form, form.replace(/\+/g, '-').replace(/\//g, '_'));

  }

  return forms;

}

/** Whether `needle` occurs in `text` with no letter right before or after it. */
function occursAsWord(text: string, needle: string): boolean {

  for (let at = text.indexOf(needle); at >= 0; at = text.indexOf(needle, at + 1)) {

    const before = text[at - 1];
    const after = text[at + needle.length];

    if (!isLetter(before) && !isLetter(after)) return true;

  }

  return false;

}

function isLetter(c: string | undefined): boolean {
  return c !== undefined && /\p{L}/u.test(c);
}

/** The views of a file every value is looked for in, made once per file. */
interface Views {
  /** Single byte text with its case kept, where bytes and base64 are looked for. */
  readonly raw: string;
  /** Single byte text and its escapes decoded, case folded. */
  readonly folded: readonly string[];
  /** UTF-16LE text at both alignments, case folded. */
  readonly wide: readonly string[];
  /** Every view above with only its letters and digits. */
  readonly stripped: readonly string[];
}

function viewsOf(bytes: Uint8Array): Views {

  const raw = latin1Of(bytes);
  const folded = [raw.toLowerCase(), unescaped(raw).toLowerCase()];
  const decoder = new TextDecoder('utf-16le');
  const wide = [decoder.decode(bytes), decoder.decode(bytes.subarray(1))].map((text) => text.toLowerCase());
  const stripped = [...folded, ...wide].map(alphanumeric);

  return {
    raw,
    folded,
    wide,
    stripped,
  };

}

/** Whether a value is a word or words, a person's name: letters and the marks a name has, no digit. */
function isWords(value: string): boolean {
  return /^[\p{L}][\p{L}\p{M}\s'.-]*$/u.test(value);
}

/** Whether one known value occurs in a file's views, in any of the forms this module's comment lists. */
function occursIn(views: Views, value: string): boolean {

  const folded = value.toLowerCase();
  const asBytes = utf8AsLatin1(folded);

  // A name: as a word, in every view of the text, case folded. A file's names are written in UTF-8 or a single byte
  // each, so both of the value's forms are looked for.
  if (isWords(value)) {
    const texts = [...views.folded, ...views.wide];
    if (texts.some((text) => occursAsWord(text, folded) || occursAsWord(text, asBytes))) return true;
  } else {
    const texts = [...views.folded, ...views.wide];
    if (texts.some((text) => text.includes(folded) || text.includes(asBytes))) return true;
  }

  const bytes = new TextEncoder().encode(value);

  if (base64Forms(bytes).some((form) => views.raw.includes(form))) return true;

  if (!/\d/.test(value)) return false;

  // A value with a digit, a serial or a number, with its separators gone, and the hex of its text as a dump or a
  // recorded packet writes it.
  const bare = alphanumeric(value);
  const forms = [bare, hexOf(new TextEncoder().encode(value))].filter((form) => form.length >= 6);

  if (views.stripped.some((text) => forms.some((form) => text.includes(form)))) return true;

  // Hex digits spell bytes, which is how an identity block holds a remote's GUIDs.
  if (/^[0-9a-f]+$/.test(bare) && bare.length % 2 === 0 && bare.length >= 8) {

    const spelled = bytesOfHex(bare);
    // The same bytes with every whole GUID in them in its stored order: one GUID, or the two an identity block holds.
    const stored = Uint8Array.from(spelled);

    for (let at = 0; at + 16 <= spelled.length; at += 16) stored.set(mixedEndian(spelled.subarray(at, at + 16)), at);

    if ([spelled, stored].some((order) => views.raw.includes(latin1Of(order)))) return true;

  }

  return false;

}

/**
 * The lines of the list whose value still occurs in `bytes`, in any form this module's comment lists, in the list's
 * order. Empty when none does, which is the only answer under which a made anonymous file may be kept.
 */
export function knownValuesLeft(bytes: Uint8Array, known: readonly KnownValue[]): number[] {

  const views = viewsOf(bytes);

  return known.filter((entry) => occursIn(views, entry.value)).map((entry) => entry.line);

}
