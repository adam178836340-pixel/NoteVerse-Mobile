import * as Sentry from '@sentry/react-native';
import Constants from 'expo-constants';

export const initSentry = () => {
  if (process.env.NODE_ENV === 'production') {
    Sentry.init({
      dsn: process.env.EXPO_PUBLIC_SENTRY_DSN || '',
      debug: false,
      environment: process.env.NODE_ENV,
      release: Constants.expoConfig?.version || '1.0.0',
      tracesSampleRate: 1.0,
      beforeSend(event) {
        // 过滤敏感信息
        if (event.request?.cookies) {
          delete event.request.cookies;
        }
        return event;
      },
    });
  }
};

export const captureError = (error: Error, context?: Record<string, any>) => {
  if (process.env.NODE_ENV === 'production') {
    Sentry.captureException(error, { extra: context });
  } else {
    console.error('[Sentry]', error, context);
  }
};

export const setUser = (user: { id: string; email: string }) => {
  Sentry.setUser(user);
};

export const clearUser = () => {
  Sentry.setUser(null);
};
