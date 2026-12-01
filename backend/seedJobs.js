import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { seedJobHistory } from "./data/seedJobHistory.js";

dotenv.config({ path: fileURLToPath(new URL(".env", import.meta.url)), quiet: true });
try {
  if (!process.env.MONGODB_URI) throw new Error("Set MONGODB_URI in backend/.env before running the seed.");
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const result = await seedJobHistory({ dryRun: process.argv.includes("--dry-run") });
  console.log(JSON.stringify(result, null, 2));
  console.log("Uses existing demo accounts only. Existing jobs, applications and profile details are preserved.");
} catch (error) {
  console.error(error.name === "Error" ? error.message : `Job history seed failed (${error.name}). Check MongoDB connectivity and configuration.`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
