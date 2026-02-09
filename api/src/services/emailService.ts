import nodemailer from 'nodemailer';
import { promises as dns } from 'dns';
import { config } from '@/config/config';
import { logger } from '@/utils/logger';

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface EmailVerificationData {
  firstName: string;
  verificationUrl: string;
}

export interface PasswordResetData {
  firstName: string;
  resetUrl: string;
  expiresIn: string;
}

class EmailService {
  private transporter: nodemailer.Transporter | null = null;
  private initializingTransporter?: Promise<nodemailer.Transporter>;
  private resolvedHost?: string;

  private async getTransporter(): Promise<nodemailer.Transporter> {
    if (this.transporter) {
      return this.transporter;
    }

    if (!this.initializingTransporter) {
      this.initializingTransporter = this.createTransporter();
    }

    this.transporter = await this.initializingTransporter;
    this.initializingTransporter = undefined;
    return this.transporter;
  }

  private async createTransporter(): Promise<nodemailer.Transporter> {
    const host = await this.resolveSmtpHost();
    this.resolvedHost = host;

    const transportConfig: nodemailer.TransportOptions = {
      host,
      port: config.email.port,
      secure: config.email.secure,
    };

    if (config.email.user || config.email.password) {
      transportConfig.auth = {
        user: config.email.user,
        pass: config.email.password,
      };
    }

    const transporter = nodemailer.createTransport(transportConfig);

    try {
      await transporter.verify();
      logger.info('SMTP transporter verified', { host });
    } catch (error) {
      logger.warn('SMTP verification failed; continuing in degraded mode', {
        host,
        error: error instanceof Error ? error.message : error,
      });
    }

    return transporter;
  }

  private resetTransporter(): void {
    this.transporter = null;
    this.initializingTransporter = undefined;
    this.resolvedHost = undefined;
  }

  private async resolveSmtpHost(): Promise<string> {
    const candidates = await this.buildHostCandidates();
    const seen = new Set<string>();

    for (const candidate of candidates) {
      const trimmed = candidate.trim();
      if (!trimmed) {
        continue;
      }

      const normalized = trimmed.toLowerCase();
      if (seen.has(normalized)) {
        continue;
      }
      seen.add(normalized);

      try {
        await dns.lookup(trimmed);
        return trimmed;
      } catch (error) {
        logger.warn('SMTP host lookup failed', {
          host: trimmed,
          error: error instanceof Error ? error.message : error,
        });
      }
    }

    throw new Error('Unable to resolve SMTP host');
  }

  private async buildHostCandidates(): Promise<string[]> {
    const candidates: string[] = [];
    const configuredHost = config.email.host?.trim();

    if (configuredHost) {
      candidates.push(configuredHost);
      if (configuredHost.toLowerCase().startsWith('smtp.')) {
        candidates.push(`mail.${configuredHost.slice(5)}`);
      }
    }

    (config.email.fallbackHosts ?? []).forEach((host) => {
      const trimmed = host.trim();
      if (trimmed) {
        candidates.push(trimmed);
      }
    });

    const userDomain = config.email.user?.split('@')[1];
    if (userDomain) {
      candidates.push(`mail.${userDomain}`);
    }

    const mxDomain = userDomain || configuredHost?.replace(/^smtp\./i, '');
    if (mxDomain) {
      try {
        const mxRecords = await dns.resolveMx(mxDomain);
        mxRecords
          .sort((a, b) => a.priority - b.priority)
          .forEach((record) => candidates.push(record.exchange));
      } catch (error) {
        logger.warn('Failed to resolve MX records for SMTP fallback', {
          domain: mxDomain,
          error: error instanceof Error ? error.message : error,
        });
      }
    }

    return candidates;
  }

  private isRecoverableEmailError(error: any): boolean {
    const recoverableCodes = [
      'EDNS',
      'ENOTFOUND',
      'EAI_AGAIN',
      'ESERVFAIL',
      'ETIMEOUT',
      'ECONNREFUSED',
      'ECONNECTION',
      'ETIMEDOUT',
    ];
    return Boolean(error && recoverableCodes.includes(error.code));
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    const mailOptions = {
      from: config.email.from,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    };

    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const transporter = await this.getTransporter();
        await transporter.sendMail(mailOptions);
        logger.info('Email sent successfully', {
          to: options.to,
          subject: options.subject,
          host: this.resolvedHost,
          attempt,
        });
        return true;
      } catch (error: any) {
        logger.error('Failed to send email', {
          to: options.to,
          subject: options.subject,
          host: this.resolvedHost,
          attempt,
          error: error instanceof Error ? error.message : error,
          code: error?.code,
        });

        if (this.isRecoverableEmailError(error) && attempt === 1) {
          this.resetTransporter();
          continue;
        }

        return false;
      }
    }

    return false;
  }

  async sendVerificationEmail(email: string, data: EmailVerificationData): Promise<boolean> {
    const html = this.generateVerificationEmailHtml(data);
    const text = this.generateVerificationEmailText(data);

    return this.sendEmail({
      to: email,
      subject: 'Verify Your Email Address - Zintli Platform',
      html,
      text,
    });
  }

  async sendPasswordResetEmail(email: string, data: PasswordResetData): Promise<boolean> {
    const html = this.generatePasswordResetEmailHtml(data);
    const text = this.generatePasswordResetEmailText(data);

    return this.sendEmail({
      to: email,
      subject: 'Password Reset Request - Zintli Platform',
      html,
      text,
    });
  }

  private generateVerificationEmailHtml(data: EmailVerificationData): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Email Verification</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #2563eb; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #f9fafb; }
          .button { display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
          .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to Zintli Platform</h1>
          </div>
          <div class="content">
            <h2>Hi ${data.firstName}!</h2>
            <p>Thank you for registering with Zintli Platform. To complete your registration and start using our services, please verify your email address by clicking the button below:</p>
            <p style="text-align: center;">
              <a href="${data.verificationUrl}" class="button">Verify Email Address</a>
            </p>
            <p>If the button doesn't work, you can also copy and paste this link into your browser:</p>
            <p style="word-break: break-all; background-color: #e5e7eb; padding: 10px; border-radius: 4px;">${data.verificationUrl}</p>
            <p><strong>Important:</strong> This verification link will expire in 24 hours for security reasons.</p>
          </div>
          <div class="footer">
            <p>If you didn't create an account with Zintli Platform, please ignore this email.</p>
            <p>&copy; 2024 Zintli Platform. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  private generateVerificationEmailText(data: EmailVerificationData): string {
    return `
Welcome to Zintli Platform!

Hi ${data.firstName}!

Thank you for registering with Zintli Platform. To complete your registration and start using our services, please verify your email address by visiting this link:

${data.verificationUrl}

Important: This verification link will expire in 24 hours for security reasons.

If you didn't create an account with Zintli Platform, please ignore this email.

© 2024 Zintli Platform. All rights reserved.
    `;
  }

  private generatePasswordResetEmailHtml(data: PasswordResetData): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Reset</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #dc2626; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #f9fafb; }
          .button { display: inline-block; background-color: #dc2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
          .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 14px; }
          .warning { background-color: #fef2f2; border: 1px solid #fecaca; padding: 15px; border-radius: 6px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Password Reset Request</h1>
          </div>
          <div class="content">
            <h2>Hi ${data.firstName}!</h2>
            <p>We received a request to reset your password for your Zintli Platform account. If you made this request, click the button below to reset your password:</p>
            <p style="text-align: center;">
              <a href="${data.resetUrl}" class="button">Reset Password</a>
            </p>
            <p>If the button doesn't work, you can also copy and paste this link into your browser:</p>
            <p style="word-break: break-all; background-color: #e5e7eb; padding: 10px; border-radius: 4px;">${data.resetUrl}</p>
            <div class="warning">
              <p><strong>Security Notice:</strong></p>
              <ul>
                <li>This password reset link will expire in ${data.expiresIn}</li>
                <li>If you didn't request this password reset, please ignore this email</li>
                <li>Your password will remain unchanged until you create a new one</li>
              </ul>
            </div>
          </div>
          <div class="footer">
            <p>If you have any concerns about this request, please contact our support team.</p>
            <p>&copy; 2024 Zintli Platform. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  private generatePasswordResetEmailText(data: PasswordResetData): string {
    return `
Password Reset Request - Zintli Platform

Hi ${data.firstName}!

We received a request to reset your password for your Zintli Platform account. If you made this request, visit this link to reset your password:

${data.resetUrl}

Security Notice:
- This password reset link will expire in ${data.expiresIn}
- If you didn't request this password reset, please ignore this email
- Your password will remain unchanged until you create a new one

If you have any concerns about this request, please contact our support team.

© 2024 Zintli Platform. All rights reserved.
    `;
  }
}

export const emailService = new EmailService();
