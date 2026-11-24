/**
 * **A colour a person states, and whether white text reads on it.** A colour is written `#rrggbb`, six hexadecimal
 * digits, the form every colour picker gives. A remote that draws its labels in white on a background of the person's
 * choice needs the background dark enough, and the measure is the contrast of the two as the Web Content
 * Accessibility Guidelines count it: each colour's relative luminance from its three channels, and the lighter
 * plus 0.05 over the darker plus 0.05. White against white is 1 to 1 and white against black 21 to 1.
 *
 * **The least contrast taken is 4.5 to 1 unless a caller says otherwise**, `WHITE_TEXT_CONTRAST`, the guidelines'
 * figure for ordinary text. It is a choice of this project and no reading of any remote, so it is a value handed in
 * and never a number inside a judgement: a family states the least its own screens take, and an application reads
 * that off the model's capabilities.
 *
 * Generic: nothing here is true of one remote and not another, and nothing draws.
 */

/** The least contrast with white a background needs for white text to read on it where no other is given, the module header. */
export const WHITE_TEXT_CONTRAST = 4.5;

/** A colour's three channels, red, green and blue, each 0 to 255; undefined for a text that is no `#rrggbb`. */
export function colourChannels(colour: unknown): readonly [number, number, number] | undefined {

  if (typeof colour !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(colour)) return undefined;

  return [
    parseInt(colour.slice(1, 3), 16),
    parseInt(colour.slice(3, 5), 16),
    parseInt(colour.slice(5, 7), 16),
  ];

}

/** A colour's relative luminance, 0 for black to 1 for white, from channels of 0 to 255. */
function luminance(channels: readonly [number, number, number]): number {

  const linear = channels.map((channel) => {
    const part = channel / 255;
    return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;

}

/**
 * **The contrast of a colour with white**, 1 for white itself to 21 for black; undefined for a text that is no
 * `#rrggbb`.
 */
export function contrastWithWhite(colour: string): number | undefined {

  const channels = colourChannels(colour);

  return channels === undefined ? undefined : 1.05 / (luminance(channels) + 0.05);

}

/**
 * **The contrast of two colours**, the lighter's relative luminance plus 0.05 over the darker's plus 0.05: 1 to 1 for
 * one colour against itself, 21 to 1 for white against black. Undefined where either is no `#rrggbb`.
 */
export function contrastOf(one: string, other: string): number | undefined {

  const a = colourChannels(one);
  const b = colourChannels(other);

  if (a === undefined || b === undefined) return undefined;

  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];

  return (lighter + 0.05) / (darker + 0.05);

}

/**
 * **The ink that reads on a background**: of the inks offered, the one whose contrast with `background` is highest, the
 * first of them where two are as high. What a build asks where it draws a word or an icon over a colour a person
 * chose, so no colour needs an ink stated beside it: on a yellow a dark ink wins, on a deep blue a light one. Undefined
 * where no ink is offered or a colour is no `#rrggbb`.
 *
 * @privateRemarks
 * decision 53.
 */
export function inkOn(background: string, inks: readonly string[]): string | undefined {

  let best: { ink: string; contrast: number } | undefined;

  for (const ink of inks) {
    const contrast = contrastOf(ink, background);

    if (contrast === undefined) return undefined;

    if (best === undefined || contrast > best.contrast) best = { ink, contrast };
  }

  return best?.ink;

}

/**
 * **Whether white text reads on a background of this colour**: its contrast with white is at least `least`, which is
 * `WHITE_TEXT_CONTRAST` where none is given. False for a text that is no `#rrggbb`. What an application asks while a
 * person picks a colour, with the least contrast the model's capabilities state, so the picker says no before the
 * check does.
 */
export function carriesWhiteText(colour: string, least: number = WHITE_TEXT_CONTRAST): boolean {
  return (contrastWithWhite(colour) ?? 0) >= least;
}
