import { useEffect, useRef, useState } from 'react';
import { publicUrl } from '../../tools/accessibility-checker/rendered/policy.mjs';
import styles from '../styles/checker.module.css';

const endpoint = 'https://jb-html-checker-api.pages.dev/scan';

const guidance = {
  'button-name':
    'Give the button visible text. For an icon button, add an aria-label that describes its action.',
  'link-name': 'Add descriptive link text that makes sense out of context.',
  'image-alt': 'Describe the image’s purpose in alt text. Use alt="" for a decorative image.',
  label: 'Connect a visible label to this input using a matching for and id.',
  'color-contrast': 'Adjust the foreground or background so the text meets the contrast ratio below.',
  'aria-hidden-focus': 'Move focusable controls out of the hidden region or make the inactive region inert.',
  'html-has-lang': 'Set the document language on the html element, for example lang="en".',
};

function Group({ title, rules, review = false }) {
  if (!rules.length) return null;
  return (
    <section className={styles.group}>
      <h3>
        {title} · {rules.length}
      </h3>
      <ul className={styles.list}>
        {rules.map((rule) => (
          <li key={rule.id}>
            <details>
              <summary>
                {rule.title}
                <span>
                  {rule.count} {rule.count === 1 ? 'element' : 'elements'}
                </span>
              </summary>
              <div className={styles.ruleMeta}>
                {!review && rule.impact && <span>{rule.impact} impact</span>}
                {rule.criteria.length > 0 && <span>WCAG {rule.criteria.join(', ')}</span>}
                <a
                  href={'https://dequeuniversity.com/rules/axe/4.14/' + encodeURIComponent(rule.id)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Rule guide · {rule.id} ↗
                </a>
              </div>
              {!review && Object.hasOwn(guidance, rule.id) && (
                <p className={styles.tip}>{guidance[rule.id]}</p>
              )}
              {rule.examples.map(({ selector, reason }, i) => (
                <div className={styles.case} key={i}>
                  <code>{selector}</code>
                  <p>{review ? reason.replace(/^Fix (any|all) of the following:\s*/i, '') : reason}</p>
                </div>
              ))}
              {rule.count > rule.examples.length && (
                <p className={styles.note}>
                  Showing the first {rule.examples.length} of {rule.count} elements.
                </p>
              )}
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function WebsiteCheck({ save }) {
  const [address, setAddress] = useState('');
  const [view, setView] = useState('desktop');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);
  const active = useRef(null);
  const result = useRef(null);

  useEffect(() => () => active.current?.abort(), []);
  function reset() {
    active.current?.abort();
    active.current = null;
    setPending(false);
    setReport(null);
    setError('');
  }

  async function submit(event) {
    event.preventDefault();
    if (active.current) return;
    const url = publicUrl(address);
    if (!url) {
      setError('Enter a public HTTPS address without credentials, query parameters or a # fragment.');
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    const timer = setTimeout(() => controller.abort(), 35000);
    setPending(true);
    setReport(null);
    setError('');
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, view }),
        referrerPolicy: 'no-referrer',
        credentials: 'omit',
        signal: controller.signal,
      });
      const data = await response.json();
      if (active.current !== controller) return;
      if (!response.ok) {
        setError(data.error || 'The browser could not complete the scan.');
        return;
      }
      setReport(data);
      requestAnimationFrame(() => result.current?.focus());
    } catch {
      if (active.current === controller)
        setError(
          controller.signal.aborted
            ? 'The scan timed out. Try a smaller page.'
            : 'Could not reach the browser service. Please try again.',
        );
    } finally {
      clearTimeout(timer);
      if (active.current === controller) {
        active.current = null;
        setPending(false);
      }
    }
  }
  return (
    <div className={styles.website}>
      <form onSubmit={submit}>
        <label htmlFor="website">Page address</label>
        <div className={styles.address}>
          <input
            id="website"
            inputMode="url"
            autoCapitalize="none"
            spellCheck="false"
            autoComplete="off"
            placeholder="https://example.com"
            maxLength={2048}
            required
            value={address}
            aria-describedby="url-help"
            onChange={(event) => {
              reset();
              setAddress(event.target.value);
            }}
          />
          <select
            aria-label="Screen size"
            value={view}
            onChange={(event) => {
              reset();
              setView(event.target.value);
            }}
          >
            <option value="desktop">Desktop · 1440 px</option>
            <option value="mobile">Mobile · 390 px</option>
          </select>
          <button className={styles.run} disabled={pending}>
            {pending ? (
              'Checking…'
            ) : (
              <>
                Check page <span aria-hidden="true">→</span>
              </>
            )}
          </button>
        </div>
        <p className={styles.note} id="url-help">
          Cloudflare opens one public HTTPS page in a fresh browser. Leave out private links, tokens and query
          strings.
        </p>
      </form>
      <div role="status">
        {pending && (
          <div className={styles.bar}>
            Rendering the page and checking accessibility… <button onClick={reset}>Cancel</button>
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {report && (
        <section className={styles.report} aria-label="Page results">
          <div className={styles.bar}>
            <h2 tabIndex={-1} ref={result}>
              {report.violations.length === 0
                ? 'No automated failures'
                : report.violations.length + ' failed ' + (report.violations.length === 1 ? 'rule' : 'rules')}
            </h2>
            <button
              onClick={() =>
                save(
                  new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }),
                  'page-accessibility.json',
                )
              }
            >
              Download JSON ↓
            </button>
          </div>
          <p className={styles.note}>
            {report.url} · {report.viewport.width} × {report.viewport.height} · {report.passed} rules passed ·{' '}
            {report.review.length} to review
          </p>
          {report.partial && (
            <p className={styles.error}>
              Some resources were blocked or slow. Check the page manually for missing content.
            </p>
          )}
          <Group title="Failed checks" rules={report.violations} />
          <Group title="Needs review" review rules={report.review} />
        </section>
      )}
      <footer>
        Checks rendered text contrast, accessible names and more using WCAG A and AA rules from{' '}
        <a href="https://github.com/dequelabs/axe-core">axe-core ↗</a>. Only the initial page is checked.
        Test embedded frames, interactions, keyboard navigation and screen readers separately.
      </footer>
    </div>
  );
}
