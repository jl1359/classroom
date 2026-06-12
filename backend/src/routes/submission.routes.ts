import { Router } from 'express';
import { submitAssignment, gradeSubmission, returnSubmission, getClassGrades } from '../controllers/submission.controller';
import { authGuard, roleGuard } from '../middlewares/auth.middleware';

const router = Router();

router.post('/assignments/:id/submit', authGuard, roleGuard('STUDENT'), submitAssignment);
router.patch('/:id/grade', authGuard, roleGuard('TEACHER'), gradeSubmission);
router.patch('/:id/return', authGuard, roleGuard('TEACHER'), returnSubmission);
router.get('/classes/:classId/grades', authGuard, roleGuard('TEACHER'), getClassGrades);

export default router;
