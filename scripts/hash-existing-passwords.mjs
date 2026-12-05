import { randomBytes, scryptSync } from "node:crypto";
import mongoose from "mongoose";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

const uri = process.env.DATABASE_CONNECTION_STRING;
if (!uri) {
  throw new Error("Set DATABASE_CONNECTION_STRING in the project-root .env.local before running this migration.");
}

const KEY_LENGTH = 64;
const SCRYPT_OPTIONS = { N: 16_384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEY_LENGTH, SCRYPT_OPTIONS);
  return `scrypt$${SCRYPT_OPTIONS.N}$${SCRYPT_OPTIONS.r}$${SCRYPT_OPTIONS.p}$${salt.toString("hex")}$${hash.toString("hex")}`;
}

async function migrateCollection(collectionName) {
  const collection = mongoose.connection.db.collection(collectionName);
  let migrated = 0;
  const cursor = collection.find({ password: { $type: "string" } });

  for await (const document of cursor) {
    if (document.password.startsWith("scrypt$")) continue;
    const result = await collection.updateOne(
      { _id: document._id, password: document.password },
      { $set: { password: hashPassword(document.password) } }
    );
    migrated += result.modifiedCount;
  }

  return migrated;
}

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  const users = await migrateCollection("users");
  const establishments = await migrateCollection("establishments");
  console.log(`Password migration finished. User accounts updated: ${users}; establishment accounts updated: ${establishments}.`);
} finally {
  await mongoose.disconnect().catch(() => {});
}
