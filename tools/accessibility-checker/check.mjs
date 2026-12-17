import { parse } from 'parse5';

export const rules = Object.freeze({
  'html-lang': 'Set the document language.',
  'page-title': 'Give the page a descriptive title.',
  'duplicate-id': 'Use a unique id for each element.',
  'img-alt': 'Add alt text or alt="" for decoration.',
  'control-name': 'Give the interactive control a readable name.',
  'field-label': 'Associate a label with the form field.',
  'label-target': 'Point the label at a labelable field in this document.',
  'aria-reference': 'Reference an existing element in this document.',
  'heading-name': 'Provide heading text or an accessible name.',
  'frame-name': 'Name this embedded frame.',
  'positive-tabindex': 'Use document order for keyboard navigation.',
  'multiple-main': 'Expose only one main landmark at a time.',
});

const attr = (node, key) => node?.attrs?.find(a => a.name === key)?.value;
const tokens = (node, key) => attr(node, key)?.trim().split(/\s+/).filter(Boolean) ?? [];
const hidden = node => attr(node, 'hidden') !== undefined || attr(node, 'inert') !== undefined ||
  attr(node, 'aria-hidden')?.toLowerCase() === 'true' ||
  (node.tagName === 'input' && attr(node, 'type')?.toLowerCase() === 'hidden');
const labelable = node => node && ['input', 'button', 'textarea', 'select', 'output', 'progress', 'meter'].includes(node.tagName) &&
  !(node.tagName === 'input' && attr(node, 'type')?.toLowerCase() === 'hidden');

function* elements(node, excluded = false) {
  const skip = excluded || hidden(node);
  if (node.tagName) yield { node, skip };
  for (const child of node.childNodes ?? []) yield* elements(child, skip);
}

// Directly referenced labels may be hidden. Exclude nested form values so
// placeholder and option text cannot accidentally label the field itself.
function content(node, referenced = false) {
  if (!node || (!referenced && hidden(node)) || ['style', 'script', 'noscript'].includes(node.tagName)) return '';
  if (node.nodeName === '#text') return node.value.trim();
  if (labelable(node) && node.tagName !== 'button') return '';
  if (attr(node, 'aria-label')?.trim()) return attr(node, 'aria-label').trim();
  if (node.tagName === 'img') return attr(node, 'alt')?.trim() ?? '';
  return (node.childNodes ?? []).map(n => content(n, referenced)).filter(Boolean).join(' ');
}

export function check(html) {
  const nodes = [...elements(parse(html, { sourceCodeLocationInfo: true }))];
  const ids = new Map();
  const issues = [];
  function report(node, rule, detail = '', attribute) {
    const location = node?.sourceCodeLocation;
    const { startLine = 1, startCol = 1 } = location?.attrs?.[attribute] ?? location ?? {};
    issues.push({ rule, line: startLine, column: startCol, message: rules[rule] + detail });
  }

  for (const { node } of nodes) {
    const id = attr(node, 'id');
    if (!id) continue;
    if (ids.has(id)) report(node, 'duplicate-id');
    else ids.set(id, node);
  }

  const root = nodes.find(({ node }) => node.tagName === 'html')?.node;
  const title = nodes.find(({ node }) => node.tagName === 'title' && node.parentNode.tagName === 'head')?.node;
  if (!attr(root, 'lang')?.trim()) report(root, 'html-lang');
  if (!content(title)) report(title, 'page-title');

  const labelled = new Set();
  for (const { node, skip } of nodes) {
    if (skip || node.tagName !== 'label') continue;
    const target = attr(node, 'for');
    const field = target === undefined
      ? [...elements(node)].find(entry => labelable(entry.node))?.node
      : ids.get(target);
    if (target !== undefined && !labelable(field)) report(node, 'label-target', '', 'for');
    if (field && content(node)) labelled.add(field);
  }

  let seenMain = false;
  for (const { node, skip } of nodes) {
    if (skip) continue;
    const tag = node.tagName;
    const role = tokens(node, 'role')[0]?.toLowerCase();
    for (const key of ['aria-labelledby', 'aria-describedby', 'aria-errormessage']) {
      const missing = tokens(node, key).filter(id => !ids.has(id));
      if (missing.length) report(node, 'aria-reference', ' ' + key + ' is missing ' + missing.join(', ') + '.', key);
    }
    if (Number(attr(node, 'tabindex')) > 0) report(node, 'positive-tabindex', '', 'tabindex');
    if (role === 'main' || (tag === 'main' && !role)) {
      if (seenMain) report(node, 'multiple-main');
      seenMain = true;
    }
    if (tag === 'img' && attr(node, 'alt') === undefined) report(node, 'img-alt');
    const named = tokens(node, 'aria-labelledby').some(id => content(ids.get(id), true)) ||
      attr(node, 'aria-label')?.trim() || attr(node, 'title')?.trim();
    if (named) continue;
    if ((/^h[1-6]$/.test(tag) || role === 'heading') && !content(node)) report(node, 'heading-name');
    if (tag === 'iframe') report(node, 'frame-name');
    if (tag === 'button' || (tag === 'a' && attr(node, 'href') !== undefined) ||
        role === 'button' || role === 'link') {
      if (!content(node) && !labelled.has(node) && tag !== 'input') report(node, 'control-name');
    }
    if (!['input','textarea','select'].includes(tag) || labelled.has(node)) continue;
    const type = attr(node, 'type')?.toLowerCase();
    if (tag === 'input' && (['submit','reset'].includes(type) ||
        (type === 'button' && attr(node, 'value')?.trim()) ||
        (type === 'image' && attr(node, 'alt')?.trim()))) continue;
    report(node, 'field-label');
  }
  return issues.sort((a, b) => a.line - b.line || a.column - b.column);
}
