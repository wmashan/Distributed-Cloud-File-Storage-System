import express from "express";
import { authenticateUser } from "../middlewares/auth.middleware.js";
import { getUserProfile, updateUserProfile } from "../controllers/user.controller.js";

const userRouter = express.Router();

/**
 * GET /api/user/:uid
 * Get user profile by uid
 */
userRouter.get("/:uid", getUserProfile);

/**
 * PUT /api/user/:uid
 * Update user profile (requires authentication)
 */
userRouter.put("/:uid", authenticateUser, updateUserProfile);

export default userRouter;
