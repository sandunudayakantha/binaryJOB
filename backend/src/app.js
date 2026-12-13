import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { env, isProd } from './config/env.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './modules/auth/auth.routes.js';
import platformRoutes from './modules/platform/platform.routes.js';
import membersRoutes from './modules/members/members.routes.js';
import rolesRoutes from './modules/roles/roles.routes.js';
import taskStatesRoutes from './modules/taskStates/taskStates.routes.js';
import projectsRoutes from './modules/projects/projects.routes.js';
import tasksRoutes from './modules/tasks/tasks.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import companiesRoutes from './modules/companies/companies.routes.js';

export const createApp = () => {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({
    origin: (origin, cb) => {
      // allow non-browser tools / same-origin
      if (!origin) return cb(null, true);
      if (env.clientUrls.includes(origin)) return cb(null, true);
      return cb(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  }));
  app.use(morgan(isProd ? 'combined' : 'dev'));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(mongoSanitize());
  app.use('/uploads', express.static(path.resolve('uploads')));

  app.get('/api/health', (req, res) => res.json({ success: true, message: 'OK' }));

  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false });
  app.use('/api/v1/auth/login', authLimiter);

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/platform', platformRoutes);

  // Company-scoped routes
  app.use('/api/v1/companies/:companyId/notifications', notificationsRoutes);
  app.use('/api/v1/companies/:companyId', companiesRoutes);
  app.use('/api/v1/companies/:companyId/members', membersRoutes);
  app.use('/api/v1/companies/:companyId/roles', rolesRoutes);
  app.use('/api/v1/companies/:companyId/task-states', taskStatesRoutes);
  app.use('/api/v1/companies/:companyId/projects', projectsRoutes);
  app.use('/api/v1/companies/:companyId', tasksRoutes); // contains /projects/:projectId/tasks and /tasks/:taskId

  app.use(notFound);
  app.use(errorHandler);
  return app;
};
