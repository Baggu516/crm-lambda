import mongoose from "mongoose";

const personSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: "", lowercase: true, trim: true },
    phone: { type: String, default: "", trim: true },
  },
  { timestamps: true },
);

export const Person = mongoose.models.Person || mongoose.model("Person", personSchema);
