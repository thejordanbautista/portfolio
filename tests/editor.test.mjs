import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../tools/accessibility-checker/vscode/analyze.mjs';

const ids = (text, options) => analyze(text, options).issues.map(i => i.rule);

test('editor distinguishes pages from snippets and respects overrides', () => {
  assert.deepEqual(ids('  <!-- demo -->\n<!DOCTYPE html><img>'), ['html-lang', 'page-title', 'img-alt']);
  assert.deepEqual(ids('<!-- <html> --><button></button>'), ['control-name']);
  assert.deepEqual(ids('<html><img>', {mode: 'fragment'}), ['img-alt']);
  assert.deepEqual(ids('<img>', {mode: 'page', ignore: ['img-alt']}), ['html-lang', 'page-title']);
  assert.ok(analyze('', {ignore: ['not-a-rule']}).note);
});

test('editor reports limits explicitly and counts UTF-8 bytes', () => {
  assert.equal(analyze('<img>'.repeat(201)).issues.length, 200);
  assert.match(analyze('<img>'.repeat(201)).note, /200 of 201/);
  assert.match(analyze('🎨'.repeat(132000)).note, /Skipped/);
});
