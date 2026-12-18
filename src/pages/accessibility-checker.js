import Head from 'next/head';
import { useEffect, useRef, useState } from 'react';
import { check, rules } from '../../tools/accessibility-checker/check.mjs';
import styles from '../styles/checker.module.css';

const sample = `<main>
  <h1>Get the newsletter</h1>
  <img src="postcard.jpg">
  <form>
    <input type="email" placeholder="Email">
    <button>
      <span aria-hidden="true">→</span>
    </button>
  </form>
</main>`;
const fixes = {
  'label-in-name': '<button aria-label="Save changes">Save</button>',
  'field-label': '<label for="email">Email</label>\n<input type="email" id="email">',
  'control-name': '<button>Subscribe</button>',
  'img-alt': '<img src="postcard.jpg" alt="A sunset over LA">',
  'dialog-name': '<dialog aria-labelledby="title">\n  <h2 id="title">Settings</h2>\n</dialog>',
  'heading-level': '<h2>Shipping details</h2>',
  'html-lang': '<html lang="en">',
  'page-title': '<title>Newsletter signup</title>',
  'frame-name': '<iframe title="Store locations"></iframe>',
  'label-target': '<label for="name">Name</label>\n<input id="name">',
  'checked-state': '<label><input type="checkbox"> Email alerts</label>',
};
const maxBytes = 512 * 1024;
const pageSize = 30;
const original = check(sample, { fragment: true });
export default function Checker() {
  const [html, setHtml] = useState(sample);
  const [fragment, setFragment] = useState(true);
  const [file, setFile] = useState('example.html');
  const [issues, setIssues] = useState(original);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [limit, setLimit] = useState(pageSize);
  const [selected, setSelected] = useState(-1);
  const editor = useRef(null),
    gutter = useRef(null),
    job = useRef(null),
    result = useRef(null);
  const lines = html.split('\n');
  function stop() {
    if (job.current) {
      job.current.worker?.terminate();
      clearTimeout(job.current.timer);
      job.current = null;
    }
  }
  useEffect(() => () => stop(), []);
  function change(value, mode = fragment, name = 'snippet.html') {
    stop();
    setBusy(false);
    setError('');
    setHtml(value);
    setFragment(mode);
    setFile(name);
    setIssues(null);
    setSelected(-1);
    setLimit(pageSize);
  }
  function scan(value = html, mode = fragment) {
    stop();
    setError('');
    setLimit(pageSize);
    setSelected(-1);
    setIssues(null);
    if (!value.trim()) {
      setError('Paste some HTML or open a file to check.');
      editor.current.focus();
      return;
    }
    if (new Blob([value]).size > maxBytes) {
      setError('Choose 512 KB or less, or scan larger files with the CLI.');
      return;
    }
    setBusy(true);
    const task = {};
    job.current = task;
    function finish({ issues, error }) {
      if (job.current !== task) return;
      stop();
      setBusy(false);
      if (error) {
        setError(error);
        return;
      }
      setIssues(issues);
      requestAnimationFrame(() => result.current?.focus());
    }
    try {
      task.worker = new Worker(new URL('../components/checker.worker.js', import.meta.url), {
        type: 'module',
      });
      task.worker.onmessage = (e) => finish(e.data);
      task.worker.onerror = () => finish({ error: 'The scanner could not start. Reload and try again.' });
      task.timer = setTimeout(() => finish({ error: 'Scan timed out. Try a smaller section.' }), 10000);
      task.worker.postMessage({ html: value, fragment: mode });
    } catch {
      finish({ error: 'Your browser could not start the local scanner.' });
    }
  }
  async function open(event) {
    const upload = event.target.files?.[0];
    event.target.value = '';
    if (!upload) return;
    if (!/\.html?$/i.test(upload.name) || upload.size > maxBytes) {
      setError('Choose an .html or .htm file up to 512 KB.');
      return;
    }
    stop();
    setBusy(true);
    const task = {};
    job.current = task;
    try {
      const value = (await upload.text()).replace(/\r\n?/g, '\n');
      if (job.current !== task) return;
      change(value, false, upload.name);
      scan(value, false);
    } catch {
      if (job.current === task) {
        stop();
        setBusy(false);
        setError('Could not read this file.');
      }
    }
  }
  function jump(issue, index) {
    const input = editor.current;
    const start = lines.slice(0, issue.line - 1).reduce((sum, line) => sum + line.length + 1, 0);
    const position = start + issue.column - 1;
    const end = start + (lines[issue.line - 1]?.length ?? 0);
    input.focus();
    input.setSelectionRange(position, end);
    input.scrollTop = Math.max(0, (issue.line - 3) * parseFloat(getComputedStyle(input).lineHeight));
    gutter.current.scrollTop = input.scrollTop;
    setSelected(index);
  }
  function download() {
    const data = { files: 1, issues: issues.map((i) => ({ file, ...i })) };
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    );
    link.download = 'accessibility-report.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <>
      <Head>
        <title>Accessibility Checker · Jordan Bautista-Lazo</title>
        <meta
          name="description"
          content="Check HTML for accessibility issues in your browser. Jump to the source and download a JSON report."
        />
        <link rel="canonical" href="https://jordanbautistalazo.com/accessibility-checker/" />
      </Head>
      <main className={styles.page}>
        <div className={styles.shell}>
          <nav aria-label="Project links">
            <a href="/#projects">← Projects</a>
            <a href="https://github.com/thejordanbautista/portfolio/tree/main/tools/accessibility-checker#vs-code">
              VS Code ↗
            </a>
            <a href="https://github.com/thejordanbautista/portfolio/tree/main/tools/accessibility-checker">
              GitHub ↗
            </a>
          </nav>
          <h1>
            Accessibility <em>Checker</em>
          </h1>
          <p className={styles.intro}>
            Paste HTML or open a file. Run up to {Object.keys(rules).length} checks in your browser. Your
            code stays on this device.
          </p>
          <div className={styles.grid}>
            <section aria-label="HTML input">
              <div className={styles.bar}>
                <label htmlFor="source">HTML</label>
                <div className={styles.tools}>
                  <button
                    type="button"
                    onClick={() => {
                      change(sample, true, 'example.html');
                      scan(sample, true);
                    }}
                  >
                    Load example
                  </button>
                  <input
                    id="upload"
                    className={styles.file}
                    type="file"
                    accept=".html,.htm"
                    onChange={open}
                  />
                  <label htmlFor="upload">Open file</label>
                </div>
              </div>
              <div className={styles.editor}>
                <pre ref={gutter} aria-hidden="true">
                  {lines.map((_, i) => i + 1).join('\n')}
                </pre>
                <textarea
                  id="source"
                  ref={editor}
                  wrap="off"
                  spellCheck="false"
                  autoCapitalize="off"
                  autoCorrect="off"
                  value={html}
                  placeholder="Paste your HTML here"
                  aria-describedby="mode-help"
                  onScroll={(e) => {
                    gutter.current.scrollTop = e.target.scrollTop;
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      scan();
                    }
                  }}
                  onChange={(e) =>
                    change(e.target.value, fragment, file === 'example.html' ? 'snippet.html' : file)
                  }
                />
              </div>
              <div className={styles.under}>
                <select
                  aria-label="Scan mode"
                  value={fragment ? 'fragment' : 'document'}
                  onChange={(e) => change(html, e.target.value === 'fragment', file)}
                >
                  <option value="fragment">Snippet</option>
                  <option value="document">Full page</option>
                </select>
                <button className={styles.run} onClick={() => scan()} disabled={busy}>
                  {busy ? 'Checking…' : 'Check HTML'} <span aria-hidden="true">→</span>
                </button>
              </div>
              <p id="mode-help" className={styles.note}>
                {fragment
                  ? 'Snippet mode skips the page title and document language.'
                  : 'Full page mode checks the page title and document language.'}
              </p>
              {error && (
                <p role="alert" className={styles.error}>
                  {error}
                </p>
              )}
            </section>
            <section aria-label="Scan results">
              <div className={styles.bar}>
                <h2 ref={result} tabIndex={-1} aria-live="polite">
                  {issues === null
                    ? busy
                      ? 'Checking…'
                      : 'Results'
                    : issues.length === 0
                      ? 'No findings'
                      : issues.length + ' finding' + (issues.length === 1 ? '' : 's')}
                </h2>
                {issues !== null && <button onClick={download}>Download JSON ↓</button>}
              </div>
              {issues === null && !busy && (
                <p className={styles.message}>Check the current HTML to see results.</p>
              )}
              {issues?.length === 0 && (
                <p className={styles.message}>
                  No issues found by these checks. Next, try the page using a keyboard and a screen reader.
                </p>
              )}
              {issues?.length > 0 && (
                <ol className={styles.list}>
                  {issues.slice(0, limit).map((issue, i) => (
                    <li key={i} className={selected === i ? styles.selected : ''}>
                      <button onClick={() => jump(issue, i)}>
                        <span>{issue.rule}</span>
                        <span>
                          <span className={styles.sr}>Go to </span>Line {issue.line} · Col {issue.column}{' '}
                          <span aria-hidden="true">↖</span>
                        </span>
                      </button>
                      <p>{issue.message}</p>
                      {fixes[issue.rule] && (
                        <details>
                          <summary>Example fix</summary>
                          <pre>{fixes[issue.rule]}</pre>
                        </details>
                      )}
                    </li>
                  ))}
                </ol>
              )}
              {issues?.length > limit && (
                <button className={styles.more} onClick={() => setLimit(limit + pageSize)}>
                  Show more findings
                </button>
              )}
            </section>
          </div>
          <footer>
            <details>
              <summary>What does it check?</summary>
              <ul>
                {Object.entries(rules).map(([key, value]) => (
                  <li key={key}>
                    <code>{key}</code> {value}
                  </li>
                ))}
              </ul>
            </details>
            <p>
              Static HTML checks can miss issues in the rendered page. Review contrast, keyboard navigation,
              and the meaning of labels manually.{' '}
              <a href="https://www.w3.org/WAI/test-evaluate/">W3C testing guide ↗</a>
            </p>
          </footer>
        </div>
      </main>
    </>
  );
}
