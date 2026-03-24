import { Request, Response, NextFunction } from 'express';
import { extractTokenFromHeader, verifyToken, hashToken } from '../utils/tokens';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Extended Express Request with user information
 */
export interface AuthRequest extends Request {
  user?: {
    userId: string;
    tenantId: string;
    role: string;
  };
  isApiToken?: boolean;
}

/**
 * JWT authentication middleware
 * Extracts token from Authorization header or cookies
 * Verifies the token and attaches user info to request
 */
export async function authMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    // Try to get token from Authorization header first
    let token = extractTokenFromHeader(req.get('Authorization'));

    // Fall back to cookies
    if (!token && req.cookies) {
      token = req.cookies.accessToken;
    }

    // Check for API token in Authorization header (format: "Bearer <api-token>")
    if (!token) {
      const apiTokenHeader = req.get('Authorization');
      if (apiTokenHeader?.startsWith('Bearer ')) {
        const potentialApiToken = apiTokenHeader.slice(7);
        // Try API token authentication
        const decoded = await verifyApiToken(potentialApiToken);
        if (decoded) {
          req.user = {
            userId: decoded.userId,
            tenantId: decoded.tenantId,
            role: decoded.role,
          };
          req.isApiToken = true;
          return next();
        }
      }
    }

    // Verify JWT token
    if (token) {
      const decoded = verifyToken(token);
      if (decoded && decoded.userId && decoded.tenantId) {
        req.user = {
          userId: decoded.userId,
          tenantId: decoded.tenantId,
          role: decoded.role || 'user',
        };
        return next();
      }
    }

    res.status(401).json({
      error: {
        message: 'Unauthorized: Missing or invalid token',
        statusCode: 401,
      },
    });
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({
      error: {
        message: 'Unauthorized',
        statusCode: 401,
      },
    });
  }
}

/**
 * Verify an API token against stored hash
 * Returns token info if valid
 */
async function verifyApiToken(token: string): Promise<{
  userId: string;
  tenantId: string;
  role: string;
} | null> {
  try {
    const tokenHash = hashToken(token);

    const apiToken = await prisma.apiToken.findUnique({
      where: { hashedToken: tokenHash },
      include: {
        user: true,
      },
    });

    if (!apiToken) {
      return null;
    }

    // Check if token is revoked
    if (apiToken.revokedAt) {
      return null;
    }

    // Check if token has expired
    if (apiToken.expiresAt && new Date(apiToken.expiresAt) < new Date()) {
      return null;
    }

    return {
      userId: apiToken.user.id,
      tenantId: apiToken.user.tenantId,
      role: apiToken.user.role,
    };
  } catch (error) {
    console.error('API token verification error:', error);
    return null;
  }
}

/**
 * Optional authentication middleware
 * Same as authMiddleware but doesn't fail if no token is present
 */
export async function optionalAuthMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    // Try to get token from Authorization header
    let token = extractTokenFromHeader(req.get('Authorization'));

    // Fall back to cookies
    if (!token && req.cookies) {
      token = req.cookies.accessToken;
    }

    // Verify JWT token if present
    if (token) {
      const decoded = verifyToken(token);
      if (decoded && decoded.userId && decoded.tenantId) {
        req.user = {
          userId: decoded.userId,
          tenantId: decoded.tenantId,
          role: decoded.role || 'user',
        };
      }
    }

    next();
  } catch (error) {
    console.error('Optional auth middleware error:', error);
    next();
  }
}

/**
 * Require authenticated request
 * Use after authMiddleware to ensure user is present
 */
export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({
      error: {
        message: 'Authentication required',
        statusCode: 401,
      },
    });
    return;
  }

  next();
}
