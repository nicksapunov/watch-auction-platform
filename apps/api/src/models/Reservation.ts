import mongoose, { Schema, model } from "mongoose";

export interface IReservation {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  auctionId: mongoose.Types.ObjectId;
  amountCents: number;
  createdAt: Date;
  updatedAt: Date;
}

const reservationSchema = new Schema<IReservation>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    auctionId: { type: Schema.Types.ObjectId, ref: "Auction", required: true },
    amountCents: { type: Number, required: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

reservationSchema.index({ userId: 1, auctionId: 1 }, { unique: true });
reservationSchema.index({ auctionId: 1 });

export const Reservation = model<IReservation>("Reservation", reservationSchema);
