import type { Types } from "mongoose";

export interface BidDocument {
  _id: Types.ObjectId;
  auctionId: Types.ObjectId;
  userId: Types.ObjectId;
  amountCents: number;
  createdAt: Date;
}

export interface IBidRepository {
  create(auctionId: Types.ObjectId, userId: Types.ObjectId, amountCents: number): Promise<BidDocument>;
  findMaxByAuction(auctionId: Types.ObjectId): Promise<BidDocument | null>;
  findByUser(userId: Types.ObjectId, options?: { limit?: number }): Promise<BidDocument[]>;
  findByAuction(auctionId: Types.ObjectId, options?: { limit?: number }): Promise<BidDocument[]>;
}
