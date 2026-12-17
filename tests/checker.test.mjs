import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check } from '../tools/accessibility-checker/check.mjs';

const page = '<html lang="en"><title>Checkout</title>\n';

test('reports all six rules with source locations', () => {
  const issues = check('<html><body>\n<img><a href="/"> </a><input id="a"><p id="a">');
  assert.deepEqual(issues.map(i => i.rule), [
    'html-lang', 'page-title', 'img-alt', 'control-name', 'field-label', 'duplicate-id',
  ]);
  assert.deepEqual([issues[2].line, issues[2].column], [2, 1]);
});

test('recognizes references, nested labels, image links and decorative images', () => {
  assert.deepEqual(check(page + `
    <input aria-labelledby="name"><span id="name">Name</span>
    <label for="qty">Count</label><input id="qty">
    <label>Price <input></label><img alt="">
    <a href="/"><img alt="Home"></a><button aria-label="Save"></button>
    <div hidden><button></button></div><script>"<img>"</script>`), []);
});

test('flags empty names and placeholders without labels', () => {
  assert.deepEqual(check(page + '<button aria-label=" "><span aria-hidden="true">+</span></button>' +
    '<input placeholder="Email"><select aria-labelledby="missing"><option>1</option></select>')
    .map(i => i.rule), ['control-name', 'field-label', 'field-label']);
});

test('CLI deduplicates inputs and distinguishes findings from invalid input', t => {
  const dir = mkdtempSync(join(tmpdir(), 'checker-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (...paths) => spawnSync(process.execPath,
    ['tools/accessibility-checker/cli.mjs', '--json', ...paths], { encoding: 'utf8' });
  const file = join(dir, 'index.html');
  assert.equal(run(dir).status, 2);
  assert.equal(run(file).status, 2);
  writeFileSync(file, page + '<img>');
  const result = run(dir, file);
  assert.equal(result.status, 1);
  assert.equal(JSON.parse(result.stdout).files, 1);
  assert.equal(JSON.parse(result.stdout).issues[0].rule, 'img-alt');
  writeFileSync(file, page);
  assert.equal(run(dir).status, 0);
});
