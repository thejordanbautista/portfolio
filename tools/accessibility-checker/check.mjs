import { parse, parseFragment } from 'parse5';
import { inlineContrast } from './contrast.mjs';

export const rules = Object.freeze({
  'text-contrast': 'Increase the contrast of this text.',
  'table-headers': 'Reference header cells in this table using their IDs.',
  'table-scope': 'Use row, col, rowgroup or colgroup for header scope.',
  'range-value': 'Supply a numeric value within the control’s range.',
  'aria-token': 'Use an allowed value for this ARIA attribute.',
  'label-conflict': 'Keep only the field this label describes inside it.',
  'summary-name': 'Give the disclosure a summary that describes what it opens.',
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

const states = {
  'aria-expanded': ['true', 'false', 'undefined'],
  'aria-selected': ['true', 'false', 'undefined'],
  'aria-pressed': ['true', 'false', 'mixed', 'undefined'],
  'aria-live': ['off', 'polite', 'assertive'],
  'aria-orientation': ['horizontal', 'vertical', 'undefined'],
  'aria-sort': ['ascending', 'descending', 'none', 'other'],
  'aria-haspopup': ['false', 'true', 'menu', 'listbox', 'tree', 'grid', 'dialog'],
  'aria-autocomplete': ['none', 'inline', 'list', 'both'],
};
function rangeError(node, role) {
  const native = inputType(node) === 'range' || ['meter', 'progress'].includes(node.tagName);
  const required = !native && ['slider', 'scrollbar', 'meter'].includes(role);
  if (!required && role !== 'progressbar' && role !== 'spinbutton') return;
  const read = (key, fallback) => {
    if (!has(node, key)) return fallback;
    const raw = attr(node, key).trim();
    return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) ? Number(raw) : NaN;
  };
  const bounded = ['slider', 'scrollbar', 'progressbar'].includes(role);
  const min = read('aria-valuemin', bounded ? 0 : -Infinity);
  const max = read('aria-valuemax', bounded ? 100 : Infinity);
  const value = read('aria-valuenow');
  if (has(node, 'aria-valuemin') && !Number.isFinite(min)) return 'aria-valuemin';
  if (min > max || (has(node, 'aria-valuemax') && !Number.isFinite(max))) return 'aria-valuemax';
  if (value === undefined && !required) return;
  if (!Number.isFinite(value) || value < min || value > max) return 'aria-valuenow';
}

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
    const { node, excluded, aria, parentAction, disabled, table, label } = pending.pop();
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
      nodes.push({
        node,
        tag,
        role,
        skip: inert || ariaHidden,
        inert,
        ariaHidden,
        parentAction,
        disabled,
        table,
        label,
      });
    const children = node.childNodes ?? [];
    const legend =
      tag === 'fieldset' && has(node, 'disabled') && children.find((c) => c.tagName === 'legend');
    for (let i = children.length - 1; i >= 0; i--) {
      const child = children[i];
      pending.push({
        node: child,
        table: tag === 'table' ? node : table,
        label: tag === 'label' ? node : label,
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
function mismatchedLabel(node, hidden, field = node) {
  const label = attr(field, 'aria-label')?.trim();
  if (!label || has(field, 'aria-labelledby')) return false;
  const normalize = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const stack = [node];
  let text = '';
  while (stack.length) {
    const current = stack.pop();
    if (hidden.has(current) || (field !== node && current === field)) continue;
    if (current.nodeName === '#text') text += current.value;
    else if (['img', 'svg', 'script', 'style', 'input', 'select', 'textarea'].includes(current.tagName))
      return false;
    else for (let i = (current.childNodes?.length ?? 0) - 1; i >= 0; i--) stack.push(current.childNodes[i]);
  }
  const visible = normalize(text);
  return visible.length > 1 && !normalize(label).includes(visible);
}

// A prompted edit inserts plain text only. Keep browser and editor escaping identical.
export function writeLabel(html, prompt, wording) {
  const value = wording.trim();
  if (!value) throw new Error('Enter a non-empty label.');
  const escaped = value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
  const { start, end, prefix, suffix, wrap } = prompt;
  return { start, end, text: prefix + escaped + suffix + (wrap ? html.slice(start, end) + wrap : '') };
}

export function check(html, { fragment = false, ignore = [], fixes = false } = {}) {
  if (typeof html !== 'string') throw new TypeError('Expected an HTML string.');
  if (!Array.isArray(ignore) || ignore.some((id) => !Object.hasOwn(rules, id)))
    throw new Error('Unknown rule in ignore list.');
  const nodes = indexTree((fragment ? parseFragment : parse)(html, { sourceCodeLocationInfo: true }));
  const ids = new Map(),
    hidden = new Set(),
    labelled = new Set(),
    hasLabel = new Set(),
    tables = new Map(),
    styles = new Map(),
    issues = [];
  const { visible, referenced } = textPresence(nodes);
  function report(node, rule, detail = '', attribute, extra = {}) {
    if (ignore.includes(rule)) return;
    const loc = node?.sourceCodeLocation;
    const { startLine = 1, startCol = 1 } = loc?.attrs?.[attribute] ?? loc ?? {};
    issues.push({ rule, line: startLine, column: startCol, message: rules[rule] + detail, ...extra });
  }
  for (const { node, skip, table } of nodes) {
    if (node.tagName === 'th') tables.set(node, table);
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
    const title = nodes.find(({ node, tag }) => tag === 'title' && node.parentNode.tagName === 'head')?.node;
    if (!attr(root, 'lang')?.trim()) report(root, 'html-lang');
    if (!title?.childNodes?.some((n) => n.value?.trim())) report(title, 'page-title');
  }
  function hasName(node) {
    const targets = tokens(node, 'aria-labelledby')
      .map((id) => ids.get(id))
      .filter(Boolean);
    if (
      targets.length &&
      targets.some(
        (target) =>
          (hidden.has(target) ? referenced : visible).has(target) ||
          (target === node && attr(node, 'aria-label')?.trim()),
      )
    )
      return true;
    return Boolean(attr(node, 'aria-label')?.trim() || attr(node, 'title')?.trim() || labelled.has(node));
  }
  function namingEdit(node, attribute, title) {
    if (!fixes || has(node, attribute) || has(node, 'aria-labelledby')) return {};
    const start = node.sourceCodeLocation?.startOffset;
    if (start === undefined) return {};
    const at = start + 1 + node.tagName.length;
    return { prompt: { start: at, end: at, title, prefix: ' ' + attribute + '="', suffix: '"' } };
  }
  const implicit = new Map();
  for (const { node, label, skip } of nodes) {
    if (!label || !labelable(node)) continue;
    if (!implicit.has(label)) implicit.set(label, node);
    const target = has(label, 'for') ? ids.get(attr(label, 'for')) : implicit.get(label);
    if (!skip && target && target !== node) report(node, 'label-conflict');
  }
  for (const { node, tag, skip } of nodes) {
    if (tag !== 'label') continue;
    const target = attr(node, 'for');
    const field = target === undefined ? implicit.get(node) : ids.get(target);
    if (field) hasLabel.add(field);
    if (skip) continue;
    if (target !== undefined && !labelable(field) && !field?.tagName.includes('-'))
      report(node, 'label-target', '', 'for');
    if (field && visible.has(node)) {
      labelled.add(field);
      if (!hidden.has(field) && mismatchedLabel(node, hidden, field))
        report(field, 'label-in-name', '', 'aria-label');
    }
  }
  let seenMain = false;
  for (const { node, tag, role, skip, inert, ariaHidden, parentAction, disabled, table, label } of nodes) {
    if (!inert && ariaHidden && !(disabled && labelable(node)) && tabbable(node))
      report(node, 'aria-hidden-focus');
    if (skip) continue;
    const parent = styles.get(node.parentNode);
    const style = attr(node, 'style');
    const state = inlineContrast(node, style, parent, disabled || (labelable(node) && has(node, 'disabled')));
    if (state) styles.set(node, state);
    if (state?.finding) {
      const { ratio, minimum, suggested, suggestedRatio } = state.finding;
      const extra = { contrast: state.finding };
      // Edit only a literal, directly assigned foreground. Attribute entity decoding
      // can change offsets, so require an exact match with the original source.
      const loc = node.sourceCodeLocation?.attrs?.style;
      if (fixes && loc && state.paint) {
        const raw = html.slice(loc.startOffset, loc.endOffset);
        const prefix = raw.match(/^style\s*=\s*["']/i)?.[0];
        if (prefix && raw.slice(prefix.length, -1) === style) {
          const start = loc.startOffset + prefix.length + state.paint.index;
          extra.edit = {
            start,
            end: start + state.paint.length,
            text: suggested,
            title: 'Use ' + suggested + ' for ' + suggestedRatio + ':1 contrast',
          };
        }
      }
      report(
        node,
        'text-contrast',
        ' Inline colors give ' + ratio + ':1. Aim for ' + minimum + ':1.',
        'style',
        extra,
      );
    }
    if (tag === 'summary' && node.parentNode.tagName === 'details' && !visible.has(node) && !hasName(node))
      report(node, 'summary-name');
    if (
      tag === 'th' &&
      has(node, 'scope') &&
      !['row', 'col', 'rowgroup', 'colgroup'].includes(attr(node, 'scope').toLowerCase())
    ) {
      const loc = node.sourceCodeLocation?.attrs?.scope;
      const change =
        fixes && loc && attr(node, 'scope').toLowerCase() === 'column'
          ? {
              edit: {
                start: loc.startOffset,
                end: loc.endOffset,
                text: 'scope="col"',
                title: 'Use scope="col"',
              },
            }
          : {};
      report(node, 'table-scope', '', 'scope', change);
    }
    if (table && ['th', 'td'].includes(tag)) {
      const invalid = tokens(node, 'headers').filter(
        (id) => ids.get(id) === node || tables.get(ids.get(id)) !== table,
      );
      if (invalid.length)
        report(node, 'table-headers', ' Check ' + [...new Set(invalid)].join(', ') + '.', 'headers');
    }
    for (const { name, value } of node.attrs) {
      if (Object.hasOwn(states, name) && !states[name].includes(value.toLowerCase()))
        report(node, 'aria-token', ' For ' + name + ', choose ' + states[name].join(', ') + '.', name);
    }
    const invalidRange = rangeError(node, role);
    if (invalidRange) report(node, 'range-value', ' Check ' + invalidRange + '.', invalidRange);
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
    if (/^\+?\d+$/.test(attr(node, 'tabindex')?.trim()) && Number(attr(node, 'tabindex')) > 0) {
      const loc = node.sourceCodeLocation?.attrs?.tabindex;
      const change =
        fixes && loc
          ? {
              edit: {
                start: loc.startOffset,
                end: loc.endOffset,
                text: 'tabindex="0"',
                title: 'Use natural tab order (tabindex="0")',
              },
            }
          : {};
      report(node, 'positive-tabindex', '', 'tabindex', change);
    }
    if (role === 'main' || (tag === 'main' && !role)) {
      if (seenMain) report(node, 'multiple-main');
      seenMain = true;
    }
    if (tag === 'img' && !has(node, 'alt')) {
      const start = node.sourceCodeLocation?.startOffset + 4;
      const change =
        fixes && Number.isFinite(start)
          ? { edit: { start, end: start, text: ' alt=""', title: 'Mark image as decorative (empty alt)' } }
          : {};
      report(node, 'img-alt', '', undefined, { ...change, ...namingEdit(node, 'alt', 'Image description') });
    }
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
    if (action(node, role) && mismatchedLabel(node, hidden)) report(node, 'label-in-name', '', 'aria-label');
    if (hasName(node)) continue;
    if (
      ['slider', 'spinbutton', 'meter', 'progressbar', 'scrollbar'].includes(role) &&
      !['input', 'meter', 'progress'].includes(tag)
    ) {
      report(node, 'control-name', '', undefined, namingEdit(node, 'aria-label', 'Accessible name'));
      continue;
    }
    const text = visible.has(node);
    if ((/^h[1-6]$/.test(tag) || role === 'heading') && !text) report(node, 'heading-name');
    if (tag === 'iframe') report(node, 'frame-name', '', undefined, namingEdit(node, 'title', 'Frame title'));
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
      report(node, 'control-name', '', undefined, namingEdit(node, 'aria-label', 'Accessible name'));
    if (!['input', 'textarea', 'select'].includes(tag)) continue;
    const type = inputType(node);
    if (
      type === 'submit' ||
      type === 'reset' ||
      (type === 'button' && attr(node, 'value')?.trim()) ||
      (type === 'image' && attr(node, 'alt')?.trim())
    )
      continue;
    const wrap =
      fixes &&
      tag === 'input' &&
      !['image', 'button'].includes(type) &&
      !label &&
      !hasLabel.has(node) &&
      !has(node, 'aria-label') &&
      !has(node, 'aria-labelledby') &&
      node.sourceCodeLocation?.startTag;
    const prompt = wrap
      ? {
          prompt: {
            start: wrap.startOffset,
            end: wrap.endOffset,
            title: 'Visible label',
            prefix: '<label>',
            suffix: ' ',
            wrap: '</label>',
          },
        }
      : {};
    report(node, 'field-label', '', undefined, prompt);
  }
  return issues.sort((a, b) => a.line - b.line || a.column - b.column);
}
