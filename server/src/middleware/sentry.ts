import * as Sentry from '@sentry/node';
import { Express, ErrorRequestHandler } from 'express';

export const initSentry = (app: Express) => {
  // Only initialize Sentry in production or if DSN is provided
  if (process.env.SENTRY_DSN) {
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.NODE_ENV || 'development',
      tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    });
  } else {
  }
};

// 简化的错误处理中间件
export const sentryErrorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (process.env.SENTRY_DSN) {
    Sentry.captureException(err);
  }
  next(err);
};

export { Sentry };
