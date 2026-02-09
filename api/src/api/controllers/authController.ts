import { Request, Response, NextFunction } from 'express';
import { AuthService } from '@/services/authService';
import { AuthenticatedRequest } from '@/api/middleware/auth';

const authService = new AuthService();

export const authController = {
  async register(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { email, password, firstName, lastName, organizationId, roleId } = req.body;

      const result = await authService.register(
        { email, password, firstName, lastName, organizationId, roleId },
        req
      );

      res.status(201).json({
        success: true,
        message: 'User registered successfully. Please check your email to verify your account.',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async login(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      // Support both 'email' and 'username' fields for backward compatibility
      const emailOrUsername = req.body.email || req.body.username || '';
      const password = req.body.password;

      const result = await authService.login(emailOrUsername, password, req);

      res.json({
        success: true,
        message: 'Login successful',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async refreshToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.body;

      const result = await authService.refreshToken(refreshToken);

      res.json({
        success: true,
        message: 'Token refreshed successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async logout(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.body;

      await authService.logout(refreshToken, req);

      res.json({
        success: true,
        message: 'Logout successful',
      });
    } catch (error) {
      next(error);
    }
  },

  async verifyEmail(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { token } = req.body;

      await authService.verifyEmail(token, req);

      res.json({
        success: true,
        message: 'Email verified successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  async requestPasswordReset(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { email } = req.body;

      const result = await authService.requestPasswordReset(email, req);

      res.json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  },

  async resetPassword(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { token, password } = req.body;

      await authService.resetPassword(token, password, req);

      res.json({
        success: true,
        message: 'Password reset successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  async changePassword(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { currentPassword, newPassword } = req.body;
      const userId = (req as any).user.userId;

      await authService.changePassword(userId, currentPassword, newPassword, req);

      res.json({
        success: true,
        message: 'Password changed successfully',
      });
    } catch (error) {
      next(error);
    }
  },
};
