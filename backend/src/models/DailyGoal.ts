import { Schema, model, Document, Types } from 'mongoose';

export interface IDailyGoal extends Document {
  userId: Types.ObjectId;
  date: string; // YYYY-MM-DD
  quranPagesTarget: number;
  quranPagesRead: number;
  dhikrTarget: number;
  dhikrCompleted: number;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const dailyGoalSchema = new Schema<IDailyGoal>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true },
    quranPagesTarget: { type: Number, default: 1 },
    quranPagesRead: { type: Number, default: 0 },
    dhikrTarget: { type: Number, default: 0 },
    dhikrCompleted: { type: Number, default: 0 },
    completed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

dailyGoalSchema.index({ userId: 1, date: 1 }, { unique: true });

export const DailyGoal = model<IDailyGoal>('DailyGoal', dailyGoalSchema);
