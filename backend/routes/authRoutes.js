import { Router } from "express";
import { register, login, me, logout } from "../controllers/authController.js";
import { registrationUpload } from "../middleware/registrationUpload.js";

const router = Router();
router.post("/register", registrationUpload, register);
router.post("/login", login);
router.get("/me", me);
router.post("/logout", logout);

export default router;
