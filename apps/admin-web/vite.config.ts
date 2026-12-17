import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// En desarrollo, todo lo que no es la UI va al gateway Caddy de Compose (mismo origen en producción).
const gateway = process.env.GATEWAY_URL ?? 'http://localhost:8080';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: Object.fromEntries(['/api', '/health', '/ready', '/tiles', '/fonts'].map((p) => [p, gateway])),
  },
  build: { outDir: 'dist', sourcemap: true },
});
