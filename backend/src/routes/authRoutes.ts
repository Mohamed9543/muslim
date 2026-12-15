import { Router } from 'express';
import * as authController from '../controllers/authController';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { authRateLimiter } from '../middleware/rateLimiter';
import {
  forgotPasswordValidator,
  loginValidator,
  refreshValidator,
  registerValidator,
} from '../validators/authValidators';

const router = Router();

router.post('/register', authRateLimiter, registerValidator, validate, authController.register);
router.post('/login', authRateLimiter, loginValidator, validate, authController.login);
router.post('/refresh', authRateLimiter, refreshValidator, validate, authController.refresh);
router.post('/logout', requireAuth, authController.logout);
router.post(
  '/forgot-password',
  authRateLimiter,
  forgotPasswordValidator,
  validate,
  authController.forgotPassword
);
router.get('/me', requireAuth, authController.me);

export default router;
