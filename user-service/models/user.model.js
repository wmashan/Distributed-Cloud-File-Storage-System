import mongoose from "mongoose";

import { v4 as uuidv4 } from "uuid";
import {
  primaryConnection,
  backupConnection,
} from "../database/mongodb.database.js";

const userSchema = new mongoose.Schema(
  {
    uid: {
      type: String,
      default: uuidv4,
      unique: true,
      sparse: true,
      index: true,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      sparse: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["Admin", "User"],
      default: "User",
    },
    account_status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

export const UsersPrimary = primaryConnection.model(
  "UsersPrimary",
  userSchema,
  "users"
);

export const UsersBackup = backupConnection.model(
  "UsersBackup",
  userSchema,
  "users"
);

export const findUser = async (query) => {
  let user = await UsersPrimary.findOne(query);
  if (!user) {
    user = await UsersBackup.findOne(query);
  }
  return user;
};

export const mirrorUserToBackup = async (userDoc) => {
  try {
    const payload = userDoc.toObject ? userDoc.toObject() : userDoc;
    delete payload._id;
    await UsersBackup.updateOne({ uid: payload.uid }, payload, {
      upsert: true,
    });
  } catch (error) {
    if (error.code !== 11000) {
      console.error("[User-Service] Backup mirror failed", error);
    }
  }
};

export const upsertUserEverywhere = async (uid, updateData) => {
  const updated = await UsersPrimary.findOneAndUpdate({ uid }, updateData, {
    new: true,
    upsert: true,
  });

  await mirrorUserToBackup(updated);
  return updated;
};

export default UsersPrimary;
