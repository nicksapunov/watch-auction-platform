import type { Types } from "mongoose";

export interface WalletDocument {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  balanceCents: number;
  updatedAt: Date;
}

export interface IWalletRepository {
  create(userId: Types.ObjectId, initialBalanceCents?: number): Promise<WalletDocument>;
  findByUserId(userId: Types.ObjectId): Promise<WalletDocument | null>;
  updateBalance(userId: Types.ObjectId, balanceCents: number): Promise<WalletDocument | null>;
}
