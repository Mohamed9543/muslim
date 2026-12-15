import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { ok } from '../utils/response';
import { getQuranProvider } from '../services/quranService';
import { getQaloonPageImagePath } from '../services/qaloonPdfService';

export const listSurahs = catchAsync(async (_req: Request, res: Response) => {
  const provider = getQuranProvider();
  const surahs = await provider.getSurahList();
  return ok(res, 'Surah list fetched', surahs);
});

export const getSurah = catchAsync(async (req: Request, res: Response) => {
  const surahNumber = parseInt(req.params.surahNumber, 10);
  const edition = (req.query.edition as string) || undefined;
  const provider = getQuranProvider();
  const surah = await provider.getSurah(surahNumber, edition);
  return ok(res, 'Surah fetched', surah);
});

export const getAyah = catchAsync(async (req: Request, res: Response) => {
  const surahNumber = parseInt(req.params.surahNumber, 10);
  const ayahNumber = parseInt(req.params.ayahNumber, 10);
  const edition = (req.query.edition as string) || undefined;
  const provider = getQuranProvider();
  const ayah = await provider.getAyah(surahNumber, ayahNumber, edition);
  return ok(res, 'Ayah fetched', ayah);
});

export const searchQuran = catchAsync(async (req: Request, res: Response) => {
  const q = req.query.q as string;
  const edition = (req.query.edition as string) || undefined;
  const provider = getQuranProvider();
  const results = await provider.search(q, edition);
  return ok(res, 'Search results', results);
});

export const getQaloonPage = catchAsync(async (req: Request, res: Response) => {
  const page = parseInt(req.params.page, 10);
  const imagePath = await getQaloonPageImagePath(page);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  return res.sendFile(imagePath);
});
