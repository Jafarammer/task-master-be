import type { UploadApiResponse } from "cloudinary";
import cloudinary from "../app/cloudinary";

const uploadToCloudinary = async (
  file: Express.Multer.File,
): Promise<UploadApiResponse> => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "task-master",
        resource_type: "image",
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result) return reject(new Error("Cloudinary upload failed"));
        resolve(result);
      },
    );
    stream.end(file.buffer);
  });
};

export default uploadToCloudinary;
