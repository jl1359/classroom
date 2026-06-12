import { Router } from 'express';
import multer from 'multer';
import { getMe, updateMe, uploadAvatar } from '../controllers/user.controller';
import { authGuard } from '../middlewares/auth.middleware';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.get('/me', authGuard, getMe);
router.patch('/me', authGuard, updateMe);
router.post('/me/avatar', authGuard, upload.single('avatar'), uploadAvatar);

export default router;
