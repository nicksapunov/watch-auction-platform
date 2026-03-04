export type UserRole = "user" | "admin";

export type AuctionStatus = "scheduled" | "active" | "ended" | "cancelled";

export type TransactionType =
  | "deposit"
  | "reserve"
  | "release"
  | "charge_win"
  | "refund";
