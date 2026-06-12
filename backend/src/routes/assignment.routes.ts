import { Router } from 'express';
import {
  createAssignment, getClassAssignments,
  getAssignmentById, updateAssignment, deleteAssignment, getUpcomingAssignments
} from '../controllers/assignment.controller';
import { authGuard, roleGuard } from '../middlewares/auth.middleware';

const router = Router();

router.get('/upcoming', authGuard, getUpcomingAssignments);
router.post('/classes/:classId/assignments', authGuard, roleGuard('TEACHER'), createAssignment);
router.get('/classes/:classId/assignments', authGuard, getClassAssignments);
router.get('/:id', authGuard, getAssignmentById);
router.patch('/:id', authGuard, roleGuard('TEACHER'), updateAssignment);
router.delete('/:id', authGuard, roleGuard('TEACHER'), deleteAssignment);

export default router;
