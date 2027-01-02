import { Router, type RequestHandler } from 'express';
import { AppError } from '../../lib/errors.js';
import { clientIp, generalLimit, rateLimit } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './auth.controller.js';
import * as schema from './auth.schema.js';

export const authRouter = Router();

// The refresh cookie is SameSite=Strict; this header is a second check against CSRF
const requireCsrfHeader: RequestHandler = (req, _res, next) => {
  if (req.get('x-requested-with') !== 'fundbridge') {
    throw new AppError(403, 'CSRF_CHECK_FAILED', 'Missing X-Requested-With header');
  }
  next();
};

const emailKey = (req: { body: { email: string } }) => req.body.email;

// 10 login attempts per 15 minutes for each IP and for each email
const loginLimit = rateLimit({
  name: 'login',
  limit: 10,
  windowSeconds: 15 * 60,
  keys: (req) => [`ip:${clientIp(req)}`, `email:${emailKey(req)}`],
});
const totpLoginLimit = rateLimit({
  name: 'login-totp',
  limit: 10,
  windowSeconds: 15 * 60,
  keys: (req) => [clientIp(req)],
});
const resendLimit = rateLimit({
  name: 'resend-otp',
  limit: 1,
  windowSeconds: 60,
  keys: (req) => [emailKey(req)],
});
const forgotLimit = rateLimit({
  name: 'forgot-password',
  limit: 5,
  windowSeconds: 60 * 60,
  keys: (req) => [`ip:${clientIp(req)}`, `email:${emailKey(req)}`],
});

authRouter.post('/register', validate(schema.registerSchema), controller.register);
authRouter.post('/verify-email', validate(schema.verifyEmailSchema), controller.verifyEmail);
authRouter.post('/resend-otp', validate(schema.resendOtpSchema), resendLimit, controller.resendOtp);

authRouter.post('/login', validate(schema.loginSchema), loginLimit, controller.login);
authRouter.post(
  '/login/totp',
  validate(schema.loginTotpSchema),
  totpLoginLimit,
  controller.loginTotp,
);
authRouter.post('/refresh', requireCsrfHeader, controller.refresh);

authRouter.post('/logout', requireAuth, generalLimit, controller.logoutThisDevice);
authRouter.post('/logout-all', requireAuth, generalLimit, controller.logoutEverywhere);
authRouter.get('/sessions', requireAuth, generalLimit, controller.sessions);

authRouter.post(
  '/forgot-password',
  validate(schema.forgotPasswordSchema),
  forgotLimit,
  controller.forgotPassword,
);
authRouter.post(
  '/reset-password',
  validate(schema.resetPasswordSchema),
  controller.resetPasswordWithToken,
);

authRouter.post('/totp/setup', requireAuth, generalLimit, controller.totpSetup);
authRouter.post(
  '/totp/enable',
  requireAuth,
  generalLimit,
  validate(schema.totpEnableSchema),
  controller.totpEnable,
);
authRouter.post(
  '/totp/disable',
  requireAuth,
  generalLimit,
  validate(schema.totpDisableSchema),
  controller.totpDisable,
);

// The settings page
authRouter.post('/logout-others', requireAuth, generalLimit, controller.logoutOtherDevices);
authRouter.delete('/sessions/:id', requireAuth, generalLimit, controller.signOutDevice);
authRouter.post(
  '/change-password',
  requireAuth,
  generalLimit,
  validate(schema.changePasswordSchema),
  controller.changeOwnPassword,
);
