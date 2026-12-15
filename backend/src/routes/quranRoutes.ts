import { Router } from 'express';
import * as quranController from '../controllers/quranController';
import * as favoriteController from '../controllers/favoriteController';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { ayahParamsValidator, searchValidator, surahNumberValidator } from '../validators/quranValidators';
import { quranBookmarkValidator, quranFavoriteValidator, favoriteIdParamValidator } from '../validators/favoriteValidators';

const router = Router();

// Public read endpoints (proxied + cached Quran content)
router.get('/surahs', quranController.listSurahs);
router.get('/search', searchValidator, validate, quranController.searchQuran);
router.get('/qaloon-page/:page', quranController.getQaloonPage);
router.get('/surahs/:surahNumber', surahNumberValidator, validate, quranController.getSurah);
router.get('/surahs/:surahNumber/ayahs/:ayahNumber', ayahParamsValidator, validate, quranController.getAyah);

// Authenticated favorites/bookmarks
router.get('/favorites', requireAuth, favoriteController.listQuranFavorites);
router.post('/favorites', requireAuth, quranFavoriteValidator, validate, favoriteController.addQuranFavorite);
router.delete('/favorites/:id', requireAuth, favoriteIdParamValidator, validate, favoriteController.removeQuranFavorite);

router.get('/bookmarks', requireAuth, favoriteController.listQuranBookmarks);
router.post('/bookmarks', requireAuth, quranBookmarkValidator, validate, favoriteController.addQuranBookmark);
router.delete('/bookmarks/:id', requireAuth, favoriteIdParamValidator, validate, favoriteController.removeQuranBookmark);

export default router;
