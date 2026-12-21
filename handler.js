import { connectMongo } from "./src/db.js";
import { handleReminderMessage } from "./src/handleReminderMessage.js";

export async function handler(event) {
  await connectMongo();

  const failures = [];
  for (const record of event?.Records || []) {
    try {
      await handleReminderMessage(record.body);
    } catch (error) {
      console.error("[emi-reminder] lambda record failed", record.messageId, error);
      failures.push({ itemIdentifier: record.messageId });
    }
  }

  return { batchItemFailures: failures };
}
