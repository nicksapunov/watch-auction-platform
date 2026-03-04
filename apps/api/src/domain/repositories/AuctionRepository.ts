import type { AuctionStatus } from "@watch-auction/shared";
import type { Types } from "mongoose";

export interface AuctionCreateInput {
  title: string;
  description?: string;
  imageUrls?: string[];
  status?: AuctionStatus;
  startsAt: Date;
  endsAt: Date;
  minStepCents: number;
  createdBy: Types.ObjectId;
}

export interface AuctionUpdateInput {
  title?: string;
  description?: string;
  imageUrls?: string[];
  status?: AuctionStatus;
  startsAt?: Date;
  endsAt?: Date;
  minStepCents?: number;
  currentPriceCents?: number;
  leaderId?: Types.ObjectId | null;
  winnerId?: Types.ObjectId | null;
}

export interface AuctionDocument {
  _id: Types.ObjectId;
  title: string;
  description: string;
  imageUrls: string[];
  status: AuctionStatus;
  startsAt: Date;
  endsAt: Date;
  minStepCents: number;
  currentPriceCents: number;
  leaderId?: Types.ObjectId;
  winnerId?: Types.ObjectId;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuctionListQuery {
  status?: AuctionStatus;
  page?: number;
  limit?: number;
}

export interface AuctionListResult {
  items: AuctionDocument[];
  total: number;
}

export interface IAuctionRepository {
  create(data: AuctionCreateInput): Promise<AuctionDocument>;
  findById(id: Types.ObjectId): Promise<AuctionDocument | null>;
  findList(query: AuctionListQuery): Promise<AuctionListResult>;
  findActive(): Promise<AuctionDocument[]>;
  findEnded(limit?: number): Promise<AuctionDocument[]>;
  findToClose(now: Date): Promise<AuctionDocument[]>;
  update(id: Types.ObjectId, data: AuctionUpdateInput): Promise<AuctionDocument | null>;
  updateStatusWinner(id: Types.ObjectId, status: AuctionStatus, winnerId: Types.ObjectId | null): Promise<AuctionDocument | null>;
}
