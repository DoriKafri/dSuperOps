import { Router } from 'express';
import {
  signup,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
  setup2FA,
  verify2FA,
  disable2FA,
  getCurrentUser,
  createApiToken,
  revokeApiToken,
  getSessions,
  revokeSession,
} from '../controllers/auth.controller';
import { authMiddleware, requireAuth } from '../middleware/auth.middleware';

const router = Router();

/**
 * Public routes
 */

// POST /auth/signup
// Create a new tenant and admin user
router.post('/signup', signup);

// POST /auth/login
// Login with email and password
router.post('/login', login);

// POST /auth/refresh
// Refresh access token
router.post('/refresh', refresh);

// POST /auth/forgot-password
// Send password reset email
router.post('/forgot-password', forgotPassword);

// POST /auth/reset-password
// Reset password with token
router.post('/reset-password', resetPassword);

/**
 * Protected routes (require authentication)
 */

// POST /auth/logout
// Logout user and invalidate tokens
router.post('/logout', authMiddleware, logout);

// GET /auth/me
// Get current user
router.get('/me', authMiddleware, getCurrentUser);

// POST /auth/2fa/setup
// Generate TOTP secret and QR code
router.post('/2fa/setup', authMiddleware, setup2FA);

// POST /auth/2fa/verify
// Verify TOTP code and enable 2FA
router.post('/2fa/verify', authMiddleware, verify2FA);

// POST /auth/2fa/disable
// Disable 2FA
router.post('/2fa/disable', authMiddleware, disable2FA);

// POST /auth/api-tokens
// Create API token
router.post('/api-tokens', authMiddleware, createApiToken);

// DELETE /auth/api-tokens/:id
// Revoke API token
router.delete('/api-tokens/:id', authMiddleware, revokeApiToken);

// GET /auth/sessions
// List active sessions
router.get('/sessions', authMiddleware, getSessions);

// DELETE /auth/sessions/:id
// Revoke session
router.delete('/sessions/:id', authMiddleware, revokeSession);

export default router;
