# Accessibility Checker

Catch missing labels, unnamed controls and broken ARIA references while you write HTML. One set of 23 checks runs locally in VS Code, in the browser and in CI.

**[Try the example](https://jordanbautistalazo.com/accessibility-checker/)** · [Download for VS Code](https://jordanbautistalazo.com/downloads/accessibility-checker.vsix) · [Use the CLI](#command-line) · [Read the rules](check.mjs)

![A placeholder-only input triggers field-label. Wrapping the input in an Email label resolves the warning.](preview.svg)

## VS Code

1. [Download the VSIX](https://jordanbautistalazo.com/downloads/accessibility-checker.vsix) for desktop VS Code 1.90 or newer. [Verify the SHA-256 checksum](https://jordanbautistalazo.com/downloads/accessibility-checker.vsix.sha256) if desired.
2. Open the Command Palette and choose **Extensions: Install from VSIX…**. Select the downloaded file.
3. Open an HTML file, type `<button></button>` and press **F8**. Add the text `Save` between the tags and the warning clears.

The extension checks open HTML files after a short pause. Quick Fix can restore natural tab order or mark a purely decorative image with empty alt text. Only use the latter when an image conveys no information. No accounts, telemetry or source uploads. Download a fresh VSIX to update.

[Settings, limits and supported files](vscode/README.md) · [Extension source](vscode/extension.mjs)

## Browser

Paste a snippet or open a local HTML file up to 512 KB. The editor sends the source to a local worker that parses it as text. It never renders the supplied markup. Choose **Full page** to include document language and title. Run with **Check HTML**, Control+Enter or Command+Enter. Select a finding to move to its source, edit it, then scan again. Download JSON for the current scan. Reports include source locations, filenames and referenced IDs.

## Command line

From the portfolio root with Node 22 or 24, run `npm ci` and `npm test`. For another project, pack this folder, then install the resulting tarball from the target project.

```sh
npm pack ./tools/accessibility-checker
npm install -D /path/to/thejordanbautista-accessibility-checker-0.3.0.tgz
npx check-html-a11y --rules
npx check-html-a11y dist
npx check-html-a11y --json index.html about.html
npx check-html-a11y --sarif out > findings.sarif
printf '<button></button>' | npx check-html-a11y --fragment -
```

Use `--ignore rule-id,another-rule` for specific checks. Unknown names fail the command. Directory scans skip symlinks, node_modules and .git. The process exits with 0 for a clean scan, 1 for findings or 2 for invalid input. Text, JSON and SARIF 2.1.0 include line and column. The JSON format is `{files, issues}`.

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
- ARIA references, boolean attributes and checked states.

These are review prompts. The parse5 tree cannot determine keyboard behavior, computed styles, live DOM changes, accurate names for every custom widget, or whether a description is meaningful. Snippet mode treats references outside the snippet as missing. Check rendered behavior, color contrast, keyboard order, screen readers and copy manually. A clean scan does not establish conformance.

See [W3C guidance on evaluation](https://www.w3.org/WAI/test-evaluate/), [focus inside aria-hidden content](https://www.w3.org/WAI/standards-guidelines/act/rules/6cfa84/) and [WAI-ARIA roles and states](https://www.w3.org/TR/wai-aria-1.2/).

## Build and verify

From the [repository root](https://github.com/thejordanbautista/portfolio) with Node 22 or 24, run the following commands.

```sh
npm ci
node --test tests/checker.test.mjs tests/editor.test.mjs
cd tools/accessibility-checker/vscode
npm ci
npm run package
```

The installer is written to `dist/accessibility-checker.vsix`. The [Pages workflow](../../.github/workflows/deploy.yml) builds this file from source and publishes its checksum alongside it. [The editor smoke test](vscode/test-host.cjs) runs in a VS Code Extension Development Host with the extension installed. Run `npm test` from the repository root for the full static export and checks.

For an incorrect finding, [open an issue](https://github.com/thejordanbautista/portfolio/issues/new) with the rule ID, a minimal HTML example free of personal data, where you ran it and what you expected.
