import crypto from "crypto";
import sendReverifyEmail from "../mail/sendReverifyEmail";
import { updateProfilePictureHelper } from "../helpers/profile.helper";
import {
  IResultProfile,
  IUpdateProfileData,
  IPayloadUserProfile,
} from "../interfaces/profile.interface";
import { VERIFICATION_HOST } from "../utils/env";
import validationId from "../helpers/validationId.helper";
import { normalizeEmail } from "../helpers/auth.helper";
import appError from "../utils/appError";
import { responseSuccess, IResponseSucess } from "../utils/appSuccess";
import uploadToCloudinary from "../utils/uploadToCloudinary";
import deleteFromCloudinary from "../utils/deleteFromCloudinary";
import { logger } from "../app/logging";
import profileRepository from "../repositories/profile.repository";

export const getProfile = async (
  id: string,
): Promise<IResponseSucess<IResultProfile>> => {
  try {
    const validatedId = validationId(id);
    if (!validatedId.valid) {
      throw appError(validatedId.message, 400);
    }

    const userProfile = await profileRepository.findUserProfile(
      validatedId.value,
    );

    if (!userProfile) {
      throw appError("User not found", 404);
    }

    return responseSuccess("Fetch profile successfully", userProfile);
  } catch (error) {
    throw error;
  }
};

export const updateProfile = async (
  id: string,
  body: IPayloadUserProfile,
): Promise<IResponseSucess<IResultProfile>> => {
  const validatedId = validationId(id);

  if (!validatedId.valid) {
    throw appError(validatedId.message, 400);
  }

  const user = await profileRepository.findUserProfile(validatedId.value);

  if (!user) {
    throw appError("User not found", 404);
  }

  const updateData: IUpdateProfileData = {};

  if (body.fullName !== undefined) {
    updateData.fullName = body.fullName.trim();
  }

  const email =
    body.email !== undefined ? normalizeEmail(body.email) : undefined;

  const isEmailChanged = email !== undefined && email !== user.email;

  if (isEmailChanged && email) {
    const existingEmail = await profileRepository.isEmailExists(email, user.id);

    if (existingEmail) {
      throw appError("Email already registered", 400);
    }

    const emailChangeCode = crypto.randomBytes(32).toString("hex");

    const verificationLink = `${VERIFICATION_HOST}/api/auth/reactivate?code=${emailChangeCode}`;

    updateData.pendingMail = email;
    updateData.activationCode = emailChangeCode;
    updateData.isActive = false;
    updateData.refreshToken = null;

    await sendReverifyEmail({
      fullName: updateData.fullName ?? user.fullName,
      currentEmail: user.email,
      newEmail: email,
      verificationLink,
    });
  }

  const resultUpdate = await profileRepository.updateProfile(
    user.id,
    updateData,
  );

  if (!resultUpdate) {
    throw appError("User not found", 404);
  }

  const payload = {
    id: isEmailChanged ? "" : resultUpdate.id,
    fullName: isEmailChanged ? "" : resultUpdate.fullName,
    email: isEmailChanged ? "" : resultUpdate.email,
    profilePicture: isEmailChanged ? "" : (resultUpdate.profilePicture ?? null),
    profilePictureId: isEmailChanged
      ? ""
      : (resultUpdate.profilePictureId ?? null),
    requireRelogin: isEmailChanged,
  };

  return responseSuccess(
    isEmailChanged
      ? "Verification email sent to your new email address"
      : "Update profile successfully",
    payload,
  );
};

export const updateProfilePicture = async (
  id: string,
  file?: Express.Multer.File,
): Promise<IResponseSucess<IResultProfile>> => {
  try {
    const validatedId = validationId(id);
    if (!validatedId.valid) {
      throw appError(validatedId.message, 400);
    }

    if (!file) {
      throw appError("Profile picture is required", 400);
    }

    const user = await profileRepository.findUserProfile(validatedId.value);
    if (!user) {
      throw appError("User not found", 404);
    }

    const oldPublicId = user.profilePictureId;

    const uploadResult = await uploadToCloudinary(file);

    const updatedUser = await updateProfilePictureHelper(user.id, uploadResult);

    if (oldPublicId) {
      await deleteFromCloudinary(oldPublicId).catch((deleteError) => {
        logger.error("OLD PROFILE PICTURE DELETE ERROR:", deleteError);
      });
    }

    const payload = {
      id: updatedUser.id,
      fullName: updatedUser.fullName,
      email: updatedUser.email,
      profilePicture: updatedUser.profilePicture ?? null,
      profilePictureId: updatedUser.profilePictureId ?? null,
    };

    return responseSuccess("Profile picture updated successfully", payload);
  } catch (error) {
    throw error;
  }
};
