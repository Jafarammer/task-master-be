import { NODE_ENV, SLOW_QUERY_THRESHOLD } from "../utils/env";
import { logger } from "../app/logging";

interface IDatabaseError extends Error {
  code?: string | number;
}

const databaseLogger = async <T>(
  queryFn: () => Promise<T>,
  label: string,
): Promise<T> => {
  const startTime = Date.now();

  try {
    const result = await queryFn();
    const duration = Date.now() - startTime;

    if (NODE_ENV === "development") {
      const rowCount =
        result && typeof result === "object" && "rowCount" in result
          ? result.rowCount
          : result
            ? 1
            : 0;

      logger.debug(
        `[DB] ${label} | Success | ${duration}ms | Rows: ${rowCount}`,
      );
    }

    if (duration >= SLOW_QUERY_THRESHOLD) {
      logger.warn(`[DB] Slow query | ${label} | ${duration}ms`);
    }

    return result;
  } catch (error: unknown) {
    const duration = Date.now() - startTime;

    const dbError =
      error instanceof Error ? (error as IDatabaseError) : undefined;

    logger.error(
      `[DB] ${label} | Failed | ${duration}ms | Code: ${dbError?.code ?? "UNKNOWN"} | Message: ${dbError?.message ?? String(error)}`,
    );

    throw error;
  }
};

export default databaseLogger;
