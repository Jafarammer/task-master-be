import { Request, Response, NextFunction } from "express";
import {
  REFRESH_TOKEN_COOKIE_NAME,
  refreshTokenCookieOptions,
  clearRefreshTokenCookieOptions,
} from "../app/cookie";
import * as tokenService from "../services/token.service";
import appError from "../utils/appError";

export const handleRefreshToken = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const newTokenPair = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME];
    const result = await tokenService.refreshToken(newTokenPair);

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

export const handleLogout = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const token = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME];
    const result = await tokenService.logout(token);

    res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, clearRefreshTokenCookieOptions);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
