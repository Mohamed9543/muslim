import { Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { created, ok } from '../utils/response';
import { NotFoundError } from '../utils/AppError';
import { AuthRequest } from '../middleware/auth';
import { Khatma } from '../models/Khatma';
import { KhatmaProgress } from '../models/KhatmaProgress';

export const listKhatmas = catchAsync(async (req: AuthRequest, res: Response) => {
  const khatmas = await Khatma.find({ userId: req.user!.userId }).sort({ createdAt: -1 });
  return ok(res, 'Khatmas fetched', khatmas);
});

export const createKhatma = catchAsync(async (req: AuthRequest, res: Response) => {
  const { title, targetDays, targetEndDate, startDate, readPages, status } = req.body;
  const khatma = await Khatma.create({
    userId: req.user!.userId,
    title,
    targetDays,
    targetEndDate,
    ...(startDate ? { startDate } : {}),
    ...(status ? { status } : {}),
    readPages: Array.isArray(readPages) ? [...new Set<number>(readPages)] : [],
  });
  return created(res, 'Khatma created', khatma);
});

export const getKhatma = catchAsync(async (req: AuthRequest, res: Response) => {
  const khatma = await Khatma.findOne({ _id: req.params.id, userId: req.user!.userId });
  if (!khatma) throw new NotFoundError('لم يتم العثور على الختمة');

  const progress = await KhatmaProgress.find({ khatmaId: khatma._id }).sort({ date: 1 });
  return ok(res, 'Khatma fetched', { khatma, progress });
});

export const updateKhatma = catchAsync(async (req: AuthRequest, res: Response) => {
  const { title, status, targetDays, targetEndDate, readPages, pausedDays } = req.body;
  const set: Record<string, unknown> = {
    ...(title !== undefined ? { title } : {}),
    ...(status !== undefined ? { status } : {}),
    ...(targetDays !== undefined ? { targetDays } : {}),
    ...(targetEndDate !== undefined ? { targetEndDate } : {}),
    ...(status === 'completed' ? { completedAt: new Date() } : {}),
  };
  const update: Record<string, unknown> = {};
  if (Object.keys(set).length) update.$set = set;
  if (Array.isArray(readPages) && readPages.length) update.$addToSet = { readPages: { $each: readPages } };
  if (pausedDays !== undefined) update.$max = { pausedDays };

  const khatma = await Khatma.findOneAndUpdate({ _id: req.params.id, userId: req.user!.userId }, update, {
    new: true,
    runValidators: true,
  });
  if (!khatma) throw new NotFoundError('لم يتم العثور على الختمة');
  return ok(res, 'Khatma updated', khatma);
});

export const deleteKhatma = catchAsync(async (req: AuthRequest, res: Response) => {
  const khatma = await Khatma.findOneAndDelete({ _id: req.params.id, userId: req.user!.userId });
  if (!khatma) throw new NotFoundError('لم يتم العثور على الختمة');
  await KhatmaProgress.deleteMany({ khatmaId: khatma._id });
  return ok(res, 'Khatma deleted');
});

export const updateKhatmaProgress = catchAsync(async (req: AuthRequest, res: Response) => {
  const khatma = await Khatma.findOne({ _id: req.params.id, userId: req.user!.userId });
  if (!khatma) throw new NotFoundError('لم يتم العثور على الختمة');

  const { date, juzCompleted, pagesRead } = req.body;
  const progress = await KhatmaProgress.findOneAndUpdate(
    { khatmaId: khatma._id, date },
    {
      $set: {
        ...(juzCompleted !== undefined ? { juzCompleted } : {}),
        ...(pagesRead !== undefined ? { pagesRead } : {}),
      },
      $setOnInsert: { khatmaId: khatma._id, userId: req.user!.userId, date },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return ok(res, 'Khatma progress updated', progress);
});
