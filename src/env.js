import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(root, "../.env") });
dotenv.config({ path: path.resolve(root, "../../server/.env") });

const truthy = (value) => ["1", "true", "yes", "on"].includes(String(value || "").toLowerCase());

export const env = {
  mongoUri: process.env.MONGODB_URI || process.env.MONGO_URI || "mongodb://127.0.0.1:27017/hisab",
  aws: {
    remindersEnabled: truthy(process.env.AWS_REMINDERS_ENABLED),
    region: process.env.AWS_REGION || "ap-southeast-1",
    snsTopicArn: process.env.EMI_REMINDER_SNS_TOPIC_ARN || "",
    sesFromEmail: process.env.EMI_REMINDER_SES_FROM_EMAIL || "",
  },
};
