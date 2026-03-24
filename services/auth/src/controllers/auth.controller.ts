import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { PrismaClient } from '@prisma/client';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  verifyToken,
  generateApiToken,
  hashToken,
} from '../utils/tokens';
import { hashPassword, verifyPassword, validatePasswordStrength } from '../utils/password';

const prisma = new PrismaClient();

interface SignupRequest {
  tenantName: string;
  adminEmail: string;
  adminName: string;
  password: string;
}

interface LoginRequest {
  email: string;
  password: string;
  totpCode?: string;
}

interface RefreshRequest {
  refreshToken: string;
}

interface ForgotPasswordRequest {
  email: string;
}

interface ResetPasswordRequest {
  token: string;
  password: string;
}

interface TwoFASetupResponse {
  secret: string;
  qrCode: string;
  backupCodes: string[];
}

interface TwoFAVerifyRequest {
  code: string;
}

/**
 * POST /auth/signup
 * Create a new tenant and admin user
 */
export async function signup(req: any, res: Response): Promise<void> {
  try {
    const { tenantName, adminEmail, adminName, password } = req.body as SignupRequest;

    // Validate input
    if (!tenantName || !adminEmail || !adminName || !password) {
      res.status(400).json({
        error: {
          message: 'Missing required fields: tenantName, adminEmail, adminName, password',
          statusCode: 400,
        },
      });
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(adminEmail)) {
      res.status(400).json({
        error: {
          message: 'Invalid email format',
          statusCode: 400,
        },
      });
      return;
    }

    // Validate password strength
    const passwordValidation = validatePasswordStrength(password);
    if (!passwordValidation.isValid) {
      res.status(400).json({
        error: {
          message: 'Password does not meet requirements',
          errors: passwordValidation.errors,
          statusCode: 400,
        },
      });
      return;
    }

    // Check if tenant exists
    const existingTenant = await prisma.tenant.findUnique({
      where: { name: tenantName },
    });

    if (existingTenant) {
      res.status(409).json({
        error: {
          message: 'Tenant already exists',
          statusCode: 409,
        },
      });
      return;
    }

    // Check if user with email exists
    const existingUser = await prisma.user.findUnique({
      where: { email: adminEmail },
    });

    if (existingUser) {
      res.status(409).json({
        error: {
          message: 'User with this email already exists',
          statusCode: 409,
        },
      });
      return;
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create tenant and user in transaction
    const tenant = await prisma.tenant.create({
      data: {
        name: tenantName,
        users: {
          create: {
            email: adminEmail,
            name: adminName,
            password: hashedPassword,
            role: 'admin',
            emailVerified: false,
          },
        },
      },
      include: {
        users: true,
      },
    });

    const user = tenant.users[0];

    // Generate tokens
    const accessToken = generateAccessToken(user.id, tenant.id, user.role);
    const refreshToken = generateRefreshToken(user.id);

    // Store refresh token
    await prisma.refreshToken.create({
      data: {
        token: hashToken(refreshToken),
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    // Set cookies
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000, // 15 minutes
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(201).json({
      message: 'Signup successful',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenantId: tenant.id,
      },
      tenant: {
        id: tenant.id,
        name: tenant.name,
      },
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({
      error: {
        message: 'Failed to create account',
        statusCode: 500,
      },
    });
  }
}

/**
 * POST /auth/login
 * Login with email and password
 * Returns JWT in httpOnly cookie
 */
export async function login(req: any, res: Response): Promise<void> {
  try {
    const { email, password, totpCode } = req.body as LoginRequest;

    // Validate input
    if (!email || !password) {
      res.status(400).json({
        error: {
          message: 'Missing required fields: email, password',
          statusCode: 400,
        },
      });
      return;
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        tenant: true,
        twoFASecret: true,
      },
    });

    if (!user) {
      res.status(401).json({
        error: {
          message: 'Invalid credentials',
          statusCode: 401,
        },
      });
      return;
    }

    // Verify password
    const isPasswordValid = await verifyPassword(password, user.password);

    if (!isPasswordValid) {
      res.status(401).json({
        error: {
          message: 'Invalid credentials',
          statusCode: 401,
        },
      });
      return;
    }

    // Check if 2FA is enabled and required
    if (user.twoFAEnabled && user.twoFASecret) {
      if (!totpCode) {
        res.status(401).json({
          error: {
            message: '2FA code required',
            requiresTwoFA: true,
            statusCode: 401,
          },
        });
        return;
      }

      // Verify TOTP code
      const secret = user.twoFASecret.secret;
      const isValidCode = speakeasy.totp.verify({
        secret,
        encoding: 'base32',
        token: totpCode,
        window: 2,
      });

      if (!isValidCode) {
        res.status(401).json({
          error: {
            message: 'Invalid 2FA code',
            statusCode: 401,
          },
        });
        return;
      }
    }

    // Generate tokens
    const accessToken = generateAccessToken(user.id, user.tenantId, user.role);
    const refreshToken = generateRefreshToken(user.id);

    // Store refresh token
    await prisma.refreshToken.create({
      data: {
        token: hashToken(refreshToken),
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    // Create session record
    await prisma.session.create({
      data: {
        userId: user.id,
        userAgent: req.get('User-Agent'),
        ipAddress: req.ip,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    // Set cookies
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000, // 15 minutes
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenantId: user.tenantId,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: {
        message: 'Login failed',
        statusCode: 500,
      },
    });
  }
}

/**
 * POST /auth/refresh
 * Refresh access token
 */
export async function refresh(req: any, res: Response): Promise<void> {
  try {
    let refreshToken = req.body?.refreshToken || req.cookies?.refreshToken;

    if (!refreshToken) {
      res.status(401).json({
        error: {
          message: 'Refresh token required',
          statusCode: 401,
        },
      });
      return;
    }

    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);

    if (!decoded || !decoded.userId) {
      res.status(401).json({
        error: {
          message: 'Invalid refresh token',
          statusCode: 401,
        },
      });
      return;
    }

    // Get user
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: { tenant: true },
    });

    if (!user) {
      res.status(401).json({
        error: {
          message: 'User not found',
          statusCode: 401,
        },
      });
      return;
    }

    // Generate new access token
    const newAccessToken = generateAccessToken(user.id, user.tenantId, user.role);

    res.cookie('accessToken', newAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000, // 15 minutes
    });

    res.json({
      message: 'Token refreshed',
      accessToken: newAccessToken,
    });
  } catch (error) {
    console.error('Refresh error:', error);
    res.status(500).json({
      error: {
        message: 'Token refresh failed',
        statusCode: 500,
      },
    });
  }
}

/**
 * POST /auth/logout
 * Logout user and invalidate tokens
 */
export async function logout(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (req.user) {
      // Invalidate refresh tokens
      await prisma.refreshToken.deleteMany({
        where: { userId: req.user.userId },
      });
    }

    // Clear cookies
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');

    res.json({ message: 'Logout successful' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      error: {
        message: 'Logout failed',
        statusCode: 500,
      },
    });
  }
}

/**
 * POST /auth/forgot-password
 * Send password reset email
 */
export async function forgotPassword(req: any, res: Response): Promise<void> {
  try {
    const { email } = req.body as ForgotPasswordRequest;

    if (!email) {
      res.status(400).json({
        error: {
          message: 'Email is required',
          statusCode: 400,
        },
      });
      return;
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      // Don't reveal if user exists
      res.json({
        message: 'If an account exists, a reset link has been sent',
      });
      return;
    }

    // Generate reset token (valid for 1 hour)
    const resetToken = generateAccessToken(user.id, user.tenantId, 'reset');

    // Store reset token
    await prisma.passwordReset.create({
      data: {
        token: hashToken(resetToken),
        userId: user.id,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
      },
    });

    // TODO: Send email with reset link
    // const resetLink = `${process.env.APP_URL}/reset-password?token=${resetToken}`;
    // await sendEmail(user.email, 'Password Reset', resetLink);

    res.json({
      message: 'If an account exists, a reset link has been sent',
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      error: {
        message: 'Failed to process password reset',
        statusCode: 500,
      },
    });
  }
}

/**
 * POST /auth/reset-password
 * Reset password with token
 */
export async function resetPassword(req: any, res: Response): Promise<void> {
  try {
    const { token, password } = req.body as ResetPasswordRequest;

    if (!token || !password) {
      res.status(400).json({
        error: {
          message: 'Token and password are required',
          statusCode: 400,
        },
      });
      return;
    }

    // Validate password strength
    const passwordValidation = validatePasswordStrength(password);
    if (!passwordValidation.isValid) {
      res.status(400).json({
        error: {
          message: 'Password does not meet requirements',
          errors: passwordValidation.errors,
          statusCode: 400,
        },
      });
      return;
    }

    // Verify token
    const decoded = verifyToken(token);

    if (!decoded || !decoded.userId) {
      res.status(401).json({
        error: {
          message: 'Invalid or expired reset token',
          statusCode: 401,
        },
      });
      return;
    }

    // Check reset token validity
    const resetRecord = await prisma.passwordReset.findFirst({
      where: {
        userId: decoded.userId,
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    if (!resetRecord) {
      res.status(401).json({
        error: {
          message: 'Invalid or expired reset token',
          statusCode: 401,
        },
      });
      return;
    }

    // Hash new password
    const hashedPassword = await hashPassword(password);

    // Update user password
    await prisma.user.update({
      where: { id: decoded.userId },
      data: { password: hashedPassword },
    });

    // Delete used reset token
    await prisma.passwordReset.deleteMany({
      where: { userId: decoded.userId },
    });

    res.json({
      message: 'Password has been reset successfully',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      error: {
        message: 'Failed to reset password',
        statusCode: 500,
      },
    });
  }
}

/**
 * POST /auth/2fa/setup
 * Generate TOTP secret and QR code
 */
export async function setup2FA(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        error: {
          message: 'Authentication required',
          statusCode: 401,
        },
      });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
    });

    if (!user) {
      res.status(404).json({
        error: {
          message: 'User not found',
          statusCode: 404,
        },
      });
      return;
    }

    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `dSuperOps (${user.email})`,
      issuer: 'dSuperOps',
      length: 32,
    });

    // Generate QR code
    const qrCode = await QRCode.toDataURL(secret.otpauth_url!);

    // Generate backup codes
    const backupCodes = Array.from({ length: 10 }, () =>
      Math.random().toString(36).substring(2, 10).toUpperCase(),
    );

    // Store secret temporarily (not yet confirmed)
    await prisma.twoFASecret.upsert({
      where: { userId: req.user.userId },
      update: {
        secret: secret.base32!,
        backupCodes: backupCodes,
        confirmed: false,
      },
      create: {
        userId: req.user.userId,
        secret: secret.base32!,
        backupCodes: backupCodes,
        confirmed: false,
      },
    });

    res.json({
      secret: secret.base32,
      qrCode,
      backupCodes,
      message: 'Scan the QR code with your authenticator app and verify with the code',
    });
  } catch (error) {
    console.error('2FA setup error:', error);
    res.status(500).json({
      error: {
        message: 'Failed to setup 2FA',
        statusCode: 500,
      },
    });
  }
}

/**
 * POST /auth/2fa/verify
 * Verify TOTP code and enable 2FA
 */
export async function verify2FA(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        error: {
          message: 'Authentication required',
          statusCode: 401,
        },
      });
      return;
    }

    const { code } = req.body as TwoFAVerifyRequest;

    if (!code) {
      res.status(400).json({
        error: {
          message: 'Code is required',
          statusCode: 400,
        },
      });
      return;
    }

    // Get 2FA secret
    const twoFASecret = await prisma.twoFASecret.findUnique({
      where: { userId: req.user.userId },
    });

    if (!twoFASecret) {
      res.status(400).json({
        error: {
          message: '2FA setup not initiated',
          statusCode: 400,
        },
      });
      return;
    }

    // Verify code
    const isValidCode = speakeasy.totp.verify({
      secret: twoFASecret.secret,
      encoding: 'base32',
      token: code,
      window: 2,
    });

    if (!isValidCode) {
      res.status(401).json({
        error: {
          message: 'Invalid code',
          statusCode: 401,
        },
      });
      return;
    }

    // Confirm 2FA
    await Promise.all([
      prisma.twoFASecret.update({
        where: { userId: req.user.userId },
        data: { confirmed: true },
      }),
      prisma.user.update({
        where: { id: req.user.userId },
        data: { twoFAEnabled: true },
      }),
    ]);

    res.json({
      message: '2FA enabled successfully',
      backupCodes: twoFASecret.backupCodes,
    });
  } catch (error) {
    console.error('2FA verify error:', error);
    res.status(500).json({
      error: {
        message: 'Failed to verify 2FA',
        statusCode: 500,
      },
    });
  }
}

/**
 * POST /auth/2fa/disable
 * Disable 2FA
 */
export async function disable2FA(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        error: {
          message: 'Authentication required',
          statusCode: 401,
        },
      });
      return;
    }

    // Disable 2FA
    await Promise.all([
      prisma.user.update({
        where: { id: req.user.userId },
        data: { twoFAEnabled: false },
      }),
      prisma.twoFASecret.delete({
        where: { userId: req.user.userId },
      }).catch(() => null), // Ignore if not found
    ]);

    res.json({
      message: '2FA disabled successfully',
    });
  } catch (error) {
    console.error('2FA disable error:', error);
    res.status(500).json({
      error: {
        message: 'Failed to disable 2FA',
        statusCode: 500,
      },
    });
  }
}

/**
 * GET /auth/me
 * Get current user
 */
export async function getCurrentUser(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        error: {
          message: 'Authentication required',
          statusCode: 401,
        },
      });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        tenantId: true,
        twoFAEnabled: true,
        createdAt: true,
      },
    });

    if (!user) {
      res.status(404).json({
        error: {
          message: 'User not found',
          statusCode: 404,
        },
      });
      return;
    }

    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: {
        message: 'Failed to get user',
        statusCode: 500,
      },
    });
  }
}

/**
 * POST /auth/api-tokens
 * Create API token
 */
export async function createApiToken(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        error: {
          message: 'Authentication required',
          statusCode: 401,
        },
      });
      return;
    }

    const { name, expiresAt } = req.body;

    if (!name) {
      res.status(400).json({
        error: {
          message: 'Token name is required',
          statusCode: 400,
        },
      });
      return;
    }

    // Generate token
    const token = generateApiToken();
    const hashedToken = hashToken(token);

    // Create in database
    const apiToken = await prisma.apiToken.create({
      data: {
        name,
        hashedToken,
        userId: req.user.userId,
        expiresAt: expiresAt ? new Date(expiresAt) : undefined,
      },
      select: {
        id: true,
        name: true,
        createdAt: true,
        expiresAt: true,
      },
    });

    res.status(201).json({
      message: 'API token created',
      token: token, // Only return full token once on creation
      tokenInfo: apiToken,
    });
  } catch (error) {
    console.error('Create API token error:', error);
    res.status(500).json({
      error: {
        message: 'Failed to create API token',
        statusCode: 500,
      },
    });
  }
}

/**
 * DELETE /auth/api-tokens/:id
 * Revoke API token
 */
export async function revokeApiToken(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        error: {
          message: 'Authentication required',
          statusCode: 401,
        },
      });
      return;
    }

    const { id } = req.params;

    // Verify ownership
    const apiToken = await prisma.apiToken.findUnique({
      where: { id },
    });

    if (!apiToken || apiToken.userId !== req.user.userId) {
      res.status(404).json({
        error: {
          message: 'API token not found',
          statusCode: 404,
        },
      });
      return;
    }

    // Revoke token
    await prisma.apiToken.update({
      where: { id },
      data: { revokedAt: new Date() },
    });

    res.json({
      message: 'API token revoked',
    });
  } catch (error) {
    console.error('Revoke API token error:', error);
    res.status(500).json({
      error: {
        message: 'Failed to revoke API token',
        statusCode: 500,
      },
    });
  }
}

/**
 * GET /auth/sessions
 * List active sessions
 */
export async function getSessions(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        error: {
          message: 'Authentication required',
          statusCode: 401,
        },
      });
      return;
    }

    const sessions = await prisma.session.findMany({
      where: {
        userId: req.user.userId,
        expiresAt: {
          gt: new Date(),
        },
      },
      select: {
        id: true,
        userAgent: true,
        ipAddress: true,
        createdAt: true,
        expiresAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      sessions,
    });
  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({
      error: {
        message: 'Failed to get sessions',
        statusCode: 500,
      },
    });
  }
}

/**
 * DELETE /auth/sessions/:id
 * Revoke session
 */
export async function revokeSession(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        error: {
          message: 'Authentication required',
          statusCode: 401,
        },
      });
      return;
    }

    const { id } = req.params;

    // Verify ownership
    const session = await prisma.session.findUnique({
      where: { id },
    });

    if (!session || session.userId !== req.user.userId) {
      res.status(404).json({
        error: {
          message: 'Session not found',
          statusCode: 404,
        },
      });
      return;
    }

    // Delete session
    await prisma.session.delete({
      where: { id },
    });

    res.json({
      message: 'Session revoked',
    });
  } catch (error) {
    console.error('Revoke session error:', error);
    res.status(500).json({
      error: {
        message: 'Failed to revoke session',
        statusCode: 500,
      },
    });
  }
}
