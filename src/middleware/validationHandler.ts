import type { Request, Response, NextFunction } from "express";
import type { ZodType } from "zod";
import { logger } from "../app/logging";
import { NODE_ENV } from "../utils/env";

const validationHandler = (schema: ZodType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));

      logger.warn(
        `[VALIDATION] FAILED: ${req.method} ${req.originalUrl} | ${JSON.stringify(errors)}`,
      );

      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors,
      });
    }

    req.body = result.data;

    if (NODE_ENV === "development") {
      logger.debug(`[VALIDATION] SUCCESS: ${req.method} ${req.originalUrl}`);
    }

    next();
  };
};

export default validationHandler;
