import mongoose from "mongoose";
import process from "node:process";
import { beforeAll, afterEach, afterAll } from "@jest/globals";

import { MongoMemoryServer } from "mongodb-memory-server-core";

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create({
    binary: {
      version: "7.0.24",
      arch: process.arch === "arm64" ? "arm64" : "x64",
    },
    instance: {
      launchTimeout: 60_000,
    },
  });

  await mongoose.connect(mongoServer.getUri());
}, 90_000);

afterEach(async () => {
  const collections = mongoose.connection.collections;

  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }

  if (mongoServer) {
    await mongoServer.stop();
  }
}, 30_000);
