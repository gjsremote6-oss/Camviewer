import dns from 'node:dns/promises';
import express from 'express';
import type {Request, Response} from 'express';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import {Readable} from 'node:stream';
import {fileURLToPath} from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

function isBlockedIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === '::1' || normalized === '::') return true;
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
  if (normalized.startsWith('fe80') || normalized.startsWith('ff')) return true;
  if (normalized.startsWith('::ffff:')) {
    return isBlockedIpv4(normalized.slice(7));
  }
  return false;
}

async function validatePublicUrl(raw: string): Promise<URL | null> {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }
  const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    return null;
  }
  const ipVersion = net.isIP(host);
  if (ipVersion === 4 && isBlockedIpv4(host)) return null;
  if (ipVersion === 6 && isBlockedIpv6(host)) return null;
  if (ipVersion === 0) {
    try {
      const addresses = await dns.lookup(host, {all: true});
      if (!addresses.length) return null;
      for (const entry of addresses) {
        if (entry.family === 4 && isBlockedIpv4(entry.address)) return null;
        if (entry.family === 6 && isBlockedIpv6(entry.address)) return null;
      }
    } catch {
      return null;
    }
  }
  return parsed;
}

async function createServer() {
  const app = express();
  app.use(express.json({limit: '256kb'}));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({status: 'ok'});
  });

  app.post('/api/probe', async (req: Request, res: Response) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ok: false, error: 'URL stream tidak boleh kosong.'});
      return;
    }
    if (rawUrl.toLowerCase().startsWith('rtsp://') || rawUrl.toLowerCase().startsWith('rtsps://')) {
      res.status(400).json({
        ok: false,
        isRtsp: true,
        error: 'Browser/PWA tidak dapat membuka protokol RTSP secara langsung. Gunakan bridge MediaMTX/FFmpeg ke HLS atau aplikasi Android Native.',
      });
      return;
    }
    const target = await validatePublicUrl(rawUrl);
    if (!target) {
      res.status(400).json({
        ok: false,
        isLocalOrBlocked: true,
        error: 'Server cloud hanya dapat menguji URL HTTP/HTTPS publik. Untuk IP LAN lokal (192.168.x.x), akses langsung dari browser HP yang satu jaringan Wi-Fi.',
      });
      return;
    }

    const startedAt = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(target.toString(), {
        method: 'GET',
        signal: controller.signal,
        headers: {'User-Agent': 'LensaCam/1.0'},
        redirect: 'manual',
      });
      const contentType = response.headers.get('content-type') || '';
      const latencyMs = Date.now() - startedAt;
      controller.abort();
      res.json({
        ok: response.ok,
        status: response.status,
        contentType,
        latencyMs,
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: 'Tidak dapat terhubung ke URL stream dalam 5 detik.',
      });
    } finally {
      clearTimeout(timer);
    }
  });

  app.get('/api/stream-proxy', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    const target = await validatePublicUrl(rawUrl);
    if (!target) {
      res.status(400).json({error: 'URL proxy harus berupa HTTP/HTTPS publik yang valid.'});
      return;
    }

    const controller = new AbortController();
    req.on('close', () => controller.abort());

    try {
      const upstream = await fetch(target.toString(), {
        signal: controller.signal,
        headers: {'User-Agent': 'LensaCam/1.0'},
        redirect: 'manual',
      });
      if (upstream.status >= 300 && upstream.status < 400) {
        res.status(400).json({error: 'Redirect tidak diizinkan oleh proxy.'});
        return;
      }
      const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
      const allowed =
        contentType.includes('mpegurl') ||
        contentType.includes('mp2t') ||
        contentType.includes('image/') ||
        contentType.includes('video/') ||
        contentType.includes('multipart/x-mixed-replace');

      if (!allowed) {
        res.status(415).json({error: 'Tipe konten bukan aliran video/gambar yang didukung.'});
        return;
      }

      res.status(upstream.status);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');

      if (!upstream.body) {
        res.end();
        return;
      }
      Readable.fromWeb(upstream.body as Parameters<typeof Readable.fromWeb>[0]).pipe(res);
    } catch {
      if (!res.headersSent) {
        res.status(502).json({error: 'Gagal mengambil aliran dari sumber eksternal.'});
      } else {
        res.end();
      }
    }
  });

  const httpServer = http.createServer(app);

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output missing.');
      }
    });
  } else {
    const {createServer: createViteServer} = await import('vite');
    const disableHmr =
      process.env.DISABLE_HMR === 'true' || Boolean(process.env.K_SERVICE);
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !disableHmr,
        ws: disableHmr ? false : {server: httpServer},
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });

    if (disableHmr) {
      app.get('/@vite/client', async (_req: Request, res: Response, next) => {
        try {
          const result = await vite.transformRequest('/@vite/client');
          if (!result?.code) {
            next();
            return;
          }
          const patched = result.code
            .replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '/* HMR WebSocket disabled in preview */',
            )
            .replace(
              'setupForwardConsoleHandler(transport, forwardConsole);',
              '/* Console forward disabled with HMR */',
            );
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.send(patched);
        } catch (err) {
          next(err);
        }
      });
    }

    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`LensaCam server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
