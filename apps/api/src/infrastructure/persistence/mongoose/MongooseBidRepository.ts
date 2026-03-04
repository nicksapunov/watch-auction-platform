import type { Types } from "mongoose";
import { Bid } from "../../../models/Bid.js";
import type {
  IBidRepository,
  BidDocument,
} from "../../../domain/repositories/BidRepository.js";

const DEFAULT_BID_LIMIT = 100;

export class MongooseBidRepository implements IBidRepository {
  async create(
    auctionId: Types.ObjectId,
    userId: Types.ObjectId,
    amountCents: number
  ): Promise<BidDocument> {
    const doc = await Bid.create({ auctionId, userId, amountCents });
    return doc.toObject() as BidDocument;
  }

  async findMaxByAuction(auctionId: Types.ObjectId): Promise<BidDocument | null> {
    const doc = await Bid.findOne({ auctionId })
      .sort({ amountCents: -1 })
      .lean();
    return doc as BidDocument | null;
  }

  async findByUser(
    userId: Types.ObjectId,
    options?: { limit?: number }
  ): Promise<BidDocument[]> {
    const limit = options?.limit ?? DEFAULT_BID_LIMIT;
    const docs = await Bid.find({ userId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    return docs as BidDocument[];
  }

  async findByAuction(
    auctionId: Types.ObjectId,
    options?: { limit?: number }
  ): Promise<BidDocument[]> {
    const limit = options?.limit ?? DEFAULT_BID_LIMIT;
    const docs = await Bid.find({ auctionId })
      .sort({ amountCents: -1 })
      .limit(limit)
      .lean();
    return docs as BidDocument[];
  }
}
