/**
 * Seed script: creates initial admin user if none exists.
 * Run: npm run seed (after build) or ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=... npx tsx src/scripts/seed.ts
 */
import bcrypt from "bcrypt";
import { connectDb, disconnectDb } from "../db/connect.js";
import { User } from "../models/User.js";
import { Wallet } from "../models/Wallet.js";

const SALT_ROUNDS = 12;

async function seed(): Promise<void> {
  const email = process.env.ADMIN_EMAIL ?? "admin@example.com";
  const password = process.env.ADMIN_PASSWORD ?? "admin-change-me";

  await connectDb();

  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`Admin already exists: ${email}`);
    await disconnectDb();
    process.exit(0);
    return;
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const admin = await User.create({
    email,
    passwordHash,
    role: "admin",
    displayName: "Admin",
    emailVerified: true,
  });

  await Wallet.create({
    userId: admin._id,
    balanceCents: 0,
  });

  console.log(`Admin created: ${email} (id: ${admin._id})`);
  await disconnectDb();
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
