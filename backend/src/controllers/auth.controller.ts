import { asyncHandler, currentUser } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';
import { clearAuthCookie, setAuthCookie } from '../utils/token';
import * as authService from '../services/auth.service';
import type { LoginInput, RegisterInput, UpdateMeInput } from '../validators/auth.validators';

export const register = asyncHandler(async (req, res) => {
  const { user, token } = await authService.registerUser(req.body as RegisterInput);
  setAuthCookie(res, token);
  sendSuccess(res, { user }, { status: 201, message: 'Account created successfully' });
});

export const login = asyncHandler(async (req, res) => {
  const { user, token } = await authService.loginUser(req.body as LoginInput);
  setAuthCookie(res, token);
  sendSuccess(res, { user }, { message: 'Logged in successfully' });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  sendSuccess(res, null, { message: 'Logged out successfully' });
});

export const me = asyncHandler(async (req, res) => {
  const { user, provider } = await authService.getSession(currentUser(req).id);
  sendSuccess(res, { user, provider });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updateMe(currentUser(req).id, req.body as UpdateMeInput);
  sendSuccess(res, { user }, { message: 'Profile updated' });
});
