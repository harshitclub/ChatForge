import { Router } from 'express';
import { authController } from './auth.controller';
import { authenticate } from '@shared/middlewares/auth.middleware';

const router: Router = Router();

// ============================================================================
// Public Routes (No authentication required)
// ============================================================================
// POST /api/auth/signup
router.post('/signup', authController.signup.bind(authController));

// POST /api/auth/login
router.post('/login', authController.login.bind(authController));

// ============================================================================
// Protected Routes (Requires valid JWT Bearer token)
// ============================================================================
// GET /api/auth/me
router.get('/me', authenticate, authController.getMe.bind(authController));

export default router;
