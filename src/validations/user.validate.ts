import { z, ZodType } from "zod";

export class UserValidation {
  public static readonly LOGIN: ZodType = z.object({
    email: z
      .string({ error: "email is required" })
      .email("email format not valid"),
    password: z.string({ error: "password is required" }),
  });
}
