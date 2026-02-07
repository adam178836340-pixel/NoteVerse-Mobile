import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes';
import noteRoutes from './routes/noteRoutes';
import exploreRoutes from './routes/exploreRoutes';
import connectionRoutes from './routes/connectionRoutes';
import purchaseRoutes from './routes/purchaseRoutes';
import leaderboardRoutes from './routes/leaderboardRoutes';
import likeRoutes from './routes/likeRoutes';
import { initSentry, sentryErrorHandler } from './middleware/sentry';
import { metricsMiddleware, metricsHandler } from './middleware/metrics';
import { apiLimiter, authLimiter } from './middleware/rateLimiter';
import { requestIdMiddleware } from './middleware/requestId';
import { loggingMiddleware } from './middleware/logging';
import { performanceMiddleware } from './middleware/performance';
import { errorHandler } from './middleware/errorHandler';

// Load environment variables
dotenv.config();

const app = express();

// Enable proxy trust for Cloudflare/NGINX
app.set('trust proxy', 1);

// Initialize Sentry (must be first)
initSentry(app);

// Request ID tracking (before logging)
app.use(requestIdMiddleware);

// Structured JSON logging with request tracking
app.use(loggingMiddleware);

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Performance monitoring with detailed metrics
app.use(performanceMiddleware);
app.use(metricsMiddleware);

// Rate limiting
app.use('/api/', apiLimiter);

// Prometheus metrics endpoint
app.get('/metrics', metricsHandler);

// Enhanced health check endpoint
app.get('/health', async (req, res) => {
  const startTime = Date.now();
  try {
    const { prisma } = await import('./utils/prisma');
    await prisma.$queryRaw`SELECT 1`;
    const dbLatency = Date.now() - startTime;

    res.json({
      status: 'healthy',
      message: 'NoteVerse API is running',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: {
        status: 'connected',
        latency: `${dbLatency}ms`
      },
      memory: {
        used: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`,
        total: `${Math.round(process.memoryUsage().heapTotal / 1024 / 1024)}MB`
      },
      environment: process.env.NODE_ENV || 'development',
      version: '1.0.0'
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      message: 'Database connection failed',
      timestamp: new Date().toISOString(),
      database: { status: 'disconnected' },
      environment: process.env.NODE_ENV || 'development'
    });
  }
});

// Readiness probe (for Kubernetes)
app.get('/ready', async (req, res) => {
  try {
    const { prisma } = await import('./utils/prisma');
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).send('OK');
  } catch (error) {
    res.status(503).send('Not Ready');
  }
});

// Liveness probe (for Kubernetes)
app.get('/live', (req, res) => {
  res.status(200).send('OK');
});

// Routes
app.use('/auth', authLimiter, authRoutes);
app.use('/notes', noteRoutes);
app.use('/password-reset', authLimiter, require('./routes/passwordResetRoutes').passwordResetRoutes);
app.use('/subscription', require('./routes/subscriptionRoutes').subscriptionRoutes);

// v2.0.0 知识宇宙路由
app.use('/explore', exploreRoutes);
app.use('/connections', connectionRoutes);
app.use('/purchase', purchaseRoutes);
app.use('/leaderboard', leaderboardRoutes);
app.use('/likes', likeRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Sentry error handler (must be before other error handlers)
app.use(sentryErrorHandler);

// Centralized error handling middleware
app.use(errorHandler);

export default app;
