import type { Types } from "mongoose";
import { Auction } from "../../../models/Auction.js";
import type {
  IAuctionRepository,
  AuctionCreateInput,
  AuctionUpdateInput,
  AuctionDocument,
  AuctionListQuery,
  AuctionListResult,
} from "../../../domain/repositories/AuctionRepository.js";

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

export class MongooseAuctionRepository implements IAuctionRepository {
  async create(data: AuctionCreateInput): Promise<AuctionDocument> {
    const doc = await Auction.create({
      title: data.title,
      description: data.description ?? "",
      imageUrls: data.imageUrls ?? [],
      status: data.status ?? "scheduled",
      startsAt: data.startsAt,
      endsAt: data.endsAt,
      minStepCents: data.minStepCents,
      currentPriceCents: 0,
      createdBy: data.createdBy,
    });
    return doc.toObject() as AuctionDocument;
  }

  async findById(id: Types.ObjectId): Promise<AuctionDocument | null> {
    const doc = await Auction.findById(id).lean();
    return doc as AuctionDocument | null;
  }

  async findList(query: AuctionListQuery): Promise<AuctionListResult> {
    const page = query.page ?? DEFAULT_PAGE;
    const limit = Math.min(query.limit ?? DEFAULT_LIMIT, 100);
    const skip = (page - 1) * limit;

    const filter = query.status ? { status: query.status } : {};
    const [items, total] = await Promise.all([
      Auction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Auction.countDocuments(filter),
    ]);

    return { items: items as AuctionDocument[], total };
  }

  async findActive(): Promise<AuctionDocument[]> {
    const now = new Date();
    const docs = await Auction.find({
      status: "active",
      startsAt: { $lte: now },
      endsAt: { $gt: now },
    })
      .sort({ endsAt: 1 })
      .lean();
    return docs as AuctionDocument[];
  }

  async findEnded(limit = 50): Promise<AuctionDocument[]> {
    const docs = await Auction.find({ status: "ended" })
      .sort({ endsAt: -1 })
      .limit(limit)
      .lean();
    return docs as AuctionDocument[];
  }

  async findToClose(now: Date): Promise<AuctionDocument[]> {
    const docs = await Auction.find({
      status: "active",
      endsAt: { $lte: now },
    }).lean();
    return docs as AuctionDocument[];
  }

  async update(id: Types.ObjectId, data: AuctionUpdateInput): Promise<AuctionDocument | null> {
    const doc = await Auction.findByIdAndUpdate(
      id,
      { $set: { ...data, updatedAt: new Date() } },
      { new: true }
    ).lean();
    return doc as AuctionDocument | null;
  }

  async updateStatusWinner(
    id: Types.ObjectId,
    status: import("@watch-auction/shared").AuctionStatus,
    winnerId: Types.ObjectId | null
  ): Promise<AuctionDocument | null> {
    const doc = await Auction.findByIdAndUpdate(
      id,
      { $set: { status, winnerId, updatedAt: new Date() } },
      { new: true }
    ).lean();
    return doc as AuctionDocument | null;
  }
}
