import { Router } from 'express';
import { createPost, getClassPosts, deletePost, addComment, deleteComment } from '../controllers/post.controller';
import { authGuard } from '../middlewares/auth.middleware';

const router = Router();

router.post('/classes/:classId', authGuard, createPost);
router.get('/classes/:classId', authGuard, getClassPosts);
router.delete('/:id', authGuard, deletePost);
router.post('/:id/comments', authGuard, addComment);
router.delete('/comments/:id', authGuard, deleteComment);

export default router;
