/**
 * Migration script: ensures all Mongoose indexes exist.
 * Run: npm run migrate (after build) or npx tsx src/scripts/migrate.ts
 */
import { connectDb, disconnectDb } from "../db/connect.js";
import {
  User,
  Wallet,
  Reservation,
  Auction,
  Bid,
  Transaction,
  PasswordResetToken,
  EmailVerificationCode,
} from "../models/index.js";

async function migrate(): Promise<void> {
  await connectDb();

  await User.syncIndexes();
  await Wallet.syncIndexes();
  await Reservation.syncIndexes();
  await Auction.syncIndexes();
  await Bid.syncIndexes();
  await Transaction.syncIndexes();
  await PasswordResetToken.syncIndexes();
  await EmailVerificationCode.syncIndexes();

  console.log("Indexes synced successfully.");
  await disconnectDb();
  process.exit(0);
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
