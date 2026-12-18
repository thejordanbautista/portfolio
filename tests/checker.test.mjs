import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check, rules } from '../tools/accessibility-checker/check.mjs';

const page = '<html lang="en"><title>Checkout</title>\n';

test('reports the original six rules with source locations', () => {
  const issues = check('<html><body>\n<img><a href="/"> </a><input id="a"><p id="a">');
  assert.deepEqual(
    issues.map((i) => i.rule),
    ['html-lang', 'page-title', 'img-alt', 'control-name', 'field-label', 'duplicate-id'],
  );
  assert.deepEqual([issues[2].line, issues[2].column], [2, 1]);
});

test('recognizes references, nested labels, image links and decorative images', () => {
  assert.deepEqual(
    check(
      page +
        `
    <input aria-labelledby="name"><span id="name">Name</span>
    <label for="qty">Count</label><input id="qty">
    <label>Price <input></label><img alt="">
    <a href="/"><img alt="Home"></a><button aria-label="Save"></button>
    <div hidden><button></button></div><script>"<img>"</script>`,
    ),
    [],
  );
});

test('flags empty names and placeholders without labels', () => {
  assert.deepEqual(
    check(
      page +
        '<button aria-label=" "><span aria-hidden="true">+</span></button>' +
        '<input placeholder="Email"><select aria-labelledby="missing"><option>1</option></select>',
    ).map((i) => i.rule),
    ['control-name', 'field-label', 'field-label', 'aria-reference'],
  );
});

test('CLI deduplicates inputs and distinguishes findings from invalid input', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'checker-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (...paths) =>
    spawnSync(process.execPath, ['tools/accessibility-checker/cli.mjs', '--json', ...paths], {
      encoding: 'utf8',
    });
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

test('catches broken associations, empty headings, unnamed frames and conflicting navigation', () => {
  const issues = check(
    page +
      `
    <main><h2> </h2><label for="wrong">Date</label><span id="wrong">Not an input</span>
    <iframe></iframe><button tabindex="2" aria-describedby="missing">Help</button></main>
    <section role="main"></section><main hidden></main>`,
  );
  assert.deepEqual(
    issues.map((i) => i.rule),
    ['heading-name', 'label-target', 'frame-name', 'positive-tabindex', 'aria-reference', 'multiple-main'],
  );
  assert.equal(issues[3].line, 4);
  assert.ok(issues[3].column > 15);
});

test('distinguishes excluded controls from deliberately hidden label text', () => {
  assert.deepEqual(
    check(
      page +
        `
    <span id="help" hidden>Help</span><button aria-labelledby="help"></button>
    <button><svg><title>Close</title></svg></button>
    <button><svg aria-label="Search"></svg></button>
    <div inert><input><img><iframe></iframe></div><iframe title="Directions"></iframe>`,
    ),
    [],
  );
  assert.deepEqual(
    check(page + '<label><select><option>Red</option></select></label><span role="button"></span>').map(
      (i) => i.rule,
    ),
    ['field-label', 'control-name'],
  );
});

test('stdin and SARIF preserve file, rule, and source position', () => {
  const run = (...args) =>
    spawnSync(process.execPath, ['tools/accessibility-checker/cli.mjs', ...args], {
      input: page + '<img>',
      encoding: 'utf8',
    });
  const output = run('--sarif', '-');
  assert.equal(output.status, 1);
  const report = JSON.parse(output.stdout);
  assert.equal(report.version, '2.1.0');
  const [runInfo] = report.runs;
  assert.equal(runInfo.tool.driver.rules.length, Object.keys(rules).length);
  assert.equal(runInfo.results[0].ruleId, 'img-alt');
  const location = runInfo.results[0].locations[0].physicalLocation;
  assert.equal(location.artifactLocation.uri, 'stdin.html');
  assert.equal(location.region.startLine, 2);
  assert.equal(run('--sarif', '--json', '-').status, 2);
  assert.equal(run('--rules').status, 0);
});

const scan = (html) => check(html, { fragment: true }).map((i) => i.rule);
test('fragment checks, named dialog and headings', () => {
  assert.deepEqual(scan('<dialog><div role="heading"></div><div role="img"></div></dialog>'), [
    'dialog-name',
    'heading-level',
    'heading-name',
    'graphic-name',
  ]);
  assert.deepEqual(
    scan(
      '<dialog aria-labelledby="title"><div role="heading" aria-level="2" id="title">Edit</div><svg role="img"><title>Settings</title></svg></dialog>',
    ),
    [],
  );
  assert.deepEqual(scan('<input aria-labelledby="text"><span id="text"><i hidden>name</i></span>'), [
    'field-label',
  ]);
  assert.deepEqual(
    scan('<button aria-labelledby="label"></button><span hidden id="label"><i hidden>Search</i></span>'),
    [],
  );
});

test('aria-hidden never cancels keyboard focus, but inert, hidden and disabled do', () => {
  assert.deepEqual(
    scan(
      '<div aria-hidden="true"><button>Focus</button><a href="/">Link</a><div tabindex="0"></div></div>',
    ),
    Array(3).fill('aria-hidden-focus'),
  );
  assert.deepEqual(
    scan(
      '<div aria-hidden="true"><button disabled></button><a href="/" tabindex="-1"></a><div inert><button></button></div><input type="hidden"></div><button style="display: none"></button>',
    ),
    [],
  );
  assert.deepEqual(
    scan('<fieldset disabled aria-hidden="true"><legend><input></legend><input></fieldset>'),
    ['aria-hidden-focus'],
  );
});

test('flags invalid states, broken references and nested actions', () => {
  assert.deepEqual(
    scan(
      '<a href="#"><button>Save</button></a><div role="switch" aria-controls="panel" aria-required="yes">Email</div>',
    ),
    ['nested-control', 'checked-state', 'aria-reference', 'aria-boolean'],
  );
  assert.deepEqual(
    scan(
      '<div role="switch" aria-checked="true" aria-controls="panel">Email</div><p id="panel">Panel</p><label><input type="checkbox" role="switch">Alert</label>',
    ),
    [],
  );
  assert.deepEqual(scan('<button aria-controls="yes no" aria-owns="yes">Show</button><p id="yes"></p>'), [
    'aria-reference',
  ]);
});

test('reports zoom limits, moving text and linked image maps', () => {
  assert.deepEqual(
    check(
      page +
        '<meta name="viewport" content="maximum-scale=1"><marquee>News</marquee><map><area href="/"></map>',
    ).map((x) => x.rule),
    ['viewport-zoom', 'moving-text', 'area-alt'],
  );
  assert.deepEqual(
    check(page + '<meta name="viewport" content="maximum-scale=2"><area href="/" alt="Home"><area>'),
    [],
  );
});

test('CLI options match programmatic filtering and reject unknown rules', () => {
  const cli = (...args) =>
    spawnSync(process.execPath, ['tools/accessibility-checker/cli.mjs', ...args, '-'], {
      input: '<img><input>',
      encoding: 'utf8',
    });
  const output = cli('--json', '--fragment', '--ignore', 'img-alt');
  assert.equal(output.status, 1);
  assert.deepEqual(
    JSON.parse(output.stdout).issues.map((i) => i.rule),
    ['field-label'],
  );
  assert.equal(cli('--fragment', '--ignore', 'img-alt,field-label').status, 0);
  assert.equal(cli('--ignore', 'made-up').status, 2);
  assert.throws(() => check('', { ignore: ['bad'] }), /Unknown/);
  assert.equal(cli('--sarif', '--fragment').status, 1);
});

test('scans deeply nested HTML without overflowing the call stack', () => {
  assert.deepEqual(scan('<div>'.repeat(4000) + '<img>'), ['img-alt']);
});

test('visible text remains usable as a voice command', () => {
  assert.deepEqual(scan('<button aria-label="Submit"><span>Save</span> changes</button>'), [
    'label-in-name',
  ]);
  assert.deepEqual(
    scan(
      '<a href="/" aria-label="Home page">Home <span aria-hidden="true">↗</span></a><button aria-label="Back">←</button>',
    ),
    [],
  );
});
