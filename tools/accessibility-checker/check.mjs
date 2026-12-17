import { parse } from 'parse5';

const attr = (node, key) => node.attrs?.find(a => a.name === key)?.value;
const hidden = node => attr(node, 'hidden') !== undefined || attr(node, 'aria-hidden') === 'true';
const children = node => node.childNodes ?? [];

function* elements(node) {
  if (node.tagName) yield node;
  for (const child of children(node)) yield* elements(child);
}

function content(node) {
  if (!node || hidden(node) || ['style', 'script'].includes(node.tagName)) return '';
  if (node.nodeName === '#text') return node.value;
  if (node.tagName === 'img') return attr(node, 'alt') ?? '';
  return children(node).map(content).join(' ').trim();
}

export function check(html) {
  const nodes = [...elements(parse(html, { sourceCodeLocationInfo: true }))];
  const ids = new Map();
  const issues = [];
  function report(node, rule, message) {
    const { startLine = 1, startCol = 1 } = node?.sourceCodeLocation ?? {};
    issues.push({ rule, line: startLine, column: startCol, message });
  }

  for (const node of nodes) {
    const id = attr(node, 'id');
    if (!id) continue;
    if (ids.has(id)) report(node, 'duplicate-id', 'Use a unique id for each element.');
    ids.set(id, node);
  }

  const root = nodes.find(n => n.tagName === 'html');
  const title = nodes.find(n => n.tagName === 'title' && n.parentNode.tagName === 'head');
  if (!attr(root, 'lang')?.trim()) report(root, 'html-lang', 'Set the document language.');
  if (!content(title)) report(title, 'page-title', 'Give the page a descriptive title.');

  const labels = nodes.filter(n => n.tagName === 'label' && content(n));
  for (const node of nodes) {
    const tag = node.tagName;
    if (!['img', 'a', 'button', 'input', 'textarea', 'select'].includes(tag)) continue;
    let parent = node;
    while (parent && !hidden(parent)) parent = parent.parentNode;
    if (parent) continue;
    if (tag === 'img') {
      if (attr(node, 'alt') === undefined) report(node, 'img-alt', 'Add alt text or alt="" for decoration.');
      continue;
    }
    const type = attr(node, 'type')?.toLowerCase();
    if (tag === 'input' && ['hidden', 'submit', 'reset'].includes(type)) continue;
    if (tag === 'a' && attr(node, 'href') === undefined) continue;
    const refs = attr(node, 'aria-labelledby')?.trim().split(/\s+/) ?? [];
    if (refs.some(id => content(ids.get(id))) || attr(node, 'aria-label')?.trim() || attr(node, 'title')?.trim()) continue;
    if (tag === 'a' || tag === 'button') {
      if (!content(node)) report(node, 'control-name', 'Give the ' + tag + ' a readable name.');
      continue;
    }
    if (tag === 'input' && ((type === 'button' && attr(node, 'value')?.trim()) ||
      (type === 'image' && attr(node, 'alt')?.trim()))) continue;
    const id = attr(node, 'id');
    if (id && labels.some(label => attr(label, 'for') === id)) continue;
    let ancestor = node.parentNode;
    while (ancestor && ancestor.tagName !== 'label') ancestor = ancestor.parentNode;
    if (!content(ancestor)) report(node, 'field-label', 'Associate a label with this ' + tag + '.');
  }
  return issues.sort((a, b) => a.line - b.line || a.column - b.column);
}
