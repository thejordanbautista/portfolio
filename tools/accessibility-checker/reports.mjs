import { isAbsolute, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { rules } from './check.mjs';

function uri(file) {
  if (file === '<stdin>') return 'stdin.html';
  const path = relative(process.cwd(), resolve(file));
  if (isAbsolute(path) || path.startsWith('..' + sep)) return pathToFileURL(file).href;
  return path.split(sep).map(encodeURIComponent).join('/');
}

export function sarif(issues) {
  return {
    version: '2.1.0',
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    runs: [{
      tool: { driver: {
        name: 'Accessibility Checker',
        rules: Object.entries(rules).map(([id, text]) => ({ id, shortDescription: { text } })),
      } },
      results: issues.map(({ file, rule, message, line, column }) => ({
        ruleId: rule, level: 'error', message: { text: message },
        locations: [{ physicalLocation: {
          artifactLocation: { uri: uri(file) },
          region: { startLine: line, startColumn: column },
        } }],
      })),
    }],
  };
}
