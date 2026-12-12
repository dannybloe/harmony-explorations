/**
 * The Harmony One's look over a configuration composed onto a Logitech compile:
 * the steps measured on Logitech's compiles and shown on the spare Harmony One, in the order they were run there.
 *
 * Two halves, because the letters have to be in place before anything is composed: every name a composer spells
 * has to find its letters in the configuration's sets, so the donor is lettered first, and the rest
 * runs on the composed file, the blending last, since it smooths each label against what ends up behind it.
 */
import { type BlendedSet, checkBlendedLetters, withBlendedLetters } from '../../drawing/blending.ts';
import { type FontSet, IMAGE_SET_HEADER, fontSets, glyphOf } from '../../screens/font.ts';
import { type SetFace, withOxaniumFonts } from '../../drawing/fonttable.ts';
import { ComposeError, nameOfLabel } from '../../shared/core.ts';
import { buildOneFontTable, oneGlyphOrder } from './fontsets.ts';
import { lettersOf } from '../../drawing/lettering.ts';
import { characterMap } from '../../screens/text.ts';
import { layOutContainer, takeApart } from '../../assembly/frame.ts';
import type { Container } from '../../container/gspm.ts';
import { colour565, oneLabelWeight } from './activitypictures.ts';
import { oneActivityFonts } from './activityscreen.ts';
import { withCentredPadLabels } from './centring.ts';
import type { OneChoices } from './choices.ts';
import { withScreenEntryLooks } from './entrylooks.ts';
import { withPageColouredInks, withPageColouredStrips } from './pagecolours.ts';
import { withOneDeviceLook } from './devicelook.ts';
import type { ScreenEntriesStated } from '../family.ts';
import { withScreenLight } from './screenlight.ts';
import { withoutStartupAssistant } from './startupassistant.ts';
import { oneSensitivityOperand } from './settings.ts';
import { withOneStartSettings } from './wiring.ts';

/** A donor lettered in ours, and the face each of its font sets was given, which the blending needs. */
export interface LetteredDonor {
  readonly bytes: Uint8Array;
  readonly faces: readonly SetFace[];
}

/**
 * The donor in our letters, every set in its own colours, with the two sets more the activity screens draw in: the
 * start up title's face in its lighter weight and the page counter's, each smoothed against what it is drawn on. Every
 * set spells printable ASCII and `letters`, the letters beyond ASCII of the texts the setup's screens draw,
 * `drawnLetters`.
 */
export function letterOneDonor(c: Container, choices: OneChoices, letters: readonly string[] = []): LetteredDonor {
  const fonts = withOxaniumFonts(takeApart(c), 'own', {}, oneActivityFonts(c, choices), letters);
  return { bytes: layOutContainer(fonts.layout).bytes, faces: fonts.faces };
}

/**
 * The faces of a donor of ours: the empty One, unblended, which a setup is
 * composed onto in place of a Logitech compile. A donor is ours where its font table is the stated one,
 * `buildOneFontTable` in `choices`' weights, set for set and glyph for glyph, as the Harmony 650's `donorFaces` holds
 * an empty configuration to its stated table; its faces are then the stated table's, which the
 * look's blending letters. Undefined for any other donor, a Logitech compile, which `letterOneDonor` letters.
 * Refuses a donor whose stated sets are ours and which holds more, a donor of ours already blended: the blending runs
 * once, last, over every text the composers add, and a screen's description knows a role by one font.
 */
export function oneDonorFaces(c: Container, choices: OneChoices): readonly SetFace[] | undefined {
  // The letters beyond ASCII the donor's table spells, read off its character map, follow the stated code order as an
  // empty One built for a setup holding them gives them, `oneGlyphOrder`.
  const letters = lettersOf(characterMap(c)?.codes.values() ?? []);
  const stated = buildOneFontTable(choices, { characters: oneGlyphOrder(letters) });
  const sets = fontSets(c) ?? [];
  if (sets.length < stated.sets.length) return undefined;
  const same = stated.sets.every((piece, k) => {
    const theirs = sets[k] as FontSet;
    const head = c.blobOffsetOf(theirs.address);
    if (head === undefined || piece.bytes.subarray(0, IMAGE_SET_HEADER).some((one, n) => c.blob[head + n] !== one)) return false;
    for (let code = theirs.first; code < theirs.first + theirs.count; code += 1) {
      const ref = piece.refs.find((one) => one.at === IMAGE_SET_HEADER + 3 * (code - 1));
      const want = ref !== undefined && 'to' in ref ? ref.to.bytes : undefined;
      const glyph = glyphOf(c, theirs, code);
      const at = glyph === undefined ? undefined : c.blobOffsetOf(glyph.address);
      if (want === undefined || at === undefined || want.some((one, n) => c.blob[at + n] !== one)) return false;
    }
    return true;
  });
  if (!same) return undefined;
  if (sets.length > stated.sets.length) {
    throw new ComposeError(`a donor of ours holds ${sets.length} font sets where the stated table holds ${stated.sets.length}, so it is blended`);
  }
  return stated.faces;
}

/**
 * The look over the composed configuration: device mode in flat boxes and our icons, each screen entry as its look, a
 * colour key's circle and a symbol key's icon by default, every pad's label centred by its letters, the words and the
 * status strip on a page in a colour of its own following that colour, `pagecolours.ts`, every text smoothed against
 * the colour under it, and the screen light's time, and the Remote Assistant and welcome screen at start left out
 * unless chosen. `deviceType` names a device's catalogue type by the name the configuration states, which picks its
 * icon from `choices.deviceIcons`.
 *
 * Returns the copies the blending made with the configuration, since a select it repointed names a copy and a
 * reader that knows a role by one font, a screen builder's description, has to be pointed back at the set the
 * copy was blended from to read the result, `unblendedSelects`; the composed path's attribution, `oneBuiltBytes` in
 * `builders.ts`, does.
 */
export function withOneLook(
  c: Container,
  faces: readonly SetFace[],
  choices: OneChoices,
  deviceType: (name: string | undefined) => number | undefined,
  entries?: ScreenEntriesStated,
): { container: Container; blended: readonly BlendedSet[] } {

  // A device's row in the colour its document states, by the name the configuration stores, a space an underscore.
  const colours = new Map([...entries?.deviceColours ?? []].map(([name, colour]) => [nameOfLabel(name), colour]));
  const looked = withOneDeviceLook(c, choices, (name) => {
    const type = deviceType(name);
    return type === undefined ? undefined : choices.deviceIcons[type];
  }, (name) => (name === undefined ? undefined : colours.get(nameOfLabel(name))));
  // Each pad as its entry's look, after the labels are centred, so a circle is sized to hold a text where
  // it is drawn, and before the blending, which smooths a text on a circle against the circle's colour.
  const entryLooks = withScreenEntryLooks(withCentredPadLabels(looked), faces, choices, entries);
  // The words drawn straight on a page in a colour of its own in an ink that reads there, before the blending, which
  // smooths them against the page as any other.
  const inked = withPageColouredInks(entryLooks.container, entryLooks.faces, choices);
  const drawn = { ...entryLooks, container: inked.container, faces: inked.faces };
  // A row in a colour of its own is a box of ours as any other, so its name is lettered as a label on a box.
  const rowColours = [...entries?.deviceColours?.values() ?? [], ...entries?.activityColours?.values() ?? []].map(colour565);
  const blending = withBlendedLetters(takeApart(drawn.container), drawn.faces, oneLabelWeight(choices, [...drawn.circleColours, ...rowColours]));
  const blended = layOutContainer(blending.layout).container;
  checkBlendedLetters(blended, drawn.faces, blending.blended);
  const lit = withScreenLight(blended, choices.screenLightSeconds);

  // A copy in the dark ink counts as a copy of the set it was copied from, as a blended one of either does, so a reader
  // that knows a role by one font points each select back at the set the page drew in, `unblendedSelects`. It is
  // smoothed against nothing, so it is listed under its ink, the one colour it was made for.
  // A copy a page in a colour of its own takes for its words is smoothed against that colour, and listed under it.
  const sourceOf = new Map([...drawn.darkCopies, ...inked.copies].map((one) => [one.set, one.source]));
  const copies: BlendedSet[] = [
    ...blending.blended.map((one) => ({ ...one, source: sourceOf.get(one.source) ?? one.source })),
    ...drawn.darkCopies.map((one) => ({ source: one.source, background: one.ink, set: one.set })),
    ...inked.copies,
  ];

  // The start's sounds and the level it sends the touch panel, which a setup composed onto one of Logitech's compiles
  // switches on and leaves unsent until the document says otherwise.
  const level = oneSensitivityOperand(choices.screenSensitivity);
  const sounded = withOneStartSettings(lit, {
    screenSounds: choices.screenSounds,
    ...(level === undefined ? {} : { screenSensitivity: level }),
  });

  // Last, the status strip of a page in a colour of its own drawn on that colour, once every mode is where it stays.
  const assisted = choices.startupAssistant ? sounded : withoutStartupAssistant(sounded);

  return { container: withPageColouredStrips(assisted, choices), blended: copies };

}
