/**
 * ChatFlow AI — Express Backend Server Entry Point
 * Serves secure /api/* routes alongside Vite dev middleware (development)
 * or static built assets from dist/ (production).
 */
import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getServerConfig } from './server/config.ts';
import { apiRouter } from './server/routes/api.ts';
import { AppError, toErrorResponse } from './server/errors.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const { port, isProduction } = getServerConfig();
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers (compatible with embedded preview iframes)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Handle malformed JSON payloads cleanly
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && (err as { status: number }).status === 400) {
      const appErr = new AppError({
        code: 'VALIDATION_ERROR',
        statusCode: 400,
        message: 'Malformed JSON request body.',
        retryable: false,
      });
      res.status(400).json(toErrorResponse(appErr));
      return;
    }
    next(err);
  });

  // API routes
  app.use('/api', apiRouter);

  // Unknown API routes return structured JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    const appErr = new AppError({
      code: 'VALIDATION_ERROR',
      statusCode: 404,
      message: 'The requested API endpoint does not exist.',
      retryable: false,
    });
    res.status(404).json(toErrorResponse(appErr));
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distPath, 'index.html');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        if (fs.existsSync(indexHtml)) {
          res.sendFile(indexHtml);
        } else {
          res.status(503).send('Application build not found. Run npm run build first.');
        }
      });
    }
  }

  // Final fallback error handler
  app.use((_err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const appErr = new AppError({
      code: 'SERVER_ERROR',
      statusCode: 500,
      message: 'An unexpected server error occurred.',
      retryable: true,
    });
    res.status(500).json(toErrorResponse(appErr));
  });

  app.listen(port, '0.0.0.0', () => {
    console.log(`ChatFlow AI server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ChatFlow AI server:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
