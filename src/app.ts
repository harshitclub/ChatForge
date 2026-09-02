import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import { env } from '@config/env';
import { errorHandler } from '@shared/errors/errorHandler';
import authRoutes from '@modules/auth/auth.routes';

const app: Application = express();

// --- 1. Global Middlewares ---
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// --- 2. Health Check Endpoint ---
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// --- 3. Module Routes ---
app.use('/api/auth', authRoutes);
// app.use('/api/rooms', chatRoutes);

// --- 4. 404 Handler ---
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    status: 'fail',
    message: 'Resource not found',
  });
});

// --- 5. Centralized Error Handler (MUST BE THE VERY LAST MIDDLEWARE) ---
app.use(errorHandler);

export default app;
