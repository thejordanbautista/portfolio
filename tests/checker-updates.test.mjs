import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, writeLabel } from '../tools/accessibility-checker/check.mjs';
import { analyze } from '../tools/accessibility-checker/vscode/analyze.mjs';

const scan = (source) => check(source, { fragment: true, fixes: true });
const ids = (source) => scan(source).map((i) => i.rule);
const apply = (source, edit) => source.slice(0, edit.start) + edit.text + source.slice(edit.end);

test('inline contrast uses the unrounded threshold and fixes only the color token', () => {
  const input = '🎨\r\n<p style="background:#fff; color:#ccc; COLOR: #777 !important; color:black">Text</p>';
  const [issue] = scan(input);
  assert.equal(issue.rule, 'text-contrast');
  assert.equal(issue.line, 2);
  assert.equal(issue.contrast.minimum, 4.5);
  assert.equal(issue.contrast.ratio, 4.47);
  assert.ok(issue.contrast.suggestedRatio >= 4.5);
  assert.equal(apply(input, issue.edit), input.replace('#777', '#767676'));
  assert.deepEqual(scan(apply(input, issue.edit)), []);
  assert.deepEqual(analyze(input).issues, [issue]);
  assert.equal(check(input, { fragment: true })[0].edit, undefined);
  assert.deepEqual(check(input, { fragment: true, ignore: ['text-contrast'] }), []);
});

test('large type, inherited paints and uncertain backgrounds', () => {
  const text = (style) => '<p style="background:white;color:rgb(128,128,128);' + style + '">Text</p>';
  assert.deepEqual(ids(text('font-size:24px')), []);
  assert.deepEqual(ids(text('font-size:14pt;font-weight:bold')), []);
  assert.deepEqual(ids(text('font-size:14pt')), ['text-contrast']);
  const [nested] = scan('<section style="background:#000;color:#333"><span>Help</span></section>');
  assert.equal(nested.contrast.background, '#000000');
  assert.equal(nested.edit, undefined);
  const [entity] = scan('<b style="color:&#35;ccc;background:#fff">A</b>');
  assert.equal(entity.edit, undefined);
  for (const extra of [
    'opacity:.5',
    'background-image:url(logo.svg)',
    'background:linear-gradient(red, blue)',
    'font-size:2em',
    'display:none',
    'color:var(--ink)',
    'background:transparent',
    'color:#fff9',
  ])
    assert.deepEqual(ids(text(extra)), [], extra);
  assert.deepEqual(
    ids(
      '<p style="color:red">Red</p><button disabled style="background:white;color:#fff"><span>Go</span></button>',
    ),
    [],
  );
});

test('suggestions pass on light, dark and mid-tone backgrounds after quantization', () => {
  for (const fg of ['#333', '#fff', '#c0441e', '#84BCAA', '#aaa', '#aaaacc', 'rgb(0 0 0)']) {
    for (const bg of ['#000', '#777', '#fff', '#b34', '#041a23']) {
      const source = '<p style="background-color:' + bg + ';color:' + fg + '">Hi</p>';
      const [issue] = scan(source);
      if (issue) assert.deepEqual(scan(apply(source, issue.edit)), [], source);
    }
  }
});

test('header IDs are scoped to the same table and exclude self references', () => {
  const html = '<table><tr><th id="cost" scope="column">Cost</th><td headers="cost">$5</td></tr></table>';
  const [issue] = scan(html);
  assert.equal(issue.rule, 'table-scope');
  assert.deepEqual(scan(apply(html, issue.edit)), []);
  assert.deepEqual(
    ids(
      '<table><tr><th id="x" headers="x">Title</th><td headers="x"><table><tr><td headers="x">1</td></tr></table></td></tr></table>',
    ),
    ['table-headers', 'table-headers'],
  );
  assert.deepEqual(ids('<table><tr><td id="x"></td><td headers="x missing"></td></tr></table>'), [
    'table-headers',
  ]);
});

test('ARIA range values, token states, named disclosures and explicit labels', () => {
  assert.deepEqual(ids('<div role="slider" aria-label="Size" aria-valuenow="140"></div>'), ['range-value']);
  assert.deepEqual(
    ids('<div role="slider" aria-label="Size" aria-valuemin="1" aria-valuemax="0" aria-valuenow="0"></div>'),
    ['range-value'],
  );
  assert.deepEqual(
    ids(
      '<progress aria-label="Loading"></progress><input type="range" aria-label="Size" role="slider"><div role="progressbar" aria-label="Loading"></div>',
    ),
    [],
  );
  assert.deepEqual(
    ids(
      '<button aria-expanded="maybe" aria-pressed="mixed">More</button><details><summary></summary></details>',
    ),
    ['aria-token', 'summary-name'],
  );
  assert.deepEqual(ids('<label for="x">Name</label><input id="x" aria-label="Address">'), ['label-in-name']);
  assert.deepEqual(ids('<label>City <input aria-label="City name"></label>'), []);
  assert.deepEqual(ids('<label>City <input><input aria-label="State"></label>'), ['label-conflict']);
});

test('prompts escape user text, preserve source and avoid wrapping existing labels', () => {
  const source = '<!-- 🎨 -->\r\n<input placeholder="Name">';
  const [i] = scan(source);
  const edited = apply(source, writeLabel(source, i.prompt, 'First & <last>'));
  assert.equal(edited, '<!-- 🎨 -->\r\n<label>First &amp; &lt;last&gt; <input placeholder="Name"></label>');
  assert.deepEqual(scan(edited), []);
  assert.equal(scan('<label><input></label>')[0].prompt, undefined);
  assert.throws(() => writeLabel(source, i.prompt, '  '));
  const img = '<img src="postcard.jpg">';
  assert.equal(
    apply(img, writeLabel(img, scan(img)[0].prompt, '" onload="x')),
    '<img alt="&quot; onload=&quot;x" src="postcard.jpg">',
  );
});
