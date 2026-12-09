/**
 * What model a connected remote is, and what its hardware can do.
 *
 * The join a user interface needs, and the reason this is not in the codec: the question starts at the
 * device. It lived in `packages/usb` for that reason at first and is in `packages/base`,
 * since the codec's family registry and recipes read it too and the table itself has nothing to do with
 * USB; `@freeharmony-sdk/usb/models` re-exports it. `GET_VERSION` reports a **skin** number, `models.ts` turns that
 * into a model, and the model carries the capabilities. A config cannot answer this. It states its
 * architecture, section slot 1, and an architecture spans a monochrome and a colour panel at once.
 *
 * **The capability fields are third party and unconfirmed**, from the comparison table at
 * harmony-remote-forum.de, which is a community site and not Logitech. They have the same standing as
 * an upstream finding: hypotheses to test, useful for deciding what to build, never the basis of a
 * rail. `reference/remotes/README.md` holds the argument, where each column comes from and what each
 * field is worth, and its model index is generated from this table. What is **not** third party is
 * `skin` and `architecture`: those come out of Logitech's own client and service, with six skins
 * confirmed against firmware literals and live remotes, and the architectures and platforms are
 * `reference/architectures/README.md`.
 *
 * Only architectures `packages/usb` can **enumerate** are here. Arch 15, the 900, 1000, 1000i, 1100
 * and 1100i, enumerates as a network class rather than HID, so the transport cannot reach it and a
 * capability record for it would be a promise this library cannot keep.
 *
 * **That is not the same as an architecture whose flash this library can address**, which is what
 * this said until section 139: the table carries 2, 3, 7, 8 and 10 as well, and `FLASH_TOP_BYTE_BOUND`
 * has an entry for none of them. So `modelForSkin(19).architecture` is 10, and handing that to
 * `RemoteOptions.architecture` refuses every address. The direction is safe, and the sentence is
 * what a caller trusts when deciding whether the field is usable, which is why it is corrected
 * rather than left to be discovered. `ADDRESSABLE_ARCHITECTURES` is the executable half. Arch 8 left that
 * list when a Harmony 885 came onto the cable and its read path was read, so it is 2, 3, 7 and 10 now.
 */

/** What kind of panel a model has, which is the field a renderer needs and a config cannot state. */
export type Panel = 'colour' | 'monochrome' | 'none';

/** Whether a model senses movement, and how the table distinguishes two generations of it. */
export type MotionSensor = 'tilt' | 'motion' | 'none';

/** A model as the table holds it: its name, its platform, and what its hardware has. */
export interface Model {
  /** The name Logitech marketed it under, in the region the skin belongs to. */
  readonly name: string;
  /**
   * The same product's name in the other region, where there is one, from the comparison table's own
   * "Eur#" column.
   *
   * @privateRemarks
   * **An alias is not the same hardware, and this comment said it was for an hour.** The two remotes
   * share a specification row and differ in their keypad: the European 525 carries four colour keys
   * where the 520 has none, and the European 885 carries them where the 880 has a pair of chevrons
   * instead. Two independent pairs differing the same way, with a mechanism, since colour keys are
   * teletext and teletext is European.
   *
   * So the fields in this record are shared and the **button count is not**, which is the better
   * reading of why two skins exist at all: a skin names a keypad, and the keypads happen to split by
   * region. That is also why the firmware needs it. A silhouette therefore belongs to a skin rather
   * than to a model.
   */
  readonly alias?: string;
  /** Which config format and USB rules apply. `reference/architectures/README.md`, from Logitech's own client. */
  readonly architecture: number;
  /** Devices the host software would let a config hold. An upper bound, not a promise. */
  readonly maxDevices: number;
  /** Favourite channel buttons, or undefined where the model has none. */
  readonly favourites?: number;
  readonly panel: Panel;
  /**
   * Whether the screen is a touch panel: the Harmony One's alone among the models in this table.
   *
   * @privateRemarks
   * The one capability field this project has confirmed on its own, and by a negative: base slot 17
   * is a touch hit map on arch 12 and names the picture bank everywhere else, sections 45 and 62. The
   * only arch 12 model here is the One, and it is the only one this table calls touch. So the two
   * agree without either having been derived from the other.
   */
  readonly touch: boolean;
  /** Radio channels for an extender, where the model has one. */
  readonly rfChannels?: number;
  /** Whether the firmware runs action lists of more than one instruction. */
  readonly macros: boolean;
  /**
   * A dedicated button that pages through a mode's screens.
   *
   * Absent on the 5xx, which is consistent with what its configs do rather than a gap: the four soft
   * keys carry opcode `0x7E`, "enter the base slot 6 mode the operand indexes", 57 and 18 times
   * across the two 525 configs, so paging is a soft key binding there.
   */
  readonly pageButton: boolean;
  /** The sound and picture shortcut pair. */
  readonly soundPictureButtons: boolean;
  /**
   * The newest firmware version Logitech's comparison table knows about, which is out of date for some models: a
   * lower bound, not the latest release.
   *
   * @privateRemarks
   * **A lower bound and out of date, measured rather than assumed**: the table says 2.5.0 for the 700
   * where Logitech released 2.8, and 0.2 for the 650 where a release of 0.4 exists. It is kept because it
   * is right for the One, 3.4.0, and the 600, 0.2, and because a version below it is a remote nobody has
   * updated.
   */
  readonly firmwareSeen?: string;
}

/**
 * Skin number to model. The key is what a remote reports, so this is the lookup a session makes.
 *
 * Six skins are confirmed independently, `reference/remotes/README.md`: 15, 22, 54, 66, 71 and 72. The
 * rest are Logitech's client's and service's tables, which those six calibrate.
 */
export const MODELS_BY_SKIN: Readonly<Record<number, Model>> = {
  2: { name: '745', architecture: 2, maxDevices: 15, panel: 'monochrome', touch: false, macros: true, pageButton: false, soundPictureButtons: false },
  3: { name: '768', architecture: 3, maxDevices: 15, panel: 'monochrome', touch: false, macros: true, pageButton: false, soundPictureButtons: false },
  7: { name: '748', architecture: 3, maxDevices: 15, panel: 'monochrome', touch: false, macros: false, pageButton: false, soundPictureButtons: false },
  9: { name: '659', architecture: 7, maxDevices: 15, favourites: 18, panel: 'monochrome', touch: false, macros: true, pageButton: true, soundPictureButtons: true, firmwareSeen: '4.1.0' },
  10: { name: '688', architecture: 7, maxDevices: 15, favourites: 18, panel: 'monochrome', touch: false, macros: true, pageButton: true, soundPictureButtons: true, firmwareSeen: '4.1.0' },
  12: { name: '676', architecture: 7, maxDevices: 15, favourites: 18, panel: 'monochrome', touch: false, macros: true, pageButton: true, soundPictureButtons: true, firmwareSeen: '4.1.0' },
  13: { name: '628', architecture: 7, maxDevices: 12, panel: 'monochrome', touch: false, macros: true, pageButton: false, soundPictureButtons: false, firmwareSeen: '4.1.0' },
  14: { name: '680', architecture: 7, maxDevices: 15, favourites: 18, panel: 'monochrome', touch: false, macros: true, pageButton: false, soundPictureButtons: true, firmwareSeen: '4.1.0' },
  // Confirmed from four configs, and the arch 8 control for container claims.
  15: { name: '880', alias: '885', architecture: 8, maxDevices: 15, favourites: 16, panel: 'colour', touch: false, macros: true, pageButton: true, soundPictureButtons: false, firmwareSeen: '4.4.2' },
  17: { name: '885', alias: '880', architecture: 8, maxDevices: 15, favourites: 16, panel: 'colour', touch: false, macros: true, pageButton: true, soundPictureButtons: false, firmwareSeen: '4.4.2' },
  18: { name: '520', alias: '525', architecture: 9, maxDevices: 12, panel: 'monochrome', touch: false, macros: true, pageButton: false, soundPictureButtons: false, firmwareSeen: '3.0' },
  19: { name: '890', alias: '895', architecture: 10, maxDevices: 15, favourites: 16, panel: 'colour', touch: false, rfChannels: 6, macros: true, pageButton: true, soundPictureButtons: false, firmwareSeen: '4.9.0' },
  // The bench remote, confirmed. Its capabilities are the 520's row, because it is the 520.
  22: { name: '525', alias: '520', architecture: 9, maxDevices: 12, panel: 'monochrome', touch: false, macros: true, pageButton: false, soundPictureButtons: false, firmwareSeen: '3.0' },
  23: { name: '895', alias: '890', architecture: 10, maxDevices: 15, favourites: 16, panel: 'colour', touch: false, rfChannels: 6, macros: true, pageButton: true, soundPictureButtons: false, firmwareSeen: '4.9.0' },
  36: { name: 'Xbox 360', architecture: 9, maxDevices: 12, panel: 'monochrome', touch: false, macros: true, pageButton: false, soundPictureButtons: false, firmwareSeen: '3.0.0' },
  39: { name: '880 Pro', architecture: 8, maxDevices: 15, favourites: 16, panel: 'colour', touch: false, macros: true, pageButton: true, soundPictureButtons: true, firmwareSeen: '4.4.2' },
  40: { name: '890 Pro', architecture: 10, maxDevices: 15, favourites: 16, panel: 'colour', touch: false, rfChannels: 6, macros: true, pageButton: true, soundPictureButtons: true, firmwareSeen: '4.9.0' },
  41: { name: '550', alias: '555', architecture: 9, maxDevices: 15, panel: 'monochrome', touch: false, macros: true, pageButton: true, soundPictureButtons: true, firmwareSeen: '3.0' },
  44: { name: '720', alias: '785', architecture: 8, maxDevices: 12, favourites: 24, panel: 'colour', touch: false, macros: true, pageButton: true, soundPictureButtons: false, firmwareSeen: '4.4.2' },
  45: { name: '785', alias: '720', architecture: 8, maxDevices: 12, favourites: 24, panel: 'colour', touch: false, macros: true, pageButton: true, soundPictureButtons: false, firmwareSeen: '4.4.2' },
  48: { name: '555', alias: '550', architecture: 9, maxDevices: 15, panel: 'monochrome', touch: false, macros: true, pageButton: true, soundPictureButtons: true, firmwareSeen: '3.0' },
  50: { name: '670', architecture: 7, maxDevices: 15, panel: 'monochrome', touch: false, macros: true, pageButton: true, soundPictureButtons: true, firmwareSeen: '4.1.0' },
  // Gin, confirmed: the Harmony One. The only touch panel this library can address.
  54: { name: 'One', alias: 'One EMEA', architecture: 12, maxDevices: 15, favourites: 24, panel: 'colour', touch: true, macros: true, pageButton: true, soundPictureButtons: false, firmwareSeen: '3.4.0' },
  58: { name: '620', architecture: 7, maxDevices: 12, panel: 'monochrome', touch: false, macros: true, pageButton: false, soundPictureButtons: true, firmwareSeen: '4.1.0' },
  // The European One. Section 131: this is the number our own Harmony One configs carry, and
  // it was read as an unallocated artefact for as long as the only skin table here predated MyHarmony.
  59: { name: 'One EMEA', alias: 'One', architecture: 12, maxDevices: 15, favourites: 24, panel: 'colour', touch: true, macros: true, pageButton: true, soundPictureButtons: false, firmwareSeen: '3.4.0' },
  65: { name: '610', architecture: 7, maxDevices: 5, favourites: 23, panel: 'monochrome', touch: false, macros: true, pageButton: false, soundPictureButtons: false, firmwareSeen: '3.5.0' },
  // Confirmed from two configs. **`maxDevices` was 6 here for a day and the reasoning was circular**,
  // section 136: it was set to 6 because both 700 configs hold six devices, and then a test asserted the
  // configs sit at the maximum. A config holding six devices bounds the maximum **below**, not above, so
  // the observation was never evidence for a ceiling. Two vendor sources say 8, the classic client's
  // table and the live service's `MaxDevicesPerAccount`, and nothing here contradicts either.
  66: { name: '700', alias: '700 EMEA', architecture: 14, maxDevices: 8, favourites: 23, panel: 'colour', touch: false, macros: true, pageButton: true, soundPictureButtons: false, firmwareSeen: '2.5.0' },
  67: { name: '515', alias: '510', architecture: 9, maxDevices: 5, panel: 'monochrome', touch: false, macros: true, pageButton: false, soundPictureButtons: false, firmwareSeen: '3.4.0' },
  68: { name: '510', alias: '515', architecture: 9, maxDevices: 5, panel: 'monochrome', touch: false, macros: true, pageButton: false, soundPictureButtons: false, firmwareSeen: '3.4.0' },
  69: { name: '700 EMEA', alias: '700', architecture: 14, maxDevices: 8, favourites: 23, panel: 'colour', touch: false, macros: true, pageButton: true, soundPictureButtons: false, firmwareSeen: '2.5.0' },
  // The bench remote, confirmed. Monochrome, and its config carries two byte pixels anyway.
  71: { name: '600', alias: '600 EMEA', architecture: 14, maxDevices: 5, favourites: 23, panel: 'monochrome', touch: false, macros: true, pageButton: true, soundPictureButtons: false, firmwareSeen: '0.2' },
  // Confirmed from its safe mode container. **The 5 here was a copy of the 600's**, which shares this
  // architecture, and two vendor sources say 8: section 136 adopted them, since no config reaches either
  // number and an inference from a sibling model is weaker than a table.
  72: { name: '650', alias: '650 EMEA', architecture: 14, maxDevices: 8, favourites: 23, panel: 'colour', touch: false, macros: true, pageButton: true, soundPictureButtons: false, firmwareSeen: '0.2' },
  // The European 600, which is the second of section 131's two rediscovered numbers.
  73: { name: '600 EMEA', alias: '600', architecture: 14, maxDevices: 5, favourites: 23, panel: 'monochrome', touch: false, macros: true, pageButton: true, soundPictureButtons: false, firmwareSeen: '0.2' },
  74: { name: '650 EMEA', alias: '650', architecture: 14, maxDevices: 8, favourites: 23, panel: 'colour', touch: false, macros: true, pageButton: true, soundPictureButtons: false, firmwareSeen: '0.2' },
  // Its skin was the one entry `MODELS_WITHOUT_A_SKIN` lost on 13 August 2026 without changing model.
  75: { name: '665', architecture: 14, maxDevices: 10, favourites: 23, panel: 'colour', touch: false, macros: true, pageButton: true, soundPictureButtons: false, firmwareSeen: '0.2' },
};

/**
 * Models the libraries can describe whose skin number is recorded nowhere, so a connected one cannot be recognised.
 * It is empty; it is kept because a model Logitech lists without a skin would belong here.
 *
 * @privateRemarks
 * **It is empty, as of 13 August 2026, and that is not a claim that the table is complete.** All
 * eight entries it held got their number from Logitech's live catalogue, section 131: the 550, 620,
 * 665, 670, 720, 745, 880 Pro and 890 Pro. The statement of incompleteness moved to
 * `SKINS_WITHOUT_A_MODEL_RECORD`, which is the better place for it, because that list is measured
 * against a vendor source rather than being the residue of what nobody had looked up.
 *
 * The export stays because the gap it names can reopen: a model turning up in Logitech's lists,
 * `reference/logitech/product-line.md`, that the catalogue gives no skin would belong here, and deleting the export would make that a new
 * design decision instead of an addition.
 */
export const MODELS_WITHOUT_A_SKIN: readonly Model[] = [];

/**
 * Skins Logitech's own catalogue names and this library will not describe, with the vendor's name: rebadges sold
 * under other brands, the Harmony 200 and 300, whose capability fields nothing has read, and models the transport
 * cannot reach. A name here tells a person that their remote is recognised as a product and not yet as a model.
 *
 * @privateRemarks
 * Section 131. `ProductsManager/GetAllProducts` lists 80 skins below 100. Every one whose model this
 * project can place on an architecture is in `MODELS_BY_SKIN` above; these are the rest, and they are
 * listed rather than added because a `Model` record needs an architecture and a panel, and inventing
 * either would turn a gap into a plausible wrong answer for a remote somebody actually owns.
 *
 * Three groups. The rebadges, where Logitech built the remote and another brand sold it. The later
 * cheap models, the Harmony 200 and 300, skins 78 to 81. The Harmony 300 is architecture 16, read off a
 * unit's own `/sys/sysinfo` and its configuration, section 264, and it stays here because a record
 * states capability fields nothing has read out of its firmware; the Harmony 200's architecture is not
 * checked. The Harmony 350, skin 104, sits above this list's range and has no entry either. This said
 * "the Harmony 200, 300 and 350, whose architecture nothing here has read"<!--superseded--> until 9
 * October 2026, which sections 262 and 264 had overtaken. And the arch 15 family, which is a
 * different case again and belongs to `OUT_OF_TRANSPORT_REACH`: the numbers are known and the
 * transport cannot reach the hardware, so a record would be a promise this library cannot keep.
 *
 * A name here is Logitech's own product name and nothing else, which is why the value is a string and
 * not a record: it is enough to tell a contributor that their remote is recognised as a product and
 * not yet as a model.
 */
export const SKINS_WITHOUT_A_MODEL_RECORD: Readonly<Record<number, string>> = {
  11: '655',
  16: '675',
  20: 'RF Wireless Extender',
  21: '892',
  24: 'RF Wireless Extender, EU',
  25: '897',
  26: 'Monster AVL 300',
  27: 'Monster AVL 300S',
  28: 'Monster AVL 300W',
  29: 'Monster AVL 305',
  30: 'Monster AVL 305S',
  31: 'Monster AVL 305W',
  32: 'Monster AVL 200',
  33: 'Monster AVL 205',
  34: 'Harman Kardon TC 30, bundled',
  35: 'Harman Kardon TC 30 EU, bundled',
  37: 'Monster AVL 100',
  38: 'Monster AVL 100 EU',
  42: 'Harman Kardon TC 30, retail',
  43: 'Harman Kardon TC 30 EU, retail',
  46: '522',
  47: '882',
  49: '1000',
  51: 'Telus Advanced Remote',
  52: '1000i',
  53: '1000EU',
  55: '2000 Pro',
  60: '900 EMEA',
  61: '900',
  62: '1100',
  63: '1100eu',
  64: '1100i',
  78: '300',
  79: '300 EMEA',
  80: '200',
  81: '200 EMEA',
  82: 'Olive',
  83: 'Olive EMEA',
  84: 'Logitech Revue',
  86: '800',
  87: '800 EMEA',
};

/**
 * The models this library deliberately cannot describe, and why, so the gap is a statement.
 *
 * The Harmony 900, 1000 and 1100 enumerate as a network class rather than HID. `openHarmony` will
 * not find one, so a capability record would be reachable only by a caller who already knows the
 * model, which is the opposite of what this module is for.
 */
export const OUT_OF_TRANSPORT_REACH: readonly string[] = ['900', '1000', '1000i', '1100', '1100i'];

/**
 * The skins whose product record declares a **long press**, from Logitech's own live service.
 *
 * A long press is a second, different action on one button, chosen by how long it is held. It is not a
 * repeat: whether a code repeats while a key is down is a property of the code, and a
 * button with a long press cannot repeat at all, because the firmware has to wait to find out which of
 * the two was meant. It is the vendor's word: of the models on this list only the Harmony 350 is reachable, as a file,
 * and how its configuration states a long press is not read. Skin 112 is `HarmonyElite`, sold as the **Harmony 950**;
 * skin 100 is `Harmony Touch Plus`, sold as the **Harmony Ultimate**.
 *
 * @privateRemarks
 * Section 127 for the repeat.
 * **Stated as the positive list on purpose.** Every skin in `MODELS_BY_SKIN` is absent from it, so a
 * `longPress` field on `Model` would be 35 copies of `false` and would be making a claim about this
 * table rather than about the product. `hasLongPress` answers the question a caller actually asks, and
 * `test/models.test.ts` asserts the two sets are disjoint, which is what would fail if a model with the
 * feature were ever added here.
 *
 * The measurement, from `ProductsManager/GetAllProducts` on 24 August 2026: 37 of the 120 product
 * records declare `LongPressAction`, none of them denied, covering 17 distinct product names. 15 carry a
 * skin number and are below; the other 22 rows report skin **0**, being regional duplicates of twelve of
 * those same products, so a skin lookup could not answer for them even if they were reachable. The
 * feature arrives with the Touch generation and no earlier model has it, which is what makes this list a
 * clean cut rather than a scattering.
 *
 * **It is the vendor's word and nothing here confirms it**, the same standing as `maxDevices`. Of the
 * models on this list only the Harmony 350, skin 104, is reachable, and only as a file read through
 * `openFileBasedRemote`, section 262; how its configuration states a long press is not read.
 * `openHarmony` reaches none of them, `reference/architectures/README.md`. This said no model on this list was
 * addressable by this library at all until 9 October 2026.
 *
 * Two names in it are worth spelling out, because the marketing name and the record's name differ and
 * a reader will look for the marketing one. Skin 112 is `HarmonyElite`, which Logitech sold as the
 * **Harmony 950**; skin 100 is `Harmony Touch Plus`, sold as the **Harmony Ultimate**.
 */
export const SKINS_WITH_A_LONG_PRESS: readonly number[] =
  [98, 99, 100, 101, 102, 104, 105, 107, 108, 109, 111, 112, 113, 114, 116];

/**
 * Whether the model a skin names offers a long press as a separate action. False for every skin `openHarmony` can
 * open, so a key read out of a configuration read that way never carries one.
 *
 * @privateRemarks
 * False for every skin `openHarmony` can open, which is the answer FreeHarmony needs: a button read
 * out of a config it reads that way never carries one, so the field on a binding is always absent after
 * an import. The Harmony 350, skin 104, is true here and is read only as a file, section 262, where how
 * its configuration states a long press is not read.
 */
export function hasLongPress(skin: number | undefined): boolean {
  return skin !== undefined && SKINS_WITH_A_LONG_PRESS.includes(skin);
}

/**
 * **The newest firmware Logitech names for a skin**, as MyHarmony's version list states it,
 * `reference/logitech/update-service.md` ("MyHarmony's own version list"): the version a remote of that skin is offered.
 * Stated by Logitech; the images the list points at are no longer served, so a version here newer than a remote's is
 * a newer firmware that exists, not one this library can fetch.
 *
 * **The Harmony Touch, skin 99, is the one entry from elsewhere**: the list names no remote of the Touch's generation,
 * and its newest is what Logitech's update service names on its production channel, 4.15.330, whose package was
 * fetched and read and which a Touch reports on that channel's build, `reference/logitech/update-service.md`. A Touch has no safe mode,
 * so its version is the whole of its firmware state.
 *
 * **Only the entries nothing read here contradicts.** The list names 1.2 for skins 67 and 68, which it calls the
 * Harmony 510, and a Harmony 515, skin 67, runs an application 3.4, `reference/remotes/harmony-515/firmware.md`,
 * so the list's version for those two skins is not the version a remote reports and they are left out. The rest agree
 * with a remote or a package of Logitech's where one was read: the Harmony One's 3.4, the 650's 0.4, the 665's 0.5,
 * the 700's 2.8 and the 350's 1.4.0. The Harmony 600's 0.3 is newer than any 0.2 read here and was never seen in an
 * image. Skins of remotes this library serves none of (the Harmony 200's, the list's Olive and Ravenswood and the
 * Ultimate Hub's) are left out, and a regional twin the list does not name, the Harmony One's 59 and the 700's 69 among
 * them, is not given its twin's version.
 *
 * @privateRemarks
 * R69.
 */
export const NEWEST_FIRMWARE_BY_SKIN: Readonly<Record<number, string>> = {
  54: '3.4',
  66: '2.8',
  71: '0.3',
  72: '0.4',
  75: '0.5',
  78: '1.4.0',
  79: '1.4.0',
  99: '4.15.330',
  104: '1.4.0',
};

/** What a remote's firmware is against the newest Logitech names for its skin, `firmwareAgainstNewest`. */
export type FirmwareAgainstNewest =
  | { readonly kind: 'newer exists'; readonly running: string; readonly newest: string }
  | { readonly kind: 'newest'; readonly running: string; readonly newest: string }
  | { readonly kind: 'unknown'; readonly running: string | undefined; readonly why: string };

/**
 * **Whether a newer firmware exists for a remote**, its skin and the version it runs set against
 * `NEWEST_FIRMWARE_BY_SKIN`, the versions compared part by part as numbers, so `0.10` is newer than `0.9` and `1.4`
 * is `1.4.0`. Unknown where the list names nothing for the skin, and where the remote runs a version newer than the
 * list's, which says the list does not describe that remote rather than that it is ahead.
 *
 * @privateRemarks
 * R69.
 */
export function firmwareAgainstNewest(skin: number, running: string): FirmwareAgainstNewest {

  const newest = NEWEST_FIRMWARE_BY_SKIN[skin];
  if (newest === undefined) return { kind: 'unknown', running, why: `Logitech's list names no firmware for skin ${skin}` };

  const order = compareVersions(running, newest);
  if (order < 0) return { kind: 'newer exists', running, newest };
  if (order === 0) return { kind: 'newest', running, newest };

  return { kind: 'unknown', running, why: `the remote runs ${running}, newer than the ${newest} Logitech's list names` };

}

/** Two dotted versions compared part by part as numbers, a missing part read as 0: negative when `a` is older. */
function compareVersions(a: string, b: string): number {

  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const difference = (left[i] ?? 0) - (right[i] ?? 0);
    if (difference !== 0) return difference;
  }

  return 0;

}

/** The model a skin names, or undefined when the table does not have it. */
export function modelForSkin(skin: number | undefined): Model | undefined {
  return skin === undefined ? undefined : MODELS_BY_SKIN[skin];
}

/** The word Logitech's own names add to a model sold in Europe, the Middle East and Africa: "One EMEA" beside "One". */
const REGIONAL_SUFFIX = ' EMEA';

/**
 * **The other printing of the same remote**: the skin of the model this skin's record names as its alias, where the two
 * records name each other and one name is the other's with Logitech's regional word, " EMEA", added. 59 for 54, the
 * Harmony One, and 54 for 59; 73 and 71 for the Harmony 600, 74 and 72 for the 650, 69 and 66 for the 700. Undefined for
 * every other skin.
 *
 * @privateRemarks
 * **Read off this table and never a second one**, so the pairs are the ones its rows already state. An alias alone is
 * not a twin, `Model.alias`: the 520 and 525, the 880 and 885, the 720 and 785 and the 510 and 515 name each other and
 * differ in their keypads, and none of those names carries the regional word. The Harmony 300's two printings, skins 78
 * and 79, have no record here, `SKINS_WITHOUT_A_MODEL_RECORD`, and their keypads differ too, so neither has a twin.
 * The bench models' skins, `BENCH_MODELS` below, are each a skin and its twin, which `test/models.test.ts` holds to
 * this function.
 */
export function regionalTwin(skin: number): number | undefined {

  const record = MODELS_BY_SKIN[skin];
  if (record?.alias === undefined) return undefined;

  const { name, alias } = record;
  const regional = name === `${alias}${REGIONAL_SUFFIX}` || alias === `${name}${REGIONAL_SUFFIX}`;
  if (!regional) return undefined;

  const twins = Object
    .entries(MODELS_BY_SKIN)
    .filter((entry) => entry[1].name === alias && entry[1].alias === name);

  // One record of each name, or the pair is not one remote's two printings and no answer is given.
  return twins.length === 1 ? Number(twins[0]![0]) : undefined;

}

/**
 * Whether an architecture has a touch panel in any model this table knows.
 *
 * The question a reader of base slot 17 wants answered, and it is per architecture rather than per
 * model because that is how the firmware differs: only the Harmony One's seeks that slot as a hit map.
 */
export function architectureHasTouch(architecture: number): boolean {
  return Object.values(MODELS_BY_SKIN).some(
    (m) => m.architecture === architecture && m.touch,
  );
}

// ---------------------------------------------------------------------------------------------------
// The bench models
// ---------------------------------------------------------------------------------------------------

/**
 * The models of `BENCH_MODELS` by a stable key an application can store: the name of the model's folder under
 * `reference/remotes/`, so a key also finds the model's facts.
 */
export type BenchModelKey =
  | 'harmony-one' | 'harmony-600' | 'harmony-650' | 'harmony-665' | 'harmony-700' | 'harmony-525' | 'harmony-515'
  | 'harmony-885' | 'harmony-785' | 'harmony-300' | 'harmony-350' | 'harmony-touch' | 'harmony-elite' | 'harmony-hub';

export interface BenchModel {
  readonly key: BenchModelKey;
  /** Logitech's name for the model, as the family registry's `chooseByModel` asks for it with the first skin. */
  readonly name: string;
  /**
   * The skins a remote of this model reports, which is how a connected remote finds its model, the first the one the
   * family registry chooses the model's family by. The skins and their models are the table above and, for the models
   * that table holds no record of, the registry's `MODELS_OUTSIDE_THE_TABLE`.
   */
  readonly skins: readonly number[];
  /**
   * **The parts of a remote this model's face or screen has none of**, so a document asking for one is refused as not
   * on this model rather than waiting for a build: `activityIcon`, no place on the screen for an activity's own icon;
   * `activityKeys`, no key that starts an activity a person chooses; `deviceKeys`, no key that a device is put on.
   * Each is stated by a page of the reference, named beside the model below. Left out where the model has all three
   * or where whether it has one is not read.
   */
  readonly lacks?: readonly ('activityIcon' | 'activityKeys' | 'deviceKeys')[];
}

/**
 * The fourteen models with a unit on the bench, in a fixed order: the models with a screen first, then the two
 * without, then the Harmony Touch and the two of its generation that work as a set, the Harmony Elite and the Harmony
 * Hub. Each with the skins the library tells apart as that model; a regional twin whose keypad differs is left out.
 *
 * @privateRemarks
 * **The skins are only those this library can tell apart as this model.** The Harmony One and the 600, 650 and 700
 * each have a European skin beside the American one, the same hardware in another region, `regionalTwin`, which a
 * document of either is built as and which `test/models.test.ts` holds these to. The Harmony 525 is skin 22 alone:
 * skin 18, the 520, is the same row of the comparison table and a different keypad, without the colour keys. The
 * Harmony 515 is skin 67 alone: skin 68, the 510, is its regional twin by the model table, and whether the 510's face
 * is the 515's is not checked. The Harmony 885 is skin 17 alone for the same reason, the 880, skin 15, carrying a pair
 * of chevrons where the 885 has the colour keys. The Harmony 785 is skin 45 alone: the model table names skin 44, the
 * Harmony 720, its regional twin, but the 785's face carries keys the 720's does not,
 * `reference/remotes/harmony-785/README.md`. The Harmony 665 is skin 75, with no regional twin known. The Harmony 300
 * is skin 79, the European one a unit of which is on the bench; skin 78 is its American printing, which the registry
 * does not choose a family for, so it is left out. The Harmony 350 is skin 104 and the Harmony Touch skin 99,
 * `reference/remotes/harmony-touch/README.md`. The Harmony Elite is skin 111, Logitech's `HarmonyElitePlus`, the
 * remote sold with a hub; skin 112, their `HarmonyElite`, is the same name sold alone as the Harmony 950 and is left
 * out, no unit of it being on the bench. The Harmony Hub is skin 106 alone: skin 97, the other hub, is not on the
 * bench. `reference/remotes/README.md` has the names.
 *
 * What each model lacks, `lacks`, and the page that says so:
 *
 * * the Harmony One: no activity keys, one Activities key opening the list, and no device keys, a device picked from
 *   the list the Devices key opens, `reference/remotes/harmony-one/keys.md`;
 * * the Harmony 600 and 700: no device keys, device mode a list under the centre key,
 *   `reference/remotes/harmony-600/behaviour.md` and `reference/remotes/harmony-700/behaviour.md`;
 * * the Harmony 650: no device keys, `reference/remotes/harmony-650/keys.md`, and no activity icon, its screen drawing
 *   no device or activity icons, `reference/remotes/harmony-650/display.md`;
 * * the Harmony 665: the 700's face, with no device keys, `reference/remotes/harmony-665/keys.md`;
 * * the Harmony 525 and 515: no activity keys and no device keys, the Activities and Devices keys each opening a
 *   list, `reference/remotes/harmony-525/keys.md` and `reference/remotes/harmony-515/keys.md`;
 * * the Harmony 885: no activity keys, activities starting from its menu, and one Device key with a device list,
 *   `reference/remotes/harmony-885/keys.md`;
 * * the Harmony 300 and 350: no screen for an activity icon, `reference/remotes/harmony-300/display.md` and
 *   `reference/remotes/harmony-350/display.md`, and one activity, always started by the Watch TV key, so no activity
 *   key to choose, `reference/how-a-harmony-works.md`;
 * * the Harmony Touch: no activity keys and no device keys among its keypad keys and touch zones,
 *   `reference/remotes/harmony-touch/keys.md`.
 *
 * The Harmony 785, the Elite and the Hub state none: whether their keys pick a device or start an activity is not read.
 */
export const BENCH_MODELS: readonly BenchModel[] = [
  { key: 'harmony-one', name: 'Harmony One', skins: [54, 59], lacks: ['activityKeys', 'deviceKeys'] },
  { key: 'harmony-600', name: 'Harmony 600', skins: [71, 73], lacks: ['deviceKeys'] },
  { key: 'harmony-650', name: 'Harmony 650', skins: [72, 74], lacks: ['activityIcon', 'deviceKeys'] },
  { key: 'harmony-665', name: 'Harmony 665', skins: [75], lacks: ['deviceKeys'] },
  { key: 'harmony-700', name: 'Harmony 700', skins: [66, 69], lacks: ['deviceKeys'] },
  { key: 'harmony-525', name: 'Harmony 525', skins: [22], lacks: ['activityKeys', 'deviceKeys'] },
  { key: 'harmony-515', name: 'Harmony 515', skins: [67], lacks: ['activityKeys', 'deviceKeys'] },
  { key: 'harmony-885', name: 'Harmony 885', skins: [17], lacks: ['activityKeys', 'deviceKeys'] },
  { key: 'harmony-785', name: 'Harmony 785', skins: [45] },
  { key: 'harmony-300', name: 'Harmony 300', skins: [79], lacks: ['activityIcon', 'activityKeys'] },
  { key: 'harmony-350', name: 'Harmony 350', skins: [104], lacks: ['activityIcon', 'activityKeys'] },
  { key: 'harmony-touch', name: 'Harmony Touch', skins: [99], lacks: ['activityKeys', 'deviceKeys'] },
  { key: 'harmony-elite', name: 'Harmony Elite', skins: [111] },
  { key: 'harmony-hub', name: 'Harmony Hub', skins: [106] },
];

/** The model of `BENCH_MODELS` a key or a reported skin names, or undefined where it names none. */
export function benchModel(keyOrSkin: BenchModelKey | number): BenchModel | undefined {
  return typeof keyOrSkin === 'number'
    ? BENCH_MODELS.find((model) => model.skins.includes(keyOrSkin))
    : BENCH_MODELS.find((model) => model.key === keyOrSkin);
}
