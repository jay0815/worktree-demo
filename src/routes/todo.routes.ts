import { Router } from 'express';
import * as ctrl from '../controllers/todo.controller';

const router = Router();

router.post('/', ctrl.create);
router.get('/', ctrl.list);
router.get('/:id', ctrl.getOne);
router.put('/:id', ctrl.update);
router.patch('/:id/completed', ctrl.patchCompleted);
router.delete('/:id', ctrl.remove);

export default router;
