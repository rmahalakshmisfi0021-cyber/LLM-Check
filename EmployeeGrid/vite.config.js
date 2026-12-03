import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Forwards Sentry events from /sentry-tunnel to the Sentry ingest host from the DSN,
// so ad blockers and privacy browsers that block *.sentry.io do not drop them.
function sentryTunnelProxy(dsn) {
  if (!dsn) return {};
  const { protocol, host, pathname } = new URL(dsn);
  const projectId = pathname.replace(/^\//, '');
  return {
    '/sentry-tunnel': {
      target: `${protocol}//${host}`,
      changeOrigin: true,
      rewrite: () => `/api/${projectId}/envelope/`,
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react()],
    build: { sourcemap: true },
    server: { host: '0.0.0.0', allowedHosts: true, proxy: sentryTunnelProxy(env.VITE_SENTRY_DSN) },
  };
});
