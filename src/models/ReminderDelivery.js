import mongoose from "mongoose";

const reminderDeliverySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    loanId: { type: mongoose.Schema.Types.ObjectId, required: true },
    installmentId: { type: mongoose.Schema.Types.ObjectId, default: null },
    dueDate: { type: Date, required: true },
    channel: { type: String, enum: ["EMAIL"], default: "EMAIL" },
    recipientEmail: { type: String, required: true, lowercase: true, trim: true },
    status: { type: String, enum: ["PENDING", "SENT", "SKIPPED", "FAILED"], required: true },
    skipReason: { type: String, default: "", trim: true },
    providerMessageId: { type: String, default: null },
    sentAt: { type: Date, default: null },
  },
  { timestamps: true },
);

reminderDeliverySchema.index({ loanId: 1, dueDate: 1, channel: 1 }, { unique: true });

export const ReminderDelivery =
  mongoose.models.ReminderDelivery || mongoose.model("ReminderDelivery", reminderDeliverySchema);
