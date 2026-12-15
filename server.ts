import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { initDatabase } from './server/db.ts';
import { registerRoutes } from './server/routes.ts';

const PUBLIC_SPA_ROUTES = new Set([
  '/',
  '/about',
  '/academics',
  '/students',
  '/teachers',
  '/parents',
  '/exams',
  '/materials',
  '/notices',
  '/gallery',
  '/admissions',
  '/websites',
  '/orders',
  '/birthdays',
  '/contact',
  '/privacy-policy',
  '/terms',
]);

function normalizePathname(rawPath: string): string {
  if (!rawPath || rawPath === '/') return '/';
  return rawPath.endsWith('/') ? rawPath.slice(0, -1) : rawPath;
}

function resolveSiteBaseUrl(req: express.Request): string {
  const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl;
  }
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000').split(',')[0].trim();
  return `${proto}://${host}`;
}

function isStaticOrInternalPath(pathname: string): boolean {
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/uploads/') ||
    pathname.startsWith('/assets/') ||
    pathname.startsWith('/src/') ||
    pathname.startsWith('/@') ||
    pathname.startsWith('/node_modules/')
  ) {
    return true;
  }
  // Ignore files with extensions (.js, .css, .png, .webp, .ico, .svg, .webmanifest, etc.)
  return /\.[a-z0-9]{2,12}$/i.test(pathname);
}

async function startServer() {
  await initDatabase();

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // HTTPS redirect in production (behind reverse proxy, skipping localhost)
  app.use((req, res, next) => {
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
    if (process.env.NODE_ENV === 'production' && !isLocal && forwardedProto === 'http') {
      res.redirect(301, `https://${host}${req.originalUrl}`);
      return;
    }

    // Security headers (preserve iframe embedding compatibility)
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (req.secure || forwardedProto === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '15mb' }));

  // SEO: robots.txt (Disallow admin/private/API endpoints)
  app.get('/robots.txt', (req, res) => {
    const baseUrl = resolveSiteBaseUrl(req);
    const body = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      'Disallow: /uploads/',
      'Disallow: /dashboard',
      'Disallow: /admin',
      'Disallow: /login',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
    ].join('\n');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(body);
  });

  // SEO: Dynamic sitemap.xml for all public pages
  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = resolveSiteBaseUrl(req);
    const lastmod = new Date().toISOString().slice(0, 10);
    const routes = Array.from(PUBLIC_SPA_ROUTES);
    const urlsXml = routes
      .map((route) => {
        const loc = route === '/' ? `${baseUrl}/` : `${baseUrl}${route}`;
        const priority = route === '/' ? '1.0' : route === '/privacy-policy' || route === '/terms' ? '0.4' : '0.8';
        const changefreq = route === '/' || route === '/notices' || route === '/birthdays' ? 'daily' : 'weekly';
        return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
      })
      .join('\n');
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  });

  registerRoutes(app);

  // Error handler in Marathi
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Server error:', err.message);
    res.status(500).json({ error: err.message || 'सर्व्हरवर तांत्रिक अडचण आली आहे.' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      '/assets',
      express.static(path.resolve(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );
    app.use(
      express.static(distDir, {
        maxAge: '7d',
        index: false,
      })
    );
    app.get('*', (req, res) => {
      const cleanPath = normalizePathname(req.path);
      const indexFile = path.resolve(distDir, 'index.html');
      if (!fs.existsSync(indexFile)) {
        res.status(404).send('Build not found');
        return;
      }
      if (isStaticOrInternalPath(cleanPath)) {
        res.status(404).json({ error: 'पृष्ठ किंवा फाईल सापडली नाही.' });
        return;
      }
      const isKnownRoute = PUBLIC_SPA_ROUTES.has(cleanPath);
      res.setHeader('Cache-Control', 'no-cache');
      if (!isKnownRoute) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.status(404).sendFile(indexFile);
        return;
      }
      res.sendFile(indexFile);
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    // Ensure unknown page URLs return genuine HTTP 404 while rendering the React 404 page
    app.use(async (req, res, next) => {
      if (req.method !== 'GET') {
        next();
        return;
      }
      const cleanPath = normalizePathname(req.path);
      if (isStaticOrInternalPath(cleanPath) || PUBLIC_SPA_ROUTES.has(cleanPath)) {
        next();
        return;
      }
      const publicFilePath = path.resolve(process.cwd(), 'public', cleanPath.replace(/^\/+/, ''));
      if (fs.existsSync(publicFilePath)) {
        next();
        return;
      }
      try {
        const rawHtml = await fs.promises.readFile(path.resolve(process.cwd(), 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        res.status(404).set({ 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow' }).end(transformed);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
