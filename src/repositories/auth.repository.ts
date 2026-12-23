import User, { IUser } from "../models/user.model";
import { UpdateQuery, QueryOptions } from "mongoose";
import {
  IUserAuth,
  IUpdateUserAuth,
  IUserEmailResult,
  IUserTokenResult,
  IUserActivationResult,
  IPayloadUser,
} from "../interfaces/auth.interface";
import databaseLogger from "../middleware/databaseLogger";
import BaseRepository from "./base.repository";

class AuthRespository extends BaseRepository<IUser> {
  constructor() {
    super(User);
  }

  async findUserById(userId: string): Promise<IUserAuth | null> {
    const select = "_id full_name email password is_active";
    const result = await this.findById(userId, select);

    if (!result) {
      return null;
    }
    return {
      id: result._id.toString(),
      fullName: result.full_name,
      email: result.email,
      password: result.password,
      isActive: result.is_active,
    };
  }

  async findUserByEmail(email: string): Promise<IUserEmailResult | null> {
    const select = "_id full_name email is_active password";
    const result = await this.findOne({ email: email }, select);

    if (!result) {
      return null;
    }
    return {
      id: result._id.toString(),
      fullName: result.full_name,
      email: result.email,
      isActive: result.is_active,
      password: result.password,
    };
  }

  async findUserByToken(token: string): Promise<IUserTokenResult | null> {
    const select = "_id password reset_password_expired";

    const result = await this.findOne({ reset_password_token: token }, select);

    if (!result) {
      return null;
    }

    return {
      id: result._id.toString(),
      password: result.password,
      resetPasswordExpired: result.reset_password_expired ?? null,
    };
  }

  async findUserByActivation(
    code: string,
  ): Promise<IUserActivationResult | null> {
    const select = "_id pending_mail";

    const result = await this.findOne({ activationCode: code }, select);

    if (!result) {
      return null;
    }

    return {
      id: result._id.toString(),
      pendingMail: result.pending_mail ?? null,
    };
  }

  async insertUser(payload: IPayloadUser): Promise<void> {
    const newData: Partial<IUser> = {
      full_name: payload.fullName,
      email: payload.email,
      password: payload.password,
      is_active: payload.isActive,
    };

    await this.create(newData);
  }

  async updateSecurity(
    userId: string,
    payload: IUpdateUserAuth,
  ): Promise<void> {
    const updateData: Partial<IUser> = {};

    if (payload.password !== undefined) {
      updateData.password = payload.password;
      updateData.refresh_token = null;
      updateData.reset_password_token = null;
      updateData.reset_password_expired = null;
    }

    if (payload.resetPasswordToken !== undefined) {
      updateData.reset_password_token = payload.resetPasswordToken;
    }

    if (payload.resetPasswordExpired !== undefined) {
      updateData.reset_password_expired = payload.resetPasswordExpired;
    }

    if (payload.isActive !== undefined) {
      updateData.is_active = payload.isActive;
      updateData.activation_code = null;
    }

    if (payload.pendingMail !== undefined) {
      updateData.email = payload.pendingMail;
      updateData.pending_mail = null;
    }

    const update: UpdateQuery<IUser> = {
      $set: updateData,
    };

    const options: QueryOptions = {
      runValidators: true,
    };

    await databaseLogger(
      () => this.model.findByIdAndUpdate(userId, update, options).exec(),
      `${this.model.modelName}.update user security`,
    );
  }
}

export default new AuthRespository();
