import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  stations, lines, letters, initial, interpret, results, serialize, restore, near, miles,
} from '../src/metro/model.mjs';

test('all stations reference routes with usable geometry', () => {
  assert.equal(stations.length, 110);
  assert.equal(new Set(stations.map(s => s.id)).size, stations.length);
  assert.deepEqual(Object.keys(lines).sort(), letters);
  for (const s of stations) {
    assert.ok(s.name && s.lines && s.point.every(Number.isFinite));
    for (const l of s.lines) assert.ok(lines[l].length > 2);
  }
});

test('line and interchange commands include shared stations only once', () => {
  const east = interpret(initial, 'Show the E Line');
  assert.equal(results(east).length, 29);
  const both = interpret(east, 'Show A and E');
  assert.equal(both.routes, 'AE');
  assert.equal(results(both).filter(s => s.name === 'Pico').length, 1);
  assert.equal(results(interpret(both, 'Show transfers')).length, 14);
  assert.equal(interpret(both, 'reset'), initial);
});

test('search and radius use actual coordinates with closest stations first', () => {
  const view = interpret(initial, 'within 2 miles of USC');
  assert.equal(results(view).length, 8);
  const distances = results(view).map(s => miles(s.point, view.pin));
  assert.equal(distances[0], 0);
  assert.ok(distances.every((d, i) => d <= 2 && (!i || distances[i-1] <= d)));
  assert.equal(results(near(initial, [33.71, -118.52], 1)).length, 0);
  assert.equal(interpret(initial, 'Union Station').selected, '80214S');
  assert.equal(interpret(initial, 'Near Atlantis'), null);
  assert.equal(interpret(initial, 'within 80 miles of USC'), null);
});

test('color commands are reversible and never change earlier views', () => {
  const before = interpret(initial, 'E line');
  const after = interpret(before, 'color E teal');
  assert.equal(after.paint.E, '#00827d');
  assert.deepEqual(before.paint, {});
  assert.equal(interpret(before, 'color E ultraviolet'), null);
  assert.equal(interpret(before, 'color E constructor'), null);
});

test('shared links round trip supported edits and ignore malformed state', () => {
  const colored = interpret(initial, 'color E teal');
  for (const cmd of ['near USC', 'A and E', 'Show transfers', '7th Street', 'all']) {
    const view = interpret(colored, cmd);
    assert.deepEqual(restore(serialize(view)), view);
  }
  assert.deepEqual(restore('?station=none&A=123456&near=0,0,999&lines=Z'), initial);
});

test('the demo leads Projects and ships its own map and a return route', () => {
  const html = page => readFileSync(new URL('../out/' + page + 'index.html', import.meta.url), 'utf8');
  assert.match(html(''), /<h3>Projects<\/h3><ul><li><a href="\/drop-the-map\/"/);
  const demo = html('drop-the-map/');
  assert.match(demo, /href="\/#projects"/);
  assert.match(demo, /<title[^>]*>Drop The Map/);
  assert.ok(existsSync(new URL('../out/drop-the-map/basin.svg', import.meta.url)));
});
