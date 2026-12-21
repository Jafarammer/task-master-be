import type { UploadApiResponse } from "cloudinary";
import appError from "../utils/appError";
import { logger } from "../app/logging";
import deleteFromCloudinary from "../utils/deleteFromCloudinary";
import profileRepository from "../repositories/profile.repository";

export const updateProfilePictureHelper = async (
  userId: string,
  result: UploadApiResponse,
) => {
  const dataUpdate = {
    profile_picture: result.secure_url,
    profile_picture_id: result.public_id,
  };

  try {
    const updatedUser = await profileRepository.updateUser(userId, dataUpdate);
    if (!updatedUser) {
      throw appError("Failed to update profile picture", 500);
    }

    return updatedUser;
  } catch (error) {
    await deleteFromCloudinary(result.public_id).catch((cleanupError) => {
      logger.error("CLOUDINARY CLEANUP ERROR:", cleanupError);
    });

    throw error;
  }
};
