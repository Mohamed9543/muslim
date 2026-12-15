import { Schema, model, Document, Types } from 'mongoose';

export interface IUserStatistics extends Document {
  userId: Types.ObjectId;
  totalAyahsRead: number;
  totalPagesRead: number;
  totalKhatmasCompleted: number;
  totalDhikrCount: number;
  currentStreakDays: number;
  longestStreakDays: number;
  lastActiveDate?: string; // YYYY-MM-DD
  createdAt: Date;
  updatedAt: Date;
}

const userStatisticsSchema = new Schema<IUserStatistics>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    totalAyahsRead: { type: Number, default: 0 },
    totalPagesRead: { type: Number, default: 0 },
    totalKhatmasCompleted: { type: Number, default: 0 },
    totalDhikrCount: { type: Number, default: 0 },
    currentStreakDays: { type: Number, default: 0 },
    longestStreakDays: { type: Number, default: 0 },
    lastActiveDate: { type: String },
  },
  { timestamps: true }
);

export const UserStatistics = model<IUserStatistics>('UserStatistics', userStatisticsSchema);
