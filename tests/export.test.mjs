import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = name => readFileSync(new URL('../out/' + name, import.meta.url), 'utf8');
const home = read('index.html');
const domain = read('CNAME').trim();
const url = 'https://' + domain + '/';

test('the canonical address, sitemap, robots file and social preview agree', () => {
  assert.ok(home.includes('rel="canonical" href="' + url + '"'));
  assert.ok(home.includes('property="og:url" content="' + url + '"'));
  assert.ok(read('sitemap.xml').includes('<loc>' + url + '</loc>'));
  assert.ok(read('robots.txt').includes('Sitemap: ' + url + 'sitemap.xml'));
  const image = new URL(home.match(/property="og:image" content="([^"]+)"/)[1]);
  assert.equal(image.host, domain);
  assert.ok(read(image.pathname.slice(1)).length);
});

test('all section links resolve to unique destinations in the exported page', () => {
  const ids = [...home.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const [, id] of home.matchAll(/<a [^>]*href="#([^"]+)"/g)) {
    assert.ok(ids.includes(id), 'Missing #' + id);
  }
  for (const id of ['home', 'work', 'projects', 'about', 'contact']) {
    assert.ok(home.includes('href="#' + id + '"'));
  }
});

test('the portfolio is readable before hydration and has a direct contact route', () => {
  assert.ok(home.includes('<html lang="en"'));
  assert.equal([...home.matchAll(/<h1[ >]/g)].length, 1);
  assert.match(home, /<h1[^>]*>Jordan .*Bautista-Lazo/);
  assert.match(home, /href="mailto:[^"]+@[^"]+"/);
  assert.match(home, /<h3[^>]*>Experience<\/h3>/);
  assert.match(home, /<h3[^>]*>Projects<\/h3>/);
  assert.doesNotMatch(home, /open to work|looking for .*?roles|hire me/i);
});

test('the bottom navigation has four views and a separate resume link', () => {
  const nav = home.match(/<nav[^>]*aria-label="Main"[^>]*>(.*?)<\/nav>/s)?.[1];
  assert.ok(nav);
  const links = [...nav.matchAll(/<a [^>]*href="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(links.slice(0, 4), ['#home', '#about', '#work', '#contact']);
  assert.equal(links.length, 5);
  assert.match(links[4], /^https:\/\//);
  assert.match(nav, />Resume/);
});

test('About exports a caption and alternative text for each photo', () => {
  const about = home.match(/<section id="about".*?<\/section>/s)?.[0];
  assert.ok(about);
  const frames = [...about.matchAll(/<figure\b.*?<\/figure>/gs)];
  assert.ok(frames.length > 1);
  for (const [frame] of frames) {
    assert.match(frame, /<img [^>]*alt="[^"]+"/);
    assert.match(frame, /<figcaption>.*<p>[^<]+<\/p>/s);
  }
});

for (const route of ['index.html', 'accessibility-checker/index.html', 'dev/index.html', 'dev/pokedexle/index.html', '404.html']) {
  test(route + ' has resolvable local links, scripts, images and styles', () => {
    const html = read(route);
    for (const [, path] of html.matchAll(/\s(?:href|src)="(\/[^"]*)"/g)) {
      const clean = path.split(/[?#]/)[0];
      const file = clean.endsWith('/') ? clean + 'index.html' : clean;
      assert.ok(existsSync(new URL('../out' + file, import.meta.url)), 'Missing ' + file);
    }
    for (const [img] of html.matchAll(/<img\b[^>]*>/g)) {
      assert.match(img, / alt="/);
    }
  });
}

test('project cards have distinct artwork and a destination or development status', () => {
  const list = home.match(/<h3[^>]*>Projects<\/h3><ul>(.*?)<\/ul>/s)?.[1];
  assert.ok(list);
  const artwork = new Set();
  for (const [card] of list.matchAll(/<li>.*?<\/li>/gs)) {
    const src = card.match(/<img [^>]*src="([^"]+)"/)?.[1];
    assert.ok(src, 'Each project needs an image');
    assert.ok(!artwork.has(src), 'Repeated project image ' + src);
    artwork.add(src);
    assert.match(card, /href="https:\/\/|href="\/accessibility-checker\/"|In development|Prototype/);
  }
  assert.ok(artwork.size > 1);
});

test('Drop The Map opens its own site', () => {
  const card = home.match(/<h4><a [^>]+>Drop The Map<\/a>.*?<\/li>/s)?.[0];
  assert.ok(card);
  assert.ok(card.includes('href="https://dropthemap.com/"'));
  assert.ok(card.includes('href="https://drop-the-map-demo.electbuckle8.chatgpt.site/"'));
  assert.ok(card.includes('Try demo'));
  assert.ok(!home.includes('href="/drop-the-map/'));
  assert.ok(!existsSync(new URL('../out/drop-the-map/index.html', import.meta.url)));
});

test('the checker is linked and ships a usable example and local worker',()=>{
  assert.match(home,/href="\/accessibility-checker\/"/);
  const html=read('accessibility-checker/index.html');
  assert.ok(html.includes('id="source"'));
  assert.ok(html.includes('img-alt'));
  assert.ok(html.includes('control-name'));
  assert.ok(html.includes('field-label'));
});
