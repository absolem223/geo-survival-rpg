/**
 * Estado de la ubicación local del jugador (máquina de estados pura, sin efectos).
 * La posición vive solo en memoria del teléfono: no se guarda historial ni se envía al servidor.
 */
export type LocationStatus =
  | 'idle' // todavía no se pidió permiso (se muestra la explicación)
  | 'requesting' // diálogo del sistema abierto
  | 'denied' // el usuario negó; se puede volver a pedir
  | 'blocked' // negado con "no volver a preguntar": hay que ir a Ajustes
  | 'services_off' // ubicación del sistema apagada
  | 'searching' // permiso ok, esperando el primer fix
  | 'tracking' // hay posición
  | 'unavailable'; // sin fix después del tiempo de espera o error del proveedor

export interface Fix {
  lon: number;
  lat: number;
  /** Radio de precisión en metros (null si el proveedor no lo informa). */
  accuracy: number | null;
  timestamp: number;
}

export interface LocationState {
  status: LocationStatus;
  fix: Fix | null;
  /** El último fix es viejo o impreciso. */
  degraded: boolean;
  message: string | null;
}

export type LocationEvent =
  | { type: 'request' }
  | { type: 'skip' }
  | { type: 'permission'; granted: boolean; canAskAgain: boolean }
  | { type: 'services'; enabled: boolean }
  | { type: 'fix'; fix: Fix }
  | { type: 'timeout' }
  | { type: 'error'; message: string }
  | { type: 'stop' };

/** Precisión peor que esto se marca como "señal débil". */
export const POOR_ACCURACY_M = 50;
/** Sin fix en este tiempo → "GPS no disponible" (se sigue escuchando). */
export const FIX_TIMEOUT_MS = 20_000;

export const initialLocationState: LocationState = { status: 'idle', fix: null, degraded: false, message: null };

export function locationReducer(s: LocationState, e: LocationEvent): LocationState {
  switch (e.type) {
    case 'request':
      return { ...s, status: 'requesting', message: null };
    case 'skip':
      return { ...s, status: 'denied', message: 'Explorando sin GPS' };
    case 'permission':
      if (e.granted) return { ...s, status: s.fix ? 'tracking' : 'searching', message: null };
      return { status: e.canAskAgain ? 'denied' : 'blocked', fix: null, degraded: false, message: null };
    case 'services':
      if (e.enabled) return s.status === 'services_off' ? { ...s, status: s.fix ? 'tracking' : 'searching' } : s;
      return { ...s, status: 'services_off', degraded: s.fix !== null };
    case 'fix': {
      if (!Number.isFinite(e.fix.lat) || !Number.isFinite(e.fix.lon)) return s;
      const poor = e.fix.accuracy === null || e.fix.accuracy > POOR_ACCURACY_M;
      return { status: 'tracking', fix: e.fix, degraded: poor, message: null };
    }
    case 'timeout':
      return s.status === 'searching' ? { ...s, status: 'unavailable', message: 'Todavía no hay señal GPS' } : s;
    case 'error':
      return { ...s, status: s.fix ? 'tracking' : 'unavailable', degraded: true, message: e.message };
    case 'stop':
      return s;
  }
}

/** ¿Tiene sentido mostrar el marcador? Un fix viejo se sigue mostrando, marcado como degradado. */
export const hasPosition = (s: LocationState): s is LocationState & { fix: Fix } => s.fix !== null;
