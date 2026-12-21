import { isConfirmationPayload, isReminderDuePayload, isReminderPayload, parseSqsPayload } from "./parseSqsPayload.js";
import { processLoanReminderTick } from "./checkReminder.js";
import { processEmailReminder } from "./sendEmailReminder.js";
import { processLoanConfirmation } from "./sendLoanConfirmation.js";

export async function handleReminderMessage(raw) {
  const payload = parseSqsPayload(raw);

  if (payload?.Type === "SubscriptionConfirmation" || payload?.Type === "UnsubscribeConfirmation") {
    console.log("[emi-reminder] ignored SNS subscription handshake");
    return { ok: true, skipped: true, reason: "sns_handshake" };
  }

  if (isReminderPayload(payload)) {
    const result = await processLoanReminderTick({
      loanId: payload.loanId,
      userId: payload.userId,
    });
    console.log("[emi-reminder] check", payload.loanId, result);
    return result;
  }

  if (isReminderDuePayload(payload)) {
    const result = await processEmailReminder(payload);
    console.log("[emi-reminder] email", payload.loanId, result);
    return result;
  }

  if (isConfirmationPayload(payload)) {
    const result = await processLoanConfirmation(payload);
    console.log("[emi-reminder] confirmation", payload.loanId, result);
    return result;
  }

  console.warn("[emi-reminder] ignored message shape", payload);
  return { ok: true, skipped: true, reason: "ignored_shape" };
}

export async function handleEmailMessage(raw) {
  const payload = parseSqsPayload(raw);
  if (payload?.Type === "SubscriptionConfirmation" || payload?.Type === "UnsubscribeConfirmation") {
    console.log("[emi-reminder] ignored SNS subscription handshake");
    return { ok: true, skipped: true, reason: "sns_handshake" };
  }
  if (isReminderDuePayload(payload)) {
    const result = await processEmailReminder(payload);
    console.log("[emi-reminder] email", payload.loanId, result);
    return result;
  }
  if (isConfirmationPayload(payload)) {
    const result = await processLoanConfirmation(payload);
    console.log("[emi-reminder] confirmation", payload.loanId, result);
    return result;
  }
  console.warn("[emi-reminder] ignored email-queue message", payload);
  return { ok: true, skipped: true, reason: "ignored_shape" };
}
