import { SendEmailCommand } from "@aws-sdk/client-ses";
import { confirmationSubject } from "./emailContent.js";
import { env } from "./env.js";
import { awsEmailSendConfigured, sesClient } from "./awsClients.js";
import { Loan } from "./models/Loan.js";
import { Person } from "./models/Person.js";
import { User } from "./models/User.js";

async function markConfirmation(loanId, userId, patch) {
  await Loan.updateOne({ _id: loanId, userId }, { $set: patch });
}

export async function processLoanConfirmation(payload) {
  const loan = await Loan.findOne({ _id: payload.loanId, userId: payload.userId });
  if (!loan) return { ok: false, reason: "loan_not_found" };
  if (loan.confirmationStatus === "SENT") {
    return { ok: true, skipped: true, reason: "already_sent" };
  }
  if (loan.confirmationStatus === "SKIPPED") {
    return { ok: true, skipped: true, reason: loan.confirmationSkipReason || "skipped" };
  }

  const claimed = await Loan.findOneAndUpdate(
    {
      _id: loan._id,
      userId: loan.userId,
      confirmationStatus: { $in: ["QUEUED", "SENDING", "FAILED"] },
    },
    { $set: { confirmationStatus: "SENDING", confirmationSkipReason: "", confirmationSentAt: null } },
    { new: true },
  );
  if (!claimed) {
    return { ok: true, skipped: true, reason: "not_queued" };
  }

  const person = await Person.findOne({ _id: claimed.personId, userId: claimed.userId });
  const recipientEmail = person?.email || payload.email || "";
  const text = (claimed.confirmationMessage || "").trim();

  if (!recipientEmail) {
    await markConfirmation(claimed._id, claimed.userId, {
      confirmationStatus: "SKIPPED",
      confirmationSkipReason: "missing_email",
      confirmationSentAt: null,
    });
    return { ok: true, skipped: true, reason: "missing_email" };
  }
  if (!text) {
    await markConfirmation(claimed._id, claimed.userId, {
      confirmationStatus: "FAILED",
      confirmationSkipReason: "missing_message",
      confirmationSentAt: null,
    });
    return { ok: false, status: "FAILED", reason: "missing_message" };
  }
  if (!awsEmailSendConfigured()) {
    await markConfirmation(claimed._id, claimed.userId, {
      confirmationStatus: "FAILED",
      confirmationSkipReason: "email_not_configured",
      confirmationSentAt: null,
    });
    return { ok: false, status: "FAILED", reason: "email_not_configured" };
  }

  const owner = await User.findById(claimed.userId);
  const ownerName = owner?.name || payload.ownerName || "the other person";
  const subject = confirmationSubject({ ownerName, loan: claimed });

  try {
    await sesClient.send(
      new SendEmailCommand({
        Source: env.aws.sesFromEmail,
        Destination: { ToAddresses: [recipientEmail] },
        Message: {
          Subject: { Data: subject, Charset: "UTF-8" },
          Body: { Text: { Data: text, Charset: "UTF-8" } },
        },
      }),
    );
    await markConfirmation(claimed._id, claimed.userId, {
      confirmationStatus: "SENT",
      confirmationSkipReason: "",
      confirmationSentAt: new Date(),
    });
    return { ok: true, status: "SENT", loanId: String(claimed._id) };
  } catch (error) {
    const reason = error.message?.slice(0, 500) || "send_failed";
    await markConfirmation(claimed._id, claimed.userId, {
      confirmationStatus: "FAILED",
      confirmationSkipReason: reason,
      confirmationSentAt: null,
    });
    return { ok: false, status: "FAILED", error: reason };
  }
}
