// A narrow static model for inline CSS. Unknown paints must not become white or black.
const names = {
  black: '#000000',
  white: '#ffffff',
  gray: '#808080',
  grey: '#808080',
  red: '#ff0000',
  blue: '#0000ff',
  green: '#008000',
  yellow: '#ffff00',
  silver: '#c0c0c0',
};
const hex = (rgb) => '#' + rgb.map((n) => n.toString(16).padStart(2, '0')).join('');

function color(value) {
  if (Object.hasOwn(names, value)) return names[value];
  if (/^#[\da-f]{6}$/.test(value)) return value;
  if (/^#[\da-f]{3}$/.test(value)) return '#' + [...value.slice(1)].map((c) => c + c).join('');
  const match = value.match(/^rgb\(\s*(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})\s*\)$/);
  if (!match) return;
  const rgb = match.slice(1).map(Number);
  if (rgb.every((n) => n <= 255)) return hex(rgb);
}

const channels = (value) =>
  value
    .slice(1)
    .match(/../g)
    .map((c) => parseInt(c, 16));
function luminance(rgb) {
  const [r, g, b] = rgb.map((n) => {
    const x = n / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(rgb, bg) {
  const fg = luminance(rgb);
  return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
}

// Search both directions. Validate the actual 8-bit result before offering an edit.
function suggest(rgb, bg, minimum) {
  const choices = [];
  for (const end of [0, 255]) {
    const mix = (t) => rgb.map((n) => Math.round(n + (end - n) * t));
    if (ratio(mix(1), bg) < minimum) continue;
    let low = 0,
      high = 1;
    for (let i = 0; i < 12; i++) {
      const mid = (low + high) / 2;
      if (ratio(mix(mid), bg) >= minimum) high = mid;
      else low = mid;
    }
    const next = mix(high);
    choices.push({ next, delta: next.reduce((d, n, i) => d + (n - rgb[i]) ** 2, 0) });
  }
  return choices.sort((a, b) => a.delta - b.delta)[0].next;
}

function declarations(style) {
  // Don't split semicolons in strings, comments, escapes or URLs.
  if (/['"\\]|\/\*|url\s*\(/i.test(style)) return null;
  const props = new Map();
  for (const part of style.matchAll(/[^;]+/g)) {
    const colon = part[0].indexOf(':');
    if (colon < 1) continue;
    const key = part[0].slice(0, colon).trim().toLowerCase();
    const raw = part[0].slice(colon + 1).trim();
    const value = raw.replace(/\s*!\s*important$/i, '').trim();
    const important = raw !== value;
    if (props.get(key)?.important && !important) continue;
    props.set(key, {
      value: value.toLowerCase(),
      important,
      length: value.length,
      index: part.index + part[0].indexOf(raw, colon + 1),
    });
  }
  return props;
}

const blocked = { blocked: true };
export function inlineContrast(node, style, parent, disabled) {
  const tag = node.tagName;
  if (
    parent?.blocked ||
    ['head', 'script', 'style', 'template', 'noscript', 'svg', 'canvas', 'option'].includes(tag)
  )
    return blocked;
  if (disabled && ['button', 'input', 'select', 'textarea'].includes(tag)) return blocked;
  if (!style && !parent && !['b', 'strong'].includes(tag) && !/^h[1-6]$/.test(tag)) return;
  const props = declarations(style || '');
  if (
    !props ||
    [
      'all',
      'filter',
      'backdrop-filter',
      'mix-blend-mode',
      'background-image',
      'background-clip',
      '-webkit-text-fill-color',
      'text-shadow',
      'opacity',
      'visibility',
    ].some((k) => props.has(k))
  )
    return blocked;
  const bg = props.get('background') ?? props.get('background-color');
  if (props.has('background') && props.has('background-color')) return blocked;
  const paint = props.get('color');
  const widget = ['input', 'button', 'select', 'textarea'].includes(tag);
  const foreground = paint ? color(paint.value) : widget || tag === 'a' ? undefined : parent?.foreground;
  const background = bg ? color(bg.value) : widget ? undefined : parent?.background;
  if (props.has('font')) return blocked;
  const size = props.get('font-size')?.value;
  const weight = props.get('font-weight')?.value;
  const heading = /^h[1-6]$/.test(tag);
  let px = parent?.px ?? 16;
  if (size) {
    const match = size.match(/^(\d+(?:\.\d+)?)(pt|px)$/);
    if (!match) return blocked;
    px = match[2] === 'pt' ? (Number(match[1]) * 4) / 3 : Number(match[1]);
  } else if (heading) px = 24; // Use only the more permissive threshold when the UA may enlarge text.
  const bold = weight
    ? weight === 'bold' || Number(weight) >= 700
    : heading || ['b', 'strong'].includes(tag) || parent?.bold;
  const state = { foreground, background, bold, px };
  if (
    disabled ||
    !foreground ||
    !background ||
    !node.childNodes.some((n) => n.nodeName === '#text' && n.value.trim())
  )
    return state;
  const minimum = px >= 24 || (bold && px >= (14 * 4) / 3) ? 3 : 4.5;
  const rgb = channels(foreground),
    base = luminance(channels(background));
  const current = ratio(rgb, base);
  if (current >= minimum) return state;
  const next = suggest(rgb, base, minimum);
  // Never round a failing ratio up to the threshold in a report.
  const floor = (n) => Math.floor(n * 100) / 100;
  return {
    ...state,
    paint,
    finding: {
      foreground,
      background,
      minimum,
      ratio: floor(current),
      suggested: hex(next),
      suggestedRatio: floor(ratio(next, base)),
    },
  };
}
