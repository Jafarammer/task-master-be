import winston from "winston";
import { NODE_ENV } from "../utils/env";

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

const devFormat = combine(
  colorize({ all: true }),
  timestamp({
    format: () =>
      new Date().toLocaleString("id-ID", {
        timeZone: "Asia/Jakarta",
      }),
  }),
  errors({ stack: true }),
  printf((info) => {
    const { level, message, timestamp, stack } = info;

    return `[${timestamp}] [${level.toUpperCase()}] ${stack || message}`;
  }),
);

const prodFormat = combine(timestamp(), errors({ stack: true }), json());

export const logger = winston.createLogger({
  level: NODE_ENV === "development" ? "debug" : "info",
  defaultMeta: {
    service: "task-master-api",
  },
  format: NODE_ENV === "development" ? devFormat : prodFormat,
  transports: [new winston.transports.Console()],
  // Log untuk error yang tidak tertangani
  exceptionHandlers: [new winston.transports.Console()],
  rejectionHandlers: [new winston.transports.Console()],
  exitOnError: false,
});
