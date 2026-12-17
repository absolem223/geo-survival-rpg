/**
 * GPS en primer plano con expo-location.
 * - Pide solo el permiso de primer plano (nunca el de segundo plano).
 * - Escucha la posición mientras la pantalla del mapa está montada y la app en primer plano.
 * - No persiste ni envía la posición.
 */
import * as Location from 'expo-location';
import { useCallback, useEffect, useReducer, useRef } from 'react';
import { AppState, Linking } from 'react-native';
import { FIX_TIMEOUT_MS, initialLocationState, locationReducer, type Fix } from './locationState';

const WATCH_OPTIONS: Location.LocationOptions = {
  accuracy: Location.Accuracy.High,
  timeInterval: 2000,
  distanceInterval: 2,
};

const toFix = (l: Location.LocationObject): Fix => ({
  lon: l.coords.longitude,
  lat: l.coords.latitude,
  accuracy: l.coords.accuracy ?? null,
  timestamp: l.timestamp,
});

export function useForegroundLocation() {
  const [state, dispatch] = useReducer(locationReducer, initialLocationState);
  const sub = useRef<Location.LocationSubscription | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const granted = useRef(false);

  const stopWatching = useCallback(() => {
    sub.current?.remove();
    sub.current = null;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const startWatching = useCallback(async () => {
    if (sub.current) return;
    const enabled = await Location.hasServicesEnabledAsync().catch(() => false);
    dispatch({ type: 'services', enabled });
    if (!enabled) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => dispatch({ type: 'timeout' }), FIX_TIMEOUT_MS);
    try {
      sub.current = await Location.watchPositionAsync(
        WATCH_OPTIONS,
        (loc) => {
          if (timer.current) clearTimeout(timer.current);
          timer.current = null;
          dispatch({ type: 'fix', fix: toFix(loc) });
        },
        (reason) => dispatch({ type: 'error', message: `GPS: ${reason}` }),
      );
    } catch (e) {
      dispatch({ type: 'error', message: e instanceof Error ? e.message : 'No se pudo iniciar el GPS' });
    }
  }, []);

  /** Pide el permiso (lo dispara el usuario desde la tarjeta explicativa). */
  const request = useCallback(async () => {
    dispatch({ type: 'request' });
    try {
      const res = await Location.requestForegroundPermissionsAsync();
      granted.current = res.granted;
      dispatch({ type: 'permission', granted: res.granted, canAskAgain: res.canAskAgain });
      if (res.granted) await startWatching();
    } catch (e) {
      dispatch({ type: 'error', message: e instanceof Error ? e.message : 'No se pudo pedir el permiso' });
    }
  }, [startWatching]);

  const skip = useCallback(() => dispatch({ type: 'skip' }), []);

  /** Ubicación del sistema apagada: Android muestra su diálogo para activarla. */
  const enableServices = useCallback(async () => {
    try {
      await Location.enableNetworkProviderAsync();
    } catch {
      /* el usuario dijo que no */
    }
    stopWatching();
    await startWatching();
  }, [startWatching, stopWatching]);

  const openSettings = useCallback(() => void Linking.openSettings(), []);

  // Si el permiso ya estaba concedido (por ejemplo, de una sesión anterior), arranca directo.
  useEffect(() => {
    let alive = true;
    void Location.getForegroundPermissionsAsync()
      .then((res) => {
        if (!alive || !res.granted) return;
        granted.current = true;
        dispatch({ type: 'permission', granted: true, canAskAgain: res.canAskAgain });
        return startWatching();
      })
      .catch(() => undefined);
    return () => {
      alive = false;
      stopWatching();
    };
  }, [startWatching, stopWatching]);

  // En segundo plano no se escucha el GPS. Al volver se revisa permiso y servicios (pudieron cambiar en Ajustes).
  useEffect(() => {
    const s = AppState.addEventListener('change', (st) => {
      if (st !== 'active') {
        stopWatching();
        return;
      }
      void Location.getForegroundPermissionsAsync()
        .then((res) => {
          if (res.granted !== granted.current) {
            granted.current = res.granted;
            dispatch({ type: 'permission', granted: res.granted, canAskAgain: res.canAskAgain });
          }
          if (res.granted) return startWatching();
        })
        .catch(() => undefined);
    });
    return () => s.remove();
  }, [startWatching, stopWatching]);

  return { state, request, skip, enableServices, openSettings };
}
