import { useEffect, useRef, useState } from 'react';
import { colors, letters, lines, stations, focusStation, near } from './model.mjs';
import styles from './demo.module.css';

const names = [
  [34.177, -118.485, 'Van Nuys'], [34.184, -118.307, 'Burbank'],
  [34.146, -118.245, 'Glendale'], [34.186, -118.134, 'Pasadena'],
  [34.179, -117.89, 'Glendora'], [34.039, -117.789, 'Pomona'],
  [34.02, -118.083, 'Montebello'], [33.877, -118.033, 'Cerritos'],
  [33.879, -118.319, 'Gardena'], [33.803, -118.105, 'Long Beach'],
  [33.804, -118.365, 'Torrance'], [33.986, -118.482, 'Venice'],
  [34.067, -118.449, 'Westwood'], [34.119, -118.417, 'Bel Air'],
  [34.069, -118.184, 'Los Angeles'], [33.986, -118.178, 'Maywood'],
];

// Reserve space around stops and earlier labels as the map is panned or zoomed.
function labelMap(map, L, layer, points) {
  layer.clearLayers();
  const size = map.getSize();
  const detail = map.getZoom() >= 11.5;
  const used = stations.map(s => {
    const { x, y } = map.latLngToContainerPoint(s.point);
    return { x, y, width: 10 };
  });
  const candidates = detail
    ? points.map(s => [...s.point, s.name])
    : names;
  for (const [lat, lng, name] of candidates) {
    const point = [lat, lng];
    const pos = map.latLngToContainerPoint(point);
    const x = pos.x;
    const width = Math.ceil(name.length * (size.x < 500 ? 2.85 : 3.6)) + 4;
    if (x < width || x > size.x - width) continue;
    const offsets = detail ? [21, -21] : [0, -9, 9, -17, 17];
    const y = offsets.map(n => pos.y + n).find(candidate =>
      candidate >= 10 && candidate <= size.y - 16 &&
      !used.some(box => Math.abs(candidate - box.y) < 18 && Math.abs(x - box.x) < width + box.width));
    if (y === undefined) continue;
    used.push({ x, y, width });
    const label = document.createElement('span');
    label.textContent = name;
    L.marker(point, {
      pane: 'places', keyboard: false, interactive: false,
      icon: L.divIcon({
        className: styles.place, html: label, iconSize: [240, 18], iconAnchor: [120, 9 + pos.y - y],
      }),
    }).addTo(layer);
  }
}

export default function RailMap({ view, visible, onEdit }) {
  const host = useRef(null);
  const [engine, setEngine] = useState(null);
  const [failed, setFailed] = useState(false);
  const fit = useRef(null);
  const edit = useRef(onEdit);
  useEffect(() => { edit.current = onEdit; }, [onEdit]);

  useEffect(() => {
    let closed = false;
    let map, resize;
    import('leaflet').then(module => {
      if (closed) return;
      const L = module.default ?? module;
      map = L.map(host.current, {
        zoomControl: false, attributionControl: false, zoomSnap: 0, zoomDelta: .8,
        minZoom: 8, maxZoom: 15, maxBounds: [[33.52, -118.86], [34.41, -117.47]],
        maxBoundsViscosity: 1, doubleClickZoom: false, keyboard: true,
      });
      L.imageOverlay('/drop-the-map/basin.svg', [[32, -120], [36, -116]], { interactive: false }).addTo(map);
      const pane = map.createPane('places');
      pane.style.zIndex = 350;
      pane.style.pointerEvents = 'none';
      resize = new ResizeObserver(() => {
        map.invalidateSize({ pan: false });
        fit.current?.();
      });
      resize.observe(host.current);
      setEngine({ map, L });
    }).catch(() => { if (!closed) setFailed(true); });
    return () => {
      closed = true;
      resize?.disconnect();
      map?.remove();
    };
  }, []);

  useEffect(() => {
    if (!engine) return;
    const { map, L } = engine;
    const selected = stations.find(s => s.id === view.selected);
    const bounds = L.latLngBounds(visible.map(s => s.point));
    const radius = view.pin && L.circle(view.pin, { radius: view.radius * 1609.344,
      color: '#066d66', weight: 2, dashArray: '5 4', fillOpacity: .12, interactive: false });
    fit.current = () => {
      if (selected) map.setView(selected.point, 13.5, { animate: false });
      else map.fitBounds(radius ? L.latLng(view.pin).toBounds(view.radius * 3218.688) : bounds, {
        paddingTopLeft: [32, 30], paddingBottomRight: [52, 36], maxZoom: 14, animate: false,
      });
    };
    fit.current();
    const layers = L.layerGroup().addTo(map);
    const color = l => view.paint[l] || colors[l];
    const active = l => !view.routes || view.routes.includes(l);
    for (const l of letters) {
      L.polyline(lines[l], { color: '#faf9f4', weight: 7, opacity: .95, interactive: false }).addTo(layers);
    }
    for (const l of letters.filter(l => !active(l)).concat(letters.filter(active))) {
      L.polyline(lines[l], { color: active(l) ? color(l) : '#c4c4bb', weight: active(l) ? 4 : 2,
        opacity: active(l) ? 1 : .7, interactive: false }).addTo(layers);
    }
    radius?.addTo(layers);
    const labels = L.layerGroup().addTo(layers);
    const refresh = () => labelMap(map, L, labels, visible);
    refresh();
    map.on('moveend', refresh);
    const points = [...visible].sort((a, b) => a.lines.length - b.lines.length);
    for (const station of points) {
      const interchange = station.lines.length > 1;
      const dot = L.circleMarker(station.point, {
        color: interchange ? '#203535' : color(station.lines[0]),
        fillColor: '#fffefa', fillOpacity: 1, radius: interchange ? 5 : 3,
        weight: 2, bubblingMouseEvents: false,
      }).addTo(layers);
      dot.bindTooltip(station.name, { direction: 'top', offset: [0, -7] });
      dot.on('click', () => edit.current(focusStation(view, station)));
    }
    const pin = selected?.point ?? view.pin;
    if (pin) {
      L.marker(pin, { keyboard: false, interactive: false, icon: L.divIcon({
        className: styles.pin, iconSize: [28, 28], iconAnchor: [14, 30],
      }) }).addTo(layers);
    }
    function drop({ latlng, containerPoint }) {
      // A touch close to a tiny stop should select it instead of placing a pin.
      let closest;
      let threshold = 12;
      for (const station of visible) {
        const distance = map.latLngToContainerPoint(station.point).distanceTo(containerPoint);
        if (distance < threshold) {
          closest = station;
          threshold = distance;
        }
      }
      if (closest) return edit.current(focusStation(view, closest));
      const point = [latlng.lat, latlng.lng];
      if (L.latLngBounds([[33.52, -118.86], [34.41, -117.47]]).contains(point)) {
        edit.current(near(view, point, view.radius));
      }
    }
    map.on('click', drop);
    return () => {
      fit.current = null;
      map.off('click', drop);
      map.off('moveend', refresh);
      layers.remove();
    };
  }, [engine, view, visible]);

  return (
    <div className={styles.map}>
      <div className={styles.canvas} ref={host} role="region" aria-label="Rail map. Drag to pan, use plus and minus to zoom, or select a station by name below." />
      {!engine && <p className={styles.loading}>{failed ? 'The map could not load. Reload to retry.' : 'Drawing the rail map…'}</p>}
      <div className={styles.zoom}>
        <button aria-label="Zoom in" onClick={() => engine?.map.zoomIn()}>+</button>
        <button aria-label="Zoom out" onClick={() => engine?.map.zoomOut()}>−</button>
        <button aria-label="Fit results" onClick={() => fit.current?.()}>
          <svg width="19" height="19" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.8" fill="none" aria-hidden="true">
            <path d="M2 7V2H7M13 2H18V7M18 13V18H13M7 18H2V13"/><circle cx="10" cy="10" r="2"/>
          </svg>
        </button>
      </div>
      <div className={styles.credit}>
        <a href="https://gitlab.com/LACMTA/gtfs_rail">LA Metro · Dec 2026</a> · LA County GIS · <a href="https://leafletjs.com/">Leaflet</a>
      </div>
    </div>
  );
}
