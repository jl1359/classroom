import { Response } from 'express';
import { nanoid } from 'nanoid';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middlewares/auth.middleware';
import { sendClassInviteEmail } from '../services/email.service';

const generateClassCode = () => nanoid(7).toUpperCase();

export const createClass = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, section, subject, description, coverColor } = req.body;
    const code = generateClassCode();

    const cls = await prisma.class.create({
      data: {
        name,
        section,
        subject,
        description,
        coverColor: coverColor || '#1a73e8',
        code,
        teacherId: req.user!.id,
      },
      include: {
        teacher: { select: { id: true, name: true, avatar: true } },
        _count: { select: { enrollments: true } },
      },
    });

    res.status(201).json({ class: cls });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getMyClasses = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const role = req.user!.role;

    let classes;
    if (role === 'TEACHER') {
      classes = await prisma.class.findMany({
        where: { teacherId: userId, archived: false },
        include: {
          teacher: { select: { id: true, name: true, avatar: true } },
          _count: { select: { enrollments: true, assignments: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
    } else {
      const enrollments = await prisma.enrollment.findMany({
        where: { userId },
        include: {
          class: {
            include: {
              teacher: { select: { id: true, name: true, avatar: true } },
              _count: { select: { enrollments: true, assignments: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      classes = enrollments.map((e) => e.class).filter((c) => !c.archived);
    }

    res.json({ classes });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getClassById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id'] as string;
    const userId = req.user!.id;

    const cls = await prisma.class.findUnique({
      where: { id },
      include: {
        teacher: { select: { id: true, name: true, email: true, avatar: true } },
        enrollments: {
          include: { user: { select: { id: true, name: true, email: true, avatar: true, role: true } } },
        },
        _count: { select: { assignments: true, posts: true } },
      },
    });

    if (!cls) {
      res.status(404).json({ error: 'Class not found' });
      return;
    }

    // Access check: must be teacher or enrolled student
    const isMember =
      cls.teacherId === userId || cls.enrollments.some((e) => e.userId === userId);

    if (!isMember) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    res.json({ class: cls });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const joinClass = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { code } = req.body;
    const userId = req.user!.id;

    const cls = await prisma.class.findUnique({ where: { code } });
    if (!cls) {
      res.status(404).json({ error: 'Invalid class code' });
      return;
    }

    if (cls.teacherId === userId) {
      res.status(400).json({ error: 'You are the teacher of this class' });
      return;
    }

    const existing = await prisma.enrollment.findUnique({
      where: { userId_classId: { userId, classId: cls.id } },
    });

    if (existing) {
      res.status(409).json({ error: 'Already enrolled in this class' });
      return;
    }

    await prisma.enrollment.create({ data: { userId, classId: cls.id } });
    res.status(201).json({ message: 'Joined class successfully', classId: cls.id });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const archiveClass = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id'] as string;
    const cls = await prisma.class.findUnique({ where: { id } });

    if (!cls || cls.teacherId !== req.user!.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    await prisma.class.update({ where: { id }, data: { archived: true } });
    res.json({ message: 'Class archived' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const removeMember = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id'] as string;
    const userId = req.params['userId'] as string;
    const cls = await prisma.class.findUnique({ where: { id } });

    if (!cls || cls.teacherId !== req.user!.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    await prisma.enrollment.delete({
      where: { userId_classId: { userId, classId: id } },
    });

    res.json({ message: 'Member removed' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const inviteToClass = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { email } = req.body;

    const cls = await prisma.class.findUnique({
      where: { id },
      include: { teacher: true }
    });

    if (!cls || cls.teacherId !== req.user!.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const joinUrl = `${process.env.FRONTEND_URL}/?joinCode=${cls.code}`;
    
    // Async send email
    sendClassInviteEmail(email, cls.name, cls.teacher.name, cls.code, joinUrl).catch(console.error);

    res.json({ message: 'Invitation sent' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};
