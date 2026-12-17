import crypto from "crypto";
import { IServiceResponse } from "../interfaces/common.interface";
import sendReverifyEmail from "../mail/sendReverifyEmail";
import { updateProfilePictureHelper } from "../helpers/profile.helper";
import {
  IUpdateProfilePayload,
  IResultDataProfile,
  IUpdateProfileResult,
} from "../interfaces/profile.interface";
import {
  findUserProfileById,
  findUserProfileForUpdate,
  findUserByEmailExceptId,
  updateUserProfileById,
  updateProfilePictureById,
} from "../repositories/profile.repository";
import { findUserById } from "../repositories/auth.repository";
import { uploadImageToCloudinary } from "../utils/uploadImage";
import { VERIFICATION_HOST } from "../utils/env";
import { successResponse, errorResponse } from "../helpers/response.helper";
import validationId from "../helpers/validationId.helper";
import { normalizeEmail } from "../helpers/auth.helper";
import appError from "../utils/appError";
import { responseSuccess, IResponseSucess } from "../utils/appSuccess";
import uploadToCloudinary from "../utils/uploadToCloudinary";
import deleteFromCloudinary from "../utils/deleteFromCloudinary";
import { logger } from "../app/logging";

export const getProfile = async (
  id: string,
): Promise<IResponseSucess<IResultDataProfile>> => {
  try {
    const validatedId = validationId(id);
    if (!validatedId.valid) {
      throw appError(validatedId.message, 400);
    }

    const userProfile = await findUserProfileById(validatedId.value);

    if (!userProfile) {
      throw appError("User not found", 404);
    }

    const payload = {
      fullName: userProfile.full_name,
      email: userProfile.email,
      profilePicture: userProfile.profile_picture ?? null,
      profilePictureId: userProfile.profile_picture_id ?? null,
    };

    return responseSuccess("Fetch profile successfully", payload);
  } catch (error) {
    throw error;
  }
};

export const updateProfile = async (
  id: string,
  body: IUpdateProfilePayload,
): Promise<IResponseSucess<IResultDataProfile>> => {
  try {
    const validatedId = validationId(id);
    if (!validatedId.valid) {
      throw appError(validatedId.message, 400);
    }

    const user = await findUserProfileForUpdate(validatedId.value);

    if (!user) {
      throw appError("User not found", 404);
    }

    const fullName = body.fullName.trim();
    const email = normalizeEmail(body.email);

    const existingEmail = await findUserByEmailExceptId(email, user.id);

    if (existingEmail) {
      throw appError("Email already registered", 400);
    }

    const isEmailChanged = email !== user.email;

    const updateData: IUpdateProfileResult = {
      full_name: fullName,
    };

    if (isEmailChanged) {
      const emailChangeCode = crypto.randomBytes(32).toString("hex");
      const verificationLink = `${VERIFICATION_HOST}/api/auth/reactivate?code=${emailChangeCode}`;

      updateData.pending_mail = email;
      updateData.activationCode = emailChangeCode;
      updateData.is_active = false;
      updateData.refreshToken = null;

      await sendReverifyEmail({
        fullName: fullName,
        currentEmail: user.email,
        newEmail: email,
        verificationLink: verificationLink,
      });
    }

    const updatedUser = await updateUserProfileById(user.id, updateData);

    if (!updatedUser) {
      throw appError("User not found", 404);
    }

    const payload = {
      fullName: updatedUser.full_name,
      email: updatedUser.email,
      profilePicture: updatedUser.profile_picture ?? null,
      profilePictureId: updatedUser.profile_picture_id ?? null,
      requireRelogin: isEmailChanged,
    };

    return responseSuccess(
      isEmailChanged
        ? "Verification email sent to your new email address"
        : "Update profile successfully",
      payload,
    );
  } catch (error) {
    throw error;
  }
};

export const updateProfilePicture = async (
  id: string,
  file?: Express.Multer.File,
): Promise<IResponseSucess<IResultDataProfile>> => {
  try {
    const validatedId = validationId(id);
    if (!validatedId.valid) {
      throw appError(validatedId.message, 400);
    }

    if (!file) {
      throw appError("Profile picture is required", 400);
    }

    const user = await findUserById(validatedId.value);
    if (!user) {
      throw appError("User not found", 404);
    }

    const oldPublicId = user.profile_picture_id;

    const uploadResult = await uploadToCloudinary(file);

    const updatedUser = await updateProfilePictureHelper(user.id, uploadResult);

    if (oldPublicId) {
      await deleteFromCloudinary(oldPublicId).catch((deleteError) => {
        logger.error("OLD PROFILE PICTURE DELETE ERROR:", deleteError);
      });
    }

    const payload = {
      fullName: updatedUser.full_name,
      email: updatedUser.email,
      profilePicture: updatedUser.profile_picture ?? null,
      profilePictureId: updatedUser.profile_picture_id ?? null,
    };

    return responseSuccess("Profile picture updated successfully", payload);
  } catch (error) {
    throw error;
  }
};
