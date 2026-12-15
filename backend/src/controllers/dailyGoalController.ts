import { Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { ok } from '../utils/response';
import { AuthRequest } from '../middleware/auth';
import { DailyGoal } from '../models/DailyGoal';

export const getDailyGoal = catchAsync(async (req: AuthRequest, res: Response) => {
  const date = (req.query.date as string) || new Date().toISOString().slice(0, 10);
  const goal = await DailyGoal.findOne({ userId: req.user!.userId, date });
  return ok(res, 'Daily goal fetched', goal || null);
});

export const listDailyGoals = catchAsync(async (req: AuthRequest, res: Response) => {
  const parsed = parseInt(String(req.query.limit ?? '30'), 10);
  const limit = Number.isFinite(parsed) ? Math.min(366, Math.max(1, parsed)) : 30;
  const goals = await DailyGoal.find({ userId: req.user!.userId }).sort({ date: -1 }).limit(limit);
  return ok(res, 'Daily goals fetched', goals);
});

export const upsertDailyGoal = catchAsync(async (req: AuthRequest, res: Response) => {
  const { date, quranPagesTarget, quranPagesRead, dhikrTarget, dhikrCompleted } = req.body;

  // Targets are settings (last write wins). Counters come from several devices that each
  // report their own total for the day, so they merge with $max and never go backwards.
  const set: Record<string, unknown> = {};
  const max: Record<string, unknown> = {};
  if (quranPagesTarget !== undefined) set.quranPagesTarget = quranPagesTarget;
  if (dhikrTarget !== undefined) set.dhikrTarget = dhikrTarget;
  if (quranPagesRead !== undefined) max.quranPagesRead = quranPagesRead;
  if (dhikrCompleted !== undefined) max.dhikrCompleted = dhikrCompleted;

  const update: Record<string, unknown> = { $setOnInsert: { userId: req.user!.userId, date } };
  if (Object.keys(set).length) update.$set = set;
  if (Object.keys(max).length) update.$max = max;

  const goal = await DailyGoal.findOneAndUpdate(
    { userId: req.user!.userId, date },
    update,
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const isComplete =
    goal.quranPagesRead >= goal.quranPagesTarget && goal.dhikrCompleted >= goal.dhikrTarget;
  if (isComplete !== goal.completed) {
    goal.completed = isComplete;
    await goal.save();
  }

  return ok(res, 'Daily goal saved', goal);
});
