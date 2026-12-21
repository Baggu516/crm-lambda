import { SendEmailCommand } from "@aws-sdk/client-ses";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";
import { env } from "./env.js";
import { buildEmail, remainder } from "./emailContent.js";
import { Installment } from "./models/Installment.js";
import { Loan } from "./models/Loan.js";
import { Person } from "./models/Person.js";
import { awsEmailSendConfigured, sesClient } from "./awsClients.js";
import { claimDelivery, recordSkip } from "./reminderDelivery.js";

dayjs.extend(utc);

const UNPAID = new Set(["PENDING", "PARTIAL", "OVERDUE"]);

function dayKey(value) {
  return dayjs.utc(value).format("YYYY-MM-DD");
}

export async function processEmailReminder(payload) {
  const dueDate = dayjs.utc(payload.dueDate).toDate();
  const loan = await Loan.findOne({ _id: payload.loanId, userId: payload.userId });
  if (!loan) return { ok: false, reason: "loan_not_found" };

  const person = await Person.findOne({ _id: loan.personId, userId: loan.userId });
  const recipientEmail = person?.email || payload.email || "";

  async function skip(reason, ok = true) {
    await recordSkip({
      userId: loan.userId,
      loanId: loan._id,
      dueDate,
      recipientEmail,
      reason,
    });
    return { ok, skipped: true, reason };
  }

  if (!loan.remindersEnabled || loan.reminderEmailEnabled === false) {
    return skip("reminders_disabled");
  }
  if (loan.direction !== "LENT" || loan.status === "CLOSED") {
    return skip("not_eligible");
  }
  if (!recipientEmail) return skip("missing_counterparty_email", false);

  const installment = await Installment.findOne({
    _id: payload.installmentId,
    userId: loan.userId,
    loanId: loan._id,
    source: { $ne: "PREPAYMENT" },
    status: { $in: [...UNPAID] },
  });
  if (!installment || dayKey(installment.dueDate) !== payload.dueDate || remainder(installment) <= 0) {
    return skip("no_unpaid_due_today");
  }
  if (!awsEmailSendConfigured()) return skip("aws_not_configured", false);

  const delivery = await claimDelivery({
    userId: loan.userId,
    loanId: loan._id,
    installment,
    recipientEmail,
    dueDate,
  });
  if (!delivery) {
    return { ok: true, skipped: true, reason: "duplicate" };
  }

  const { subject, text } = buildEmail({ person: person || { name: payload.personName || "there" }, installment, dueKey: payload.dueDate });
  try {
    const sesResult = await sesClient.send(
      new SendEmailCommand({
        Source: env.aws.sesFromEmail,
        Destination: { ToAddresses: [recipientEmail] },
        Message: {
          Subject: { Data: subject, Charset: "UTF-8" },
          Body: { Text: { Data: text, Charset: "UTF-8" } },
        },
      }),
    );
    delivery.status = "SENT";
    delivery.sentAt = new Date();
    delivery.providerMessageId = sesResult.MessageId || null;
    await delivery.save();
    return { ok: true, status: "SENT", installmentId: String(installment._id) };
  } catch (error) {
    delivery.status = "FAILED";
    delivery.skipReason = error.message?.slice(0, 500) || "send_failed";
    await delivery.save();
    return { ok: false, status: "FAILED", error: delivery.skipReason };
  }
}
