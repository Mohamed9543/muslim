import { Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { ok } from '../utils/response';
import { NotFoundError } from '../utils/AppError';
import { AuthRequest } from '../middleware/auth';
import { PrayerSettings } from '../models/PrayerSettings';

export const getPrayerSettings = catchAsync(async (req: AuthRequest, res: Response) => {
  const settings = await PrayerSettings.findOne({ userId: req.user!.userId });
  if (!settings) throw new NotFoundError('لم يتم إعداد مواقيت الصلاة بعد. يرجى إعدادها أولًا');
  return ok(res, 'Prayer settings fetched', settings);
});

export const upsertPrayerSettings = catchAsync(async (req: AuthRequest, res: Response) => {
  const { city, country, latitude, longitude, calcMethod, madhab, notificationsEnabled, notifyBefore, mutedPrayers } =
    req.body;

  const settings = await PrayerSettings.findOneAndUpdate(
    { userId: req.user!.userId },
    {
      $set: {
        city,
        ...(country !== undefined ? { country } : {}),
        ...(latitude !== undefined ? { latitude } : {}),
        ...(longitude !== undefined ? { longitude } : {}),
        ...(calcMethod !== undefined ? { calcMethod } : {}),
        ...(madhab !== undefined ? { madhab } : {}),
        ...(notificationsEnabled !== undefined ? { notificationsEnabled } : {}),
        ...(notifyBefore !== undefined ? { notifyBefore } : {}),
        ...(mutedPrayers !== undefined ? { mutedPrayers } : {}),
      },
      $setOnInsert: { userId: req.user!.userId },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return ok(res, 'Prayer settings saved', settings);
});

export const deletePrayerSettings = catchAsync(async (req: AuthRequest, res: Response) => {
  const result = await PrayerSettings.findOneAndDelete({ userId: req.user!.userId });
  if (!result) throw new NotFoundError('لم يتم العثور على إعدادات الصلاة');
  return ok(res, 'Prayer settings deleted');
});
