// The release matrix's rules, in one place.
//
// This module is loaded three ways: by the server (`serve.mjs`), by the page in the browser
// (`page.mjs`, through `GET /lib.mjs`), and inlined into the read only `index.html` by `build.mjs`.
// That is why it is plain JavaScript with no import of its own and nothing Node specific: the same
// counting and the same refusals have to hold wherever the matrix is looked at or changed, and a
// second copy of either would be a second answer to "is 0.1 ready" waiting to disagree with the first.
//
// `build.mjs` inlines this file by dropping the word `export` at the start of a line, so every export
// here is written as `export function`, `export const` or `export class` on its own line, and nothing
// else in the file starts a line with `export`.

/** The three lists a line can be on, in the order the page shows them. */
export const LISTS = ['setup', 'around', 'editing'];

/** What each list is called on the page. Plain words, since the reader is not a reader of specs. */
export const LIST_NAMES = {
  setup: 'What a configuration can hold',
  around: 'Around the configuration',
  editing: 'Editing a configuration',
};

/**
 * The list whose lines are about the SDK as a whole rather than about each remote: what it offers an
 * application for changing a configuration. Such a line has one cell, under the key `sdk`, in place of
 * a cell per remote, and its box is ticked by the matrix check from the code (the change is offered and
 * a test exercises it), never by hand, since nothing about it is shown on a remote.
 */
export const SDK_LIST = 'editing';

/** What the one column of that list is called. */
export const SDK_NAME = 'SDK';

/**
 * Why an open box is open, in the order the page offers them as a filter. Each has a one letter mark
 * so that the state can be read without colour, which matters because the person using this page
 * cannot tell red from green; the letter is the information and any colour only helps.
 */
export const STATES = ['built', 'not built', 'decision', 'not settled'];

export const STATE_LABELS = {
  'built': { mark: 'B', words: 'built, waiting for a run on a remote' },
  'not built': { mark: 'N', words: 'not built yet' },
  'decision': { mark: 'D', words: 'waiting on a decision' },
  'not settled': { mark: 'S', words: 'not settled' },
};

/** The release a line belongs to when it names none. */
export const DEFAULT_RELEASE = '0.1';

/**
 * A release name is digits dot digits. Leading zeros are refused (`0.01`, `00.1`) because they would
 * let two spellings of one release into the list, and then "is 0.1 ready" has two answers.
 */
export const RELEASE_FORM = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;

/** The longest note kept beside a ticked box. A note names a recording, it is not a report. */
export const NOTE_LIMIT = 200;

/**
 * Thrown for a change the matrix refuses. Its message is shown to the person as is, so it is written
 * as a plain sentence. The server tells a refusal (the person asked for something not allowed) from
 * any other error (something broke) by this class.
 */
export class ChangeRefused extends Error {
  constructor(message) {
    super(message);
    this.name = 'ChangeRefused';
  }
}

function refuse(message) {
  throw new ChangeRefused(message);
}

/** The release a line belongs to. */
export function lineRelease(line) {
  return typeof line.release === 'string' ? line.release : DEFAULT_RELEASE;
}

/**
 * The release a cell counts in: its own when it has one, otherwise its line's. A cell's own release
 * is an exception, for example one remote that needs the feature only in a later release.
 */
export function cellRelease(line, cell) {
  return cell && typeof cell.release === 'string' ? cell.release : lineRelease(line);
}

/** "Harmony 650" becomes "650" and "Harmony Touch" becomes "Touch", for the narrow table columns. */
export function shortName(name) {
  return String(name).replace(/^Harmony\s+/, '');
}

/**
 * Whole percent, rounded down. Down on purpose: rounding 35 of 36 up would print 100% beside a remote
 * that is not ready, and that is exactly the glance this page exists to make reliable. Null when there
 * is nothing to count, which is not the same thing as 0%.
 */
export function percent(ticked, boxes) {
  return boxes > 0 ? Math.floor((ticked * 100) / boxes) : null;
}

/** Releases compared as numbers, so 0.10 comes after 0.9 rather than after 0.1. */
export function compareReleases(a, b) {
  const [aMajor, aMinor] = String(a).split('.').map(Number);
  const [bMajor, bMinor] = String(b).split('.').map(Number);
  return aMajor - bMajor || aMinor - bMinor;
}

/** A cell counts as a box only when the remote can do the line. A dash counts for nothing. */
export function isBox(cell) {
  return Boolean(cell) && cell.can === true;
}

/**
 * Count one list, or every list when `list` is null.
 *
 * A remote is ready for a release when it has at least one box in that release and every one of them
 * is ticked. "At least one" matters: a remote with nothing to show in a release has not shown it is
 * ready, it simply has no part in it. The SDK, the one column of the editing list, is counted the same
 * way beside the remotes. A release is ready when every remote with boxes in it is ready and the SDK's
 * boxes in it, where it has any, are all ticked; and, by the same reasoning, only when it has at least
 * one box at all, so a release nobody has hung a line on yet does not read as ready.
 */
function tally(matrix, list) {
  const remoteKeys = matrix.remotes.map((remote) => remote.key);

  // Every release of the list gets a bucket even when nothing counts in it, so the page can show
  // "nothing yet" in a column rather than leave it out. A cell naming a release that is not in the
  // list (a hand edit of the file) still counts, in a bucket of its own, rather than vanishing.
  const releases = matrix.releases.slice();
  // The SDK's cells are counted under a key of their own, which no remote's key can be since the
  // remotes are counted under theirs first and the SDK's figures are handed back apart from them.
  const counted = [...remoteKeys, SDK_KEY];
  const counts = {};
  for (const key of counted) {
    counts[key] = {};
    for (const release of releases) counts[key][release] = { ticked: 0, boxes: 0 };
  }

  for (const line of matrix.lines) {
    if (list !== null && line.list !== list) continue;
    for (const key of counted) {
      const cell = key === SDK_KEY ? line.sdk : line.remotes ? line.remotes[key] : undefined;
      if (!isBox(cell)) continue;
      const release = cellRelease(line, cell);
      if (!releases.includes(release)) {
        releases.push(release);
        for (const other of counted) counts[other][release] = { ticked: 0, boxes: 0 };
      }
      counts[key][release].boxes += 1;
      if (cell.shown === true) counts[key][release].ticked += 1;
    }
  }
  releases.sort(compareReleases);

  const figures = {};
  for (const key of counted) {
    figures[key] = {};
    for (const release of releases) {
      const { ticked, boxes } = counts[key][release];
      figures[key][release] = {
        ticked,
        boxes,
        percent: percent(ticked, boxes),
        ready: boxes > 0 && ticked === boxes,
      };
    }
  }
  const sdk = figures[SDK_KEY];
  const remotes = {};
  for (const key of remoteKeys) remotes[key] = figures[key];

  const perRelease = {};
  for (const release of releases) {
    let ticked = 0;
    let boxes = 0;
    let remotesWithBoxes = 0;
    let remotesReady = 0;
    for (const key of remoteKeys) {
      const cell = remotes[key][release];
      ticked += cell.ticked;
      boxes += cell.boxes;
      if (cell.boxes > 0) remotesWithBoxes += 1;
      if (cell.ready) remotesReady += 1;
    }
    // The SDK holds a release back while any of its boxes in it is open, and has no part in a release
    // it has no box in, as a remote has none.
    const ownBoxes = sdk[release].boxes;
    const sdkHolds = ownBoxes > 0 && !sdk[release].ready;
    perRelease[release] = {
      ticked,
      boxes,
      percent: percent(ticked, boxes),
      remotesWithBoxes,
      remotesReady,
      ready: (remotesWithBoxes > 0 || ownBoxes > 0) && remotesReady === remotesWithBoxes && !sdkHolds,
    };
  }

  return { releases, remotes, sdk, perRelease };
}

/** The key the SDK's cells are counted under inside `tally`; never seen outside it. */
const SDK_KEY = '\u0000sdk';

/**
 * The statistics the page shows at the top: per remote and per release the ticked boxes, all boxes,
 * the percentage and whether it is ready, the same for the SDK, and per release as a whole. Given for
 * each list and for all of them together:
 *
 *   statistics(m).together.remotes['harmony-650']['0.1'] -> { ticked, boxes, percent, ready }
 *   statistics(m).together.sdk['0.1']                    -> { ticked, boxes, percent, ready }
 *   statistics(m).setup.perRelease['0.1']                -> { ticked, boxes, percent, ready, ... }
 *
 * `perRelease` counts the remotes' boxes in its ticked and boxes, and its `ready` takes the SDK's in.
 */
export function statistics(matrix) {
  const lists = LISTS.slice();
  for (const line of matrix.lines) {
    if (!lists.includes(line.list)) lists.push(line.list);
  }

  const result = { together: tally(matrix, null) };
  for (const list of lists) result[list] = tally(matrix, list);
  return result;
}

/**
 * The file's own form: JSON indented by one space, a newline at the end, non ASCII characters kept as
 * they are (which is what JSON.stringify does). The server writes with this and the tests compare
 * with it, so "a change leaves everything else byte for byte the same" is checked against what
 * actually lands on disk.
 */
export function serialise(matrix) {
  return JSON.stringify(matrix, null, 1) + '\n';
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Set a key on an object without disturbing the order of the others, because key order is part of the
 * bytes on disk. An existing key keeps its place. A new key goes first (`at: 'first'`), right after
 * another key (`after: 'shown'`), or last.
 */
function setKey(object, key, value, { at, after } = {}) {
  if (Object.prototype.hasOwnProperty.call(object, key)) {
    object[key] = value;
    return;
  }
  const entries = Object.entries(object);
  let index = entries.length;
  if (at === 'first') index = 0;
  if (after !== undefined) {
    const found = entries.findIndex(([name]) => name === after);
    if (found !== -1) index = found + 1;
  }
  // Rebuild in place, so whatever holds a reference to this object still holds the changed one.
  for (const [name] of entries) delete object[name];
  entries.splice(index, 0, [key, value]);
  for (const [name, entryValue] of entries) object[name] = entryValue;
}

function findLine(matrix, id) {
  if (typeof id !== 'string' || id === '') refuse('Say which line the change is for.');
  const line = matrix.lines.find((candidate) => candidate.id === id);
  if (!line) refuse(`There is no line "${id}".`);
  return line;
}

function findRemote(matrix, key) {
  if (typeof key !== 'string' || key === '') refuse('Say which remote the change is for.');
  const remote = matrix.remotes.find((candidate) => candidate.key === key);
  if (!remote) refuse(`There is no remote "${key}".`);
  return remote;
}

function knownRelease(matrix, release) {
  if (typeof release !== 'string' || !matrix.releases.includes(release)) {
    refuse(`There is no release "${release}". Add it first, or choose one of ${matrix.releases.join(', ')}.`);
  }
  return release;
}

/**
 * The cell a change is about, which has to be one the remote can do: a dash says the hardware cannot,
 * so there is nothing to show and nothing to schedule for it, and turning a dash into a box is not a
 * change this page makes.
 */
function findBox(matrix, change) {
  const line = findLine(matrix, change.line);
  // A line of the editing list has the SDK's one box, which the matrix check sets from the code. Asked
  // before the remote, so the person hears why whatever they named as the column.
  if (line.list === SDK_LIST) {
    refuse(change.kind === 'cell-release'
      ? `The box of "${line.line}" counts in its line's release and has none of its own: it is set from the code by the matrix check. Change the line's release instead.`
      : `The box of "${line.line}" is ticked from the code by the matrix check, where the SDK offers the change and a test exercises it, so it is not ticked or unticked by hand.`);
  }
  const remote = findRemote(matrix, change.remote);
  const cell = line.remotes ? line.remotes[remote.key] : undefined;
  if (!isPlainObject(cell)) refuse(`The line "${line.line}" has no entry for the ${remote.name}.`);
  if (cell.can !== true) refuse(`The ${remote.name} cannot do "${line.line}", so there is no box to change.`);
  return { line, remote, cell };
}

/** A note beside a ticked box: free text, one line, short. Empty means no note. */
function cleanNote(value) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') refuse('A note has to be text.');
  const note = value.trim();
  if (/[\u0000-\u001f\u007f]/.test(note)) refuse('A note has to be one line of text.');
  if (note.length > NOTE_LIMIT) refuse(`A note can be at most ${NOTE_LIMIT} characters.`);
  return note;
}

/**
 * The changes this page can make, and no others. Each names the fields it takes; a change that carries
 * any other field is refused rather than having the extra quietly ignored, so a request that tries to
 * set `can`, a sentence, an id or a state alongside an allowed change fails as a whole.
 */
const CHANGES = {
  // Hang a line on a release.
  'line-release': {
    required: ['line', 'release'],
    optional: [],
    apply(matrix, change) {
      const line = findLine(matrix, change.line);
      const release = knownRelease(matrix, change.release);
      setKey(line, 'release', release, { after: 'checkedBy' });
    },
  },

  // Give one remote's box its own release, or clear it (release null) so it follows the line again.
  'cell-release': {
    required: ['line', 'remote', 'release'],
    optional: [],
    apply(matrix, change) {
      const { cell } = findBox(matrix, change);
      if (change.release === null) {
        delete cell.release;
        return;
      }
      const release = knownRelease(matrix, change.release);
      // First, because that is where the existing exceptions in matrix.json carry it.
      setKey(cell, 'release', release, { at: 'first' });
    },
  },

  // Tick or untick "shown working on a remote", with an optional note such as the recording's name.
  'cell-shown': {
    required: ['line', 'remote', 'shown'],
    optional: ['shownBy'],
    apply(matrix, change) {
      const { cell } = findBox(matrix, change);
      if (typeof change.shown !== 'boolean') refuse('Shown has to be true or false.');
      if (!change.shown && Object.prototype.hasOwnProperty.call(change, 'shownBy')) {
        refuse('A note goes with a ticked box only; leave it out when unticking.');
      }
      const note = cleanNote(change.shownBy);
      setKey(cell, 'shown', change.shown, { after: 'can' });
      // The state, which says why a box is open, is left as it is: it is not this page's to change,
      // and a ticked box simply does not show it. Unticking a box therefore brings its reason back.
      if (change.shown && note !== '') {
        setKey(cell, 'shownBy', note, { after: 'shown' });
      } else {
        delete cell.shownBy;
      }
    },
  },

  // Add a release name to the list, in numeric order.
  'add-release': {
    required: ['release'],
    optional: [],
    apply(matrix, change) {
      const release = change.release;
      if (typeof release !== 'string' || !RELEASE_FORM.test(release)) {
        refuse(`A release is written as digits, a dot and digits, such as 0.3; "${release}" is not.`);
      }
      if (matrix.releases.includes(release)) refuse(`Release ${release} is already there.`);
      const index = matrix.releases.findIndex((existing) => compareReleases(existing, release) > 0);
      if (index === -1) matrix.releases.push(release);
      else matrix.releases.splice(index, 0, release);
    },
  },
};

/** The kinds of change there are, for the page and for messages. */
export const CHANGE_KINDS = Object.keys(CHANGES);

/**
 * Apply one change and return a new matrix; the one passed in is never modified. Throws ChangeRefused
 * with a plain sentence for anything not allowed. Everything the change does not name stays exactly as
 * it was, key order included, so the file on disk differs only where the change says.
 */
export function applyChange(matrix, change) {
  if (!isPlainObject(change)) refuse('A change has to be one object.');
  if (!isPlainObject(matrix) || !Array.isArray(matrix.lines) || !Array.isArray(matrix.releases)
    || !Array.isArray(matrix.remotes)) {
    refuse('The matrix file does not have releases, remotes and lines.');
  }

  const spec = Object.prototype.hasOwnProperty.call(CHANGES, change.kind) ? CHANGES[change.kind] : undefined;
  if (!spec) {
    refuse(`"${change.kind}" is not a change this page can make. It can make: ${CHANGE_KINDS.join(', ')}.`);
  }

  const allowed = new Set(['kind', ...spec.required, ...spec.optional]);
  for (const field of Object.keys(change)) {
    if (!allowed.has(field)) refuse(`A ${change.kind} change cannot set "${field}".`);
  }
  for (const field of spec.required) {
    if (!Object.prototype.hasOwnProperty.call(change, field)) refuse(`A ${change.kind} change needs "${field}".`);
  }

  // structuredClone exists in Node and in every current browser, and it copies the key order too.
  const next = structuredClone(matrix);
  spec.apply(next, change);
  return next;
}
