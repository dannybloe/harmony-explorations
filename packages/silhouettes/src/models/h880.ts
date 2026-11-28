/**
 * The Harmony 880, skin 15, architecture 8.
 *
 * **The Harmony 885's drawing with the bottom of the band and the nameplate changed.** Read off the 880's
 * own product photograph in the lab, `reference/forum-images/880-full.jpg`, 266 by 898 pixels, with the
 * picture in Logitech's reviewer's guide for the 880, page 11 of `Docs/880 manual.pdf`, as a second view of
 * the same face. Neither leaves the lab. Every key, word and symbol of the 885's drawing was checked against
 * that photograph, laid over it, and three things differ:
 *
 * * **Two keys at the bottom of the band where the 885 has four colour keys.** The left one is printed with
 *   an up chevron and the right one with a down chevron, on the photograph and in the reviewer's guide
 *   alike, and the parting line between them is on the centre line. Each covers what are two colour keys
 *   on an 885: the parting line between Vol - and the left key is the 885's between Vol - and Red, and there
 *   is none where the 885 parts Red from Green. They take Logitech's names for a pair of chevron keys,
 *   `UpArrow` and `DownArrow`, as on the Harmony 350, the Harmony One and the Harmony 600, and their names
 *   are `printed`, chosen by the marking, since no map of Logitech's names a key of this skin.
 * * **The nameplate reads `HARMONY TECHNOLOGY`** where the 885 prints its model name.
 * * Nothing else: the case, every other key, its tilt and every other marking are the 885's, which is why
 *   this file takes the 885's model rather than copying a shape. The case's width, measured on both
 *   photographs at every fortieth of the height and normalised to it, agrees within 0.004 of the height at
 *   each of the 39 between the two tips.
 *
 * **How the photograph's readings reach this frame.** `h885.ts` reads every number in the 885 photograph's
 * pixels, so the 880's photograph was moved into that frame by its own case: its first and last rows, 5
 * and 896, onto the 885's 3 and 805, and its case centre line, 131.56 + 0.00024 y, onto the 885's face line.
 * Laid over the 885's drawing that way, the two photographs agree within a pixel across, and down they
 * drift by up to three pixels in the middle of the face, which is two lenses and not two remotes: the band's
 * inner and outer edges at its bottom sit 2.7 and 2 pixels higher on the 880's than on the 885's. So the
 * chevrons were read relative to the band, 2.5 pixels lower than where the moved photograph puts them.
 *
 * **Every key carries the code a Harmony 880 raised for it on a unit**, `MEASURED` in
 * `tests/harmony_880_885/test_harmony_880_pressed_keys.py`: the key page asked for 52 keys by name on the unit and
 * kept the code each raised, and Glow, which the page never asks for, raised 41 in the page's free pressing, the one
 * code of the key table no asked key raised. So `CODES` below is the 880's own reading and not the 885's table: the
 * test holds it against the bench 885s' codes, and every key the two faces share raised the same code on both.
 *
 * **The two chevron keys raise 20 and 52, the left one, printed with an up chevron, 20.** Those are the two of the
 * 885's four colour key codes an 880's key table keeps, and the codes the 885's outer two colour keys raise, Red on
 * the left and Blue on the right, where each chevron key reaches. The configurations had narrowed the pair before the unit decided it:
 * Logitech's compiles for skin 15 put a device's previous command on 20 and its next on 52, so on the up chevron
 * and the down chevron.
 *
 * **The 29 keys Logitech's compiles for skin 15 name carry the code the unit raised for each**,
 * `ESTABLISHED_880` in `tests/harmony_880_885/test_harmony_880_keys.py`, which scored the compiles' naming 29 of
 * 29 against the 885's units before an 880 was pressed and is held against this one now.
 */
import { FRAME_885, H885 } from './h885.ts';
import type { Key, Model, Rocker } from '../types.ts';

const { face, mid, s1, region, regionRight, mark, word, seams } = FRAME_885;

/** The 885's four colour keys, which the 880 does not have. */
const COLOUR_KEYS: ReadonlySet<string> = new Set(['Red', 'Green', 'Yellow', 'Blue']);

/**
 * The left chevron key's region, in the 885 photograph's pixels: what are Red and Green on an 885, from the
 * parting line that ends the volume rocker to the centre line. The right key's is its mirror.
 */
const CHEVRON: readonly (readonly [number, number])[] = [[0, s1(0)], mid(s1(face(435))), mid(560), [0, 560]];

/**
 * The chevrons, each a mark 14.5 pixels across its centre line, read relative to the band at 485.7 and
 * 17.8 pixels either side of the face's centre line: read at 16.6 left and 19.0 right, a photograph a
 * little turned, and drawn at the mean on both sides as every pair on this face is.
 */
const CHEVRON_Y = 485.7;
const CHEVRON_OFF = 17.8;
const CHEVRON_WIDTH = 14.5;

const CHEVRONS: readonly Key[] = [
  { name: 'UpArrow', src: 'printed', kind: 'keypad', shape: region(CHEVRON), angle: 0, icon: 'chevronUp',
    ...mark(face(CHEVRON_Y) - CHEVRON_OFF, CHEVRON_Y, CHEVRON_WIDTH) },
  { name: 'DownArrow', src: 'printed', kind: 'keypad', shape: regionRight(CHEVRON), angle: 0, icon: 'chevronDown',
    ...mark(face(CHEVRON_Y) + CHEVRON_OFF, CHEVRON_Y, CHEVRON_WIDTH) },
];

/**
 * Every key's scan code as a Harmony 880 raised it on a unit, under this drawing's names: 52 asked for by the key
 * page, and Glow from its free pressing.
 */
const CODES: Readonly<Record<string, number>> = {
  Activities: 1, AllOff: 2, Help: 3,
  ScreenLeft1: 5, ScreenLeft2: 6, ScreenLeft3: 7, ScreenLeft4: 8,
  Device: 10, VolumeMute: 11, ScreenPrev: 12, VolumeUp: 13, DirectionLeft: 14, VolumeDown: 15, DirectionUp: 16,
  Menu: 17, Exit: 18, UpArrow: 20, Stop: 21, Record: 22, Rewind: 23, SkipBack: 24,
  Number1: 25, Number4: 26, Number8: 27, Number7: 29, Clear: 31, Number0: 32,
  Select: 33, DirectionDown: 34, DirectionRight: 35, ChannelDown: 36, ChannelUp: 37, Media: 38,
  PrevChannel: 40, Glow: 41, ScreenNext: 43,
  ScreenRight4: 44, ScreenRight1: 45, ScreenRight2: 46, ScreenRight3: 48,
  Guide: 50, Info: 51, DownArrow: 52, SkipForward: 53, FastForward: 54, Pause: 55, Play: 56,
  Number2: 57, Number3: 58, Number6: 59, Number5: 61, Number9: 62, Enter: 63,
};

/** A key with the code the unit raised for it, never the code an 885 raised for the key in its place. */
function measured(key: Key): Key {
  const { scan: _scan, scanFrom: _scanFrom, ...kept } = key;
  const scan = CODES[key.name];
  if (scan === undefined) throw new Error(`h880: no code measured for ${key.name}`);
  return { ...kept, scan, scanFrom: 't-880-keys-u' };
}

/** Every key of the 885's but its four colour keys, and the two chevron keys in their place. */
const KEYS: readonly Key[] = H885.keys.flatMap((key): Key[] => {
  if (key.name === 'Red') return [...CHEVRONS];
  if (COLOUR_KEYS.has(key.name)) return [];
  return [key];
}).map(measured);

const BAND = H885.rockers?.find((r) => r.id === 'rocker-band');
if (BAND === undefined) throw new Error('h880: the 885 has no band to take');

const ROCKERS: readonly Rocker[] = (H885.rockers ?? []).map((rocker) => (rocker.id !== BAND.id ? rocker : {
  ...rocker,
  keys: ['VolumeUp', 'VolumeDown', 'UpArrow', 'DownArrow', 'ChannelDown', 'ChannelUp'],
  // The three parting lines the 880's photograph shows: the two that end the rockers and the one between
  // the chevron keys. Where the 885 parts Red from Green and Yellow from Blue the 880's band is smooth.
  seams: [seams.volumeEnd, seams.centre, seams.channelEnd],
}));

export const H880: Model = {
  ...H885,
  id: 'h880',
  label: 'Harmony 880',
  skins: [15],
  keys: KEYS,
  rockers: ROCKERS,
  // `HARMONY TECHNOLOGY` above the glass, 92.5 pixels across, centred at (122.95, 101.35): 3.6 pixels right
  // of the face's centre line and 2.4 above where the 885 prints its name, both as printed.
  nameplate: word('Harmony Technology', 122.95, 101.35, 'small'),
};
