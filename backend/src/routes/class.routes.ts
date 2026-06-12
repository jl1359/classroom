import { Router } from 'express';
import { z } from 'zod';
import {
  createClass, getMyClasses, getClassById,
  joinClass, archiveClass, removeMember, inviteToClass
} from '../controllers/class.controller';
import { authGuard, roleGuard } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';

const router = Router();

const createSchema = z.object({
  name: z.string().min(1).max(100),
  section: z.string().max(50).optional(),
  subject: z.string().max(100).optional(),
  description: z.string().max(500).optional(),
  coverColor: z.string().optional(),
});

const joinSchema = z.object({
  code: z.string().min(1),
});

const inviteSchema = z.object({
  email: z.string().email(),
});

router.get('/', authGuard, getMyClasses);
router.post('/', authGuard, roleGuard('TEACHER'), validate(createSchema), createClass);
router.post('/join', authGuard, roleGuard('STUDENT'), validate(joinSchema), joinClass);
router.post('/:id/invite', authGuard, roleGuard('TEACHER'), validate(inviteSchema), inviteToClass);
router.get('/:id', authGuard, getClassById);
router.patch('/:id/archive', authGuard, roleGuard('TEACHER'), archiveClass);
router.delete('/:id/members/:userId', authGuard, roleGuard('TEACHER'), removeMember);

export default router;
