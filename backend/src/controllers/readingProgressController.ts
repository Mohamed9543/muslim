import { Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { ok } from '../utils/response';
import { AuthRequest } from '../middleware/auth';
import { ReadingProgress } from '../models/ReadingProgress';

export const getReadingProgress = catchAsync(async (req: AuthRequest, res: Response) => {
  const progress = await ReadingProgress.findOne({ userId: req.user!.userId });
  return ok(res, 'Reading progress fetched', progress || null);
});

export const updateReadingProgress = catchAsync(async (req: AuthRequest, res: Response) => {
  const { surah, ayah, page, juz } = req.body;
  const progress = await ReadingProgress.findOneAndUpdate(
    { userId: req.user!.userId },
    {
      $set: {
        surah,
        ayah,
        ...(page !== undefined ? { page } : {}),
        ...(juz !== undefined ? { juz } : {}),
      },
      $setOnInsert: { userId: req.user!.userId },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  return ok(res, 'Reading progress updated', progress);
});
