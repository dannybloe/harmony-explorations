/**
 * The release check fails a tarball holding a font with no licence file beside it, `bin/fontlicence.ts`.
 *
 * Held here on file lists, since the release check itself needs the packed tarballs. The live case is the codec's
 * font folder as the pack script copies it into the codec's tarball, under `fonts/`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fontsWithoutLicence } from '../bin/fontlicence.ts';

const CODEC = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..', 'config');

/** Every file under the codec's font folder, as the tarball names it. */
function packedFonts(): string[] {

  return readdirSync(join(CODEC, 'fonts'), {
    recursive: true,
    withFileTypes: true,
  })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(CODEC, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .sort();

}

test('every font the codec packs has its licence file beside it', () => {

  const files = packedFonts();

  assert.ok(files.some((file) => file.endsWith('.ttf')), 'the folder holds fonts, rather than nothing');
  assert.deepEqual(fontsWithoutLicence(files), []);

});

test('the control: a font is refused without its licence, and a licence elsewhere does not count', () => {

  const font = 'fonts/Oxanium/static/Oxanium-Regular.ttf';

  // The allowed forms: the licence in the font's own folder or a folder above it.
  assert.deepEqual(fontsWithoutLicence([font, 'fonts/Oxanium/OFL.txt']), []);
  assert.deepEqual(fontsWithoutLicence([font, 'fonts/Oxanium/static/LICENSE']), []);

  // The live folder with its licence taken out.
  assert.deepEqual(
    fontsWithoutLicence(packedFonts().filter((file) => !file.endsWith('OFL.txt'))),
    packedFonts().filter((file) => file.endsWith('.ttf')),
  );

  // The package's own licence at its root is not the font's, and neither is one in a folder beside it.
  assert.deepEqual(fontsWithoutLicence([font, 'LICENSE']), [font]);
  assert.deepEqual(fontsWithoutLicence([font, 'fonts/Other/OFL.txt']), [font]);
  assert.deepEqual(fontsWithoutLicence([font, 'dist/OFL.txt']), [font]);

});
