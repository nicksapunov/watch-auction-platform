import mongoose, { Schema, model } from "mongoose";
import type { AuctionStatus } from "@watch-auction/shared";

export interface IAuction {
  _id: mongoose.Types.ObjectId;
  title: string;
  description: string;
  imageUrls: string[];
  status: AuctionStatus;
  startsAt: Date;
  endsAt: Date;
  minStepCents: number;
  currentPriceCents: number;
  leaderId?: mongoose.Types.ObjectId;
  winnerId?: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const auctionSchema = new Schema<IAuction>(
  {
    title: { type: String, required: true },
    description: { type: String, default: "" },
    imageUrls: { type: [String], default: [] },
    status: {
      type: String,
      required: true,
      enum: ["scheduled", "active", "ended", "cancelled"],
      default: "scheduled",
    },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    minStepCents: { type: Number, required: true },
    currentPriceCents: { type: Number, required: true, default: 0 },
    leaderId: { type: Schema.Types.ObjectId, ref: "User" },
    winnerId: { type: Schema.Types.ObjectId, ref: "User" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

auctionSchema.index({ status: 1 });
auctionSchema.index({ endsAt: 1 });
auctionSchema.index({ status: 1, startsAt: 1 });
auctionSchema.index({ status: 1, endsAt: 1 });

export const Auction = model<IAuction>("Auction", auctionSchema);
