import type { ResourceType } from "cloudinary";
import cloudinary from "../app/cloudinary";
import appError from "./appError";

const deleteFromCloudinary = (
  publicId: string,
  resourceType: ResourceType = "image",
) => {
  if (!publicId) {
    throw appError("Files not found", 404);
  }

  return cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
  });
};

export default deleteFromCloudinary;
