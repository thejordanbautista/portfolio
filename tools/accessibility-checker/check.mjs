import { parse, parseFragment } from 'parse5';

export const rules = Object.freeze({
  'html-lang': 'Set the document language on <html>.',
  'page-title': 'Give the page a descriptive <title> in the head.',
  'duplicate-id': 'Use a unique id and update references to it.',
  'img-alt': 'Describe the image with alt text or use alt="" for decoration.',
  'control-name': 'Give this control a name that describes its action.',
  'field-label': 'Associate a label with this field. A placeholder disappears as you type.',
  'label-target': 'Point the label at a labelable field in this document.',
  'aria-reference': 'Check the referenced IDs.',
  'heading-name': 'Provide heading text or an accessible name.',
  'frame-name': 'Give this iframe a title describing its contents.',
  'positive-tabindex': 'Remove the positive tabindex and use document order for keyboard navigation.',
  'multiple-main': 'Expose only one main landmark at a time.',
  'aria-hidden-focus': 'Remove aria-hidden from this focusable area or make the entire area inert.',
  'aria-boolean': 'Use true or false for this ARIA state.',
  'heading-level': 'Use a native heading or specify a positive integer aria-level.',
  'graphic-name': 'Give this graphic an accessible name or mark a decorative graphic as hidden.',
  'dialog-name': 'Name this dialog using its visible heading with aria-labelledby.',
  'area-alt': 'Give the linked image-map area alternative text describing its destination.',
  'viewport-zoom': 'Allow users to zoom. Remove restrictions on user scaling or maximum scale.',
  'moving-text': 'Replace automatically scrolling or blinking text with static content.',
  'nested-control': 'Move the inner control outside its parent so both can be operated separately.',
  'label-in-name': 'Include the visible label in the accessible name so voice commands match the control.',
  'checked-state': 'Expose the checked state of this custom control with aria-checked.',
});

const attr = (node, key) => node?.attrs?.find((a) => a.name === key)?.value;
const has = (node, key) => attr(node, key) !== undefined;
const tokens = (node, key) => attr(node, key)?.trim().split(/\s+/).filter(Boolean) ?? [];
const inputType = (node) => (node.tagName === 'input' ? attr(node, 'type')?.toLowerCase() : null);
const labelable = (node) =>
  node &&
  ['input', 'button', 'textarea', 'select', 'output', 'progress', 'meter'].includes(node.tagName) &&
  inputType(node) !== 'hidden';
const action = (node, role) =>
  node.tagName === 'button' ||
  (node.tagName === 'a' && has(node, 'href')) ||
  role === 'button' ||
  role === 'link';
const interactive = (node) =>
  ['button', 'select', 'textarea', 'input', 'iframe', 'summary'].includes(node.tagName) ||
  (['a', 'area'].includes(node.tagName) && has(node, 'href')) ||
  (['audio', 'video'].includes(node.tagName) && has(node, 'controls'));
const references = [
  'aria-labelledby',
  'aria-describedby',
  'aria-errormessage',
  'aria-controls',
  'aria-owns',
  'aria-activedescendant',
  'aria-details',
  'aria-flowto',
];
const booleans = [
  'aria-atomic',
  'aria-busy',
  'aria-disabled',
  'aria-modal',
  'aria-multiline',
  'aria-multiselectable',
  'aria-readonly',
  'aria-required',
];

function tabbable(node) {
  if (has(node, 'disabled') && labelable(node)) return false;
  const index = attr(node, 'tabindex')?.trim();
  if (/^[+-]?\d+$/.test(index)) return Number(index) >= 0;
  return interactive(node) || ['', 'true', 'plaintext-only'].includes(attr(node, 'contenteditable'));
}

// Keep tree state explicit. aria-hidden affects naming, but alone never disables tab stops.
function indexTree(root) {
  const nodes = [];
  const pending = [{ node: root }];
  while (pending.length) {
    const { node, excluded, aria, parentAction, disabled } = pending.pop();
    const tag = node.tagName;
    const role = tokens(node, 'role')[0]?.toLowerCase();
    const inert =
      excluded ||
      has(node, 'hidden') ||
      has(node, 'inert') ||
      inputType(node) === 'hidden' ||
      /(?:^|;)\s*display\s*:\s*none\s*(?:!important\s*)?(?:;|$)/i.test(attr(node, 'style') || '');
    const ariaHidden = aria || attr(node, 'aria-hidden')?.toLowerCase() === 'true';
    if (tag)
      nodes.push({ node, tag, role, skip: inert || ariaHidden, inert, ariaHidden, parentAction, disabled });
    const children = node.childNodes ?? [];
    const legend =
      tag === 'fieldset' && has(node, 'disabled') && children.find((c) => c.tagName === 'legend');
    for (let i = children.length - 1; i >= 0; i--) {
      const child = children[i];
      pending.push({
        node: child,
        excluded: inert,
        aria: ariaHidden,
        parentAction: parentAction || action(node, role),
        disabled: disabled || (tag === 'fieldset' && has(node, 'disabled') && child !== legend),
      });
    }
  }
  return nodes;
}

// Only a directly referenced hidden root includes its hidden descendants.
// Cache both paths so repeated references never rewalk whole subtrees.
function textPresence(nodes) {
  const visible = new Map(),
    referenced = new Map();
  for (let i = nodes.length - 1; i >= 0; i--) {
    const { node, tag, skip } = nodes[i];
    for (const cache of [visible, referenced]) {
      if (
        (cache === visible && skip) ||
        ['script', 'style', 'noscript', 'template', 'desc'].includes(tag) ||
        (labelable(node) && tag !== 'button')
      )
        continue;
      if (
        attr(node, 'aria-label')?.trim() ||
        (tag === 'img' && attr(node, 'alt')?.trim()) ||
        node.childNodes?.some((c) => (c.nodeName === '#text' ? c.value.trim() : cache.has(c)))
      )
        cache.set(node, true);
    }
  }
  return { visible, referenced };
}

// Limit this comparison to text labels. Icon-only controls and mixed graphics
// need a rendered review. Keep punctuation and spacing out of the comparison.
function mismatchedLabel(node, hidden) {
  const label = attr(node, 'aria-label')?.trim();
  if (!label || has(node, 'aria-labelledby')) return false;
  const normalize = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const stack = [node];
  let text = '';
  while (stack.length) {
    const current = stack.pop();
    if (hidden.has(current)) continue;
    if (current.nodeName === '#text') text += current.value;
    else if (['img', 'svg', 'script', 'style', 'input', 'select', 'textarea'].includes(current.tagName))
      return false;
    else for (let i = (current.childNodes?.length ?? 0) - 1; i >= 0; i--) stack.push(current.childNodes[i]);
  }
  const visible = normalize(text);
  return visible.length > 1 && !normalize(label).includes(visible);
}

export function check(html, { fragment = false, ignore = [] } = {}) {
  if (typeof html !== 'string') throw new TypeError('Expected an HTML string.');
  if (!Array.isArray(ignore) || ignore.some((id) => !Object.hasOwn(rules, id)))
    throw new Error('Unknown rule in ignore list.');
  const nodes = indexTree((fragment ? parseFragment : parse)(html, { sourceCodeLocationInfo: true }));
  const ids = new Map(),
    hidden = new Set(),
    labelled = new Set(),
    issues = [];
  const { visible, referenced } = textPresence(nodes);
  function report(node, rule, detail = '', attribute) {
    if (ignore.includes(rule)) return;
    const loc = node?.sourceCodeLocation;
    const { startLine = 1, startCol = 1 } = loc?.attrs?.[attribute] ?? loc ?? {};
    issues.push({ rule, line: startLine, column: startCol, message: rules[rule] + detail });
  }
  for (const { node, skip } of nodes) {
    if (skip) hidden.add(node);
    const id = attr(node, 'id');
    if (!id) continue;
    if (ids.has(id))
      report(
        node,
        'duplicate-id',
        ' First used on line ' + ids.get(id).sourceCodeLocation.startLine + '.',
        'id',
      );
    else ids.set(id, node);
  }
  if (!fragment) {
    const root = nodes.find(({ tag }) => tag === 'html')?.node;
    const title = nodes.find(
      ({ node, tag }) => tag === 'title' && node.parentNode.tagName === 'head',
    )?.node;
    if (!attr(root, 'lang')?.trim()) report(root, 'html-lang');
    if (!title?.childNodes?.some((n) => n.value?.trim())) report(title, 'page-title');
  }
  function hasName(node) {
    const targets = tokens(node, 'aria-labelledby')
      .map((id) => ids.get(id))
      .filter(Boolean);
    if (targets.length)
      return targets.some(
        (target) =>
          (hidden.has(target) ? referenced : visible).has(target) ||
          (target === node && attr(node, 'aria-label')?.trim()),
      );
    return Boolean(attr(node, 'aria-label')?.trim() || attr(node, 'title')?.trim() || labelled.has(node));
  }
  const implicit = new Map();
  for (const { node } of nodes) {
    if (!labelable(node)) continue;
    for (let p = node.parentNode; p; p = p.parentNode) {
      if (p.tagName === 'label') {
        if (!implicit.has(p)) implicit.set(p, node);
        break;
      }
      if (p.tagName === 'body') break;
    }
  }
  for (const { node, tag, skip } of nodes) {
    if (skip || tag !== 'label') continue;
    const target = attr(node, 'for');
    const field = target === undefined ? implicit.get(node) : ids.get(target);
    if (target !== undefined && !labelable(field) && !field?.tagName.includes('-'))
      report(node, 'label-target', '', 'for');
    if (field && visible.has(node)) labelled.add(field);
  }
  let seenMain = false;
  for (const { node, tag, role, skip, inert, ariaHidden, parentAction, disabled } of nodes) {
    if (!inert && ariaHidden && !(disabled && labelable(node)) && tabbable(node))
      report(node, 'aria-hidden-focus');
    if (skip) continue;
    if (tag === 'meta' && attr(node, 'name')?.toLowerCase() === 'viewport') {
      const content = attr(node, 'content') ?? '';
      if (
        /user-scalable\s*=\s*(?:no|0)\b/i.test(content) ||
        Number(content.match(/maximum-scale\s*=\s*([\d.]+)/i)?.[1]) < 2
      )
        report(node, 'viewport-zoom', '', 'content');
    }
    for (const key of references) {
      const missing = tokens(node, key).filter((id) => !ids.has(id));
      if (missing.length)
        report(
          node,
          'aria-reference',
          ' ' + key + ' is missing ' + [...new Set(missing)].join(', ') + '.',
          key,
        );
    }
    for (const key of booleans)
      if (has(node, key) && !['true', 'false'].includes(attr(node, key).toLowerCase()))
        report(node, 'aria-boolean', ' Check ' + key + '.', key);
    if (Number(attr(node, 'tabindex')) > 0) report(node, 'positive-tabindex', '', 'tabindex');
    if (role === 'main' || (tag === 'main' && !role)) {
      if (seenMain) report(node, 'multiple-main');
      seenMain = true;
    }
    if (tag === 'img' && !has(node, 'alt')) report(node, 'img-alt');
    if (tag === 'area' && has(node, 'href') && !attr(node, 'alt')?.trim()) report(node, 'area-alt');
    if (['marquee', 'blink'].includes(tag)) report(node, 'moving-text');
    if (parentAction && interactive(node)) report(node, 'nested-control');
    if (
      role === 'heading' &&
      (!/^h[1-6]$/.test(tag) || has(node, 'aria-level')) &&
      !/^[1-9]\d*$/.test(attr(node, 'aria-level') ?? '')
    )
      report(node, 'heading-level', '', 'aria-level');
    if (
      ['checkbox', 'radio', 'switch', 'menuitemcheckbox', 'menuitemradio'].includes(role) &&
      !['checkbox', 'radio'].includes(inputType(node)) &&
      !['true', 'false', ...(['checkbox', 'menuitemcheckbox'].includes(role) ? ['mixed'] : [])].includes(
        attr(node, 'aria-checked')?.toLowerCase(),
      )
    )
      report(node, 'checked-state', '', 'aria-checked');
    if (action(node, role) && mismatchedLabel(node, hidden))
      report(node, 'label-in-name', '', 'aria-label');
    if (hasName(node)) continue;
    const text = visible.has(node);
    if ((/^h[1-6]$/.test(tag) || role === 'heading') && !text) report(node, 'heading-name');
    if (tag === 'iframe') report(node, 'frame-name');
    if (tag === 'dialog' || role === 'dialog' || role === 'alertdialog') report(node, 'dialog-name');
    if (
      role === 'img' &&
      tag !== 'img' &&
      !node.childNodes?.some((c) => c.tagName === 'title' && visible.has(c))
    )
      report(node, 'graphic-name');
    if (
      (action(node, role) ||
        ['checkbox', 'radio', 'switch', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio'].includes(
          role,
        )) &&
      !text &&
      !['input', 'select', 'textarea'].includes(tag)
    )
      report(node, 'control-name');
    if (!['input', 'textarea', 'select'].includes(tag)) continue;
    const type = inputType(node);
    if (
      type === 'submit' ||
      type === 'reset' ||
      (type === 'button' && attr(node, 'value')?.trim()) ||
      (type === 'image' && attr(node, 'alt')?.trim())
    )
      continue;
    report(node, 'field-label');
  }
  return issues.sort((a, b) => a.line - b.line || a.column - b.column);
}
