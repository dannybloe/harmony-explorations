/**
 * Which packed font files have no licence file beside them, for the release check, `release-check.ts`.
 *
 * Imported and never run, so it reads no command line.
 */

/** A font file, by its extension. */
const FONT = /\.(?:ttf|otf|woff2?)$/i;

/** A font's licence file, by its name: the Open Font License's own, or a plain licence file. */
const LICENCE = /^(?:OFL|LICEN[CS]E)(?:\.txt|\.md)?$/i;

/**
 * The font files of one package that have no licence file in their own folder or a folder above it, the package's
 * root left out. A package's root holds the package's own licence, which is not the font's.
 *
 * `files` are the paths a tarball holds, from the package's root, with `/` between folders.
 */
export function fontsWithoutLicence(files: readonly string[]): string[] {

  // The font's licence requires its text with every copy.
  const licensed = new Set(files
    .filter((file) => file.includes('/') && LICENCE.test(file.slice(file.lastIndexOf('/') + 1)))
    .map((file) => file.slice(0, file.lastIndexOf('/'))));

  return files.filter((file) => {

    if (!FONT.test(file)) return false;

    const folders = file.split('/').slice(0, -1);
    for (let depth = folders.length; depth > 0; depth -= 1) {
      if (licensed.has(folders.slice(0, depth).join('/'))) return false;
    }

    return true;

  });

}
