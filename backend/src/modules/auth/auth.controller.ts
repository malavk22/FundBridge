import type { Request, Response } from 'express';
import { AppError } from '../../lib/errors.js';
import { uuidParam } from '../../lib/params.js';
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from './auth.cookies.js';
import * as authService from './auth.service.js';
import { contextFrom } from './auth.types.js';
import { requestPasswordReset, resetPassword } from './reset.service.js';
import { changePassword } from './password.service.js';
import {
  endSession,
  listSessions,
  logout,
  logoutAll,
  logoutOthers,
  refreshSession,
} from './session.service.js';
import { disableTotp, enableTotp, setupTotp } from './totp.service.js';

// Controllers only read the request, call a service and send the answer.

// requireAuth has already run on the routes that use this
function currentUser(req: Request) {
  if (!req.user) throw new AppError(401, 'UNAUTHENTICATED', 'Login required');
  return req.user;
}

// Sends the tokens after a successful login, or asks for the second step
function sendLoginResult(
  res: Response,
  result:
    | Awaited<ReturnType<typeof authService.login>>
    | Awaited<ReturnType<typeof authService.loginWithTotp>>,
) {
  if ('needsTotp' in result) {
    res.json({ data: { needsTotp: true, tempToken: result.tempToken } });
    return;
  }
  setRefreshCookie(res, result.refreshToken);
  res.json({ data: { accessToken: result.accessToken, user: result.user } });
}

export async function register(req: Request, res: Response) {
  res.status(201).json({ data: await authService.register(req.body, contextFrom(req)) });
}

export async function verifyEmail(req: Request, res: Response) {
  await authService.verifyEmail(req.body.email, req.body.code, contextFrom(req));
  res.json({ data: { verified: true } });
}

export async function resendOtp(req: Request, res: Response) {
  await authService.resendOtp(req.body.email);
  res.json({ data: { sent: true } });
}

export async function login(req: Request, res: Response) {
  sendLoginResult(
    res,
    await authService.login(req.body.email, req.body.password, contextFrom(req)),
  );
}

export async function loginTotp(req: Request, res: Response) {
  sendLoginResult(res, await authService.loginWithTotp(req.body, contextFrom(req)));
}

export async function refresh(req: Request, res: Response) {
  const token = readRefreshCookie(req);
  if (!token) throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Please log in again');
  try {
    const result = await refreshSession(token, contextFrom(req));
    setRefreshCookie(res, result.refreshToken);
    res.json({ data: { accessToken: result.accessToken } });
  } catch (error) {
    clearRefreshCookie(res);
    throw error;
  }
}

export async function logoutThisDevice(req: Request, res: Response) {
  const user = currentUser(req);
  await logout(user.id, user.familyId, contextFrom(req));
  clearRefreshCookie(res);
  res.status(204).end();
}

export async function logoutEverywhere(req: Request, res: Response) {
  await logoutAll(currentUser(req).id, contextFrom(req));
  clearRefreshCookie(res);
  res.status(204).end();
}

export async function sessions(req: Request, res: Response) {
  const user = currentUser(req);
  res.json({ data: await listSessions(user.id, user.familyId) });
}

export async function forgotPassword(req: Request, res: Response) {
  await requestPasswordReset(req.body.email, contextFrom(req));
  res.json({ data: { sent: true } });
}

export async function resetPasswordWithToken(req: Request, res: Response) {
  await resetPassword(req.body.token, req.body.newPassword, contextFrom(req));
  res.json({ data: { reset: true } });
}

export async function totpSetup(req: Request, res: Response) {
  res.json({ data: await setupTotp(currentUser(req).id) });
}

export async function totpEnable(req: Request, res: Response) {
  res.json({ data: await enableTotp(currentUser(req).id, req.body.code, contextFrom(req)) });
}

export async function totpDisable(req: Request, res: Response) {
  await disableTotp(currentUser(req).id, req.body, contextFrom(req));
  res.status(204).end();
}

export async function signOutDevice(req: Request, res: Response) {
  await endSession(currentUser(req).id, uuidParam(req.params.id), contextFrom(req));
  res.status(204).end();
}

export async function logoutOtherDevices(req: Request, res: Response) {
  const user = currentUser(req);
  await logoutOthers(user.id, user.familyId, contextFrom(req));
  res.status(204).end();
}

export async function changeOwnPassword(req: Request, res: Response) {
  await changePassword(currentUser(req), req.body, contextFrom(req));
  res.status(204).end();
}
