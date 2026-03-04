import type { Types } from "mongoose";
import { User } from "../../../models/User.js";
import type {
  IUserRepository,
  UserCreateInput,
  UserUpdateInput,
  UserDocument,
} from "../../../domain/repositories/UserRepository.js";

export class MongooseUserRepository implements IUserRepository {
  async create(data: UserCreateInput): Promise<UserDocument> {
    const doc = await User.create({
      email: data.email.toLowerCase().trim(),
      passwordHash: data.passwordHash,
      role: data.role ?? "user",
      displayName: data.displayName,
      emailVerified: data.emailVerified ?? false,
    });
    return doc.toObject() as UserDocument;
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    const doc = await User.findOne({ email: email.toLowerCase().trim() }).lean();
    return doc as UserDocument | null;
  }

  async findById(id: Types.ObjectId): Promise<UserDocument | null> {
    const doc = await User.findById(id).lean();
    return doc as UserDocument | null;
  }

  async update(id: Types.ObjectId, data: UserUpdateInput): Promise<UserDocument | null> {
    const doc = await User.findByIdAndUpdate(
      id,
      { $set: data, updatedAt: new Date() },
      { new: true }
    ).lean();
    return doc as UserDocument | null;
  }
}
