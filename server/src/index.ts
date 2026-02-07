import app from './app';
import logger from './utils/logger';
import { realtimeSync } from './services/realtimeSync';

const PORT = process.env.PORT || 3001;

// Graceful shutdown handler
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  process.exit(0);
});

// Start server with WebSocket support
const server = app.listen(PORT, () => {
  logger.info({
    msg: '🚀 NoteVerse API Server is running!',
    port: PORT,
    environment: process.env.NODE_ENV || 'development',
    endpoints: {
      health: '/health',
      ready: '/ready',
      live: '/live',
      metrics: '/metrics',
    }
  });
});

// Initialize WebSocket for real-time sync
realtimeSync.init(server);
logger.info('✅ WebSocket server initialized for real-time sync');
