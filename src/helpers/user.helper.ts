import bcrypt from "bcrypt";
import jwt, { SignOptions } from "jsonwebtoken";
import { ENV } from "../utils/env.new";

class UserHelper {
  public normalizeEmail(email: string): string {
    return email.trim().toLocaleLowerCase();
  }

  public async comparePassword(
    plainPassword: string,
    hashedPassword: string,
  ): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  public generateAccessToken(userId: string): string {
    return jwt.sign({ sub: userId, type: "access" }, ENV.JWT_SECRET!, {
      expiresIn: ENV.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"],
    });
  }

  public generateRefreshToken(userId: string): string {
    return jwt.sign({ sub: userId, type: "refresh" }, ENV.JWT_REFRESH_SECRET!, {
      expiresIn: ENV.JWT_REFRESH_EXPIRES_IN as SignOptions["expiresIn"],
    });
  }

  public verifyRefreshToken(token: string): jwt.JwtPayload {
    const payload = jwt.verify(token, ENV.JWT_REFRESH_SECRET!);

    if (
      typeof payload === "string" ||
      payload.type !== "refresh" ||
      typeof payload.sub !== "string"
    ) {
      throw new Error("Invalid refresh token");
    }

    return payload;
  }
}

export default new UserHelper();
