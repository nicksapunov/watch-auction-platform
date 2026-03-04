import type { Types } from "mongoose";
import { Reservation } from "../../../models/Reservation.js";
import type {
  IReservationRepository,
  ReservationDocument,
} from "../../../domain/repositories/ReservationRepository.js";

export class MongooseReservationRepository implements IReservationRepository {
  async create(
    userId: Types.ObjectId,
    auctionId: Types.ObjectId,
    amountCents: number
  ): Promise<ReservationDocument> {
    const doc = await Reservation.create({ userId, auctionId, amountCents });
    return doc.toObject() as ReservationDocument;
  }

  async findByUserAndAuction(
    userId: Types.ObjectId,
    auctionId: Types.ObjectId
  ): Promise<ReservationDocument | null> {
    const doc = await Reservation.findOne({ userId, auctionId }).lean();
    return doc as ReservationDocument | null;
  }

  async findByUserId(userId: Types.ObjectId): Promise<ReservationDocument[]> {
    const docs = await Reservation.find({ userId }).lean();
    return docs as ReservationDocument[];
  }

  async findByAuctionId(auctionId: Types.ObjectId): Promise<ReservationDocument[]> {
    const docs = await Reservation.find({ auctionId }).lean();
    return docs as ReservationDocument[];
  }

  async upsert(
    userId: Types.ObjectId,
    auctionId: Types.ObjectId,
    amountCents: number
  ): Promise<ReservationDocument> {
    const doc = await Reservation.findOneAndUpdate(
      { userId, auctionId },
      { $set: { amountCents, updatedAt: new Date() } },
      { new: true, upsert: true }
    ).lean();
    return doc as ReservationDocument;
  }

  async deleteByAuctionId(auctionId: Types.ObjectId): Promise<number> {
    const result = await Reservation.deleteMany({ auctionId });
    return result.deletedCount ?? 0;
  }

  async deleteByUserAndAuction(
    userId: Types.ObjectId,
    auctionId: Types.ObjectId
  ): Promise<boolean> {
    const result = await Reservation.deleteOne({ userId, auctionId });
    return (result.deletedCount ?? 0) > 0;
  }
}
