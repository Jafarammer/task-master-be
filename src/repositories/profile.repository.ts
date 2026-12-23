import { FilterQuery, UpdateQuery, QueryOptions, Types } from "mongoose";
import databaseLogger from "../middleware/databaseLogger";
import BaseRepository from "./base.repository";
import User, { IUser } from "../models/user.model";
import {
  IProfileRepositoryResult,
  IUpdateProfileResult,
} from "../interfaces/profile.interface";

class ProfileRepository extends BaseRepository<IUser> {
  constructor() {
    super(User);
  }

  async findUserProfile(id: string): Promise<IProfileRepositoryResult | null> {
    const select = "_id full_name email profile_picture profile_picture_id";

    const result = await this.findById(id, select);

    if (!result) {
      return null;
    }

    return {
      id: result._id.toString(),
      full_name: result.full_name,
      email: result.email,
      profile_picture: result.profile_picture ?? null,
      profile_picture_id: result.profile_picture_id ?? null,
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

  async updateUser(
    userId: string,
    payload: IUpdateProfileResult,
  ): Promise<IProfileRepositoryResult | null> {
    const update: UpdateQuery<IUser> = {
      $set: payload,
    };

    const options: QueryOptions = {
      new: true,
      runValidators: true,
    };

    const userUpdated = await databaseLogger(
      () =>
        this.model
          .findByIdAndUpdate(userId, update, options)
          .select("_id full_name email profile_picture profile_picture_id")
          .exec(),
      `${this.model.modelName}.update user profile`,
    );

    if (!userUpdated) {
      return null;
    }

    return {
      id: userUpdated._id.toString(),
      full_name: userUpdated.full_name,
      email: userUpdated.email,
      profile_picture: userUpdated.profile_picture ?? null,
      profile_picture_id: userUpdated.profile_picture_id ?? null,
    };
  }
}

export default new ProfileRepository();
