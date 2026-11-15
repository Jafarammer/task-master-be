import { z, ZodType } from "zod";

export class Validation {
  public static validate<T extends ZodType>(
    schema: T,
    data: unknown,
  ): z.output<T> {
    return schema.parse(data);
  }
}
