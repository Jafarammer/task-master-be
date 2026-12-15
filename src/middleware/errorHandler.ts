import { logger } from "../app/logging";
import type { ErrorRequestHandler } from "express";
import { NODE_ENV } from "../utils/env";

const errorHanlder: ErrorRequestHandler = (error, req, res, next) => {
  const manageLog =
    NODE_ENV === "development" ? error.stack || error.message : error.message;
  logger.error(`[ERROR] ${manageLog}`);

  const statusCode = error.statusCode || 500;

  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? "Internal server error" : error.message,
  });
};

export default errorHanlder;
