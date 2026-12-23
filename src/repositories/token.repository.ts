import Token, { IToken } from "../models/token.model";
import { ITokenPayload } from "../interfaces/token.interface";
import { Types, FilterQuery } from "mongoose";
import BaseRepository from "./base.repository";

class TokenRepository extends BaseRepository<IToken> {
  constructor() {
    super(Token);
  }

  async insertToken(userId: string, payload: ITokenPayload): Promise<void> {
    const newData: Partial<IToken> = {
      user_id: new Types.ObjectId(userId),
      token_hash: payload.tokenHash,
      expires_at: payload.expiresAt,
    };

    await this.create(newData);
  }

  async findToken(tokenHash: string): Promise<IToken | null> {
    const filter: FilterQuery<IToken> = {
      token_hash: tokenHash,
      expires_at: {
        $gt: new Date(),
      },
    };
    return this.findOne(filter);
  }

  async deleteToken(tokenHash: string): Promise<void> {
    const filter: FilterQuery<IToken> = {
      token_hash: tokenHash,
    };

    await this.deleteOne(filter);
  }
}

export default new TokenRepository();
