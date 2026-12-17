import type { UploadApiResponse } from "cloudinary";
import { updateProfilePictureById } from "../repositories/profile.repository";
import appError from "../utils/appError";
import { logger } from "../app/logging";
import deleteFromCloudinary from "../utils/deleteFromCloudinary";

export const updateProfilePictureHelper = async (
  userId: string,
  result: UploadApiResponse,
) => {
  try {
    const updatedUser = await updateProfilePictureById(
      userId,
      result.secure_url,
      result.public_id,
    );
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
