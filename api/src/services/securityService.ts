import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { config } from '@/config/config';
import { logger } from '@/utils/logger';

export interface PasswordPolicy {
  minLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSpecialChars: boolean;
  maxAge: number; // in days
}

export interface SecurityConfig {
  maxFailedAttempts: number;
  lockoutDuration: number; // in minutes
  sessionTimeout: number; // in minutes
  passwordPolicy: PasswordPolicy;
}

export class SecurityService {
  private readonly securityConfig: SecurityConfig;

  constructor() {
    this.securityConfig = {
      maxFailedAttempts: config.security.maxFailedAttempts || 5,
      lockoutDuration: config.security.lockoutDuration || 30,
      sessionTimeout: config.security.sessionTimeout || 60,
      passwordPolicy: {
        minLength: 8,
        requireUppercase: true,
        requireLowercase: true,
        requireNumbers: true,
        requireSpecialChars: true,
        maxAge: 90, // 90 days
      },
    };
  }

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, config.security.bcryptRounds);
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  validatePasswordStrength(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    const policy = this.securityConfig.passwordPolicy;

    if (password.length < policy.minLength) {
      errors.push(`Password must be at least ${policy.minLength} characters long`);
    }

    if (policy.requireUppercase && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (policy.requireLowercase && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (policy.requireNumbers && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (policy.requireSpecialChars && !/[@$!%*?&]/.test(password)) {
      errors.push('Password must contain at least one special character (@$!%*?&)');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  isPasswordExpired(passwordChangedAt: Date | null): boolean {
    if (!passwordChangedAt) return false;
    
    const maxAgeMs = this.securityConfig.passwordPolicy.maxAge * 24 * 60 * 60 * 1000;
    const now = new Date();
    return (now.getTime() - passwordChangedAt.getTime()) > maxAgeMs;
  }

  shouldLockAccount(failedAttempts: number): boolean {
    return failedAttempts >= this.securityConfig.maxFailedAttempts;
  }

  calculateLockoutUntil(): Date {
    const now = new Date();
    return new Date(now.getTime() + this.securityConfig.lockoutDuration * 60 * 1000);
  }

  isAccountLocked(lockedUntil: Date | null): boolean {
    if (!lockedUntil) return false;
    return new Date() < lockedUntil;
  }

  generateSecureToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  generateVerificationToken(): string {
    return this.generateSecureToken(32);
  }

  /**
   * Generate a random password that satisfies the password policy.
   */
  generateSecurePassword(): string {
    const lower = 'abcdefghijklmnopqrstuvwxyz';
    const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const digits = '0123456789';
    const special = '@$!%*?&';
    const all = lower + upper + digits + special;
    const getRandom = (chars: string, n: number) =>
      Array.from({ length: n }, () => chars[crypto.randomInt(0, chars.length)]).join('');
    const base = getRandom(lower, 2) + getRandom(upper, 2) + getRandom(digits, 2) + getRandom(special, 2);
    const remaining = 8 - base.length;
    const suffix = getRandom(all, remaining > 0 ? remaining : 0);
    return (base + suffix)
      .split('')
      .sort(() => crypto.randomInt(0, 2) - 1)
      .join('');
  }

  generatePasswordResetToken(): string {
    return this.generateSecureToken(32);
  }

  generateTwoFactorSecret(): string {
    return crypto.randomBytes(20).toString('base64');
  }

  generateTOTPCode(secret: string): string {
    const epoch = Math.round(new Date().getTime() / 1000.0);
    const time = Math.floor(epoch / 30);
    const timeBuffer = Buffer.alloc(8);
    timeBuffer.writeUInt32BE(time, 4);
    
    const hmac = crypto.createHmac('sha1', Buffer.from(secret, 'base64'));
    hmac.update(timeBuffer);
    const digest = hmac.digest();
    
    const offset = digest[digest.length - 1] & 0xf;
    const code = ((digest[offset] & 0x7f) << 24) |
                ((digest[offset + 1] & 0xff) << 16) |
                ((digest[offset + 2] & 0xff) << 8) |
                (digest[offset + 3] & 0xff);
    
    return (code % 1000000).toString().padStart(6, '0');
  }

  verifyTOTPCode(secret: string, code: string): boolean {
    const expectedCode = this.generateTOTPCode(secret);
    return code === expectedCode;
  }

  sanitizeDeviceInfo(userAgent: string): string {
    // Basic sanitization of user agent string
    return userAgent.substring(0, 500).replace(/[<>]/g, '');
  }

  extractIPAddress(req: any): string {
    return req.ip || 
           req.connection.remoteAddress || 
           req.socket.remoteAddress || 
           (req.connection.socket ? req.connection.socket.remoteAddress : null) ||
           req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
           'Unknown';
  }

  isSessionExpired(lastUsedAt: Date): boolean {
    const now = new Date();
    const sessionTimeoutMs = this.securityConfig.sessionTimeout * 60 * 1000;
    return (now.getTime() - lastUsedAt.getTime()) > sessionTimeoutMs;
  }

  getSecurityConfig(): SecurityConfig {
    return { ...this.securityConfig };
  }
}

export const securityService = new SecurityService();
