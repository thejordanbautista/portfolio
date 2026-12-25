import assert from 'node:assert/strict';
import test from 'node:test';
import { publicUrl } from '../tools/accessibility-checker/rendered/policy.mjs';
import { handle } from '../tools/accessibility-checker/rendered/worker.mjs';
import { scan } from '../tools/accessibility-checker/rendered/scan.mjs';

const origin = 'https://jordanbautistalazo.com';
const endpoint = 'https://checker.example.org/scan';
const valid = { url: 'example.org/products', view: 'mobile' };

function makeRequest(data = valid, headers = {}) {
  const body = JSON.stringify(data);
  return new Request(endpoint, {
    method: 'POST',
    headers: {
      Origin: origin,
      'Content-Type': 'application/json',
      'Content-Length': String(Buffer.byteLength(body)),
      ...headers,
    },
    body,
  });
}

test('normalizes public pages and permits CDN query strings only on subresources', () => {
  assert.equal(publicUrl(' Example.org/About '), 'https://example.org/About');
  assert.equal(publicUrl('https://cdn.example.org/main.js?v=1', true), 'https://cdn.example.org/main.js?v=1');
  for (const input of [
    'http://example.org',
    'https://example.org:8080',
    'ftp://foo.org',
    'file:///foo.html',
    'user:password@example.org',
    'https://a:b@example.org',
    'example.org/?token=x',
    'example.org/#secret',
    'localhost',
    'name.local',
    'dev.internal',
    'https://a.localhost',
    '127.0.0.1',
    '2130706433',
    '0x7f000001',
    '[::1]',
    '169.254.169.254',
    '10.1.1.1',
    'example.org/' + 'a'.repeat(2048),
    null,
    {},
    'bad address',
  ]) {
    assert.equal(publicUrl(input), null, String(input));
  }
});

test('preflight, origin, body size, address and screen are checked before browser allocation', async () => {
  const preflight = await handle(new Request(endpoint, { method: 'OPTIONS', headers: { Origin: origin } }));
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), origin);
  for (const [request, status] of [
    [makeRequest(valid, { Origin: 'https://another.org' }), 404],
    [makeRequest(valid, { 'Content-Type': 'text/plain' }), 415],
    [makeRequest(valid, { 'Content-Length': '9000' }), 413],
    [makeRequest({ ...valid, url: 'localhost' }), 400],
    [makeRequest({ ...valid, view: 'other' }), 400],
  ])
    assert.equal((await handle(request)).status, status);
});

test('scan passes normalized JSON only, drops browser metadata and releases the session', async () => {
  const report = { url: 'https://example.org/products', violations: [], review: [] };
  let options, sent, closed;
  const browser = {
    script: async (code, config) => {
      options = config;
      sent = JSON.parse(code);
      return Response.json(
        { result: report, meta: { console: ['private log'] } },
        { headers: { 'cf-browser-session-id': 'sample' } },
      );
    },
    closeSession: async (id) => {
      closed = id;
    },
  };
  const response = await handle(
    makeRequest({ ...valid, html: 'private', script: 'extra' }),
    browser,
    '__INPUT__',
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), report);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(sent, {
    url: report.url,
    viewport: { width: 390, height: 844, isMobile: true, hasTouch: true },
  });
  assert.equal(options.timeout, 25000);
  assert.equal(closed, 'sample');
  assert.equal((await handle(makeRequest(), browser, '__INPUT__')).status, 429);
});

test('a blocked navigation, non-HTML file or challenge never gets a passing report', async () => {
  for (const [headers, error] of [
    [{ 'cf-mitigated': 'challenge' }, 'challenge'],
    [{ 'content-type': 'application/pdf' }, 'format'],
    [null, 'redirect'],
  ]) {
    const main = {};
    let onRequest,
      aborted = false;
    const page = {
      setViewport() {},
      setBypassServiceWorker() {},
      setRequestInterception() {},
      on(event, cb) {
        if (event === 'request') onRequest = cb;
      },
      mainFrame() {
        return main;
      },
      goto() {
        if (headers) return { headers: () => headers, ok: () => true };
        onRequest({
          isNavigationRequest: () => true,
          frame: () => main,
          method: () => 'GET',
          url: () => 'https://127.0.0.1/',
          resourceType: () => 'document',
          abort: async () => {
            aborted = true;
          },
        });
        throw new Error('blocked');
      },
    };
    assert.deepEqual(await scan(page, valid, publicUrl, ''), { error });
    if (!headers) assert.ok(aborted);
  }
});
