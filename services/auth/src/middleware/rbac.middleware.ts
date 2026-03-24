import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware';

/**
 * Role-based access control (RBAC) middleware
 * Checks if user has one of the required roles
 * Must be used after authMiddleware
 */
export function rbacMiddleware(...requiredRoles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    // Check if user is authenticated
    if (!req.user) {
      res.status(401).json({
        error: {
          message: 'Authentication required',
          statusCode: 401,
        },
      });
      return;
    }

    // Check if user has one of the required roles
    const hasRequiredRole = requiredRoles.includes(req.user.role);

    if (!hasRequiredRole) {
      res.status(403).json({
        error: {
          message: `Forbidden: Required roles: ${requiredRoles.join(', ')}`,
          statusCode: 403,
        },
      });
      return;
    }

    next();
  };
}

/**
 * Specific role checkers for common roles
 */
export const requireAdmin = rbacMiddleware('admin');
export const requireOwner = rbacMiddleware('owner', 'admin');
export const requireUser = rbacMiddleware('user', 'owner', 'admin');

/**
 * Custom RBAC middleware for more complex role checking
 * Takes a function that returns true if access should be granted
 */
export function customRbac(checkAccess: (role: string, userId: string, tenantId: string) => boolean) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        error: {
          message: 'Authentication required',
          statusCode: 401,
        },
      });
      return;
    }

    const hasAccess = checkAccess(req.user.role, req.user.userId, req.user.tenantId);

    if (!hasAccess) {
      res.status(403).json({
        error: {
          message: 'Forbidden: Insufficient permissions',
          statusCode: 403,
        },
      });
      return;
    }

    next();
  };
}
