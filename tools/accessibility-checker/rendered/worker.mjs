import { publicUrl } from './policy.mjs';

const origin = 'https://jordanbautistalazo.com';
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};
const errors = {
  redirect: 'The page redirected outside the supported public HTTPS URLs.',
  load: 'Could not open this page. Check the address and whether the site allows automated browsers.',
  challenge: 'The site showed a browser verification screen. Try another public page.',
  format: 'Choose an HTML page instead of a file or download.',
  empty: 'No rendered content appeared. Try another page.',
  large: 'This page is too large to check. Try a smaller page.',
};
const busy =
  'The shared browser is busy. Wait 20 seconds and try again. If the daily limit is reached, try tomorrow.';
const fail = (status, error) => Response.json({ error }, { status, headers });
let nextLaunch = 0;

export async function handle(request, browser, script) {
  if (new URL(request.url).pathname !== '/scan' || request.headers.get('Origin') !== origin)
    return new Response(null, { status: 404 });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return fail(405, 'Use POST.');
  if (request.headers.get('content-type') !== 'application/json') return fail(415, 'Send JSON.');
  const length = Number(request.headers.get('content-length'));
  if (!(length > 0 && length <= 4096)) return fail(413, 'Enter a shorter URL.');
  const body = await request.json().catch(() => null);
  const url = publicUrl(body?.url);
  if (!url || !['desktop', 'mobile'].includes(body?.view))
    return fail(400, 'Choose a public HTTPS page and a screen size.');
  const viewport =
    body.view === 'mobile'
      ? { width: 390, height: 844, isMobile: true, hasTouch: true }
      : { width: 1440, height: 900 };
  // Best-effort throttle per isolate, in addition to account-wide browser quotas.
  if (Date.now() < nextLaunch) return fail(429, busy);
  nextLaunch = Date.now() + 20000;
  let id;
  try {
    const code = script.replace('__INPUT__', () => JSON.stringify({ url, viewport }));
    const response = await browser.script(code, { library: 'puppeteer', timeout: 25000, keepAlive: 10000 });
    id = response.headers.get('cf-browser-session-id');
    if (response.status === 429) return fail(429, busy);
    if (response.status === 408) return fail(504, 'The scan took too long. Try a smaller page.');
    if (!response.ok) return fail(502, 'The browser could not complete this scan. Try another page.');
    const { result } = await response.json();
    if (result?.error) return fail(422, errors[result.error] || errors.load);
    if (!Array.isArray(result?.violations) || !Array.isArray(result.review) || !publicUrl(result.url))
      return fail(502, errors.load);
    return Response.json(result, { headers });
  } catch {
    return fail(503, 'The browser service is unavailable. Try again later.');
  } finally {
    if (id) await browser.closeSession(id).catch(() => {});
  }
}
