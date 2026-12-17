import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createWorldApi } from './api/client';
import { serverConfig } from './config';
import { MapScreen } from './MapScreen';

export default function App() {
  const api = useMemo(() => createWorldApi(serverConfig.apiBaseUrl), []);
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <MapScreen api={api} server={serverConfig} />
    </SafeAreaProvider>
  );
}
