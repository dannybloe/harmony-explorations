/**
 * **A device's or an activity's name too wide for its place on a screen, cut short with `..`**, and the build's
 * report of every name it cut.
 *
 * **Why a cut and not a refusal.** A screen family's build used to refuse a name it could not draw whole, on two lines
 * or a size down, so a document taken over from a remote Logitech had drawn it on, or a name a person typed, stopped
 * the build. A device's own page already cut a label too wide for its corner with `..`, and Logitech's compiles cut
 * the same way, so every place a name is drawn now does: the longest start of the name that fits, with `..` after it.
 * A name that fits whole, on two lines or a size down is drawn exactly as before, since a place tries all of that
 * first and cuts only where it all failed.
 *
 * **Two dots and not the ellipsis character**: in every face of ours `..` is narrower than the ellipsis, so it leaves
 * more of the name; it is ASCII, so it takes none of the codes beyond ASCII a configuration may spell; and Logitech's
 * letters, which a build onto one of their compiles draws in, hold no ellipsis.
 *
 * **The document keeps the whole name**: the cut is the build's and is never written back. So the build says which
 * names it cut and where, `CutName`, which `buildFromRecipe` gives beside the activities it left out, and an
 * application can tell the person and offer a shorter name. The builders that draw a name note each cut as they draw
 * it, `noteCutName`, and the build collects them around the family's whole build, `collectingCutNames`; a builder run
 * outside a build, onto one of Logitech's compiles in a test, notes into nothing.
 *
 * The same on every screen family, the Harmony One's and the Harmony 600, 650 and 700's, which is why it is here and
 * not in a family: which places a family draws a name in, and how far each one tries before it cuts, is the family's.
 *
 * @privateRemarks
 * Decision 54.
 */
import { ComposeError } from './core.ts';

/** What a name cut short ends in: two full stops. */
export const CUT_MARK = '..';

/**
 * **The longest start of `text` with `..` after it that `fits`**, or undefined where not even its first character
 * does. Starts are tried from the whole text down, so the first that fits is the longest. A start is taken as it is,
 * a space before the cut kept, which is how a device's own page has always cut a label.
 *
 * **The one copy of the cut**: each place that cuts a name asks this with its own measure of what fits, a width in a
 * font, a line count after a wrap, and so does a device page's label and title on the Harmony 600, 650 and 700.
 */
export function longestCut(text: string, fits: (candidate: string) => boolean): string | undefined {

  const characters = [...text];

  for (let n = characters.length; n > 0; n -= 1) {
    const candidate = `${characters.slice(0, n).join('')}${CUT_MARK}`;
    if (fits(candidate)) return candidate;
  }

  return undefined;

}

/** Whether `drawn` is `name` cut short: a start of it, shorter than the whole, with `..` after it. */
export function isCutOf(drawn: string, name: string): boolean {
  const start = drawn.slice(0, -CUT_MARK.length);
  return drawn.endsWith(CUT_MARK) && start.length < name.length && name.startsWith(start);
}

/**
 * **The text an activity menu row draws for `name`**, given the name as the activity's screens draw it, `drawnName`,
 * from `ComposedActivityScreen.drawnName`: that text, or the name where none is given. A text that is neither the name
 * nor a start of it cut short is refused, since the row would then name another activity. The row's composer still
 * cuts what it is given where its own row cannot hold it.
 */
export function activityRowName(name: string, drawnName: string | undefined): string {
  if (drawnName === undefined || drawnName === name || isCutOf(drawnName, name)) return drawnName ?? name;
  throw new ComposeError(`'${drawnName}' is neither the activity's name '${name}' nor a start of it cut short`);
}

/**
 * **Where a name was cut**, by what a person holding the remote sees:
 *
 * * `device-list-row`: the device's row or corner on a device list, the idle one and every activity's own;
 * * `device-page-title`: the title of the device's own pages;
 * * `help-question`: a question that names the device, of the Harmony One's power off help or of an activity's Help on
 *   the Harmony 600, 650, 665 and 700;
 * * `activity-menu-row`: the activity's row on the activity menu;
 * * `start-up-screen`: the screen drawn while the activity starts, "Starting" and its name;
 * * `working-screen-title`: the title of the activity's own screen while it runs;
 * * `subscreen-title`: the title of one of the device's or the activity's subscreens, which is the subscreen's own name,
 *   `CutName.subscreen`;
 * * `subscreen-way-back`: the way back of one of the device's or the activity's subscreens, `<` and the name of the
 *   screen above it, drawn under the key below the screen on the subscreen `CutName.subscreen` names.
 */
export type CutNamePlace =
  | 'device-list-row'
  | 'device-page-title'
  | 'help-question'
  | 'activity-menu-row'
  | 'start-up-screen'
  | 'working-screen-title'
  | 'subscreen-title'
  | 'subscreen-way-back';

/**
 * **A name the build cut short, and where**: whose name it is, its id where the document gives one, the whole name as
 * the document holds it, the place, and the lines the place draws, the last of them ending in `..`. A name cut in two
 * places is two of these. **A subscreen's title** is the subscreen's own name: `name` and `id` are still its owner's,
 * the device or the activity it belongs to, and `subscreen` is the subscreen's whole name, the one cut. **A subscreen's
 * way back** names the screen above it: `subscreen` is the subscreen it is drawn on, and `drawn` the way back as cut.
 *
 * @privateRemarks
 * Decision 54; R36.
 */
export interface CutName {
  readonly owner: 'device' | 'activity';
  readonly id?: string;
  readonly name: string;
  readonly place: CutNamePlace;
  readonly drawn: readonly string[];
  readonly subscreen?: string;
}

/** What a builder notes of a cut: a `CutName` without the id, which the build finds in the document. */
export type NotedCut = Omit<CutName, 'id'>;

/**
 * The cuts noted by the builds running at this moment, one list per build, the innermost last: a build inside a build
 * notes into its own and hands it on to the one around it when it ends.
 */
const COLLECTING: NotedCut[][] = [];

/**
 * **Note a name a builder cut**, for the build running at this moment to report. Nothing is kept where no build is
 * collecting, a composer run onto one of Logitech's compiles in a test. A builder notes where it draws, so a name drawn
 * in one place on several screens, a device's row on every device list, or checked again after it is drawn, is noted
 * more than once and reported once, `collectingCutNames`.
 */
export function noteCutName(cut: NotedCut): void {
  COLLECTING.at(-1)?.push(cut);
}

/**
 * **Run a build and collect the names it cut**, `noteCutName`, each once by its owner, name, place and subscreen, in the order
 * first noted. A build inside this one hands its cuts to this one too, so a build that builds another reports both.
 */
export function collectingCutNames<T>(work: () => T): { readonly result: T; readonly cut: readonly NotedCut[] } {

  const noted: NotedCut[] = [];
  COLLECTING.push(noted);

  let result: T;
  try {
    result = work();
  } finally {
    COLLECTING.pop();
    COLLECTING.at(-1)?.push(...noted);
  }

  const seen = new Set<string>();
  const cut = noted.filter((one) => {
    const key = `${one.owner}\u0000${one.name}\u0000${one.place}\u0000${one.subscreen ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return { result, cut };

}
