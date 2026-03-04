import mongoose, { Schema, model } from "mongoose";
import type { TransactionType } from "@watch-auction/shared";

export interface ITransaction {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  type: TransactionType;
  amountCents: number;
  auctionId?: mongoose.Types.ObjectId;
  stripePaymentIntentId?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const transactionSchema = new Schema<ITransaction>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      required: true,
      enum: ["deposit", "reserve", "release", "charge_win", "refund"],
    },
    amountCents: { type: Number, required: true },
    auctionId: { type: Schema.Types.ObjectId, ref: "Auction" },
    stripePaymentIntentId: { type: String },
    metadata: { type: Schema.Types.Mixed },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

transactionSchema.index({ userId: 1, createdAt: -1 });
transactionSchema.index({ auctionId: 1 });
transactionSchema.index({ stripePaymentIntentId: 1 }, { sparse: true });

export const Transaction = model<ITransaction>(
  "Transaction",
  transactionSchema
);
