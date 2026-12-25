# Rendered page scanner

[Website URL](https://jordanbautistalazo.com/accessibility-checker/#url) sends a POST to `/scan` with a JSON body such as `{"url":"https://example.org/","view":"mobile"}`. The only other view is `desktop`. The HTML editor, CLI and VS Code extension work independently of this service.

The Pages Function uses [Cloudflare Browser Run](https://developers.cloudflare.com/browser-run/script/) and Puppeteer. The build embeds the unchanged [axe-core 4.14.1 distribution](https://www.npmjs.com/package/axe-core/v/4.14.1) under [MPL 2.0](https://www.mozilla.org/MPL/2.0/). The browser runs the checks in an isolated JavaScript world in the main frame. It waits for DOMContentLoaded and up to 3.5 seconds for network activity to settle. Mobile uses a narrow viewport and touch emulation. It does not reproduce a particular phone or OS.

## Boundaries

- The form and service validate the URL independently. They exclude credentials, explicit IP addresses, local hostnames, custom ports, query strings and fragments. Subresource requests can include query strings.
- Request interception restricts page loads to HTTPS GET requests, up to six main navigations and 240 requests. The scanner skips frames and media. Name checks alone cannot verify DNS destinations. Keep the scanner in a disposable remote browser without private network access or credentials.
- The scan stops above 12,000 DOM elements or after a 25-second script timeout. The function closes the remote session in a finally block when a session ID is available. Canceling in the UI stops waiting for the result. The remote scan may still finish.
- Responses use no-store. The app has no report database. Downloaded reports contain the final address, timestamp, viewport, axe version, pass count, failed and incomplete rules and sample selectors. Review them before sharing.
- The production origin is checked on the server. This limits cross-origin browser requests but provides no authentication. A per-instance cooldown supplements [Cloudflare account quotas](https://developers.cloudflare.com/browser-run/limits/). On the free plan, budget 10 browser minutes per day and 20 seconds between launches. Review quota controls before switching to paid usage.

## Build and deploy

Run the following from the portfolio root with Node 22 or 24. The handler tests use a simulated browser and require no account.

```sh
node --test tests/rendered.test.mjs
cd tools/accessibility-checker/rendered
npm ci
npm run build
node --check dist/_worker.js
```

GitHub Pages deploys the UI only. Deploy scanner changes separately from this folder using an authenticated Wrangler CLI with access to the configured Cloudflare Pages project.

```sh
wrangler pages deploy dist --project-name jb-html-checker-api --branch main
```

When self-hosting, update the project name in the configuration and command, the allowed origin in `worker.mjs` and the endpoint in `src/components/WebsiteCheck.js`. Use a Pages project with the BROWSER binding enabled. The production service rejects requests from localhost.

To verify a deployment, run the live form on a public page you control. Try a button inserted by a script and text that changes to light gray on white only below 500 px. Expect a button-name failure at both sizes and color-contrast only at mobile size. Verify that invalid addresses make no network request.
