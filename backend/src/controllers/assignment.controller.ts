import { Response } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middlewares/auth.middleware';
import { io } from '../index';
import { sendNewAssignmentEmail } from '../services/email.service';

export const createAssignment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { classId } = req.params;
    const { title, instructions, type, dueDate, points, attachments } = req.body;

    const cls = await prisma.class.findUnique({ 
      where: { id: classId },
      include: { enrollments: { include: { user: { select: { email: true } } } } }
    });
    if (!cls || cls.teacherId !== req.user!.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const assignment = await prisma.assignment.create({
      data: {
        title,
        instructions,
        type: type || 'ASSIGNMENT',
        dueDate: dueDate ? new Date(dueDate) : undefined,
        points,
        classId,
        createdById: req.user!.id,
        attachments: attachments?.length ? { create: attachments } : undefined,
      },
      include: {
        attachments: true,
        createdBy: { select: { id: true, name: true, avatar: true } },
        _count: { select: { submissions: true } },
      },
    });

    io.to(`class:${classId}`).emit('new_assignment', { assignment });
    
    // Enviar correos a todos los estudiantes de forma asíncrona
    if (cls.enrollments.length > 0) {
      const studentEmails = cls.enrollments.map(e => e.user.email);
      const url = `${process.env.FRONTEND_URL}/classes/${classId}/assignments/${assignment.id}`;
      sendNewAssignmentEmail(studentEmails, assignment.title, cls.name, url).catch(console.error);
    }

    res.status(201).json({ assignment });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getUpcomingAssignments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const role = req.user!.role;

    const classWhereClause = role === 'TEACHER' 
      ? { teacherId: userId }
      : { students: { some: { id: userId } } };

    const assignments = await prisma.assignment.findMany({
      where: {
        dueDate: { not: null },
        class: classWhereClause,
      },
      include: {
        class: { select: { id: true, name: true, coverColor: true } },
        submissions: role === 'STUDENT' ? { where: { studentId: userId } } : false,
      },
      orderBy: { dueDate: 'asc' },
    });

    res.json({ assignments });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getClassAssignments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { classId } = req.params;
    const userId = req.user!.id;
    const role = req.user!.role;

    const assignments = await prisma.assignment.findMany({
      where: { classId },
      include: {
        attachments: true,
        createdBy: { select: { id: true, name: true, avatar: true } },
        _count: { select: { submissions: true } },
        ...(role === 'STUDENT' && {
          submissions: {
            where: { studentId: userId },
            select: { id: true, status: true, grade: true, submittedAt: true },
          },
        }),
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ assignments });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAssignmentById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const role = req.user!.role;

    const assignment = await prisma.assignment.findUnique({
      where: { id },
      include: {
        attachments: true,
        createdBy: { select: { id: true, name: true, avatar: true } },
        ...(role === 'STUDENT'
          ? {
              submissions: {
                where: { studentId: userId },
                include: { attachments: true },
              },
            }
          : {
              submissions: {
                include: {
                  student: { select: { id: true, name: true, avatar: true, email: true } },
                  attachments: true,
                },
              },
            }),
      },
    });

    if (!assignment) {
      res.status(404).json({ error: 'Assignment not found' });
      return;
    }

    res.json({ assignment });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateAssignment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, instructions, dueDate, points } = req.body;

    const assignment = await prisma.assignment.findUnique({ where: { id } });
    if (!assignment || assignment.createdById !== req.user!.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const updated = await prisma.assignment.update({
      where: { id },
      data: { title, instructions, dueDate: dueDate ? new Date(dueDate) : undefined, points },
    });

    res.json({ assignment: updated });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteAssignment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const assignment = await prisma.assignment.findUnique({ where: { id } });

    if (!assignment || assignment.createdById !== req.user!.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    await prisma.assignment.delete({ where: { id } });
    res.json({ message: 'Assignment deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};
