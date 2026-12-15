import web from "./app/web";
import { connectDB } from "./app/database";
import { verifySMTP } from "./mail/mail";
import { PORT } from "./utils/env";
import { logger } from "./app/logging";

async function start() {
  try {
    await connectDB();
    await verifySMTP();

    web.listen(PORT, "0.0.0.0", () => {
      logger.info(`Server running on http://0.0.0.0:${PORT}`);
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);

    logger.error(`Server startup failed: ${message}`);
    process.exit(1);
  }
}

start();
