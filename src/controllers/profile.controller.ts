import { Response, NextFunction } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import * as profileService from "../services/profile.service";
import { updateProfileValidation } from "../validations/profile.validate";

export const handleGetProfile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req?.user?.id;
    const result = await profileService.getProfile(id as string);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const handleUpdateProfile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req?.user?.id;
    const body = req.body;

    const result = await profileService.updateProfile(id as string, body);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const handleUpdateProfilePicture = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req?.user?.id;
    const file = req.file;
    const result = await profileService.updateProfilePicture(
      id as string,
      file,
    );
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
