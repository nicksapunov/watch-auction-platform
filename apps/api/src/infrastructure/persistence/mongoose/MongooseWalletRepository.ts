import type { Types } from "mongoose";
import { Wallet } from "../../../models/Wallet.js";
import type {
  IWalletRepository,
  WalletDocument,
} from "../../../domain/repositories/WalletRepository.js";

export class MongooseWalletRepository implements IWalletRepository {
  async create(userId: Types.ObjectId, initialBalanceCents = 0): Promise<WalletDocument> {
    const doc = await Wallet.create({
      userId,
      balanceCents: initialBalanceCents,
    });
    return doc.toObject() as WalletDocument;
  }

  async findByUserId(userId: Types.ObjectId): Promise<WalletDocument | null> {
    const doc = await Wallet.findOne({ userId }).lean();
    return doc as WalletDocument | null;
  }

  async updateBalance(userId: Types.ObjectId, balanceCents: number): Promise<WalletDocument | null> {
    const doc = await Wallet.findOneAndUpdate(
      { userId },
      { $set: { balanceCents, updatedAt: new Date() } },
      { new: true }
    ).lean();
    return doc as WalletDocument | null;
  }
}
