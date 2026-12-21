import mongoose from "mongoose";

const loanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    personId: { type: mongoose.Schema.Types.ObjectId, required: true },
    direction: { type: String, enum: ["LENT", "BORROWED"], required: true },
    principal: { type: Number, default: 0 },
    dueDate: { type: Date, required: true },
    status: { type: String, enum: ["ACTIVE", "CLOSED", "OVERDUE"], default: "ACTIVE" },
    confirmationMessage: { type: String, default: "" },
    confirmationStatus: {
      type: String,
      enum: ["QUEUED", "SENDING", "SENT", "SKIPPED", "FAILED", null],
      default: null,
    },
    confirmationSkipReason: { type: String, default: "" },
    confirmationSentAt: { type: Date, default: null },
    remindersEnabled: { type: Boolean, default: false },
    reminderStartDate: { type: Date, default: null },
    reminderEndDate: { type: Date, default: null },
    reminderTimezone: { type: String, default: "Asia/Kolkata" },
    reminderEmailEnabled: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Loan = mongoose.models.Loan || mongoose.model("Loan", loanSchema);
