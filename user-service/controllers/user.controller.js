import UsersPrimary, {
  findUser,
  upsertUserEverywhere,
} from "../models/user.model.js";
import { verifyToken } from "../utils/jwt.util.js";

/**
 * Get user profile by uid
 */
export const getUserProfile = async (req, res, next) => {
  try {
    const { uid } = req.params;

    const user = await findUser({ uid });
    if (!user) {
      return res.status(404).json({
        success: false,
        error: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      user: {
        uid: user.uid,
        username: user.username,
        role: user.role,
        account_status: user.account_status,
        created_at: user.created_at,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update user profile
 */
export const updateUserProfile = async (req, res, next) => {
  try {
    const { uid } = req.params;
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        error: "Token is missing",
      });
    }

    const decoded = verifyToken(token);
    if (!decoded || decoded.uid !== uid) {
      return res.status(403).json({
        success: false,
        error: "Unauthorized",
      });
    }

    const { username } = req.body;
    const updateData = {};

    if (username) {
      const existingUser = await findUser({ username });
      if (existingUser && existingUser.uid !== uid) {
        return res.status(409).json({
          success: false,
          error: "Username already taken",
        });
      }
      updateData.username = username;
    }

    const updatedUser = await upsertUserEverywhere(uid, updateData);

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        uid: updatedUser.uid,
        username: updatedUser.username,
        role: updatedUser.role,
        account_status: updatedUser.account_status,
      },
    });
  } catch (error) {
    next(error);
  }
};
