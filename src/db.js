import mongoose from "mongoose";
import { env } from "./env.js";

let connecting = null;

export async function connectMongo() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!connecting) {
    connecting = mongoose.connect(env.mongoUri).catch((error) => {
      connecting = null;
      throw error;
    });
  }
  await connecting;
  return mongoose.connection;
}
