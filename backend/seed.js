import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { seedDemo } from "./data/seedDemo.js";
import { demoPassword } from "./data/demo.js";

dotenv.config({ path: fileURLToPath(new URL(".env", import.meta.url)), quiet: true });

try {
  if (!process.env.MONGODB_URI) throw new Error("Set MONGODB_URI in backend/.env before running the seed.");
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const { created, totals } = await seedDemo();
  console.log(`Demo data ready in database "${mongoose.connection.name}".`);
  console.log(`Created ${created.users} users, ${created.jobs} jobs and ${created.applications} applications/offers.`);
  console.log(`Dataset: ${totals.users} users, ${totals.jobs} jobs and ${totals.applications} applications/offers. Existing records were preserved.`);
  console.log(`Startup: startup@example.com | Mentor: mentor@example.com | Password: ${demoPassword}`);
} catch (error) {
  // Connection errors can contain credentials from the URI; only show safe guidance.
  console.error(error.name === "Error" ? error.message : `Seed failed (${error.name}). Check MongoDB connectivity and backend/.env.`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
