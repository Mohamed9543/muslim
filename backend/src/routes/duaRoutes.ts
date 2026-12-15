import { Router } from 'express';
import * as duaController from '../controllers/duaController';
import * as favoriteController from '../controllers/favoriteController';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { duaFavoriteValidator, favoriteIdParamValidator } from '../validators/favoriteValidators';

const router = Router();

router.get('/', duaController.listDuas);
router.get('/categories', duaController.listDuaCategories);
router.get('/:id', duaController.getDuaById);

router.get('/favorites/mine', requireAuth, favoriteController.listDuaFavorites);
router.post('/favorites', requireAuth, duaFavoriteValidator, validate, favoriteController.addDuaFavorite);
router.delete('/favorites/:id', requireAuth, favoriteIdParamValidator, validate, favoriteController.removeDuaFavorite);

export default router;
