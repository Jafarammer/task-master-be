import { FilterQuery, UpdateQuery, QueryOptions, Types } from "mongoose";
import databaseLogger from "../middleware/databaseLogger";
import BaseRepository from "./base.repository";
import User, { IUser } from "../models/user.model";
import {
  IResultProfile,
  IUpdateProfileData,
} from "../interfaces/profile.interface";

class ProfileRepository extends BaseRepository<IUser> {
  constructor() {
    super(User);
  }

  async findUserProfile(id: string): Promise<IResultProfile | null> {
    const select = "_id full_name email profile_picture profile_picture_id";

    const result = await this.findById(id, select);

    if (!result) {
      return null;
    }

    return {
      id: result._id.toString(),
      fullName: result.full_name,
      email: result.email,
      profilePicture: result.profile_picture ?? null,
      profilePictureId: result.profile_picture_id ?? null,
    };
  }

  async isEmailExists(email: string, userId: string): Promise<boolean> {
    const filter: FilterQuery<IUser> = {
      email: email,
      _id: {
        $ne: userId,
      },
    };

    const user = await databaseLogger(
      () => this.model.exists(filter),
      `${this.model.modelName}.isEmailExists`,
    );

    return Boolean(user);
  }

  async updateProfile(
    userId: string,
    payload: IUpdateProfileData,
  ): Promise<IResultProfile | null> {
    const user = await this.findById(userId);

    if (!user) {
      return null;
    }

    const updateData: Partial<IUser> = {};

    if (payload.fullName !== undefined && payload.fullName !== user.full_name) {
      updateData.full_name = payload.fullName;
    }

    if (payload.pendingMail !== undefined) {
      updateData.pending_mail = payload.pendingMail;
    }

    if (payload.isActive !== undefined && payload.isActive !== user.is_active) {
      updateData.is_active = payload.isActive;
    }

    if (payload.activationCode !== undefined) {
      updateData.activation_code = payload.activationCode;
    }

    if (payload.refreshToken !== undefined) {
      updateData.refresh_token = payload.refreshToken;
    }

    if (
      payload.profilePicture !== undefined &&
      payload.profilePicture !== user.profile_picture
    ) {
      updateData.profile_picture = payload.profilePicture;
      updateData.profile_picture_id = payload.profilePictureId;
    }

    if (Object.keys(updateData).length === 0) {
      return {
        id: user._id.toString(),
        fullName: user.full_name,
        email: user.email,
        profilePicture: user.profile_picture,
        profilePictureId: user.profile_picture_id,
      };
    }

    const update: UpdateQuery<IUser> = {
      $set: updateData,
    };

    const options: QueryOptions = {
      runValidators: true,
    };

    const result = await databaseLogger(
      () => this.model.findByIdAndUpdate(userId, update, options).exec(),
      `${this.model.modelName}.update user profile`,
    );

    if (!result) {
      return null;
    }

    return {
      id: result._id.toString(),
      fullName: result.full_name,
      email: result.email,
      profilePicture: result.profile_picture,
      profilePictureId: result.profile_picture_id,
    };
  }
}

export default new ProfileRepository();
