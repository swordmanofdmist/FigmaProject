import express from "express";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import authRoutes from "./routes/authRoutes.js";
import workspaceRoutes from "./routes/workspaceRoutes.js";
import publicChatRoutes from "./routes/publicChatRoutes.js";

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "16kb" }));
app.use(cookieParser());
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.get("/api/health", (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? "ready" : "unavailable" });
});
// Public chat does not use MongoDB or require a session.
app.use("/api/public/chat", publicChatRoutes);
app.use("/api", (req, res, next) => {
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ message: "The database is unavailable. Please try again shortly." });
  next();
});
app.use("/api/auth", authRoutes);
app.use("/api", workspaceRoutes);
app.use((req, res) => res.status(404).json({ message: "Route not found." }));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.code === 11000) return res.status(409).json({ message: error.keyPattern?.jobId ? "An application or offer already exists for this mentor and job." : "That email or username is already registered." });
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ message: "Enter valid account, job or application details. Check required fields, lengths and allowed status values." });
  }
  if (error.status === 400 || error.status === 413) {
    return res.status(error.status).json({ message: "Invalid or oversized request body." });
  }
  console.error("API error:", error.name);
  res.status(500).json({ message: "Something went wrong. Please try again." });
});

export default app;
