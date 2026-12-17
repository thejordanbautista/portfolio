# Accessibility Checker

A small command-line tool in development. It checks static HTML before deployment. This portfolio runs it against the entire export on every push to main.

## Try it

From the portfolio root with Node 22, run `npm ci` and `npm run build`. Then point the checker at an HTML file or a directory.

```sh
npm run check:a11y -- out
npm run --silent check:a11y -- --json out/index.html
node --test tests/checker.test.mjs
```

It caught a placeholder-only input in this site's guessing game. One line of output identified the exported page, line, column and fix.

```text
out/dev/pokedexle/index.html:2:2222 [field-label] Associate a label with this input.
```

The exit status is 0 for a clean scan, 1 for findings and 2 for an input error. Directory scans recursively include .html and .htm files and skip symbolic links. JSON output has a file count and an issues array.

## Scope

[parse5](https://github.com/inikulin/parse5) supplies the HTML tree and source locations. Six checks look for missing page titles, missing document languages, repeated IDs, missing image alt attributes, unnamed links or buttons, and unlabeled form fields. Empty image alt attributes are allowed for decorative art.

Name checks use common HTML and ARIA patterns. They can miss problems and flag valid pages, including names supplied by SVG or hidden reference text. Review findings in context. This tool cannot evaluate rendered CSS, keyboard interaction, JavaScript state, the quality of alternative text or WCAG conformance. The next milestone is a set of real-world naming fixtures and comparison against browser accessibility trees.
