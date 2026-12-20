import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  describeImage,
  extractKeyReading,
  getHealthStatus,
  simplifyText,
  ServiceError,
} from './server/aiService.ts';
import { checkRateLimit } from './server/rateLimit.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Baseline security headers (avoid X-Frame-Options to stay iframe-compatible).
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'microphone=(self), camera=()');
    next();
  });

  app.use(express.json({ limit: '8mb' }));

  const applyAiRateLimit = (req: Request, res: Response, next: NextFunction) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const result = checkRateLimit(clientIp, 20, 60_000);
    res.setHeader('X-RateLimit-Remaining', String(result.remaining));
    if (!result.allowed) {
      res.setHeader('Retry-After', String(result.retryAfterSeconds));
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: `Too many AI requests. Please wait ${result.retryAfterSeconds} seconds and try again.`,
        },
      });
      return;
    }
    next();
  };

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json(getHealthStatus());
  });

  app.post('/api/ai/describe-image', applyAiRateLimit, async (req: Request, res: Response) => {
    try {
      const result = await describeImage(req.body ?? {});
      res.json(result);
    } catch (error) {
      if (error instanceof ServiceError) {
        res.status(error.status).json({
          error: { code: error.code, message: error.message },
        });
        return;
      }
      res.status(500).json({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected server error occurred while analyzing the image.',
        },
      });
    }
  });

  app.post('/api/ai/simplify', applyAiRateLimit, async (req: Request, res: Response) => {
    try {
      const result = await simplifyText(req.body ?? {});
      res.json(result);
    } catch (error) {
      if (error instanceof ServiceError) {
        res.status(error.status).json({
          error: { code: error.code, message: error.message },
        });
        return;
      }
      res.status(500).json({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected server error occurred while simplifying the text.',
        },
      });
    }
  });

  app.post('/api/ai/key-reading', applyAiRateLimit, async (req: Request, res: Response) => {
    try {
      const result = await extractKeyReading(req.body ?? {});
      res.json(result);
    } catch (error) {
      if (error instanceof ServiceError) {
        res.status(error.status).json({
          error: { code: error.code, message: error.message },
        });
        return;
      }
      res.status(500).json({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected server error occurred while extracting key reading information.',
        },
      });
    }
  });

  // Handle oversized JSON payloads cleanly.
  app.use((err: Error & { type?: string }, _req: Request, res: Response, next: NextFunction) => {
    if (err.type === 'entity.too.large') {
      res.status(413).json({
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request payload is too large. Keep uploaded images under 5 MB.',
        },
      });
      return;
    }
    next(err);
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'API route not found.' } });
        return;
      }
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(503).send('Production build missing. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ACCESSIFY AI server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ACCESSIFY AI server:', err);
  process.exit(1);
});
