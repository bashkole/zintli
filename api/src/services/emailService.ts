import nodemailer from 'nodemailer';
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
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port,
      secure: config.email.secure,
      auth: {
        user: config.email.user,
        pass: config.email.password,
      },
    });
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    try {
      const mailOptions = {
        from: config.email.from,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      };

      await this.transporter.sendMail(mailOptions);
      logger.info('Email sent successfully', { to: options.to, subject: options.subject });
      return true;
    } catch (error) {
      logger.error('Failed to send email', { error, to: options.to, subject: options.subject });
      return false;
    }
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
