import { Router } from 'express';
import * as hadithController from '../controllers/hadithController';
import * as favoriteController from '../controllers/favoriteController';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { hadithIdValidator, hadithSearchValidator } from '../validators/hadithValidators';
import { hadithFavoriteValidator, favoriteIdParamValidator } from '../validators/favoriteValidators';

const router = Router();

router.get('/', hadithController.listHadith);
router.get('/categories', hadithController.listHadithCategories);
router.get('/daily', hadithController.getDailyHadith);
router.get('/search', hadithSearchValidator, validate, hadithController.searchHadith);
router.get('/:id', hadithIdValidator, validate, hadithController.getHadithById);

router.get('/favorites/mine', requireAuth, favoriteController.listHadithFavorites);
router.post('/favorites', requireAuth, hadithFavoriteValidator, validate, favoriteController.addHadithFavorite);
router.delete(
  '/favorites/:id',
  requireAuth,
  favoriteIdParamValidator,
  validate,
  favoriteController.removeHadithFavorite
);

export default router;
