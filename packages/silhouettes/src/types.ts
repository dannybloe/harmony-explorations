/**
 * What a drawn remote is, as data.
 *
 * The geometry is the source of truth and `reference/silhouettes/<id>.svg` is generated from it.
 * That is not a preference about file formats: FreeHarmony needs the list of buttons as data, to
 * colour every key that drives one device and to say which key a click landed on, and a list that
 * exists only as XML attributes would either be parsed back at runtime or copied into a second
 * table. Two copies of a derivation is this repository's oldest rule.
 *
 * Coordinates are this model's own, with y growing downward as SVG has it, and the case fills
 * `CASE_HEIGHT` exactly. Every model shares that height so the interface can show a Harmony 525 and
 * a Harmony 600 at the same size; the width follows from the model's own proportions. Nothing here
 * encodes which remote is physically longer, because nobody has measured that and guessing it would
 * look like a measurement.
 */

/** The nominal height every model's case fills. Arbitrary, and the same for all of them on purpose. */
export const CASE_HEIGHT = 1000;

/**
 * Where a button's name came from.
 *
 * `catalogue` means the name is one Logitech's own button maps give this key, recovered from a config
 * Logitech compiled to a known setup by decoding what each scan code sends and looking the frame up in
 * the command catalogue and button maps its service states for that setup. Those are Logitech's own words for these keys, and every key named that way carries the scan code
 * it was named against, `scanFrom` saying how.
 *
 * `printed` means the name was chosen because the key says it: `Help`, `Activities`, `Glow`. Sound,
 * and not a measurement, which is why the two are told apart rather than merged.
 *
 * @privateRemarks
 * A test asserts the split in both directions.
 */
export type Provenance = 'catalogue' | 'printed';

/**
 * Where a scan code on a drawing came from: each key of this record is a handle for one way a code came to be
 * known, and its value is the words the generated keys pages print for it, in the sentence under each key table.
 *
 * A scan code states its source here, once. Adding a source is adding a row, which the type then demands of
 * every key that uses it. The handles are numbers and labels kept from when they named a passage or a test;
 * they mean nothing beyond telling the sources apart, and the comment on each row says what the source is.
 */
export const SCAN_SOURCES = {
  // The 32 keys of a Harmony One and 36 of a Harmony 600 whose code was decoded from a calibration
  // configuration and named by Logitech's button maps for it.
  133: "named through Logitech's button maps for a configuration compiled to a known setup",
  // The two arrow pairs of the Harmony 600, which every activity gives one command per pair, so only the
  // devices' own maps separate them.
  323: "decided by the devices' own maps, since every activity gives both keys of a pair one command",
  // The same pairs on the Harmony One, decided the same way on the calibration setup's three devices.
  398: "decided by the devices' own maps, since every activity gives both keys of a pair one command",
  // The Harmony One's two page strips beside the screen, which hold one rectangle in every hit page.
  125: "from the touch hit map, which holds one rectangle for each of these codes on every page",
  // Help on the Harmony 600, 650 and 700: every activity Logitech compiles binds its release on scan 3.
  333: "bound by every activity Logitech compiles to that activity's own help",
  // The Harmony 350's keys pressed one by one with an infrared receiver listening, on a unit holding a
  // known configuration: the code is the one binding of the mode in force that sends what was heard,
  // `tests/harmony_300_350/test_harmony_350_keys.py`.
  't-harmony-350-keys-u': 'heard by pressing each key with a receiver listening, its code the one binding of '
    + 'the configuration on the remote that sends what was heard',
  // The Harmony 350's keys the first run left, pressed on a unit holding Logitech's compile of a test setup
  // that binds them: the code is the one of the 56 that, raised at that point of the run, gives what was
  // heard, `packages/bench/test/harmony-300-350/setup350.test.ts`, and the footnote's test is
  // `TheBench350HeardTheTestSetup` in `tests/harmony_300_350/test_harmony_350_keys.py`.
  't-harmony-350-setup-u': 'heard by pressing each key with a receiver listening, on a configuration that binds '
    + 'it, its code the one of the 56 that, raised at that point of the presses, gives what was heard',
  // The European Harmony 300's keys pressed in two device modes on its own configuration, and in one on a copy
  // binding every key, with a receiver listening: the code is the one of the 56 that, raised in the key's
  // place with every other key on its 350 code, gives what was heard from there to the end of the run, the
  // keys taken as pressed in the order asked,
  // `packages/bench/test/harmony-300-350/keys300.test.ts`, and the footnote's test is `TheBench300HeardEveryKey` in
  // `tests/harmony_300_350/test_harmony_300_keys.py`.
  't-harmony-300-keys-u': 'heard by pressing each key with a receiver listening, in two device modes, its code '
    + 'the one of the 56 that, raised at that point of the presses, gives what was heard',
  // The Harmony 885's keys pressed one by one on a unit with its data memory watched over USB, the code the
  // one the remote kept as the key held; all 55 on one unit and 16 again on a second, the colour keys and
  // Play and Pause settled by their position, `MEASURED` in
  // `tests/harmony_880_885/test_harmony_885_keys.py`.
  't-885-keys-u': "read off the remote's own memory while each key was pressed, on one unit for every key and "
    + 'on a second for sixteen of them',
  // The Harmony 880's keys that Logitech's compiles for skin 15 name: the code on which devices of both
  // contributors bind the command named for the key, named through the infrared archive, and on which more
  // devices name it than any other key, a device naming one key on several codes not counting; the same
  // procedure on the 885's compiles gives 32 codes, all right,
  // `ESTABLISHED_880` in `tests/harmony_880_885/test_harmony_880_keys.py`.
  't-880-keys-c': "from the command Logitech's compiles for this model bind on that code, named for the key in "
    + 'configurations from two contributors',
  // The Harmony 880's keys pressed on a unit with the key page: 52 asked by name and the code each raised kept,
  // and Glow from the page's free pressing, `MEASURED` in `tests/harmony_880_885/test_harmony_880_pressed_keys.py`.
  't-880-keys-u': 'read by the key page on a unit, each key asked by name, and Glow in its free pressing',
  // A contributed Harmony 880 Pro's keys, read by its owner with the key page: each key asked by name and
  // confirmed in a second pass, `MEASURED` in `tests/harmony_880_885/test_harmony_880pro_keys.py`.
  't-880pro-keys-u': "read by the key page on a contributor's unit, each key asked by name and confirmed in a "
    + 'second pass',
  // Off, Activities and Help of the Harmony One, pressed on the spare unit running configurations of ours: the
  // code is the only one that, in the build the run used, reaches what the remote did (Off the entry that runs
  // All Off, Activities the activity menu, Help each activity's help screen), read in the run's record against
  // the built file.
  't-one-runs-u': 'seen on the spare remote pressing the key in a run on a configuration of ours, its code the '
    + 'only one that, in that build, reaches what the remote did',
  // The keys beside and below the screen, the activity keys and All Off of the Harmony 600, 650, 665 and 700, which
  // share one key table: each pressed on a bench Harmony 650, 665 or 700 in a run on a configuration of ours, the code
  // the only one not already another key's that, in that build, reaches what the remote did (the corner's entry sent,
  // the device list opened, the activity started, every device switched off, "add Activities" shown). Each sits in
  // the column the 665 reported for its key, `tests/harmony_600_650_700/test_keypad.py`.
  't-600-family-runs-u': 'seen on a bench Harmony 650, 665 or 700 pressing the key in a run on a configuration of '
    + "ours, its code the only one not already another key's that, in that build, reaches what the remote did",
  // Enter on the Harmony 600, 650, 665 and 700: every key of the bench Harmony 665 pressed for the column of the
  // keypad matrix it reads, and of the codes of Enter's column the one no other key carries,
  // `tests/harmony_600_650_700/test_keypad.py`.
  't-665-columns-u': 'the one code left in the column the bench Harmony 665 reported for the key, every other code '
    + 'of that column being another key\'s',
} as const;
/** Where a key's scan code was read, a key of `SCAN_SOURCES`. */
export type ScanSource = keyof typeof SCAN_SOURCES;

/**
 * A few words for each source, for the "known from" column of a generated key table, where the sentence under
 * the table says the same at length. Two sources that are one way of knowing share their words, the arrow pairs
 * of the Harmony One and of the Harmony 600; two that a reader has to tell apart do not.
 */
export const SCAN_SOURCE_NAMES: Readonly<Record<ScanSource, string>> = {
  133: "Logitech's button maps",
  323: "the devices' own maps",
  398: "the devices' own maps",
  125: 'the touch hit map',
  333: "every activity's Help",
  't-harmony-350-keys-u': 'heard key by key',
  't-harmony-350-setup-u': 'heard on a test setup',
  't-harmony-300-keys-u': 'heard key by key, in two device modes',
  't-885-keys-u': "read off the remote's memory",
  't-880-keys-c': "Logitech's compiles for the model",
  't-880-keys-u': 'read by the key page on a remote',
  't-880pro-keys-u': 'read by the key page on an 880 Pro',
  't-one-runs-u': 'seen in a run on a test build',
  't-600-family-runs-u': 'seen in a run on a build of ours',
  't-665-columns-u': "the last code of its column on the 665",
};

/**
 * Which population a key belongs to, which is a real division and not a label.
 *
 * A scan bound by a mode page is a key the screen speaks for, a scan bound by a base slot 9 set is a key on the
 * keypad, and the two share no code at all on the Harmony 525, the Harmony One and the Harmony 600, 650 and 700, and
 * exactly one on the Harmony 880 and 885. It matters
 * to the interface because colouring by device works on the keypad group, while what a screen key does depends on the
 * page in force.
 *
 * `touch` is a key with no moulded part, answering a touch on the case. On the Harmony One base
 * slot 17 states its rectangle; on a Harmony Touch it is the star and the house printed above the
 * screen, which its manual lists as buttons and says to tap, and nothing about its configuration has
 * been read, so there the kind says what the product is and nothing about a population.
 */
export type KeyKind = 'keypad' | 'screen' | 'touch';

/** The layers, each switchable so a thumbnail can drop the text and keep the shape. */
export const LAYERS = ['case', 'screen', 'keys', 'icons', 'text'] as const;
/** One layer of the drawing, as `SvgOptions.layers` names it. */
export type LayerName = (typeof LAYERS)[number];

/**
 * A drawn outline in model coordinates.
 *
 * Everything becomes a path, including what starts as a rectangle, because the vocabulary has to
 * cover all three models and two of them need more than a box: a Harmony One's transport keys are
 * slanted wedges and a Harmony 525's volume and channel keys are segments of a ring around its
 * direction pad, which no rotated rectangle can be.
 *
 * `angle` is **not** baked into `path`. It becomes a rotation on the key's own group, so the
 * lettering and the symbol rotate with the key for free, which is what they do on the real remote
 * because they are printed on it.
 */
export interface Shape {
  /**
   * What kind of shape it is, which is a note to a reader rather than something the drawing uses.
   *
   * `traced` means the path came out of the traced drawing and was not rebuilt from a box and a radius.
   * That distinction is worth keeping visible: the keys on these remotes are not pills, they are four
   * cubics with no straight side at all, and fitting a rounded rectangle to one sits a whole unit out
   * on a key nine units tall. So a traced shape is the drawing's own outline, and nothing here should
   * try to improve it.
   */
  readonly form: 'pill' | 'roundRect' | 'circle' | 'poly' | 'arc' | 'traced';
  readonly path: string;
  /** The centre, which is what a label and a symbol are placed against and what a rotation turns about. */
  readonly cx: number;
  readonly cy: number;
  /** The extent before rotation, used to place a label beside the key and to size its symbol. */
  readonly w: number;
  readonly h: number;
}

/** Where a printed word sits relative to its key. On the real remotes all five of these occur. */
export type LabelPlace = 'on' | 'above' | 'below' | 'left' | 'right';

/** A word printed on or beside a key, and where it sits. */
export interface Label {
  /**
   * An absolute place, in model coordinates, for a word whose key is not a useful guide.
   *
   * Normally a label is placed against its key's own box by `place`. That fails for a **moulding
   * segment**, whose box is the whole part: `Glow` on a Harmony 525 is printed at the bottom of a band
   * whose segment covers a quarter of the remote, so the rule would centre it on the direction pad.
   */
  readonly x?: number;
  readonly y?: number;
  readonly text: string;
  readonly place: LabelPlace;
  /**
   * `small` is for the secondary printing: `abc` under a digit, `Replay` under a key whose face
   * carries only a symbol, `Vol` between the halves of a rocker. `tiny` is for a word that has to fit
   * across a small key, a Harmony 350's `DVD/Music`.
   */
  readonly size?: 'normal' | 'small' | 'tiny';
  /** Extra offset in model units, for the cases where the printing is not where the rule puts it. */
  readonly dx?: number;
  readonly dy?: number;
  /**
   * Degrees, positive clockwise, where the word runs at an angle of its own rather than the key's.
   *
   * A key's `angle` turns its lettering with it, which is right for a word printed across a tilted key. It
   * cannot say a word printed **along** a key: a Harmony 885 prints `MUTE` and `PREV` running down its two
   * edge keys and `VOL` and `CH` along its band, and `DEVICE` and `MEDIA` climb across two crescents whose
   * outline is measured in place and must not turn. The word turns about its own anchor, after the key's.
   */
  readonly rotate?: number;
}

/** One key of a model: its name, its outline and angle, its words and symbols, and where each was measured. */
export interface Key {
  /**
   * The identity. Logitech's own word where there is one, so that "which key is the mute key" is one
   * lookup that gives the same answer on every model, whether that model prints a crossed out
   * speaker or the word Mute.
   */
  readonly name: string;
  readonly src: Provenance;
  readonly kind: KeyKind;
  readonly shape: Shape;
  /** Degrees, positive clockwise, read off one printed edge of this key and not off its row. */
  readonly angle: number;
  readonly labels?: readonly Label[];
  readonly icon?: string;
  /**
   * Where this key's symbol goes, in model coordinates, for a key whose own shape is not a useful guide.
   *
   * A moulding segment is a wedge or a rectangle covering a whole quarter of the part, so its centre is
   * the part's centre. Without this, five symbols landed on top of each other in the middle of a Harmony
   * 525's direction pad.
   */
  readonly markAt?: { readonly x: number; readonly y: number };
  /**
   * How wide the symbol is, in model coordinates, measured off the photograph.
   *
   * The default fits a mark to a fraction of the key's own box, and that fraction was read off a Harmony
   * 600's teletext key, which is a **pill**: a bar across 20 of its 35 units. A circle cannot take a
   * mark that size, because its corners are not there, and on a Harmony 525's round transport keys the
   * default drew a stop square two thirds of the diameter where the product prints about four tenths. So
   * a size is stated rather than derived wherever the product's own marking says something different,
   * which is most keys on a model whose symbols are ours rather than the document's.
   */
  readonly markSize?: number;
  /**
   * The marks printed on this key, as paths in model coordinates, taken from the traced drawing.
   *
   * Where these are present they are the document's own symbols and `icon` is not used. A mark carries
   * its own place, so nothing here scales or centres it: it was drawn on the key and it stays there.
   * They go in the symbols layer, so a thumbnail drops them with everything else.
   *
   * `icon` remains for a model drawn without a traced source, where a symbol has to come from the set
   * this package draws itself.
   */
  readonly marks?: readonly string[];
  /**
   * The colour of this key's marking, where the colour **is** the button's identity rather than
   * decoration. The teletext keys are the case and so far the only one: four identical light pills
   * with a coloured bar inside, and without the colour there is nothing to tell them apart. It
   * colours the marking and not the key, so `--key-fill` stays free for the interface to use.
   */
  readonly accent?: string;
  /**
   * The scan code, present **only** where something established it, and `scanFrom` says what: 38 of 44
   * keys on a Harmony One, 52 of 54 on a Harmony 600, 650, 665 and 700, none of the 50 on a Harmony 525, 53 of the 55 on a
   * Harmony 350, 49 of the 55 on the Harmony 300's European printing and none on its US printing, all 55 on
   * a Harmony 885, 29 of the 53 on a Harmony 880, and none of the 29 on a Harmony Touch. Never filled in on a
   * guess. A wrong scan
   * code is invisible, because the interface would then show the wrong assignment beside a key with
   * complete confidence.
   */
  readonly scan?: number;
  /** The evidence that established `scan`, a key of `SCAN_SOURCES`, present exactly when `scan` is. */
  readonly scanFrom?: ScanSource;
  /**
   * Where the name is settled and the code is narrowed to a set but not decided. The Harmony 525's four
   * soft keys are the case: the firmware's own matrix arithmetic puts them in one block of four codes and
   * nothing says which column is the left one. The Harmony 350's Live key is the other.
   */
  readonly scanCandidates?: readonly number[];
  /** The screen zone this key answers for, where the model has keys flanking its display. */
  readonly zone?: number;
}

/**
 * A visible part of the face that is not a button: a recessed bay, a bezel, a seam where the case
 * changes material. Drawn because it is most of what makes a model recognisable, and given no `k-`
 * id so nothing counts it as a key.
 */
export interface Region {
  readonly id: string;
  readonly path: string;
  /** `recess` takes the recess fill, `seam` is a stroke only. */
  readonly form: 'recess' | 'seam';
}

/**
 * One physical key that pivots and reports more than one code: a volume or channel rocker, a page
 * rocker, a play and pause column, the arms of a direction pad.
 *
 * It exists because drawing the halves as separate keys is **wrong about the hardware**, and it looked
 * wrong: four loose rectangles where the remote has one moulding with a pivot. So the moulding is
 * drawn once, outlined, and its halves are fills inside it with no outline of their own. The halves
 * stay separately addressable, which is what the interface needs, and the drawing stays honest about
 * there being one key there.
 *
 * `seams` is for a parting line the product actually shows. The Harmony 600's play and pause column
 * has one across it and its volume rocker does not, so this is per model and measured rather than a
 * rule applied to every rocker.
 */
export interface Rocker {
  readonly id: string;
  readonly path: string;
  /** The names of the keys that are this moulding's segments. */
  readonly keys: readonly string[];
  readonly seams?: readonly string[];
  /**
   * Printing that belongs to the moulding and not to either half. `Vol` and `Ch` on a Harmony 600 are
   * printed on the pivot between the two ends, so they belong to neither, and putting them on the
   * upper half had the lower half's fill draw straight over them.
   */
  readonly labels?: readonly (Label & { readonly x: number; readonly y: number })[];
}

/**
 * The display, with the size the architecture's own firmware uses.
 *
 * The rectangle is where the glass sits in model coordinates and `pixels` is the raster size from
 * `SCREEN_SIZES` in `packages/config/src/screens/render.ts`. Carrying both is what lets something expressed
 * in screen pixels, a rendered page or a touch rectangle out of the config, land in the right place
 * without whoever draws it knowing this model's coordinates.
 */
export interface Screen {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly pixels: { readonly width: number; readonly height: number };
  /**
   * Whether the glass is a touch panel. The Harmony One, where base slot 17 is a touch hit map,
   * and the Harmony Touch, whose own manual calls it an LCD touch screen. On the Touch the raster is
   * not from `SCREEN_SIZES` either, which has no entry for its architecture, but from the size of the
   * screen captures in its user guide.
   */
  readonly touch: boolean;
}

/** A model's front face: its case, its screen, its keys and regions, each measured. */
export interface Model {
  readonly id: string;
  readonly label: string;
  /** The skins this drawing serves, from `packages/base/src/models.ts`. A regional alias is not the
   * same hardware: the two members of a 5xx pair differ by exactly the four teletext keys. */
  readonly skins: readonly number[];
  readonly architecture: number;
  /**
   * `photograph` where no drawing of Logitech's existed and every shape was measured off a product
   * photograph, the Harmony 885 the first. Absent for a model whose shapes come from a traced or extracted
   * drawing, which is every earlier one. The drawing's own description says which, since a reader of the
   * SVG cannot tell and the precision of the two differs: a photograph 235 pixels wide is good to about a
   * pixel, which is a unit and a quarter here.
   */
  readonly source?: 'photograph';
  readonly width: number;
  readonly height: number;
  /** The case as one contour. A rounded rectangle is refused and there is a test for it. */
  readonly case: string;
  readonly regions: readonly Region[];
  readonly rockers?: readonly Rocker[];
  readonly screen?: Screen;
  readonly keys: readonly Key[];
  /** The model name as printed on the face, and where. */
  readonly nameplate?: Label & { readonly x: number; readonly y: number };
  /**
   * Words printed on the case that name a **group** of keys rather than one: `My Devices` over a Harmony
   * 350's four device keys, `Favorites` between its five favourite keys.
   *
   * Not a key's label, deliberately. A label lives inside its key's group so it lights up when the
   * interface highlights that key, and putting `Favorites` on any one of five keys would light it up
   * with the wrong one. Not a moulding's label either, since there is no moulding. So it is printing on
   * the case, drawn in the text layer beside the nameplate and belonging to nothing clickable.
   */
  readonly captions?: readonly (Label & { readonly x: number; readonly y: number })[];
}
