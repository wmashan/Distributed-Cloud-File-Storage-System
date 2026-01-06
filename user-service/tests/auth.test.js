import request from "supertest";
import app from "../app.js";
import {
  primaryConnection,
  backupConnection,
} from "../database/mongodb.database.js";
import mongoose from "mongoose";

let server;

beforeAll(async () => {
  // Wait for connections to be ready
  await new Promise((resolve) => setTimeout(resolve, 2000));
});

afterAll(async () => {
  await primaryConnection.close();
  await backupConnection.close();
});

describe("Auth Endpoints", () => {
  let testUser = {
    username: "testuser_" + Date.now(),
    password: "password123",
  };
  let token;

  it("should register a new user", async () => {
    const res = await request(app).post("/api/auth/register").send(testUser);
    expect(res.statusCode).toEqual(201);
    expect(res.body).toHaveProperty("token");
    token = res.body.token;
  });

  it("should fail to register duplicate user", async () => {
    const res = await request(app).post("/api/auth/register").send(testUser);
    expect(res.statusCode).toEqual(409);
  });

  it("should login with correct credentials", async () => {
    const res = await request(app).post("/api/auth/login").send(testUser);
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty("token");
  });

  it("should fail login with wrong password", async () => {
    const res = await request(app).post("/api/auth/login").send({
      username: testUser.username,
      password: "wrongpassword",
    });
    expect(res.statusCode).toEqual(401);
  });

  it("should verify a valid token", async () => {
    const res = await request(app)
      .post("/api/auth/verify")
      .set("Authorization", `Bearer ${token}`);
    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
  });
});
