import dotenv from 'dotenv';

dotenv.config();

const required = (key, fallback = undefined) => {
  const value = process.env[key] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  mongoUri: required('MONGO_URI', 'mongodb://localhost:27017/binaryjob'),
  jwtAccessSecret: required('JWT_ACCESS_SECRET', 'dev_access_secret_change_me'),
  jwtRefreshSecret: required('JWT_REFRESH_SECRET', 'dev_refresh_secret_change_me'),
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
  jwtRefreshExpires: process.env.JWT_REFRESH_EXPIRES || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  clientUrls: (process.env.CLIENT_URLS || process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'binaryjob/tasks',
  },
  seed: {
    superAdminName: process.env.SEED_SUPER_ADMIN_NAME || 'Super Admin',
    superAdminEmail: process.env.SEED_SUPER_ADMIN_EMAIL || 'superadmin@example.com',
    superAdminPassword: process.env.SEED_SUPER_ADMIN_PASSWORD || 'ChangeMe123!',
    demoCompanyName: process.env.SEED_DEMO_COMPANY_NAME || '',
    demoCompanySlug: process.env.SEED_DEMO_COMPANY_SLUG || '',
    demoCompanyMaxUsers: parseInt(process.env.SEED_DEMO_COMPANY_MAX_USERS || '20', 10),
    demoCompanyMaxProjects: parseInt(process.env.SEED_DEMO_COMPANY_MAX_PROJECTS || '10', 10),
    companyOwnerName: process.env.SEED_COMPANY_OWNER_NAME || 'Company Owner',
    companyOwnerEmail: process.env.SEED_COMPANY_OWNER_EMAIL || '',
    companyOwnerPassword: process.env.SEED_COMPANY_OWNER_PASSWORD || 'ChangeMe123!',
  },
};

export const isProd = env.nodeEnv === 'production';
