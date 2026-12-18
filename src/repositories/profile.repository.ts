import User, { IUser } from "../models/user.model";
import {
  IProfileRepositoryResult,
  IUpdateProfileResult,
} from "../interfaces/profile.interface";
import databaseLogger from "../middleware/databaseLogger";

export const findUserProfileById = async (
  id: string,
): Promise<IProfileRepositoryResult | null> => {
  return await databaseLogger(
    () =>
      User.findById(id)
        .select("full_name email profile_picture profile_picture_id -_id")
        .lean<IProfileRepositoryResult>()
        .exec(),
    "Find user profile by id",
  );
};

export const findUserProfileForUpdate = async (
  id: string,
): Promise<IProfileRepositoryResult | null> => {
  const user = await databaseLogger(
    () =>
      User.findById(id)
        .select(
          "_id full_name email profile_picture pending_mail activationCode is_active refreshToken",
        )
        .lean()
        .exec(),
    "User update profile",
  );

  if (!user) {
    return null;
  }

  return {
    id: user._id.toString(),
    full_name: user.full_name,
    email: user.email,
    profile_picture: user.profile_picture ?? null,
  };
};

export const findUserByEmailExceptId = async (
  email: string,
  userId: string,
): Promise<boolean> => {
  const user = await databaseLogger(
    () =>
      User.exists({
        email,
        _id: {
          $ne: userId,
        },
      }),
    "Find user by email and id",
  );

  return Boolean(user);
};

export const updateUserProfileById = async (
  id: string,
  payload: IUpdateProfileResult,
): Promise<IProfileRepositoryResult | null> => {
  const updatedUser = await databaseLogger(
    () =>
      User.findByIdAndUpdate(
        id,
        {
          $set: payload,
        },
        {
          new: true,
          runValidators: true,
        },
      )
        .select("_id full_name email profile_picture profile_picture_id")
        .lean()
        .exec(),
    "Update user profile by id",
  );

  if (!updatedUser) {
    return null;
  }

  return {
    id: updatedUser._id.toString(),
    full_name: updatedUser.full_name,
    email: updatedUser.email,
    profile_picture: updatedUser.profile_picture ?? null,
    profile_picture_id: updatedUser.profile_picture_id ?? null,
  };
};

export const updateProfilePictureById = async (
  id: string,
  profilePicture: string,
  profilePictureId: string,
): Promise<IUser | null> => {
  return await databaseLogger(
    () =>
      User.findByIdAndUpdate(
        id,
        {
          $set: {
            profile_picture: profilePicture,
            profile_picture_id: profilePictureId,
          },
        },
        {
          new: true,
          runValidators: true,
        },
      ),
    "User update photo profile by id",
  );
};
