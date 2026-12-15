import type { RequestHandler } from "express";
import { logger } from "../app/logging";

const requestHandler: RequestHandler = (req, res, next) => {
  const startTime = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - startTime;

    const message: string[] = [
      `${req.method} ${req.originalUrl}`,
      `STATUS: ${res.statusCode}`,
      `DURATION: ${duration}ms`,
    ];

    if (res.statusCode >= 500) {
      logger.error(`[REQUEST] ${message}`);
    } else if (res.statusCode >= 400) {
      logger.warn(`[REQUEST] ${message}`);
    } else {
      logger.http(`[REQUEST] ${message}`);
    }

    next();
  });
};

export default requestHandler;
