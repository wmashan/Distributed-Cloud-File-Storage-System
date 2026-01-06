import { jest, describe, it, expect, beforeAll, afterAll } from "@jest/globals";
import request from "supertest";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

// Mock User Service Utils
jest.unstable_mockModule("../utils/userService.util.js", () => ({
  verifyUserToken: jest.fn().mockResolvedValue({
    uid: "test-uid-123",
    username: "integration_tester",
    role: "User",
  }),
  isUserServiceReachable: jest.fn().mockResolvedValue(true),
  validateUserExists: jest.fn().mockResolvedValue(true),
  clearCache: jest.fn(),
}));

// Dynamic imports after mock
const { default: app } = await import("../app.js");
const { primaryConnection, backupConnection } = await import(
  "../database/mongodb.database.js"
);
const { default: BackupJob } = await import("../models/backupJob.model.js");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper to create a dummy file for upload
const testFilePath = path.join(__dirname, "testfile.txt");
fs.writeFileSync(
  testFilePath,
  `This is a test file for integration testing. Timestamp: ${Date.now()}`
);

let server;

beforeAll(async () => {
  // Wait for connections
  await new Promise((resolve) => setTimeout(resolve, 2000));
});

afterAll(async () => {
  await primaryConnection.close();
  await backupConnection.close();
  try {
    fs.unlinkSync(testFilePath);
  } catch (e) {}
});

describe("File Service Endpoints", () => {
  it("GET /health should return 200", async () => {
    const res = await request(app).get("/api/health");
    expect(res.statusCode).toEqual(200);
    expect(res.body.status).toBe("UP");
  });

  it("POST /file should upload a file and return file_id", async () => {
    const res = await request(app)
      .post("/api/file")
      .set("Authorization", "Bearer mock-token") // Mocked axios response makes this valid
      .attach("file", testFilePath);

    expect(res.statusCode).toEqual(201);
    expect(res.body).toHaveProperty("file");
    expect(res.body.file).toHaveProperty("file_id");

    // Check Async Backup Job
    if (process.env.FILE_BACKUP_MODE === "async") {
      // Wait a bit for the worker to pick it up (unless we mock the worker too?)
      // We want to test the REAL worker.
      await new Promise((r) => setTimeout(r, 2000));

      const job = await BackupJob.findOne({ file_id: res.body.file.file_id });
      expect(job).toBeTruthy();
      // It might be COMPLETED or PROCESSING depending on speed
      expect(["PENDING", "PROCESSING", "COMPLETED"]).toContain(job.status);
    }
  });
});
