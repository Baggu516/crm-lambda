import { ReminderDelivery } from "./models/ReminderDelivery.js";

export async function findDelivery({ loanId, dueDate, channel = "EMAIL" }) {
  return ReminderDelivery.findOne({ loanId, dueDate, channel });
}

export async function recordSkip({ userId, loanId, dueDate, recipientEmail, reason, channel = "EMAIL" }) {
  const existing = await findDelivery({ loanId, dueDate, channel });
  if (existing?.status === "SENT") return existing;
  if (existing) {
    existing.recipientEmail = recipientEmail || existing.recipientEmail || "missing";
    existing.status = "SKIPPED";
    existing.skipReason = reason;
    existing.sentAt = null;
    await existing.save();
    return existing;
  }
  try {
    return await ReminderDelivery.create({
      userId,
      loanId,
      dueDate,
      channel,
      recipientEmail: recipientEmail || "missing",
      status: "SKIPPED",
      skipReason: reason,
      sentAt: null,
    });
  } catch (error) {
    if (error?.code === 11000) return findDelivery({ loanId, dueDate, channel });
    throw error;
  }
}

export async function markQueued({ userId, loanId, installmentId, dueDate, recipientEmail, channel = "EMAIL" }) {
  const existing = await findDelivery({ loanId, dueDate, channel });
  if (existing?.status === "SENT") return existing;
  if (existing) {
    existing.installmentId = installmentId;
    existing.recipientEmail = recipientEmail;
    existing.status = "PENDING";
    existing.skipReason = "";
    existing.providerMessageId = null;
    existing.sentAt = null;
    await existing.save();
    return existing;
  }
  try {
    return await ReminderDelivery.create({
      userId,
      loanId,
      installmentId,
      dueDate,
      channel,
      recipientEmail,
      status: "PENDING",
      sentAt: null,
    });
  } catch (error) {
    if (error?.code === 11000) return findDelivery({ loanId, dueDate, channel });
    throw error;
  }
}

export async function claimDelivery({ userId, loanId, installment, recipientEmail, dueDate, channel = "EMAIL" }) {
  const existing = await findDelivery({ loanId, dueDate, channel });
  if (existing?.status === "SENT") return null;
  if (existing) {
    existing.installmentId = installment._id;
    existing.recipientEmail = recipientEmail;
    existing.status = "PENDING";
    existing.skipReason = "";
    existing.providerMessageId = null;
    existing.sentAt = null;
    await existing.save();
    return existing;
  }
  try {
    return await ReminderDelivery.create({
      userId,
      loanId,
      installmentId: installment._id,
      dueDate,
      channel,
      recipientEmail,
      status: "PENDING",
      sentAt: null,
    });
  } catch (error) {
    if (error?.code === 11000) return null;
    throw error;
  }
}
