// The release matrix page: statistics at the top, filters, the three lists, and (only when served by
// serve.mjs) the controls that change matrix.json. Two lists have a column per remote; the third, what
// the SDK offers for editing a configuration, has one column, "SDK", whose boxes the code ticks.
//
// Everything is drawn from one matrix object with `render()`, and every change the person makes is
// sent to the server, which answers the new matrix; the page then draws again from that answer. So
// the page never holds a version of the data the file does not, and the statistics follow at once.
//
// The DOM is built with createElement and textContent only, never innerHTML, so a note someone typed
// beside a ticked box is shown as text and can never become markup.
//
// build.mjs inlines this file into index.html and removes the import below (the library is inlined
// just before it), so keep it a single import from './lib.mjs'.

import {
  LISTS,
  LIST_NAMES,
  SDK_LIST,
  SDK_NAME,
  STATES,
  STATE_LABELS,
  cellRelease,
  isBox,
  lineRelease,
  shortName,
  statistics,
} from './lib.mjs';

/** What the page knows. `filters` is also kept in the address's #fragment, so a reload keeps it. */
const state = {
  matrix: null,
  editable: false,
  // `remotes` is the remotes picked, any number of them; `remotesOn` switches that pick off without forgetting it.
  filters: { remotes: [], remotesOn: true, release: 'all', list: 'all', open: false, state: 'all' },
  expanded: new Set(),
  filterSignature: '',
};

const $ = (id) => document.getElementById(id);

/** A small helper for building elements: el('td', { className: 'x', title: 'y' }, child, 'text'). */
function el(tag, properties = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(properties)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'className') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key in node && typeof value !== 'string') node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

function remoteByKey(key) {
  return state.matrix.remotes.find((remote) => remote.key === key);
}

/** Whether the remote filter narrows the columns: some remotes picked, and the pick switched on. */
function remoteFilterActive() {
  return state.filters.remotesOn && state.filters.remotes.length > 0;
}

/** The remote columns on show: all of them, or the ones the remote filter picked, in the matrix's order. */
function visibleRemotes() {
  const all = state.matrix.remotes.map((remote) => remote.key);
  return remoteFilterActive() ? all.filter((key) => state.filters.remotes.includes(key)) : all;
}

/** The key of the SDK's one column, which no remote has. */
const SDK_COLUMN = 'sdk';

/** The columns a list shows: the SDK's one for the editing list, the remotes on show for the others. */
function columnsOf(list, remotes) {
  return list === SDK_LIST ? [SDK_COLUMN] : remotes;
}

/** A line's cell in one column: the SDK's box, or a remote's. */
function cellOf(line, key) {
  if (key === SDK_COLUMN) return line.sdk;
  return line.remotes ? line.remotes[key] : undefined;
}

// ---------------------------------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------------------------------

/**
 * Find the data. The read only index.html carries it inline in a JSON script element; the served page
 * fetches it, and only the server's answer carries the header that switches editing on. A copy of the
 * page served by anything else therefore shows the matrix and offers nothing it could not save.
 */
async function load() {
  const inline = document.getElementById('matrix-data');
  if (inline) {
    state.matrix = JSON.parse(inline.textContent);
    state.editable = false;
  } else {
    const response = await fetch('matrix.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`The matrix could not be loaded (the server answered ${response.status}).`);
    state.editable = response.headers.get('X-Matrix-Editable') === 'yes';
    state.matrix = await response.json();
  }
  readFiltersFromAddress();
  $('mode').textContent = state.editable
    ? 'Changes you make here are saved to matrix.json straight away.'
    : 'Read only. Run "make matrix" to change the matrix.';
  $('add-release').hidden = !state.editable;
  render();
}

// ---------------------------------------------------------------------------------------------------
// Filters
// ---------------------------------------------------------------------------------------------------

function readFiltersFromAddress() {
  const parameters = new URLSearchParams(location.hash.slice(1));
  const f = state.filters;
  const remotes = state.matrix.remotes.map((remote) => remote.key);
  // The picked remotes as a list, and whether the pick is switched off, so a reload keeps both.
  f.remotes = (parameters.get('remote') || '').split(',').filter((key) => remotes.includes(key));
  f.remotesOn = parameters.get('remotes') !== 'off';
  const release = parameters.get('release');
  if (release && state.matrix.releases.includes(release)) f.release = release;
  const list = parameters.get('list');
  if (list && LISTS.includes(list)) f.list = list;
  f.open = parameters.get('open') === '1';
  const stateFilter = parameters.get('state');
  if (stateFilter && STATES.includes(stateFilter)) f.state = stateFilter;
}

function writeFiltersToAddress() {
  const f = state.filters;
  const parameters = new URLSearchParams();
  if (f.remotes.length > 0) parameters.set('remote', f.remotes.join(','));
  if (f.remotes.length > 0 && !f.remotesOn) parameters.set('remotes', 'off');
  if (f.release !== 'all') parameters.set('release', f.release);
  if (f.list !== 'all') parameters.set('list', f.list);
  if (f.open) parameters.set('open', '1');
  if (f.state !== 'all') parameters.set('state', f.state);
  const hash = parameters.toString();
  history.replaceState(null, '', hash ? `#${hash}` : location.pathname + location.search);
}

function setFilters(changes) {
  Object.assign(state.filters, changes);
  // Choosing why a box is open only makes sense for open boxes, and showing all boxes again clears it.
  if (changes.state !== undefined && changes.state !== 'all') state.filters.open = true;
  if (changes.open === false) state.filters.state = 'all';
  writeFiltersToAddress();
  render();
}

/** Whether any filter narrows the cells, as opposed to only the lists or the columns. */
function cellFilterActive() {
  const f = state.filters;
  return f.release !== 'all' || f.open || f.state !== 'all';
}

/** Whether one cell is what the filters ask for. A dash never is. */
function cellMatches(line, cell) {
  const f = state.filters;
  if (!isBox(cell)) return false;
  if (f.release !== 'all' && cellRelease(line, cell) !== f.release) return false;
  if ((f.open || f.state !== 'all') && cell.shown === true) return false;
  if (f.state !== 'all' && cell.state !== f.state) return false;
  return true;
}

function lineVisible(line, remotes) {
  const f = state.filters;
  if (f.list !== 'all' && line.list !== f.list) return false;
  if (!cellFilterActive()) return true;
  if (columnsOf(line.list, remotes).some((key) => cellMatches(line, cellOf(line, key)))) return true;
  // A release filter on its own also keeps every line hung on that release, so a line whose boxes
  // are all dashes on the chosen remote still shows where it belongs.
  return f.release !== 'all' && !f.open && f.state === 'all' && lineRelease(line) === f.release;
}

/** One row of filter buttons; a pressed button is marked by aria-pressed, which the style shows. */
function filterGroup(name, key, options) {
  const group = el('div', { className: 'group', role: 'group', 'aria-label': name });
  group.append(el('span', { className: 'group-name', text: name }));
  for (const option of options) {
    group.append(el('button', {
      type: 'button',
      text: option.label,
      title: option.title,
      'data-key': key,
      'data-value': String(option.value),
      onclick: () => setFilters({ [key]: option.value }),
    }));
  }
  return group;
}

/**
 * The remote filter: a button per remote that picks it or drops it, any number at once, and All, which switches the
 * pick off and on again without forgetting it, so a set of remotes can be put aside and brought back in one click.
 */
function remoteGroup(remotes) {

  const group = el('div', { className: 'group', role: 'group', 'aria-label': 'Remote' });
  const f = state.filters;

  group.append(el('span', { className: 'group-name', text: 'Remote' }));
  group.append(el('button', {
    type: 'button',
    text: 'All',
    title: 'Show every remote; the remotes picked stay marked and come back with a second click',
    'data-remotes-all': '',
    onclick: () => setFilters({ remotesOn: f.remotes.length > 0 && !f.remotesOn }),
  }));

  for (const remote of remotes) {
    group.append(el('button', {
      type: 'button',
      text: shortName(remote.name),
      title: remote.name,
      'data-remote': remote.key,
      onclick: () => {

        const picked = f.remotes.includes(remote.key)
          ? f.remotes.filter((key) => key !== remote.key)
          : [...f.remotes, remote.key];

        setFilters({ remotes: picked, remotesOn: true });

      },
    }));
  }

  return group;

}

/** The short name of each list on its filter button. */
const LIST_LABELS = {
  setup: 'Configuration',
  around: 'Around it',
  editing: 'Editing',
};

/**
 * The filter bar is built once and only rebuilt when its options change (a release was added), so
 * a click does not destroy the button that has the keyboard focus.
 */
function renderFilters() {
  const m = state.matrix;
  const signature = JSON.stringify([m.releases, m.remotes]);
  if (signature !== state.filterSignature) {
    state.filterSignature = signature;
    const filters = $('filters');
    filters.replaceChildren(
      remoteGroup(m.remotes),
      filterGroup('Release', 'release', [
        { label: 'All', value: 'all' },
        ...m.releases.map((release) => ({ label: release, value: release })),
      ]),
      filterGroup('List', 'list', [
        { label: 'All', value: 'all' },
        ...LISTS.map((list) => ({ label: LIST_LABELS[list] || list, value: list, title: LIST_NAMES[list] })),
      ]),
      filterGroup('Boxes', 'open', [
        { label: 'All', value: false },
        { label: 'Only open', value: true, title: 'Only boxes not yet shown on a remote' },
      ]),
      filterGroup('Why open', 'state', [
        { label: 'Any', value: 'all' },
        ...STATES.map((name) => ({
          label: `${STATE_LABELS[name].mark} ${name}`,
          value: name,
          title: STATE_LABELS[name].words,
        })),
      ]),
      el('button', {
        type: 'button',
        className: 'clear',
        text: 'Clear filters',
        onclick: () => setFilters({
          remotes: [],
          remotesOn: true,
          release: 'all',
          list: 'all',
          open: false,
          state: 'all',
        }),
      }),
    );
  }
  for (const button of $('filters').querySelectorAll('button[data-key]')) {
    const current = String(state.filters[button.dataset.key]);
    button.setAttribute('aria-pressed', String(current === button.dataset.value));
  }
  // A picked remote stays marked while the pick is switched off, dimmed to say it is ignored.
  for (const button of $('filters').querySelectorAll('button[data-remote]')) {
    button.setAttribute('aria-pressed', String(state.filters.remotes.includes(button.dataset.remote)));
    button.classList.toggle('ignored', !state.filters.remotesOn);
  }
  $('filters').querySelector('button[data-remotes-all]')
    ?.setAttribute('aria-pressed', String(!remoteFilterActive()));
}

// ---------------------------------------------------------------------------------------------------
// Statistics
// ---------------------------------------------------------------------------------------------------

/**
 * The table at the top: a row per remote, a column per release, "34 of 36" with the percentage and a
 * clear "Ready" when every box is ticked. It counts the list the list filter picked, or both. A
 * figure is a button: it filters the lists down to that remote's open boxes in that release, which is
 * the question "what still needs a run on the Harmony 650 for 0.1" in one click.
 */
function renderStatistics() {
  const m = state.matrix;
  const all = statistics(m);
  const scope = state.filters.list === 'all' ? 'together' : state.filters.list;
  const counted = all[scope] || all.together;

  const rule = 'A remote, or the SDK, is ready for a release when every box it has in that release is ticked.';
  $('statistics-scope').textContent = scope === 'together'
    ? `Counting every list. ${rule}`
    : `Counting only "${LIST_NAMES[scope]}". ${rule}`;

  const head = el('tr', {}, el('th', { scope: 'col', text: 'Remote' }));
  for (const release of counted.releases) head.append(el('th', { scope: 'col', text: `Release ${release}` }));

  const body = el('tbody');
  for (const remote of m.remotes) {
    const row = el('tr', { className: remoteFilterActive() && state.filters.remotes.includes(remote.key) ? 'selected' : undefined });
    row.append(el('th', { scope: 'row', text: remote.name }));
    for (const release of counted.releases) {
      row.append(el('td', {}, statisticFigure(counted.remotes[remote.key][release], remote, release)));
    }
    body.append(row);
  }

  // The SDK's row: what it offers for editing a configuration, counted like a remote.
  const sdkRow = el('tr', { className: 'sdk' }, el('th', { scope: 'row', text: SDK_NAME, title: LIST_NAMES[SDK_LIST] }));
  for (const release of counted.releases) {
    sdkRow.append(el('td', {}, statisticFigure(counted.sdk[release], null, release)));
  }
  body.append(sdkRow);

  const whole = el('tr', { className: 'whole' }, el('th', { scope: 'row', text: 'Release as a whole' }));
  for (const release of counted.releases) {
    const figure = counted.perRelease[release];
    const sdk = counted.sdk[release];
    const sdkHolds = sdk.boxes > 0 && !sdk.ready;
    let text;
    if (figure.boxes === 0 && sdk.boxes === 0) text = 'Nothing in it yet';
    else if (figure.ready) text = '✓ Ready';
    else if (figure.remotesWithBoxes === 0) text = `Not ready: the ${SDK_NAME} is not ready`;
    else text = `Not ready: ${figure.remotesReady} of ${figure.remotesWithBoxes} remotes ready${sdkHolds ? `, the ${SDK_NAME} not ready` : ''}`;
    whole.append(el('td', {
      className: figure.ready ? 'ready-mark' : undefined,
      title: figure.boxes ? `${figure.ticked} of ${figure.boxes} boxes ticked over all remotes` : undefined,
      text,
    }));
  }
  body.append(whole);

  $('statistics-body').replaceChildren(el('table', { className: 'stats' }, el('thead', {}, head), body));
}

/**
 * The thin bar under a figure. Its width is set through the style object rather than a style
 * attribute, because the page's content security policy allows no inline style and a style
 * attribute is inline style; setting a property from a script the policy allows is not.
 */
function meterFill(value) {
  const fill = el('span');
  fill.style.width = `${value}%`;
  return fill;
}

/** One figure of the table; `remote` null is the SDK's, which opens the editing list rather than a remote. */
function statisticFigure(figure, remote, release) {
  if (figure.boxes === 0) return el('span', { className: 'none', text: 'nothing in it' });
  const content = [
    el('span', { className: 'numbers' }, `${figure.ticked} of ${figure.boxes}`),
    el('span', { className: 'pct' }, figure.ready ? '' : `${figure.percent}%`,
      figure.ready ? el('span', { className: 'ready-mark', text: '✓ Ready' }) : null),
    el('span', { className: 'meter', 'aria-hidden': 'true' }, meterFill(figure.percent)),
  ];
  const title = remote === null
    ? `Show what the ${SDK_NAME} still lacks for release ${release}`
    : `Show what is still open on the ${remote.name} for release ${release}`;
  const filters = remote === null
    ? { remotes: [], remotesOn: true, list: SDK_LIST, release, open: true, state: 'all' }
    : { remotes: [remote.key], remotesOn: true, release, open: true, state: 'all' };
  return el('button', {
    type: 'button',
    className: `stat${figure.ready ? ' ready' : ''}`,
    title,
    onclick: () => {
      setFilters(filters);
      $('bar').scrollIntoView({ block: 'start' });
    },
  }, ...content);
}

// ---------------------------------------------------------------------------------------------------
// The three lists
// ---------------------------------------------------------------------------------------------------

/** What the SDK's box says in words. Its state means what the code found, not what a remote showed. */
function describeSdkCell(cell) {
  if (!isBox(cell)) return `The ${SDK_NAME} has no box for this`;
  if (cell.shown === true) return `The ${SDK_NAME} offers this change, and a test exercises it`;
  if (cell.state === 'built') return `Open in the ${SDK_NAME}: the change is offered, but no test exercises it yet`;
  if (cell.state === 'not built') return `Open in the ${SDK_NAME}: the change is not offered yet`;
  return `Open in the ${SDK_NAME}`;
}

/** What a cell says in words, for the tooltip and for a screen reader. */
function describeCell(line, remote, cell) {
  if (!isBox(cell)) return `The ${remote.name} cannot do this`;
  let text;
  if (cell.shown === true) {
    text = `Shown working on the ${remote.name}`;
    if (cell.shownBy) text += ` (${cell.shownBy})`;
  } else {
    const why = cell.state && STATE_LABELS[cell.state] ? STATE_LABELS[cell.state].words : 'not shown yet';
    text = `Open on the ${remote.name}: ${why}`;
  }
  if (typeof cell.release === 'string') {
    text += `. Counts in release ${cell.release}, not the line's ${lineRelease(line)}`;
  }
  return text;
}

/** The marks inside a cell: a ticked box, an open box with the letter of its state, or a hyphen. */
function cellMarks(cell) {
  if (!isBox(cell)) return [el('span', { className: 'dash', 'aria-hidden': 'true', text: '-' })];
  const marks = [];
  if (cell.shown === true) {
    marks.push(el('span', { className: 'box ticked', 'aria-hidden': 'true', text: '✓' }));
  } else {
    marks.push(el('span', { className: 'box open', 'aria-hidden': 'true' }));
    if (cell.state && STATE_LABELS[cell.state]) {
      const slug = cell.state.replace(/\s+/g, '-');
      marks.push(el('span', { className: `mark state-${slug}`, 'aria-hidden': 'true', text: STATE_LABELS[cell.state].mark }));
    }
  }
  if (typeof cell.release === 'string') {
    marks.push(el('span', { className: 'own-release', 'aria-hidden': 'true', text: cell.release }));
  }
  return marks;
}

function renderCell(line, key) {
  const cell = cellOf(line, key);
  const dim = cellFilterActive() && !cellMatches(line, cell);
  const description = key === SDK_COLUMN ? describeSdkCell(cell) : describeCell(line, remoteByKey(key), cell);
  const td = el('td', { className: `cell${dim ? ' dim' : ''}`, title: description });
  // The SDK's box is set from the code by the matrix check, so it is never a control.
  if (state.editable && isBox(cell) && key !== SDK_COLUMN) {
    td.append(el('button', {
      type: 'button',
      className: 'cell-edit',
      'aria-label': `${description}. Change`,
      onclick: () => openCellDialog(line.id, key),
    }, ...cellMarks(cell)));
  } else {
    td.append(...cellMarks(cell));
    td.setAttribute('aria-label', description);
  }
  return td;
}

function renderReleaseCell(line) {
  const release = lineRelease(line);
  if (!state.editable) return el('td', { className: 'release', text: release });
  const select = el('select', {
    'aria-label': `Release of "${line.line}"`,
    onchange: (event) => send({ kind: 'line-release', line: line.id, release: event.target.value }),
  });
  for (const name of state.matrix.releases) {
    select.append(el('option', { value: name, text: name, selected: name === release }));
  }
  return el('td', { className: 'release' }, select);
}

/** The hidden row under a line: what it means, how to check it, then smaller, the technical notes. */
function renderDetails(line, columns) {
  const body = el('div', { className: 'details-body' });
  // What the line means, in plain words, comes first: the sentence of a line is short, and this says what is meant.
  if (line.explain) body.append(el('p', { className: 'explain', text: line.explain }));
  // An explanation whose writer was not sure what the line means says so, since such a line probably needs rewording.
  if (line.explainUnsure) body.append(el('p', { className: 'unsure', text: 'Not sure this is what the line means. Worth a look.' }));
  // On the editing list the check is what an application asks for and gets back, which the code answers.
  const checkLabel = line.list === SDK_LIST ? 'What an application asks for and gets: ' : 'How to check: ';
  if (line.checkedBy) body.append(el('p', {}, el('span', { className: 'label', text: checkLabel }), line.checkedBy));

  const notesByRemote = [];
  for (const remote of state.matrix.remotes) {
    const cell = line.remotes ? line.remotes[remote.key] : undefined;
    if (cell && cell.shown === true && cell.shownBy) notesByRemote.push(`${shortName(remote.name)}: ${cell.shownBy}`);
  }
  if (notesByRemote.length) {
    body.append(el('p', {}, el('span', { className: 'label', text: 'Shown by: ' }), notesByRemote.join('; ')));
  }

  // What a search of the run records found for a box that is still open, so "did we not do this already" is answered
  // on the line: something close that was seen and what differs, or that nothing was found and where it was looked.
  for (const remote of state.matrix.remotes) {
    const cell = line.remotes ? line.remotes[remote.key] : undefined;
    const name = shortName(remote.name);

    // A tick the record search could not find a record for says so; it stays ticked until a person judges it.
    if (cell && cell.shown === true && cell.doubt) {
      body.append(el('p', { className: 'evidence unsure' },
        el('span', { className: 'label', text: `${name}, this tick is in doubt: ` }), cell.doubt));
    }

    const found = cell && cell.shown !== true ? cell.evidence : undefined;
    if (!found) continue;

    if (found.answer === 'another form') {
      body.append(el('p', { className: 'evidence' },
        el('span', { className: 'label', text: `${name}, something close was seen: ` }),
        [found.what, found.differs ? `What differs: ${found.differs}` : '', found.record ? `(${found.record})` : '']
          .filter(Boolean)
          .join(' ')));
    } else {
      body.append(el('p', { className: 'evidence' },
        el('span', { className: 'label', text: `${name}, no record of it found. ` }),
        found.searched ? `Looked for: ${found.searched}` : ''));
    }
  }
  if (line.notes) body.append(el('p', { className: 'technical', text: line.notes }));
  if (Array.isArray(line.old) && line.old.length) {
    body.append(el('p', { className: 'technical', text: `Earlier requirements: ${line.old.join(', ')}` }));
  }
  return el('tr', {
    className: 'details',
    id: `details-${line.id}`,
    hidden: !state.expanded.has(line.id),
  }, el('td', { colspan: String(columns) }, body));
}

function renderLine(line, remotes) {
  const expanded = state.expanded.has(line.id);
  const toggle = el('button', {
    type: 'button',
    className: 'toggle',
    'aria-expanded': String(expanded),
    'aria-controls': `details-${line.id}`,
  }, el('span', { className: 'ref', text: line.ref ?? '' }), line.line);
  const details = renderDetails(line, remotes.length + 2);
  // Opening the details changes only this row, so the rest of the page keeps its place and focus.
  toggle.addEventListener('click', () => {
    const open = !state.expanded.has(line.id);
    if (open) state.expanded.add(line.id);
    else state.expanded.delete(line.id);
    toggle.setAttribute('aria-expanded', String(open));
    details.hidden = !open;
  });
  const row = el('tr', { className: 'line' }, el('th', { scope: 'row', className: 'line-cell' }, toggle), renderReleaseCell(line));
  for (const key of remotes) row.append(renderCell(line, key));
  return [row, details];
}

/** What the editing list's one column means, said under its title. */
const SDK_HINT = 'One column, for the SDK as a whole. A ticked box means the SDK offers an application this change and a test '
  + 'exercises it; B means it is offered but no test exercises it yet; N means it is not offered yet. The matrix check sets '
  + 'these boxes from the code, so they are not ticked by hand.';

/**
 * One list as a table, its rows grouped by the line's release and, inside it, by subject, both in the
 * order they first appear. Returns the table and the counts the filter line reports.
 */
function renderList(list, visible) {
  const m = state.matrix;
  const remotes = columnsOf(list, visible);
  const lines = m.lines.filter((line) => line.list === list && lineVisible(line, visible));

  let openBoxes = 0;
  for (const line of lines) {
    for (const key of remotes) {
      const cell = cellOf(line, key);
      if (isBox(cell) && cell.shown !== true && (!cellFilterActive() || cellMatches(line, cell))) openBoxes += 1;
    }
  }

  const section = el('section', { className: 'list' }, el('h2', { text: LIST_NAMES[list] || list }));
  if (list === SDK_LIST) section.append(el('p', { className: 'hint', text: SDK_HINT }));
  if (lines.length === 0) {
    section.append(el('p', { className: 'empty', text: 'Nothing left in this list with these filters.' }));
    return { section, lines: 0, openBoxes };
  }

  const head = el('tr', {},
    el('th', { scope: 'col', className: 'line-head', text: 'Line (click for how to check it)' }),
    el('th', { scope: 'col', text: 'Release' }));
  for (const key of remotes) {
    if (key === SDK_COLUMN) {
      head.append(el('th', { scope: 'col', title: LIST_NAMES[SDK_LIST], text: SDK_NAME }));
      continue;
    }
    const remote = remoteByKey(key);
    head.append(el('th', { scope: 'col', title: remote.name, text: shortName(remote.name) }));
  }

  const releaseOrder = [...m.releases];
  for (const line of lines) if (!releaseOrder.includes(lineRelease(line))) releaseOrder.push(lineRelease(line));

  const body = el('tbody');
  const columns = remotes.length + 2;
  for (const release of releaseOrder) {
    const inRelease = lines.filter((line) => lineRelease(line) === release);
    if (inRelease.length === 0) continue;
    body.append(el('tr', { className: 'group-release' },
      el('th', { colspan: String(columns), scope: 'colgroup' }, el('span', { text: `Release ${release}` }))));
    const subjects = [];
    for (const line of inRelease) if (!subjects.includes(line.subject)) subjects.push(line.subject);
    for (const subject of subjects) {
      body.append(el('tr', { className: 'group-subject' },
        el('th', { colspan: String(columns), scope: 'colgroup' }, el('span', { text: subject }))));
      for (const line of inRelease.filter((candidate) => candidate.subject === subject)) {
        body.append(...renderLine(line, remotes));
      }
    }
  }

  section.append(el('table', { className: 'matrix' }, el('thead', {}, head), body));
  return { section, lines: lines.length, openBoxes };
}

function renderLists() {
  const remotes = visibleRemotes();
  // The editing list has no remote column, so a remote filter hides it.
  const remoteChosen = remoteFilterActive();
  const lists = (state.filters.list === 'all' ? LISTS : [state.filters.list])
    .filter((list) => !(remoteChosen && list === SDK_LIST));
  const sections = [];
  if (lists.length === 0) {
    sections.push(el('p', {
      className: 'empty',
      text: `"${LIST_NAMES[SDK_LIST]}" has no remote columns, only the ${SDK_NAME}'s. Choose all remotes to see it.`,
    }));
  }
  let lines = 0;
  let openBoxes = 0;
  for (const list of lists) {
    const result = renderList(list, remotes);
    sections.push(result.section);
    lines += result.lines;
    openBoxes += result.openBoxes;
  }
  $('lists').replaceChildren(...sections);

  const total = state.matrix.lines.length;
  const boxes = openBoxes === 1 ? '1 open box' : `${openBoxes} open boxes`;
  $('count').textContent = lines === total
    ? `Showing all ${total} lines, with ${boxes}.`
    : `Showing ${lines} of ${total} lines, with ${boxes} among them.`;
}

function render() {
  renderFilters();
  renderStatistics();
  renderLists();
}

// ---------------------------------------------------------------------------------------------------
// Changing the matrix
// ---------------------------------------------------------------------------------------------------

function showMessage(text, isError) {
  const message = $('message');
  message.textContent = text;
  message.className = `message${isError ? ' error' : ''}`;
  message.hidden = !text;
}

/**
 * Send one change and draw again from the server's answer. A refusal comes back as a plain sentence,
 * which is shown as it is; the page then redraws from the matrix it had, so a select that was moved
 * goes back to what the file still says.
 */
async function send(change) {
  try {
    const response = await fetch('change', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(change),
    });
    const text = await response.text();
    let answer = null;
    try {
      answer = JSON.parse(text);
    } catch {
      answer = null;
    }
    if (!response.ok) throw new Error(answer && answer.error ? answer.error : `The server answered ${response.status}.`);
    state.matrix = answer;
    showMessage('Saved.', false);
    render();
    return true;
  } catch (error) {
    showMessage(error.message, true);
    render();
    return false;
  }
}

let dialogTarget = null;

function openCellDialog(lineId, remoteKey) {
  const line = state.matrix.lines.find((candidate) => candidate.id === lineId);
  const remote = remoteByKey(remoteKey);
  const cell = line.remotes[remoteKey];
  dialogTarget = { lineId, remoteKey };

  $('cell-dialog-title').textContent = remote.name;
  $('cell-dialog-line').textContent = line.line;
  $('cell-dialog-check').textContent = line.checkedBy ? `How to check: ${line.checkedBy}` : '';
  $('cell-shown').checked = cell.shown === true;
  $('cell-note').value = cell.shownBy || '';
  $('cell-note').disabled = cell.shown !== true;

  const select = $('cell-release');
  select.replaceChildren(el('option', { value: '', text: `Same as the line (${lineRelease(line)})` }));
  for (const name of state.matrix.releases) select.append(el('option', { value: name, text: name }));
  select.value = typeof cell.release === 'string' ? cell.release : '';

  $('cell-error').hidden = true;
  $('cell-dialog').showModal();
}

/**
 * Save the dialog as at most two changes, one for the box and its note and one for the release, and
 * only those that differ from the file, so an unchanged field is never written.
 */
async function saveCellDialog() {
  const { lineId, remoteKey } = dialogTarget;
  const line = state.matrix.lines.find((candidate) => candidate.id === lineId);
  const cell = line.remotes[remoteKey];

  const shown = $('cell-shown').checked;
  const note = $('cell-note').value.trim();
  const release = $('cell-release').value || null;

  const changes = [];
  if (shown !== (cell.shown === true) || (shown && note !== (cell.shownBy || ''))) {
    const change = { kind: 'cell-shown', line: lineId, remote: remoteKey, shown };
    if (shown && note) change.shownBy = note;
    changes.push(change);
  }
  const currentRelease = typeof cell.release === 'string' ? cell.release : null;
  if (release !== currentRelease) changes.push({ kind: 'cell-release', line: lineId, remote: remoteKey, release });

  for (const change of changes) {
    const saved = await send(change);
    if (!saved) {
      $('cell-error').textContent = $('message').textContent;
      $('cell-error').hidden = false;
      return;
    }
  }
  $('cell-dialog').close();
}

function wireControls() {
  $('cell-form').addEventListener('submit', (event) => {
    event.preventDefault();
    saveCellDialog();
  });
  $('cell-cancel').addEventListener('click', () => $('cell-dialog').close());
  $('cell-shown').addEventListener('change', (event) => {
    $('cell-note').disabled = !event.target.checked;
  });

  $('add-release').addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = $('add-release-name');
    const release = input.value.trim();
    if (!release) return;
    if (await send({ kind: 'add-release', release })) input.value = '';
  });

  // The table headers sit just under the sticky filter bar, whose height changes as it wraps.
  const bar = $('bar');
  const measure = () => document.documentElement.style.setProperty('--bar-h', `${bar.offsetHeight}px`);
  new ResizeObserver(measure).observe(bar);
  measure();
}

wireControls();
load().catch((error) => {
  $('lists').replaceChildren(el('p', { className: 'empty', text: error.message }));
});
