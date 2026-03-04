import mongoose, { Schema, model } from "mongoose";

export interface IWallet {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  balanceCents: number;
  updatedAt: Date;
}

const walletSchema = new Schema<IWallet>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    balanceCents: { type: Number, required: true, default: 0 },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

walletSchema.index({ userId: 1 }, { unique: true });

export const Wallet = model<IWallet>("Wallet", walletSchema);
