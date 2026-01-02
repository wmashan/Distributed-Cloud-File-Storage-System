import UsersPrimary, {
  findUser,
  mirrorUserToBackup,
} from "../models/user.model.js";
import { hashPassword, comparePassword } from "../utils/password.util.js";
import { generateToken, verifyToken } from "../utils/jwt.util.js";

/**
 * Register a new user
 */
export const register = async (req, res, next) => {
  try {
    const { username, password, role } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        error: "Username and password are required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: "Password must be at least 6 characters",
      });
    }

    const existingUser = await findUser({ username });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: "Username already exists",
      });
    }

    const hashedPassword = await hashPassword(password);
    const newUser = await UsersPrimary.create({
      username,
      password: hashedPassword,
      role: role && ["Admin", "User"].includes(role) ? role : "User",
    });

    await mirrorUserToBackup(newUser);

    const token = generateToken(newUser);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: {
        uid: newUser.uid,
        username: newUser.username,
        role: newUser.role,
      },
      token,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Login user and return JWT token
 */
export const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        error: "Username and password are required",
      });
    }

    const user = await findUser({ username });
    if (!user) {
      return res.status(401).json({
        success: false,
        error: "Invalid credentials",
      });
    }

    if (user.account_status === "suspended") {
      return res.status(403).json({
        success: false,
        error: "Account is suspended",
      });
    }

    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: "Invalid credentials",
      });
    }

    const token = generateToken(user);

    res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        uid: user.uid,
        username: user.username,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Verify JWT token (used by File-Service)
 */
export const verify = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        error: "Token is missing",
      });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return res.status(401).json({
        success: false,
        error: "Invalid or expired token",
      });
    }

    const user = await findUser({ uid: decoded.uid });
    if (!user || user.account_status === "suspended") {
      return res.status(403).json({
        success: false,
        error: "User not found or suspended",
      });
    }

    res.status(200).json({
      success: true,
      user: {
        uid: user.uid,
        username: user.username,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Validate user exists by uid (inter-service communication)
 */
export const validateUserExists = async (req, res, next) => {
  try {
    const { uid } = req.params;

    const user = await findUser({ uid });
    if (!user || user.account_status === "suspended") {
      return res.status(404).json({
        success: false,
        error: "User not found or suspended",
      });
    }

    res.status(200).json({
      success: true,
      user: {
        uid: user.uid,
        username: user.username,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};
