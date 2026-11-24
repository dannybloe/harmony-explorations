/**
 * The characters our faces draw beyond printable ASCII, held to the typeface they are drawn from: the list is what
 * Oxanium holds of the Latin letters a person types, every one draws in every face and weight without losing ink to
 * its cell, and an accent above a capital is fitted into the rows above it rather than cut off.
 *
 * The set was chosen by reading Oxanium's character map, the same in all seven cuts: it holds the whole of Latin-1's
 * letters and 85 of Latin Extended-A's 128, and lacks the other 43, Esperanto's, Maltese's and Welsh's own letters
 * among them, `OXANIUM_LACKS`. Over the 14 faces, 7 weights and 284 inked characters, 27832 letters, the only ink
 * outside its cell is the grave accent of printable ASCII at the ExtraBold weight of the two 15 pixel faces, one row
 * above, which the fit of a letter's own rows has always drawn so and which no accent above a letter inherits, since
 * those are fitted by their base letter's top, `typeface.ts`.
 *
 * **One pair is drawn alike everywhere**: the capital D with a stroke and the capital eth are two glyphs of the typeface
 * that every face fits to the same pixels at every weight, and no other pair of the 284 is alike in all 98 face and
 * weight pairs. A code drawing one cannot be read back as either, so a table spells both by the eth's code, `drawnAs`;
 * without it a configuration holding either had a code the reader could not settle, which the Harmony One's build
 * refused while reading its own table back.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  LETTERING_CHARACTERS,
  LETTERS_BEYOND_ASCII,
  OUR_CHARACTERS,
  OXANIUM_FACE_SPECS,
  OXANIUM_LACKS,
  OXANIUM_WEIGHTS,
  drawnAs,
  drawsCharacter,
  undrawnCharactersRefusal,
  inkOutsideCell,
  lettersOf,
  oxanium,
  renderLetter,
} from '../../src/build.ts';
import '../../src/support/resources.node.ts';

/** Whether the typeface's cut `weight` maps `ch` to a glyph of its own. */
function holds(weight: string, ch: string): boolean {

  const font = oxanium(weight);

  return font.charToGlyph(ch).index !== 0;

}

test('the characters beyond ASCII are every one Oxanium holds of Latin-1 and Latin Extended-A, but those that draw as ASCII', () => {
  assert.equal(LETTERS_BEYOND_ASCII.length, 190);
  assert.equal(OUR_CHARACTERS.length, 285);
  assert.equal(OXANIUM_LACKS.length, 43);
  assert.equal(new Set(OUR_CHARACTERS).size, OUR_CHARACTERS.length);
  for (const weight of OXANIUM_WEIGHTS) {
    assert.deepEqual(LETTERS_BEYOND_ASCII.filter((ch) => !holds(weight, ch)), [], weight);
    // The control: the letters said to be lacking are lacking in every cut, so the list is the font's and not a choice.
    assert.deepEqual(OXANIUM_LACKS.filter((ch) => holds(weight, ch)), [], weight);
  }
  // Latin Extended-A is whole but for what the font lacks.
  const extendedA = LETTERS_BEYOND_ASCII.filter((ch) => ch >= '\u0100' && ch <= '\u017f');
  assert.equal(extendedA.length + OXANIUM_LACKS.length, 128);
  // The five of Latin-1 left out are those that draw as printable ASCII or as nothing.
  const latin1 = LETTERS_BEYOND_ASCII.filter((ch) => ch >= '\u00a1' && ch <= '\u00ff');
  assert.equal(latin1.length, 95 - 5);
  for (const ch of '\u00ad\u00af\u00b4\u00b7\u00f7\u2013\u201a') assert.equal(drawsCharacter(ch), false, ch);
});

test('a text\'s letters beyond ASCII are those it holds that our faces draw, once each and in code point order', () => {
  assert.deepEqual(lettersOf(['Télé', 'Küche', 'Łódź', 'Ça va']), ['Ç', 'é', 'ó', 'ü', 'Ł', 'ź']);
  // The control: ASCII gives none, and a letter the font lacks is no letter to spell, so the speller refuses it.
  assert.deepEqual(lettersOf(['Living Room TV']), []);
  assert.deepEqual(lettersOf(['Ŵow']), []);
  assert.equal(drawsCharacter('Ŵ'), false);
  assert.ok(LETTERING_CHARACTERS.every(drawsCharacter));
  // The capital D with a stroke is spelled as the capital eth it is drawn alike with, and its small letter, which is
  // drawn apart from the small eth, as itself.
  assert.deepEqual(lettersOf(['\u0110akovo', '\u00d0a\u00f0', '\u0111']), ['\u00d0', '\u00f0', '\u0111']);
  assert.equal(drawnAs('\u0110'), '\u00d0');
  assert.equal(drawnAs('\u00e9'), '\u00e9');
});

test('a text holding characters our faces do not draw is refused naming each once, in the order it holds them, and one they draw is not', () => {
  assert.equal(undrawnCharactersRefusal('\u0174ow'), 'the letters its screens draw hold no \'\u0174\'');
  // Two letters Oxanium lacks, Esperanto's c with a circumflex twice and Maltese's h with a stroke once, each named once.
  assert.equal(
    undrawnCharactersRefusal('\u0109e\u0127\u0109'),
    'the letters its screens draw hold no \'\u0109\' and no \'\u0127\'',
  );
  // The control: printable ASCII, accented letters our faces draw, and the capital D with a stroke, drawn as the eth.
  assert.equal(undrawnCharactersRefusal('Living Room TV'), undefined);
  assert.equal(undrawnCharactersRefusal('T\u00e9l\u00e9 \u0141\u00f3d\u017a'), undefined);
  assert.equal(undrawnCharactersRefusal('\u0110akovo'), undefined);
  // And on every character the list says is lacking: each is refused, so none reaches a font.
  for (const ch of OXANIUM_LACKS) assert.notEqual(undrawnCharactersRefusal(ch), undefined, ch);
});

test('every character we draw has ink in every face and weight, only the ASCII grave accent leaves its cell, and only the two capital Ds with a bar are drawn alike everywhere', () => {

  const outside: string[] = [];
  let judged = 0;
  // Per pair of characters, in how many of the face and weight pairs their pixels are the same.
  const alike = new Map<string, number>();

  for (const [name, face] of Object.entries(OXANIUM_FACE_SPECS)) {
    for (const weight of OXANIUM_WEIGHTS) {
      const spec = { ...face, weight };
      const font = oxanium(weight);
      const byPixels = new Map<string, string[]>();
      for (const ch of OUR_CHARACTERS) {
        if (ch === ' ') continue;
        judged += 1;
        const { glyph } = renderLetter(font, spec, ch);
        const pixels = glyph.join('/');
        byPixels.set(pixels, [...(byPixels.get(pixels) ?? []), ch]);
        assert.ok(glyph.some((row) => row.includes('#')), `${ch} draws nothing in ${name} ${weight}`);
        const lost = inkOutsideCell(font, spec, ch);
        if (lost.above > 0 || lost.below > 0) outside.push(`${ch} ${name} ${weight} ${lost.above} ${lost.below}`);
      }
      for (const group of byPixels.values()) {
        for (const one of group) {
          for (const other of group) if (one < other) alike.set(one + other, (alike.get(one + other) ?? 0) + 1);
        }
      }
    }
  }

  assert.equal(judged, 14 * 7 * 284);
  assert.deepEqual(outside, ['` F15 ExtraBold 1 0', '` R15 ExtraBold 1 0']);
  // Drawn alike in all 98, so no set of any table tells them apart, which is why one code spells both, `drawnAs`.
  const everywhere = [...alike].filter(([, count]) => count === 14 * 7).map(([pair]) => pair);
  assert.deepEqual(everywhere, ['\u00d0\u0110']);

});

test('an accent above a capital is fitted into the rows above it, one row clear of the letter where the cell has room', () => {
  const spec = { ...OXANIUM_FACE_SPECS.F14, weight: 'Regular' as const };
  const font = oxanium('Regular');
  const capital = renderLetter(font, spec, 'E').glyph;
  const accented = renderLetter(font, spec, 'É').glyph;
  // The capital's own rows are the same with an accent above it.
  const top = capital.findIndex((row) => row.includes('#'));
  assert.deepEqual(accented.slice(top), capital.slice(top));
  // Above it one empty row, and the accent in the row above that, the first of the cell.
  assert.equal(top, 2);
  assert.equal(accented[1]!.includes('#'), false);
  assert.equal(accented[0]!.includes('#'), true);
});
