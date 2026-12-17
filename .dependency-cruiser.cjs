/** Reglas de límites entre módulos (ver docs/ARCHITECTURE.md). */
module.exports = {
  forbidden: [
    {
      name: 'no-cross-module-internals',
      comment: 'Un módulo solo puede usar la API pública (index.ts) de otro módulo, importándolo por nombre de paquete.',
      severity: 'error',
      from: { path: '^modules/([^/]+)/' },
      to: { path: '^modules/([^/]+)/', pathNot: ['^modules/$1/', '^modules/[^/]+/src/index\\.ts$'] },
    },
    {
      name: 'apps-use-public-api-only',
      comment: 'Las apps no importan archivos internos de módulos ni paquetes; solo su index.ts.',
      severity: 'error',
      from: { path: '^apps/' },
      to: { path: '^(modules|packages)/[^/]+/src/(?!index\\.ts$)' },
    },
    {
      name: 'contracts-are-leaf',
      comment: 'packages/contracts no depende de módulos ni apps.',
      severity: 'error',
      from: { path: '^packages/contracts/' },
      to: { path: '^(modules|apps)/' },
    },
    {
      name: 'mobile-is-a-client',
      comment: 'La app móvil solo habla con el servidor por HTTP: usa contracts y map-style, nunca módulos del servidor.',
      severity: 'error',
      from: { path: '^apps/mobile/' },
      to: { path: '^(modules|apps/server|packages/(kernel|testing))/' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.base.json' },
    exclude: { path: '(node_modules|dist|apps/mobile/android)' },
    combinedDependencies: true,
  },
};
