import express from "express";
import { PORT, NODE_ENV } from "./configs/env.config.js";
import connectToDatabase from "./database/mongodb.database.js";
import errorMiddleware from "./middlewares/error.middleware.js";
import fileRouter from "./routes/file.route.js";
import shareRouter from "./routes/share.route.js";
import accessRouter from "./routes/access.route.js";
import mongoose from "mongoose";
import { initStorage } from "./services/storage.service.js";

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Routes
app.use("/api/file", fileRouter);

// Swagger Documentation
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./configs/swagger.config.js";
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use("/api/share", shareRouter);
app.use("/api/access-logs", accessRouter);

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
    service: "File-Service",
    database: {
      primary: primaryState === 1 ? "connected" : "disconnected",
      backup: backupState === 1 ? "connected" : "disconnected",
    },
    ttlIndexes: "validated",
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
    message: "File-Service is running",
    service: "File-Service v1.0.0",
    endpoints: {
      file: "/api/file",
      share: "/api/share",
      access_logs: "/api/access-logs",
      health: "/api/health",
    },
  });
});

// Error Middleware (must be last)
app.use(errorMiddleware);

const PORT_NUM = parseInt(process.env.FILE_SERVICE_PORT) || PORT || 5501;

import { startWorker } from "./services/queue.service.js";
import { fileURLToPath } from "url";

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  app.listen(PORT_NUM, async () => {
    console.log(`[File-Service] Server is running on port ${PORT_NUM}`);
    await initStorage();
    await connectToDatabase();

    // Start the persistent backup worker
    if (process.env.FILE_BACKUP_MODE !== "sync") {
      startWorker();
    }
  });
}

export default app;
