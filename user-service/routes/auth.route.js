import express from "express";
import {
  register,
  login,
  verify,
  validateUserExists,
} from "../controllers/auth.controller.js";

const authRouter = express.Router();

/**
 * POST /api/auth/register
 * Register a new user
 */
authRouter.post("/register", register);

/**
 * POST /api/auth/login
 * Login user and get JWT token
 */
authRouter.post("/login", login);

/**
 * POST /api/auth/verify
 * Verify JWT token (used by File-Service or client)
 */
authRouter.post("/verify", verify);

/**
 * GET /api/auth/validate/:uid
 * Validate user exists by uid (inter-service)
 */
authRouter.get("/validate/:uid", validateUserExists);

export default authRouter;
