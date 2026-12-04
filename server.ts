import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { handleWish } from './server/agents/orchestrator.ts';
import { AppError } from './server/services/ai.service.ts';
import { sessionService } from './server/services/session.service.ts';
import { toolRegistry } from './server/tools/registry.ts';
import { ChatRequestSchema } from './server/validators/schemas.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Lightweight in-memory sliding-window rate limiter per IP (30 wishes per minute)
const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;

function rateLimiter(req: Request, _res: Response, next: NextFunction) {
  const ip = req.ip || req.headers['x-forwarded-for']?.toString() || 'local';
  const now = Date.now();
  const timestamps = (rateBuckets.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    return next(
      new AppError(
        'RATE_LIMITED',
        'Too many wishes sent in a short period. Please let the reindeer rest for a few seconds.',
        429
      )
    );
  }
  timestamps.push(now);
  rateBuckets.set(ip, timestamps);
  next();
}

async function startServer() {
  const app = express();
  const PRIMARY_PORT = 3000;
  const ENV_PORT = Number(process.env.PORT) || 3000;
  const allowedOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

  // Security & CORS headers (supports CLIENT_ORIGIN=http://localhost:5173 as well as same-origin)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-XSS-Protection', '0');

    const requestOrigin = req.headers.origin;
    if (requestOrigin && (requestOrigin === allowedOrigin || requestOrigin.startsWith('http://localhost:'))) {
      res.setHeader('Access-Control-Allow-Origin', requestOrigin);
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  // Strict 50kb JSON payload cap
  app.use(express.json({ limit: '50kb' }));

  // 1. Health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      agent: 'SANTA AI Wish-to-Action Engine',
      provider: process.env.AI_PROVIDER || 'gemini',
      model: process.env.AI_MODEL || 'gemini-4-hydrogen',
      registeredTools: Object.keys(toolRegistry),
      timestamp: new Date().toISOString(),
    });
  });

  // 2. Main Wish-to-Action chat endpoint
  app.post('/api/chat', rateLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = ChatRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        const message = parsed.error.issues.map((i) => i.message).join(' ');
        throw new AppError('VALIDATION_ERROR', message || 'Invalid wish payload.', 400);
      }

      const result = await handleWish({
        sessionId: parsed.data.sessionId,
        message: parsed.data.message,
      });

      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  // 3. Get session state & history
  app.get('/api/sessions/:id', (req: Request, res: Response, next: NextFunction) => {
    try {
      const session = sessionService.get(req.params.id);
      if (!session) {
        throw new AppError('SESSION_NOT_FOUND', `Session "${req.params.id}" was not found.`, 404);
      }
      res.json({
        success: true,
        session: {
          id: session.id,
          createdAt: session.createdAt,
          updatedAt: session.updatedAt,
          messages: session.messages,
          artifacts: session.artifacts,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // 4. Delete / clear session
  app.delete('/api/sessions/:id', (req: Request, res: Response) => {
    sessionService.delete(req.params.id);
    res.json({
      success: true,
      sessionId: req.params.id,
      message: 'Session cleared.',
    });
  });

  // Central error envelope middleware
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        success: false,
        error: {
          code: err.code,
          message: err.message,
        },
      });
      return;
    }

    if (
      typeof err === 'object' &&
      err !== null &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.too.large'
    ) {
      res.status(413).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request payload exceeds the 50 KB size limit.',
        },
      });
      return;
    }

    const fallbackMsg =
      err instanceof Error ? err.message : 'An unexpected error occurred in Santa AI.';
    res.status(500).json({
      success: false,
      error: {
        code: 'AI_PROVIDER_ERROR',
        message: fallbackMsg,
      },
    });
  });

  // Mount Vite middleware in development or static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PRIMARY_PORT, '0.0.0.0', () => {
    console.log(`SANTA AI server listening on http://0.0.0.0:${PRIMARY_PORT}`);
  });

  // If PORT is set to 5050 in local .env, also bind 5050 so both :3000 and :5050 work seamlessly
  if (ENV_PORT !== PRIMARY_PORT) {
    app.listen(ENV_PORT, '0.0.0.0', () => {
      console.log(`SANTA AI server also listening on http://0.0.0.0:${ENV_PORT}`);
    });
  }
}

startServer();
