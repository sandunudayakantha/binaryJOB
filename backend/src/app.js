import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import path from 'path';
import { env, isProd } from './config/env.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { mongoSanitize } from './middleware/sanitize.js';
import { ApiError } from './utils/ApiError.js';
import authRoutes from './modules/auth/auth.routes.js';
import platformRoutes from './modules/platform/platform.routes.js';
import membersRoutes from './modules/members/members.routes.js';
import rolesRoutes from './modules/roles/roles.routes.js';
import taskStatesRoutes from './modules/taskStates/taskStates.routes.js';
import projectsRoutes from './modules/projects/projects.routes.js';
import tasksRoutes from './modules/tasks/tasks.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import companiesRoutes from './modules/companies/companies.routes.js';

const uploadsDir = path.resolve('uploads');

const allowedOrigin = (origin) => env.clientUrls.includes(origin);

// Cookie-authenticated auth endpoints (refresh/logout) need an origin check on
// top of SameSite cookies to mitigate CSRF. `Origin` is always sent by browsers
// on credentialed cross-origin requests; same-origin requests may only send
// `Referer`, so both are accepted.
const verifyCsrfOrigin = (req, res, next) => {
  if (env.csrfProtection === false) return next();
  const origin = req.headers.origin;
  const referer = req.headers.referer;
  if (origin) {
    if (origin === 'null' || !allowedOrigin(origin)) {
      return next(new ApiError(403, 'Request origin not allowed', 'CSRF_ORIGIN_BLOCKED'));
    }
    return next();
  }
  if (referer) {
    try {
      if (!allowedOrigin(new URL(referer).origin)) {
        return next(new ApiError(403, 'Request origin not allowed', 'CSRF_ORIGIN_BLOCKED'));
      }
    } catch {
      return next(new ApiError(403, 'Request origin not allowed', 'CSRF_ORIGIN_BLOCKED'));
    }
  }
  next();
};

// Serve local uploads only to requests originating from the configured client
// origins. This prevents direct hotlinking/credential-bearing browsing of the
// API origin while keeping <img src> rendering in the app working.
const requireUploadReferer = (req, res, next) => {
  if (!isProd) return next();
  const referer = req.headers.referer;
  if (!referer) return res.status(403).json({ success: false, message: 'Forbidden', code: 'UPLOAD_FORBIDDEN' });
  try {
    if (!allowedOrigin(new URL(referer).origin)) {
      return res.status(403).json({ success: false, message: 'Forbidden', code: 'UPLOAD_FORBIDDEN' });
    }
  } catch {
    return res.status(403).json({ success: false, message: 'Forbidden', code: 'UPLOAD_FORBIDDEN' });
  }
  return next();
};

export const createApp = () => {
  const app = express();

  // Only trust proxy headers when explicitly configured for the deployment.
  if (env.trustProxy && env.trustProxy !== '0') {
    const hops = Number.parseInt(env.trustProxy, 10);
    app.set('trust proxy', Number.isFinite(hops) ? hops : env.trustProxy);
  }

  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    // Keep cross-origin Referer origins available for the /uploads referer check.
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }));
  app.use(cors({
    origin: (origin, cb) => {
      // allow non-browser tools / same-origin
      if (!origin) return cb(null, true);
      if (allowedOrigin(origin)) return cb(null, true);
      // Reject cleanly (no thrown error -> no 500) and let the client see a CORS failure.
      return cb(null, false);
    },
    credentials: true,
  }));
  app.use(morgan(isProd ? 'combined' : 'dev'));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(mongoSanitize());

  if (fs.existsSync(uploadsDir)) {
    app.use('/uploads', requireUploadReferer, express.static(uploadsDir, {
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; sandbox");
        // Force downloads instead of rendering when the URL is opened directly.
        // <img> subresource loads ignore this header.
        res.setHeader('Content-Disposition', 'attachment');
      },
    }));
  }

  app.get('/api/health', (req, res) => res.json({ success: true, message: 'OK' }));

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many login attempts. Please try again later.', code: 'RATE_LIMITED' },
  });
  const forgotLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many reset requests. Please try again later.', code: 'RATE_LIMITED' },
  });
  const refreshLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests. Please try again later.', code: 'RATE_LIMITED' },
  });

  app.use('/api/v1/auth/login', loginLimiter, verifyCsrfOrigin);
  app.use('/api/v1/auth/forgot-password', forgotLimiter);
  app.use('/api/v1/auth/refresh', refreshLimiter, verifyCsrfOrigin);
  app.use('/api/v1/auth/logout', verifyCsrfOrigin);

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
