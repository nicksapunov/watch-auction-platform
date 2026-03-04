import mongoose, { Schema, model } from "mongoose";

export interface IEmailVerificationCode {
  _id: mongoose.Types.ObjectId;
  email: string;
  codeHash: string;
  expiresAt: Date;
  createdAt: Date;
}

const emailVerificationCodeSchema = new Schema<IEmailVerificationCode>(
  {
    email: { type: String, required: true, lowercase: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

emailVerificationCodeSchema.index({ email: 1 });
emailVerificationCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const EmailVerificationCode = model<IEmailVerificationCode>(
  "EmailVerificationCode",
  emailVerificationCodeSchema
);
