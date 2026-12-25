import WebsiteCheck from '../components/WebsiteCheck';
import Head from 'next/head';
import { useEffect, useRef, useState } from 'react';
import { check, rules, writeLabel } from '../../tools/accessibility-checker/check.mjs';
import styles from '../styles/checker.module.css';

const sample = `<main>
  <h1>Get the newsletter</h1>
  <p style="color:#94a3a0; background:#fff">
    One email every Friday.
  </p>
  <img src="postcard.jpg">
  <form>
    <input type="email" placeholder="Email">
    <button>
      <span aria-hidden="true">→</span>
    </button>
  </form>
</main>`;
const fixes = {
  'range-value': '<div role="slider" aria-label="Volume" aria-valuenow="50" tabindex="0"></div>',
  'table-headers': '<th id="price" scope="col">Price</th>\n<td headers="price">$20</td>',
  'table-scope': '<th scope="col">Price</th>',
  'summary-name': '<details><summary>Shipping options</summary>…</details>',
  'aria-token': '<div aria-live="polite">Saved</div>',
  'label-conflict': '<label>City <input></label>\n<label>State <input></label>',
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
const original = check(sample, { fragment: true, fixes: true });

function Action({ issue, apply }) {
  const { contrast, edit, prompt } = issue;
  function submit(event) {
    event.preventDefault();
    const text = event.currentTarget.elements.wording.value.trim();
    if (text) apply(prompt, text);
  }
  return (
    <>
      {contrast && (
        <div className={styles.contrast}>
          <span>
            <i style={{ background: contrast.foreground }} />
            {contrast.foreground} · {contrast.ratio}:1
          </span>
          <span aria-hidden="true">→</span>
          <span>
            <i style={{ background: contrast.suggested }} />
            {contrast.suggested} · {contrast.suggestedRatio}:1
          </span>
        </div>
      )}
      <div className={styles.actions}>
        {edit && (
          <button className={styles.fix} onClick={() => apply(edit)}>
            {contrast ? 'Apply color' : issue.rule === 'img-alt' ? 'Mark decorative' : edit.title}
          </button>
        )}
        {prompt && (
          <details className={styles.write}>
            <summary>{prompt.title}</summary>
            <form onSubmit={submit}>
              <input
                name="wording"
                aria-label={prompt.title}
                placeholder={prompt.title}
                required
                pattern=".*\S.*"
                maxLength={500}
              />
              <button type="submit" className={styles.fix}>
                Apply
              </button>
            </form>
          </details>
        )}
        {contrast && (
          <a
            href="https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html"
            target="_blank"
            rel="noreferrer"
          >
            WCAG 1.4.3 ↗
          </a>
        )}
      </div>
    </>
  );
}
export default function Checker() {
  const [website, setWebsite] = useState(false);
  useEffect(() => {
    const sync = () => setWebsite(window.location.hash === '#url');
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  function switchMode(isWebsite) {
    window.history.replaceState(window.history.state, '', isWebsite ? '#url' : '#html');
    setWebsite(isWebsite);
  }
  const [html, setHtml] = useState(sample);
  const [fragment, setFragment] = useState(true);
  const [file, setFile] = useState('example.html');
  const [issues, setIssues] = useState(original);
  const [history, setHistory] = useState([]);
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
  function change(value, mode = fragment, name = 'snippet.html', keepHistory = false) {
    if (!keepHistory) setHistory([]);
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
  function type(value, mode = fragment) {
    change(value, mode, file === 'example.html' ? 'snippet.html' : file);
    if (!value.trim()) return;
    job.current = { timer: setTimeout(() => scan(value, mode, false), 450) };
  }
  function scan(value = html, mode = fragment, focus = true) {
    stop();
    setBusy(false);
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
      if (focus) requestAnimationFrame(() => result.current?.focus());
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
    const range = issue.edit;
    if (range && range.end > range.start) input.setSelectionRange(range.start, range.end);
    else input.setSelectionRange(position, end);
    const line = html.slice(0, input.selectionStart).split('\n').length;
    input.scrollTop = Math.max(0, (line - 3) * parseFloat(getComputedStyle(input).lineHeight));
    gutter.current.scrollTop = input.scrollTop;
    setSelected(index);
  }
  function apply(edit, wording) {
    const { start, end, text } = wording ? writeLabel(html, edit, wording) : edit;
    const value = html.slice(0, start) + text + html.slice(end);
    if (new Blob([value]).size > maxBytes) {
      setError('This edit would exceed 512 KB. Use the CLI for larger files.');
      return;
    }
    setHistory((prev) => [...prev.slice(-9), html]);
    change(value, fragment, file, true);
    scan(value, fragment);
  }
  function undo() {
    const value = history.at(-1);
    setHistory(history.slice(0, -1));
    change(value, fragment, file, true);
    scan(value, fragment);
  }
  function save(blob, name) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  function download() {
    const data = { files: 1, issues: issues.map(({ edit, prompt, ...issue }) => ({ file, ...issue })) };
    save(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
      'accessibility-report.json',
    );
  }
  return (
    <>
      <Head>
        <title>Accessibility Checker · Jordan Bautista-Lazo</title>
        <meta
          name="description"
          content="Check a live website at desktop or mobile size, or fix accessibility issues in HTML locally."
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
          <div className={styles.modes} role="group" aria-label="Check accessibility">
            <button aria-pressed={!website} onClick={() => switchMode(false)}>
              HTML
            </button>
            <button aria-pressed={website} onClick={() => switchMode(true)}>
              Website URL
            </button>
          </div>
          <div hidden={!website}>
            <WebsiteCheck save={save} />
          </div>
          <div hidden={website}>
            <p className={styles.intro}>
              {Object.keys(rules).length} checks as you type. Review fixes and save the edited HTML. Your code
              stays on this device.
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
                    onChange={(e) => type(e.target.value)}
                  />
                </div>
                <div className={styles.under}>
                  <select
                    aria-label="Scan mode"
                    value={fragment ? 'fragment' : 'document'}
                    onChange={(e) => type(html, e.target.value === 'fragment')}
                  >
                    <option value="fragment">Snippet</option>
                    <option value="document">Full page</option>
                  </select>
                  <button className={styles.run} onClick={() => scan()} disabled={busy}>
                    {busy ? 'Checking…' : 'Check HTML'} <span aria-hidden="true">→</span>
                  </button>
                </div>
                <div className={styles.fileActions}>
                  <button
                    disabled={!html.trim() || busy || !!error}
                    onClick={() =>
                      save(
                        new Blob([html], { type: 'text/plain;charset=utf-8' }),
                        file.replace(/\.html?$/i, '') + '-edited.html',
                      )
                    }
                  >
                    Save HTML ↓
                  </button>
                  {history.length > 0 && (
                    <button disabled={busy} onClick={undo}>
                      Undo fix
                    </button>
                  )}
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
                        <button className={styles.jump} onClick={() => jump(issue, i)}>
                          <span>{issue.rule}</span>
                          <span>
                            <span className={styles.sr}>Go to </span>Line {issue.line} · Col {issue.column}{' '}
                            <span aria-hidden="true">↖</span>
                          </span>
                        </button>
                        <p>{issue.message}</p>
                        <Action issue={issue} apply={apply} />
                        {fixes[issue.rule] && !issue.prompt && !issue.edit && (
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
                Contrast checks cover supported inline colors. Verify rendered styles, keyboard navigation and
                screen reader output manually.{' '}
                <a href="https://www.w3.org/WAI/test-evaluate/">W3C testing guide ↗</a>
              </p>
            </footer>
          </div>
        </div>
      </main>
    </>
  );
}
