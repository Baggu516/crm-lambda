import { PublishCommand } from "@aws-sdk/client-sns";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";
import timezone from "dayjs/plugin/timezone.js";
import { env } from "./env.js";
import { remainder } from "./emailContent.js";
import { Installment } from "./models/Installment.js";
import { Loan } from "./models/Loan.js";
import { Person } from "./models/Person.js";
import { awsCheckerConfigured, snsClient } from "./awsClients.js";
import { findDelivery, markQueued, recordSkip } from "./reminderDelivery.js";

dayjs.extend(utc);
dayjs.extend(timezone);

const UNPAID = new Set(["PENDING", "PARTIAL", "OVERDUE"]);

function dayKey(value) {
  return dayjs.utc(value).format("YYYY-MM-DD");
}

async function publishDue(payload) {
  await snsClient.send(
    new PublishCommand({
      TopicArn: env.aws.snsTopicArn,
      Subject: "EMI reminder due",
      Message: JSON.stringify(payload),
      MessageAttributes: {
        type: { DataType: "String", StringValue: payload.type },
      },
    }),
  );
}

export async function processLoanReminderTick({ loanId, userId, asOf = new Date() }) {
  const loan = await Loan.findOne({ _id: loanId, userId });
  if (!loan) return { ok: false, reason: "loan_not_found" };
  const tz = loan.reminderTimezone || "Asia/Kolkata";
  const todayKey = dayjs(asOf).tz(tz).format("YYYY-MM-DD");
  const todayUtc = dayjs.utc(todayKey).toDate();
  const person = await Person.findOne({ _id: loan.personId, userId: loan.userId });
  const recipientEmail = person?.email || "";

  async function skip(reason, ok = true) {
    await recordSkip({
      userId: loan.userId,
      loanId: loan._id,
      dueDate: todayUtc,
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
  if (loan.reminderStartDate && dayKey(loan.reminderStartDate) > todayKey) {
    return skip("before_window");
  }
  if (loan.reminderEndDate && dayKey(loan.reminderEndDate) < todayKey) {
    return skip("after_window");
  }
  if (!recipientEmail) return skip("missing_counterparty_email", false);

  const existing = await findDelivery({ loanId: loan._id, dueDate: todayUtc, channel: "EMAIL" });
  if (existing?.status === "SENT" || existing?.status === "PENDING") {
    return { ok: true, skipped: true, reason: "already_queued_or_sent" };
  }

  const installments = await Installment.find({
    userId: loan.userId,
    loanId: loan._id,
    source: { $ne: "PREPAYMENT" },
    status: { $in: [...UNPAID] },
  });

  const dueToday = installments.filter((row) => dayKey(row.dueDate) === todayKey && remainder(row) > 0);
  if (!dueToday.length) return skip("no_unpaid_due_today");
  if (!awsCheckerConfigured()) return skip("aws_not_configured", false);

  const results = [];
  for (const installment of dueToday) {
    const payload = {
      type: "EMI_REMINDER_DUE",
      loanId: String(loan._id),
      userId: String(loan.userId),
      installmentId: String(installment._id),
      dueDate: todayKey,
      personName: person?.name || "",
      email: recipientEmail,
      phone: person?.phone || "",
      amountDuePaise: remainder(installment),
    };
    await publishDue(payload);
    await markQueued({
      userId: loan.userId,
      loanId: loan._id,
      installmentId: installment._id,
      dueDate: todayUtc,
      recipientEmail,
    });
    results.push({ installmentId: String(installment._id), status: "QUEUED" });
  }

  return { ok: true, results };
}
