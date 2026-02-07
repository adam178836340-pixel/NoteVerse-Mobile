import { Request, Response, NextFunction } from 'express';
import responseTime from 'response-time';
import { register, Histogram } from 'prom-client';
import logger from '../utils/logger';

// HTTP request duration histogram
const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.001, 0.005, 0.015, 0.05, 0.1, 0.5, 1, 5],
});

export const performanceMiddleware = responseTime((req: Request, res: Response, time: number) => {
  const route = req.route?.path || req.path;
  const method = req.method;
  const statusCode = res.statusCode;

  // Record metrics
  httpRequestDuration.labels(method, route, statusCode.toString()).observe(time / 1000);

  // Log slow requests (> 1s)
  if (time > 1000) {
    logger.warn({
      msg: 'Slow request detected',
      requestId: req.headers['x-request-id'],
      method,
      route,
      duration: `${time.toFixed(2)}ms`,
      statusCode,
    });
  }
});

export { register };
