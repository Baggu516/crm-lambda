export function parseSqsPayload(raw) {
  const outer = typeof raw === "string" ? JSON.parse(raw || "{}") : raw || {};
  if (outer?.Type === "SubscriptionConfirmation" || outer?.Type === "UnsubscribeConfirmation") {
    return outer;
  }
  if (outer?.loanId || outer?.type) return outer;
  if (typeof outer?.Message === "string") {
    try {
      return JSON.parse(outer.Message);
    } catch {
      return outer;
    }
  }
  return outer;
}

export function isReminderPayload(payload) {
  return payload?.type === "EMI_REMINDER" && Boolean(payload.loanId && payload.userId);
}

export function isReminderDuePayload(payload) {
  return payload?.type === "EMI_REMINDER_DUE" && Boolean(payload.loanId && payload.userId && payload.dueDate);
}

export function isConfirmationPayload(payload) {
  return payload?.type === "LOAN_CONFIRMATION" && Boolean(payload.loanId && payload.userId);
}
