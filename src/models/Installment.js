import mongoose from "mongoose";

const installmentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    loanId: { type: mongoose.Schema.Types.ObjectId, required: true },
    dueDate: { type: Date, required: true },
    expectedPrincipal: { type: Number, required: true, min: 0 },
    expectedInterest: { type: Number, required: true, min: 0 },
    paidPrincipal: { type: Number, required: true, min: 0, default: 0 },
    paidInterest: { type: Number, required: true, min: 0, default: 0 },
    source: { type: String, enum: ["SCHEDULE", "PREPAYMENT"], default: "SCHEDULE" },
    status: { type: String, enum: ["PENDING", "PAID", "PARTIAL", "OVERDUE"], required: true },
  },
  { timestamps: true },
);

export const Installment = mongoose.models.Installment || mongoose.model("Installment", installmentSchema);
