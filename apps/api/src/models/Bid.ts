import mongoose, { Schema, model } from "mongoose";

export interface IBid {
  _id: mongoose.Types.ObjectId;
  auctionId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  amountCents: number;
  createdAt: Date;
}

const bidSchema = new Schema<IBid>(
  {
    auctionId: { type: Schema.Types.ObjectId, ref: "Auction", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    amountCents: { type: Number, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

bidSchema.index({ auctionId: 1, amountCents: -1 });
bidSchema.index({ userId: 1, createdAt: -1 });

export const Bid = model<IBid>("Bid", bidSchema);
