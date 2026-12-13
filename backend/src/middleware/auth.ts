import { NextFunction, Request, Response } from 'express';
import * as admin from 'firebase-admin';
import type { PlanTier, UserRole } from '../../../types';
import { isValidPlanTier } from '../config/plans';

export interface AuthContextUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  role: UserRole;
  schoolId: string | null;
  plan: PlanTier;
  claims: admin.auth.DecodedIdToken;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthContextUser;
}

export const VALID_USER_ROLES: UserRole[] = [
  'student',
  'teacher',
  'school_admin',
  'super_admin',
];

function resolveAuth(req: Request): admin.auth.Auth | null {
  if (req.app?.locals && 'firebaseAuth' in req.app.locals) {
    return (req.app.locals.firebaseAuth as admin.auth.Auth | null) ?? null;
  }
  return admin.apps.length > 0 ? admin.auth() : null;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

export function mapDecodedToken(decoded: admin.auth.DecodedIdToken): AuthContextUser {
  const rawRole = decoded.role as UserRole | undefined;
  const role: UserRole =
    rawRole && VALID_USER_ROLES.includes(rawRole) ? rawRole : 'student';

  const plan: PlanTier = isValidPlanTier(decoded.plan) ? decoded.plan : 'explorer';

  return {
    uid: decoded.uid,
    email: decoded.email || '',
    emailVerified: Boolean(decoded.email_verified),
    role,
    schoolId: typeof decoded.schoolId === 'string' && decoded.schoolId.trim() ? decoded.schoolId : null,
    plan,
    claims: decoded,
  };
}

/**
 * Mandatory auth middleware.
 * - Returns 503 if Firebase Auth is not configured.
 * - Returns 401 if Bearer token is missing, invalid, or expired.
 * - Returns 403 if email is unverified unless allowUnverified is true.
 */
export function requireAuth(options: { allowUnverified?: boolean } = {}) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const auth = resolveAuth(req);
    if (!auth) {
      return res.status(503).json({
        error: 'Authentication service is not configured.',
        code: 'AUTH_NOT_CONFIGURED',
      });
    }

    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({
        error: 'Authentication required.',
        code: 'AUTH_MISSING_TOKEN',
      });
    }

    try {
      const decoded = await auth.verifyIdToken(token, false);
      const user = mapDecodedToken(decoded);

      if (!options.allowUnverified && !user.emailVerified) {
        return res.status(403).json({
          error: 'Please verify your email address before using AI or cloud save features.',
          code: 'EMAIL_NOT_VERIFIED',
        });
      }

      req.user = user;
      return next();
    } catch (err: any) {
      const code =
        err?.code === 'auth/id-token-expired'
          ? 'AUTH_TOKEN_EXPIRED'
          : 'AUTH_INVALID_TOKEN';
      return res.status(401).json({
        error: 'Invalid or expired authentication token.',
        code,
      });
    }
  };
}

/**
 * Optional auth middleware for public or mixed-visibility routes.
 * Silently proceeds without req.user if auth is unconfigured or token is absent/invalid.
 */
export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  const auth = resolveAuth(req);
  if (!auth) return next();

  const token = extractBearerToken(req);
  if (!token) return next();

  try {
    const decoded = await auth.verifyIdToken(token, false);
    req.user = mapDecodedToken(decoded);
  } catch {
    // Treat invalid optional tokens as anonymous requests
  }

  return next();
}
