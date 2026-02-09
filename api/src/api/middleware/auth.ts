import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '@/config/database';
import { config } from '@/config/config';
import { CustomError } from './errorHandler';
import { logger } from '@/utils/logger';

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
    const authHeader = req.headers.authorization || req.headers.Authorization;
    
    // Log authentication attempt for debugging
    logger.debug('Authentication attempt', {
      path: req.path,
      method: req.method,
      hasAuthHeader: !!authHeader,
      authHeaderType: authHeader ? typeof authHeader : 'none',
      authHeaderPreview: authHeader ? (typeof authHeader === 'string' ? authHeader.substring(0, 30) + '...' : 'non-string') : 'none',
    });

    if (!authHeader) {
      logger.warn('Authentication failed: No Authorization header', {
        path: req.path,
        method: req.method,
        headers: Object.keys(req.headers),
      });
      throw new CustomError('Access token required', 401);
    }

    // Support both "Bearer <token>" and "Token <token>" formats for compatibility
    const parts = typeof authHeader === 'string' ? authHeader.split(' ') : [];
    const token = parts.length >= 2 ? parts[1] : null;

    if (!token) {
      logger.warn('Authentication failed: Invalid Authorization header format', {
        path: req.path,
        method: req.method,
        authHeaderFormat: parts[0] || 'none',
        expectedFormat: 'Bearer <token> or Token <token>',
      });
      throw new CustomError('Access token required', 401);
    }

    logger.debug('Authenticating request', { 
      path: req.path, 
      method: req.method,
      tokenLength: token.length,
      tokenPreview: token.substring(0, 20) + '...'
    });

    // Verify JWT token
    let decoded: { userId: string; email: string; role: string };
    try {
      decoded = jwt.verify(token, config.jwt.secret) as {
        userId: string;
        email: string;
        role: string;
      };
      logger.debug('JWT token verified', { userId: decoded.userId, email: decoded.email });
    } catch (jwtError) {
      logger.warn('JWT verification failed', { 
        error: jwtError instanceof Error ? jwtError.message : 'Unknown error',
        path: req.path 
      });
      throw jwtError;
    }

    // Verify session is still active
    // Note: We don't require exact accessToken match because:
    // 1. JWT tokens are self-contained and verified by signature above
    // 2. When tokens are refreshed, the session's accessToken is updated
    // 3. Old tokens should still work until they expire (JWT expiry handles this)
    // We just need to verify there's an active session for this user
    const session = await prisma.session.findFirst({
      where: {
        userId: decoded.userId,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
      orderBy: {
        createdAt: 'desc', // Get the most recent session
      },
    });

    if (!session) {
      logger.warn('Authentication failed: No active session found', { 
        userId: decoded.userId,
        path: req.path 
      });
      throw new CustomError('Invalid or expired token', 401);
    }

    logger.debug('Session verified', { sessionId: session.id, userId: decoded.userId });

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
      logger.warn('JWT verification error', { 
        error: error.message, 
        path: req.path,
        hasAuthHeader: !!req.headers.authorization 
      });
      next(new CustomError(`Invalid token: ${error.message}`, 401));
    } else if (error instanceof jwt.TokenExpiredError) {
      logger.warn('JWT expired', { 
        path: req.path,
        expiredAt: error.expiredAt 
      });
      next(new CustomError('Token expired', 401));
    } else if (error instanceof CustomError) {
      // Already a CustomError, just pass it through
      logger.warn('Authentication error', {
        error: error.message,
        status: error.statusCode,
        path: req.path
      });
      next(error);
    } else {
      logger.error('Unexpected authentication error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        path: req.path,
        stack: error instanceof Error ? error.stack : undefined
      });
      next(new CustomError('Authentication failed', 401));
    }
  }
};
