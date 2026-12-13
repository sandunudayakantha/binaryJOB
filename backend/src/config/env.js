import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const isProduction = (process.env.NODE_ENV || 'development') === 'production';

const required = (key, fallback = undefined) => {
  const value = process.env[key] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

// Development-only fallbacks keep local onboarding easy, but they must never be
// usable in production. Generate a random per-process secret instead of a
// hard-coded string so a leaked repository default cannot sign real tokens.
const devSecret = (key) => {
  if (isProduction) {
    throw new Error(`Missing required environment variable: ${key}. Refusing to start in production without an explicit secret.`);
  }
  return process.env[key] || crypto.randomBytes(48).toString('hex');
};

const devPassword = (key) => {
  if (isProduction) {
    throw new Error(`Missing required environment variable: ${key}. Refusing to seed/start in production with a default password.`);
  }
  return process.env[key] || 'ChangeMe123!';
};

const jwtAccessSecret = devSecret('JWT_ACCESS_SECRET');
const jwtRefreshSecret = devSecret('JWT_REFRESH_SECRET');

if (isProduction && jwtAccessSecret.length < 32) {
  throw new Error('JWT_ACCESS_SECRET must be at least 32 characters in production.');
}
if (isProduction && jwtRefreshSecret.length < 32) {
  throw new Error('JWT_REFRESH_SECRET must be at least 32 characters in production.');
}
if (isProduction && jwtAccessSecret === jwtRefreshSecret) {
  throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different in production.');
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  mongoUri: required('MONGO_URI', isProduction ? undefined : 'mongodb://localhost:27017/binaryjob'),
  jwtAccessSecret,
  jwtRefreshSecret,
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
  jwtRefreshExpires: process.env.JWT_REFRESH_EXPIRES || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  clientUrls: (process.env.CLIENT_URLS || process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  // Number of reverse-proxy hops in front of the API. Keep 0 unless the API is
  // actually behind a trusted proxy; otherwise X-Forwarded-For can be spoofed.
  trustProxy: process.env.TRUST_PROXY || '0',
  // Origin/Referer enforcement for cookie-based auth endpoints. Disable only if a
  // reverse proxy already enforces CSRF protection.
  csrfProtection: (process.env.CSRF_PROTECTION || 'true') !== 'false',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'binaryjob/tasks',
  },
  seed: {
    superAdminName: process.env.SEED_SUPER_ADMIN_NAME || 'Super Admin',
    superAdminEmail: process.env.SEED_SUPER_ADMIN_EMAIL || 'superadmin@example.com',
    superAdminPassword: devPassword('SEED_SUPER_ADMIN_PASSWORD'),
    demoCompanyName: process.env.SEED_DEMO_COMPANY_NAME || '',
    demoCompanySlug: process.env.SEED_DEMO_COMPANY_SLUG || '',
    demoCompanyMaxUsers: parseInt(process.env.SEED_DEMO_COMPANY_MAX_USERS || '20', 10),
    demoCompanyMaxProjects: parseInt(process.env.SEED_DEMO_COMPANY_MAX_PROJECTS || '10', 10),
    companyOwnerName: process.env.SEED_COMPANY_OWNER_NAME || 'Company Owner',
    companyOwnerEmail: process.env.SEED_COMPANY_OWNER_EMAIL || '',
    companyOwnerPassword: devPassword('SEED_COMPANY_OWNER_PASSWORD'),
  },
};

export const isProd = env.nodeEnv === 'production';
