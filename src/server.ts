import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import { environment } from './environments/environment';
import type * as SentryNode from '@sentry/node';

let Sentry: typeof SentryNode | undefined;

if (environment.SENTRY_DSN) {
  Sentry = await import('@sentry/node');
  Sentry.init({
    dsn: environment.SENTRY_DSN,
    environment: environment.SENTRY_ENVIRONMENT,
    release: environment.SENTRY_RELEASE || undefined,
    // Kept low: the VPS has a single vCPU and every traced render adds overhead.
    tracesSampleRate: 0.01,
    // Sentry 11 dropped `sendDefaultPii` and collects everything by default:
    // opt out explicitly. Only the user agent is kept for debugging.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: { request: { allow: ['user-agent'] }, response: false },
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
    },
    beforeSend(event) {
      // Drop SSR hostname rejection errors — caused by security scanners (Censys, Shodan)
      // hitting the VPS hostname directly. The hostname guard middleware handles these at
      // the Express level; this filter is a defensive fallback for any that slip through.
      const isHostnameRejection = event.exception?.values?.some(
        ex => ex.value?.includes('URL with hostname') && ex.value?.includes('is not allowed')
      );
      if (isHostnameRejection) {
        return null;
      }

      if (event.request?.url) {
        try {
          const url = new URL(event.request.url);
          url.search = '';
          url.hash = '';
          event.request.url = url.toString();
        } catch {
          event.request.url = event.request.url.split(/[?#]/u, 1)[0];
        }
      }
      return event;
    },
  });
}

const serverDistFolder = dirname(fileURLToPath(import.meta.url));
const browserDistFolder = resolve(serverDistFolder, '../browser');

const app = express();

const ALLOWED_HOSTS = new Set([
  'www.zeffyrmusic.com',
  'zeffyrmusic.com',
  'data.zeffyrmusic.com',
  '127.0.0.1',
  'localhost',
]);

// Proxy headers (`Forwarded` / `X-Forwarded-*`) the SSR engine may use to rebuild the
// request URL. Empty on purpose (least privilege, see
// https://angular.dev/best-practices/security#configuring-trusted-proxy-headers):
// - the app never reads the request origin: canonical URLs come from
//   environment.URL_BASE and SSR redirects are path-only;
// - Apache mod_proxy appends to (rather than overrides) client-supplied
//   X-Forwarded-* values, and the engine reads the first one, so trusting them would
//   let a client choose it. Only add a header here once Apache unsets the client
//   value first (`RequestHeader unset <name> early`).
// Passed explicitly so NG_TRUST_PROXY_HEADERS on the host cannot widen it silently.
const TRUSTED_PROXY_HEADERS: readonly string[] = [];

// Angular v22 SSR engine (replaces the deprecated CommonEngine). It reads the
// server manifest emitted by the build, so no bootstrap/documentFilePath is passed.
// `allowedHosts` blocks SSRF: an unknown hostname yields a 400 instead of rendering.
const angularApp = new AngularNodeAppEngine({
  allowedHosts: [...ALLOWED_HOSTS],
  trustProxyHeaders: TRUSTED_PROXY_HEADERS,
});

app.disable('x-powered-by');
app.set('etag', false);

// Hostname guard — runs before all other middleware to silently drop requests from
// security scanners (Censys, Shodan, Nmap) that hit the VPS hostname directly or send
// no Host header (hostname becomes undefined). Destroying the socket avoids confirming
// that a server is running, preventing technology fingerprinting by scanners.
app.use((req, _res, next) => {
  if (ALLOWED_HOSTS.has(req.hostname)) {
    next();
    return;
  }
  req.socket.destroy();
});

app.use(cookieParser());

// Hashed static assets (JS, CSS, hashed fonts) — long-lived immutable cache.
// Angular appends a content hash to filenames, so no cache invalidation needed.
app.get(
  '/{*path}',
  express.static(browserDistFolder, {
    maxAge: '1y',
    immutable: true,
    index: false,
    redirect: false,
    lastModified: false,
    setHeaders: (res, filePath) => {
      // HTML files must never be cached
      if (filePath.endsWith('.html')) {
        res.set('Cache-Control', 'no-store');
        return;
      }
      // Un-hashed assets (images, fonts, i18n JSON) — revalidate daily.
      // These filenames never change, so long-lived immutable cache is unsafe.
      if (filePath.includes('/assets/')) {
        res.set('Cache-Control', 'public, max-age=86400');
      }
    },
  })
);

// All other responses (SSR, index.html fallback) — never cache
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// API fallback — returns empty JSON when no backend is proxied.
// Active only when URL_SERVER is a relative path (e.g. /api/ in e2e builds).
// In production/staging, URL_SERVER is an absolute URL so this route is never registered.
if (environment.URL_SERVER.startsWith('/')) {
  app.use('/api', (_req, res) => {
    res.json({});
  });
}

// Apache adds X-Forwarded-For/Host/Server to every proxied request. The engine drops
// untrusted proxy headers anyway, but logs a console.warn for each one on every
// render. Dropping them here first gives the same result without flooding the PM2
// error log.
const stripUntrustedProxyHeaders = (headers: express.Request['headers']): void => {
  for (const key of Object.keys(headers)) {
    const isProxyHeader = key === 'forwarded' || key.startsWith('x-forwarded-');
    if (isProxyHeader && !TRUSTED_PROXY_HEADERS.includes(key)) {
      delete headers[key];
    }
  }
};

// Scanners request paths such as `//` or `//foo`. Angular's server location rejects them
// (NG05702), which surfaces as a 500 and a Sentry error: answer 400 without rendering.
// The parsed pathname is checked because `/\foo` and `/.//foo` also normalize to `//foo`.
app.use((req, res, next) => {
  const pathname = URL.parse(`http://localhost${req.originalUrl}`)?.pathname;
  if (!pathname || pathname.startsWith('//')) {
    res.status(400).end();
    return;
  }
  next();
});

// SSR — the engine populates the REQUEST / RESPONSE_INIT DI tokens itself, so
// per-request providers are no longer wired here (see app.config.server.ts for
// APP_BASE_HREF). Returns null for non-Angular routes, which fall through to 404.
app.use('/{*path}', (req, res, next) => {
  stripUntrustedProxyHeaders(req.headers);
  angularApp
    .handle(req)
    .then(response => (response ? writeResponseToNodeResponse(response, res) : next()))
    .catch(next);
});

// Sentry Express error handler — must be after all routes but before app.listen
if (Sentry) {
  Sentry.setupExpressErrorHandler(app);
}

if (isMainModule(import.meta.url) || process.env['PM2_USAGE']) {
  const port = Number(process.env['PORT']) || 4000;
  // Loopback only: Apache is the sole public entry point. Without an explicit host, Node
  // listens on every interface and the port is reachable from the Internet.
  app.listen(port, '127.0.0.1', () => {
    console.log(`Node Express server listening on http://127.0.0.1:${port}`);
  });
}

export const reqHandler = createNodeRequestHandler(app);
