import User, { IUser } from "../models/user.model";
import { IRepositoryPayload } from "../interfaces/auth.interface";
import databaseLogger from "../middleware/databaseLogger";

export const findUserById = async (id: string): Promise<IUser | null> => {
  return await databaseLogger(
    () => User.findOne({ _id: id }),
    "Find user by ID",
  );
};

export const findUserByEmail = async (email: string): Promise<IUser | null> => {
  return await databaseLogger(
    () => User.findOne({ email }),
    "Find user by email",
  );
};

export const findUserByActivation = async (
  activationCode: string,
): Promise<IUser | null> => {
  return await databaseLogger(
    () => User.findOne({ activationCode }),
    "User activation",
  );
};

export const findUserByToken = async (token: string): Promise<IUser | null> => {
  return await databaseLogger(
    () => User.findOne({ reset_password_token: token }),
    "Find user by token",
  );
};

export const clearResetPasswordToken = async (
  userId: string,
): Promise<void> => {
  await databaseLogger(
    () =>
      User.findByIdAndUpdate(userId, {
        $set: {
          reset_password_token: null,
          reset_password_expired: null,
        },
      }),
    "Clear reset token",
  );
};

export const updateUserActivation = async (userId: string): Promise<void> => {
  await databaseLogger(
    () =>
      User.findByIdAndUpdate(userId, {
        $set: {
          is_active: true,
          activationCode: null,
        },
      }),
    "User update activation",
  );
};

export const updateUserReactivation = async (
  userId: string,
  pendingMail: string,
): Promise<void> => {
  await databaseLogger(
    () =>
      User.findByIdAndUpdate(userId, {
        is_active: true,
        email: pendingMail,
        pending_mail: null,
        activationCode: null,
      }),
    "User update reactivation",
  );
};

export const createUser = async (
  payload: IRepositoryPayload,
): Promise<IUser> => {
  return await databaseLogger(
    () =>
      User.create({
        full_name: payload.full_name,
        email: payload.email,
        password: payload.password,
        activationCode: payload.activationCode,
        is_active: payload.is_active,
      }),
    "Create new user",
  );
};

export const updateUserPassword = async (
  id: string,
  hashedPassword: string,
): Promise<void> => {
  await databaseLogger(
    () =>
      User.findByIdAndUpdate(id, {
        $set: {
          password: hashedPassword,
          refreshToken: null,
        },
      }),
    "User update password",
  );
};

export const updateForgotPassword = async (
  userId: string,
  token: string,
): Promise<void> => {
  await databaseLogger(
    () =>
      User.findByIdAndUpdate(userId, {
        $set: {
          reset_password_token: token,
          reset_password_expired: new Date(Date.now() + 1000 * 60 * 5),
        },
      }),
    "User forgot password",
  );
};

export const updateResetPassword = async (
  id: string,
  hashedPassword: string,
): Promise<void> => {
  await databaseLogger(
    () =>
      User.findByIdAndUpdate(id, {
        $set: {
          password: hashedPassword,
          reset_password_token: null,
          reset_password_expired: null,
          refreshToken: null,
        },
      }),
    "User update reset password",
  );
};
