import type { UserRole } from "@watch-auction/shared";
import type { Types } from "mongoose";

export interface UserCreateInput {
  email: string;
  passwordHash: string;
  role?: UserRole;
  displayName?: string;
  emailVerified?: boolean;
}

export interface UserUpdateInput {
  passwordHash?: string;
  role?: UserRole;
  displayName?: string;
  emailVerified?: boolean;
}

export interface UserDocument {
  _id: Types.ObjectId;
  email: string;
  passwordHash: string;
  role: UserRole;
  displayName?: string;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserRepository {
  create(data: UserCreateInput): Promise<UserDocument>;
  findByEmail(email: string): Promise<UserDocument | null>;
  findById(id: Types.ObjectId): Promise<UserDocument | null>;
  update(id: Types.ObjectId, data: UserUpdateInput): Promise<UserDocument | null>;
}
