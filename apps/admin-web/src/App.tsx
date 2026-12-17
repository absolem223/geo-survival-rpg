import { GAME_CATEGORIES, type LocationCollection } from '@game/contracts';
import { useMemo, useState } from 'react';
import { LocationPanel } from './components/LocationPanel';
import { MapView } from './components/MapView';

const TOKEN_KEY = 'devAdminToken';

export function App() {
  const [selected, setSelected] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [status, setStatus] = useState('Cargando mapa…');
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) ?? '');
  const [loaded, setLoaded] = useState<LocationCollection['features']>([]);
  const [query, setQuery] = useState('');
  const [flyTo, setFlyTo] = useState<[number, number] | null>(null);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return loaded
      .filter((f) => `${f.properties.originalName ?? ''} ${f.properties.fictionName}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [query, loaded]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">▣</span> LA PLATA <span className="muted">· admin del mundo</span>
        </div>
        <div className="search">
          <input placeholder="Buscar en pantalla (ej. Catedral)" value={query} onChange={(e) => setQuery(e.target.value)} />
          {matches.length > 0 && (
            <ul>
              {matches.map((f) => (
                <li key={f.id}>
                  <button onClick={() => { setSelected(f.id); setFlyTo(f.geometry.coordinates); setQuery(''); }}>
                    <b>{f.properties.fictionName}</b> <span className="muted">{f.properties.originalName} · {GAME_CATEGORIES[f.properties.category].label}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <label className="token">
          Token admin (dev)
          <input
            type="password"
            value={token}
            onChange={(e) => { setToken(e.target.value); localStorage.setItem(TOKEN_KEY, e.target.value); }}
          />
        </label>
      </header>
      <main className="body">
        <MapView
          selectedId={selected}
          refreshKey={refreshKey}
          onSelect={setSelected}
          onStatus={setStatus}
          onLoaded={(fc) => setLoaded(fc.features)}
          flyTo={flyTo}
        />
        {selected && (
          <LocationPanel id={selected} token={token} onSaved={() => setRefreshKey((k) => k + 1)} onClose={() => setSelected(null)} />
        )}
      </main>
      <footer className="statusbar">{status}</footer>
    </div>
  );
}
