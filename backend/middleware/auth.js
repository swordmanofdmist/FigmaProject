import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";

export async function requireAuth(req, res, next) {
  const token = req.get("Authorization")?.replace(/^Bearer /, "") || req.cookies.mentor_token;
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    if (!mongoose.isObjectIdOrHexString(payload.sub)) throw new Error("Invalid subject");
  } catch {
    return res.status(401).json({ message: "Please log in." });
  }
  req.user = await User.findById(payload.sub);
  if (!req.user) return res.status(401).json({ message: "Please log in." });
  next();
}

export function requireStartup(req, res, next) {
  if (req.user.role !== "startup") return res.status(403).json({ message: "Only startups can manage jobs and send offers." });
  next();
}
