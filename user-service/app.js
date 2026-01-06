import express from "express";
import { PORT, NODE_ENV } from "./configs/env.config.js";
import connectToDatabase from "./database/mongodb.database.js";
import errorMiddleware from "./middlewares/error.middleware.js";
import authRouter from "./routes/auth.route.js";
import userRouter from "./routes/user.route.js";
import mongoose from "mongoose";

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Routes
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);

// Swagger Documentation
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./configs/swagger.config.js";
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Health check
// Health check
import {
  primaryConnection,
  backupConnection,
} from "./database/mongodb.database.js";

app.get("/api/health", (req, res) => {
  const primaryState = primaryConnection.readyState;
  const backupState = backupConnection.readyState;

  const healthStatus = {
    status: primaryState === 1 && backupState === 1 ? "UP" : "DOWN",
    timestamp: new Date(),
    service: "User-Service",
    database: {
      primary: primaryState === 1 ? "connected" : "disconnected",
      backup: backupState === 1 ? "connected" : "disconnected",
    },
    uptime: Math.floor(process.uptime()) + "s",
  };

  if (primaryState !== 1 || backupState !== 1) {
    return res.status(503).json(healthStatus);
  }

  res.status(200).json(healthStatus);
});

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    message: "User-Service is running",
    service: "User-Service v1.0.0",
    endpoints: {
      auth: "/api/auth",
      user: "/api/user",
      health: "/api/health",
    },
  });
});

// Error Middleware (must be last)
app.use(errorMiddleware);

const PORT_NUM = parseInt(process.env.USER_SERVICE_PORT) || PORT || 5500;

import { fileURLToPath } from "url";

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  app.listen(PORT_NUM, async () => {
    console.log(`[User-Service] Server is running on port ${PORT_NUM}`);
    await connectToDatabase();
  });
}

export default app;
