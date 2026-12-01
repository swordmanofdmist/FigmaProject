import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { preparePicture } from "./profilePicture.js";

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

function publicUser(user) {
  return { id: user.id, email: user.email, username: user.username, role: user.role, name: user.name };
}

export async function register(req, res) {
  const { email, username, password, role, name, representative, address, mentorEmail, phone, skills, desc } = req.body ?? {};
  if (typeof email !== "string" || typeof username !== "string" || typeof password !== "string" || !["startup", "mentor"].includes(role)) {
    return res.status(400).json({ message: "Email, username, password and a valid role are required." });
  }
  const profile = role === "mentor" ? { name, phone, desc } : { name, phone, representative, address, mentorEmail };
  if (Object.values(profile).some(value => value !== undefined && typeof value !== "string") ||
      (role === "mentor" && skills !== undefined && (!Array.isArray(skills) || skills.some(value => typeof value !== "string")))) {
    return res.status(400).json({ message: "Enter valid profile details; skills must be a list of text values." });
  }
  if (role === "startup" && mentorEmail?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mentorEmail.trim())) {
    return res.status(400).json({ message: "Enter a valid mentor email or leave it empty." });
  }
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72 || !/[^A-Za-z]/.test(password) || !/[A-Za-z]/.test(password)) {
    return res.status(400).json({ message: "Use at least 8 characters, including a letter and a number or symbol (maximum 72 bytes)." });
  }
  if (password.toLowerCase().includes(username.trim().toLowerCase()) || password.toLowerCase().includes(email.trim().split("@")[0].toLowerCase())) {
    return res.status(400).json({ message: "Your password cannot contain your username or email name." });
  }
  const user = new User({ email, username, password: "pending", role, name, phone,
    ...(role === "mentor" ? { skills, desc } : { representative, address, mentorEmail }) });
  await user.validate();
  if (req.file) {
    try {
      Object.assign(user, await preparePicture(req.file.buffer));
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }
  }
  user.password = await bcrypt.hash(password, 12);
  await user.save();
  res.status(201).json({ message: "Account created. You can now log in.", user: publicUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ message: "Email and password are required." });
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
  if (!user || !await bcrypt.compare(password, user.password)) {
    return res.status(401).json({ message: "Incorrect email or password." });
  }
  const token = jwt.sign({ role: user.role }, process.env.JWT_SECRET, { subject: user.id, expiresIn: "1d", algorithm: "HS256" });
  res.cookie("mentor_token", token, { ...cookieOptions, maxAge: 24 * 60 * 60 * 1000 });
  res.json({ message: "Logged in successfully.", token, user: publicUser(user) });
}

export async function me(req, res) {
  return requireAuth(req, res, () => res.json({ user: publicUser(req.user) }));
}

export function logout(req, res) {
  res.clearCookie("mentor_token", cookieOptions);
  res.json({ message: "Logged out successfully." });
}
