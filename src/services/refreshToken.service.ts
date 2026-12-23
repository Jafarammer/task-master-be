import refreshTokenRepository from "../repositories/refreshToken.repository";
import authRepository from "../repositories/auth.repository";
import {
  IRefreshTokenPayload,
  ITokenPair,
} from "../interfaces/refreshToken.interface";
import { IResponseSucess, responseSuccess } from "../utils/appSuccess";
import appError from "../utils/appError";
import {
  generateAccessToken,
  generateTokenId,
  hashToken,
  verifyRefreshToken,
  generateRefreshToken,
} from "../utils/token";

const REFRESH_TOKEN_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export const createToken = async (
  userId: string,
  email: string,
): Promise<ITokenPair> => {
  const tokenId = generateTokenId();
  const accessToken = generateAccessToken(userId, email);
  const refreshToken = generateRefreshToken(userId, tokenId);

  const tokenHash = hashToken(refreshToken);

  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_DURATION_MS);

  const newData: IRefreshTokenPayload = {
    tokenHash: tokenHash,
    expiresAt: expiresAt,
  };

  await refreshTokenRepository.insertRefreshToken(userId, newData);

  return {
    accessToken,
    refreshToken,
  };
};

export const refreshToken = async (
  oldToken: string,
): Promise<IResponseSucess<ITokenPair>> => {
  try {
    if (!oldToken) {
      throw appError("Refresh token is required", 401);
    }

    const payload = verifyRefreshToken(oldToken);

    if (!payload) {
      throw appError("Refresh token is invalid or expired", 401);
    }

    const tokenHash = hashToken(oldToken);

    const storedToken = await refreshTokenRepository.findRefreshToken(oldToken);

    if (!storedToken) {
      throw appError("Refresh token not found or already used", 401);
    }

    const user = await authRepository.findUserById(payload.id);

    if (!user) {
      await refreshTokenRepository.deleteRefreshToken(tokenHash);
      throw appError("User not found", 404);
    }

    if (!user.isActive) {
      await refreshTokenRepository.deleteRefreshToken(tokenHash);
      throw appError("Please activate your account via email", 403);
    }

    await refreshTokenRepository.deleteRefreshToken(tokenHash);

    const result = await createToken(user.id, user.email);

    const token = {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    };

    return responseSuccess("Refresh token successfully", token);
  } catch (error) {
    throw error;
  }
};
