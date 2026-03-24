import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const ACCESS_TOKEN_EXPIRY = '15m'; // 15 minutes
const REFRESH_TOKEN_EXPIRY = '7d'; // 7 days

/**
 * Generate an access token
 * Expires in 15 minutes
 */
export function generateAccessToken(
  userId: string,
  tenantId: string,
  role: string,
): string {
  const secret = process.env.JWT_SECRET || 'your-secret-key';

  const token = jwt.sign(
    {
      userId,
      tenantId,
      role,
      type: 'access',
    },
    secret,
    {
      expiresIn: ACCESS_TOKEN_EXPIRY,
      issuer: 'dsuperops-auth',
      audience: 'dsuperops-api',
    },
  );

  return token;
}

/**
 * Generate a refresh token
 * Expires in 7 days
 */
export function generateRefreshToken(userId: string): string {
  const secret = process.env.REFRESH_TOKEN_SECRET || 'refresh-secret-key';

  const token = jwt.sign(
    {
      userId,
      type: 'refresh',
    },
    secret,
    {
      expiresIn: REFRESH_TOKEN_EXPIRY,
      issuer: 'dsuperops-auth',
    },
  );

  return token;
}

/**
 * Verify and decode a JWT token
 */
export function verifyToken(
  token: string,
  secret?: string,
): {
  userId: string;
  tenantId?: string;
  role?: string;
  type?: string;
} | null {
  try {
    const jwtSecret = secret || process.env.JWT_SECRET || 'your-secret-key';
    const decoded = jwt.verify(token, jwtSecret, {
      issuer: 'dsuperops-auth',
    }) as any;

    return {
      userId: decoded.userId,
      tenantId: decoded.tenantId,
      role: decoded.role,
      type: decoded.type,
    };
  } catch (error) {
    return null;
  }
}

/**
 * Verify a refresh token
 */
export function verifyRefreshToken(token: string): {
  userId: string;
  type?: string;
} | null {
  try {
    const secret = process.env.REFRESH_TOKEN_SECRET || 'refresh-secret-key';
    const decoded = jwt.verify(token, secret, {
      issuer: 'dsuperops-auth',
    }) as any;

    return {
      userId: decoded.userId,
      type: decoded.type,
    };
  } catch (error) {
    return null;
  }
}

/**
 * Generate a random API token
 * Returns a 32-byte random string encoded as hex
 */
export function generateApiToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Hash a token using SHA-256
 * Used for storing API tokens securely in the database
 */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Verify an API token against its hash
 */
export function verifyApiToken(token: string, hash: string): boolean {
  const tokenHash = hashToken(token);
  return crypto.timingSafeEqual(
    Buffer.from(tokenHash),
    Buffer.from(hash),
  );
}

/**
 * Extract token from Authorization header
 * Expected format: "Bearer <token>"
 */
export function extractTokenFromHeader(authHeader?: string): string | null {
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
}
