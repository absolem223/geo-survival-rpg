/**
 * Mocks de módulos nativos para Jest:
 * - MapLibre: componentes como Views que guardan sus props (para inspeccionar estilo, fuentes y capas).
 * - expo-location: funciones jest.fn() que cada test configura.
 */
jest.mock('@maplibre/maplibre-react-native', () => {
  const React = require('react');
  const { View } = require('react-native');
  const cameraCalls: unknown[] = [];
  const passthrough = (name: string) => {
    const C = (props: Record<string, unknown>) => React.createElement(View, { testID: props.testID ?? `mlrn-${name}-${props.id ?? ''}`, ...props });
    C.displayName = name;
    return C;
  };
  const Camera = React.forwardRef((props: Record<string, unknown>, ref: unknown) => {
    React.useImperativeHandle(ref, () => ({
      easeTo: (o: unknown) => cameraCalls.push({ fn: 'easeTo', ...(o as object) }),
      flyTo: (o: unknown) => cameraCalls.push({ fn: 'flyTo', ...(o as object) }),
      jumpTo: (o: unknown) => cameraCalls.push({ fn: 'jumpTo', ...(o as object) }),
      zoomTo: (z: number, o: unknown) => cameraCalls.push({ fn: 'zoomTo', zoom: z, ...(o as object) }),
      fitBounds: () => undefined,
      setStop: async () => undefined,
    }));
    return React.createElement(View, { testID: 'mlrn-camera', ...props });
  });
  return {
    Map: passthrough('Map'),
    Camera,
    GeoJSONSource: passthrough('GeoJSONSource'),
    Layer: passthrough('Layer'),
    Images: passthrough('Images'),
    __cameraCalls: cameraCalls,
  };
});

jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  requestBackgroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  watchPositionAsync: jest.fn(),
  enableNetworkProviderAsync: jest.fn(),
}));
