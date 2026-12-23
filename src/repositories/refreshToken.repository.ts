import RefreshToken, { IRefreshToken } from "../models/refresh-token.model";
import { Types, FilterQuery } from "mongoose";
import { IRefreshTokenPayload } from "../interfaces/refreshToken.interface";
import BaseRepository from "./base.repository";

class RefreshTokenRepository extends BaseRepository<IRefreshToken> {
  constructor() {
    super(RefreshToken);
  }

  async insertRefreshToken(
    userId: string,
    payload: IRefreshTokenPayload,
  ): Promise<void> {
    const newData: Partial<IRefreshToken> = {
      userId: new Types.ObjectId(userId),
      tokenHash: payload.tokenHash,
      expiresAt: payload.expiresAt,
    };

    await this.create(newData);
  }

  async findRefreshToken(tokenHash: string): Promise<IRefreshToken | null> {
    const filter: FilterQuery<IRefreshToken> = {
      tokenHash: tokenHash,
      expiresAt: {
        $gt: new Date(),
      },
    };
    return this.findOne(filter);
  }

  async deleteRefreshToken(tokenHash: string): Promise<void> {
    const filter: FilterQuery<IRefreshToken> = {
      tokenHash: tokenHash,
    };

    await this.deleteOne(filter);
  }
}

export default new RefreshTokenRepository();
