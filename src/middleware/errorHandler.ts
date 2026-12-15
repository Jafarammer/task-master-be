import { logger } from "../app/logging";
import type { ErrorRequestHandler } from "express";

const errorHanlder: ErrorRequestHandler = (error, req, res, next) => {
  logger.error(`[ERROR] ${error.stack || error.message}`);

  const statusCode = error.statusCode || 500;

  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? "Internal server error" : error.message,
  });
};

export default errorHanlder;
