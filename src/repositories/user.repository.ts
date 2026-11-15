import User, { IUser } from "../models/user.model";
import { BaseRepository } from "./base.repository";

class UserRepository extends BaseRepository<IUser> {
  constructor() {
    super(User);
  }

  public async findUserEmail(email: string): Promise<IUser | null> {
    return this.model.findOne({ email }).exec();
  }

  public async findUserId(id: string): Promise<IUser | null> {
    return this.model.findById(id).exec();
  }

  public async updateRefreshToken(
    userId: string,
    refreshToken: string | null,
  ): Promise<void> {
    await this.model.updateOne(
      { _id: userId },
      {
        $set: {
          refreshToken,
        },
      },
    );
  }
}

export default new UserRepository();
