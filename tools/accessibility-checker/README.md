# Accessibility Checker

Run twelve static HTML checks from the command line or a Node application. This portfolio runs the scanner before deployment. The first version caught a guessing-game field with only a placeholder.

## Use from the portfolio

With Node 22 or 24, run `npm ci` and `npm run build` at the repository root.

```sh
npm run check:a11y -- out
npm run --silent check:a11y -- --json out/index.html
npm run --silent check:a11y -- --sarif out > findings.sarif
node --test tests/checker.test.mjs
```

## Use in another project

Pack the folder locally with `npm pack ./tools/accessibility-checker`. Install the resulting archive as a development dependency in another project.

```sh
npm install -D ./thejordanbautista-accessibility-checker-0.2.0.tgz
npx check-html-a11y --rules
npx check-html-a11y dist
printf '<html lang="en"><title>Demo</title><img>' | npx check-html-a11y --json -
```

The scanner accepts a file, directory, multiple inputs or standard input. Directory scans skip symlinks, node_modules and .git. The exit status is 0 for a clean scan, 1 for findings and 2 for invalid input. Text output includes line and column. JSON has a file count and issues array. SARIF 2.1.0 reports include rule descriptions and source locations.

```js
import { check, rules } from '@thejordanbautista/accessibility-checker';
const findings = check(html);
```

## Scope

The scanner checks document language, page title, ID uniqueness, image alt attributes, control names, form labels, label targets, ARIA naming and description references, heading names, frame names, positive tab order and multiple main landmarks.

Use the results as review prompts. The [parse5](https://github.com/inikulin/parse5) tree is static. Script-created targets, computed visibility, custom elements and complex naming rules can produce false positives or omissions. Check focus, keyboard interaction, contrast, meaningful labels and rendered behavior separately. A clean scan does not establish conformance.
