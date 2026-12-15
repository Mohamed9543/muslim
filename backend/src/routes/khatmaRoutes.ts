import { Router } from 'express';
import * as khatmaController from '../controllers/khatmaController';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createKhatmaValidator,
  khatmaIdParamValidator,
  updateKhatmaProgressValidator,
  updateKhatmaValidator,
} from '../validators/khatmaValidators';

const router = Router();

router.use(requireAuth);

router.get('/', khatmaController.listKhatmas);
router.post('/', createKhatmaValidator, validate, khatmaController.createKhatma);
router.get('/:id', khatmaIdParamValidator, validate, khatmaController.getKhatma);
router.put('/:id', khatmaIdParamValidator, updateKhatmaValidator, validate, khatmaController.updateKhatma);
router.delete('/:id', khatmaIdParamValidator, validate, khatmaController.deleteKhatma);
router.post(
  '/:id/progress',
  khatmaIdParamValidator,
  updateKhatmaProgressValidator,
  validate,
  khatmaController.updateKhatmaProgress
);

export default router;
