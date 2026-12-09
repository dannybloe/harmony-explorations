// The release matrix's local server: serves the page and lets it change matrix.json.
//
//   node matrix/serve.mjs [--port 8770] [--data matrix/matrix.json]
//
// It uses Node's own `http` and `fs` and nothing else, so it runs offline on any machine with Node.
//
// **Why it guards itself at all, for a page on one's own laptop.** It writes a file in a repository,
// and anything that can reach the port could ask it to. So:
//
// * it binds 127.0.0.1 only, and refuses to be started on any other address, so nothing on the
//   network reaches it;
// * it answers only when the request's Host is 127.0.0.1 or localhost on its own port, which is what
//   stops a web page elsewhere from reaching it through a DNS name that resolves to 127.0.0.1
//   (DNS rebinding);
// * it refuses a request whose Origin, when the browser sends one, is not its own page, and it takes
//   a change only as `application/json`, which a form on a foreign page cannot send without the
//   browser asking first; together those stop another open tab from posting changes;
// * the page gets a content security policy that allows only this server, so nothing else is loaded
//   or contacted from it.
//
// Every change goes through `applyChange` in lib.mjs, the same rules the tests exercise, and is written
// back atomically: a temporary file beside matrix.json, then a rename, so an interrupted write leaves
// either the old file or the new one and never half of one.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { applyChange, ChangeRefused, serialise } from './lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** The only address this server binds. */
export const HOST = '127.0.0.1';

export const DEFAULT_PORT = 8770;

/** A change is a few short fields; anything bigger than this is not a change. */
export const BODY_LIMIT = 4096;

/**
 * The page's content security policy: nothing by default, then exactly what the page uses, all from
 * this server and none of it inline. The page loads one script module (which imports lib.mjs), one
 * style sheet and fetches matrix.json and /change. It loads no image and no font, so img-src and
 * font-src stay unset and are blocked by default-src; a page that starts using either needs its
 * directive added here, and serve.test.mjs checks that the policy covers what the page references.
 * The last three directives cover what default-src does not: where a form may post, which base URL
 * relative links resolve against, and who may frame the page.
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "connect-src 'self'",
  "form-action 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join('; ');

/**
 * The files served, by path. A fixed list rather than a lookup in the folder, so no request path can
 * name a file that was not meant to be served (`/../matrix.json`, `/test/...`, `/serve.mjs`).
 */
const FILES = {
  '/': { file: 'page.html', type: 'text/html; charset=utf-8' },
  '/page.mjs': { file: 'page.mjs', type: 'text/javascript; charset=utf-8' },
  '/page.css': { file: 'page.css', type: 'text/css; charset=utf-8' },
  '/lib.mjs': { file: 'lib.mjs', type: 'text/javascript; charset=utf-8' },
};

/** Headers every answer carries. */
function baseHeaders(type) {
  return {
    'Content-Type': type,
    'Content-Security-Policy': CONTENT_SECURITY_POLICY,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
  };
}

function send(response, status, type, body, extra = {}) {
  response.writeHead(status, { ...baseHeaders(type), ...extra });
  response.end(body);
}

/** Every refusal answers a JSON object with one plain sentence, which the page shows as it is. */
function refuseRequest(response, status, message) {
  send(response, status, 'application/json; charset=utf-8', JSON.stringify({ error: message }));
}

/**
 * Write the matrix atomically: a temporary file in the same folder (so the rename stays on one file
 * system and is atomic), flushed to disk, then renamed over the original.
 */
function writeAtomically(target, text) {
  const temporary = path.join(
    path.dirname(target),
    `.${path.basename(target)}.${process.pid}.${Date.now()}.tmp`,
  );
  const handle = fs.openSync(temporary, 'wx');
  try {
    fs.writeFileSync(handle, text, 'utf8');
    fs.fsyncSync(handle);
  } finally {
    fs.closeSync(handle);
  }
  try {
    fs.renameSync(temporary, target);
  } catch (error) {
    fs.rmSync(temporary, { force: true });
    throw error;
  }
}

/** Read a request body, giving up past the limit rather than holding an unbounded body in memory. */
function readBody(request, limit) {
  return new Promise((resolve, reject) => {
    const declared = Number(request.headers['content-length']);
    if (Number.isFinite(declared) && declared > limit) {
      reject(Object.assign(new Error('too large'), { tooLarge: true }));
      return;
    }
    const chunks = [];
    let size = 0;
    request.on('data', (chunk) => {
      // Past the limit the data is still read, so the connection is not reset, but no longer kept.
      if (size > limit) return;
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error('too large'), { tooLarge: true }));
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    request.on('error', reject);
  });
}

/**
 * Start the server. `port` 0 asks the system for a free port, which the tests use. Resolves with the
 * running server and the port it got. Any host other than 127.0.0.1 is refused before anything binds.
 */
export function startServer({ port = DEFAULT_PORT, dataPath, host = HOST, log = () => {} } = {}) {
  if (host !== HOST) {
    return Promise.reject(new Error(`This server binds ${HOST} only, not ${host}.`));
  }
  if (typeof dataPath !== 'string' || dataPath === '') {
    return Promise.reject(new Error('Say which matrix file to serve.'));
  }
  const data = path.resolve(dataPath);

  // Changes are applied one at a time: each reads the file, changes it and writes it back, and two
  // overlapping ones would otherwise both start from the same file and the first would be lost.
  let queue = Promise.resolve();

  let actualPort = port;

  /** Host has to be this server, by either name it answers to, on its own port. */
  function hostAllowed(hostHeader) {
    return hostHeader === `127.0.0.1:${actualPort}` || hostHeader === `localhost:${actualPort}`;
  }

  /** Origin, when sent, has to be the page's own: the same scheme, name and port the request used. */
  function originAllowed(originHeader, hostHeader) {
    return originHeader === undefined || originHeader === `http://${hostHeader}`;
  }

  async function handleChange(request, response) {
    const contentType = String(request.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    if (contentType !== 'application/json') {
      refuseRequest(response, 415, 'A change is sent as application/json.');
      return;
    }

    let body;
    try {
      body = await readBody(request, BODY_LIMIT);
    } catch (error) {
      if (error.tooLarge) {
        // The rest of the body is read and thrown away rather than left unread: closing a connection
        // with unread data makes the system reset it, and the client then never sees this answer.
        // Nothing of it is kept, so this costs no memory, and the connection closes afterwards.
        request.resume();
        send(response, 413, 'application/json; charset=utf-8',
          JSON.stringify({ error: `A change is at most ${BODY_LIMIT} bytes.` }), { Connection: 'close' });
      } else {
        refuseRequest(response, 400, 'The change could not be read.');
      }
      return;
    }

    let change;
    try {
      change = JSON.parse(body);
    } catch {
      refuseRequest(response, 400, 'The change is not valid JSON.');
      return;
    }

    const work = queue.then(() => {
      const before = JSON.parse(fs.readFileSync(data, 'utf8'));
      const after = applyChange(before, change);
      const text = serialise(after);
      writeAtomically(data, text);
      return text;
    });
    // The queue carries on after a refusal; only this request hears about it.
    queue = work.catch(() => {});

    try {
      const text = await work;
      log(`changed: ${JSON.stringify(change)}`);
      send(response, 200, 'application/json; charset=utf-8', text);
    } catch (error) {
      if (error instanceof ChangeRefused) {
        refuseRequest(response, 400, error.message);
      } else {
        log(`error: ${error.stack || error}`);
        refuseRequest(response, 500, `The matrix file could not be changed: ${error.message}`);
      }
    }
  }

  const server = http.createServer(async (request, response) => {
    const hostHeader = request.headers.host;
    if (!hostAllowed(hostHeader)) {
      refuseRequest(response, 403, 'This server answers only to 127.0.0.1 and localhost on its own port.');
      return;
    }
    if (!originAllowed(request.headers.origin, hostHeader)) {
      refuseRequest(response, 403, 'This server answers only to its own page.');
      return;
    }

    // Query strings are not used, so they are ignored rather than allowed to vary the path.
    const pathname = (request.url || '/').split('?')[0];

    if (pathname === '/change') {
      if (request.method !== 'POST') {
        refuseRequest(response, 405, 'A change is sent with POST.');
        return;
      }
      await handleChange(request, response);
      return;
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      refuseRequest(response, 405, 'Only GET, and POST to /change, are answered.');
      return;
    }

    if (pathname === '/matrix.json') {
      // Read on every request, so the page shows what is on disk now, including a hand edit.
      let text;
      try {
        text = fs.readFileSync(data, 'utf8');
      } catch (error) {
        refuseRequest(response, 500, `The matrix file could not be read: ${error.message}`);
        return;
      }
      // This header is how the page knows it is served by this server and may show its editing
      // controls; a copy opened from disk or served by anything else has no way to save a change.
      send(response, 200, 'application/json; charset=utf-8', request.method === 'HEAD' ? '' : text, {
        'X-Matrix-Editable': 'yes',
      });
      return;
    }

    const entry = Object.prototype.hasOwnProperty.call(FILES, pathname) ? FILES[pathname] : undefined;
    if (!entry) {
      refuseRequest(response, 404, 'There is nothing at this path.');
      return;
    }
    const content = fs.readFileSync(path.join(HERE, entry.file));
    send(response, 200, entry.type, request.method === 'HEAD' ? '' : content);
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, HOST, () => {
      actualPort = server.address().port;
      resolve({ server, port: actualPort, url: `http://${HOST}:${actualPort}/` });
    });
  });
}

/** The command line: `--port N` and `--data FILE`, and nothing else. */
export function parseArguments(argv) {
  const options = { port: DEFAULT_PORT, dataPath: path.join(HERE, 'matrix.json') };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const value = argv[index + 1];
    if (argument === '--port') {
      const port = Number(value);
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error(`--port takes a number from 1 to 65535, not ${value}.`);
      }
      options.port = port;
      index += 1;
    } else if (argument === '--data') {
      if (!value) throw new Error('--data takes the path of a matrix file.');
      options.dataPath = path.resolve(value);
      index += 1;
    } else {
      throw new Error(`Unknown argument ${argument}. Use --port N and --data FILE.`);
    }
  }
  return options;
}

// Run only when started as a program, so the tests can import startServer without starting one.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let options;
  try {
    options = parseArguments(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
  startServer({ ...options, log: (line) => console.log(line) }).then(
    ({ url }) => {
      console.log(`The release matrix is at ${url}`);
      console.log(`Changes are written to ${options.dataPath}`);
      console.log('Stop it with Ctrl+C.');
    },
    (error) => {
      console.error(`Could not start: ${error.message}`);
      process.exit(1);
    },
  );
}
