#!/usr/bin/env node
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { check, rules } from './check.mjs';
import { sarif } from './reports.mjs';

const usage =
  'Usage: check-html-a11y [--fragment] [--ignore rule,...] [--json | --sarif] <file | directory | -> ...';
const args = process.argv.slice(2);
function* files(path) {
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    const file = join(path, entry.name);
    if (entry.isDirectory() && !['node_modules', '.git'].includes(entry.name)) yield* files(file);
    if (entry.isFile() && /\.html?$/i.test(file)) yield file;
  }
}

function run() {
  const formats = [],
    paths = [],
    ignore = [];
  let fragment = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--fragment') fragment = true;
    else if (arg === '--ignore') {
      const ids = (args[++i] ?? '').split(',');
      if (ids.some((id) => !Object.hasOwn(rules, id)))
        throw new Error('Unknown rule. Use --rules to see available checks.');
      ignore.push(...ids);
    } else if (['--json', '--sarif'].includes(arg)) formats.push(arg);
    else paths.push(arg);
  }
  if (paths.includes('--help'))
    return console.log(
      usage +
        '\nUse - for stdin. Use --rules to list checks. --fragment skips the title and html language checks.',
    );
  if (paths.length === 1 && paths[0] === '--rules') {
    for (const [id, message] of Object.entries(rules)) console.log(id + '  ' + message);
    return;
  }
  if (formats.length > 1 || !paths.length || paths.some((path) => path !== '-' && path.startsWith('-'))) {
    throw new Error(usage);
  }
  const inputs = new Map();
  for (const path of paths) {
    if (path === '-') {
      inputs.set(0, '<stdin>');
      continue;
    }
    const stat = lstatSync(path);
    if (!stat.isDirectory() && !stat.isFile()) throw new Error('Expected a file or directory: ' + path);
    const matches = stat.isDirectory() ? [...files(path)].sort() : [path];
    if (!matches.length) throw new Error('No HTML files in ' + path);
    for (const file of matches) inputs.set(resolve(file), file);
  }
  const issues = [];
  for (const [source, file] of inputs) {
    for (const issue of check(readFileSync(source, 'utf8'), { fragment, ignore }))
      issues.push({ file, ...issue });
  }
  if (formats[0] === '--json') console.log(JSON.stringify({ files: inputs.size, issues }));
  else if (formats[0] === '--sarif') console.log(JSON.stringify(sarif(issues)));
  else {
    for (const i of issues)
      console.log(
        `${i.file}:${i.line}:${i.column} [${i.rule}] ${i.message}`.replace(/[\x00-\x1f\x7f-\x9f]/g, ' '),
      );
    console.log(`Checked ${inputs.size} HTML file(s), found ${issues.length} issue(s).`);
  }
  if (issues.length) process.exitCode = 1;
}

try {
  run();
} catch (err) {
  console.error(err.message);
  process.exitCode = 2;
}
