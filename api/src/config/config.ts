import dotenv from 'dotenv';

dotenv.config();

export const config = {
  nodeEnv: process.env['NODE_ENV'] || 'development',
  port: parseInt(process.env['PORT'] || '3000', 10),
  frontendUrl: process.env['FRONTEND_URL'] || 'http://localhost:3001',
  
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
    origins: process.env['CORS_ORIGINS']?.split(',') || ['http://localhost:3000', 'http://localhost:3001'],
  },
  
  // Email
  email: {
    host: process.env['EMAIL_HOST'] || 'smtp.gmail.com',
    port: parseInt(process.env['EMAIL_PORT'] || '587', 10),
    secure: process.env['EMAIL_SECURE'] === 'true',
    user: process.env['EMAIL_USER'] || '',
    password: process.env['EMAIL_PASSWORD'] || '',
    from: process.env['EMAIL_FROM'] || 'noreply@zintli.app',
  },
  
  // Security
  security: {
    bcryptRounds: parseInt(process.env['BCRYPT_ROUNDS'] || '12', 10),
    passwordMinLength: parseInt(process.env['PASSWORD_MIN_LENGTH'] || '8', 10),
    maxFailedAttempts: parseInt(process.env['MAX_FAILED_ATTEMPTS'] || '5', 10),
    lockoutDuration: parseInt(process.env['LOCKOUT_DURATION'] || '30', 10), // minutes
    sessionTimeout: parseInt(process.env['SESSION_TIMEOUT'] || '60', 10), // minutes
    tokenExpiry: {
      emailVerification: parseInt(process.env['EMAIL_VERIFICATION_EXPIRY'] || '86400', 10), // 24 hours in seconds
      passwordReset: parseInt(process.env['PASSWORD_RESET_EXPIRY'] || '3600', 10), // 1 hour in seconds
    },
  },
  
  // Rate limiting
  rateLimit: {
    windowMs: parseInt(process.env['RATE_LIMIT_WINDOW_MS'] || '900000', 10), // 15 minutes
    max: parseInt(process.env['RATE_LIMIT_MAX'] || '100', 10),
  },
};
