import { Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { created, ok } from '../utils/response';
import { NotFoundError } from '../utils/AppError';
import { AuthRequest } from '../middleware/auth';
import { QuranFavorite } from '../models/QuranFavorite';
import { QuranBookmark } from '../models/QuranBookmark';
import { HadithFavorite } from '../models/HadithFavorite';
import { DuaFavorite } from '../models/DuaFavorite';

// ---------- Quran ayah favorites ----------

export const listQuranFavorites = catchAsync(async (req: AuthRequest, res: Response) => {
  const favorites = await QuranFavorite.find({ userId: req.user!.userId }).sort({ createdAt: -1 });
  return ok(res, 'Quran favorites fetched', favorites);
});

export const addQuranFavorite = catchAsync(async (req: AuthRequest, res: Response) => {
  const { surah, ayah } = req.body;
  const favorite = await QuranFavorite.findOneAndUpdate(
    { userId: req.user!.userId, surah, ayah },
    { userId: req.user!.userId, surah, ayah },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  return created(res, 'Ayah added to favorites', favorite);
});

export const removeQuranFavorite = catchAsync(async (req: AuthRequest, res: Response) => {
  const result = await QuranFavorite.findOneAndDelete({ _id: req.params.id, userId: req.user!.userId });
  if (!result) throw new NotFoundError('لم يتم العثور على العنصر في المفضلة');
  return ok(res, 'Favorite removed');
});

// ---------- Quran bookmarks ----------

export const listQuranBookmarks = catchAsync(async (req: AuthRequest, res: Response) => {
  const bookmarks = await QuranBookmark.find({ userId: req.user!.userId }).sort({ createdAt: -1 });
  return ok(res, 'Quran bookmarks fetched', bookmarks);
});

export const addQuranBookmark = catchAsync(async (req: AuthRequest, res: Response) => {
  const { surah, ayah, note } = req.body;
  const bookmark = await QuranBookmark.findOneAndUpdate(
    { userId: req.user!.userId, surah, ayah },
    { userId: req.user!.userId, surah, ayah, note },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  return created(res, 'Bookmark saved', bookmark);
});

export const removeQuranBookmark = catchAsync(async (req: AuthRequest, res: Response) => {
  const result = await QuranBookmark.findOneAndDelete({ _id: req.params.id, userId: req.user!.userId });
  if (!result) throw new NotFoundError('لم يتم العثور على الإشارة المرجعية');
  return ok(res, 'Bookmark removed');
});

// ---------- Hadith favorites ----------

export const listHadithFavorites = catchAsync(async (req: AuthRequest, res: Response) => {
  const favorites = await HadithFavorite.find({ userId: req.user!.userId })
    .populate('hadithId')
    .sort({ createdAt: -1 });
  return ok(res, 'Hadith favorites fetched', favorites);
});

export const addHadithFavorite = catchAsync(async (req: AuthRequest, res: Response) => {
  const { hadithId } = req.body;
  const favorite = await HadithFavorite.findOneAndUpdate(
    { userId: req.user!.userId, hadithId },
    { userId: req.user!.userId, hadithId },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  return created(res, 'Hadith added to favorites', favorite);
});

export const removeHadithFavorite = catchAsync(async (req: AuthRequest, res: Response) => {
  const result = await HadithFavorite.findOneAndDelete({ _id: req.params.id, userId: req.user!.userId });
  if (!result) throw new NotFoundError('لم يتم العثور على العنصر في المفضلة');
  return ok(res, 'Favorite removed');
});

// ---------- Dua favorites ----------

export const listDuaFavorites = catchAsync(async (req: AuthRequest, res: Response) => {
  const favorites = await DuaFavorite.find({ userId: req.user!.userId })
    .populate('duaId')
    .sort({ createdAt: -1 });
  return ok(res, 'Dua favorites fetched', favorites);
});

export const addDuaFavorite = catchAsync(async (req: AuthRequest, res: Response) => {
  const { duaId } = req.body;
  const favorite = await DuaFavorite.findOneAndUpdate(
    { userId: req.user!.userId, duaId },
    { userId: req.user!.userId, duaId },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  return created(res, 'Dua added to favorites', favorite);
});

export const removeDuaFavorite = catchAsync(async (req: AuthRequest, res: Response) => {
  const result = await DuaFavorite.findOneAndDelete({ _id: req.params.id, userId: req.user!.userId });
  if (!result) throw new NotFoundError('لم يتم العثور على العنصر في المفضلة');
  return ok(res, 'Favorite removed');
});
