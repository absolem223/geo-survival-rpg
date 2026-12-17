const required = (name: string): string => {
  const v = process.env[name];
  if (!v) throw new Error(`Falta la variable de entorno ${name}`);
  return v;
};

export interface Config {
  port: number;
  host: string;
  databaseUrl: string;
  devAdminToken: string;
  devViewerToken: string | undefined;
  tilesHealthUrl: string | undefined;
  logLevel: string;
}

export function loadConfig(): Config {
  return {
    port: Number(process.env.PORT ?? 3000),
    host: process.env.HOST ?? '0.0.0.0',
    databaseUrl: required('DATABASE_URL'),
    devAdminToken: required('DEV_ADMIN_TOKEN'),
    devViewerToken: process.env.DEV_VIEWER_TOKEN || undefined,
    tilesHealthUrl: process.env.TILES_HEALTH_URL || undefined,
    logLevel: process.env.LOG_LEVEL ?? 'info',
  };
}
