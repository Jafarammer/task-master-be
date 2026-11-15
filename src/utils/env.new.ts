import dotenv from "dotenv";

dotenv.config();

export class ENV {
  public static readonly PORT = process.env.PORT;
  public static readonly MONGO_URI = process.env.MONGO_URI;
  public static readonly JWT_SECRET = process.env.JWT_SECRET;
  public static readonly JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
  public static readonly JWT_ACCESS_EXPIRES_IN =
    process.env.JWT_ACCESS_EXPIRES_IN;
  public static readonly JWT_REFRESH_EXPIRES_IN =
    process.env.JWT_REFRESH_EXPIRES_IN;
}
