import { z } from "zod";

export const updateProfileValidation = z
  .object({
    fullName: z.string().trim().min(1, "Full name cannot be empty").optional(),

    email: z.string().trim().email("Email format not valid").optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided",
  );
