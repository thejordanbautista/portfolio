# Accessibility Checker

Check HTML as you type, see how a color change affects contrast, and fix labels without leaving the editor. The same 30 checks run locally in VS Code, the browser and CI.

**[Scan a website](https://jordanbautistalazo.com/accessibility-checker/#url)** · **[Try the example](https://jordanbautistalazo.com/accessibility-checker/)** · [Download for VS Code](https://jordanbautistalazo.com/downloads/accessibility-checker.vsix) · [Use the CLI](#command-line) · [Read the rules](check.mjs)

![A placeholder-only input triggers field-label. Wrapping the input in an Email label resolves the warning.](preview.svg)

## VS Code

1. [Download the VSIX](https://jordanbautistalazo.com/downloads/accessibility-checker.vsix) for desktop VS Code 1.90 or newer. [Verify the SHA-256 checksum](https://jordanbautistalazo.com/downloads/accessibility-checker.vsix.sha256) if desired.
2. Open the Command Palette and choose **Extensions: Install from VSIX…**. Select the downloaded file.
3. Open an HTML file, type `<button></button>` and press **F8**. Add the text `Save` between the tags and the warning clears.

The extension checks open HTML files after a short pause. Quick Fix offers suggested text colors, natural tab order and corrections for `scope="column"`. For supported elements you can supply an accessible name, visible input label, frame title or image description. Mark an image decorative only if it conveys no information. No accounts, telemetry or source uploads. Download a fresh VSIX to update.

[Settings, limits and supported files](vscode/README.md) · [Extension source](vscode/extension.mjs)

## Website URL

Enter a public HTTPS address and choose desktop (1440 × 900) or mobile (390 × 844). A fresh Cloudflare browser opens the page, allows JavaScript to run, then checks the rendered document using [axe-core](https://github.com/dequelabs/axe-core). A rule can fail for several elements. Expand it for selectors, explanations and WCAG criteria. **Needs review** lists inconclusive checks, such as text over an image. JSON includes counts and up to five examples per rule.

Only submit public pages. Cloudflare receives the URL and viewport. Omit sign-in links, private paths, query strings and fragments. The scanner does not use your browser cookies, click through dialogs, crawl links or inspect embedded frames. Delayed content, blocked resources and bot protection can change the result. Check focus order, keyboard interactions and screen reader output yourself.

[Deployment, limits and data flow](rendered/README.md)

## Local HTML editor

Paste a snippet or open a local HTML file up to 512 KB. The editor sends the source to a local worker that parses it as text. It never renders the supplied markup. Choose **Full page** to include document language and title. Checks run after a short pause. Use **Check HTML**, Control+Enter or Command+Enter to run immediately. Select a finding to jump to the source. Try **Apply color** on the example, then **Undo fix** to compare. Write the description or label yourself when prompted. **Save HTML** downloads an edited copy. Undo keeps the last ten assisted edits until you type, load another file or change mode. Download JSON for the current scan. Reports include source locations, filenames and referenced IDs.

## How contrast works

Try this snippet in the playground or VS Code.

```html
<p style="color:#777; background:white">Next appointment</p>
```

The text falls just below 4.5 to 1. The suggested foreground is `#767676`. The checker compares unrounded ratios and tests the final 8-bit color. It searches toward black and white, then offers the smaller RGB change. Ratios displayed in the report are truncated to two decimals.

The [WCAG contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) uses 4.5 to 1 for regular text and 3 to 1 for large text. The checker assumes 16px normal text unless it recognizes an inline size in px or pt. It uses the large-text threshold from 24px, or 14pt at bold weight, and conservatively treats unsized headings as large.

Both colors must be known. The checker handles simple inline inheritance, three- and six-digit hex, integer RGB and a small set of named colors. It skips uncertain combinations such as opacity, gradients and variables. A quick fix is offered only for a directly assigned color with an unambiguous source range. Check the actual page for stylesheet overrides, background images, changing states and rendered fonts.

## Command line

From the portfolio root with Node 22 or 24, run `npm ci` and `npm test`. For another project, pack this folder, then install the resulting tarball from the target project.

```sh
npm pack ./tools/accessibility-checker
npm install -D /path/to/thejordanbautista-accessibility-checker-0.4.0.tgz
npx check-html-a11y --rules
npx check-html-a11y dist
npx check-html-a11y --json index.html about.html
npx check-html-a11y --sarif out > findings.sarif
printf '<button></button>' | npx check-html-a11y --fragment -
```

Use `--ignore rule-id,another-rule` for specific checks. Unknown names fail the command. Directory scans skip symlinks, node_modules and .git. The process exits with 0 for a clean scan, 1 for findings or 2 for invalid input. Text, JSON and SARIF 2.1.0 include line and column. The JSON format is `{files, issues}`. A `text-contrast` issue also includes a `contrast` object with the foreground, background, minimum ratio, measured ratio and suggested color and ratio.

```js
import {check, rules} from '@thejordanbautista/accessibility-checker';
const issues = check('<button></button>', {fragment: true});
const report = check(documentHtml, {ignore: ['positive-tabindex']});
```

## Coverage

- Document language and title, duplicate IDs, main landmarks and viewport zoom.
- Image alternatives, image-map links, graphic names, frame and dialog names.
- Control names, labels, targets, visible label mismatches, heading names and levels.
- Positive tab indices, keyboard focus under aria-hidden, nested controls and moving text.
- ARIA references, token values, range bounds, boolean attributes and checked states.
- Table header references within the correct table, header scopes and disclosure summaries.
- Conflicting label associations and inline text contrast.

These are review prompts. The parse5 tree cannot determine keyboard behavior, computed styles, live DOM changes, accurate names for every custom widget, or whether a description is meaningful. Snippet mode treats references outside the snippet as missing. Check rendered behavior, color contrast, keyboard order, screen readers and copy manually. A clean scan does not establish conformance.

See [W3C guidance on evaluation](https://www.w3.org/WAI/test-evaluate/), [focus inside aria-hidden content](https://www.w3.org/WAI/standards-guidelines/act/rules/6cfa84/) and [WAI-ARIA roles and states](https://www.w3.org/TR/wai-aria-1.2/).

## Build and verify

From the [repository root](https://github.com/thejordanbautista/portfolio) with Node 22 or 24, run the following commands.

```sh
npm ci
node --test tests/checker*.test.mjs tests/editor.test.mjs
cd tools/accessibility-checker/vscode
npm ci
npm run package
```

The installer is written to `dist/accessibility-checker.vsix`. The [Pages workflow](../../.github/workflows/deploy.yml) builds this file from source and publishes its checksum alongside it. [The editor smoke test](vscode/test-host.cjs) runs in a VS Code Extension Development Host with the extension installed. Run `npm test` from the repository root for the full static export and checks.

For an incorrect finding, [open an issue](https://github.com/thejordanbautista/portfolio/issues/new) with the rule ID, a minimal HTML example free of personal data, where you ran it and what you expected.
