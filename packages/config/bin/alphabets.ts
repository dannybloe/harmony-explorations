/**
 * Regenerate `src/screens/alphabets.ts`, the table from a glyph's pixels to the character it draws.
 *
 * ```
 * node packages/config/bin/alphabets.ts            report what the seeds produce and check the file
 * node packages/config/bin/alphabets.ts --write    rewrite src/screens/alphabets.ts
 * ```
 *
 * **The seeds below are the only hand read thing in this codec**, and they are the reason the rest
 * of it is mechanical. A glyph code is an index into base slot 7 assigned per config, so nothing in
 * a container says which character a code stands for. What is stable is the typeface: the same
 * character at the same size has the same pixels in every config of that skin. So one config per
 * typeface was rendered as ASCII art and read, and every other config is then decoded by matching
 * pixels. `docs/findings.md` section 112.
 *
 * How to read a new seed, when a container turns up that no alphabet explains:
 *
 * 1. `node packages/config/bin/text.ts --detail` names the container and how much is unread.
 * 2. Render its alphabet: the union of its font sets, tallest set first, one block per code.
 * 3. Read the blocks and write the string here, one character per code, code 1 first.
 * 4. Check it by decoding: boilerplate the generator emits comes out as English words, and a
 *    device name comes out matching base slot 0's ASCII spelling of it.
 *
 * Two traps, both of which cost time here:
 *
 * * **Count the string, do not eyeball it.** A missing character shifts every code after it, and
 *   the result still decodes to something. One seed was written with `t` left out and produced
 *   "V2 cme" for "Volume", which reads as a font problem rather than as an off by one.
 * * **A code can be blank in the set you render and a letter in another.** Render the union, not
 *   one set, or `V`, `?` and `x` come out as spaces.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { load } from '@freeharmony-sdk/lab';
import { parse } from '../src/index.ts';
import { fontSets, glyphAt, shapeKey, isBlank, screenStrings, characterMap } from '../src/internal.ts';
import '../src/support/resources.node.ts';
import { commandLine } from '@freeharmony-sdk/lab/cli';

const cli = commandLine({
  usage: 'usage: node packages/config/bin/alphabets.ts [--write]',
  flags: ['write'],
});

/** Where an alphabet's shapes come from: a container, and what its codes mean. */
interface Source {
  container: string;
  /**
   * One character per code, code 1 first, or a sparse table for a container that only fills gaps.
   * Absent when the container's codes are ASCII and therefore name themselves.
   */
  codes?: string | Readonly<Record<number, string>>;
}

/** A hand read alphabet: one typeface, its sources, and a string that proves it is not off by one. */
interface Seed {
  name: string;
  /**
   * More than one when a second config of the same typeface draws characters the first never does.
   * The 700 configs need `Z`, `Q`, `I`, an underscore and a quote that the 600's config has no
   * string for, and a second source is cheaper and more honest than pretending the first had them.
   */
  sources: Source[];
  /** A string the first source draws, decoded through the generated table. */
  proof: string;
}

const SEEDS: Seed[] = [
  {
    // The Harmony One's own skin, and the seed the whole method was worked out on. Codes 3 to 17
    // spell `Sun Mon Tue Wed Thu Fri Sat` in first appearance order, which is what showed that the
    // assignment follows the generator's string list; code 10 is `W` and is absent from most of its
    // sets, so it was predicted from that order before it was rendered.
    name: 'one',
    sources: [
      {
        container: 'one_spare_after_sync',
      codes: 'HySunMoTeWdhFriat12:34567890/ blvsw!OKUBCcpfgL.mGIzkREDPAq\\NV?Yx,"\'-j JQX',
      },
      // For the plus sign, which only the other Harmony One config draws, once, and for the pair
      // `l` and `I`, which this container draws at seven sizes with identical pixels at every one of
      // them. The seed container has the taller `l` and no `I` at those sizes, so four of the shapes
      // came out labelled `l` alone and `If not,` decoded with a lowercase L in front. **Both codes
      // have to be named here, not just the wrong one**: naming `I` alone would claim the shared
      // shapes for `I` and take `l` off the container that draws it 148 times. Labelling both leaves
      // the shared sizes honestly ambiguous, and the one size where they differ then settles `l`,
      // after which the rule that one code is one character settles `I`.
      { container: 'one_config', codes: { 32: 'l', 50: 'I', 72: '+' } },
      // Shapes no earlier source draws, found when the Harmony One's fonts were re-lettered in ours,
      // which needs every glyph's character: a `Z` in the pad font, a `#` and a
      // `*`, and an `X` in the regular 15, the bold 15 and the bold 14. Each was read off its glyph; only the
      // `X` spells a name base slot 0's ASCII carries too, `test/screens/text.test.ts`, findings section 396.
      { container: 'harvest_one_two_devices', codes: { 73: 'Z' } },
      { container: 'calibration_one', codes: { 71: '#' } },
      { container: 'harvest_one_families_2', codes: { 68: 'X' } },
      { container: 'harvest_one_families_3', codes: { 74: 'Z', 75: '#', 76: '*' } },
      // And more the blind review of section 396 found in the other ten of Logitech's One compiles: an
      // underscore and both parentheses, and in a friend's Dutch compile a `Z` in the regular 15, a double
      // quote, and two accented letters our letters do not draw, which a re-lettering then refuses by name.
      { container: 'compiled_protocols_3', codes: { 65: '(', 66: ')', 70: '_' } },
      { container: 'one_friend_asfound_config', codes: { 62: '\u00eb', 66: 'Z', 69: '"', 70: '\u00e9' } },
    ],
    proof: 'The battery level is low!',
  },
  {
    // Arch 14, and it covers the 700 as well as the 600, so the typeface is the architecture's
    // rather than the model's.
    name: 'h600',
    sources: [
      {
        container: 'h600_config',
        // **Code 51 is a lowercase `z` and this string said `Z` until 12 August 2026.** It draws
        // one word in the whole container, `Initialization`, so nothing here could catch it; what
        // did is the rule that a container gives one code to one character, which had the 700
        // carrying `Z` on two codes at once. The other is its `Zoom`, below.
        codes: "Hy/( 0sec).123456789aUthrmonupfwdAivbExSBCLIlgRTGWzkDPFMq\\NOV?Y,-+!KXj'",
      },
      // The 700 pair, for six characters the 600's config never draws. Each was read from its
      // glyph and then confirmed by the word it sits in: `HDMI`, `Zoom`, an underscore inside a
      // label, the quotes around `"Help"`, and a button label beginning with the letter. Code 73 is
      // the asterisk, drawn raised in one device page label font after the word `Options`, the
      // label of a media player's star key: a point, a bar five pixels wide, a centre and two legs,
      // the design the Harmony One's own asterisk has three pixels wide.
      { container: 'h700_config', codes: { 47: 'I', 70: 'Z', 71: '_', 72: '"', 73: '*', 75: 'Q' } },
      // The Harmony 650's, for three characters in eight shapes neither draws in the fonts the 650 uses, found when
      // our letters replaced every glyph and needed every one named. Each was read from
      // its glyph and confirmed by its word: the colon in the Denon's sound mode `DTS NEO:X`, the `J` of
      // `JazzClub`, both on 12 of the 13 compiles, and another owner's `I` of `Insert batteries`.
      { container: 'h650_test_config_clean', codes: { 74: ':', 76: 'J' } },
      { container: 'h650_issue36_config', codes: { 44: 'I' } },
      // A contributor's French compile, whose text Logitech generated in French. Two kinds of shape here no earlier
      // source draws. **Letters the seeds hold, in sets they never drew them in**: a shape is keyed on its pixels and
      // its set's height, so a `j` read at 14 pixels and in the bold 15 says nothing about the regular 15 with its
      // black shadow, and a `Q` read in white says nothing about the dark one a highlighted row draws it in; the `j`
      // of `Ajoutez`, the `Q` of `Quitter` and `Quatrième`, the `#` of a device page's key, which the Harmony 600's
      // calibration compile draws in the same set, and the colon after `Harmony 650` in a help page's own set.
      // **And the accented letters French needs**, each read from its glyph, the letter's body under its mark, and
      // confirmed by the word: `é` of `résolution`, `à` alone before `présent`, `è` of `problème`, `ê` of
      // `peut-être`, `ç` of `reçue`, `ô` of `contrôle`, `â` of `Grâce`, and `É` heading an activity's name.
      { container: 'h650_issue8_config', codes: {
        23: 'j', 31: 'é', 34: 'à', 41: 'Q', 52: 'ê', 53: 'ç', 56: 'è', 70: 'É',
        74: '#', 82: 'ô', 83: ':', 84: 'â',
      } },
    ],
    proof: 'Display',
  },
  {
    // Arch 8. Its codes 3 to 13 are `1 2 : 3 4 5 6 7 8 9 0`, the same run the One's codes 18 to 28
    // are, which is the clearest sign that all these generators walk a similar list.
    name: 'arch8',
    sources: [
      {
        container: 'arch8_config_a',
        codes: "Hy12:34567890AMPOFaBter lvow!chmingsdb.\"->USCNETDGWupIzLkRfq\\V?Yxj/',KJ+QXZ",
      },
      // One config of the four names a device with brackets in it, which is the only place the
      // corpus draws either.
      { container: 'arch8_config_c', codes: { 67: '(', 68: ')' } },
      // The two configs of 12 August 2026, which draw a left angle bracket the other five never do:
      // a chapter and a tuning button labelled with a pair of them. Each was read from its glyph and
      // confirmed by the word: the 885's code 52 sits in `Initialization`, `HDMI` and `I'm Done`.
      { container: 'arch8_config_880', codes: { 66: '<' } },
      { container: 'arch8_config_885', codes: { 52: 'I', 71: '<' } },
      // Bench unit A's Dutch configuration, for the four codes it draws that no shape here named, found when
      // letters were borrowed into it, `src/drawing/glyphborrow.ts`: a borrow gives a character with no code a new
      // one, so an unread `J` would have become a second code for `J`. Each was read from its glyph and confirmed
      // by its word: the apostrophe of `Infrarood-LED's`, the `ë` of `beëindigd`, the `J` of `Ja` and of
      // `Tijd instellen: Jaar`, and the closing bracket of the `(+10 dB)` run of labels.
      { container: 'h885_a_config', codes: { 42: "'", 61: 'ë', 67: 'J', 73: ')' } },
    ],
    proof: 'Everything is OK >',
  },
  {
    // Arch 9, the Harmony 525. Two thirds of this was derived rather than read, from the ASCII
    // alphabet below: the two containers share a typeface, so the safe mode one names the user
    // one's shapes. Only what the safe mode container never draws had to be read.
    name: 'h525',
    sources: [{
      container: 'h525_config',
      // **Code 58 is `9` and this string said `8` until 12 August 2026.** It is drawn once in the
      // whole container, in a device name, so no word here could catch it, and the second arch 9
      // config did: it numbers sixteen mode pages "N OF 16" in one program per page, the programs
      // ascend with the number, and the shape lands at position nine. The name reads as a real
      // product either way, which is why a second container rather than a rereading settled it.
      codes: 'HyOFaTermint EUSBCNDpgducs0:o2flL.wGWbIzkRPhAMq\\vV-X361?Y9x+/4#5Z~',
    },
    // The Dutch config, which draws eleven shapes the first never does. Seven come out of a word the
    // generator emits, so none of them is a guess: `batterijen`, `beeindigd` with the diaeresis over
    // the second letter, `Ja`, `Infrarood`, `zijn, drukt` for the comma and `Infrarood-LED's` for the
    // apostrophe. The capital `K` comes out of the rule that one code is one character, since the
    // lowercase one is code 40. The three digits come out of the same sixteen page run as the 9 above:
    // `0` closes it, drawn as `1` and then `0`, and `7` and `8` are the two numbers it is missing.
    { container: 'h525_config_2', codes: {
      28: '0', 41: 'I', 43: "'", 47: 'j', 51: 'ë', 52: 'K', 54: 'J', 56: ',', 66: '7', 67: '8',
      70: 'Z',
    } }],
    proof: 'On / Off',
  },
  {
    // The arch 9 safe mode container draws ASCII outright, so its own codes name its shapes and
    // nothing here was read by eye. Its font sets start at code 32, which is `ASCII_FIRST_CODE`.
    name: 'ascii',
    sources: [{ container: 'h525_safemode_ahcm' }],
    proof: 'Choose Activity:',
  },
  {
    // The arch 12 safe mode container's typeface, which the user configs do not share: not one of
    // its 46 shapes matches theirs.
    name: 'one-safemode',
    sources: [{
      container: 'one_safemode',
      codes: 'HyGo tWebsiupdangUSBIlzrLckRTmCEDPhFAMfqw\\vNO.',
    }],
    // `Initialization` is what settled `I` against `l` and `z` against `Z`, all three of which the
    // eye reading had the wrong way round: this typeface draws each pair with one shape.
    proof: 'Bootloader',
  },
  {
    // Arch 14's safe mode typeface, which is a third one again: it shares nothing with either the
    // arch 12 safe mode container or the 600's own configs.
    name: 'h700-safemode',
    sources: [{
      container: 'h700_gspm',
      codes: 'HyaUpdte Sucsflgrino.LFmwGWbBIzkRTCEDPhAMq\\vNO',
    }],
    proof: 'Update Successful',
  },
];

const OUT = new URL('../src/screens/alphabets.ts', import.meta.url);

function shapesOf(seed: Seed): { shapes: Record<string, string>; blank: number; unread: string[] } {
  const shapes = new Map<string, Set<string>>();
  let blank = 0;
  const unread: string[] = [];
  for (const source of seed.sources) {
    const c = parse(load(source.container) as Uint8Array);
    const missing: number[] = [];
    for (const set of fontSets(c) ?? []) {
      for (const [index, address] of set.glyphs.entries()) {
        if (address === undefined) continue;
        const glyph = glyphAt(c, address);
        if (glyph === undefined) continue;
        const code = set.first + index;
        // A blank glyph is a space wherever it appears, so it is deliberately no evidence: a font
        // set carries a blank slot for codes it does not draw, and the same code is a letter in
        // another set.
        if (isBlank(glyph)) {
          blank += 1;
          continue;
        }
        const character =
          source.codes === undefined
            ? String.fromCharCode(code)
            : typeof source.codes === 'string'
              ? source.codes[code - 1]
              : source.codes[code];
        if (character === undefined) {
          if (!missing.includes(code)) missing.push(code);
          continue;
        }
        const key = shapeKey(set.height, glyph);
        if (!shapes.has(key)) shapes.set(key, new Set());
        (shapes.get(key) as Set<string>).add(character);
      }
    }
    // Only the first source is expected to be complete. A gap filling source says nothing about
    // the codes it was not written for, and reporting those as missing would be noise.
    if (source === seed.sources[0] && missing.length > 0) {
      unread.push(`${source.container}: ${missing.sort((a, b) => a - b).join(' ')}`);
    }
  }
  // A shape that draws two characters keeps both, which is how `I` and `l` stay honest rather than
  // whichever was written last silently winning.
  const out: Record<string, string> = {};
  for (const key of [...shapes.keys()].sort()) {
    out[key] = [...(shapes.get(key) as Set<string>)].sort().join('');
  }
  return { shapes: out, blank, unread };
}

/** The first source's own code string, which is what breaks a shape tie the pixels cannot. */
function seedCodes(seed: Seed): string | undefined {
  const codes = seed.sources[0]?.codes;
  return typeof codes === 'string' ? codes : undefined;
}

function render(built: { seed: Seed; shapes: Record<string, string> }[]): string {
  const head = `/**
 * GENERATED by \`node packages/config/bin/alphabets.ts --write\`. Do not edit.
 *
 * Per typeface, a table from a glyph's pixels to the character it draws, plus the codes the seed
 * config itself used. The seeds and the method are in the generator; the reasoning is in
 * \`docs/findings.md\` section 112. A shape that draws more than one character carries all of them,
 * which is how the \`I\` and \`l\` ambiguity stays visible instead of being resolved by accident.
 */

/** One typeface's shapes, and what the config it was read from called each code. */
export interface Alphabet {
  name: string;
  /** The container the shapes were read from, for provenance. */
  container: string;
  /** One character per code, code 1 first. Absent when the container's codes are ASCII. */
  codes?: string;
  /** A glyph's \`shapeKey\` to the character or characters it draws. */
  shapes: Readonly<Record<string, string>>;
}

export const ALPHABETS: readonly Alphabet[] = [
`;
  const body = built
    .map(({ seed, shapes }) => {
      const entries = Object.entries(shapes)
        .map(([key, character]) => `    '${key}': ${JSON.stringify(character)},`)
        .join('\n');
      return `  {
    name: ${JSON.stringify(seed.name)},
    container: ${JSON.stringify(seed.sources.map((one) => one.container).join(' '))},
${seedCodes(seed) === undefined ? '' : `    codes: ${JSON.stringify(seedCodes(seed))},\n`}    shapes: {
${entries}
    },
  },`;
    })
    .join('\n');
  return `${head}${body}\n];\n`;
}

const built = SEEDS.map((seed) => {
  const { shapes, blank, unread } = shapesOf(seed);
  const codes = seedCodes(seed) === undefined ? 'ascii' : `${(seedCodes(seed) as string).length} codes`;
  console.log(
    `${seed.name.padEnd(14)} ${seed.sources.map((one) => one.container).join(' ').padEnd(36)} ${codes.padEnd(10)} ` +
      `${Object.keys(shapes).length} shapes, ${blank} blank` +
      (unread.length > 0 ? `, NOT IN THE SEED: ${unread.join('; ')}` : ''),
  );
  return { seed, shapes };
});

const text = render(built);
if (cli.flag('write')) {
  writeFileSync(OUT, text);
  console.log(`\nwrote ${OUT.pathname}`);
} else {
  const current = (() => {
    try {
      return readFileSync(OUT, 'utf8');
    } catch {
      return undefined;
    }
  })();
  console.log(current === text ? '\nsrc/alphabets.ts is up to date' : '\nsrc/alphabets.ts DIFFERS, rerun with --write');
}

// The proof is the check that a seed is not off by one: a string the container draws, decoded
// through the table that was just built. It has to run against the generated table rather than the
// seed string, so that a mistake in the generator shows up here too.
console.log('');
for (const seed of SEEDS) {
  const c = parse(load(seed.sources[0]!.container) as Uint8Array);
  const map = characterMap(c);
  const strings = screenStrings(c, map);
  const found = strings.some((one) => one.text.includes(seed.proof));
  const read = strings.reduce((sum, one) => sum + one.text.length - one.unread, 0);
  const total = strings.reduce((sum, one) => sum + one.text.length, 0);
  console.log(
    `${seed.sources[0]!.container.padEnd(20)} alphabet ${String(map?.alphabet).padEnd(14)} ` +
      `${read}/${total} glyphs read, proof ${found ? 'FOUND' : 'MISSING: ' + JSON.stringify(seed.proof)}` +
      (map && map.ambiguous.size > 0 ? `, ambiguous ${[...map.ambiguous].map(([code, cands]) => `${code}:${cands.join('')}`).join(' ')}` : ''),
  );
}
