import "./config.js";
import mongoose from "mongoose";
import app from "./app.js";
import User from "./models/User.js";
import Job from "./models/Job.js";
import Application from "./models/Application.js";

if (!process.env.MONGODB_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("Set MONGODB_URI and JWT_SECRET (at least 32 characters) in backend/.env.");
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([User.init(), Job.init(), Application.init()]);
  const server = app.listen(process.env.PORT || 3001, "127.0.0.1", () => console.log(`API ready at http://127.0.0.1:${process.env.PORT || 3001}`));
  server.on("error", async (error) => {
    console.error(error.code === "EADDRINUSE" ? "API port is already in use. Stop the other API or change PORT and BACKEND_URL together." : `API could not start (${error.code || error.name}).`);
    await mongoose.disconnect();
    process.exitCode = 1;
  });
} catch (error) {
  console.error(`Cannot connect to MongoDB (${error.name}). Check MONGODB_URI and start your database.`);
  process.exit(1);
}
