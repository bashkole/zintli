import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '@/config/database';
import { config } from '@/config/config';
import { CustomError } from './errorHandler';

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: string;
    organizationId?: string | null;
  };
}

export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      throw new CustomError('Access token required', 401);
    }

    // Verify JWT token
    const decoded = jwt.verify(token, config.jwt.secret) as {
      userId: string;
      email: string;
      role: string;
    };

    // Verify session is still active
    const session = await prisma.session.findFirst({
      where: {
        userId: decoded.userId,
        accessToken: token,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
    });

    if (!session) {
      throw new CustomError('Invalid or expired token', 401);
    }

    // Verify user is still active
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        isActive: true,
        organizationId: true,
        role: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!user || !user.isActive) {
      throw new CustomError('User account is inactive', 401);
    }

    const ownerEmail = config.appOwner.email;
    const isAppOwner = user.email?.toLowerCase() === ownerEmail;
    const resolvedRoleName = (user.role?.name || decoded.role || '').toLowerCase();
    const effectiveRole = isAppOwner ? 'super_admin' : resolvedRoleName || 'staff';
    const effectiveOrganizationId = isAppOwner ? null : user.organizationId;

    // Update session last used time
    if (session) {
      await prisma.session.update({
        where: { id: session.id },
        data: { lastUsedAt: new Date() },
      });
    }

    // Attach user info to request
    req.user = {
      userId: user.id,
      email: user.email,
      organizationId: effectiveOrganizationId,
      role: effectiveRole,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(new CustomError('Invalid token', 401));
    } else if (error instanceof jwt.TokenExpiredError) {
      next(new CustomError('Token expired', 401));
    } else {
      next(error);
    }
  }
};
