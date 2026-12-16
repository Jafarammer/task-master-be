import { Request, Response, NextFunction } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import appError from "../utils/appError";
import { logger } from "../app/logging";
import { CLIENT_HOST } from "../utils/env";
import {
  REFRESH_TOKEN_COOKIE_NAME,
  refreshTokenCookieOptions,
  clearRefreshTokenCookieOptions,
} from "../app/cookie";
import {
  registerValidation,
  loginValidation,
  changePasswordValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
} from "../validations/auth.validate";
import * as authService from "../services/auth.service";

export const handleRefreshToken = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const newTokenPair = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME];
    const result = await authService.refreshAccessTokenService(newTokenPair);

    if (!result.data) {
      throw appError("Authentication data not found", 500);
    }

    const { refreshToken, ...data } = result.data;

    res.cookie(
      REFRESH_TOKEN_COOKIE_NAME,
      refreshToken,
      refreshTokenCookieOptions,
    );

    return res.status(200).json({ ...result, data });
  } catch (error) {
    res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, clearRefreshTokenCookieOptions);
    next(error);
  }
};

export const handleLogin = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const body = req.body;
    const result = await authService.loginUser(body);

    if (!result.data) {
      throw appError("Authentication data not found", 500);
    }

    const { refreshToken, ...data } = result.data;

    res.cookie(
      REFRESH_TOKEN_COOKIE_NAME,
      refreshToken,
      refreshTokenCookieOptions,
    );

    return res.status(200).json({ ...result, data });
  } catch (error) {
    next(error);
  }
};

export const handleRegister = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const body = req.body;

    const response = await authService.registerUser(body);

    return res.status(200).json(response);
  } catch (error) {
    next(error);
  }
};

export const activateAccount = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const query = req.query.code;

    const result = await authService.activateUser(query as string);

    return res.redirect(
      `${CLIENT_HOST}/login?status=success&message=${encodeURIComponent(result.message)}`,
    );
  } catch (error: unknown) {
    if (error instanceof Error && "statusCode" in error) {
      const statusCode = Number(error.statusCode);
      logger.error(`[APP ERROR] STATUS: ${statusCode} | ${error.message}`);
      return res.redirect(
        `${CLIENT_HOST}/login?status=error&message=${encodeURIComponent(error.message)}`,
      );
    }
    return next(error);
  }
};

export const reActivateAccount = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const query = req.query.code;
    const result = await authService.reActivateUser(query as string);

    return res.redirect(
      `${CLIENT_HOST}/login?status=success&message=${encodeURIComponent(result.message)}`,
    );
  } catch (error: unknown) {
    if (error instanceof Error && "statusCode" in error) {
      const statusCode = Number(error.statusCode);
      logger.error(`[APP ERROR] STATUS: ${statusCode} | ${error.message}`);
      return res.redirect(
        `${CLIENT_HOST}/login?status=error&message=${encodeURIComponent(error.message)}`,
      );
    }

    return next(error);
  }
};

export const handleChangePassword = async (req: AuthRequest, res: Response) => {
  const id = req.user!.id;
  const validated = changePasswordValidation.safeParse(req.body);
  if (!validated.success) {
    return res.status(400).json({
      message: validated.error.issues[0].message,
      // errors: validated.error.flatten(),
    });
  }

  const result = await authService.changePassword(id, validated.data);
  if (result.error) {
    return res.status(result.code).json({ message: result.message });
  }
  return res.status(result.code).json({
    message: result.message,
    data: result.data,
  });
};

export const handleForgotPassword = async (req: Request, res: Response) => {
  const validated = forgotPasswordValidation.safeParse(req.body);
  if (!validated.success) {
    return res.status(400).json({
      message: validated.error.issues[0].message,
      // errors: validated.error.flatten(),
    });
  }

  const result = await authService.forgotPassword(validated.data);
  if (result.error) {
    return res.status(result.code).json({ message: result.message });
  }
  return res.status(result.code).json({ message: result.message });
};

export const handleResetPassword = async (req: Request, res: Response) => {
  const validated = resetPasswordValidation.safeParse(req.body);
  if (!validated.success) {
    return res.status(400).json({
      message: validated.error.issues[0].message,
      // errors: validated.error.flatten(),
    });
  }

  const result = await authService.resetPassword(validated.data);
  if (result.error) {
    return res.status(result.code).json({ message: result.message });
  }
  return res.status(result.code).json({ message: result.message });
};

export const handleLogout = async (req: Request, res: Response) => {
  const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME];

  const result = await authService.logOutUser(refreshToken);

  if (result.error) {
    return res.status(result.code).json({ message: result.message });
  }

  res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, clearRefreshTokenCookieOptions);

  return res.status(result.code).json({ message: result.message });
};
