import { Router } from 'express';
import authRoutes from './authRoutes';
import quranRoutes from './quranRoutes';
import hadithRoutes from './hadithRoutes';
import duaRoutes from './duaRoutes';
import dhikrRoutes from './dhikrRoutes';
import prayerSettingsRoutes from './prayerSettingsRoutes';
import readingProgressRoutes from './readingProgressRoutes';
import khatmaRoutes from './khatmaRoutes';
import dailyGoalRoutes from './dailyGoalRoutes';
import userStatisticsRoutes from './userStatisticsRoutes';
import { ok } from '../utils/response';

const router = Router();

router.get('/health', (_req, res) => ok(res, 'Noor API is healthy', { uptime: process.uptime() }));

router.use('/auth', authRoutes);
router.use('/quran', quranRoutes);
router.use('/hadith', hadithRoutes);
router.use('/duas', duaRoutes);
router.use('/dhikr', dhikrRoutes);
router.use('/prayer-settings', prayerSettingsRoutes);
router.use('/reading-progress', readingProgressRoutes);
router.use('/khatmas', khatmaRoutes);
router.use('/daily-goals', dailyGoalRoutes);
router.use('/statistics', userStatisticsRoutes);

export default router;
