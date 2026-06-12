import { Response } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middlewares/auth.middleware';
import { io } from '../index';

const checkClassAccess = async (classId: string, userId: string) => {
  const cls = await prisma.class.findUnique({ where: { id: classId } });
  if (!cls) return null;
  if (cls.teacherId === userId) return { class: cls, role: 'TEACHER' };
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_classId: { userId, classId } },
  });
  if (enrollment) return { class: cls, role: 'STUDENT' };
  return null;
};

export const createPost = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const classId = req.params['classId'] as string;
    const { content, attachments } = req.body;
    const userId = req.user!.id;

    const access = await checkClassAccess(classId, userId);
    if (!access) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const post = await prisma.post.create({
      data: {
        content,
        classId,
        authorId: userId,
        attachments: attachments?.length
          ? { create: attachments }
          : undefined,
      },
      include: {
        author: { select: { id: true, name: true, avatar: true, role: true } },
        attachments: true,
        _count: { select: { comments: true } },
      },
    });

    // Notify class members
    io.to(`class:${classId}`).emit('new_post', { post });

    res.status(201).json({ post });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getClassPosts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const classId = req.params['classId'] as string;
    const page = parseInt(req.query['page'] as string) || 1;
    const limit = parseInt(req.query['limit'] as string) || 20;

    const access = await checkClassAccess(classId, req.user!.id);
    if (!access) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where: { classId },
        include: {
          author: { select: { id: true, name: true, avatar: true, role: true } },
          attachments: true,
          comments: {
            include: { author: { select: { id: true, name: true, avatar: true } } },
            orderBy: { createdAt: 'asc' },
            take: 3,
          },
          _count: { select: { comments: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.post.count({ where: { classId } }),
    ]);

    res.json({ posts, total, page, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deletePost = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id'] as string;
    const post = await prisma.post.findUnique({ where: { id } });

    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }

    const cls = await prisma.class.findUnique({ where: { id: post.classId } });
    const canDelete = post.authorId === req.user!.id || cls?.teacherId === req.user!.id;

    if (!canDelete) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    await prisma.post.delete({ where: { id } });
    res.json({ message: 'Post deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const addComment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id'] as string;
    const { content } = req.body;

    const post = await prisma.post.findUnique({ where: { id } });
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }

    const comment = await prisma.comment.create({
      data: { content, postId: id, authorId: req.user!.id },
      include: { author: { select: { id: true, name: true, avatar: true } } },
    });

    io.to(`class:${post.classId}`).emit('new_comment', { comment, postId: id });
    res.status(201).json({ comment });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteComment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id'] as string;
    const comment = await prisma.comment.findUnique({ where: { id } });

    if (!comment || comment.authorId !== req.user!.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    await prisma.comment.delete({ where: { id } });
    res.json({ message: 'Comment deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};
