import 'express-async-errors';
import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoSanitize from 'express-mongo-sanitize';
import { env } from './config/env';
import routes from './routes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { globalRateLimiter } from './middleware/rateLimiter';

export function createApp(): Application {
  const app = express();

  // Helmet's default Cross-Origin-Resource-Policy ("same-origin") blocks the
  // mobile web app (a different origin/port) from loading images served by
  // this API — e.g. the Qaloon Mushaf page endpoint — even though CORS
  // itself is configured correctly (CORP is enforced independently of CORS
  // for resource loads like <img>). This is a public API with no
  // sensitive cross-origin data, so relaxing it to "cross-origin" is safe.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(',') }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(mongoSanitize());

  if (env.nodeEnv !== 'test') {
    app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
  }

  app.use(globalRateLimiter);

  app.use('/api/v1', routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
