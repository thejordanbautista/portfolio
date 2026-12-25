import { check, rules } from '../check.mjs';

const maxBytes = 512 * 1024;
const maxFindings = 200;

export function analyze(source, {mode = 'auto', ignore = []} = {}) {
  if (Buffer.byteLength(source) > maxBytes)
    return {issues: [], note: 'Skipped HTML over 512 KiB. Use the command line for larger files.'};

  const start = source.replace(/^(?:\s|<!--[\s\S]*?-->)+/, '');
  const fragment = mode === 'fragment' ||
    (mode === 'auto' && !/^<(?:!doctype\s+html|html|head|body)(?=[\s/>])/i.test(start));
  const valid = Array.isArray(ignore) ? ignore.filter(id => typeof id === 'string' && Object.hasOwn(rules, id)) : [];
  const findings = check(source, {fragment, ignore: valid, fixes: true});
  const notes = [];
  if (!Array.isArray(ignore) || valid.length !== ignore.length) notes.push('Check the rule IDs in htmlAccessibility.ignore.');
  if (findings.length > maxFindings) notes.push('Showing the first 200 of ' + findings.length + ' findings.');
  return {issues: findings.slice(0, maxFindings), note: notes.join(' ')};
}
