// The release matrix's server, run for real on a free port against a temporary copy of a small
// matrix (never the real matrix.json), and the read only page build.
//
//   node --test matrix/test/serve.test.mjs
//
// Requests go through node:http rather than fetch because several tests need to send a Host header
// of their choosing, which is the whole point of the Host check.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { startServer, CONTENT_SECURITY_POLICY, BODY_LIMIT } from '../serve.mjs';
import { buildPage } from '../build.mjs';
import { applyChange, serialise } from '../lib.mjs';

const MATRIX_DIR = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const SMALL = {
  releases: ['0.1', '0.2'],
  remotes: [{ key: 'a', name: 'Harmony A' }, { key: 'b', name: 'Harmony B' }],
  lines: [
    {
      id: 'l1', list: 'setup', subject: 'Devices', line: 'Line one', checkedBy: 'Press one', release: '0.1',
      remotes: { a: { can: true, shown: false, state: 'built' }, b: { can: false } },
      notes: 'Non ASCII stays as it is: éè.',
    },
    {
      id: 'l2', list: 'around', subject: 'Around the setup', line: 'Line two', checkedBy: 'Press two', release: '0.1',
      remotes: { a: { can: true, shown: true }, b: { release: '0.2', can: true, shown: false } },
    },
    {
      id: 'l3', list: 'editing', subject: 'Devices', line: 'Line three', checkedBy: 'Ask three', release: '0.1',
      sdk: { can: true, shown: false, state: 'built' }, function: 'recipe.takeSavedDelays',
    },
  ],
};

let directory;
let dataPath;
let running;
let original;

before(async () => {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'matrix-serve-'));
  dataPath = path.join(directory, 'matrix.json');
  original = serialise(SMALL);
  fs.writeFileSync(dataPath, original);
  running = await startServer({ port: 0, dataPath });
});

after(async () => {
  await new Promise((resolve) => running.server.close(resolve));
  fs.rmSync(directory, { recursive: true, force: true });
});

/** Put the original file back, so each test starts from the same bytes. */
function reset() {
  fs.writeFileSync(dataPath, original);
}

function onDisk() {
  return fs.readFileSync(dataPath, 'utf8');
}

/** One request. Host defaults to the server's own; pass `host` or `origin` to test the checks. */
function request({ method = 'GET', pathname = '/', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const outgoing = http.request({
      host: '127.0.0.1',
      port: running.port,
      method,
      path: pathname,
      headers: { host: `127.0.0.1:${running.port}`, ...headers },
    }, (response) => {
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => resolve({
        status: response.statusCode,
        headers: response.headers,
        text: Buffer.concat(chunks).toString('utf8'),
      }));
    });
    // A refused oversized body can close the socket before everything is sent; the answer still counts.
    outgoing.on('error', reject);
    if (body !== undefined) outgoing.write(body);
    outgoing.end();
  });
}

function postChange(change, headers = {}) {
  return request({
    method: 'POST',
    pathname: '/change',
    headers: { 'content-type': 'application/json', ...headers },
    body: typeof change === 'string' ? change : JSON.stringify(change),
  });
}

// ---------------------------------------------------------------------------------------------------

test('the page, its parts and the data are served', async () => {
  reset();
  const page = await request({ pathname: '/' });
  assert.equal(page.status, 200);
  assert.match(page.headers['content-type'], /^text\/html/);
  assert.equal(page.headers['content-security-policy'], CONTENT_SECURITY_POLICY);
  assert.equal(page.text, fs.readFileSync(path.join(MATRIX_DIR, 'page.html'), 'utf8'));

  for (const [pathname, type] of [['/lib.mjs', /^text\/javascript/], ['/page.mjs', /^text\/javascript/], ['/page.css', /^text\/css/]]) {
    const answer = await request({ pathname });
    assert.equal(answer.status, 200, pathname);
    assert.match(answer.headers['content-type'], type, pathname);
  }

  const data = await request({ pathname: '/matrix.json' });
  assert.equal(data.status, 200);
  assert.equal(data.text, original, 'the file as it is on disk');
  assert.equal(data.headers['x-matrix-editable'], 'yes', 'what tells the page it may show editing controls');

  // Read from disk on every request, so a hand edit shows at once.
  fs.writeFileSync(dataPath, serialise({ ...SMALL, releases: ['0.1', '0.2', '0.3'] }));
  assert.match((await request({ pathname: '/matrix.json' })).text, /"0\.3"/);
  reset();
});

test('a change is written to disk in the file\'s own form and answered', async () => {
  reset();
  const change = { kind: 'cell-shown', line: 'l1', remote: 'a', shown: true, shownBy: 'run é' };
  const answer = await postChange(change);
  assert.equal(answer.status, 200);
  const expected = serialise(applyChange(SMALL, change));
  assert.equal(onDisk(), expected, 'indent 1, a newline at the end, non ASCII as is');
  assert.equal(answer.text, expected, 'the answer is the new matrix');
  assert.ok(onDisk().includes('éè'), 'non ASCII not escaped');
  assert.deepEqual(fs.readdirSync(directory), ['matrix.json'], 'no temporary file left behind');
});

test('changes sent together are applied one after the other, none lost', async () => {
  reset();
  const answers = await Promise.all([
    postChange({ kind: 'add-release', release: '0.3' }),
    postChange({ kind: 'line-release', line: 'l1', release: '0.2' }),
    postChange({ kind: 'cell-release', line: 'l2', remote: 'b', release: null }),
  ]);
  assert.deepEqual(answers.map((answer) => answer.status), [200, 200, 200]);
  const final = JSON.parse(onDisk());
  assert.deepEqual(final.releases, ['0.1', '0.2', '0.3']);
  assert.equal(final.lines[0].release, '0.2');
  assert.equal('release' in final.lines[1].remotes.b, false);
});

test('a refused change leaves the file untouched and says why', async () => {
  reset();
  const refused = await postChange({ kind: 'cell-shown', line: 'l1', remote: 'b', shown: true });
  assert.equal(refused.status, 400);
  assert.match(JSON.parse(refused.text).error, /cannot do/);
  assert.equal(onDisk(), original);

  const forbidden = await postChange({ kind: 'line-release', line: 'l1', release: '0.2', line_text: 'x' });
  assert.equal(forbidden.status, 400);
  assert.equal(onDisk(), original);

  const notJson = await postChange('{ not json');
  assert.equal(notJson.status, 400);
  assert.equal(onDisk(), original);

  const wrongType = await postChange({ kind: 'line-release', line: 'l1', release: '0.2' }, { 'content-type': 'text/plain' });
  assert.equal(wrongType.status, 415, 'a form on another page could send text/plain without asking');
  assert.equal(onDisk(), original);

  const tooLarge = await postChange({ kind: 'line-release', line: 'l1', release: '0.2', pad: 'x'.repeat(BODY_LIMIT) });
  assert.equal(tooLarge.status, 413);
  assert.equal(onDisk(), original);

  // Control: the same change in its allowed form is written.
  const allowed = await postChange({ kind: 'line-release', line: 'l1', release: '0.2' });
  assert.equal(allowed.status, 200);
  assert.notEqual(onDisk(), original);
  reset();
});

test('the SDK\'s box is not ticked through the server, and its line\'s release is changed as any line\'s', async () => {
  reset();
  for (const change of [
    { kind: 'cell-shown', line: 'l3', remote: 'sdk', shown: true },
    { kind: 'cell-release', line: 'l3', remote: 'sdk', release: '0.2' },
  ]) {
    const refused = await postChange(change);
    assert.equal(refused.status, 400);
    assert.match(JSON.parse(refused.text).error, /set from the code|ticked from the code/);
    assert.equal(onDisk(), original);
  }

  // Control: the line's own release is a change the page makes.
  const allowed = await postChange({ kind: 'line-release', line: 'l3', release: '0.2' });
  assert.equal(allowed.status, 200);
  assert.equal(JSON.parse(onDisk()).lines[2].release, '0.2');
  reset();
});

test('another path or method is refused', async () => {
  for (const pathname of ['/serve.mjs', '/matrix/matrix.json', '/../matrix.json', '/test/lib.test.mjs', '/index.html', '/favicon.ico']) {
    assert.equal((await request({ pathname })).status, 404, pathname);
  }
  assert.equal((await request({ pathname: '/change' })).status, 405, 'GET /change');
  assert.equal((await request({ method: 'PUT', pathname: '/matrix.json', body: '{}' })).status, 405);
  assert.equal((await request({ method: 'DELETE', pathname: '/' })).status, 405);
  assert.equal((await request({ method: 'POST', pathname: '/matrix.json', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 405);
  assert.equal(onDisk(), original);
});

test('a wrong Host is refused, both own names are answered', async () => {
  reset();
  for (const host of ['evil.example', `evil.example:${running.port}`, `127.0.0.1:${running.port + 1}`, '127.0.0.1', `0.0.0.0:${running.port}`]) {
    assert.equal((await request({ pathname: '/', headers: { host } })).status, 403, host);
    const change = await postChange({ kind: 'line-release', line: 'l1', release: '0.2' }, { host });
    assert.equal(change.status, 403, host);
    assert.equal(onDisk(), original, host);
  }
  // Controls: the server's own names.
  assert.equal((await request({ pathname: '/', headers: { host: `localhost:${running.port}` } })).status, 200);
  assert.equal((await request({ pathname: '/', headers: { host: `127.0.0.1:${running.port}` } })).status, 200);
});

test('a foreign Origin is refused, the page\'s own is answered', async () => {
  reset();
  const change = { kind: 'line-release', line: 'l1', release: '0.2' };
  for (const origin of ['http://evil.example', `http://localhost:${running.port}`, `https://127.0.0.1:${running.port}`, 'null']) {
    const answer = await postChange(change, { origin });
    assert.equal(answer.status, 403, origin);
    assert.equal(onDisk(), original, origin);
    assert.equal((await request({ pathname: '/matrix.json', headers: { origin } })).status, 403, origin);
  }
  // Controls: the Origin matching the Host the request came in on, under either name.
  const own = await postChange(change, { origin: `http://127.0.0.1:${running.port}` });
  assert.equal(own.status, 200);
  reset();
  const ownByName = await postChange(change, { host: `localhost:${running.port}`, origin: `http://localhost:${running.port}` });
  assert.equal(ownByName.status, 200);
  reset();
});

test('the server refuses to bind anything but 127.0.0.1', async () => {
  for (const host of ['0.0.0.0', '::', 'localhost', '192.168.1.10']) {
    await assert.rejects(startServer({ port: 0, dataPath, host }), /binds 127\.0\.0\.1 only/, host);
  }
  assert.equal(running.server.address().address, '127.0.0.1');
});

// ---------------------------------------------------------------------------------------------------
// The content security policy against what the page loads
// ---------------------------------------------------------------------------------------------------

function directives(policy) {
  const map = new Map();
  for (const part of policy.split(';')) {
    const [name, ...sources] = part.trim().split(/\s+/);
    if (name) map.set(name, sources);
  }
  return map;
}

test('the page\'s policy names a directive for every kind of resource the page loads', async () => {
  const html = (await request({ pathname: '/' })).text;
  const policy = directives((await request({ pathname: '/' })).headers['content-security-policy']);
  const pageCode = fs.readFileSync(path.join(MATRIX_DIR, 'page.mjs'), 'utf8');

  // What the page loads, by the directive that governs it. A kind the page does not use is listed as
  // absent, so a page that starts using it fails here until the policy names it.
  const loads = {
    'script-src': /<script\b[^>]*\bsrc=/i.test(html) || /^import\b/m.test(pageCode),
    'style-src': /<link\b[^>]*rel="stylesheet"/i.test(html),
    'connect-src': /\bfetch\(/.test(pageCode),
    'img-src': /<img\b|url\(|new Image\b|\.src\s*=/i.test(html + pageCode + fs.readFileSync(path.join(MATRIX_DIR, 'page.css'), 'utf8')),
    'font-src': /@font-face/i.test(fs.readFileSync(path.join(MATRIX_DIR, 'page.css'), 'utf8')),
    'frame-src': /<iframe\b/i.test(html),
    'media-src': /<(audio|video)\b/i.test(html),
  };
  assert.equal(loads['script-src'], true);
  assert.equal(loads['style-src'], true);
  assert.equal(loads['connect-src'], true);

  assert.deepEqual(policy.get('default-src'), ["'none'"]);
  for (const [directive, used] of Object.entries(loads)) {
    if (used) assert.deepEqual(policy.get(directive), ["'self'"], `${directive} has to allow the server itself`);
  }

  // Nothing inline: the policy allows none, so inline code or style would be blocked in the browser
  // while every test here passed. A style attribute counts as inline style, set from a script or not.
  assert.ok(!/unsafe-inline|unsafe-eval/.test(policy.toString()));
  assert.ok(!/<script\b(?![^>]*\bsrc=)[^>]*>/i.test(html.replace(/<!--[\s\S]*?-->/g, '')), 'no inline script');
  assert.ok(!/<style\b/i.test(html), 'no inline style element');
  assert.ok(!/\sstyle=/i.test(html), 'no style attribute in the page');
  assert.ok(!/setAttribute\(\s*['"]style['"]|\bstyle:\s*[`'"]|\bon[a-z]+=/i.test(pageCode), 'no style attribute or inline handler set from the code');

  // Every file the page and its module reference is one the server serves.
  const referenced = [
    ...[...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map((match) => match[1]),
    ...[...pageCode.matchAll(/^import[^']*'\.\/([^']+)'/gm)].map((match) => match[1]),
  ];
  assert.deepEqual(referenced.sort(), ['lib.mjs', 'page.css', 'page.mjs']);
  for (const file of referenced) assert.equal((await request({ pathname: `/${file}` })).status, 200, file);
});

// ---------------------------------------------------------------------------------------------------
// The read only build
// ---------------------------------------------------------------------------------------------------

test('the read only page is one self contained file, pinned by its own policy', () => {
  const read = (name) => fs.readFileSync(path.join(MATRIX_DIR, name), 'utf8');
  const page = buildPage({ html: read('page.html'), css: read('page.css'), lib: read('lib.mjs'), page: read('page.mjs'), data: original });

  assert.ok(!/\b(?:src|href)\s*=/i.test(page), 'no src= or href= to another file');
  assert.ok(page.includes('id="matrix-data"'), 'the data is inlined');

  // The hashes in the policy are those of the inlined script and style, so the browser runs them.
  const policy = page.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  const script = page.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
  const style = page.match(/<style>([\s\S]*?)<\/style>/)[1];
  const hash = (text) => crypto.createHash('sha256').update(text, 'utf8').digest('base64');
  assert.ok(policy.includes(`'sha256-${hash(script)}'`));
  assert.ok(policy.includes(`'sha256-${hash(style)}'`));
  assert.ok(!/connect-src|'self'/.test(policy), 'a file from disk contacts nothing');

  // The inlined data is the file's, and the inlined code is valid JavaScript as a module.
  const data = page.match(/<script type="application\/json" id="matrix-data">([\s\S]*?)<\/script>/)[1];
  assert.deepEqual(JSON.parse(data), SMALL);
  const checkFile = path.join(directory, 'inlined.mjs');
  fs.writeFileSync(checkFile, script);
  execFileSync(process.execPath, ['--check', checkFile]);
  fs.rmSync(checkFile);
});
