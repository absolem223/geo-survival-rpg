import {
  CONDITIONS,
  GAME_CATEGORIES,
  GAME_CATEGORY_IDS,
  RISK_LEVELS,
  VEGETATION_LEVELS,
  type AuditList,
  type Fiction,
  type LocationDetail,
} from '@game/contracts';
import { useEffect, useState } from 'react';
import { api, ApiError } from '../api';

interface Props {
  id: string;
  token: string;
  onSaved: () => void;
  onClose: () => void;
}

const FIELD_LABELS: Record<string, string> = { name: 'Nombre', category: 'Categoría', condition: 'Estado', vegetation: 'Vegetación', risk: 'Riesgo' };

const label = (field: string, value: unknown): string => {
  const v = String(value);
  if (field === 'category') return GAME_CATEGORIES[v as keyof typeof GAME_CATEGORIES]?.label ?? v;
  if (field === 'condition') return CONDITIONS[v as keyof typeof CONDITIONS] ?? v;
  if (field === 'vegetation') return VEGETATION_LEVELS[v as keyof typeof VEGETATION_LEVELS] ?? v;
  if (field === 'risk') return RISK_LEVELS[v as keyof typeof RISK_LEVELS] ?? v;
  return v;
};

export function LocationPanel({ id, token, onSaved, onClose }: Props) {
  const [loc, setLoc] = useState<LocationDetail | null>(null);
  const [form, setForm] = useState<Fiction | null>(null);
  const [audit, setAudit] = useState<AuditList['entries']>([]);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [d, a] = await Promise.all([api.location(id), api.audit(id)]);
    setLoc(d);
    setForm(d.fiction);
    setAudit(a.entries);
  };

  useEffect(() => {
    setMessage(null);
    setLoc(null);
    load().catch((e: Error) => setMessage({ kind: 'error', text: e.message }));
  }, [id]);

  if (!loc || !form) return <aside className="panel"><p className="muted">Cargando…</p></aside>;

  const blocked = (c: keyof typeof GAME_CATEGORIES) => {
    const kind = GAME_CATEGORIES[c].kind;
    if (loc.safety.sensitive && (kind === 'loot' || kind === 'combat')) return 'no permitido en lugares sensibles';
    if (kind === 'loot' && !loc.safety.publicAccess) return 'sin acceso público';
    return null;
  };

  const dirty = (Object.keys(form) as (keyof Fiction)[]).filter((k) => form[k] !== loc.fiction[k]);

  const save = async () => {
    if (!dirty.length) return;
    setSaving(true);
    setMessage(null);
    try {
      const patch = Object.fromEntries(dirty.map((k) => [k, form[k]]));
      const updated = await api.updateFiction(id, patch, token);
      setLoc(updated);
      setForm(updated.fiction);
      setAudit((await api.audit(id)).entries);
      setMessage({ kind: 'ok', text: 'Cambios guardados' });
      onSaved();
    } catch (e) {
      const text = e instanceof ApiError && e.status === 401 ? 'Falta el token de administrador (arriba a la derecha)' : (e as Error).message;
      setMessage({ kind: 'error', text });
    } finally {
      setSaving(false);
    }
  };

  const set = <K extends keyof Fiction>(k: K, v: Fiction[K]) => setForm({ ...form, [k]: v });

  return (
    <aside className="panel">
      <header className="panel-head">
        <div>
          <div className="eyebrow">{GAME_CATEGORIES[loc.fiction.category].label}</div>
          <h2>{loc.fiction.name}</h2>
        </div>
        <button className="ghost" onClick={onClose} aria-label="Cerrar">✕</button>
      </header>

      {loc.safety.sensitive ? (
        <div className="badge badge-protected">Lugar sensible · {loc.safety.sensitiveReason}. No puede ser zona de saqueo ni de combate.</div>
      ) : (
        <div className="badge">{loc.safety.publicAccess ? 'Accesible desde el espacio público' : 'Sin acceso público: no puede ser punto de saqueo'}</div>
      )}

      <section>
        <h3>Ficción (editable)</h3>
        <label>
          Nombre ficticio
          <input value={form.name} maxLength={120} onChange={(e) => set('name', e.target.value)} />
        </label>
        <label>
          Categoría
          <select value={form.category} onChange={(e) => set('category', e.target.value as Fiction['category'])}>
            {GAME_CATEGORY_IDS.map((c) => {
              const why = blocked(c);
              return (
                <option key={c} value={c} disabled={Boolean(why)}>
                  {GAME_CATEGORIES[c].label}{why ? ` (${why})` : ''}
                </option>
              );
            })}
          </select>
        </label>
        <div className="row3">
          <label>
            Estado
            <select value={form.condition} onChange={(e) => set('condition', e.target.value as Fiction['condition'])}>
              {Object.entries(CONDITIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>
            Vegetación
            <select value={form.vegetation} onChange={(e) => set('vegetation', e.target.value as Fiction['vegetation'])}>
              {Object.entries(VEGETATION_LEVELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>
            Riesgo
            <select value={form.risk} onChange={(e) => set('risk', e.target.value as Fiction['risk'])}>
              {Object.entries(RISK_LEVELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>
        <button className="primary" disabled={!dirty.length || saving} onClick={() => void save()}>
          {saving ? 'Guardando…' : dirty.length ? `Guardar cambios (${dirty.length})` : 'Sin cambios'}
        </button>
        {message && <p className={message.kind === 'ok' ? 'ok' : 'error'}>{message.text}</p>}
      </section>

      <section>
        <h3>Datos reales (OpenStreetMap)</h3>
        <dl>
          <dt>Nombre original</dt><dd>{loc.original.name ?? '—'}</dd>
          <dt>Categoría OSM</dt><dd><code>{loc.original.category}</code></dd>
          <dt>Referencia</dt>
          <dd>
            <a href={`https://www.openstreetmap.org/${loc.original.osmType}/${loc.original.osmId}`} target="_blank" rel="noreferrer">
              {loc.original.osmType}/{loc.original.osmId}
            </a>
          </dd>
          <dt>Coordenadas</dt><dd>{loc.geometry.coordinates[1].toFixed(5)}, {loc.geometry.coordinates[0].toFixed(5)}</dd>
        </dl>
        <details>
          <summary>Etiquetas OSM ({Object.keys(loc.original.tags).length})</summary>
          <table className="tags"><tbody>
            {Object.entries(loc.original.tags).sort().map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td></tr>)}
          </tbody></table>
        </details>
      </section>

      <section>
        <h3>Historial de cambios</h3>
        {audit.length === 0 && <p className="muted">Sin cambios desde la importación (creado por {loc.updatedBy}).</p>}
        <ol className="audit">
          {audit.map((a) => (
            <li key={a.id}>
              <div className="muted">{new Date(a.at).toLocaleString('es-AR')} · {a.actor}</div>
              {Object.entries(a.changes).map(([f, c]) => (
                <div key={f}>{FIELD_LABELS[f] ?? f}: <s>{label(f, c.from)}</s> → <b>{label(f, c.to)}</b></div>
              ))}
            </li>
          ))}
        </ol>
      </section>
    </aside>
  );
}
