#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { check } from './check.mjs';

const usage = 'Usage: npm run check:a11y -- [--json] <html-file-or-directory> ...';
const args = process.argv.slice(2);
const json = args.includes('--json');
const paths = args.filter(arg => arg !== '--json');

function* files(path) {
  const entries = readdirSync(path, { withFileTypes: true });
  for (const entry of entries) {
    const file = join(path, entry.name);
    if (entry.isDirectory()) yield* files(file);
    if (entry.isFile() && /\.html?$/i.test(file)) yield file;
  }
}

function run() {
  if (paths.includes('--help')) return console.log(usage);
  if (!paths.length || paths.some(path => path.startsWith('-'))) throw new Error(usage);
  const inputs = new Map();
  for (const path of paths) {
    const matches = statSync(path).isDirectory() ? [...files(path)] : [path];
    if (!matches.length) throw new Error('No HTML files in ' + path);
    for (const file of matches) inputs.set(resolve(file), file);
  }
  const issues = [];
  for (const file of inputs.values()) {
    for (const issue of check(readFileSync(file, 'utf8'))) issues.push({ file, ...issue });
  }
  if (json) console.log(JSON.stringify({ files: inputs.size, issues }));
  else {
    for (const i of issues) console.log(`${i.file}:${i.line}:${i.column} [${i.rule}] ${i.message}`);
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
