import type { TransactionType } from "@watch-auction/shared";
import type { Types } from "mongoose";

export interface TransactionCreateInput {
  userId: Types.ObjectId;
  type: TransactionType;
  amountCents: number;
  auctionId?: Types.ObjectId;
  stripePaymentIntentId?: string;
  metadata?: Record<string, unknown>;
}

export interface TransactionDocument {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  type: TransactionType;
  amountCents: number;
  auctionId?: Types.ObjectId;
  stripePaymentIntentId?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

export interface TransactionListQuery {
  userId: Types.ObjectId;
  page?: number;
  limit?: number;
}

export interface TransactionListResult {
  items: TransactionDocument[];
  total: number;
}

export interface ITransactionRepository {
  create(data: TransactionCreateInput): Promise<TransactionDocument>;
  findByUser(query: TransactionListQuery): Promise<TransactionListResult>;
  findByStripePaymentIntentId(stripePaymentIntentId: string): Promise<TransactionDocument | null>;
}
