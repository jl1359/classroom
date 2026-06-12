import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import passport from '../config/passport';
import { register, login, refresh, logout, getMe, googleCallback } from '../controllers/auth.controller';
import { authGuard } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';

const router = Router();

// Helper to cast AuthRequest handlers to plain Express handlers (avoids TS overload issues)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const h = (fn: any) => fn as (req: Request, res: Response, next: NextFunction) => void;

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  role: z.enum(['TEACHER', 'STUDENT']).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// Email / Password
router.post('/register', validate(registerSchema), h(register));
router.post('/login', validate(loginSchema), h(login));
router.post('/refresh', h(refresh));
router.post('/logout', h(authGuard), h(logout));
router.get('/me', h(authGuard), h(getMe));

// Google OAuth 2.0
router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);

router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/login?error=oauth_failed' }),
  h(googleCallback)
);

export default router;
