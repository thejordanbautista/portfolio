import data from './rail.json' with { type: 'json' };

export const { stations, lines } = data;
export const colors = { A: '#0871bf', B: '#d93437', C: '#51922d', D: '#9251b2', E: '#ea9606', K: '#d44f93' };
export const letters = Object.keys(colors);
export const initial = { routes: '', transfers: false, pin: null, radius: 2, selected: '', paint: {} };

const palette = {
  blue: '#176beb', red: '#df3232', teal: '#00827d', green: '#128654',
  purple: '#7941bf', orange: '#ed5c17', pink: '#ce4387', black: '#1b2e30', yellow: '#eeac00',
};

export function miles(a, b) {
  const radians = Math.PI / 180;
  const h = Math.sin((b[0] - a[0]) * radians / 2) ** 2 +
    Math.cos(a[0] * radians) * Math.cos(b[0] * radians) * Math.sin((b[1] - a[1]) * radians / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

export function results(view) {
  const list = stations.filter(s =>
    (!view.routes || [...view.routes].some(l => s.lines.includes(l))) &&
    (!view.transfers || s.lines.length > 1) &&
    (!view.pin || miles(s.point, view.pin) <= view.radius));
  if (view.pin) list.sort((a, b) => miles(a.point, view.pin) - miles(b.point, view.pin));
  return list;
}

export function focusStation(view, station) {
  return { ...initial, paint: view.paint, selected: station.id };
}

export function near(view, point, radius = 2) {
  return { ...initial, paint: view.paint, pin: point.map(n => +n.toFixed(5)), radius };
}

const normalize = value => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export function findStations(text) {
  const key = normalize(text).replace(/ station$/, '');
  if (!key) return [];
  const exact = stations.find(s => normalize(s.name).replace(/ station$/, '') === key);
  if (exact) return [exact];
  return stations.filter(s => normalize(s.name).includes(key));
}

// Small deterministic grammar. Unsupported prompts leave the current view intact.
export function interpret(view, text) {
  const query = text.trim().toLowerCase().replace(/[?!]+$/, '');
  const clean = query.replace(/^(please )?(show( me)?|find|map|display|highlight|zoom to|locate) (the )?/, '');
  if (/^(reset|everything|all( lines| stations| stops)?|full map|metro)$/.test(clean)) return initial;
  const paint = clean.match(/^(?:paint|color|colour|make|turn) (?:the )?([abcdek])(?: line)? (\w+)$/);
  if (paint && Object.hasOwn(palette, paint[2])) {
    const letter = paint[1].toUpperCase();
    const styles = { ...view.paint, [letter]: palette[paint[2]] };
    if (view.routes && !view.routes.includes(letter)) return { ...initial, paint: styles, routes: letter };
    return { ...view, paint: styles };
  }
  const route = clean.replace(/^(stations|stops) on (the )?/, '').replace(/\blines?\b/g, '')
    .replace(/\band\b|[,+&]/g, ' ').trim();
  if (/^[abcdek](\s+[abcdek])*$/.test(route)) {
    return { ...initial, paint: view.paint, routes: letters.filter(l => route.includes(l.toLowerCase())).join('') };
  }
  if (/^(all )?(transfer(s| stations| stops)?|interchanges?|connections?)$/.test(clean)) {
    return { ...initial, paint: view.paint, transfers: true };
  }
  const nearby = clean.match(/^(?:(?:stations|stops) )?(?:near|around|within (\d+(?:\.\d+)?) (?:miles?|mi) of) (.+)$/);
  const station = findStations(nearby?.[2] ?? clean);
  if (!station.length) return null;
  if (nearby) {
    const radius = Number(nearby[1] ?? 2);
    return radius >= 0.25 && radius <= 15 ? near(view, station[0].point, radius) : null;
  }
  return focusStation(view, station[0]);
}

export function describe(view, count) {
  const station = stations.find(s => s.id === view.selected);
  if (station) return station.name;
  if (view.pin) return count ? 'Within ' + view.radius + (view.radius === 1 ? ' mile' : ' miles') : 'No stops in range';
  if (view.transfers) return 'Transfer stations';
  if (view.routes) return [...view.routes].join(' + ') + (view.routes.length === 1 ? ' Line' : ' Lines');
  return 'LA Metro';
}

export function serialize(view) {
  const params = new URLSearchParams();
  if (view.routes) params.set('lines', view.routes);
  if (view.transfers) params.set('transfers', '1');
  if (view.pin) params.set('near', [...view.pin, view.radius].join(','));
  if (view.selected) params.set('station', view.selected);
  for (const l of letters) if (view.paint[l]) params.set(l, view.paint[l].slice(1));
  return params.toString();
}

export function restore(query) {
  const params = new URLSearchParams(query);
  const paint = {};
  for (const l of letters) {
    const value = '#' + params.get(l);
    if (Object.values(palette).includes(value)) paint[l] = value;
  }
  const view = { ...initial, paint };
  const station = stations.find(s => s.id === params.get('station'));
  if (station) return focusStation(view, station);
  const [lat, lng, radius] = (params.get('near') || '').split(',').map(Number);
  if (lat > 33.4 && lat < 34.55 && lng > -119 && lng < -117.3 && radius >= .25 && radius <= 15) {
    return near(view, [lat, lng], radius);
  }
  if (params.has('transfers')) return { ...view, transfers: true };
  const routes = letters.filter(l => params.get('lines')?.includes(l)).join('');
  return { ...view, routes };
}
