import test from "node:test";
import assert from "node:assert/strict";
import { isConfirmationPayload, isReminderDuePayload, isReminderPayload, parseSqsPayload } from "./parseSqsPayload.js";

test("parses a plain EventBridge Scheduler payload", () => {
  const payload = parseSqsPayload(
    JSON.stringify({ type: "EMI_REMINDER", loanId: "loan1", userId: "user1" }),
  );
  assert.equal(isReminderPayload(payload), true);
  assert.equal(payload.loanId, "loan1");
});

test("parses a nested SNS/SQS Message wrapper for a due reminder", () => {
  const payload = parseSqsPayload(
    JSON.stringify({
      Type: "Notification",
      Message: JSON.stringify({
        type: "EMI_REMINDER_DUE",
        loanId: "loan2",
        userId: "user2",
        installmentId: "inst2",
        dueDate: "2026-12-20",
      }),
    }),
  );
  assert.equal(isReminderDuePayload(payload), true);
  assert.equal(payload.loanId, "loan2");
  assert.equal(payload.dueDate, "2026-12-20");
});

test("keeps an SNS subscription handshake unparsed as a reminder", () => {
  const payload = parseSqsPayload(
    JSON.stringify({ Type: "SubscriptionConfirmation", Token: "abc" }),
  );
  assert.equal(payload.Type, "SubscriptionConfirmation");
  assert.equal(isReminderDuePayload(payload), false);
});

test("rejects unrelated queue messages", () => {
  const payload = parseSqsPayload(JSON.stringify({ hello: "world" }));
  assert.equal(isReminderPayload(payload), false);
  assert.equal(isReminderDuePayload(payload), false);
  assert.equal(isConfirmationPayload(payload), false);
});

test("parses a nested SNS/SQS Message wrapper for a loan confirmation", () => {
  const payload = parseSqsPayload(
    JSON.stringify({
      Type: "Notification",
      Message: JSON.stringify({
        type: "LOAN_CONFIRMATION",
        loanId: "loan3",
        userId: "user3",
        email: "rahul@example.com",
        phone: "9876543210",
      }),
    }),
  );
  assert.equal(isConfirmationPayload(payload), true);
  assert.equal(isReminderDuePayload(payload), false);
  assert.equal(payload.loanId, "loan3");
  assert.equal(payload.phone, "9876543210");
});
