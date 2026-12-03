import * as Sentry from '@sentry/react';
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  debug: true,
  // In dev, send events through the Vite proxy (see vite.config.js) so ad blockers do not drop them.
  tunnel: import.meta.env.DEV ? '/sentry-tunnel' : undefined,
  integrations: [Sentry.browserTracingIntegration()],
  tracesSampleRate: 1.0,
  sendDefaultPii: false,
});

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Sentry.ErrorBoundary fallback={<p role="alert">Something went wrong. The error was sent to Sentry.</p>}>
      <App />
    </Sentry.ErrorBoundary>
  </React.StrictMode>,
);
