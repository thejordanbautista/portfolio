# Accessibility Checker

[Check HTML in your browser](https://jordanbautistalazo.com/accessibility-checker/) or run the same 23 rules from Node. The portfolio scans its static export before deployment. The first version caught a search field that used only a placeholder.

## Browser

Paste a snippet or open a local HTML file up to 512 KB. The editor sends the source to a local worker that parses it as text. It never renders the supplied markup. Choose **Full page** to include document language and title. Run with **Check HTML**, Control+Enter or Command+Enter. Select a finding to move to its source, edit it, then scan again. Download JSON for the current scan. Reports include source locations, filenames and referenced IDs.

## Command line

From the portfolio root with Node 22 or 24, run `npm ci` and `npm test`. For another project, pack this folder and install the tarball.

```sh
npm pack ./tools/accessibility-checker
npm install -D ./thejordanbautista-accessibility-checker-0.3.0.tgz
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
