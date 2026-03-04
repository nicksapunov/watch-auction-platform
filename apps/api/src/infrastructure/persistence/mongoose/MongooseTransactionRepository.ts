import { Transaction } from "../../../models/Transaction.js";
import type {
  ITransactionRepository,
  TransactionCreateInput,
  TransactionDocument,
  TransactionListQuery,
  TransactionListResult,
} from "../../../domain/repositories/TransactionRepository.js";

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

export class MongooseTransactionRepository implements ITransactionRepository {
  async create(data: TransactionCreateInput): Promise<TransactionDocument> {
    const doc = await Transaction.create({
      userId: data.userId,
      type: data.type,
      amountCents: data.amountCents,
      auctionId: data.auctionId,
      stripePaymentIntentId: data.stripePaymentIntentId,
      metadata: data.metadata,
    });
    return doc.toObject() as TransactionDocument;
  }

  async findByUser(query: TransactionListQuery): Promise<TransactionListResult> {
    const page = query.page ?? DEFAULT_PAGE;
    const limit = Math.min(query.limit ?? DEFAULT_LIMIT, 100);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Transaction.find({ userId: query.userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Transaction.countDocuments({ userId: query.userId }),
    ]);

    return { items: items as TransactionDocument[], total };
  }

  async findByStripePaymentIntentId(
    stripePaymentIntentId: string
  ): Promise<TransactionDocument | null> {
    const doc = await Transaction.findOne({ stripePaymentIntentId }).lean();
    return doc as TransactionDocument | null;
  }
}
