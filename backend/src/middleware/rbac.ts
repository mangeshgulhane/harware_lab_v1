import { NextFunction, Response } from 'express';
import type { UserRole } from '../../../types';
import type { AuthenticatedRequest } from './auth';

export function requireRole(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required.',
        code: 'AUTH_REQUIRED',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Insufficient permissions. Required role: ${allowedRoles.join(' or ')}.`,
        code: 'FORBIDDEN_ROLE',
      });
    }

    return next();
  };
}
