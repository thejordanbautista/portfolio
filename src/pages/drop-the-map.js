import Head from 'next/head';
import { useEffect, useMemo, useRef, useState } from 'react';
import RailMap from '../metro/RailMap';
import {
  colors, describe, findStations, focusStation, initial, interpret, letters, miles,
  near, restore, results, serialize, stations,
} from '../metro/model.mjs';
import styles from '../metro/demo.module.css';

const suggestions = ['Show transfers', 'Near USC', 'Color E teal'];
const ordered = [...stations].sort((a, b) => a.name.localeCompare(b.name));

export default function DropTheMap() {
  const [history, setHistory] = useState([initial]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [shared, setShared] = useState('');
  const timer = useRef(null);
  const view = history.at(-1);
  const visible = useMemo(() => results(view), [view]);
  const selected = stations.find(s => s.id === view.selected);
  const matches = text.trim().length >= 2 ? findStations(text) : [];
  const count = visible.length;
  const summary = selected ? 'Served by ' + [...selected.lines].join(' · ') :
    count + (count === 1 ? ' station' : ' stations') + (view.pin ? ' · straight-line distance' :
      ' · ' + (view.routes.length || letters.length) + (view.routes.length === 1 ? ' line' : ' lines'));

  useEffect(() => {
    setHistory([restore(window.location.search)]);
    return () => clearTimeout(timer.current);
  }, []);

  function update(next) {
    setText('');
    setError('');
    setShared('');
    const params = serialize(next.at(-1));
    window.history.replaceState(window.history.state, '', location.pathname + (params ? '?' + params : ''));
    setHistory(next);
  }

  function edit(next) {
    if (document.activeElement?.tagName === 'INPUT') document.activeElement.blur();
    if (serialize(next) === serialize(view)) update([...history]);
    else update([...history.slice(-29), next]);
  }

  function run(command) {
    const next = interpret(view, command);
    if (!next) {
      setError('Try a station name, “Show A and E” or “Near Union Station”.');
      return;
    }
    edit(next);
  }

  async function share() {
    const url = location.href;
    try {
      await navigator.clipboard.writeText(url);
      setShared('Copied!');
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setShared(''), 2300);
    } catch {
      window.prompt('Copy this map link', url);
    }
  }

  return (
    <>
      <Head>
        <title>Drop The Map · LA Metro explorer</title>
        <meta name="description" content="Explore LA Metro by line, find transfers and drop a pin to see nearby stations. Share your own map." />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <link rel="canonical" href="https://jordanbautistalazo.com/drop-the-map/" />
      </Head>
      <main className={styles.app}>
        <header className={styles.bar}>
          <a href="/#projects" aria-label="Back to Projects">←<span> Projects</span></a>
          <h1>
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <path d="m2 14 12 6 12-6M2 19l12 6 12-6" stroke="#057970" strokeWidth="2.6" />
              <path d="M2 9 14 3l12 6-12 6Z" fill="#057970"/>
              <circle cx="14" cy="8.7" r="3" fill="#ffac75"/>
            </svg>
            Drop The Map
          </h1>
          <button className={styles.share} onClick={share} aria-live="polite">{shared || 'Copy link'}</button>
        </header>

        <RailMap view={view} visible={visible} onEdit={edit} />

        <section className={styles.panel} aria-label="Edit map">
          <div className={styles.heading}>
            <div aria-live="polite">
              <h2>{describe(view, count)}</h2>
              <p>{summary}</p>
            </div>
            <div className={styles.actions}>
              <button disabled={history.length < 2} onClick={() => update(history.slice(0, -1))}>Undo</button>
              <button disabled={!serialize(view)} onClick={() => edit(initial)}>Reset</button>
            </div>
          </div>
          <form className={styles.form} onSubmit={event => { event.preventDefault(); run(text); }}>
            <div className={styles.entry}>
              <input aria-label="Station or map command" value={text} placeholder="Try “Show the E Line”"
                maxLength={100} autoComplete="off" enterKeyHint="go"
                onChange={event => { setText(event.target.value); setError(''); }} />
              <button aria-label="Apply map command" disabled={!text.trim()}>→</button>
            </div>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <div className={styles.chips}>
              {matches.length ? matches.slice(0, 3).map(s =>
                <button type="button" key={s.id} onClick={() => edit(focusStation(view, s))}>{s.name}</button>
              ) : suggestions.map(command =>
                <button type="button" key={command} onClick={() => run(command)}>{command}</button>
              )}
            </div>
          </form>
          <div className={styles.routes} role="group" aria-label="Show a rail line">
            {letters.map(l => (
              <button key={l} aria-label={l + ' Line'} aria-pressed={view.routes.includes(l)}
                style={{ '--line-color': view.paint[l] || colors[l] }}
                onClick={() => edit({ ...initial, paint: view.paint, routes: view.routes === l ? '' : l })}>
                <span>{l}</span>
              </button>
            ))}
          </div>
          <div className={styles.details}>
            {view.pin ? (
              <>
                <div className={styles.distance}>
                  <span>Radius</span>
                  {[1, 2, 5, 10].map(n => <button key={n} aria-pressed={view.radius === n}
                    onClick={() => edit({ ...view, radius: n })}>{n} mi</button>)}
                </div>
                {visible.length > 0 && <button className={styles.nearest} onClick={() => edit(focusStation(view, visible[0]))}>
                  {visible[0].name} · {miles(view.pin, visible[0].point).toFixed(1)} mi ↗
                </button>}
              </>
            ) : selected ? (
              <button className={styles.nearest} onClick={() => edit(near(view, selected.point))}>Find stations within 2 miles →</button>
            ) : <p>Tap a station for details or tap the map to find nearby stops.</p>}
          </div>
          <div className={styles.browse}>
            <label htmlFor="station">Jump to a station</label>
            <select id="station" value={view.selected} onChange={e => {
              const station = stations.find(s => s.id === e.target.value);
              edit(station ? focusStation(view, station) : initial);
            }}>
              <option value="">All stations</option>
              {ordered.map(s => <option value={s.id} key={s.id}>{s.name}</option>)}
            </select>
          </div>
          <p className={styles.note}>Rail snapshot · Sample commands run locally</p>
        </section>
      </main>
    </>
  );
}
