import type { Types } from "mongoose";

export interface ReservationDocument {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  auctionId: Types.ObjectId;
  amountCents: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IReservationRepository {
  create(userId: Types.ObjectId, auctionId: Types.ObjectId, amountCents: number): Promise<ReservationDocument>;
  findByUserAndAuction(userId: Types.ObjectId, auctionId: Types.ObjectId): Promise<ReservationDocument | null>;
  findByUserId(userId: Types.ObjectId): Promise<ReservationDocument[]>;
  findByAuctionId(auctionId: Types.ObjectId): Promise<ReservationDocument[]>;
  upsert(userId: Types.ObjectId, auctionId: Types.ObjectId, amountCents: number): Promise<ReservationDocument>;
  deleteByAuctionId(auctionId: Types.ObjectId): Promise<number>;
  deleteByUserAndAuction(userId: Types.ObjectId, auctionId: Types.ObjectId): Promise<boolean>;
}
