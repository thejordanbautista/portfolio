import { check } from '../../tools/accessibility-checker/check.mjs';

self.onmessage = ({ data: { html, fragment } }) => {
  try {
    self.postMessage({ issues: check(html, { fragment, fixes: true }) });
  } catch {
    self.postMessage({ error: 'Could not parse this HTML. Try a smaller section.' });
  }
};
