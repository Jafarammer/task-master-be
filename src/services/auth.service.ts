import crypto from "crypto";
import {
  ILoginPayload,
  IRegisterPayload,
  IChangePasswordPayload,
  IForgotPasswordPayload,
  IResetPasswordPayload,
  ITokenPair,
  IUpdateUserAuth,
  IPayloadUser,
} from "../interfaces/auth.interface";
import sendRegistrationEmail from "../mail/sendRegistrationEmail";
import sendForgotPasswordEmail from "../mail/sendForgotPasswordEmail";
import { CLIENT_HOST, VERIFICATION_HOST } from "../utils/env";
import {
  generateAccessToken,
  generateTokenId,
  hashToken,
  verifyRefreshToken,
  generateRefreshToken,
} from "../utils/token";
import validationId from "../helpers/validationId.helper";
import {
  comparePassword,
  hashPassword,
  normalizeEmail,
} from "../helpers/auth.helper";
import appError from "../utils/appError";
import { responseSuccess, IResponseSucess } from "../utils/appSuccess";
import authRepository from "../repositories/auth.repository";
import refreshTokenRepository from "../repositories/refreshToken.repository";
import { IRefreshTokenPayload } from "../interfaces/refreshToken.interface";

const REFRESH_TOKEN_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export const createTokenPairService = async (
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

export const refreshAccessTokenService = async (
  oldRefreshToken: string,
): Promise<IResponseSucess<ITokenPair>> => {
  try {
    if (!oldRefreshToken) {
      throw appError("Refresh token is required", 401);
    }

    const payload = verifyRefreshToken(oldRefreshToken);

    if (!payload) {
      throw appError("Refresh token is invalid or expired", 401);
    }

    const tokenHash = hashToken(oldRefreshToken);
    const storedToken =
      await refreshTokenRepository.findRefreshToken(tokenHash);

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

    const { accessToken, refreshToken } = await createTokenPairService(
      user.id,
      user.email,
    );

    const token = {
      accessToken,
      refreshToken,
    };

    return responseSuccess("Refresh token successfully", token);
  } catch (error) {
    throw error;
  }
};

export const loginUser = async (
  payload: ILoginPayload,
): Promise<IResponseSucess<{ accessToken: string; refreshToken: string }>> => {
  try {
    const email = normalizeEmail(payload.email);

    const user = await authRepository.findUserByEmail(email);

    if (!user) {
      throw appError("Email or password is invalid", 400);
    }
    if (!user.isActive) {
      throw appError("Please activate your account via email", 403);
    }

    const match = await comparePassword(payload.password, user.password);

    if (!match) {
      throw appError("Email or password is invalid", 400);
    }

    const { accessToken, refreshToken } = await createTokenPairService(
      user.id,
      user.email,
    );

    const token = {
      accessToken,
      refreshToken,
    };

    return responseSuccess(`Welcome ${user.fullName}`, token);
  } catch (error) {
    throw error;
  }
};

export const registerUser = async (
  data: IRegisterPayload,
): Promise<IResponseSucess> => {
  try {
    const email = normalizeEmail(data.email);

    const existing = await authRepository.findUserByEmail(email);

    if (existing) {
      throw appError("Email already registered", 409);
    }

    const hashedPassword = await hashPassword(data.password);

    const activationCode = crypto.randomBytes(32).toString("hex");

    const activationLink = `${VERIFICATION_HOST}/api/auth/activate?code=${activationCode}`;

    await sendRegistrationEmail({
      fullName: data.fullName,
      email: email,
      activationLink: activationLink,
    });

    const payload: IPayloadUser = {
      fullName: data.fullName,
      email: data.email,
      password: hashedPassword,
      activationCode: activationCode,
      isActive: true,
    };

    await authRepository.insertUser(payload);

    return responseSuccess(
      "Registered successfully. Check your email to activate account.",
    );
  } catch (error) {
    throw error;
  }
};

export const activateUser = async (code: string): Promise<IResponseSucess> => {
  const user = await authRepository.findUserByActivation(code);

  if (!user) {
    throw appError("Invalid activation code", 400);
  }

  const updateData: IUpdateUserAuth = {
    isActive: true,
  };
  await authRepository.updateSecurity(user.id, updateData);

  return responseSuccess("Account activated successfully");
};

export const reActivateUser = async (
  code: string,
): Promise<IResponseSucess> => {
  const user = await authRepository.findUserByActivation(code);

  if (!user) {
    throw appError("Invalid activation code", 400);
  }

  const pendingEmail = user.pendingMail;

  if (!pendingEmail) {
    throw appError("No email change request found", 400);
  }

  const updateData: IUpdateUserAuth = {
    isActive: true,
    pendingMail: pendingEmail,
  };

  await authRepository.updateSecurity(user.id, updateData);

  return responseSuccess("Account activated successfully");
};

export const changePassword = async (
  id: string,
  payload: IChangePasswordPayload,
): Promise<IResponseSucess<{ requireRelogin: boolean }>> => {
  try {
    const validatedId = validationId(id);
    if (!validatedId.valid) {
      throw appError(validatedId.message, 400);
    }

    const user = await authRepository.findUserById(validatedId.value);
    if (!user) {
      throw appError("User not found", 404);
    }

    const isMatch = await comparePassword(
      payload.currentPassword,
      user.password,
    );
    if (!isMatch) {
      throw appError("Current password is incorrect", 400);
    }

    const isSamePassword = await comparePassword(
      payload.newPassword,
      user.password,
    );
    if (isSamePassword) {
      throw appError(
        "New password cannot be the same as current password",
        400,
      );
    }

    const hashedPassword = await hashPassword(payload.newPassword);
    const updateData: IUpdateUserAuth = {
      password: hashedPassword,
    };
    await authRepository.updateSecurity(validatedId.value, updateData);

    return responseSuccess("Password changed successfully", {
      requireRelogin: true,
    });
  } catch (error) {
    throw error;
  }
};

export const forgotPassword = async (
  payload: IForgotPasswordPayload,
): Promise<IResponseSucess> => {
  try {
    const email = normalizeEmail(payload.email);

    const user = await authRepository.findUserByEmail(email);
    if (!user) {
      throw appError("User not found", 404);
    }

    const resetToken = crypto.randomBytes(32).toString("hex");

    const updateData: IUpdateUserAuth = {
      resetPasswordToken: resetToken,
      resetPasswordExpired: new Date(Date.now() + 1000 * 60 * 5),
    };

    await authRepository.updateSecurity(user.id, updateData);

    const resetLink = `${CLIENT_HOST}/reset-password?token=${resetToken}`;

    await sendForgotPasswordEmail({
      fullName: user.fullName,
      email: user.email,
      resetLink: resetLink,
    });

    return responseSuccess("Reset password email sent");
  } catch (error) {
    throw error;
  }
};

export const resetPassword = async (
  payload: IResetPasswordPayload,
): Promise<IResponseSucess> => {
  try {
    const newPassword = payload.newPassword.trim();

    const user = await authRepository.findUserByToken(payload.token.trim());

    if (!user) {
      throw appError("Invalid reset password", 400);
    }

    if (!user.resetPasswordExpired || user.resetPasswordExpired < new Date()) {
      const clearData: IUpdateUserAuth = {
        resetPasswordToken: null,
        resetPasswordExpired: null,
      };
      await authRepository.updateSecurity(user.id, clearData);
      throw appError("Reset password expired", 400);
    }

    const isSamePassword = await comparePassword(newPassword, user.password);
    if (isSamePassword) {
      throw appError(
        "New password cannot be the same as current password",
        400,
      );
    }
    const hashedPassword = await hashPassword(newPassword);

    const updateData: IUpdateUserAuth = {
      password: hashedPassword,
    };

    await authRepository.updateSecurity(user.id, updateData);

    return responseSuccess("Password reset successfully");
  } catch (error) {
    throw error;
  }
};

export const logOutUser = async (
  refreshToken: string,
): Promise<IResponseSucess> => {
  try {
    if (!refreshToken) {
      throw appError("Refresh token is required", 401);
    }
    const hashedToken = hashToken(refreshToken);

    await refreshTokenRepository.deleteRefreshToken(hashedToken);

    return responseSuccess("Logout successfully");
  } catch (error) {
    throw error;
  }
};
