import { Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { ok } from '../utils/response';
import { AuthRequest } from '../middleware/auth';
import { UserStatistics } from '../models/UserStatistics';

export const getUserStatistics = catchAsync(async (req: AuthRequest, res: Response) => {
  let stats = await UserStatistics.findOne({ userId: req.user!.userId });
  if (!stats) {
    stats = await UserStatistics.create({ userId: req.user!.userId });
  }
  return ok(res, 'User statistics fetched', stats);
});

/**
 * Devices report their own running totals. Totals merge with $max (a device that
 * read less never lowers the account's numbers); the current streak is last-write.
 */
export const updateUserStatistics = catchAsync(async (req: AuthRequest, res: Response) => {
  const { totalPagesRead, totalAyahsRead, totalDhikrCount, totalKhatmasCompleted, currentStreakDays } = req.body;
  const max: Record<string, number> = {};
  if (totalPagesRead !== undefined) max.totalPagesRead = totalPagesRead;
  if (totalAyahsRead !== undefined) max.totalAyahsRead = totalAyahsRead;
  if (totalDhikrCount !== undefined) max.totalDhikrCount = totalDhikrCount;
  if (totalKhatmasCompleted !== undefined) max.totalKhatmasCompleted = totalKhatmasCompleted;
  if (currentStreakDays !== undefined) max.longestStreakDays = currentStreakDays;

  const set: Record<string, unknown> = { lastActiveDate: new Date().toISOString().slice(0, 10) };
  if (currentStreakDays !== undefined) set.currentStreakDays = currentStreakDays;

  const stats = await UserStatistics.findOneAndUpdate(
    { userId: req.user!.userId },
    { $max: max, $set: set, $setOnInsert: { userId: req.user!.userId } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  return ok(res, 'User statistics updated', stats);
});
