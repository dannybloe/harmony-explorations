// The release matrix's rules: what the statistics count, which changes are allowed, and that a change
// touches nothing it does not name.
//
//   node --test matrix/test/lib.test.mjs
//
// The matrix here is made by hand and small enough to count on paper, and the expected numbers are
// written out from that count rather than computed, so a mistake in the counting code cannot hide in
// a test that repeats it.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { applyChange, ChangeRefused, serialise, statistics } from '../lib.mjs';

/**
 * Three remotes, a, b and c, and three releases, 0.3 with nothing in it. Every kind of cell occurs:
 * ticked, open with each of the four states, open with no state, a dash, a ticked box with its own
 * release, and a line that is dashes only.
 *
 *   line  list    release  a                    b                          c
 *   L1    setup   0.1      ticked               open, built                -
 *   L2    setup   0.1      open, decision       ticked, own release 0.2    ticked
 *   L3    around  0.2      ticked               open, not settled          -
 *   L4    around  0.1      -                    -                          -
 *   L5    setup   0.1      open, not built      -                          open, no state
 */
function sample() {
  return {
    releases: ['0.1', '0.2', '0.3'],
    remotes: [
      { key: 'a', name: 'Harmony A' },
      { key: 'b', name: 'Harmony B' },
      { key: 'c', name: 'Harmony C' },
    ],
    lines: [
      {
        id: 'l1', list: 'setup', subject: 'Devices', line: 'Line one', checkedBy: 'Press one', release: '0.1',
        remotes: {
          a: { can: true, shown: true },
          b: { can: true, shown: false, state: 'built' },
          c: { can: false },
        },
        old: ['R1'],
        notes: 'Technical one, with a non ASCII letter: é.',
      },
      {
        id: 'l2', list: 'setup', subject: 'Devices', line: 'Line two', checkedBy: 'Press two', release: '0.1',
        remotes: {
          a: { can: true, shown: false, state: 'decision' },
          b: { release: '0.2', can: true, shown: true },
          c: { can: true, shown: true },
        },
      },
      {
        id: 'l3', list: 'around', subject: 'Around the setup', line: 'Line three', checkedBy: 'Press three', release: '0.2',
        remotes: {
          a: { can: true, shown: true },
          b: { can: true, shown: false, state: 'not settled' },
          c: { can: false },
        },
      },
      {
        id: 'l4', list: 'around', subject: 'Around the setup', line: 'Line four', checkedBy: 'Press four', release: '0.1',
        remotes: { a: { can: false }, b: { can: false }, c: { can: false } },
      },
      {
        id: 'l5', list: 'setup', subject: 'Power', line: 'Line five', checkedBy: 'Press five', release: '0.1',
        remotes: {
          a: { can: true, shown: false, state: 'not built' },
          b: { can: false },
          c: { can: true, shown: false },
        },
      },
    ],
  };
}

function figure(ticked, boxes, percent, ready) {
  return { ticked, boxes, percent, ready };
}

// ---------------------------------------------------------------------------------------------------
// Statistics, counted by hand from the table above
// ---------------------------------------------------------------------------------------------------

test('statistics per remote and release, both lists together', () => {
  const s = statistics(sample()).together;
  assert.deepEqual(s.releases, ['0.1', '0.2', '0.3']);

  // 0.1: a has L1 ticked, L2 open, L5 open. b has L1 open (its L2 counts in 0.2). c has L2 ticked and
  // L5 open; its L1 and L4 are dashes.
  assert.deepEqual(s.remotes.a['0.1'], figure(1, 3, 33, false));
  assert.deepEqual(s.remotes.b['0.1'], figure(0, 1, 0, false));
  assert.deepEqual(s.remotes.c['0.1'], figure(1, 2, 50, false));

  // 0.2: a has L3 ticked. b has L2 ticked through its own release and L3 open. c has nothing.
  assert.deepEqual(s.remotes.a['0.2'], figure(1, 1, 100, true));
  assert.deepEqual(s.remotes.b['0.2'], figure(1, 2, 50, false));
  assert.deepEqual(s.remotes.c['0.2'], figure(0, 0, null, false), 'no box is not ready');

  // 0.3 has nothing for anyone.
  for (const key of ['a', 'b', 'c']) assert.deepEqual(s.remotes[key]['0.3'], figure(0, 0, null, false));

  assert.deepEqual(s.perRelease['0.1'], { ticked: 2, boxes: 6, percent: 33, remotesWithBoxes: 3, remotesReady: 0, ready: false });
  assert.deepEqual(s.perRelease['0.2'], { ticked: 2, boxes: 3, percent: 66, remotesWithBoxes: 2, remotesReady: 1, ready: false });
  assert.deepEqual(s.perRelease['0.3'], { ticked: 0, boxes: 0, percent: null, remotesWithBoxes: 0, remotesReady: 0, ready: false },
    'a release with no box in it is not ready');
});

test('statistics per list', () => {
  const s = statistics(sample());

  // Setup is L1, L2 and L5.
  assert.deepEqual(s.setup.remotes.a['0.1'], figure(1, 3, 33, false));
  assert.deepEqual(s.setup.remotes.b['0.1'], figure(0, 1, 0, false));
  assert.deepEqual(s.setup.remotes.c['0.1'], figure(1, 2, 50, false));
  assert.deepEqual(s.setup.remotes.a['0.2'], figure(0, 0, null, false));
  assert.deepEqual(s.setup.remotes.b['0.2'], figure(1, 1, 100, true));
  assert.deepEqual(s.setup.remotes.c['0.2'], figure(0, 0, null, false));
  // Only b has a box in setup 0.2, and it is ticked, so the release is ready for this list.
  assert.equal(s.setup.perRelease['0.2'].ready, true);
  assert.equal(s.setup.perRelease['0.2'].remotesWithBoxes, 1);
  assert.equal(s.setup.perRelease['0.1'].ready, false);

  // Around is L3 and L4; L4 is dashes only, so around 0.1 has no box at all.
  for (const key of ['a', 'b', 'c']) assert.deepEqual(s.around.remotes[key]['0.1'], figure(0, 0, null, false));
  assert.equal(s.around.perRelease['0.1'].ready, false);
  assert.deepEqual(s.around.remotes.a['0.2'], figure(1, 1, 100, true));
  assert.deepEqual(s.around.remotes.b['0.2'], figure(0, 1, 0, false));
  assert.equal(s.around.perRelease['0.2'].ready, false);
});

test('a release is ready once every remote with boxes in it has all of them ticked', () => {
  // Control for the ready flag: tick the two open boxes of 0.2 and it turns, with c still having none.
  let m = sample();
  m = applyChange(m, { kind: 'cell-shown', line: 'l3', remote: 'b', shown: true });
  const s = statistics(m).together;
  assert.deepEqual(s.remotes.b['0.2'], figure(2, 2, 100, true));
  assert.equal(s.perRelease['0.2'].ready, true);
  assert.equal(s.perRelease['0.2'].remotesWithBoxes, 2);
});

test('the percentage rounds down, so 100% only ever stands beside a ready remote', () => {
  const m = sample();
  // a in 0.1 has 1 ticked of 3. With 397 more ticked boxes it is 398 of 400, which is 99.5%:
  // rounding to the nearest would print 100% beside two open boxes.
  for (let index = 0; index < 397; index += 1) {
    m.lines.push({
      id: `extra${index}`, list: 'setup', subject: 'Extra', line: 'Extra', checkedBy: '', release: '0.1',
      remotes: { a: { can: true, shown: true }, b: { can: false }, c: { can: false } },
    });
  }
  const s = statistics(m).together.remotes.a['0.1'];
  assert.equal(s.ticked, 398);
  assert.equal(s.boxes, 400);
  assert.equal(s.percent, 99);
  assert.equal(s.ready, false);
});

// ---------------------------------------------------------------------------------------------------
// The allowed changes, and that each leaves everything it does not name byte for byte the same
// ---------------------------------------------------------------------------------------------------

/**
 * Undo exactly the named field on a copy of the result and compare the written form with the
 * original's. If anything else had moved (another value, a key's place, the indentation), the bytes
 * would differ. `undo` receives the copy and restores the one thing the change was allowed to touch.
 */
function assertOnlyNamedFieldChanged(before, after, undo) {
  const restored = structuredClone(after);
  undo(restored);
  assert.equal(serialise(restored), serialise(before));
}

test('line-release hangs a line on another release', () => {
  const before = sample();
  const after = applyChange(before, { kind: 'line-release', line: 'l1', release: '0.2' });
  assert.equal(after.lines[0].release, '0.2');
  assert.equal(before.lines[0].release, '0.1', 'the matrix passed in is not modified');
  assertOnlyNamedFieldChanged(before, after, (m) => { m.lines[0].release = '0.1'; });
});

test('cell-release gives a box its own release, first among its keys as in the file', () => {
  const before = sample();
  const after = applyChange(before, { kind: 'cell-release', line: 'l1', remote: 'b', release: '0.3' });
  assert.deepEqual(Object.keys(after.lines[0].remotes.b), ['release', 'can', 'shown', 'state']);
  assert.equal(after.lines[0].remotes.b.release, '0.3');
  assertOnlyNamedFieldChanged(before, after, (m) => { delete m.lines[0].remotes.b.release; });
});

test('cell-release changes an existing own release in its place', () => {
  const before = sample();
  const after = applyChange(before, { kind: 'cell-release', line: 'l2', remote: 'b', release: '0.3' });
  assert.deepEqual(Object.keys(after.lines[1].remotes.b), ['release', 'can', 'shown']);
  assertOnlyNamedFieldChanged(before, after, (m) => { m.lines[1].remotes.b.release = '0.2'; });
});

test('cell-release with null clears the own release, so the box follows its line again', () => {
  const before = sample();
  const after = applyChange(before, { kind: 'cell-release', line: 'l2', remote: 'b', release: null });
  assert.equal('release' in after.lines[1].remotes.b, false);
  assertOnlyNamedFieldChanged(before, after, (m) => {
    m.lines[1].remotes.b = { release: '0.2', ...m.lines[1].remotes.b };
  });
  assert.deepEqual(statistics(after).together.remotes.b['0.1'], figure(1, 2, 50, false));
});

test('cell-shown ticks a box and keeps its note right after shown', () => {
  const before = sample();
  const after = applyChange(before, { kind: 'cell-shown', line: 'l1', remote: 'b', shown: true, shownBy: '  run 650-0.1 é  ' });
  const cell = after.lines[0].remotes.b;
  assert.equal(cell.shown, true);
  assert.equal(cell.shownBy, 'run 650-0.1 é', 'trimmed, non ASCII kept');
  assert.deepEqual(Object.keys(cell), ['can', 'shown', 'shownBy', 'state'], 'the state is left where it was');
  assertOnlyNamedFieldChanged(before, after, (m) => {
    m.lines[0].remotes.b.shown = false;
    delete m.lines[0].remotes.b.shownBy;
  });
});

test('cell-shown without a note ticks a box and adds nothing else', () => {
  const before = sample();
  const after = applyChange(before, { kind: 'cell-shown', line: 'l5', remote: 'c', shown: true, shownBy: '   ' });
  assert.deepEqual(after.lines[4].remotes.c, { can: true, shown: true });
  assertOnlyNamedFieldChanged(before, after, (m) => { m.lines[4].remotes.c.shown = false; });
});

test('cell-shown false unticks a box and removes its note', () => {
  const noted = applyChange(sample(), { kind: 'cell-shown', line: 'l1', remote: 'a', shown: true, shownBy: 'recording' });
  assert.equal(noted.lines[0].remotes.a.shownBy, 'recording');
  const after = applyChange(noted, { kind: 'cell-shown', line: 'l1', remote: 'a', shown: false });
  assert.deepEqual(after.lines[0].remotes.a, { can: true, shown: false });
  assertOnlyNamedFieldChanged(noted, after, (m) => {
    m.lines[0].remotes.a = { can: true, shown: true, shownBy: 'recording' };
  });
});

test('add-release adds a name in numeric order', () => {
  const before = sample();
  const after = applyChange(before, { kind: 'add-release', release: '0.10' });
  assert.deepEqual(after.releases, ['0.1', '0.2', '0.3', '0.10']);
  const between = applyChange(before, { kind: 'add-release', release: '0.25' });
  assert.deepEqual(between.releases, ['0.1', '0.2', '0.3', '0.25'], '25 is more than 3, read as numbers');
  const major = applyChange(before, { kind: 'add-release', release: '1.0' });
  assert.deepEqual(major.releases, ['0.1', '0.2', '0.3', '1.0']);
  assertOnlyNamedFieldChanged(before, after, (m) => { m.releases = ['0.1', '0.2', '0.3']; });
});

test('a new release can be used at once', () => {
  const added = applyChange(sample(), { kind: 'add-release', release: '0.4' });
  const after = applyChange(added, { kind: 'line-release', line: 'l3', release: '0.4' });
  assert.equal(after.lines[2].release, '0.4');
});

// ---------------------------------------------------------------------------------------------------
// Refusals, each beside its control: the same request in its allowed form passes
// ---------------------------------------------------------------------------------------------------

/** The refused form throws ChangeRefused with a message matching `pattern`; the allowed form passes. */
function refusedButAllowed(refused, allowed, pattern) {
  const m = sample();
  const text = serialise(m);
  assert.throws(() => applyChange(m, refused), (error) => error instanceof ChangeRefused && pattern.test(error.message));
  assert.equal(serialise(m), text, 'a refusal leaves the matrix as it was');
  assert.doesNotThrow(() => applyChange(m, allowed));
}

test('refused: a change that is not an object', () => {
  refusedButAllowed(['line-release', 'l1', '0.2'], { kind: 'line-release', line: 'l1', release: '0.2' }, /one object/);
  refusedButAllowed(null, { kind: 'line-release', line: 'l1', release: '0.2' }, /one object/);
});

test('refused: a kind of change that does not exist', () => {
  refusedButAllowed({ kind: 'line-text', line: 'l1', release: '0.2' }, { kind: 'line-release', line: 'l1', release: '0.2' }, /not a change/);
  refusedButAllowed({ line: 'l1', release: '0.2' }, { kind: 'line-release', line: 'l1', release: '0.2' }, /not a change/);
  refusedButAllowed({ kind: 'toString', line: 'l1' }, { kind: 'line-release', line: 'l1', release: '0.2' }, /not a change/);
});

test('refused: setting can, a sentence, an id or a state alongside an allowed change', () => {
  const allowed = { kind: 'cell-shown', line: 'l1', remote: 'b', shown: true };
  refusedButAllowed({ ...allowed, can: false }, allowed, /cannot set "can"/);
  refusedButAllowed({ ...allowed, state: 'decision' }, allowed, /cannot set "state"/);
  const lineAllowed = { kind: 'line-release', line: 'l1', release: '0.2' };
  refusedButAllowed({ ...lineAllowed, line_text: 'x' }, lineAllowed, /cannot set "line_text"/);
  refusedButAllowed({ ...lineAllowed, checkedBy: 'x' }, lineAllowed, /cannot set "checkedBy"/);
  refusedButAllowed({ ...lineAllowed, id: 'new' }, lineAllowed, /cannot set "id"/);
  refusedButAllowed({ ...lineAllowed, notes: 'x' }, lineAllowed, /cannot set "notes"/);
});

test('refused: a missing field', () => {
  refusedButAllowed({ kind: 'line-release', line: 'l1' }, { kind: 'line-release', line: 'l1', release: '0.2' }, /needs "release"/);
  refusedButAllowed({ kind: 'cell-release', line: 'l1', remote: 'b' }, { kind: 'cell-release', line: 'l1', remote: 'b', release: null }, /needs "release"/);
});

test('refused: an unknown line', () => {
  refusedButAllowed({ kind: 'line-release', line: 'l9', release: '0.2' }, { kind: 'line-release', line: 'l1', release: '0.2' }, /no line "l9"/);
  refusedButAllowed({ kind: 'cell-shown', line: 'l9', remote: 'a', shown: true }, { kind: 'cell-shown', line: 'l5', remote: 'a', shown: true }, /no line/);
});

test('refused: an unknown remote', () => {
  refusedButAllowed({ kind: 'cell-shown', line: 'l1', remote: 'z', shown: true }, { kind: 'cell-shown', line: 'l1', remote: 'b', shown: true }, /no remote "z"/);
  refusedButAllowed({ kind: 'cell-release', line: 'l1', remote: 'z', release: '0.2' }, { kind: 'cell-release', line: 'l1', remote: 'b', release: '0.2' }, /no remote/);
});

test('refused: an unknown release', () => {
  refusedButAllowed({ kind: 'line-release', line: 'l1', release: '0.9' }, { kind: 'line-release', line: 'l1', release: '0.3' }, /no release "0.9"/);
  refusedButAllowed({ kind: 'cell-release', line: 'l1', remote: 'b', release: '0.9' }, { kind: 'cell-release', line: 'l1', remote: 'b', release: '0.3' }, /no release/);
  refusedButAllowed({ kind: 'line-release', line: 'l1', release: 2 }, { kind: 'line-release', line: 'l1', release: '0.2' }, /no release/);
});

test('refused: changing a box the remote cannot do', () => {
  refusedButAllowed({ kind: 'cell-shown', line: 'l1', remote: 'c', shown: true }, { kind: 'cell-shown', line: 'l2', remote: 'c', shown: true }, /cannot do/);
  refusedButAllowed({ kind: 'cell-release', line: 'l1', remote: 'c', release: '0.2' }, { kind: 'cell-release', line: 'l2', remote: 'c', release: '0.2' }, /cannot do/);
});

test('refused: shown that is not true or false', () => {
  refusedButAllowed({ kind: 'cell-shown', line: 'l1', remote: 'b', shown: 'yes' }, { kind: 'cell-shown', line: 'l1', remote: 'b', shown: true }, /true or false/);
});

test('refused: a note when unticking', () => {
  refusedButAllowed({ kind: 'cell-shown', line: 'l1', remote: 'a', shown: false, shownBy: 'x' }, { kind: 'cell-shown', line: 'l1', remote: 'a', shown: false }, /ticked box only/);
});

test('refused: a note that is too long, on several lines, or not text', () => {
  const allowed = { kind: 'cell-shown', line: 'l1', remote: 'b', shown: true, shownBy: 'x'.repeat(200) };
  refusedButAllowed({ ...allowed, shownBy: 'x'.repeat(201) }, allowed, /at most 200/);
  refusedButAllowed({ ...allowed, shownBy: 'one\ntwo' }, { ...allowed, shownBy: 'one two' }, /one line/);
  refusedButAllowed({ ...allowed, shownBy: 7 }, { ...allowed, shownBy: '7' }, /has to be text/);
});

test('refused: a release name in the wrong form or already there', () => {
  const allowed = { kind: 'add-release', release: '0.4' };
  for (const name of ['0.4a', 'v0.4', '0', '0.', '.4', '0.04', '00.4', '0.4.1', ' 0.4', '', 4]) {
    refusedButAllowed({ kind: 'add-release', release: name }, allowed, /digits, a dot and digits/);
  }
  refusedButAllowed({ kind: 'add-release', release: '0.1' }, allowed, /already there/);
});

test('refused: removing or renaming releases is not a change at all', () => {
  refusedButAllowed({ kind: 'remove-release', release: '0.3' }, { kind: 'add-release', release: '0.4' }, /not a change/);
  refusedButAllowed({ kind: 'add-release', release: '0.4', releases: ['0.4'] }, { kind: 'add-release', release: '0.4' }, /cannot set "releases"/);
});

// ---------------------------------------------------------------------------------------------------
// The editing list: the SDK's one column, counted beside the remotes and ticked from the code
// ---------------------------------------------------------------------------------------------------

/**
 * The sample with three lines of the editing list, each with the SDK's one box and no remote cell:
 *
 *   line  release  SDK
 *   E1    0.1      ticked
 *   E2    0.1      open, built
 *   E3    0.2      ticked
 */
function withEditing() {
  const m = sample();
  m.lines.push(
    {
      id: 'e1', list: 'editing', subject: 'Devices', line: 'Rename a device', checkedBy: 'Ask', release: '0.1',
      sdk: { can: true, shown: true }, function: 'recipe.setDevice',
    },
    {
      id: 'e2', list: 'editing', subject: 'Devices', line: 'Keep the waits', checkedBy: 'Ask', release: '0.1',
      sdk: { can: true, shown: false, state: 'built' }, function: 'recipe.takeSavedDelays',
    },
    {
      id: 'e3', list: 'editing', subject: 'Look', line: 'Choose the look', checkedBy: 'Ask', release: '0.2',
      sdk: { can: true, shown: true }, function: 'recipe.setLook',
    },
  );
  return m;
}

test('the SDK is counted beside the remotes, and the remotes\' figures do not move', () => {
  const s = statistics(withEditing());
  const plain = statistics(sample());

  assert.deepEqual(s.together.sdk['0.1'], figure(1, 2, 50, false));
  assert.deepEqual(s.together.sdk['0.2'], figure(1, 1, 100, true));
  assert.deepEqual(s.together.sdk['0.3'], figure(0, 0, null, false), 'no box is not ready');
  assert.deepEqual(s.editing.sdk, s.together.sdk, 'the editing list holds every SDK box');
  for (const release of ['0.1', '0.2', '0.3']) {
    assert.deepEqual(s.setup.sdk[release], figure(0, 0, null, false), 'the other lists hold none');
  }

  // The remotes are counted exactly as without the editing list, which holds no cell of theirs.
  assert.deepEqual(s.together.remotes, plain.together.remotes);
  assert.deepEqual(s.setup, { ...plain.setup, sdk: s.setup.sdk });
  assert.deepEqual(s.editing.perRelease['0.1'], { ticked: 0, boxes: 0, percent: null, remotesWithBoxes: 0, remotesReady: 0, ready: false },
    'the SDK has an open box in 0.1, so the editing list\'s 0.1 is not ready');
  assert.equal(s.editing.perRelease['0.2'].ready, true, 'its only box in 0.2 is ticked');
  assert.equal(statistics(sample()).together.sdk['0.1'].boxes, 0, 'without the list the SDK has no box');
});

test('a release is not ready while one of the SDK\'s boxes in it is open, and ready once it is ticked', () => {
  // The control: 0.2 turns ready when its two open remote boxes are ticked, as in the test above.
  const ready = applyChange(sample(), { kind: 'cell-shown', line: 'l3', remote: 'b', shown: true });
  assert.equal(statistics(ready).together.perRelease['0.2'].ready, true);

  // The same, with an open SDK box in 0.2: every remote is ready and the release is not.
  const held = structuredClone(ready);
  held.lines.push({
    id: 'e9', list: 'editing', subject: 'Look', line: 'Choose the look', checkedBy: 'Ask', release: '0.2',
    sdk: { can: true, shown: false, state: 'not built' }, function: 'recipe.setLook',
  });
  const s = statistics(held).together;
  assert.equal(s.perRelease['0.2'].remotesReady, s.perRelease['0.2'].remotesWithBoxes, 'every remote is ready');
  assert.equal(s.perRelease['0.2'].ready, false);

  // Ticked from the code, as the check writes it, and the release is ready again.
  held.lines.at(-1).sdk = { can: true, shown: true };
  assert.equal(statistics(held).together.perRelease['0.2'].ready, true);

  // A release whose only boxes are the SDK's is ready when they are all ticked, and not while one is open.
  const only = sample();
  only.lines.push({ id: 'e8', list: 'editing', subject: 'Look', line: 'One more', checkedBy: 'Ask', release: '0.3', sdk: { can: true, shown: true } });
  assert.equal(statistics(only).together.perRelease['0.3'].ready, true);
  only.lines.at(-1).sdk = { can: true, shown: false, state: 'built' };
  assert.equal(statistics(only).together.perRelease['0.3'].ready, false);
});

test('a line of the editing list is hung on another release as any line is', () => {
  const before = withEditing();
  const after = applyChange(before, { kind: 'line-release', line: 'e2', release: '0.2' });
  assert.equal(after.lines[6].release, '0.2');
  assertOnlyNamedFieldChanged(before, after, (m) => { m.lines[6].release = '0.1'; });
  assert.deepEqual(statistics(after).together.sdk['0.2'], figure(1, 2, 50, false), 'the box follows its line');
});

test('refused: ticking, unticking or giving its own release to the SDK\'s box by hand, which the code sets', () => {
  const refusedOnEditing = (refused, allowed, pattern) => {
    const m = withEditing();
    const text = serialise(m);
    assert.throws(() => applyChange(m, refused), (error) => error instanceof ChangeRefused && pattern.test(error.message));
    assert.equal(serialise(m), text, 'a refusal leaves the matrix as it was');
    assert.doesNotThrow(() => applyChange(m, allowed));
  };

  // Each beside its control: the same change on a line of the other lists passes.
  refusedOnEditing({ kind: 'cell-shown', line: 'e2', remote: 'sdk', shown: true },
    { kind: 'cell-shown', line: 'l1', remote: 'b', shown: true }, /ticked from the code by the matrix check/);
  refusedOnEditing({ kind: 'cell-shown', line: 'e1', remote: 'sdk', shown: false },
    { kind: 'cell-shown', line: 'l1', remote: 'a', shown: false }, /not ticked or unticked by hand/);
  refusedOnEditing({ kind: 'cell-release', line: 'e1', remote: 'sdk', release: '0.2' },
    { kind: 'cell-release', line: 'l1', remote: 'b', release: '0.2' }, /Change the line's release instead/);
  refusedOnEditing({ kind: 'cell-release', line: 'e1', remote: 'sdk', release: null },
    { kind: 'cell-release', line: 'l2', remote: 'b', release: null }, /set from the code/);
  // Whatever column is named, a remote's among them, the line's list decides.
  refusedOnEditing({ kind: 'cell-shown', line: 'e2', remote: 'a', shown: true },
    { kind: 'line-release', line: 'e2', release: '0.2' }, /ticked from the code/);
});
