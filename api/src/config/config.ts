import dotenv from 'dotenv';

dotenv.config();

const parseInteger = (value: string | undefined, defaultValue: number): number => {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isNaN(parsed) ? defaultValue : parsed;
};

const parseList = (value: string | undefined): string[] =>
  value?.split(',').map((item) => item.trim()).filter((item) => item.length > 0) ?? [];

const corsOrigins = parseList(process.env['CORS_ORIGINS']);

export const config = {
  nodeEnv: process.env['NODE_ENV'] || 'development',
  port: parseInteger(process.env['PORT'], 3000),
  frontendUrl: process.env['FRONTEND_URL'] || 'http://localhost:3001',
  appOwner: {
    email: (process.env['APP_OWNER_EMAIL'] || 'admin@zintli.app').toLowerCase(),
  },
  legacyApi: {
    baseUrl: process.env['LEGACY_API_BASE_URL'] || 'http://217.154.113.94:18080',
    fallbackBaseUrls: parseList(process.env['LEGACY_API_FALLBACK_BASE_URLS']),
    timeoutMs: parseInteger(process.env['LEGACY_API_TIMEOUT_MS'], 10000),
  },
  
  // Database
  database: {
    url: process.env['DATABASE_URL'] || 'postgresql://zintli:password@localhost:5432/zintli_dev',
    ssl: process.env['NODE_ENV'] === 'production' ? { rejectUnauthorized: false } : false,
  },
  
  // Redis
  redis: {
    url: process.env['REDIS_URL'] || 'redis://localhost:6379',
    password: process.env['REDIS_PASSWORD'],
  },
  
  // JWT
  jwt: {
    secret: process.env['JWT_SECRET'] || 'your-super-secret-jwt-key-change-in-production',
    accessTokenExpiry: process.env['JWT_ACCESS_EXPIRY'] || '180d',
    refreshTokenExpiry: process.env['JWT_REFRESH_EXPIRY'] || '180d',
  },
  
  // CORS
  cors: {
    origins: corsOrigins.length > 0 ? corsOrigins : ['http://localhost:3000', 'http://localhost:3001'],
  },
  
  // Email
  email: {
    host: process.env['EMAIL_HOST'] || 'smtp.gmail.com',
    port: parseInteger(process.env['EMAIL_PORT'], 587),
    secure: process.env['EMAIL_SECURE'] === 'true',
    user: process.env['EMAIL_USER'] || '',
    password: process.env['EMAIL_PASSWORD'] || '',
    from: process.env['EMAIL_FROM'] || 'noreply@zintli.app',
  },
  
  // Security
  security: {
    bcryptRounds: parseInteger(process.env['BCRYPT_ROUNDS'], 12),
    passwordMinLength: parseInteger(process.env['PASSWORD_MIN_LENGTH'], 8),
    maxFailedAttempts: parseInteger(process.env['MAX_FAILED_ATTEMPTS'], 5),
    lockoutDuration: parseInteger(process.env['LOCKOUT_DURATION'], 30), // minutes
    sessionTimeout: parseInteger(process.env['SESSION_TIMEOUT'], 60), // minutes
    tokenExpiry: {
      emailVerification: parseInteger(process.env['EMAIL_VERIFICATION_EXPIRY'], 86400), // 24 hours in seconds
      passwordReset: parseInteger(process.env['PASSWORD_RESET_EXPIRY'], 3600), // 1 hour in seconds
    },
  },
  
  // Rate limiting
  rateLimit: {
    windowMs: parseInteger(process.env['RATE_LIMIT_WINDOW_MS'], 900000), // 15 minutes
    max: parseInteger(process.env['RATE_LIMIT_MAX'], 100),
  },
};
