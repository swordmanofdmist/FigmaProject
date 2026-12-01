import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { chat, chatStatus } from "../controllers/chat.js";

const router = Router();
const messageLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "You have sent too many messages. Please wait a few minutes and try again." },
});

// Visitor chat uses curated project context only; it never loads an account.
router.get("/status", chatStatus);
router.post("/", messageLimit, chat);
export default router;
